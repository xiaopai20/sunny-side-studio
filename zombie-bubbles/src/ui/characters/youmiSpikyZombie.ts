import { CHARACTERS } from './registry';
import {
  bodyFill,
  bodyPatternDefs,
  extraSvg,
  hatSvg,
  isKidHeadbandHat,
  kidHeadbandBandSvg,
  kidHeadbandTopSvg,
  petSvg,
  scarfSvg,
} from './cosmetics';
import {
  figureWrap,
  sneezeCloudHtml,
  zombieSvgOpen,
  type ZombieRenderOpts,
} from './shared';

const OUTLINE = '#5b9a5e';
const SKIN_DARK = '#a8ddb0';

function spikeHair(): string {
  const spikes = [
    [-14, -44, -12, -62],
    [-5, -46, -3, -64],
    [5, -46, 7, -64],
    [14, -44, 16, -62],
  ];
  return spikes
    .map(
      ([x1, y1, x2, y2]) =>
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${OUTLINE}" stroke-width="2.4" stroke-linecap="round"/>`,
    )
    .join('');
}

function ear(side: 'left' | 'right'): string {
  const x = side === 'left' ? -48 : 48;
  const y = 4;
  return `<g class="youmi-ear">
    <circle cx="${x}" cy="${y}" r="9" fill="#b8e8b0" stroke="${OUTLINE}" stroke-width="2"/>
    <line x1="${x}" y1="${y - 3}" x2="${x}" y2="${y + 3}" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>
    <line x1="${x - 3}" y1="${y}" x2="${x + 3}" y2="${y}" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>
  </g>`;
}

function mitten(side: 'left' | 'right'): string {
  const isLeft = side === 'left';
  const centerX = isLeft ? -54 : 54;
  const centerY = 36;
  const outDx = isLeft ? -12 : 12;
  const outDy = 10;
  const tilt =
    (Math.atan2(outDy, outDx) * 180) / Math.PI - 90;
  const cls = isLeft
    ? 'zombie-arm zombie-arm-left youmi-hand'
    : 'zombie-arm zombie-arm-right youmi-hand';
  const fingers = [-2, 0, 2]
    .map(
      (dx) =>
        `<line x1="${dx}" y1="10" x2="${dx}" y2="17" stroke="${OUTLINE}" stroke-width="1.3" stroke-linecap="round"/>`,
    )
    .join('');
  return `<g class="${cls}">
    <g transform="translate(${centerX} ${centerY}) rotate(${tilt.toFixed(2)})">
      <ellipse cx="0" cy="0" rx="9" ry="13" fill="#b8e8b0" stroke="${OUTLINE}" stroke-width="2.2"/>
      ${fingers}
    </g>
  </g>`;
}

function stickLegs(): string {
  const legs = [
    [-18, 44, -28, 82],
    [-6, 46, -6, 86],
    [8, 46, 10, 84],
    [20, 44, 32, 80],
  ];
  return `<g class="youmi-legs">${legs
    .map(
      ([x1, y1, x2, y2], i) =>
        `<line class="youmi-leg youmi-leg-${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${OUTLINE}" stroke-width="3" stroke-linecap="round"/>`,
    )
    .join('')}</g>`;
}

export function renderYoumiSpikyZombie(opts: ZombieRenderOpts): string {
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
  const meta = CHARACTERS['youmi-spiky'];
  const anim = animate ? ' zombie-animate' : '';
  const moodClass = ` zombie-mood-${mood}`;
  const scratchClass = scratch ? ' zombie-scratch-pose' : '';
  const reactionClass = reaction ? ` reaction-${reaction}` : '';

  const leftEyeR = 11;
  const rightEyeR = 9;
  const leftPupilX = reaction === 'goofy' ? -20 : -17;
  const leftPupilY = reaction === 'goofy' ? -6 : -8;
  const rightPupilX = reaction === 'goofy' ? 18 : 15;
  const rightPupilY = reaction === 'goofy' ? -5 : -7;

  const mouth =
    mood === 'blow'
      ? `<g class="zombie-mouth-group zombie-mouth-blowing"><ellipse class="zombie-mouth-hole" cx="0" cy="14" rx="8" ry="7" fill="#4a6a52" stroke="${OUTLINE}" stroke-width="2"/></g>`
      : mood === 'munch'
        ? `<g class="zombie-mouth-group youmi-mouth-munch"><ellipse class="zombie-mouth-hole" cx="0" cy="15" rx="6.5" ry="5.5" fill="#4a6a52" stroke="${OUTLINE}" stroke-width="2"/></g>`
        : `<path class="zombie-mouth-group youmi-mouth" d="M-17,16 Q-11,21 -5,17 Q1,13 7,17 Q13,21 17,16" fill="none" stroke="${OUTLINE}" stroke-width="2.8" stroke-linecap="round"/>`;

  const svg = `${zombieSvgOpen(meta.viewBox)}
    ${patternDefs}
    <g class="zombie-body-stack">
      ${mitten('left')}
      ${mitten('right')}
      <circle class="zombie-body" cx="0" cy="2" r="46" fill="${bodyPaint}" stroke="${OUTLINE}" stroke-width="2.8"/>
      ${equipped.extra !== 'extra-none' ? extraSvg(equipped.extra) : ''}
      ${equipped.pet !== 'pet-none' ? petSvg(equipped.pet) : ''}
      ${ear('left')}
      ${ear('right')}
      ${
        isKidHeadbandHat(equipped.hat)
          ? kidHeadbandBandSvg(equipped.hat, meta.hatAnchorY, 'youmi-spiky')
          : ''
      }
      <g class="youmi-hair-spikes zombie-hair-tuft">
        ${spikeHair()}
      </g>
      <g class="zombie-face">
        <g class="zombie-eye zombie-eye-left">
          <circle cx="-18" cy="-8" r="${leftEyeR}" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
          <circle class="zombie-pupil zombie-pupil-left" cx="${leftPupilX}" cy="${leftPupilY}" r="2.8" fill="#2d3e32"/>
          <ellipse class="zombie-eyelid" cx="-18" cy="-8" rx="${leftEyeR}" ry="${leftEyeR}" fill="${tint}"/>
        </g>
        <g class="zombie-eye zombie-eye-right">
          <circle cx="16" cy="-6" r="${rightEyeR}" fill="white" stroke="${OUTLINE}" stroke-width="2"/>
          <circle class="zombie-pupil zombie-pupil-right" cx="${rightPupilX}" cy="${rightPupilY}" r="2.5" fill="#2d3e32"/>
          <ellipse class="zombie-eyelid" cx="16" cy="-6" rx="${rightEyeR}" ry="${rightEyeR}" fill="${tint}"/>
        </g>
        ${mouth}
      </g>
      ${equipped.scarf !== 'scarf-none' ? scarfSvg(equipped.scarf, meta.scarfAnchorY, 'youmi-spiky') : ''}
      ${stickLegs()}
      <g class="zombie-hat">${
        equipped.hat !== 'hat-none' && !isKidHeadbandHat(equipped.hat)
          ? hatSvg(equipped.hat, meta.hatAnchorY, 'youmi-spiky')
          : ''
      }${
        isKidHeadbandHat(equipped.hat)
          ? kidHeadbandTopSvg(equipped.hat, meta.hatAnchorY, 'youmi-spiky')
          : ''
      }</g>
    </g>
  </svg>`;

  return figureWrap(
    `zombie-figure zombie-char-youmi-spiky${anim}${moodClass}${scratchClass}${reactionClass}`,
    `--zs: ${scale}; --zt: ${tint}; --zd: ${SKIN_DARK}`,
    sneezeCloudHtml(reaction),
    svg,
  );
}