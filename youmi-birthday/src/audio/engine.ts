import { isSoundEnabled } from './settings';

let ctx: AudioContext | null = null;
let unlocked = false;

export function getAudioContext(): AudioContext | null {
  return ctx;
}

export function isAudioUnlocked(): boolean {
  return unlocked;
}

export function unlockAudio(): void {
  if (!ctx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) ctx = new Ctx();
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  unlocked = true;
}

function ensureCtx(): AudioContext | null {
  if (!unlocked || !ctx) return null;
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType,
  gain = 0.12,
  detune = 0,
): void {
  if (!isSoundEnabled()) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.detune.setValueAtTime(detune, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

export function playChime(pitch = 1): void {
  const base = 523.25 * pitch;
  tone(base, 0.35, 'sine', 0.1);
  setTimeout(() => tone(base * 1.25, 0.3, 'sine', 0.08), 80);
}

export function playHarpArpeggio(seed = 0): void {
  const notes = [261.63, 329.63, 392, 523.25, 659.25];
  const start = seed % notes.length;
  for (let i = 0; i < 5; i++) {
    setTimeout(() => playChime(notes[(start + i) % notes.length]! / 523.25), i * 70);
  }
}

export function playPop(): void {
  if (!isSoundEnabled()) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.frequency.setValueAtTime(180, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);
  g.gain.setValueAtTime(0.15, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.2);
}

export function playBoing(pitch = 1): void {
  if (!isSoundEnabled()) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(120 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(420 * pitch, t + 0.08);
  osc.frequency.exponentialRampToValueAtTime(180 * pitch, t + 0.25);
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.35);
}

export function playSparkle(): void {
  for (let i = 0; i < 4; i++) {
    setTimeout(() => tone(1200 + Math.random() * 800, 0.08, 'sine', 0.04), i * 40);
  }
}

export function playXylophoneNote(semitone: number): void {
  const freqs = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
  const f = freqs[semitone % freqs.length] ?? 523.25;
  tone(f, 0.25, 'triangle', 0.11);
}

export function playWishChime(): void {
  playChime(1);
  setTimeout(() => playChime(1.33), 120);
  setTimeout(() => playChime(1.5), 240);
}

export function playFanfare(): void {
  const chords = [523.25, 659.25, 783.99, 1046.5];
  chords.forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.09), i * 100));
}

const birthdayMelody = [261.63, 261.63, 293.66, 261.63, 349.23, 329.63];

export function playBirthdayPhrase(step = 0): void {
  const f = birthdayMelody[step % birthdayMelody.length] ?? 261.63;
  tone(f, 0.28, 'sine', 0.1);
}

export function playCelesta(): void {
  [392, 523.25, 659.25].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.07), i * 130));
}

export function playSqueak(): void {
  tone(800 + Math.random() * 200, 0.1, 'sine', 0.08);
}