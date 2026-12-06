/** Decorative moew / Bla Bla Bla bubbles (Youmi only) — always on in play, never spoken. */

let activeTimer = 0;
let activeLeft = true;
let resizeHandler: (() => void) | null = null;

const STROKE = '#58a85c';
const FILL = '#fffef6';

/** Puffy crayon bubble + tail toward the zombie (viewBox 0 0 170 115). */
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

export function youmiChatterGameMarkup(): string {
  const moew = `<span class="youmi-moew-label">moew</span>`;
  const bla = `<span class="youmi-bla-cycle" aria-hidden="true">
    <span class="youmi-bla-frame"><span class="youmi-bla-line">Bla</span></span>
    <span class="youmi-bla-frame"><span class="youmi-bla-line">Bla Bla</span></span>
    <span class="youmi-bla-frame youmi-bla-frame--full">
      <span class="youmi-bla-line">Bla Bla</span>
      <span class="youmi-bla-line">Bla</span>
    </span>
  </span>`;
  return `
    <div class="youmi-side-chatter youmi-chatter-active-left" data-youmi-chatter aria-hidden="true">
      <div class="youmi-chatter-slot youmi-chatter-slot--left">
        ${gameBubble('left', moew)}
      </div>
      <div class="youmi-chatter-slot youmi-chatter-slot--right">
        ${gameBubble('right', bla)}
      </div>
    </div>`;
}

export function youmiChatterCardMarkup(): string {
  return `
    <div class="youmi-card-chatter" aria-hidden="true">
      <div class="youmi-chatter-card-pair youmi-chatter-card-pair--left">
        ${chatterSvg('left', true)}
        <span class="youmi-chatter-card-text">moew</span>
      </div>
      <div class="youmi-chatter-card-pair youmi-chatter-card-pair--right">
        ${chatterSvg('right', true)}
        <span class="youmi-chatter-card-text">Bla Bla<br/>Bla</span>
      </div>
    </div>`;
}

function chatterEl(): HTMLElement | null {
  return document.querySelector('[data-youmi-chatter]');
}

function applyActiveSide(): void {
  const wrap = chatterEl();
  if (!wrap) return;
  wrap.classList.toggle('youmi-chatter-active-left', activeLeft);
  wrap.classList.toggle('youmi-chatter-active-right', !activeLeft);
}

export function syncYoumiChatterDock(suppressed: boolean): void {
  const dock = document.getElementById('zombie-dock');
  const wrap = chatterEl();
  if (!dock || !wrap) return;
  dock.classList.toggle('youmi-chatter-suppressed', suppressed);
  wrap.classList.toggle('youmi-chatter-hidden', suppressed);
  updateChatterCompact();
  if (!suppressed) applyActiveSide();
}

function updateChatterCompact(): void {
  const wrap = chatterEl();
  const dock = document.getElementById('zombie-dock');
  if (!wrap || !dock) return;
  const portrait = window.matchMedia('(orientation: portrait)').matches;
  const tight =
    window.innerWidth < 420 ||
    (portrait && window.innerWidth < 560) ||
    window.innerHeight < 640;
  wrap.classList.toggle('youmi-chatter-compact', tight);
  dock.classList.toggle('youmi-chatter-compact', tight);
}

export function startYoumiIdleChatter(suppressed: () => boolean): void {
  stopYoumiIdleChatter();
  activeLeft = true;
  applyActiveSide();
  updateChatterCompact();
  resizeHandler = () => updateChatterCompact();
  window.addEventListener('resize', resizeHandler);

  activeTimer = window.setInterval(() => {
    if (suppressed()) return;
    activeLeft = !activeLeft;
    applyActiveSide();
  }, 1500);
}

export function stopYoumiIdleChatter(): void {
  window.clearInterval(activeTimer);
  activeTimer = 0;
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
  }
}