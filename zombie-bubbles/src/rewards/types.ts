export type RewardCategory = 'hat' | 'extra' | 'colour' | 'pet' | 'scarf';

export type EquippedCosmetics = {
  hat: string;
  extra: string;
  scarf: string;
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
  /** Kid-designed wearables (Ellie & Youmi sketches). */
  designedByKids?: boolean;
};

export const NONE_IDS: EquippedCosmetics = {
  hat: 'hat-none',
  extra: 'extra-none',
  scarf: 'scarf-none',
  colour: 'colour-default',
  pet: 'pet-none',
};