const BUNTING = 'HAPPY BIRTHDAY!'.split('');

const BALLOON_COLORS = [
  { fill: '#f8bbd0', stroke: '#ec407a' },
  { fill: '#ffe082', stroke: '#ffb300' },
  { fill: '#e1bee7', stroke: '#ab47bc' },
  { fill: '#b3e5fc', stroke: '#29b6f6' },
  { fill: '#c8e6c9', stroke: '#66bb6a' },
  { fill: '#f8bbd0', stroke: '#f06292' },
  { fill: '#ffe082', stroke: '#ffa726' },
];

function buntingSvg(): string {
  return BUNTING.map(
    (ch, i) => `
    <g class="bunting-flag interactive-item" data-interactive="flag-${i}" transform="translate(${52 + i * 34}, 28)">
      <path d="M0 0 L14 0 L7 20 Z" fill="#fffef8" stroke="#7e57c2" stroke-width="0.6"/>
      <text x="7" y="13" text-anchor="middle" font-size="9" font-weight="700" fill="#5e35b1" font-family="Nunito,sans-serif">${ch === ' ' ? '' : ch}</text>
    </g>`,
  ).join('');
}

function balloonsSvg(): string {
  return BALLOON_COLORS.map(
    (c, i) => {
      const x = i < 3 ? 45 + i * 28 : 680 + (i - 3) * 32;
      const y = i < 3 ? 95 + (i % 2) * 18 : 110 + ((i - 3) % 2) * 22;
      return `
      <g class="balloon interactive-item" data-interactive="balloon-${i}" transform="translate(${x},${y})">
        <ellipse cx="0" cy="0" rx="14" ry="17" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.2" class="balloon-body"/>
        <path d="M0 15 Q3 22 0 28" fill="none" stroke="#ccc" stroke-width="0.8"/>
      </g>`;
    },
  ).join('');
}

function candlesFg(): string {
  const positions = [80, 155, 620, 695, 750];
  return positions
    .map(
      (x, i) => `
    <g class="fg-candle interactive-item" data-interactive="candle-${i}" transform="translate(${x}, 318)">
      <ellipse cx="0" cy="18" rx="16" ry="4" fill="#e0e0e0" opacity="0.8"/>
      <rect x="-5" y="-8" width="10" height="24" rx="3" fill="#fff8e1" stroke="#d7ccc8"/>
      <g class="flame">
        <ellipse cx="0" cy="-12" rx="5" ry="8" fill="#ffeb3b" opacity="0.95"/>
        <ellipse cx="0" cy="-10" rx="3" ry="5" fill="#ff9800"/>
      </g>
    </g>`,
    )
    .join('');
}

export function buildSceneHtml(): string {
  return `
  <div class="card-scene" role="img" aria-label="Magical forest birthday card for Youmi">
    <header class="top-controls">
      <a class="studio-link" href="../">← Studio</a>
      <button type="button" class="sound-toggle" id="sound-toggle" aria-pressed="true">🔊 Sound</button>
    </header>
    <div class="sound-hint hidden" id="sound-hint">Tap anywhere for magical sounds ✨</div>

    <svg class="scene-svg" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2d1b52"/>
          <stop offset="55%" stop-color="#4a2c7a"/>
          <stop offset="100%" stop-color="#1a237e"/>
        </linearGradient>
        <radialGradient id="violetPetal" cx="40%" cy="30%">
          <stop offset="0%" stop-color="#ce93d8"/>
          <stop offset="100%" stop-color="#7b1fa2"/>
        </radialGradient>
        <linearGradient id="sparklyBlueLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e1f5fe">
            <animate attributeName="stop-color" values="#e1f5fe;#4fc3f7;#b3e5fc;#e1f5fe" dur="2.5s" repeatCount="indefinite"/>
          </stop>
          <stop offset="50%" stop-color="#29b6f6">
            <animate attributeName="stop-color" values="#29b6f6;#0277bd;#81d4fa;#29b6f6" dur="2.2s" repeatCount="indefinite"/>
          </stop>
          <stop offset="100%" stop-color="#01579b"/>
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="softGlow">
          <feGaussianBlur stdDeviation="3.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <rect width="800" height="480" fill="url(#skyGrad)"/>

      <!-- Forest back -->
      <g class="forest interactive-item" data-interactive="forest" opacity="0.95">
        ${[120, 200, 280, 520, 600, 680].map(
          (tx, i) => `
        <g transform="translate(${tx}, 80)">
          <rect x="-8" y="0" width="16" height="200" rx="4" fill="#3e2723"/>
          <ellipse cx="0" cy="-10" rx="55" ry="70" fill="#4527a0" opacity="0.65"/>
          <path d="M-6 20 Q-6 60 -6 120" stroke="#ffd54f" stroke-width="1.5" fill="none" opacity="0.7" class="fairy-strand"/>
          ${[30, 70, 110].map(
            (fy) =>
              `<circle cx="${(i % 2) * 4 - 2}" cy="${fy}" r="2.5" fill="#fff59d" class="twinkle-dot"><animate attributeName="opacity" values="0.3;1;0.3" dur="${1.2 + i * 0.2}s" repeatCount="indefinite"/></circle>`,
          ).join('')}
        </g>`,
        ).join('')}
      </g>

      <!-- Bunting lights string -->
      <path d="M30 25 Q400 45 770 25" fill="none" stroke="#5d4037" stroke-width="2"/>
      ${Array.from({ length: 16 }, (_, i) => {
        const x = 45 + i * 47;
        return `<circle cx="${x}" cy="${28 + Math.sin(i) * 3}" r="3" fill="#ffeb3b" filter="url(#glow)"><animate attributeName="opacity" values="0.5;1;0.5" dur="${0.8 + (i % 5) * 0.15}s" repeatCount="indefinite"/></circle>`;
      }).join('')}
      ${buntingSvg()}

      ${balloonsSvg()}

      <!-- Cake left -->
      <g class="birthday-cake interactive-item" data-interactive="cake" transform="translate(95, 210)">
        <ellipse cx="0" cy="52" rx="38" ry="8" fill="#eceff1"/>
        <path d="M-32 52 L-28 20 Q0 8 28 20 L32 52 Z" fill="#fafafa" stroke="#e1bee7" stroke-width="1"/>
        <path d="M-26 32 Q0 22 26 32" fill="none" stroke="#ce93d8" stroke-width="3"/>
        ${[ -18, 0, 18 ].map((bx) => `<circle cx="${bx}" cy="24" r="5" fill="#ab47bc"/>`).join('')}
        <rect x="-22" y="8" width="44" height="14" rx="4" fill="#fff" stroke="#e1bee7"/>
        <!-- 6 candle -->
        <g class="candle-six" transform="translate(0, -8)">
          <text x="0" y="6" text-anchor="middle" font-size="16" font-weight="800" fill="#ffd700" filter="url(#glow)">6</text>
          <rect x="-2" y="-18" width="4" height="14" fill="#fff8e1"/>
          <ellipse cx="0" cy="-20" rx="3" ry="5" fill="#ffeb3b" class="cake-flame"/>
        </g>
        ${[ -24, -14, -4, 6, 16, 26 ].map(
          (cx, i) => `
        <g transform="translate(${cx}, 2)">
          <rect x="-1.5" y="-8" width="3" height="8" fill="#fffde7"/>
          <ellipse cx="0" cy="-9" rx="2" ry="3" fill="#ffc107" class="tiny-flame"><animate attributeName="ry" values="3;3.8;3" dur="${0.4 + i * 0.05}s" repeatCount="indefinite"/></ellipse>
        </g>`,
        ).join('')}
      </g>

      <!-- Right treats -->
      <g transform="translate(600, 235)">
        <rect x="0" y="30" width="40" height="8" rx="2" fill="#6d4c41"/>
        <g class="mini-cake interactive-item" data-interactive="mini-cake" transform="translate(8, 10)">
          <rect x="0" y="18" width="24" height="6" fill="#e1bee7"/>
          <rect x="2" y="12" width="20" height="6" fill="#ce93d8"/>
          <rect x="4" y="6" width="16" height="6" fill="#f3e5f5"/>
          <circle cx="12" cy="4" r="3" fill="#ffd54f"/>
        </g>
      </g>
      <g transform="translate(655, 220)">
        <rect x="0" y="42" width="44" height="8" rx="2" fill="#5d4037"/>
        <g class="fairy-dome interactive-item" data-interactive="dome" transform="translate(4, 8)">
          <ellipse cx="18" cy="34" rx="20" ry="6" fill="#8d6e63" opacity="0.5"/>
          <path d="M0 30 Q18 -5 36 30 Z" fill="rgba(200,230,255,0.35)" stroke="#81d4fa" stroke-width="1"/>
          ${[8, 18, 28].map(
            (fx, i) =>
              `<circle cx="${fx}" cy="${18 + i * 3}" r="2" fill="#fff59d"><animate attributeName="opacity" values="0.4;1;0.4" dur="${1 + i * 0.3}s" repeatCount="indefinite"/></circle>`,
          ).join('')}
        </g>
      </g>

      <!-- Forest Violet -->
      <g class="forest-violet" transform="translate(400, 248)">
        <!-- Stem sparkly blue -->
        <path class="violet-stem interactive-item" data-interactive="stem" d="M0 42 L0 72" stroke="url(#sparklyBlueLeaf)" stroke-width="8" stroke-linecap="round" filter="url(#glow)"/>

        <!-- Sparkly blue leaves -->
        <g class="leaf-left interactive-item" data-interactive="leaf-left" transform="translate(-28, 38)">
          <path d="M0 0 Q-28 -8 -32 12 Q-8 22 0 0 Z" fill="url(#sparklyBlueLeaf)" stroke="#4fc3f7" stroke-width="1" filter="url(#softGlow)"/>
          <circle cx="-18" cy="6" r="1.5" fill="#fff" opacity="0.9"><animate attributeName="opacity" values="0.2;1;0.2" dur="1.1s" repeatCount="indefinite"/></circle>
          <circle cx="-10" cy="10" r="1" fill="#e0f7fa"><animate attributeName="opacity" values="0.3;1;0.3" dur="0.9s" repeatCount="indefinite"/></circle>
        </g>
        <g class="leaf-right interactive-item" data-interactive="leaf-right" transform="translate(28, 38)">
          <path d="M0 0 Q28 -8 32 12 Q8 22 0 0 Z" fill="url(#sparklyBlueLeaf)" stroke="#4fc3f7" stroke-width="1" filter="url(#softGlow)"/>
          <circle cx="18" cy="6" r="1.5" fill="#fff" opacity="0.9"><animate attributeName="opacity" values="0.5;1;0.5" dur="1.3s" repeatCount="indefinite"/></circle>
        </g>

        <!-- Petal frame -->
        ${[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const px = Math.cos(ang) * 38;
          const py = Math.sin(ang) * 34 - 20;
          return `<ellipse cx="${px}" cy="${py}" rx="18" ry="28" fill="url(#violetPetal)" transform="rotate(${(ang * 180) / Math.PI + 90} ${px} ${py})" opacity="0.95"/>`;
        }).join('')}

        <g class="violet-body interactive-item" data-interactive="violet" transform="translate(0, -18)">
          <ellipse cx="0" cy="8" rx="32" ry="34" fill="#ffe0bd"/>
          <path d="M-30 -8 Q0 -42 30 -8" fill="#b39ddb" opacity="0.9"/>
          <g class="crown interactive-item" data-interactive="crown" transform="translate(0, -32)">
            ${[
              { x: -14, c: '#f48fb1' },
              { x: -7, c: '#fff59d' },
              { x: 0, c: '#ce93d8' },
              { x: 7, c: '#f48fb1' },
              { x: 14, c: '#fff59d' },
            ]
              .map(
                (f) =>
                  `<circle cx="${f.x}" cy="0" r="5" fill="${f.c}" stroke="#fff" stroke-width="0.5"/><ellipse cx="${f.x}" cy="-4" rx="3" ry="4" fill="${f.c}"/>`,
              )
              .join('')}
          </g>
          <ellipse cx="-12" cy="2" rx="9" ry="11" fill="#4a148c"/>
          <ellipse cx="12" cy="2" rx="9" ry="11" fill="#4a148c"/>
          <ellipse cx="-10" cy="0" rx="4" ry="5" fill="#fff" opacity="0.85"/>
          <ellipse cx="14" cy="0" rx="4" ry="5" fill="#fff" opacity="0.85"/>
          <circle cx="-12" cy="2" r="2" fill="#1a0033"/>
          <circle cx="12" cy="2" r="2" fill="#1a0033"/>
          <ellipse cx="-18" cy="12" rx="6" ry="4" fill="#f8bbd0" opacity="0.6"/>
          <ellipse cx="18" cy="12" rx="6" ry="4" fill="#f8bbd0" opacity="0.6"/>
          <path d="M-6 18 Q0 22 6 18" fill="none" stroke="#c2185b" stroke-width="1.5" stroke-linecap="round"/>
          <ellipse cx="0" cy="38" rx="22" ry="14" fill="#9c27b0" opacity="0.85"/>
          <ellipse cx="-8" cy="52" rx="6" ry="3" fill="#ffe0bd"/>
          <ellipse cx="8" cy="52" rx="6" ry="3" fill="#ffe0bd"/>
        </g>
      </g>

      ${candlesFg()}

      <!-- Star charm -->
      <g class="star-charm interactive-item" data-interactive="star" transform="translate(420, 390)">
        <polygon points="0,-10 3,-3 10,-3 4,1 6,8 0,4 -6,8 -4,1 -10,-3 -3,-3" fill="#ffd700" stroke="#ff8f00" stroke-width="0.8" filter="url(#glow)"/>
      </g>

      <!-- Ground flowers -->
      ${Array.from({ length: 12 }, (_, i) => {
        const x = 60 + i * 62;
        return `<circle cx="${x}" cy="400" r="3" fill="#ce93d8" opacity="0.7"/>`;
      }).join('')}
    </svg>

    <motionFooter />
  </div>`;
}

export function motionFooterHtml(): string {
  return `
    <div class="greeting interactive-item" data-interactive="greeting">
      <p class="greet-line">Happy Birthday,</p>
      <p class="greet-name">YOUMI!</p>
      <p class="greet-from">Love, Forest Violet</p>
    </div>`;
}

export function assembleScene(): string {
  return buildSceneHtml().replace('<motionFooter />', motionFooterHtml());
}