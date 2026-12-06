import type { HatId } from '../assets/config';

export function hatSvg(id: HatId): string {
  switch (id) {
    case 'bow':
      return `<g transform="translate(0,-8)"><ellipse cx="-14" cy="0" rx="10" ry="7" fill="#ff8fab"/><ellipse cx="14" cy="0" rx="10" ry="7" fill="#ff8fab"/><circle cx="0" cy="0" r="5" fill="#ff6b9d"/></g>`;
    case 'party':
      return `<g transform="translate(0,-22)"><polygon points="0,-28 22,8 -22,8" fill="#ffd166"/><circle cx="-8" cy="-8" r="4" fill="#ff8fab"/><circle cx="8" cy="-12" r="3" fill="#7bdff2"/></g>`;
    case 'flower':
      return `<g transform="translate(0,-18)">${[0, 72, 144, 216, 288]
        .map(
          (a) =>
            `<ellipse cx="0" cy="-16" rx="8" ry="12" fill="#ffb3c6" transform="rotate(${a})"/>`,
        )
        .join('')}<circle r="6" fill="#ffd166"/></g>`;
    case 'crown':
      return `<g transform="translate(0,-20)"><path d="M-28 4 L-18 -16 L-8 0 L0 -20 L8 0 L18 -16 L28 4 Z" fill="#ffd166" stroke="#e6a800" stroke-width="2"/></g>`;
    case 'wizard':
      return `<g transform="translate(0,-18)"><polygon points="0,-32 26,10 -26,10" fill="#9b87f5"/><ellipse cx="0" cy="8" rx="30" ry="6" fill="#7b68ee"/></g>`;
    case 'star':
      return `<g transform="translate(0,-22)"><polygon points="0,-24 6,-6 24,-6 10,4 16,22 0,12 -16,22 -10,4 -24,-6 -6,-6" fill="#7bdff2" transform="scale(0.9)"/></g>`;
    default:
      return '';
  }
}

export function renderZombie(opts: {
  tint: string;
  hat: HatId;
  scale: number;
  mood: 'happy' | 'confused' | 'munch' | 'blow';
  scratch: boolean;
}): string {
  const { tint, hat, scale, mood, scratch } = opts;
  const eyeY = mood === 'confused' ? 2 : 0;
  const leftEyeRx = 14;
  const rightEyeRx = 13;
  const leftPupilR = 7;
  const rightPupilR = 6;

  const hairTuft = `<path d="M-6 -38 Q0 -52 8 -40 Q4 -46 0 -48 Q-4 -46 -6 -38 Z" fill="#7aad7a"/>
    <path d="M-14 -32 Q-10 -44 -4 -36" fill="none" stroke="#6a9a6a" stroke-width="2" stroke-linecap="round"/>
    <path d="M6 -36 Q12 -46 16 -34" fill="none" stroke="#6a9a6a" stroke-width="2" stroke-linecap="round"/>`;

  const stitch = `<g opacity="0.9">
    <path d="M28 8 L38 18 L32 26 L22 16 Z" fill="#b8e8bc" stroke="#6a9a6a" stroke-width="1.5"/>
    <path d="M26 12 L36 22 M28 16 L34 20 M30 20 L32 24" stroke="#8fb893" stroke-width="1.2" stroke-linecap="round"/>
  </g>`;

  const cheeks =
    mood === 'blow'
      ? `<ellipse cx="-36" cy="40" rx="8" ry="6" fill="#ffb3c6" opacity="0.75"/>
         <ellipse cx="36" cy="40" rx="8" ry="6" fill="#ffb3c6" opacity="0.75"/>`
      : mood === 'happy' || mood === 'munch'
        ? `<ellipse cx="-34" cy="36" rx="6" ry="4" fill="#ffb3c6" opacity="0.45"/>
           <ellipse cx="34" cy="36" rx="6" ry="4" fill="#ffb3c6" opacity="0.45"/>`
        : '';

  const mouth =
    mood === 'blow'
      ? '<circle cx="0" cy="34" r="8" fill="#5a7a62" opacity="0.3"/><ellipse cx="0" cy="33" rx="6" ry="4.5" fill="#3d5a45"/>'
      : mood === 'happy' || mood === 'munch'
        ? '<path d="M-12 30 Q0 40 12 30" fill="none" stroke="#3d5a45" stroke-width="3" stroke-linecap="round"/>'
        : '<path d="M-8 34 Q0 30 8 34" fill="none" stroke="#3d5a45" stroke-width="3" stroke-linecap="round"/>';

  const armsUp =
    !scratch
      ? `<g class="zombie-arms-up">
      <path d="M-44 28 Q-52 8 -40 -2" fill="none" stroke="${tint}" stroke-width="14" stroke-linecap="round"/>
      <circle cx="-40" cy="-2" r="8" fill="#8fc99a" stroke="#7cb87c" stroke-width="1.5"/>
      <path d="M44 28 Q52 6 38 -4" fill="none" stroke="${tint}" stroke-width="14" stroke-linecap="round"/>
      <circle cx="38" cy="-4" r="8" fill="#8fc99a" stroke="#7cb87c" stroke-width="1.5"/>
    </g>`
      : `<ellipse cx="-36" cy="22" rx="11" ry="9" fill="${tint}"/>
         <ellipse cx="34" cy="20" rx="12" ry="10" fill="${tint}"/>
         <g transform="translate(30,-4) rotate(-35)">
           <ellipse cx="18" cy="0" rx="14" ry="9" fill="${tint}"/>
           <circle cx="32" cy="-2" r="7" fill="#8fc99a"/>
         </g>`;

  return `
    <div class="zombie-figure" style="--zs: ${scale}">
    <svg class="zombie-svg" viewBox="-80 -75 160 155" aria-hidden="true">
      ${armsUp}
      <ellipse cx="0" cy="26" rx="48" ry="44" fill="${tint}" stroke="#7cb87c" stroke-width="3"/>
      ${stitch}
      <path d="M-22 -4 L-14 6" stroke="#6a9a6a" stroke-width="2" stroke-linecap="round"/>
      ${hairTuft}
      <ellipse cx="-18" cy="${14 + eyeY}" rx="${leftEyeRx}" ry="16" fill="white" stroke="#3d5a45" stroke-width="2"/>
      <ellipse cx="18" cy="${15 + eyeY}" rx="${rightEyeRx}" ry="15" fill="white" stroke="#3d5a45" stroke-width="2"/>
      <circle cx="-15" cy="${17 + eyeY}" r="${leftPupilR}" fill="#2d3e32"/>
      <circle cx="21" cy="${15 + eyeY}" r="${rightPupilR}" fill="#2d3e32"/>
      <circle cx="-12" cy="${14 + eyeY}" r="3" fill="white"/>
      <circle cx="24" cy="${12 + eyeY}" r="2.5" fill="white"/>
      ${cheeks}
      ${mouth}
      <ellipse cx="0" cy="58" rx="22" ry="14" fill="${tint}" opacity="0.9"/>
      <g class="zombie-hat">${hatSvg(hat)}</g>
    </svg>
    </div>`;
}