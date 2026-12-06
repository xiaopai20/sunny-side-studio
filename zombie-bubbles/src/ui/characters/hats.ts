import type { HatId } from '../../assets/config';

/** Hats sit on the hair tuft; anchorY matches each character's head top. */
export function hatSvg(id: HatId, anchorY: number): string {
  const y = anchorY;
  switch (id) {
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
    default:
      return '';
  }
}