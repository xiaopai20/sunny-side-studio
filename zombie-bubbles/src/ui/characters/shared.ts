import type { WrongReactionId } from '../wrongReaction';

export const CLASSIC_OUTLINE = '#4a8a55';
export const CUTE_OUTLINE = '#5a9a62';

import type { EquippedCosmetics } from '../../rewards/types';

export interface ZombieRenderOpts {
  tint: string;
  equipped: EquippedCosmetics;
  scale: number;
  mood: 'happy' | 'confused' | 'munch' | 'blow';
  scratch: boolean;
  animate?: boolean;
  reaction?: WrongReactionId | null;
}

export function sneezeCloudHtml(reaction: WrongReactionId | null): string {
  if (reaction !== 'sneeze') return '';
  return `<div class="sneeze-cloud" aria-hidden="true">${Array.from({ length: 10 })
    .map((_, i) => `<span class="sneeze-bit" style="--si:${i}"></span>`)
    .join('')}</div>`;
}

export function parseViewBox(viewBox: string): { w: number; h: number } {
  const parts = viewBox.trim().split(/\s+/).map(Number);
  return { w: parts[2] ?? 144, h: parts[3] ?? 156 };
}

/** WebKit needs intrinsic SVG width/height plus viewBox or flex-sized parents collapse to 0. */
export function zombieSvgOpen(viewBox: string): string {
  const { w, h } = parseViewBox(viewBox);
  return `<svg class="zombie-svg" viewBox="${viewBox}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">`;
}

export function figureWrap(
  classes: string,
  style: string,
  sneeze: string,
  svg: string,
): string {
  return `
    <div class="${classes}" style="${style}">
    ${sneeze}
    ${svg}
    </div>`;
}