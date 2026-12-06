import {
  GAME_CONFIG,
  HATS,
  type HatId,
  type ProfileId,
} from '../assets/config';

export interface ProfileState {
  level: number;
  brainPieces: number;
  hatsUnlocked: HatId[];
  equippedHat: HatId;
  missStreakOnQuestion: number;
}

const defaultProfile = (): ProfileState => ({
  level: 1,
  brainPieces: 0,
  hatsUnlocked: ['none', 'bow'],
  equippedHat: 'bow',
  missStreakOnQuestion: 0,
});

interface SaveRoot {
  ellie: ProfileState;
  youmi: ProfileState;
  muted: boolean;
}

function loadRoot(): SaveRoot {
  try {
    const raw = localStorage.getItem(GAME_CONFIG.storageKey);
    if (!raw) return freshRoot();
    const parsed = JSON.parse(raw) as Partial<SaveRoot>;
    return {
      ellie: { ...defaultProfile(), ...parsed.ellie },
      youmi: { ...defaultProfile(), ...parsed.youmi },
      muted: parsed.muted ?? false,
    };
  } catch {
    return freshRoot();
  }
}

function freshRoot(): SaveRoot {
  return {
    ellie: defaultProfile(),
    youmi: defaultProfile(),
    muted: false,
  };
}

let root = loadRoot();

export function getProfile(id: ProfileId): ProfileState {
  root = loadRoot();
  return { ...root[id] };
}

export function saveProfile(id: ProfileId, state: ProfileState): void {
  root[id] = { ...state };
  persist();
}

export function isMuted(): boolean {
  return root.muted;
}

export function setMuted(muted: boolean): void {
  root.muted = muted;
  persist();
}

function persist(): void {
  localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(root));
}

export function applyBrainPiece(id: ProfileId): {
  leveledUp: boolean;
  newHat: HatId | null;
  state: ProfileState;
} {
  const s = { ...root[id] };
  s.brainPieces += 1;
  let leveledUp = false;
  let newHat: HatId | null = null;

  if (s.brainPieces >= GAME_CONFIG.brainsPerLevel) {
    leveledUp = true;
    s.brainPieces = 0;
    s.level += 1;
    const unlock = HATS.find(
      (h) => h.unlockLevel === s.level && !s.hatsUnlocked.includes(h.id),
    );
    if (unlock) {
      s.hatsUnlocked = [...s.hatsUnlocked, unlock.id];
      s.equippedHat = unlock.id;
      newHat = unlock.id;
    }
  }

  root[id] = s;
  persist();
  return { leveledUp, newHat, state: s };
}

export function loseBrainPiece(id: ProfileId): {
  lost: boolean;
  state: ProfileState;
} {
  const s = { ...root[id] };
  if (s.brainPieces <= 0) {
    return { lost: false, state: s };
  }
  s.brainPieces -= 1;
  root[id] = s;
  persist();
  return { lost: true, state: s };
}

export function zombieScale(level: number): number {
  return Math.min(1.75, 1.55 + (level - 1) * 0.03);
}