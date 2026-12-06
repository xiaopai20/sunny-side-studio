import type { Reward } from './types';

/** One new reward per level reached (level 2 → index 0). Same track for both profiles. */
export const HANDCRAFTED_REWARDS: Reward[] = [
  { id: 'hat-party', category: 'hat', label: 'Party hat', emoji: '🎉', level: 2 },
  { id: 'hat-flower', category: 'hat', label: 'Flower crown', emoji: '🌸', level: 3 },
  { id: 'hat-crown', category: 'hat', label: 'Royal crown', emoji: '👑', level: 4 },
  { id: 'hat-wizard', category: 'hat', label: 'Wizard hat', emoji: '🧙', level: 5 },
  { id: 'hat-star', category: 'hat', label: 'Star cap', emoji: '⭐', level: 6 },
  { id: 'hat-pirate', category: 'hat', label: 'Pirate hat', emoji: '🏴‍☠️', level: 7 },
  { id: 'hat-beanie', category: 'hat', label: 'Cozy beanie', emoji: '🧢', level: 8 },
  { id: 'hat-top', category: 'hat', label: 'Top hat', emoji: '🎩', level: 9 },
  { id: 'hat-chef', category: 'hat', label: 'Chef hat', emoji: '👨‍🍳', level: 10 },
  { id: 'hat-cat-ears', category: 'hat', label: 'Cat ears', emoji: '🐱', level: 11 },
  { id: 'hat-bunny-ears', category: 'hat', label: 'Bunny ears', emoji: '🐰', level: 12 },
  { id: 'hat-antennae', category: 'hat', label: 'Space antennae', emoji: '📡', level: 13 },
  { id: 'hat-halo', category: 'hat', label: 'Shiny halo', emoji: '😇', level: 14 },
  { id: 'extra-glasses', category: 'extra', label: 'Round glasses', emoji: '👓', level: 15 },
  { id: 'extra-bowtie', category: 'extra', label: 'Bow tie', emoji: '🎀', level: 16 },
  { id: 'extra-scarf', category: 'extra', label: 'Warm scarf', emoji: '🧣', level: 17 },
  { id: 'extra-necklace', category: 'extra', label: 'Heart necklace', emoji: '💗', level: 18 },
  { id: 'extra-badge', category: 'extra', label: 'Brain badge', emoji: '🧠', level: 19 },
  { id: 'colour-stripes', category: 'colour', label: 'Mint stripes', emoji: '🦓', level: 20 },
  { id: 'colour-dots', category: 'colour', label: 'Pink polka dots', emoji: '🔴', level: 21 },
  { id: 'colour-rainbow', category: 'colour', label: 'Rainbow swirl', emoji: '🌈', level: 22 },
  { id: 'colour-sunshine', category: 'colour', label: 'Sunshine glow', emoji: '☀️', level: 23 },
  { id: 'colour-lilac', category: 'colour', label: 'Lilac dream', emoji: '💜', level: 24 },
  { id: 'pet-cat', category: 'pet', label: 'Tiny cat', emoji: '🐈', level: 25 },
  { id: 'pet-bird', category: 'pet', label: 'Chirpy bird', emoji: '🐦', level: 26 },
  { id: 'pet-snail', category: 'pet', label: 'Slow snail', emoji: '🐌', level: 27 },
  { id: 'pet-butterfly', category: 'pet', label: 'Butterfly pal', emoji: '🦋', level: 28 },
];

export const STARTER_UNLOCKS = [
  'hat-none',
  'hat-bow',
  'extra-none',
  'colour-default',
  'pet-none',
];