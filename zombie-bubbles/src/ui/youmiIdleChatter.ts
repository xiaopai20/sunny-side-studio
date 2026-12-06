/** Youmi Meeow / Bla bla bla bubbles + paced silly speech (home + game). */

import { playMouthBlub } from '../audio/sounds';
import { isMuted } from '../storage/profile';
import {
  cancelYoumiChatterSpeech,
  speakYoumiChatter,
} from './speech';

export type YoumiChatterSurface = 'home' | 'game';

let visualTimer = 0;
let speakTimeout = 0;
let activeLeft = true;
let nextLine: 'moew' | 'bla' = 'moew';
let resizeHandler: (() => void) | null = null;
let visibilityHandler: (() => void) | null = null;
let speechDeferredFn: (() => boolean) | null = null;
let surface: YoumiChatterSurface = 'game';
let speaking = false;
let loopTickCount = 0;

const STROKE = '#58a85c';
const FILL = '#fffef6';

const BUBBLE_LEFT = `M 44,16
  C 24,12 10,28 10,48
  C 10,66 26,82 48,86
  C 72,90 100,84 118,68
  C 134,52 132,28 110,16
  C 90,6 62,8 44,16 Z
  M 114,66
  L 140,88
  L 120,74
  L 114,66 Z`;

const BUBBLE_RIGHT = `M 126,16
  C 146,12 160,28 160,48
  C 160,66 144,82 122,86
  C 98,90 70,84 52,68
  C 36,52 38,28 60,16
  C 80,6 108,8 126,16 Z
  M 56,66
  L 30,88
  L 50,74
  L 56,66 Z`;

const BUBBLE_CARD_SCALE = 0.42;

function chatterSvg(side: 'left' | 'right', card = false): string {
  const d = side === 'left' ? BUBBLE_LEFT : BUBBLE_RIGHT;
  const cls = card
    ? 'youmi-chatter-svg youmi-chatter-svg--card'
    : 'youmi-chatter-svg youmi-chatter-svg--game';
  return `<svg class="${cls}" viewBox="0 0 170 115" aria-hidden="true" ${card ? `style="width:${170 * BUBBLE_CARD_SCALE}px;height:${115 * BUBBLE_CARD_SCALE}px"` : ''}>
    <path class="youmi-chatter-outline" d="${d}" fill="${FILL}" stroke="${STROKE}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;
}

function gameBubble(side: 'left' | 'right', labelHtml: string): string {
  return `
    <div class="youmi-chatter-bubble-wrap">
      ${chatterSvg(side)}
      <div class="youmi-chatter-label">${labelHtml}</div>
    </div>`;
}

const MOEW_LABEL = `<span class="youmi-moew-label">Meeow!</span>`;
const BLA_LABEL = `<span class="youmi-bla-cycle" aria-hidden="true">
    <span class="youmi-bla-frame"><span class="youmi-bla-line">Bla</span></span>
    <span class="youmi-bla-frame"><span class="youmi-bla-line">Bla Bla</span></span>
    <span class="youmi-bla-frame youmi-bla-frame--full">
      <span class="youmi-bla-line">Bla Bla</span>
      <span class="youmi-bla-line">Bla</span>
    </span>
  </span>`;

export function youmiChatterGameMarkup(): string {
  return `
    <div class="youmi-side-chatter youmi-chatter-active-left" data-youmi-chatter="game" aria-hidden="true">
      <div class="youmi-chatter-slot youmi-chatter-slot--left">
        ${gameBubble('left', MOEW_LABEL)}
      </div>
      <div class="youmi-chatter-slot youmi-chatter-slot--right">
        ${gameBubble('right', BLA_LABEL)}
      </div>
    </div>`;
}

export function youmiChatterCardMarkup(): string {
  return `
    <div class="youmi-card-chatter youmi-chatter-active-left" data-youmi-chatter="home" aria-hidden="true">
      <div class="youmi-chatter-card-pair youmi-chatter-card-pair--left youmi-chatter-slot--left">
        ${chatterSvg('left', true)}
        <span class="youmi-chatter-card-text">Meeow!</span>
      </div>
      <div class="youmi-chatter-card-pair youmi-chatter-card-pair--right youmi-chatter-slot--right">
        ${chatterSvg('right', true)}
        <span class="youmi-chatter-card-text">Bla Bla<br/>Bla</span>
      </div>
    </div>`;
}

function chatterEl(): HTMLElement | null {
  return document.querySelector(`[data-youmi-chatter="${surface}"]`);
}

function mouthHost(): HTMLElement | null {
  if (surface === 'game') return document.getElementById('zombie-dock');
  return document.querySelector('.card-zombie--youmi');
}

function applyActiveSide(): void {
  const wrap = chatterEl();
  if (!wrap) return;
  wrap.classList.toggle('youmi-chatter-active-left', activeLeft);
  wrap.classList.toggle('youmi-chatter-active-right', !activeLeft);
}

function emphasizeSpeakingLine(line: 'moew' | 'bla'): void {
  const wrap = chatterEl();
  if (!wrap) return;
  activeLeft = line === 'moew';
  applyActiveSide();
  wrap.classList.toggle('youmi-chatter-speak-moew', line === 'moew');
  wrap.classList.toggle('youmi-chatter-speak-bla', line === 'bla');
}

function clearSpeakEmphasis(): void {
  const wrap = chatterEl();
  wrap?.classList.remove('youmi-chatter-speak-moew', 'youmi-chatter-speak-bla');
  mouthHost()?.classList.remove('youmi-chatter-talking');
}

async function runSpeakLine(line: 'moew' | 'bla'): Promise<void> {
  if (speaking || speechDeferredFn?.()) return;
  speaking = true;
  emphasizeSpeakingLine(line);
  const host = mouthHost();
  if (!isMuted()) {
    host?.classList.add('youmi-chatter-talking');
    playMouthBlub();
    try {
      await speakYoumiChatter(line);
    } finally {
      clearSpeakEmphasis();
      speaking = false;
    }
    return;
  }
  await new Promise<void>((r) => {
    window.setTimeout(r, 450);
  });
  clearSpeakEmphasis();
  speaking = false;
}

function scheduleSpeakLoop(): void {
  window.clearTimeout(speakTimeout);
  const wait = 4000 + Math.random() * 2000;
  speakTimeout = window.setTimeout(async () => {
    loopTickCount += 1;
    if (document.hidden) {
      scheduleSpeakLoop();
      return;
    }
    const line = nextLine;
    nextLine = line === 'moew' ? 'bla' : 'moew';
    if (!speechDeferredFn?.()) {
      await runSpeakLine(line);
    }
    scheduleSpeakLoop();
  }, wait);
}

function scheduleVisualPulse(): void {
  window.clearInterval(visualTimer);
  visualTimer = window.setInterval(() => {
    activeLeft = !activeLeft;
    applyActiveSide();
  }, 1500);
}

export function syncYoumiChatterLayout(): void {
  updateChatterCompact();
  applyActiveSide();
}

function updateChatterCompact(): void {
  const wrap = chatterEl();
  const dock = document.getElementById('zombie-dock');
  if (wrap && dock) {
    const portrait = window.matchMedia('(orientation: portrait)').matches;
    const tight =
      window.innerWidth < 420 ||
      (portrait && window.innerWidth < 560) ||
      window.innerHeight < 640;
    wrap.classList.toggle('youmi-chatter-compact', tight);
    dock.classList.toggle('youmi-chatter-compact', tight);
  }
}

/** @deprecated kept for call sites; bubbles are never hidden for speech overlap. */
export function syncYoumiChatterDock(_suppressed: boolean): void {
  syncYoumiChatterLayout();
}

export function getYoumiChatterLoopTicks(): number {
  return loopTickCount;
}

export function startYoumiIdleChatter(
  surfaceMode: YoumiChatterSurface,
  speechDeferred: () => boolean,
): void {
  stopYoumiIdleChatter();
  surface = surfaceMode;
  speechDeferredFn = speechDeferred;
  loopTickCount = 0;
  activeLeft = true;
  nextLine = Math.random() < 0.5 ? 'moew' : 'bla';
  syncYoumiChatterLayout();
  resizeHandler = () => syncYoumiChatterLayout();
  window.addEventListener('resize', resizeHandler);
  visibilityHandler = () => {
    if (document.hidden) {
      cancelYoumiChatterSpeech();
      clearSpeakEmphasis();
    }
  };
  document.addEventListener('visibilitychange', visibilityHandler);
  scheduleVisualPulse();
  scheduleSpeakLoop();
}

export function stopYoumiIdleChatter(): void {
  window.clearInterval(visualTimer);
  window.clearTimeout(speakTimeout);
  visualTimer = 0;
  speakTimeout = 0;
  speechDeferredFn = null;
  speaking = false;
  cancelYoumiChatterSpeech();
  clearSpeakEmphasis();
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
  }
  if (visibilityHandler) {
    document.removeEventListener('visibilitychange', visibilityHandler);
    visibilityHandler = null;
  }
}