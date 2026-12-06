import { isMuted, setMuted } from '../storage/profile';

let ctx: AudioContext | null = null;

function ac(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

export function ensureAudio(): void {
  void ac().resume();
}

export function toggleMute(): boolean {
  const next = !isMuted();
  setMuted(next);
  return next;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = 'sine',
  gain = 0.15,
): void {
  if (isMuted()) return;
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

export function playPop(correct: boolean): void {
  if (isMuted()) return;
  if (correct) {
    tone(520, 0.08, 'triangle', 0.12);
    setTimeout(() => tone(780, 0.1, 'sine', 0.1), 40);
  } else {
    tone(280, 0.12, 'sine', 0.08);
  }
}

export function playYum(): void {
  if (isMuted()) return;
  [400, 500, 650].forEach((f, i) => {
    setTimeout(() => tone(f, 0.1, 'triangle', 0.1), i * 70);
  });
}

export function playHmm(): void {
  if (isMuted()) return;
  tone(220, 0.2, 'sine', 0.08);
}

export function playLevelUp(): void {
  if (isMuted()) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.2, 'square', 0.08), i * 120));
}