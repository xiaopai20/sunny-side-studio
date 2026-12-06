export type RewardCategory = 'hat' | 'extra' | 'colour' | 'pet';

export type EquippedCosmetics = {
  hat: string;
  extra: string;
  colour: string;
  pet: string;
};

export type Reward = {
  id: string;
  category: RewardCategory;
  label: string;
  /** Shown in wardrobe / celebration. */
  emoji: string;
  level: number;
  procedural?: boolean;
};

export const NONE_IDS: EquippedCosmetics = {
  hat: 'hat-none',
  extra: 'extra-none',
  colour: 'colour-default',
  pet: 'pet-none',
};