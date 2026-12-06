import type { HatId } from '../assets/config';
import type { WrongReactionId } from './wrongReaction';

const OUTLINE = '#4a8a55';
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

export function hatSvg(id: HatId): string {
  switch (id) {
    case 'bow':
      return `<g transform="translate(0,-6)"><ellipse cx="-14" cy="0" rx="10" ry="7" fill="#ff8fab"/><ellipse cx="14" cy="0" rx="10" ry="7" fill="#ff8fab"/><circle cx="0" cy="0" r="5" fill="#ff6b9d"/></g>`;
    case 'party':
      return `<g transform="translate(0,-20)"><polygon points="0,-28 22,8 -22,8" fill="#ffd166"/><circle cx="-8" cy="-8" r="4" fill="#ff8fab"/><circle cx="8" cy="-12" r="3" fill="#7bdff2"/></g>`;
    case 'flower':
      return `<g transform="translate(0,-16)">${[0, 72, 144, 216, 288]
        .map(
          (a) =>
            `<ellipse cx="0" cy="-16" rx="8" ry="12" fill="#ffb3c6" transform="rotate(${a})"/>`,
        )
        .join('')}<circle r="6" fill="#ffd166"/></g>`;
    case 'crown':
      return `<g transform="translate(0,-18)"><path d="M-28 4 L-18 -16 L-8 0 L0 -20 L8 0 L18 -16 L28 4 Z" fill="#ffd166" stroke="#e6a800" stroke-width="2"/></g>`;
    case 'wizard':
      return `<g transform="translate(0,-16)"><polygon points="0,-32 26,10 -26,10" fill="#9b87f5"/><ellipse cx="0" cy="8" rx="30" ry="6" fill="#7b68ee"/></g>`;
    case 'star':
      return `<g transform="translate(0,-20)"><polygon points="0,-24 6,-6 24,-6 10,4 16,22 0,12 -16,22 -10,4 -24,-6 -6,-6" fill="#7bdff2" transform="scale(0.9)"/></g>`;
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
  animate?: boolean;
  reaction?: WrongReactionId | null;
}): string {
  const { tint, hat, scale, mood, scratch, animate = true, reaction = null } = opts;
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

  const mouthBlow = mood === 'blow'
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

  const sneezeCloud =
    reaction === 'sneeze'
      ? `<div class="sneeze-cloud" aria-hidden="true">${Array.from({ length: 10 })
          .map(
            (_, i) =>
              `<span class="sneeze-bit" style="--si:${i}"></span>`,
          )
          .join('')}</div>`
      : '';

  return `
    <div class="zombie-figure${anim}${moodClass}${scratchClass}${reactionClass}" style="--zs: ${scale}; --zt: ${tint}; --zd: ${SKIN_DARK}">
    ${sneezeCloud}
    <svg class="zombie-svg" viewBox="-72 -78 144 156" aria-hidden="true">
      <g class="zombie-body-stack">
        ${scratch ? armsScratch : armsUp}
        <path class="zombie-body" d="M0,-44 C36,-40 50,-8 48,24 C44,56 22,68 0,70 C-22,68 -44,56 -48,24 C-50,-8 -36,-40 0,-44 Z" fill="${tint}" stroke="${OUTLINE}" stroke-width="${OUTLINE_W}" stroke-linejoin="round"/>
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
        <g class="zombie-hat">${hatSvg(hat)}</g>
      </g>
    </svg>
    </div>`;
}