import { CHARACTERS } from './registry';
import {
  bodyFill,
  bodyPatternDefs,
  extraSvg,
  hatSvg,
  petSvg,
  scarfSvg,
} from './cosmetics';
import {
  CUTE_OUTLINE,
  figureWrap,
  sneezeCloudHtml,
  zombieSvgOpen,
  type ZombieRenderOpts,
} from './shared';

const OUTLINE = CUTE_OUTLINE;
const SKIN_DARK = '#a8ddb8';
const CHEEK_SPIRAL = '#c86072';
const CHEEK_FILL = '#f2a4b2';

/** Solid blush with a faint crayon spiral on top (Ellie's drawing). */
function spiralCheek(cx: number, cy: number, mirror = 1): string {
  return `<g class="zombie-cheek-spiral" transform="translate(${cx},${cy}) scale(${mirror},1)">
    <ellipse cx="0" cy="0" rx="10" ry="9" fill="${CHEEK_FILL}" opacity="0.95"/>
    <path d="M 7,10
      C 12,9 13,4 9,1
      C 5,-2 -1,1 0,5
      C 1,8 6,10 8,8
      C 9,7 8.5,6 7.5,6.5" fill="none" stroke="${CHEEK_SPIRAL}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
  </g>`;
}

function lashes(side: 'left' | 'right', cx: number, cy: number): string {
  const dir = side === 'left' ? -1 : 1;
  const lashes = [
    [dir * -6, -16, dir * -8, -22],
    [0, -17, 0, -24],
    [dir * 6, -16, dir * 8, -22],
  ];
  return lashes
    .map(
      ([x1, y1, x2, y2]) =>
        `<line x1="${cx + x1}" y1="${cy + y1}" x2="${cx + x2}" y2="${cy + y2}" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>`,
    )
    .join('');
}

function smileWithTeeth(munch: boolean): string {
  const open = munch ? 8 : 0;
  const y = 30 + open;
  return `<g class="zombie-mouth-group">
    <path class="zombie-smile" d="M-24,${34 + open} Q0,${48 + open * 2} 24,${34 + open}" fill="none" stroke="${OUTLINE}" stroke-width="2.8" stroke-linecap="round"/>
    <rect x="-16" y="${y}" width="5" height="8" rx="1.2" fill="white" stroke="${OUTLINE}" stroke-width="1.2" transform="rotate(-14,-13.5,${y + 4})"/>
    <rect x="-8" y="${y + 1}" width="5" height="7" rx="1" fill="white" stroke="${OUTLINE}" stroke-width="1.2" transform="rotate(-6,-5.5,${y + 4})"/>
    <rect x="2" y="${y + 1}" width="5" height="8" rx="1.2" fill="white" stroke="${OUTLINE}" stroke-width="1.2"/>
  </g>`;
}

export function renderEllieCuteZombie(opts: ZombieRenderOpts): string {
  const {
    tint,
    equipped,
    scale,
    mood,
    scratch,
    animate = true,
    reaction = null,
  } = opts;
  const bodyPaint = bodyFill(equipped.colour, tint);
  const patternDefs = bodyPatternDefs(equipped.colour, tint);
  const meta = CHARACTERS['ellie-cute'];
  const anim = animate ? ' zombie-animate' : '';
  const moodClass = ` zombie-mood-${mood}`;
  const scratchClass = scratch ? ' zombie-scratch-pose' : '';
  const reactionClass = reaction ? ` reaction-${reaction}` : '';

  const eyeYOffset = mood === 'confused' || reaction === 'goofy' ? 2 : 0;
  const leftPupilX = reaction === 'goofy' ? -24 : -21;
  const leftPupilY = reaction === 'goofy' ? 6 : 4;
  const rightPupilX = reaction === 'goofy' ? 24 : 21;
  const rightPupilY = reaction === 'goofy' ? 7 : 5;

  const arms = scratch
    ? `<g class="zombie-arm zombie-arm-left zombie-arm-scratch">
        <path d="M-46,14 Q-52,26 -48,36" fill="none" stroke="${tint}" stroke-width="7" stroke-linecap="round"/>
        <path d="M-46,14 Q-52,26 -48,36" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </g>`
    : '';

  const mouthBlow =
    mood === 'blow'
      ? `<g class="zombie-mouth-group zombie-mouth-blowing">
        <ellipse class="zombie-mouth-hole" cx="0" cy="38" rx="9" ry="7" fill="#4a6a52" stroke="${OUTLINE}" stroke-width="2"/>
      </g>`
      : '';

  const mouth =
    mood === 'blow'
      ? mouthBlow
      : smileWithTeeth(mood === 'munch');

  const svg = `${zombieSvgOpen(meta.viewBox)}
    ${patternDefs}
    <defs>
      <clipPath id="ellie-face-clip">
        <circle cx="0" cy="6" r="46"/>
      </clipPath>
    </defs>
    <g class="zombie-body-stack">
      ${arms}
      <circle class="zombie-body" cx="0" cy="6" r="50" fill="${bodyPaint}" stroke="${OUTLINE}" stroke-width="2.8"/>
      ${equipped.extra !== 'extra-none' ? extraSvg(equipped.extra) : ''}
      ${equipped.pet !== 'pet-none' ? petSvg(equipped.pet) : ''}
      <g class="zombie-hair-tuft">
        <line x1="0" y1="-44" x2="0" y2="-58" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="0" y1="-52" x2="-3" y2="-62" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="0" y1="-52" x2="3" y2="-62" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M-34,-42 Q-42,-52 -24,-50" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="zombie-face" transform="translate(0,${eyeYOffset})">
        <g clip-path="url(#ellie-face-clip)">
          ${spiralCheek(-39, 20, 1)}
          ${spiralCheek(39, 20, -1)}
        </g>
        <g class="zombie-eye zombie-eye-left">
          <ellipse cx="-22" cy="2" rx="13" ry="17" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
          ${lashes('left', -22, 2)}
          <ellipse class="zombie-pupil zombie-pupil-left" cx="${leftPupilX}" cy="${leftPupilY}" rx="4.5" ry="5.5" fill="#2d3e32"/>
          <ellipse class="zombie-eyelid" cx="-22" cy="2" rx="13" ry="17" fill="${tint}"/>
        </g>
        <g class="zombie-eye zombie-eye-right">
          <ellipse cx="22" cy="3" rx="13" ry="17" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
          ${lashes('right', 22, 3)}
          <ellipse class="zombie-pupil zombie-pupil-right" cx="${rightPupilX}" cy="${rightPupilY}" rx="4.5" ry="5.5" fill="#2d3e32"/>
          <ellipse class="zombie-eyelid" cx="22" cy="3" rx="13" ry="17" fill="${tint}"/>
        </g>
        ${mouth}
      </g>
      ${equipped.scarf !== 'scarf-none' ? scarfSvg(equipped.scarf, meta.scarfAnchorY, 'ellie-cute') : ''}
      <g class="zombie-hat">${equipped.hat !== 'hat-none' ? hatSvg(equipped.hat, meta.hatAnchorY, 'ellie-cute') : ''}</g>
    </g>
  </svg>`;

  return figureWrap(
    `zombie-figure zombie-char-ellie-cute${anim}${moodClass}${scratchClass}${reactionClass}`,
    `--zs: ${scale}; --zt: ${tint}; --zd: ${SKIN_DARK}`,
    sneezeCloudHtml(reaction),
    svg,
  );
}