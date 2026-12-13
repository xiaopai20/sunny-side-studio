import './styles.css';
import { isAudioUnlocked, unlockAudio } from './audio/engine';
import { setSoundEnabled, toggleSoundEnabled } from './audio/settings';
import { ParticleCanvas } from './fx/particles';
import { bindElement } from './interactions/bind';
import { poolForHotspot } from './interactions/pools';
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

function bindAllHotspots(root: HTMLElement, fx: ParticleCanvas): void {
  root.querySelectorAll<HTMLElement>('.hotspot[data-interactive]').forEach((el) => {
    const id = el.dataset.interactive ?? '';
    const poolIndex = el.dataset.poolIndex
      ? Number(el.dataset.poolIndex)
      : undefined;
    bindElement(el, poolForHotspot(id, poolIndex), fx);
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
  bindAllHotspots(app, fx);

  window.addEventListener('beforeunload', () => fx.destroy());
}

main();