import { isSoundEnabled } from '../audio/settings';

let voicesReady = false;

export function warmupVoices(): void {
  if (!('speechSynthesis' in window)) return;
  const load = () => {
    void window.speechSynthesis.getVoices();
    voicesReady = true;
  };
  load();
  window.speechSynthesis.onvoiceschanged = load;
}

export function unlockSpeech(): void {
  warmupVoices();
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const prefs = ['Samantha', 'Karen', 'Google UK English Female', 'Junior', 'Tessa'];
  for (const name of prefs) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return voices.find((v) => v.lang.startsWith('en'));
}

/** Spoken text only — keeps on-screen "Youmi" / "YOUMI" unchanged in bubbles. */
export function speechTextForUtterance(text: string): string {
  return text.replace(/\byoumi\b/gi, 'You me');
}

export function speakLine(text: string, pitch = 1.35, rate = 1.05): void {
  if (!isSoundEnabled() || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speechTextForUtterance(text));
  u.rate = rate;
  u.pitch = pitch;
  const voice = pickVoice();
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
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
  return voicesReady;
}