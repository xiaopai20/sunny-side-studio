import type { ProfileId } from '../assets/config';
import { rewardForLevel, lookupReward } from '../rewards';

/** How many level stones to show on the path (grows as kids advance). */
export function levelMapMaxStone(highestLevel: number): number {
  return Math.min(36, Math.max(12, highestLevel + 6));
}

export type LevelStoneState =
  | 'locked'
  | 'goal'
  | 'unlocked'
  | 'replay';

export function stoneState(
  stoneLevel: number,
  highestLevel: number,
): LevelStoneState {
  if (stoneLevel > highestLevel + 1) return 'locked';
  if (stoneLevel === highestLevel + 1) return 'goal';
  if (stoneLevel < highestLevel) return 'replay';
  return 'unlocked';
}

export function isPracticeSession(
  playLevel: number,
  savedHighestLevel: number,
): boolean {
  return playLevel < savedHighestLevel;
}

export function rewardEmojiForLevel(_profile: ProfileId, level: number): string {
  if (level < 2) return '⭐';
  const r = rewardForLevel(level) ?? lookupReward(`proc-l${level}`);
  return r?.emoji ?? '🎁';
}