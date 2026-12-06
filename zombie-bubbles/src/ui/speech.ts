import { isMuted } from '../storage/profile';
import { setMusicDucked } from '../audio/music';

let duckCount = 0;

function beginDuck(): void {
  duckCount += 1;
  if (duckCount === 1) setMusicDucked(true);
}

function endDuck(): void {
  duckCount = Math.max(0, duckCount - 1);
  if (duckCount === 0) setMusicDucked(false);
}

export function cancelSpeech(): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  duckCount = 0;
  setMusicDucked(false);
}

function pickVoice(langPrefix = 'en'): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang.startsWith(langPrefix));
}

function speakUtterance(
  text: string,
  opts: { rate: number; pitch: number },
): Promise<void> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    duckCount = 0;
    setMusicDucked(false);
    beginDuck();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = opts.rate;
    u.pitch = opts.pitch;
    const voice = pickVoice();
    if (voice) u.voice = voice;
    const done = () => {
      endDuck();
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  });
}

/** Question read-aloud (always available from the 🔈 button). */
export function speakQuestion(text: string): void {
  void speakUtterance(text, { rate: 0.92, pitch: 1.05 });
}

/** Silly wrong-answer line — respects SFX mute. */
export function speakGoofyLine(
  text: string,
  spokenText?: string,
): Promise<void> {
  if (isMuted()) return Promise.resolve();
  return speakUtterance(spokenText ?? text, { rate: 1.14, pitch: 1.68 });
}

export function warmupVoices(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
  }
}