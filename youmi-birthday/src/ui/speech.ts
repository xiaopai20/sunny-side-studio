import { getAudioContext, isAudioUnlocked, unlockAudio } from '../audio/engine';
import { isSoundEnabled } from '../audio/settings';
import voiceManifest from '../voices/manifest.json';

const LINE_TO_FILE: Record<string, string> = voiceManifest;

const bufferCache = new Map<string, AudioBuffer>();
let prefetchStarted = false;
let currentSource: AudioBufferSourceNode | null = null;
let currentGain: GainNode | null = null;

export function warmupVoices(): void {
  /* Pre-recorded MP3s — no speechSynthesis warmup. */
}

function voiceUrl(filename: string): string {
  const base = import.meta.env.BASE_URL || './';
  const root = base.endsWith('/') ? base : `${base}/`;
  return `${root}voices/${filename}`;
}

export function unlockSpeech(): void {
  unlockAudio();
  if (!prefetchStarted && isAudioUnlocked()) {
    prefetchStarted = true;
    void prefetchAllVoices();
  }
}

async function prefetchAllVoices(): Promise<void> {
  const files = [...new Set(Object.values(LINE_TO_FILE))];
  await Promise.all(files.map((f) => loadBuffer(f).catch(() => undefined)));
}

function stopCurrentVoice(): void {
  if (currentSource) {
    try {
      currentSource.stop(0);
    } catch {
      /* already stopped */
    }
    currentSource.disconnect();
    currentSource = null;
  }
  if (currentGain) {
    currentGain.disconnect();
    currentGain = null;
  }
}

async function loadBuffer(filename: string): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(filename);
  if (cached) return cached;
  const ac = getAudioContext();
  if (!ac) return null;
  const res = await fetch(voiceUrl(filename));
  if (!res.ok) return null;
  const data = await res.arrayBuffer();
  const buf = await ac.decodeAudioData(data.slice(0));
  bufferCache.set(filename, buf);
  return buf;
}

export function hasVoiceLine(text: string): boolean {
  return Object.prototype.hasOwnProperty.call(LINE_TO_FILE, text);
}

export async function speakLine(text: string): Promise<void> {
  if (!isSoundEnabled()) return;
  const file = LINE_TO_FILE[text];
  if (!file) return;

  unlockSpeech();
  const ac = getAudioContext();
  if (!ac || !isAudioUnlocked()) return;

  stopCurrentVoice();

  const buffer = await loadBuffer(file);
  if (!buffer) return;

  if (ac.state === 'suspended') await ac.resume();

  const source = ac.createBufferSource();
  const gain = ac.createGain();
  gain.gain.value = 1;
  source.buffer = buffer;
  source.connect(gain);
  gain.connect(ac.destination);
  source.onended = () => {
    if (currentSource === source) {
      currentSource = null;
      currentGain = null;
    }
  };
  currentSource = source;
  currentGain = gain;
  source.start(0);
}

let bubbleEl: HTMLDivElement | null = null;

export function showSpeechBubble(anchor: HTMLElement, text: string): void {
  if (!bubbleEl) {
    bubbleEl = document.createElement('div');
    bubbleEl.className = 'speech-bubble';
    bubbleEl.setAttribute('role', 'status');
    document.body.appendChild(bubbleEl);
  }
  const rect = anchor.getBoundingClientRect();
  bubbleEl.textContent = text;
  bubbleEl.classList.remove('hidden');
  const cx = rect.left + rect.width / 2;
  const top = rect.top - 8;
  bubbleEl.style.left = `${Math.max(12, Math.min(window.innerWidth - 12, cx))}px`;
  bubbleEl.style.top = `${Math.max(48, top)}px`;
  bubbleEl.style.transform = 'translate(-50%, -100%)';
  clearTimeout((bubbleEl as HTMLDivElement & { _t?: number })._t);
  (bubbleEl as HTMLDivElement & { _t?: number })._t = window.setTimeout(() => {
    bubbleEl?.classList.add('hidden');
  }, 2800);
}

export function isVoicesReady(): boolean {
  return prefetchStarted && bufferCache.size > 0;
}