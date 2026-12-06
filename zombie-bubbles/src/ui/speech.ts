import { isMuted } from '../storage/profile';
import { setMusicDucked } from '../audio/music';

let duckCount = 0;
let prioritySpeechUntil = 0;
let chatterUtterance: SpeechSynthesisUtterance | null = null;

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
  chatterUtterance = null;
  duckCount = 0;
  setMusicDucked(false);
  prioritySpeechUntil = 0;
}

export function markPrioritySpeech(durationMs = 3200): void {
  prioritySpeechUntil = performance.now() + durationMs;
}

export function isPrioritySpeechActive(): boolean {
  if (performance.now() < prioritySpeechUntil) return true;
  if (!('speechSynthesis' in window)) return false;
  return window.speechSynthesis.speaking;
}

function pickVoice(langPrefix = 'en'): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang.startsWith(langPrefix));
}

function pickPlayfulVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const prefs = [
    'Samantha',
    'Karen',
    'Moira',
    'Tessa',
    'Google UK English Female',
    'Junior',
    'Google US English',
  ];
  for (const name of prefs) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return pickVoice();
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
    chatterUtterance = null;
    duckCount = 0;
    setMusicDucked(false);
    markPrioritySpeech(2800);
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
  markPrioritySpeech(Math.max(2800, text.length * 55));
  void speakUtterance(text, { rate: 0.92, pitch: 1.05 });
}

/** Silly wrong-answer line — respects SFX mute. */
export function speakGoofyLine(
  text: string,
  spokenText?: string,
): Promise<void> {
  if (isMuted()) return Promise.resolve();
  markPrioritySpeech(3200);
  return speakUtterance(spokenText ?? text, { rate: 1.14, pitch: 1.68 });
}

/** Youmi idle chatter — respects SFX mute; ducks music, does not cancel question speech. */
export function speakYoumiChatter(line: 'moew' | 'bla'): Promise<void> {
  if (isMuted() || isPrioritySpeechActive()) return Promise.resolve();
  const text = line === 'moew' ? 'Meeow!' : 'Bla bla bla!';
  const rate = 1.02 + Math.random() * 0.14;
  const pitch = 1.82 + Math.random() * 0.18;
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      resolve();
      return;
    }
    beginDuck();
    const u = new SpeechSynthesisUtterance(text);
    chatterUtterance = u;
    u.rate = rate;
    u.pitch = pitch;
    const voice = pickPlayfulVoice();
    if (voice) u.voice = voice;
    const done = () => {
      if (chatterUtterance === u) chatterUtterance = null;
      endDuck();
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  });
}

export function cancelYoumiChatterSpeech(): void {
  if (!chatterUtterance || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  chatterUtterance = null;
  endDuck();
}

export function warmupVoices(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
  }
}

/** iOS Safari needs a user-gesture utterance before idle speech can run. */
export function unlockSpeechFromUserGesture(): void {
  if (!('speechSynthesis' in window)) return;
  const voices = window.speechSynthesis.getVoices();
  void voices;
  window.speechSynthesis.resume?.();
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0.01;
  u.rate = 10;
  const done = () => {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
  };
  u.onend = done;
  u.onerror = done;
  window.speechSynthesis.speak(u);
}