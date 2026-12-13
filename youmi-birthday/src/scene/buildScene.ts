const BUNTING_CHARS = 'HAPPY BIRTHDAY!'.split('');

const BALLOON_LAYOUT: { x: number; y: number; c: { fill: string; stroke: string; hi: string } }[] = [
  { x: 118, y: 108, c: { fill: '#f8bbd0', stroke: '#ec407a', hi: 'rgba(255,255,255,0.55)' } },
  { x: 152, y: 82, c: { fill: '#ffe082', stroke: '#ffb300', hi: 'rgba(255,255,255,0.5)' } },
  { x: 188, y: 102, c: { fill: '#e1bee7', stroke: '#ab47bc', hi: 'rgba(255,255,255,0.45)' } },
  { x: 612, y: 84, c: { fill: '#b3e5fc', stroke: '#29b6f6', hi: 'rgba(255,255,255,0.55)' } },
  { x: 648, y: 108, c: { fill: '#c8e6c9', stroke: '#66bb6a', hi: 'rgba(255,255,255,0.4)' } },
  { x: 682, y: 82, c: { fill: '#f8bbd0', stroke: '#f06292', hi: 'rgba(255,255,255,0.5)' } },
  { x: 718, y: 98, c: { fill: '#ffe082', stroke: '#ffa726', hi: 'rgba(255,255,255,0.45)' } },
];

function buntingSvg(): string {
  const n = BUNTING_CHARS.length;
  return BUNTING_CHARS.map((ch, i) => {
    const t = i / (n - 1);
    const x = 42 + t * 716;
    const sag = Math.sin(t * Math.PI) * 22;
    const y = 34 + sag;
    const rot = (t - 0.5) * 8;
    const label = ch === ' ' ? '' : ch;
    return `
    <g class="bunting-flag interactive-item" data-interactive="flag-${i}" transform="translate(${x},${y}) rotate(${rot})">
      <path d="M0 0 L24 0 L12 28 Z" fill="#fff8e7" stroke="#bcaaa4" stroke-width="0.8"/>
      <path d="M1 1 L23 1 L12 26 Z" fill="#fffdf5"/>
      <text x="12" y="17" text-anchor="middle" font-size="11" font-weight="800" fill="#4527a0" font-family="Nunito,sans-serif">${label}</text>
    </g>`;
  }).join('');
}

function buntingLights(): string {
  return Array.from({ length: 18 }, (_, i) => {
    const t = i / 17;
    const x = 38 + t * 724;
    const y = 28 + Math.sin(t * Math.PI) * 18;
    return `<circle cx="${x}" cy="${y}" r="3.5" fill="#ffe082" filter="url(#glow)"><animate attributeName="opacity" values="0.45;1;0.45" dur="${0.7 + (i % 4) * 0.2}s" repeatCount="indefinite"/></circle>`;
  }).join('');
}

function balloonsSvg(): string {
  return BALLOON_LAYOUT.map(
    (b, i) => `
    <g class="balloon interactive-item" data-interactive="balloon-${i}" transform="translate(${b.x},${b.y})">
      <path class="balloon-string" d="M0 20 Q${i % 2 ? 6 : -6} 55 0 95" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="0.9"/>
      <g class="balloon-bob">
        <ellipse cx="0" cy="0" rx="17" ry="20" fill="${b.c.fill}" stroke="${b.c.stroke}" stroke-width="1.3" class="balloon-body"/>
        <ellipse cx="-5" cy="-6" rx="6" ry="8" fill="${b.c.hi}" opacity="0.85"/>
        <ellipse cx="0" cy="18" rx="3" ry="2" fill="${b.c.stroke}" opacity="0.5"/>
      </g>
    </g>`,
  ).join('');
}

function enchantedForestSvg(): string {
  const trees: { x: number; h: number; w: number; lean: number }[] = [
    { x: 65, h: 210, w: 95, lean: -4 },
    { x: 155, h: 195, w: 88, lean: 3 },
    { x: 255, h: 175, w: 78, lean: -2 },
    { x: 545, h: 200, w: 92, lean: 4 },
    { x: 640, h: 215, w: 98, lean: -3 },
    { x: 735, h: 190, w: 85, lean: 2 },
  ];
  return trees
    .map((tr) => {
      const garland = [40, 85, 130, 175]
        .map(
          (gy, gi) =>
            `<circle cx="${8 + (gi % 2) * 4}" cy="${gy}" r="2.2" fill="#fff9c4"><animate attributeName="opacity" values="0.35;1;0.35" dur="${1.1 + gi * 0.15}s" repeatCount="indefinite"/></circle>`,
        )
        .join('');
      return `
      <g transform="translate(${tr.x}, 155)">
        <path d="M0 0 Q${tr.lean} 40 ${tr.lean * 0.5} ${tr.h}" fill="none" stroke="#3e2723" stroke-width="14" stroke-linecap="round"/>
        <path d="M0 0 Q${tr.lean} 40 ${tr.lean * 0.5} ${tr.h}" fill="none" stroke="#5d4037" stroke-width="8" stroke-linecap="round" opacity="0.6"/>
        <ellipse cx="${tr.lean * 0.3}" cy="-25" rx="${tr.w}" ry="${tr.w * 0.85}" fill="#1b5e5a" opacity="0.35"/>
        <ellipse cx="${tr.lean * 0.2}" cy="-45" rx="${tr.w * 0.9}" ry="${tr.w * 0.75}" fill="#4527a0" opacity="0.45"/>
        <ellipse cx="0" cy="-60" rx="${tr.w * 0.75}" ry="${tr.w * 0.65}" fill="#6a1b9a" opacity="0.35"/>
        <g transform="translate(${tr.lean * 0.4}, 15)">${garland}</g>
      </g>`;
    })
    .join('');
}

function forestVioletSvg(): string {
  const petals = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(ang) * 40;
      const py = Math.sin(ang) * 36 - 22;
      const rot = (ang * 180) / Math.PI + 90;
      return `
      <g transform="translate(${px},${py}) rotate(${rot})">
        <path d="M0 -26 Q10 -8 0 22 Q-10 -8 0 -26 Z" fill="url(#violetPetal)" stroke="#9c27b0" stroke-width="0.6" opacity="0.96"/>
        <circle cx="-4" cy="-8" r="1.2" fill="#fff" opacity="0.7"><animate attributeName="opacity" values="0.3;1;0.3" dur="${1.2 + i * 0.2}s" repeatCount="indefinite"/></circle>
        <circle cx="5" cy="2" r="0.9" fill="#f3e5f5" opacity="0.8"/>
      </g>`;
    })
    .join('');

  return `
  <g class="forest-violet" transform="translate(400, 232)">
    <ellipse cx="0" cy="-18" rx="52" ry="48" fill="url(#violetAura)" opacity="0.55"/>

    ${petals}

    <!-- Dress layers (non-interactive, behind leaves) -->
    <g pointer-events="none">
      <path d="M-26 32 Q0 48 26 32 L22 58 Q0 68 -22 58 Z" fill="#8e24aa" opacity="0.9"/>
      <path d="M-22 36 Q0 52 22 36 L18 54 Q0 62 -18 54 Z" fill="#ab47bc"/>
      <path d="M-16 40 Q0 50 16 40 L14 48 Q0 54 -14 48 Z" fill="#ce93d8" opacity="0.85"/>
    </g>

  <g transform="translate(0, 28)">
      <path class="violet-stem interactive-item" data-interactive="stem" d="M0 8 L0 38" stroke="url(#sparklyBlueLeaf)" stroke-width="7" stroke-linecap="round" filter="url(#glow)"/>
    </g>

    <g class="violet-body interactive-item" data-interactive="violet">
      <!-- Arms holding stem -->
      <ellipse cx="-22" cy="22" rx="8" ry="11" fill="#ffe0bd" transform="rotate(-25 -22 22)"/>
      <ellipse cx="22" cy="22" rx="8" ry="11" fill="#ffe0bd" transform="rotate(25 22 22)"/>
      <ellipse cx="-26" cy="30" rx="5" ry="4" fill="#ffe0bd"/>
      <ellipse cx="26" cy="30" rx="5" ry="4" fill="#ffe0bd"/>

      <ellipse cx="0" cy="6" rx="34" ry="36" fill="#ffe0bd"/>
      <!-- Bangs -->
      <path d="M-32 -4 C-20 -28 0 -32 18 -26 C28 -22 32 -8 28 2 C20 -6 8 -10 0 -8 C-10 -10 -24 -4 -32 -4 Z" fill="#b39ddb"/>
      <path d="M-24 0 C-12 -14 0 -16 10 -12 C4 -6 -6 -4 -14 0 Z" fill="#ce93d8" opacity="0.85"/>

      <g class="crown interactive-item" data-interactive="crown" transform="translate(0, -30)">
        ${[
          { x: -16, c: '#f48fb1', dot: '#ffccbc' },
          { x: -8, c: '#ffccbc', dot: '#fff' },
          { x: 0, c: '#ce93d8', dot: '#f48fb1' },
          { x: 8, c: '#fff59d', dot: '#ffccbc' },
          { x: 16, c: '#f48fb1', dot: '#fff59d' },
        ]
          .map(
            (f) =>
              `<g transform="translate(${f.x},0)"><circle r="5.5" fill="${f.c}" stroke="#fff" stroke-width="0.6"/><circle cy="-5" r="3" fill="${f.dot}"/><ellipse cy="-7" rx="2.5" ry="3.5" fill="${f.c}" opacity="0.9"/></g>`,
          )
          .join('')}
      </g>

      <!-- Eyes -->
      <g class="eye eye-left">
        <ellipse cx="-13" cy="4" rx="11" ry="13" fill="#311b92"/>
        <ellipse cx="-11" cy="2" rx="8" ry="9" fill="#4a148c"/>
        <ellipse cx="-9" cy="0" rx="5" ry="6" fill="#1a0033"/>
        <ellipse cx="-12" cy="-2" rx="3.5" ry="4" fill="#fff" opacity="0.95"/>
        <circle cx="-8" cy="2" r="2" fill="#fff"/>
        <circle cx="-10" cy="4" r="1" fill="#fff" opacity="0.85"/>
      </g>
      <g class="eye eye-right">
        <ellipse cx="13" cy="4" rx="11" ry="13" fill="#311b92"/>
        <ellipse cx="11" cy="2" rx="8" ry="9" fill="#4a148c"/>
        <ellipse cx="9" cy="0" rx="5" ry="6" fill="#1a0033"/>
        <ellipse cx="12" cy="-2" rx="3.5" ry="4" fill="#fff" opacity="0.95"/>
        <circle cx="8" cy="2" r="2" fill="#fff"/>
        <circle cx="10" cy="4" r="1" fill="#fff" opacity="0.85"/>
      </g>
      <ellipse cx="-20" cy="14" rx="7" ry="5" fill="#f8bbd0" opacity="0.65"/>
      <ellipse cx="20" cy="14" rx="7" ry="5" fill="#f8bbd0" opacity="0.65"/>
      <ellipse cx="0" cy="16" rx="3" ry="2" fill="#d81b60" opacity="0.35"/>
      <path d="M-7 20 Q0 26 7 20 Q0 23 -7 20 Z" fill="#ad1457"/>
      <path d="M-5 21 Q0 24 5 21" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.35"/>

      <ellipse cx="-9" cy="52" rx="7" ry="3.5" fill="#ffe0bd"/>
      <ellipse cx="9" cy="52" rx="7" ry="3.5" fill="#ffe0bd"/>
    </g>

    <!-- Waist leaves on top of dress -->
    <g transform="translate(0, 38)">
      <g class="leaf-left interactive-item" data-interactive="leaf-left" transform="translate(0, 0)">
        <path d="M0 4 C-22 -4 -48 6 -44 28 C-26 36 -8 20 0 4 Z" fill="url(#sparklyBlueLeaf)" stroke="#4fc3f7" stroke-width="1.3" filter="url(#softGlow)"/>
        <path d="M-10 12 C-22 8 -32 16 -30 24" fill="none" stroke="#e0f7fa" stroke-width="0.9" opacity="0.75"/>
        <circle cx="-24" cy="16" r="2.2" fill="#fff"><animate attributeName="opacity" values="0.2;1;0.2" dur="1s" repeatCount="indefinite"/></circle>
        <circle cx="-14" cy="20" r="1.4" fill="#81d4fa"><animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite"/></circle>
      </g>
      <g class="leaf-right interactive-item" data-interactive="leaf-right" transform="translate(0, 0)">
        <path d="M0 4 C22 -4 48 6 44 28 C26 36 8 20 0 4 Z" fill="url(#sparklyBlueLeaf)" stroke="#4fc3f7" stroke-width="1.3" filter="url(#softGlow)"/>
        <path d="M10 12 C22 8 32 16 30 24" fill="none" stroke="#e0f7fa" stroke-width="0.9" opacity="0.75"/>
        <circle cx="24" cy="16" r="2.2" fill="#fff"><animate attributeName="opacity" values="0.5;1;0.5" dur="1.2s" repeatCount="indefinite"/></circle>
      </g>
    </g>
  </g>`;
}

function birthdayCakeSvg(): string {
  return `
  <g class="birthday-cake interactive-item" data-interactive="cake" transform="translate(125, 198)">
    <ellipse cx="0" cy="62" rx="44" ry="9" fill="#d7ccc8" opacity="0.35"/>
  <ellipse cx="0" cy="58" rx="36" ry="7" fill="#efebe9"/>
    <path d="M-28 58 L-26 48 L26 48 L28 58 Z" fill="#ffecb3" stroke="#d7ccc8"/>
    <rect x="-24" y="42" width="48" height="8" rx="2" fill="#fffde7" stroke="#e0e0e0"/>
    <path d="M-30 48 Q0 52 30 48" fill="none" stroke="#ce93d8" stroke-width="4"/>
    <path d="M-28 20 Q0 6 28 20 L30 48 L-30 48 Z" fill="#fefefe" stroke="#e1bee7" stroke-width="1"/>
    <path d="M-26 30 Q-26 38 -20 42 M26 30 Q26 38 20 42 M0 24 Q4 34 0 42 M-10 26 Q-8 36 -12 40 M10 26 Q8 36 12 40" fill="none" stroke="#ba68c8" stroke-width="2.5" stroke-linecap="round"/>
    ${[-16, 0, 16].map((bx) => `<circle cx="${bx}" cy="26" r="5.5" fill="#8e24aa"/><circle cx="${bx}" cy="24" r="2" fill="#f48fb1" opacity="0.8"/>`).join('')}
    <rect x="-24" y="12" width="48" height="12" rx="5" fill="#fff" stroke="#e1bee7"/>
    ${[-22, -12, -2, 8, 18, 28].map(
      (cx, i) => `
    <g transform="translate(${cx}, 14)">
      <rect x="-1.2" y="-6" width="2.4" height="7" fill="#fff8e1"/>
      <ellipse cx="0" cy="-7.5" rx="1.8" ry="2.5" fill="#ffc107" class="tiny-flame"><animate attributeName="ry" values="2.5;3.2;2.5" dur="${0.35 + i * 0.05}s" repeatCount="indefinite"/></ellipse>
    </g>`,
    ).join('')}
    <g class="candle-six" transform="translate(0, -2)">
      <rect x="-5" y="-20" width="10" height="18" rx="2" fill="#fffde7" stroke="#ffd54f" stroke-width="0.8"/>
      <text x="0" y="-6" text-anchor="middle" font-size="18" font-weight="900" fill="#ff8f00" stroke="#ffd700" stroke-width="0.5">6</text>
      <g class="cake-flame-wrap" transform="translate(0,-22)">
        <ellipse cx="0" cy="0" rx="3" ry="5" fill="#ffeb3b" class="cake-flame" opacity="0.95"/>
        <ellipse cx="0" cy="1" rx="1.8" ry="3" fill="#ff9800"/>
      </g>
    </g>
  </g>`;
}

function candlesFg(): string {
  const positions = [72, 148, 618, 688, 742];
  return positions
    .map(
      (x, i) => `
    <g class="fg-candle interactive-item" data-interactive="candle-${i}" transform="translate(${x}, 328)">
      <ellipse cx="0" cy="20" rx="22" ry="6" fill="url(#candlePool)" opacity="0.85"/>
      <ellipse cx="0" cy="18" rx="17" ry="4" fill="#eceff1" opacity="0.9"/>
      <rect x="-5.5" y="-4" width="11" height="22" rx="3.5" fill="#fff8e1" stroke="#d7ccc8" stroke-width="0.6"/>
      <g class="flame">
        <ellipse cx="0" cy="-10" rx="5.5" ry="9" fill="#ffeb3b" opacity="0.95"/>
        <ellipse cx="0" cy="-8" rx="3.2" ry="5.5" fill="#ff9800"/>
      </g>
    </g>`,
    )
    .join('');
}

function meadowSvg(): string {
  return `
  <ellipse cx="400" cy="455" rx="450" ry="95" fill="url(#meadowGrad)" opacity="0.95"/>
  <ellipse cx="400" cy="438" rx="380" ry="45" fill="url(#tableGlow)" opacity="0.7"/>`;
}

export function buildSceneHtml(): string {
  return `
  <div class="card-scene" role="img" aria-label="Magical forest birthday card for Youmi">
    <header class="top-controls">
      <a class="studio-link" href="../">← Studio</a>
      <button type="button" class="sound-toggle" id="sound-toggle" aria-pressed="true">🔊 Sound</button>
    </header>
    <div class="sound-hint hidden" id="sound-hint">Tap anywhere for magical sounds ✨</div>

    <svg class="scene-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1a0f33"/>
          <stop offset="45%" stop-color="#3d2066"/>
          <stop offset="78%" stop-color="#2a1b5e"/>
          <stop offset="100%" stop-color="#141c3a"/>
        </linearGradient>
        <linearGradient id="skyWarm" x1="0" y1="0.6" x2="1" y2="1">
          <stop offset="0%" stop-color="#7b1fa2" stop-opacity="0.15"/>
          <stop offset="100%" stop-color="#ff8f00" stop-opacity="0.08"/>
        </linearGradient>
        <radialGradient id="violetPetal" cx="40%" cy="25%">
          <stop offset="0%" stop-color="#e1bee7"/>
          <stop offset="55%" stop-color="#ab47bc"/>
          <stop offset="100%" stop-color="#6a1b9a"/>
        </radialGradient>
        <radialGradient id="violetAura" cx="50%" cy="50%">
          <stop offset="0%" stop-color="#ce93d8" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#4a148c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="sparklyBlueLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e1f5fe">
            <animate attributeName="stop-color" values="#e1f5fe;#81d4fa;#b3e5fc;#e1f5fe" dur="2.4s" repeatCount="indefinite"/>
          </stop>
          <stop offset="45%" stop-color="#29b6f6">
            <animate attributeName="stop-color" values="#29b6f6;#0288d1;#4fc3f7;#29b6f6" dur="2s" repeatCount="indefinite"/>
          </stop>
          <stop offset="100%" stop-color="#01579b"/>
        </linearGradient>
        <radialGradient id="meadowGrad" cx="50%" cy="40%">
          <stop offset="0%" stop-color="#b39ddb" stop-opacity="0.55"/>
          <stop offset="50%" stop-color="#7e57c2" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#311b92" stop-opacity="0.2"/>
        </radialGradient>
        <radialGradient id="tableGlow" cx="50%" cy="50%">
          <stop offset="0%" stop-color="#fff9c4" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#fff9c4" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="candlePool" cx="50%" cy="50%">
          <stop offset="0%" stop-color="#fff9c4" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#ffd54f" stop-opacity="0"/>
        </radialGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="softGlow">
          <feGaussianBlur stdDeviation="4" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <rect width="800" height="460" fill="url(#skyGrad)"/>
      <rect width="800" height="460" fill="url(#skyWarm)"/>

      <g class="forest interactive-item" data-interactive="forest">
        ${enchantedForestSvg()}
      </g>

      <!-- Bunting -->
      <path d="M32 22 Q400 52 768 22" fill="none" stroke="#6d4c41" stroke-width="2.2"/>
      ${buntingLights()}
      ${buntingSvg()}

      ${balloonsSvg()}
      ${meadowSvg()}
      ${birthdayCakeSvg()}

      <g transform="translate(598, 228)">
        <rect x="0" y="32" width="42" height="7" rx="2" fill="#6d4c41"/>
        <g class="mini-cake interactive-item" data-interactive="mini-cake" transform="translate(8, 8)">
          <rect x="0" y="20" width="26" height="6" fill="#e1bee7" rx="1"/>
          <rect x="2" y="13" width="22" height="7" fill="#ce93d8" rx="1"/>
          <rect x="5" y="6" width="16" height="7" fill="#f3e5f5" rx="1"/>
          <circle cx="13" cy="4" r="3" fill="#ffd54f"/>
        </g>
      </g>
      <g transform="translate(652, 214)">
        <rect x="0" y="44" width="46" height="7" rx="2" fill="#5d4037"/>
        <g class="fairy-dome interactive-item" data-interactive="dome" transform="translate(5, 10)">
          <ellipse cx="18" cy="36" rx="22" ry="6" fill="#8d6e63" opacity="0.45"/>
          <path d="M0 32 Q18 -2 36 32 Z" fill="rgba(187,222,251,0.4)" stroke="#81d4fa" stroke-width="1.2"/>
          ${[6, 14, 22, 28].map(
            (fx, i) =>
              `<circle cx="${fx}" cy="${16 + i * 2}" r="2.2" fill="#fff59d"><animate attributeName="opacity" values="0.35;1;0.35" dur="${0.9 + i * 0.25}s" repeatCount="indefinite"/></circle>`,
          ).join('')}
        </g>
      </g>

      ${forestVioletSvg()}
      ${candlesFg()}

      <g class="star-charm interactive-item" data-interactive="star" transform="translate(472, 368)">
        <polygon points="0,-11 3.5,-3.5 11,-3.5 4,1.5 6.5,9 0,4.5 -6.5,9 -4,1.5 -11,-3.5 -3.5,-3.5" fill="#ffd700" stroke="#ff8f00" stroke-width="0.8" filter="url(#glow)"/>
      </g>
    </svg>

    <motionFooter />
  </div>`;
}

export function motionFooterHtml(): string {
  return `
    <div class="greeting-panel">
      <div class="greeting interactive-item" data-interactive="greeting">
        <p class="greet-line">Happy Birthday,</p>
        <p class="greet-name">YOUMI!</p>
        <p class="greet-from">Love, Forest Violet</p>
      </div>
    </div>`;
}

export function assembleScene(): string {
  return buildSceneHtml().replace('<motionFooter />', motionFooterHtml());
}