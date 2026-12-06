import { brainChunkMarkup } from './brain';

/** Animate the last filled meter chunk falling away after a wrong answer. */
export function spawnBrainDropFx(): void {
  const chunks = document.querySelectorAll('.brain-bar .brain-chunk.filled');
  const chunk = chunks[chunks.length - 1] as HTMLElement | undefined;
  if (!chunk) return;
  const r = chunk.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'brain-drop-fx';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = brainChunkMarkup(true);
  el.style.setProperty('--drop-x', `${r.left + r.width / 2}px`);
  el.style.setProperty('--drop-y', `${r.top + r.height / 2}px`);
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('run'));
  window.setTimeout(() => el.remove(), 1200);
}