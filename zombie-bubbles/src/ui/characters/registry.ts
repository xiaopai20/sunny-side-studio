import type { ProfileId } from '../../assets/config';

/** Add new playable character art here, then map a profile in PROFILE_CHARACTER. */
export type CharacterId = 'classic' | 'ellie-cute' | 'youmi-spiky';

export const CHARACTERS: Record<
  CharacterId,
  { label: string; hatAnchorY: number; scarfAnchorY: number; viewBox: string }
> = {
  classic: {
    label: 'Classic baby zombie',
    hatAnchorY: -44,
    scarfAnchorY: 38,
    viewBox: '-72 -78 144 156',
  },
  'ellie-cute': {
    label: "Ellie's cute zombie",
    hatAnchorY: -50,
    scarfAnchorY: 34,
    viewBox: '-72 -84 144 162',
  },
  'youmi-spiky': {
    label: "Youmi's spiky zombie",
    hatAnchorY: -58,
    scarfAnchorY: 26,
    viewBox: '-80 -88 160 200',
  },
};

export const PROFILE_CHARACTER: Record<ProfileId, CharacterId> = {
  ellie: 'ellie-cute',
  youmi: 'youmi-spiky',
};

export function characterForProfile(profile: ProfileId): CharacterId {
  return PROFILE_CHARACTER[profile];
}