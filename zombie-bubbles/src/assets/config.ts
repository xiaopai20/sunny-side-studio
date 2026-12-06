/**
 * Central asset + gameplay config. Swap file paths here when kids add their own art/sounds.
 */
export const ASSET_CONFIG = {
  sounds: {
    pop: { type: 'synth' as const, id: 'pop' },
    wrongPop: { type: 'synth' as const, id: 'wrongPop' },
    yum: { type: 'synth' as const, id: 'yum' },
    levelUp: { type: 'synth' as const, id: 'levelUp' },
    hmm: { type: 'synth' as const, id: 'hmm' },
  },
  zombie: {
    /** Ellie's latest cute zombie drawing (start-screen credit). */
    designerArt: 'assets/zombie/ellie-zombie-cute.png',
    /** Earlier Ellie drawing kept in repo for reference. */
    designerArtLegacy: 'assets/zombie/ellie-zombie.png',
    designerArtYoumi: 'assets/zombie/youmi-zombie.png',
  },
  // Future: map hat id -> image path under public/assets/hats/
  hatImages: {} as Record<string, string>,
} as const;

export const HATS = [
  { id: 'none', label: 'No hat', unlockLevel: 1 },
  { id: 'bow', label: 'Pink bow', unlockLevel: 1 },
  { id: 'party', label: 'Party hat', unlockLevel: 2 },
  { id: 'flower', label: 'Flower crown', unlockLevel: 3 },
  { id: 'crown', label: 'Royal crown', unlockLevel: 4 },
  { id: 'wizard', label: 'Wizard hat', unlockLevel: 5 },
  { id: 'star', label: 'Star cap', unlockLevel: 6 },
] as const;

export type HatId = (typeof HATS)[number]['id'];

export const GAME_CONFIG = {
  brainsPerLevel: 10,
  baseBubbleSpeed: 28,
  speedPerLevel: 4,
  bubbleCountMin: 3,
  bubbleCountMax: 4,
  missesBeforeHint: 2,
  storageKey: 'baby-zombie-bubbles-v1',
} as const;

export const PROFILE_META = {
  ellie: {
    displayName: 'Ellie',
    subtitle: 'Year 2 · Big sums!',
    zombieTint: '#b8e8b8',
    accent: '#ff8fab',
  },
  youmi: {
    displayName: 'Youmi',
    subtitle: 'Kindergarten · Count & add!',
    zombieTint: '#c8f5b0',
    accent: '#ffd166',
  },
} as const;

export type ProfileId = keyof typeof PROFILE_META;

export function designerArtUrl(which: 'ellie' | 'youmi'): string {
  const base = import.meta.env.BASE_URL;
  const path =
    which === 'ellie'
      ? ASSET_CONFIG.zombie.designerArt
      : ASSET_CONFIG.zombie.designerArtYoumi;
  return `${base}${path}`;
}