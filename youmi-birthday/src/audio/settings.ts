let soundEnabled = true;

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(on: boolean): void {
  soundEnabled = on;
}

export function toggleSoundEnabled(): boolean {
  soundEnabled = !soundEnabled;
  return soundEnabled;
}