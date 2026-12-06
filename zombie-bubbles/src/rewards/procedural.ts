import type { Reward, RewardCategory } from './types';
import { HANDCRAFTED_REWARDS } from './catalog';

const PALETTES = [
  'Blue',
  'Pink',
  'Golden',
  'Mint',
  'Lavender',
  'Sunset',
  'Cherry',
  'Sky',
] as const;

const SPARKLES = ['', 'Sparkly', 'Shiny', 'Glitter', 'Magic'] as const;

const BASES: Record<RewardCategory, string[]> = {
  hat: ['Crown', 'Beanie', 'Party Hat', 'Top Hat', 'Flower Crown'],
  extra: ['Bow Tie', 'Scarf', 'Glasses', 'Necklace', 'Badge'],
  scarf: ['Dotty Scarf', 'Stripy Scarf', 'Fluffy Scarf', 'Rainbow Scarf', 'Cozy Scarf'],
  colour: ['Stripes', 'Dots', 'Rainbow', 'Swirl', 'Stars'],
  pet: ['Kitten', 'Birdie', 'Snail', 'Bunny', 'Starfish'],
};

const EMOJI: Record<RewardCategory, string[]> = {
  hat: ['👑', '🧢', '🎉', '🎩', '🌸'],
  extra: ['🎀', '🧣', '👓', '💎', '⭐'],
  scarf: ['🧣', '🧶', '🎀', '🌈', '⭐'],
  colour: ['🎨', '✨', '🌈', '💫', '🩷'],
  pet: ['🐱', '🐦', '🐌', '🐰', '⭐'],
};

function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function proceduralReward(level: number): Reward {
  const rng = mulberry32(level * 97_031 + 524_287);
  const categories: RewardCategory[] = ['hat', 'extra', 'scarf', 'colour', 'pet'];
  const category = categories[Math.floor(rng() * categories.length)]!;
  const palette = PALETTES[Math.floor(rng() * PALETTES.length)]!;
  const sparkle = SPARKLES[Math.floor(rng() * SPARKLES.length)]!;
  const base = BASES[category][Math.floor(rng() * BASES[category].length)]!;
  const emojiPool = EMOJI[category];
  const emoji = emojiPool[Math.floor(rng() * emojiPool.length)]!;
  const label = sparkle
    ? `${sparkle} ${palette} ${base}`
    : `${palette} ${base}`;
  return {
    id: `proc-l${level}`,
    category,
    label,
    emoji,
    level,
    procedural: true,
  };
}

export function rewardForLevel(level: number): Reward | null {
  if (level < 2) return null;
  const idx = level - 2;
  if (idx < HANDCRAFTED_REWARDS.length) {
    return HANDCRAFTED_REWARDS[idx]!;
  }
  return proceduralReward(level);
}

export function allRewardsThroughLevel(level: number): Reward[] {
  const out: Reward[] = [];
  for (let l = 2; l <= level; l++) {
    const r = rewardForLevel(l);
    if (r) out.push(r);
  }
  return out;
}