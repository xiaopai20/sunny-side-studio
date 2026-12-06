import type { CharacterId } from './characters/registry';
import { renderClassicZombie } from './characters/classicZombie';
import { renderEllieCuteZombie } from './characters/ellieCuteZombie';
import type { ZombieRenderOpts } from './characters/shared';

export type { CharacterId } from './characters/registry';
export {
  characterForProfile,
  CHARACTERS,
  PROFILE_CHARACTER,
} from './characters/registry';

export function renderZombie(
  opts: ZombieRenderOpts & { character: CharacterId },
): string {
  switch (opts.character) {
    case 'ellie-cute':
      return renderEllieCuteZombie(opts);
    case 'classic':
    default:
      return renderClassicZombie(opts);
  }
}