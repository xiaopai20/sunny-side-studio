import { CHARACTERS } from './registry';
import { hatSvg } from './hats';
import {
  CUTE_OUTLINE,
  figureWrap,
  sneezeCloudHtml,
  type ZombieRenderOpts,
} from './shared';

const OUTLINE = CUTE_OUTLINE;
const SKIN_DARK = '#a8ddb8';

function spiralCheek(cx: number, cy: number): string {
  return `<g class="zombie-cheek-spiral" transform="translate(${cx},${cy})">
    <path d="M0,0 C3,1 4,5 0,8 C-4,10 -3,14 1,16" fill="none" stroke="#e8909f" stroke-width="2" stroke-linecap="round"/>
    <path d="M1,4 C2.5,5 2.5,7 1,8" fill="none" stroke="#f0a8b4" stroke-width="1.3" stroke-linecap="round"/>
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

function tinyStitch(cx: number, cy: number): string {
  return `<g class="zombie-stitch" transform="translate(${cx},${cy})">
    <line x1="-5" y1="0" x2="5" y2="0" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="-2" y1="-2.5" x2="-2" y2="2.5" stroke="#6eaf72" stroke-width="1.1" stroke-linecap="round"/>
    <line x1="2" y1="-2.5" x2="2" y2="2.5" stroke="#6eaf72" stroke-width="1.1" stroke-linecap="round"/>
  </g>`;
}

function smileWithTeeth(munch: boolean): string {
  const open = munch ? 8 : 0;
  return `<g class="zombie-mouth-group">
    <path class="zombie-smile" d="M-24,${34 + open} Q0,${48 + open * 2} 24,${34 + open}" fill="none" stroke="${OUTLINE}" stroke-width="2.8" stroke-linecap="round"/>
    <rect x="-14" y="${30 + open}" width="6" height="9" rx="1.5" fill="white" stroke="${OUTLINE}" stroke-width="1.2" transform="rotate(-12,-11,34)"/>
    <rect x="-4" y="${30 + open}" width="5" height="8" rx="1" fill="white" stroke="${OUTLINE}" stroke-width="1.2"/>
    <rect x="6" y="${30 + open}" width="6" height="9" rx="1.5" fill="white" stroke="${OUTLINE}" stroke-width="1.2" transform="rotate(10,9,34)"/>
  </g>`;
}

export function renderEllieCuteZombie(opts: ZombieRenderOpts): string {
  const { tint, hat, scale, mood, scratch, animate = true, reaction = null } =
    opts;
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
    : `<g class="zombie-arm zombie-arm-left">
        <path d="M-48,12 Q-54,-2 -50,-18" fill="none" stroke="${tint}" stroke-width="7" stroke-linecap="round"/>
        <path d="M-48,12 Q-54,-2 -50,-18" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="zombie-arm zombie-arm-right">
        <path d="M48,12 Q54,-2 50,-18" fill="none" stroke="${tint}" stroke-width="7" stroke-linecap="round"/>
        <path d="M48,12 Q54,-2 50,-18" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </g>`;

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

  const svg = `<svg class="zombie-svg" viewBox="${meta.viewBox}" aria-hidden="true">
    <g class="zombie-body-stack">
      ${arms}
      <circle class="zombie-body" cx="0" cy="6" r="50" fill="${tint}" stroke="${OUTLINE}" stroke-width="2.8"/>
      ${tinyStitch(30, 22)}
      <g class="zombie-hair-tuft">
        <path d="M0,-48 L-4,-60" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M0,-48 L4,-60" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M-34,-42 Q-42,-52 -24,-50" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="zombie-face" transform="translate(0,${eyeYOffset})">
        ${spiralCheek(-34, 22)}
        ${spiralCheek(34, 22)}
        <g class="zombie-eye zombie-eye-left">
          <ellipse cx="-22" cy="2" rx="13" ry="17" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
          ${lashes('left', -22, 2)}
          <ellipse class="zombie-pupil zombie-pupil-left" cx="${leftPupilX}" cy="${leftPupilY}" rx="5" ry="6.5" fill="#2d3e32"/>
          <circle cx="-19" cy="0" r="2" fill="white" opacity="0.85"/>
          <ellipse class="zombie-eyelid" cx="-22" cy="2" rx="13" ry="17" fill="${tint}"/>
        </g>
        <g class="zombie-eye zombie-eye-right">
          <ellipse cx="22" cy="3" rx="13" ry="17" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
          ${lashes('right', 22, 3)}
          <ellipse class="zombie-pupil zombie-pupil-right" cx="${rightPupilX}" cy="${rightPupilY}" rx="5" ry="6.5" fill="#2d3e32"/>
          <circle cx="25" cy="1" r="2" fill="white" opacity="0.85"/>
          <ellipse class="zombie-eyelid" cx="22" cy="3" rx="13" ry="17" fill="${tint}"/>
        </g>
        ${mouth}
      </g>
      <g class="zombie-hat">${hatSvg(hat, meta.hatAnchorY)}</g>
    </g>
  </svg>`;

  return figureWrap(
    `zombie-figure zombie-char-ellie-cute${anim}${moodClass}${scratchClass}${reactionClass}`,
    `--zs: ${scale}; --zt: ${tint}; --zd: ${SKIN_DARK}`,
    sneezeCloudHtml(reaction),
    svg,
  );
}