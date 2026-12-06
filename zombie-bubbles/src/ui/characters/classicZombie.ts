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
  CLASSIC_OUTLINE,
  figureWrap,
  sneezeCloudHtml,
  zombieSvgOpen,
  type ZombieRenderOpts,
} from './shared';

const OUTLINE = CLASSIC_OUTLINE;
const OUTLINE_W = 2.5;
const SKIN = '#a8ddb0';
const SKIN_DARK = '#8fcf9a';

function stitchMark(cx: number, cy: number, rot = 0): string {
  return `<g class="zombie-stitch" transform="translate(${cx},${cy}) rotate(${rot})">
    <line x1="-7" y1="0" x2="7" y2="0" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
    <line x1="-4" y1="-4" x2="-4" y2="4" stroke="#5a9a62" stroke-width="1.4" stroke-linecap="round"/>
    <line x1="0" y1="-3.5" x2="0" y2="3.5" stroke="#5a9a62" stroke-width="1.4" stroke-linecap="round"/>
    <line x1="4" y1="-4" x2="4" y2="4" stroke="#5a9a62" stroke-width="1.4" stroke-linecap="round"/>
  </g>`;
}

function handFingers(cx: number, cy: number): string {
  const f = [-5, -1.5, 2, 5.5];
  return `<g transform="translate(${cx},${cy})">
    ${f.map((dx) => `<circle cx="${dx}" cy="-5" r="2.2" fill="${SKIN}" stroke="${OUTLINE}" stroke-width="1.2"/>`).join('')}
    <circle r="7" fill="${SKIN}" stroke="${OUTLINE}" stroke-width="${OUTLINE_W}"/>
  </g>`;
}

export function renderClassicZombie(opts: ZombieRenderOpts): string {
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
  const meta = CHARACTERS.classic;
  const anim = animate ? ' zombie-animate' : '';
  const moodClass = ` zombie-mood-${mood}`;
  const scratchClass = scratch ? ' zombie-scratch-pose' : '';
  const reactionClass = reaction ? ` reaction-${reaction}` : '';

  const eyeYOffset = mood === 'confused' || reaction === 'goofy' ? 3 : 0;
  const leftPupilX = reaction === 'goofy' ? -19 : -15;
  const leftPupilY = reaction === 'goofy' ? 16 : 14;
  const rightPupilX = reaction === 'goofy' ? 25 : 22;
  const rightPupilY = reaction === 'goofy' ? 17 : 15;

  const stitches = [
    stitchMark(-8, 18, 12),
    stitchMark(22, 10, -20),
    stitchMark(-28, 32, 8),
    stitchMark(12, 42, 15),
    stitchMark(-18, 48, -10),
    stitchMark(32, 38, 25),
    stitchMark(-42, 14, 5),
    stitchMark(44, 20, -12),
  ].join('');

  const armsScratch = `
    <g class="zombie-arm zombie-arm-left zombie-arm-scratch">
      <path d="M-38,12 Q-48,22 -42,32" fill="none" stroke="${tint}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-38,12 Q-48,22 -42,32" fill="none" stroke="${OUTLINE}" stroke-width="2.5" stroke-linecap="round"/>
      ${handFingers(-42, 32)}
      ${stitchMark(-36, 22, 0)}
    </g>
    <g class="zombie-arm zombie-arm-right zombie-arm-scratch">
      <path d="M36,8 Q52,-2 46,-22" fill="none" stroke="${tint}" stroke-width="9" stroke-linecap="round"/>
      <path d="M36,8 Q52,-2 46,-22" fill="none" stroke="${OUTLINE}" stroke-width="2.5" stroke-linecap="round"/>
      ${handFingers(46, -22)}
      ${stitchMark(40, 0, -15)}
    </g>`;

  const armsUp = `
    <g class="zombie-arm zombie-arm-left">
      <path d="M-40,10 Q-56,-6 -50,-30" fill="none" stroke="${tint}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-40,10 Q-56,-6 -50,-30" fill="none" stroke="${OUTLINE}" stroke-width="2.5" stroke-linecap="round"/>
      ${handFingers(-50, -30)}
      ${stitchMark(-46, -12, 10)}
    </g>
    <g class="zombie-arm zombie-arm-right">
      <path d="M40,10 Q56,-4 50,-28" fill="none" stroke="${tint}" stroke-width="9" stroke-linecap="round"/>
      <path d="M40,10 Q56,-4 50,-28" fill="none" stroke="${OUTLINE}" stroke-width="2.5" stroke-linecap="round"/>
      ${handFingers(50, -28)}
      ${stitchMark(46, -10, -8)}
    </g>`;

  const mouthOpen =
    mood === 'happy' || mood === 'munch' || mood === 'confused'
      ? `<g class="zombie-mouth-group">
        <ellipse cx="0" cy="38" rx="${mood === 'munch' ? 12 : 10}" ry="${mood === 'munch' ? 9 : 8}" fill="#5a7a62" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse class="zombie-tongue" cx="0" cy="${mood === 'munch' ? 43 : 41}" rx="6.5" ry="4.5" fill="#ff9eb5" stroke="#e87a96" stroke-width="1"/>
      </g>`
      : '';

  const mouthBlow =
    mood === 'blow'
      ? `<g class="zombie-mouth-group zombie-mouth-blowing">
        <ellipse class="zombie-mouth-hole" cx="0" cy="37" rx="11" ry="9" fill="#4a6a52" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse class="zombie-tongue" cx="0" cy="40" rx="5" ry="3" fill="#ff9eb5" opacity="0.85"/>
      </g>`
      : '';

  const cheeks =
    mood === 'blow' || mood === 'happy' || mood === 'munch'
      ? `<ellipse class="zombie-cheek" cx="-32" cy="30" rx="7" ry="5" fill="#ffb3c6" opacity="0.55"/>
         <ellipse class="zombie-cheek" cx="32" cy="30" rx="7" ry="5" fill="#ffb3c6" opacity="0.55"/>`
      : '';

  const svg = `${zombieSvgOpen(meta.viewBox)}
    ${patternDefs}
      <g class="zombie-body-stack">
        ${scratch ? armsScratch : armsUp}
        <path class="zombie-body" d="M0,-44 C36,-40 50,-8 48,24 C44,56 22,68 0,70 C-22,68 -44,56 -48,24 C-50,-8 -36,-40 0,-44 Z" fill="${bodyPaint}" stroke="${OUTLINE}" stroke-width="${OUTLINE_W}" stroke-linejoin="round"/>
        ${equipped.extra !== 'extra-none' ? extraSvg(equipped.extra) : ''}
        ${equipped.pet !== 'pet-none' ? petSvg(equipped.pet) : ''}
        ${stitches}
        <g class="zombie-hair-tuft">
          <path d="M0,-44 L0,-58" stroke="${OUTLINE}" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M0,-52 L-9,-62" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
          <path d="M0,-52 L9,-62" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
        </g>
        <g class="zombie-face" transform="translate(0,${eyeYOffset})">
          <g class="zombie-eye zombie-eye-left">
            <circle cx="-17" cy="12" r="11" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
            <circle class="zombie-pupil zombie-pupil-left" cx="${leftPupilX}" cy="${leftPupilY}" r="5.5" fill="#2d3e32"/>
            <circle cx="-13" cy="12" r="2" fill="white" opacity="0.9"/>
            <ellipse class="zombie-eyelid" cx="-17" cy="12" rx="11" ry="11" fill="${tint}"/>
          </g>
          <g class="zombie-eye zombie-eye-right">
            <circle cx="19" cy="13" r="14" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
            <circle class="zombie-pupil zombie-pupil-right" cx="${rightPupilX}" cy="${rightPupilY}" r="7" fill="#2d3e32"/>
            <circle cx="24" cy="13" r="2.5" fill="white" opacity="0.9"/>
            <ellipse class="zombie-eyelid" cx="19" cy="13" rx="14" ry="14" fill="${tint}"/>
          </g>
          ${cheeks}
          ${mouthOpen}${mouthBlow}
        </g>
        ${equipped.scarf !== 'scarf-none' ? scarfSvg(equipped.scarf, meta.scarfAnchorY, 'classic') : ''}
        <g class="zombie-hat">${equipped.hat !== 'hat-none' ? hatSvg(equipped.hat, meta.hatAnchorY, 'classic') : ''}</g>
      </g>
    </svg>`;

  return figureWrap(
    `zombie-figure zombie-char-classic${anim}${moodClass}${scratchClass}${reactionClass}`,
    `--zs: ${scale}; --zt: ${tint}; --zd: ${SKIN_DARK}`,
    sneezeCloudHtml(reaction),
    svg,
  );
}