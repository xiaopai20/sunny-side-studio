import { isMuted, setMuted } from '../storage/profile';

let ctx: AudioContext | null = null;

function ac(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

export function getAudioContext(): AudioContext {
  return ac();
}

export function ensureAudio(): void {
  void ac().resume();
}

export function toggleMute(): boolean {
  const next = !isMuted();
  setMuted(next);
  if (!next) {
    ensureAudio();
    playUnmuteChirp();
  }
  return next;
}

/** Short ping so unmute feels responsive. */
export function playUnmuteChirp(): void {
  if (isMuted()) return;
  tone(660, 0.06, 'sine', 0.1);
  setTimeout(() => tone(880, 0.08, 'triangle', 0.08), 50);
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

/** Cartoon spring sound for silly wrong-answer moments. */
export function playCartoonBoing(): void {
  if (isMuted()) return;
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(320, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(780, c.currentTime + 0.12);
  o.frequency.exponentialRampToValueAtTime(260, c.currentTime + 0.35);
  g.gain.setValueAtTime(0.14, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.4);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.42);
}

/** Cartoon wah-wah slide for dizzy / goofy moments. */
/** Tiny mouth pop when Youmi chatter speaks. */
export function playMouthBlub(): void {
  if (isMuted()) return;
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(520, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(280, c.currentTime + 0.07);
  g.gain.setValueAtTime(0.09, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.1);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.11);
}

export function playCartoonWah(): void {
  if (isMuted()) return;
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(420, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(180, c.currentTime + 0.28);
  o.frequency.exponentialRampToValueAtTime(260, c.currentTime + 0.42);
  g.gain.setValueAtTime(0.07, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.45);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.48);
}