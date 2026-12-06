import type { ProfileId } from '../../assets/config';

/** Add new playable character art here, then map a profile in PROFILE_CHARACTER. */
export type CharacterId = 'classic' | 'ellie-cute';

export const CHARACTERS: Record<
  CharacterId,
  { label: string; hatAnchorY: number; viewBox: string }
> = {
  classic: {
    label: 'Classic baby zombie',
    hatAnchorY: -44,
    viewBox: '-72 -78 144 156',
  },
  'ellie-cute': {
    label: "Ellie's cute zombie",
    hatAnchorY: -50,
    viewBox: '-72 -84 144 162',
  },
};

export const PROFILE_CHARACTER: Record<ProfileId, CharacterId> = {
  ellie: 'ellie-cute',
  youmi: 'classic',
};

export function characterForProfile(profile: ProfileId): CharacterId {
  return PROFILE_CHARACTER[profile];
}