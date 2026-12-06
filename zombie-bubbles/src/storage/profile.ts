import { GAME_CONFIG, type ProfileId } from '../assets/config';
import {
  defaultEquipped,
  equipReward,
  normalizeProfile,
  rewardForLevel,
  type EquippedCosmetics,
  type Reward,
} from '../rewards';

export interface ProfileState {
  level: number;
  brainPieces: number;
  missStreakOnQuestion: number;
  unlocked: string[];
  equipped: EquippedCosmetics;
  retroNoticePending?: number;
  rewardsRetroShown?: boolean;
}

const defaultProfile = (): ProfileState => ({
  level: 1,
  brainPieces: 0,
  missStreakOnQuestion: 0,
  unlocked: [
    'hat-none',
    'hat-bow',
    'extra-none',
    'scarf-none',
    'colour-default',
    'pet-none',
  ],
  equipped: defaultEquipped(),
});

interface LegacyProfile {
  level?: number;
  brainPieces?: number;
  missStreakOnQuestion?: number;
  hatsUnlocked?: string[];
  equippedHat?: string;
  unlocked?: string[];
  equipped?: EquippedCosmetics;
  retroNoticePending?: number;
  rewardsRetroShown?: boolean;
}

interface SaveRoot {
  ellie: ProfileState;
  youmi: ProfileState;
  muted: boolean;
  musicEnabled: boolean;
}

function normalizeLoaded(p: LegacyProfile): ProfileState {
  const legacy = {
    ...defaultProfile(),
    level: p.level ?? 1,
    brainPieces: p.brainPieces ?? 0,
    missStreakOnQuestion: p.missStreakOnQuestion ?? 0,
    unlocked: p.unlocked ?? [],
    equipped: p.equipped ?? defaultEquipped(),
    retroNoticePending: p.retroNoticePending,
    rewardsRetroShown: p.rewardsRetroShown,
    hatsUnlocked: p.hatsUnlocked,
    equippedHat: p.equippedHat,
  };
  return normalizeProfile(legacy as ProfileState).state;
}

function loadRoot(): SaveRoot {
  try {
    const raw = localStorage.getItem(GAME_CONFIG.storageKey);
    if (!raw) return freshRoot();
    const parsed = JSON.parse(raw) as Partial<SaveRoot>;
    return {
      ellie: normalizeLoaded(parsed.ellie ?? {}),
      youmi: normalizeLoaded(parsed.youmi ?? {}),
      muted: parsed.muted ?? false,
      musicEnabled: parsed.musicEnabled ?? true,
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
    musicEnabled: true,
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

export function clearRetroNotice(id: ProfileId): void {
  const s = { ...root[id], retroNoticePending: 0, rewardsRetroShown: true };
  root[id] = s;
  persist();
}

export function isMuted(): boolean {
  return root.muted;
}

export function setMuted(muted: boolean): void {
  root.muted = muted;
  persist();
}

export function isMusicEnabled(): boolean {
  return root.musicEnabled;
}

export function setMusicEnabled(enabled: boolean): void {
  root.musicEnabled = enabled;
  persist();
}

function persist(): void {
  localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(root));
}

export function applyBrainPiece(id: ProfileId): {
  leveledUp: boolean;
  newReward: Reward | null;
  state: ProfileState;
} {
  const s = { ...root[id] };
  s.brainPieces += 1;
  let leveledUp = false;
  let newReward: Reward | null = null;

  if (s.brainPieces >= GAME_CONFIG.brainsPerLevel) {
    leveledUp = true;
    s.brainPieces = 0;
    s.level += 1;
    const reward = rewardForLevel(s.level);
    if (reward) {
      if (!s.unlocked.includes(reward.id)) {
        s.unlocked = [...s.unlocked, reward.id];
      }
      s.equipped = equipReward(s.equipped, reward);
      newReward = reward;
    }
  }

  root[id] = s;
  persist();
  return { leveledUp, newReward, state: s };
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

/** Parent override: set saved highest level (also clears brains for that step). */
export function setProfileProgressLevel(
  id: ProfileId,
  level: number,
): ProfileState {
  const clamped = Math.max(1, Math.min(99, Math.floor(level)));
  const s = { ...root[id], level: clamped, brainPieces: 0 };
  root[id] = s;
  persist();
  return { ...s };
}