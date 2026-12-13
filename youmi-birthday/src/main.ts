import './styles.css';
import { isAudioUnlocked, unlockAudio } from './audio/engine';
import { setSoundEnabled, toggleSoundEnabled } from './audio/settings';
import { ParticleCanvas } from './fx/particles';
import { bindElement, bindInteractive } from './interactions/bind';
import {
  balloonPool,
  buntingPool,
  cakePool,
  candlePool,
  crownPool,
  domePool,
  forestLightsPool,
  greetingPool,
  leafLeftPool,
  leafRightPool,
  miniCakePool,
  starCharmPool,
  violetBodyPool,
} from './interactions/reactions';
import { assembleScene } from './scene/buildScene';
import { unlockSpeech, warmupVoices } from './ui/speech';

function setupAudioUnlock(hint: HTMLElement): void {
  const tryUnlock = () => {
    unlockAudio();
    unlockSpeech();
    if (isAudioUnlocked()) hint.classList.add('hidden');
  };
  if (!isAudioUnlocked()) hint.classList.remove('hidden');
  ['pointerdown', 'click', 'keydown'].forEach((ev) => {
    window.addEventListener(ev, tryUnlock, { once: false, passive: true });
  });
}

function wireControls(root: HTMLElement): void {
  const toggle = root.querySelector<HTMLButtonElement>('#sound-toggle');
  toggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    unlockAudio();
    unlockSpeech();
    const on = toggleSoundEnabled();
    toggle.textContent = on ? '🔊 Sound' : '🔇 Muted';
    toggle.setAttribute('aria-pressed', String(on));
  });
}

function bindAllInteractions(root: HTMLElement, fx: ParticleCanvas): void {
  bindInteractive(root, '[data-interactive="violet"]', violetBodyPool, fx);
  bindInteractive(root, '[data-interactive="leaf-left"]', leafLeftPool, fx);
  bindInteractive(root, '[data-interactive="leaf-right"]', leafRightPool, fx);
  bindInteractive(root, '[data-interactive="stem"]', leafLeftPool, fx);
  bindInteractive(root, '[data-interactive="crown"]', crownPool, fx);
  bindInteractive(root, '[data-interactive="cake"]', cakePool, fx);
  bindInteractive(root, '[data-interactive="mini-cake"]', miniCakePool, fx);
  bindInteractive(root, '[data-interactive="dome"]', domePool, fx);
  bindInteractive(root, '[data-interactive="forest"]', forestLightsPool, fx);
  bindInteractive(root, '[data-interactive="star"]', starCharmPool, fx);
  bindInteractive(root, '[data-interactive="greeting"]', greetingPool, fx);

  root.querySelectorAll<HTMLElement>('[data-interactive^="balloon-"]').forEach((el) => {
    const id = Number(el.dataset.interactive?.split('-')[1] ?? 0);
    bindElement(el, balloonPool(id), fx);
  });

  root.querySelectorAll<HTMLElement>('[data-interactive^="flag-"]').forEach((el) => {
    const id = Number(el.dataset.interactive?.split('-')[1] ?? 0);
    bindElement(el, buntingPool(id), fx);
  });

  root.querySelectorAll<HTMLElement>('[data-interactive^="candle-"]').forEach((el) => {
    const id = Number(el.dataset.interactive?.split('-')[1] ?? 0);
    bindElement(el, candlePool(id), fx);
  });
}

function main(): void {
  const app = document.getElementById('app');
  const canvas = document.getElementById('fx-canvas') as HTMLCanvasElement | null;
  if (!app || !canvas) return;

  setSoundEnabled(true);
  warmupVoices();
  app.innerHTML = assembleScene();

  const hint = app.querySelector<HTMLElement>('#sound-hint');
  if (hint) setupAudioUnlock(hint);

  wireControls(app);
  const fx = new ParticleCanvas(canvas);
  bindAllInteractions(app, fx);

  window.addEventListener('beforeunload', () => fx.destroy());
}

main();