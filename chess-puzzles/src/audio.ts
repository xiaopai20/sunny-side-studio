import { requestStoragePersist } from './progressPersistence';

let muted = false;
let unlocked = false;
let ctx: AudioContext | null = null;

export function isMuted(): boolean {
  return muted;
}

export function toggleMute(): boolean {
  muted = !muted;
  return muted;
}

/** Call from a real user gesture (button click), not on page load. */
export function unlockAudioFromTap(): void {
  requestStoragePersist();
  if (unlocked) return;
  unlocked = true;
  try {
    ctx = new AudioContext();
    void ctx.resume();
  } catch {
    /* ignore */
  }
}

function beep(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  if (muted || !ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = gain;
  o.connect(g);
  g.connect(ctx.destination);
  const t = ctx.currentTime;
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.start(t);
  o.stop(t + dur);
}

export function playHappySuccess() {
  beep(523, 0.12);
  setTimeout(() => beep(659, 0.12), 80);
  setTimeout(() => beep(784, 0.18), 160);
}

export function playGentleWrong() {
  beep(330, 0.15, 'triangle', 0.08);
}

export function playHintPing() {
  beep(880, 0.08, 'sine', 0.06);
}

export function speakText(text: string, force = false) {
  if (typeof speechSynthesis === 'undefined') return;
  if (muted && !force) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.92;
  u.pitch = 1.05;
  speechSynthesis.speak(u);
}

export function speakInstruction(text: string) {
  speakText(text);
}