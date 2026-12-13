import type { ParticleCanvas } from '../fx/particles';
import { hasVoiceLine, showSpeechBubble, speakLine } from '../ui/speech';
import type { ReactionPool } from './reactions';

const COOLDOWN_MS = 400;
const cooldowns = new WeakMap<HTMLElement, number>();

function canFire(el: HTMLElement): boolean {
  const now = performance.now();
  const last = cooldowns.get(el) ?? 0;
  if (now - last < COOLDOWN_MS) return false;
  cooldowns.set(el, now);
  return true;
}

const ANIM_MS = 750;

function applyReaction(el: HTMLElement, pool: ReactionPool, fx: ParticleCanvas): void {
  if (!canFire(el)) return;
  const reaction = pool.pick();
  el.classList.remove(...Array.from(el.classList).filter((c) => c.startsWith('react-')));
  void el.offsetWidth;
  el.classList.add(reaction.anim);
  reaction.run(el, fx);
  if (hasVoiceLine(reaction.line)) void speakLine(reaction.line);
  showSpeechBubble(el, reaction.line);
  window.setTimeout(() => {
    el.classList.remove(reaction.anim);
  }, ANIM_MS);
}

const hoverCapable = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export function bindElement(el: HTMLElement, pool: ReactionPool, fx: ParticleCanvas): void {
  el.classList.add('interactive');
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
  if (!el.hasAttribute('role')) el.setAttribute('role', 'button');

  if (hoverCapable()) {
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') {
        e.stopPropagation();
        applyReaction(el, pool, fx);
      }
    });
  }
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    applyReaction(el, pool, fx);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      applyReaction(el, pool, fx);
    }
  });
}

export function bindInteractive(
  root: HTMLElement,
  selector: string,
  pool: ReactionPool,
  fx: ParticleCanvas,
): void {
  root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    bindElement(el, pool, fx);
  });
}