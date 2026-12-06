import type { CharacterId } from './registry';

const STROKE = '#3d5a45';

function headbandLift(character?: CharacterId): number {
  return character === 'youmi-spiky' ? -10 : 0;
}

/** Matches Ellie & Youmi's sketch sheet — soft cheerful colours. */
export function kidHatSvg(
  slug: string,
  anchorY: number,
  character?: CharacterId,
): string {
  const lift = headbandLift(character);
  const y = anchorY + lift;
  const o = `stroke="${STROKE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;

  switch (slug) {
    case 'kid-unicorn-headband':
      return `<g transform="translate(0,${y - 4})">
        <path d="M-30,2 Q0,18 30,2" fill="#ffb8d2" ${o}/>
        <polygon points="-22,-2 -16,-22 -8,-2" fill="#ffc8e8" ${o}/>
        <polygon points="8,-2 16,-22 22,-2" fill="#ffc8e8" ${o}/>
        <g transform="translate(0,-20)">
          <polygon points="0,-16 5,-2 -5,-2" fill="#ffeaa7" ${o}/>
          <path d="M-3,-12 Q0,-6 3,-12 M-2,-8 Q0,-2 2,-8" fill="none" stroke="#e17055" stroke-width="1.8"/>
        </g>
      </g>`;
    case 'kid-swirl':
      return `<g transform="translate(0,${y - 14})">
        <ellipse cx="0" cy="14" rx="38" ry="9" fill="#a8e6cf" ${o}/>
        <ellipse cx="0" cy="-4" rx="22" ry="28" fill="#ffd3b6" ${o}/>
        <path d="M0,-18 Q8,-8 0,2 Q-8,12 0,22" fill="none" stroke="#ff8a65" stroke-width="2.5"/>
      </g>`;
    case 'kid-zigzag-top':
      return `<g transform="translate(0,${y - 12})">
        <path d="M-34,10 Q0,4 34,10" fill="#c8f7dc" ${o}/>
        <rect x="-20" y="-22" width="40" height="26" rx="2" fill="#b39ddb" ${o}/>
        <path d="M-18,-18 L-14,-12 L-18,-6 L-14,0 L-18,6 L-14,12 L-18,18" fill="none" stroke="#7e57c2" stroke-width="2"/>
        <path d="M-6,-18 L-2,-12 L-6,-6 L-2,0 L-6,6 L-2,12 L-6,18" fill="none" stroke="#7e57c2" stroke-width="2"/>
        <path d="M6,-18 L10,-12 L6,-6 L10,0 L6,6 L10,12 L6,18" fill="none" stroke="#7e57c2" stroke-width="2"/>
        <line x1="-20" y1="-22" x2="20" y2="-22" stroke="#9575cd" stroke-width="3"/>
      </g>`;
    case 'kid-star-top':
      return `<g transform="translate(0,${y - 12})">
        <path d="M-36,10 Q0,2 36,10" fill="#fff9c4" ${o}/>
        <rect x="-20" y="-28" width="40" height="30" rx="1" fill="#81d4fa" ${o}/>
        <g fill="#fff59d" stroke="#fbc02d" stroke-width="1.2">
          ${[
            [-12, -20, 5],
            [4, -16, 4],
            [-4, -8, 4],
            [10, -10, 3],
            [-10, -4, 3],
            [0, -22, 4],
            [14, -20, 2.5],
          ]
            .map(
              ([cx, cy, s]) =>
                `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="${s * 3}" font-weight="bold">*</text>`,
            )
            .join('')}
        </g>
      </g>`;
    case 'kid-flower-sun':
      return `<g transform="translate(0,${y - 10})">
        <ellipse cx="0" cy="12" rx="44" ry="11" fill="#ffe082" ${o}/>
        <path d="M0,-6 Q-24,4 0,14 Q24,4 0,-6" fill="#ffcc80" ${o}/>
        ${[
          [-10, -8],
          [0, -12],
          [10, -8],
          [-6, -2],
          [8, -2],
        ]
          .map(([fx, fy]) => {
            const petals = [0, 72, 144, 216, 288]
              .map(
                (a) =>
                  `<ellipse cx="${fx}" cy="${fy - 5}" rx="5" ry="8" fill="#f48fb1" transform="rotate(${a} ${fx} ${fy})"/>`,
              )
              .join('');
            return `${petals}<circle cx="${fx}" cy="${fy}" r="3.5" fill="#ffd54f"/>`;
          })
          .join('')}
      </g>`;
    case 'kid-cat-headband':
      return `<g transform="translate(0,${y - 2})">
        <path d="M-30,4 Q0,20 30,4" fill="#ffab91" ${o}/>
        <polygon points="-24,0 -18,-20 -10,0" fill="#ffccbc" ${o}/>
        <polygon points="10,0 18,-20 24,0" fill="#ffccbc" ${o}/>
      </g>`;
    case 'kid-polka-top':
      return `<g transform="translate(0,${y - 8})">
        <path d="M-30,8 Q0,2 30,8" fill="#e1bee7" ${o}/>
        <rect x="-16" y="-16" width="32" height="18" rx="1" fill="#ce93d8" ${o}/>
        <path d="M-14,-14 L-10,-10 L-14,-6 L-10,-2" fill="none" stroke="#8e24aa" stroke-width="1.8"/>
        <path d="M0,-14 L4,-10 L0,-6 L4,-2" fill="none" stroke="#8e24aa" stroke-width="1.8"/>
        <path d="M14,-14 L18,-10 L14,-6 L18,-2" fill="none" stroke="#8e24aa" stroke-width="1.8"/>
        <circle cx="-8" cy="2" r="2.5" fill="#f8bbd0"/>
        <circle cx="2" cy="0" r="2" fill="#f8bbd0"/>
        <circle cx="10" cy="3" r="2.8" fill="#f8bbd0"/>
        <circle cx="-2" cy="5" r="1.8" fill="#f8bbd0"/>
      </g>`;
    case 'kid-zigzag-sun':
      return `<g transform="translate(0,${y - 6})">
        <ellipse cx="0" cy="10" rx="36" ry="9" fill="#b2dfdb" ${o}/>
        <ellipse cx="0" cy="0" rx="20" ry="14" fill="#ffccbc" ${o}/>
        <path d="M-16,-4 L-12,2 L-16,8 L-12,14" fill="none" stroke="#e64a19" stroke-width="2.2"/>
        <path d="M-4,-4 L0,2 L-4,8 L0,14" fill="none" stroke="#e64a19" stroke-width="2.2"/>
        <path d="M8,-4 L12,2 L8,8 L12,14" fill="none" stroke="#e64a19" stroke-width="2.2"/>
      </g>`;
    default:
      return '';
  }
}

function scarfFringe(x: number, y: number, flip: boolean): string {
  const dir = flip ? -1 : 1;
  return [0, 5, 10, 15, 20]
    .map(
      (i) =>
        `<line x1="${x + i * dir}" y1="${y}" x2="${x + i * dir}" y2="${y + 10}" stroke="${STROKE}" stroke-width="1.5" stroke-linecap="round"/>`,
    )
    .join('');
}

export function kidScarfSvg(slug: string, neckY: number): string {
  const y = neckY;
  switch (slug) {
    case 'kid-polka':
      return `<g class="zombie-scarf" transform="translate(0,${y})">
        <rect x="-34" y="-5" width="68" height="12" rx="4" fill="#ffccd5" stroke="${STROKE}" stroke-width="2"/>
        <circle cx="-22" cy="1" r="3" fill="#fff"/>
        <circle cx="-8" cy="-1" r="2.5" fill="#fff"/>
        <circle cx="6" cy="2" r="3.5" fill="#fff"/>
        <circle cx="18" cy="0" r="2" fill="#fff"/>
        <circle cx="26" cy="3" r="2.8" fill="#fff"/>
        ${scarfFringe(-34, 7, false)}
        ${scarfFringe(34, 7, true)}
      </g>`;
    case 'kid-striped':
      return `<g class="zombie-scarf" transform="translate(0,${y})">
        <defs>
          <pattern id="kid-scarf-stripes" width="6" height="12" patternUnits="userSpaceOnUse">
            <rect width="3" height="12" fill="#81d4fa"/>
            <rect x="3" width="3" height="12" fill="#4fc3f7"/>
          </pattern>
        </defs>
        <rect x="-34" y="-5" width="68" height="12" rx="4" fill="url(#kid-scarf-stripes)" stroke="${STROKE}" stroke-width="2"/>
        ${scarfFringe(-34, 7, false)}
        ${scarfFringe(34, 7, true)}
      </g>`;
    default:
      return '';
  }
}

export function scarfSlugFromId(id: string): string {
  const bare = id.replace(/^scarf-/, '');
  if (bare === 'kid-polka') return 'kid-polka';
  if (bare === 'kid-striped') return 'kid-striped';
  if (bare.startsWith('kid-')) return bare;
  return '';
}