import type { ProfileState } from '../storage/profile';
import { HANDCRAFTED_REWARDS, STARTER_UNLOCKS } from './catalog';
import { allRewardsThroughLevel, rewardForLevel } from './procedural';
import type { EquippedCosmetics, Reward } from './types';
import { NONE_IDS } from './types';

const LEGACY_HAT_MAP: Record<string, string> = {
  none: 'hat-none',
  bow: 'hat-bow',
  party: 'hat-party',
  flower: 'hat-flower',
  crown: 'hat-crown',
  wizard: 'hat-wizard',
  star: 'hat-star',
};

function legacyHatId(id: string): string {
  return LEGACY_HAT_MAP[id] ?? (id.startsWith('hat-') ? id : `hat-${id}`);
}

export function defaultEquipped(): EquippedCosmetics {
  return { ...NONE_IDS, hat: 'hat-bow' };
}

type LegacyProfileState = ProfileState & {
  hatsUnlocked?: string[];
  equippedHat?: string;
};

export function normalizeProfile(raw: LegacyProfileState): {
  state: ProfileState;
  retroNew: number;
} {
  const s = { ...raw } as LegacyProfileState;
  const unlocked = new Set<string>([...STARTER_UNLOCKS]);

  if (s.unlocked?.length) {
    for (const id of s.unlocked) unlocked.add(id);
  }
  if (s.hatsUnlocked?.length) {
    for (const h of s.hatsUnlocked) unlocked.add(legacyHatId(h));
  }

  const equipped: EquippedCosmetics = {
    ...defaultEquipped(),
    ...(s.equipped ?? {}),
  };
  if (!equipped.scarf) equipped.scarf = NONE_IDS.scarf;
  if (s.equippedHat) {
    equipped.hat = legacyHatId(s.equippedHat);
  }

  const before = unlocked.size;
  for (const r of allRewardsThroughLevel(s.level)) {
    unlocked.add(r.id);
  }
  const retroNew = Math.max(0, unlocked.size - before);

  delete s.hatsUnlocked;
  delete s.equippedHat;

  s.unlocked = [...unlocked];
  s.equipped = equipped;
  if (retroNew > 0 && !s.rewardsRetroShown) {
    s.retroNoticePending = (s.retroNoticePending ?? 0) + retroNew;
  }

  return { state: s, retroNew };
}

export function equipReward(
  equipped: EquippedCosmetics,
  reward: Reward,
): EquippedCosmetics {
  return { ...equipped, [reward.category]: reward.id };
}

const STARTER_META: Reward[] = [
  { id: 'hat-none', category: 'hat', label: 'No hat', emoji: '👶', level: 1 },
  { id: 'hat-bow', category: 'hat', label: 'Pink bow', emoji: '🎀', level: 1 },
  { id: 'extra-none', category: 'extra', label: 'No extra', emoji: '➖', level: 1 },
  { id: 'scarf-none', category: 'scarf', label: 'No scarf', emoji: '➖', level: 1 },
  {
    id: 'colour-default',
    category: 'colour',
    label: 'Classic green',
    emoji: '🟢',
    level: 1,
  },
  { id: 'pet-none', category: 'pet', label: 'No pet', emoji: '➖', level: 1 },
];

const REWARD_BY_ID = new Map(
  [...STARTER_META, ...HANDCRAFTED_REWARDS].map((r) => [r.id, r]),
);

export function lookupReward(id: string): Reward | null {
  if (REWARD_BY_ID.has(id)) return REWARD_BY_ID.get(id)!;
  if (id.startsWith('proc-l')) {
    const level = Number(id.replace('proc-l', ''));
    if (Number.isFinite(level)) return rewardForLevel(level);
  }
  return null;
}