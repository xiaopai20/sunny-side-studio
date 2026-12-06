import type { CharacterId } from './registry';

const OUTLINE = '#3d5a45';

function o(w = 2.8): string {
  return `stroke="${OUTLINE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
}

function youmiLift(character?: CharacterId): number {
  return character === 'youmi-spiky' ? -6 : 0;
}

/** Semicircle band hugging the top of the head (sketch-faithful). */
function headbandBandPath(): string {
  return `M-44,6 Q0,-20 44,6 Q0,16 -44,16 Z`;
}

function catEars(): string {
  return `<polygon points="-30,2 -22,-28 -14,4" fill="#ffc8d8" ${o(3)}/>
    <polygon points="-28,0 -22,-20 -16,2" fill="#ffe0ec" ${o(2)}/>
    <polygon points="14,4 22,-28 30,2" fill="#ffc8d8" ${o(3)}/>
    <polygon points="16,2 22,-20 28,0" fill="#ffe0ec" ${o(2)}/>`;
}

function unicornHorn(): string {
  return `<g transform="translate(0,-18)">
      <polygon points="0,-26 9,6 -9,6" fill="#fff3b0" ${o(3)}/>
      <path d="M-5,-20 L3,-12 L-5,-4 L3,4" fill="none" stroke="#ff8a65" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-2,-14 L5,-6 L-2,2 L5,10" fill="none" stroke="#ff8a65" stroke-width="2.4" stroke-linecap="round"/>
    </g>`;
}

function asteriskStar(cx: number, cy: number, r: number): string {
  const k = (r * 0.65).toFixed(1);
  return `<g ${o(2.2)} stroke="#fff9c4">
    <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}"/>
    <line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}"/>
    <line x1="${cx - +k}" y1="${cy - +k}" x2="${cx + +k}" y2="${cy + +k}"/>
    <line x1="${cx + +k}" y1="${cy - +k}" x2="${cx - +k}" y2="${cy + +k}"/>
  </g>`;
}

function zigzagLine(y: number, x0: number, x1: number, amp: number, step: number): string {
  const pts: string[] = [`M${x0},${y}`];
  let x = x0;
  let up = true;
  while (x < x1) {
    x = Math.min(x + step, x1);
    pts.push(`L${x},${y + (up ? -amp : amp)}`);
    up = !up;
  }
  pts.push(`L${x1},${y}`);
  return pts.join(' ');
}

function flower(cx: number, cy: number, petal: string, center: string): string {
  return [0, 72, 144, 216, 288]
    .map(
      (a) =>
        `<ellipse cx="${cx}" cy="${cy - 6}" rx="6" ry="10" fill="${petal}" transform="rotate(${a} ${cx} ${cy})"/>`,
    )
    .join('')
    .concat(`<circle cx="${cx}" cy="${cy}" r="5" fill="${center}"/>`);
}

function scarfFringe(x: number, y: number, len: number): string {
  return [0, 4, 8, 12, 16]
    .map(
      (i) =>
        `<line x1="${x + i}" y1="${y}" x2="${x + i}" y2="${y + len}" ${o(1.8)}/>`,
    )
    .join('');
}

export function isKidHeadbandHat(id: string): boolean {
  return (
    id === 'hat-kid-unicorn-headband' || id === 'hat-kid-cat-headband'
  );
}

/** Band only — render under Youmi hair spikes. */
export function kidHeadbandBandSvg(
  id: string,
  anchorY: number,
  character?: CharacterId,
): string {
  if (!isKidHeadbandHat(id)) return '';
  const y = anchorY + youmiLift(character) - 2;
  const fill = id.includes('unicorn') ? '#ffb3d9' : '#ffab91';
  return `<g class="kid-headband-band" transform="translate(0,${y})">
    <path d="${headbandBandPath()}" fill="${fill}" ${o(3.2)}/>
  </g>`;
}

/** Ears + horn — render above hair. */
export function kidHeadbandTopSvg(
  id: string,
  anchorY: number,
  character?: CharacterId,
): string {
  if (!isKidHeadbandHat(id)) return '';
  const y = anchorY + youmiLift(character) - 2;
  return `<g class="kid-headband-top" transform="translate(0,${y})">
    ${catEars()}
    ${id.includes('unicorn') ? unicornHorn() : ''}
  </g>`;
}

export function kidHatSvg(
  slug: string,
  anchorY: number,
  character?: CharacterId,
): string {
  if (isKidHeadbandHat(`hat-${slug}`)) {
    const id = `hat-${slug}`;
    return `${kidHeadbandBandSvg(id, anchorY, character)}${kidHeadbandTopSvg(id, anchorY, character)}`;
  }

  const y = anchorY + youmiLift(character);
  const sw = o(3);

  switch (slug) {
    case 'kid-unicorn-headband':
    case 'kid-cat-headband':
      return kidHeadbandBandSvg(`hat-${slug}`, anchorY, character)
        .concat(kidHeadbandTopSvg(`hat-${slug}`, anchorY, character));
    case 'kid-swirl':
      return `<g transform="translate(0,${y - 8})">
        <ellipse cx="0" cy="20" rx="52" ry="12" fill="#9be7c4" ${sw}/>
        <ellipse cx="0" cy="-2" rx="30" ry="38" fill="#ffd6a5" ${sw}/>
        <path d="M0,-28 C14,-14 14,6 0,22 C-14,6 -14,-14 0,-28 C8,-18 8,-2 0,8 C-8,-2 -8,-18 0,-28" fill="none" stroke="#ff7b54" stroke-width="3.2"/>
      </g>`;
    case 'kid-zigzag-top':
      return `<g transform="translate(0,${y - 6})">
        <path d="M-46,16 Q0,8 46,16" fill="#b8f5d4" ${sw}/>
        <path d="M-26,-24 L24,-30 L28,14 L-22,20 Z" fill="#c9b8ff" ${sw}/>
        <path d="${zigzagLine(-18, -22, 18, 5, 9)}" fill="none" stroke="#6b4fc4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${zigzagLine(-4, -22, 18, 5, 9)}" fill="none" stroke="#6b4fc4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${zigzagLine(-22, -22, -4, 5, 9)}" fill="none" stroke="#6b4fc4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="-24" y1="-28" x2="26" y2="-32" ${o(3.5)} stroke="#8e7ad3"/>
      </g>`;
    case 'kid-star-top':
      return `<g transform="translate(0,${y - 6})">
        <path d="M-48,16 Q0,6 48,16" fill="#fff59d" ${sw}/>
        <rect x="-26" y="-36" width="52" height="40" fill="#64b5f6" ${sw}/>
        ${asteriskStar(-14, -26, 7)}
        ${asteriskStar(6, -22, 6)}
        ${asteriskStar(-6, -12, 5.5)}
        ${asteriskStar(12, -14, 5)}
        ${asteriskStar(-12, -4, 5)}
        ${asteriskStar(2, -32, 6)}
        ${asteriskStar(16, -28, 4.5)}
      </g>`;
    case 'kid-flower-sun':
      return `<g transform="translate(0,${y - 4})">
        <ellipse cx="0" cy="18" rx="56" ry="14" fill="#ffe082" ${sw}/>
        <path d="M0,-4 Q-30,10 0,22 Q30,10 0,-4" fill="#ffcc80" ${sw}/>
        ${flower(-14, -6, '#f48fb1', '#ffd54f')}
        ${flower(-2, -10, '#f8bbd0', '#ffb74d')}
        ${flower(10, -8, '#f48fb1', '#ffd54f')}
        ${flower(-6, 0, '#fce4ec', '#ffca28')}
        ${flower(8, 2, '#f8bbd0', '#ffb74d')}
      </g>`;
    case 'kid-polka-top':
      return `<g transform="translate(0,${y - 2})">
        <path d="M-42,14 Q0,6 42,14" fill="#e1bee7" ${sw}/>
        <path d="M-22,-18 L22,-22 L26,12 L-18,16 Z" fill="#ce93d8" ${sw}/>
        <path d="${zigzagLine(-14, -20, 14, 4, 8)}" fill="none" stroke="#7b1fa2" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="-10" cy="0" r="4" fill="#f8bbd0" ${o(2)}/>
        <circle cx="4" cy="-2" r="3.5" fill="#f8bbd0" ${o(2)}/>
        <circle cx="14" cy="2" r="4.5" fill="#f8bbd0" ${o(2)}/>
        <circle cx="-2" cy="6" r="3" fill="#f8bbd0" ${o(2)}/>
        <circle cx="8" cy="8" r="2.5" fill="#f8bbd0" ${o(2)}/>
      </g>`;
    case 'kid-zigzag-sun':
      return `<g transform="translate(0,${y})">
        <ellipse cx="0" cy="14" rx="48" ry="12" fill="#a5d6d2" ${sw}/>
        <ellipse cx="0" cy="2" rx="26" ry="18" fill="#ffccbc" ${sw}/>
        <path d="${zigzagLine(-2, -22, 26, 6, 10)}" fill="none" stroke="#e64a19" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${zigzagLine(-26, -22, 2, 6, 10)}" fill="none" stroke="#e64a19" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`;
    default:
      return '';
  }
}

export function kidScarfSvg(
  slug: string,
  neckY: number,
  character?: CharacterId,
): string {
  const tailX = character === 'youmi-spiky' ? -34 : 38;
  const y = neckY;

  if (slug === 'kid-polka') {
    return `<g class="zombie-scarf" transform="translate(0,${y})">
      <path d="M-48,2 Q-24,16 0,12 Q24,16 48,2 L48,14 Q24,22 0,18 Q-24,22 -48,14 Z" fill="#ff9eb5" ${o(3)}/>
      <circle cx="-30" cy="8" r="5" fill="#fff" ${o(2)}/>
      <circle cx="-10" cy="6" r="4" fill="#fff" ${o(2)}/>
      <circle cx="12" cy="10" r="5.5" fill="#fff" ${o(2)}/>
      <circle cx="28" cy="7" r="3.5" fill="#fff" ${o(2)}/>
      <path d="M${tailX},14 L${tailX + 8},42 L${tailX - 8},38 Z" fill="#ff9eb5" ${o(2.8)}/>
      ${scarfFringe(tailX - 6, 40, 12)}
    </g>`;
  }

  if (slug === 'kid-striped') {
    const pid = `kid-scarf-vstripes-${character ?? 'all'}`;
    return `<g class="zombie-scarf" transform="translate(0,${y})">
      <defs>
        <pattern id="${pid}" width="8" height="16" patternUnits="userSpaceOnUse">
          <rect width="4" height="16" fill="#81d4fa"/>
          <rect x="4" width="4" height="16" fill="#4fc3f7"/>
        </pattern>
      </defs>
      <path d="M-48,2 Q-24,16 0,12 Q24,16 48,2 L48,14 Q24,22 0,18 Q-24,22 -48,14 Z" fill="url(#${pid})" ${o(3)}/>
      <path d="M${tailX},14 L${tailX + 8},42 L${tailX - 8},38 Z" fill="url(#${pid})" ${o(2.8)}/>
      ${scarfFringe(tailX - 6, 40, 12)}
    </g>`;
  }

  return '';
}

export function scarfSlugFromId(id: string): string {
  const bare = id.replace(/^scarf-/, '');
  if (bare === 'kid-polka') return 'kid-polka';
  if (bare === 'kid-striped') return 'kid-striped';
  if (bare.startsWith('kid-')) return bare;
  return '';
}