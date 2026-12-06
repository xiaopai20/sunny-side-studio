/** Cute SVG cosmetics — shared anchor conventions for all characters. */

import type { CharacterId } from './registry';
import { kidHatSvg, kidScarfSvg, scarfSlugFromId } from './kidWearables';

export {
  isKidHeadbandHat,
  kidHeadbandBandSvg,
  kidHeadbandTopSvg,
} from './kidWearables';

function hatId(id: string): string {
  return id.replace(/^hat-/, '');
}

export function hatSvg(
  id: string,
  anchorY: number,
  character?: CharacterId,
): string {
  const y = anchorY;
  const h = hatId(id);
  if (h.startsWith('kid-')) {
    return kidHatSvg(h, anchorY, character);
  }
  switch (h) {
    case 'bow':
      return `<g transform="translate(0,${y + 2})"><ellipse cx="-14" cy="0" rx="10" ry="7" fill="#ff8fab"/><ellipse cx="14" cy="0" rx="10" ry="7" fill="#ff8fab"/><circle cx="0" cy="0" r="5" fill="#ff6b9d"/></g>`;
    case 'party':
      return `<g transform="translate(0,${y - 12})"><polygon points="0,-28 22,8 -22,8" fill="#ffd166"/><circle cx="-8" cy="-8" r="4" fill="#ff8fab"/><circle cx="8" cy="-12" r="3" fill="#7bdff2"/></g>`;
    case 'flower':
      return `<g transform="translate(0,${y - 8})">${[0, 72, 144, 216, 288]
        .map(
          (a) =>
            `<ellipse cx="0" cy="-16" rx="8" ry="12" fill="#ffb3c6" transform="rotate(${a})"/>`,
        )
        .join('')}<circle r="6" fill="#ffd166"/></g>`;
    case 'crown':
      return `<g transform="translate(0,${y - 10})"><path d="M-28 4 L-18 -16 L-8 0 L0 -20 L8 0 L18 -16 L28 4 Z" fill="#ffd166" stroke="#e6a800" stroke-width="2"/></g>`;
    case 'wizard':
      return `<g transform="translate(0,${y - 8})"><polygon points="0,-32 26,10 -26,10" fill="#9b87f5"/><ellipse cx="0" cy="8" rx="30" ry="6" fill="#7b68ee"/></g>`;
    case 'star':
      return `<g transform="translate(0,${y - 12})"><polygon points="0,-24 6,-6 24,-6 10,4 16,22 0,12 -16,22 -10,4 -24,-6 -6,-6" fill="#7bdff2" transform="scale(0.9)"/></g>`;
    case 'pirate':
      return `<g transform="translate(0,${y - 6})"><ellipse cx="0" cy="2" rx="32" ry="8" fill="#2d3436"/><ellipse cx="0" cy="-4" rx="30" ry="10" fill="#2d3436"/><circle cx="-22" cy="-6" r="6" fill="white" stroke="#2d3436" stroke-width="2"/><path d="M-16,-12 Q0,-20 16,-12" fill="none" stroke="#2d3436" stroke-width="3"/></g>`;
    case 'beanie':
      return `<g transform="translate(0,${y - 8})"><ellipse cx="0" cy="4" rx="30" ry="12" fill="#6c5ce7"/><path d="M0,-18 Q-20,0 0,12 Q20,0 0,-18" fill="#a29bfe"/><circle cx="0" cy="-20" r="5" fill="#fd79a8"/></g>`;
    case 'top':
      return `<g transform="translate(0,${y - 10})"><rect x="-22" y="-10" width="44" height="14" fill="#2d3436"/><rect x="-18" y="-28" width="36" height="22" fill="#2d3436"/><ellipse cx="0" cy="6" rx="34" ry="6" fill="#2d3436" opacity="0.5"/></g>`;
    case 'chef':
      return `<g transform="translate(0,${y - 8})"><path d="M-20,10 Q-22,-20 0,-24 Q22,-20 20,10 Z" fill="white" stroke="#dfe6e9" stroke-width="2"/><ellipse cx="0" cy="10" rx="28" ry="6" fill="white" stroke="#dfe6e9" stroke-width="2"/></g>`;
    case 'cat-ears':
      return `<g transform="translate(0,${y - 6})"><polygon points="-28,-8 -20,-28 -12,-8" fill="#ffb3c6" stroke="#e84393" stroke-width="2"/><polygon points="12,-8 20,-28 28,-8" fill="#ffb3c6" stroke="#e84393" stroke-width="2"/></g>`;
    case 'bunny-ears':
      return `<g transform="translate(0,${y - 6})"><ellipse cx="-18" cy="-18" rx="8" ry="22" fill="#fff" stroke="#ff8fab" stroke-width="2"/><ellipse cx="18" cy="-18" rx="8" ry="22" fill="#fff" stroke="#ff8fab" stroke-width="2"/></g>`;
    case 'antennae':
      return `<g transform="translate(0,${y})"><line x1="-14" y1="-18" x2="-18" y2="-34" stroke="#74b9ff" stroke-width="3" stroke-linecap="round"/><circle cx="-18" cy="-36" r="5" fill="#ff7675"/><line x1="14" y1="-18" x2="18" y2="-34" stroke="#74b9ff" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="-36" r="5" fill="#55efc4"/></g>`;
    case 'halo':
      return `<g transform="translate(0,${y - 22})"><ellipse cx="0" cy="0" rx="28" ry="8" fill="none" stroke="#ffeaa7" stroke-width="5" opacity="0.95"/></g>`;
    default:
      if (h.startsWith('proc') || id.startsWith('proc')) {
        const hue = (id.length * 37) % 360;
        return `<g transform="translate(0,${y - 10})" style="filter:hue-rotate(${hue}deg)"><path d="M-22 4 L-12 -14 L0 -18 L12 -14 L22 4 Z" fill="#ffd166" stroke="#e6a800" stroke-width="2"/></g>`;
      }
      return '';
  }
}

export function scarfSvg(
  id: string,
  neckY: number,
  character?: CharacterId,
): string {
  if (id === 'scarf-none' || !id.startsWith('scarf-')) return '';
  const slug = scarfSlugFromId(id);
  if (slug === 'kid-polka' || slug === 'kid-striped') {
    return kidScarfSvg(slug, neckY, character);
  }
  if (slug.startsWith('proc') || id.startsWith('proc')) {
    return `<g class="zombie-scarf" transform="translate(0,${neckY})"><rect x="-30" y="-4" width="60" height="10" rx="3" fill="#74b9ff" stroke="#2d3436" stroke-width="2"/></g>`;
  }
  return '';
}

export function extraSvg(id: string): string {
  const x = id.replace(/^extra-/, '');
  switch (x) {
    case 'glasses':
      return `<g class="zombie-extra"><circle cx="-18" cy="0" r="11" fill="none" stroke="#2d3436" stroke-width="2.5"/><circle cx="18" cy="0" r="11" fill="none" stroke="#2d3436" stroke-width="2.5"/><line x1="-7" y1="0" x2="7" y2="0" stroke="#2d3436" stroke-width="2"/></g>`;
    case 'bowtie':
      return `<g class="zombie-extra" transform="translate(0,28)"><polygon points="-16,0 -6,-8 -6,8" fill="#ff6b9d"/><polygon points="16,0 6,-8 6,8" fill="#ff6b9d"/><circle cx="0" cy="0" r="4" fill="#ff8fab"/></g>`;
    case 'scarf':
      return `<g class="zombie-extra" transform="translate(0,38)"><path d="M-32,-4 Q0,8 32,-4 L28,12 Q0,24 -28,12 Z" fill="#74b9ff"/><path d="M18,10 L24,28 L12,22 Z" fill="#0984e3"/></g>`;
    case 'necklace':
      return `<g class="zombie-extra" transform="translate(0,32)"><path d="M-24,0 Q0,22 24,0" fill="none" stroke="#ffd166" stroke-width="3"/><circle cx="0" cy="12" r="6" fill="#ff8fab"/></g>`;
    case 'badge':
      return `<g class="zombie-extra" transform="translate(32,16)"><circle r="10" fill="#ffeaa7" stroke="#fdcb6e" stroke-width="2"/><text x="0" y="4" text-anchor="middle" font-size="10">🧠</text></g>`;
    default:
      if (x.startsWith('proc') || id.startsWith('proc')) {
        return `<g class="zombie-extra"><circle cx="-16" cy="0" r="9" fill="none" stroke="#6c5ce7" stroke-width="2"/></g>`;
      }
      return '';
  }
}

export function bodyPatternDefs(colourId: string, tint: string): string {
  const c = colourId.replace(/^colour-/, '');
  if (c === 'default') return '';
  const pid = `bodypat-${c.replace(/[^a-z0-9]/gi, '-')}`;
  if (c === 'stripes') {
    return `<defs><pattern id="${pid}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="4" height="8" fill="${tint}"/><rect x="4" width="4" height="8" fill="#8fd4a8"/></pattern></defs>`;
  }
  if (c === 'dots') {
    return `<defs><pattern id="${pid}" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.2" fill="#ff8fab"/></pattern></defs>`;
  }
  if (c === 'rainbow') {
    return `<defs><linearGradient id="${pid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffb3c6"/><stop offset="33%" stop-color="#ffeaa7"/><stop offset="66%" stop-color="#81ecec"/><stop offset="100%" stop-color="#a29bfe"/></linearGradient></defs>`;
  }
  if (c === 'sunshine') {
    return `<defs><radialGradient id="${pid}"><stop offset="0%" stop-color="#fff9c4"/><stop offset="100%" stop-color="${tint}"/></radialGradient></defs>`;
  }
  if (c === 'lilac') {
    return `<defs><radialGradient id="${pid}"><stop offset="0%" stop-color="#e0c3fc"/><stop offset="100%" stop-color="${tint}"/></radialGradient></defs>`;
  }
  if (c.startsWith('proc') || colourId.startsWith('proc')) {
    const hue = (colourId.length * 53) % 360;
    return `<defs><linearGradient id="${pid}"><stop offset="0%" stop-color="hsl(${hue},70%,75%)"/><stop offset="100%" stop-color="${tint}"/></linearGradient></defs>`;
  }
  return '';
}

export function bodyFill(colourId: string, tint: string): string {
  const c = colourId.replace(/^colour-/, '');
  if (c === 'default') return tint;
  const pid = `bodypat-${c.replace(/[^a-z0-9]/gi, '-')}`;
  if (['stripes', 'dots'].includes(c)) return `url(#${pid})`;
  if (['rainbow', 'sunshine', 'lilac'].includes(c) || c.startsWith('proc'))
    return `url(#${pid})`;
  return tint;
}

export function petSvg(id: string): string {
  const p = id.replace(/^pet-/, '');
  switch (p) {
    case 'cat':
      return `<g class="zombie-pet" transform="translate(58,48)"><ellipse cx="0" cy="8" rx="14" ry="11" fill="#ffb3c6"/><circle cx="0" cy="0" r="10" fill="#ffb3c6"/><polygon points="-8,-8 -6,-16 -2,-9" fill="#ffb3c6"/><polygon points="8,-8 6,-16 2,-9" fill="#ffb3c6"/></g>`;
    case 'bird':
      return `<g class="zombie-pet" transform="translate(-58,42)"><ellipse cx="0" cy="6" rx="10" ry="8" fill="#7bdff2"/><circle cx="6" cy="-2" r="7" fill="#7bdff2"/><polygon points="10,-2 18,0 10,2" fill="#ffd166"/></g>`;
    case 'snail':
      return `<g class="zombie-pet" transform="translate(62,62)"><path d="M-8,0 Q0,-12 10,-2 Q14,6 2,8 Q-6,8 -8,0" fill="#e17055"/><circle cx="-2" cy="-4" r="8" fill="#fab1a0"/><circle cx="-4" cy="-2" r="1.5" fill="#2d3436"/></g>`;
    case 'butterfly':
      return `<g class="zombie-pet" transform="translate(-56,36)"><ellipse cx="-8" cy="0" rx="10" ry="7" fill="#a29bfe" opacity="0.9"/><ellipse cx="8" cy="0" rx="10" ry="7" fill="#fd79a8" opacity="0.9"/><ellipse cx="0" cy="2" rx="2" ry="8" fill="#2d3436"/></g>`;
    default:
      if (p.startsWith('proc') || id.startsWith('proc')) {
        return `<g class="zombie-pet" transform="translate(54,50)"><circle r="9" fill="#ffeaa7"/></g>`;
      }
      return '';
  }
}