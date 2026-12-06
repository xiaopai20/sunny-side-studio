import { getAudioContext, ensureAudio } from './sounds';
import { isMusicEnabled, setMusicEnabled } from '../storage/profile';

/** Pentatonic C-major music-box loop (soft, calm). */
const MELODY_HZ = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
const NOTE_LEN = 0.38;
const NOTE_GAP = 0.12;
const BASE_VOL = 0.032;

let masterGain: GainNode | null = null;
let duckGain: GainNode | null = null;
let running = false;
let armed = false;
let schedulerId = 0;
let nextNoteTime = 0;
let noteIndex = 0;
let duckDepth = 1;
let tabHidden = false;

function chain(): void {
  const c = getAudioContext();
  if (masterGain) return;
  masterGain = c.createGain();
  duckGain = c.createGain();
  duckGain.gain.value = 1;
  masterGain.gain.value = isMusicEnabled() ? BASE_VOL : 0;
  duckGain.connect(masterGain);
  masterGain.connect(c.destination);
}

function schedulerTick(): void {
  if (!running || !duckGain) return;
  const c = getAudioContext();
  const horizon = c.currentTime + 0.18;
  while (nextNoteTime < horizon) {
    const freq = MELODY_HZ[noteIndex % MELODY_HZ.length]!;
    playNote(nextNoteTime, freq);
    nextNoteTime += NOTE_LEN + NOTE_GAP;
    noteIndex += 1;
  }
}

function playNote(when: number, freq: number): void {
  if (!duckGain) return;
  const c = getAudioContext();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  const atk = 0.025;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(0.85, when + atk);
  g.gain.exponentialRampToValueAtTime(0.08, when + NOTE_LEN * 0.85);
  g.gain.exponentialRampToValueAtTime(0.001, when + NOTE_LEN);
  o.connect(g);
  g.connect(duckGain);
  o.start(when);
  o.stop(when + NOTE_LEN + 0.02);
}

function applyMasterVolume(): void {
  if (!masterGain) return;
  const c = getAudioContext();
  const target = running && isMusicEnabled() && !tabHidden ? BASE_VOL : 0;
  masterGain.gain.cancelScheduledValues(c.currentTime);
  masterGain.gain.linearRampToValueAtTime(target, c.currentTime + 0.15);
}

export function armMusicFromUserGesture(): void {
  if (armed) return;
  armed = true;
  ensureAudio();
  chain();
  if (isMusicEnabled() && !tabHidden) startMusicLoop();
}

export function startMusicLoop(): void {
  if (!armed || !isMusicEnabled() || tabHidden) return;
  ensureAudio();
  chain();
  if (running) return;
  running = true;
  const c = getAudioContext();
  nextNoteTime = c.currentTime + 0.05;
  noteIndex = 0;
  applyMasterVolume();
  schedulerId = window.setInterval(schedulerTick, 40);
}

export function stopMusicLoop(): void {
  running = false;
  window.clearInterval(schedulerId);
  applyMasterVolume();
}

export function toggleMusicEnabled(): boolean {
  const next = !isMusicEnabled();
  setMusicEnabled(next);
  if (next && armed && !tabHidden) startMusicLoop();
  else if (!next) stopMusicLoop();
  applyMasterVolume();
  return next;
}

export function setMusicDucked(ducked: boolean): void {
  if (!duckGain) chain();
  if (!duckGain) return;
  const c = getAudioContext();
  const target = ducked ? 0.22 : 1;
  if (target === duckDepth) return;
  duckDepth = target;
  duckGain.gain.cancelScheduledValues(c.currentTime);
  duckGain.gain.linearRampToValueAtTime(target, c.currentTime + 0.12);
}

export function onTabVisibilityChange(hidden: boolean): void {
  tabHidden = hidden;
  if (hidden) stopMusicLoop();
  else if (armed && isMusicEnabled()) startMusicLoop();
  else applyMasterVolume();
}