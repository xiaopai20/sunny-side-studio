export interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  value: number;
  id: number;
  popping: boolean;
  popT: number;
  homeX: number;
  homeY: number;
  anchorX: number;
  anchorY: number;
  spawnX: number;
  spawnY: number;
  birth: number;
  bobPhase: number;
  floatSpeed: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hue: number;
}

export interface SpawnOrigin {
  x: number;
  y: number;
}

export interface ReservedZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Bottom-right wardrobe panel — keep answer bubbles tappable beside it. */
export function wardrobeReserveZone(width: number, height: number): ReservedZone {
  const wingW = Math.max(96, Math.min(148, width * 0.15));
  const wingH = Math.max(110, Math.min(240, height * 0.34));
  return { x: width - wingW - 6, y: height - wingH, w: wingW, h: wingH };
}

/** Keep answer bubbles out of Youmi's side chatter wings at the bottom of the playfield. */
export function youmiChatterReserveZones(
  width: number,
  height: number,
): ReservedZone[] {
  const bandTop = height * 0.62;
  const bandH = height - bandTop;
  const wingW = width * 0.26;
  return [
    { x: 0, y: bandTop, w: wingW, h: bandH },
    { x: width - wingW, y: bandTop, w: wingW, h: bandH },
  ];
}

export function answerBubbleReserveZones(
  profile: 'ellie' | 'youmi',
  width: number,
  height: number,
): ReservedZone[] {
  const zones = [wardrobeReserveZone(width, height)];
  if (profile === 'youmi') {
    zones.push(...youmiChatterReserveZones(width, height));
  }
  return zones;
}

let nextId = 0;

const MIN_TOUCH_RADIUS = 46;
const BUBBLE_GAP = 10;
/** Max position change per ~60fps frame while floating (prevents teleports). */
export const BUBBLE_MAX_FRAME_STEP = 6;
const HIT_PAD_EXTRA = 14;
const FLOAT_SPEED_BASE = 26;
const FLOAT_SPEED_PER_LEVEL = 2.5;

function bubbleRadius(width: number, height: number): number {
  return Math.max(Math.min(width, height) * 0.11, MIN_TOUCH_RADIUS);
}

export function mouthOrigin(width: number, height: number): SpawnOrigin {
  return { x: width * 0.5, y: height * 0.98 };
}

export function createBubbles(
  values: number[],
  width: number,
  height: number,
  level: number,
  spawn: SpawnOrigin,
  reserved: ReservedZone[] = [],
): Bubble[] {
  const radius = bubbleRadius(width, height);
  const top = height * 0.06 + radius;
  const bottom = height * 0.88 - radius;
  const floatSpeed =
    FLOAT_SPEED_BASE + Math.min(24, (level - 1) * FLOAT_SPEED_PER_LEVEL);
  const bubbles: Bubble[] = values.map((value, i) => {
    const homeX = width * 0.12 + ((i + 1) / (values.length + 1)) * width * 0.76;
    const homeY = top + ((bottom - top) * (i + 1)) / (values.length + 1);
    const angle = (i / values.length) * Math.PI * 2 + Math.random() * 0.45;
    const spd = floatSpeed * (0.55 + Math.random() * 0.4);
    return {
      x: spawn.x,
      y: spawn.y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      homeX,
      homeY,
      anchorX: homeX,
      anchorY: homeY,
      spawnX: spawn.x,
      spawnY: spawn.y,
      birth: 0,
      bobPhase: Math.random() * Math.PI * 2,
      floatSpeed,
      radius,
      value,
      id: nextId++,
      popping: false,
      popT: 0,
    };
  });
  for (const b of bubbles) {
    b.x = b.homeX;
    b.y = b.homeY;
  }
  separateBubbles(bubbles, width, top, bottom, reserved);
  for (const b of bubbles) {
    b.anchorX = b.x;
    b.anchorY = b.y;
    b.homeX = b.x;
    b.homeY = b.y;
    b.spawnX = spawn.x;
    b.spawnY = spawn.y;
    b.x = spawn.x;
    b.y = spawn.y;
    b.birth = 0;
  }
  return bubbles;
}

/** Scale anchored positions when the playfield size changes (no re-roll). */
export function rescaleBubblesForViewport(
  bubbles: Bubble[],
  oldW: number,
  oldH: number,
  newW: number,
  newH: number,
): void {
  if (oldW <= 0 || oldH <= 0 || newW <= 0 || newH <= 0) return;
  const sx = newW / oldW;
  const sy = newH / oldH;
  const rScale = Math.min(sx, sy);
  for (const b of bubbles) {
    b.anchorX *= sx;
    b.anchorY *= sy;
    b.homeX = b.anchorX;
    b.homeY = b.anchorY;
    b.spawnX *= sx;
    b.spawnY *= sy;
    b.radius *= rScale;
    b.x *= sx;
    b.y *= sy;
    b.vx *= rScale;
    b.vy *= rScale;
  }
}

function clampSpeed(b: Bubble): void {
  const cap = b.floatSpeed * 1.15;
  const s = Math.hypot(b.vx, b.vy);
  if (s > cap) {
    b.vx = (b.vx / s) * cap;
    b.vy = (b.vy / s) * cap;
  }
}

function applyStepCap(b: Bubble, nx: number, ny: number): void {
  let dx = nx - b.x;
  let dy = ny - b.y;
  const d = Math.hypot(dx, dy);
  if (d > BUBBLE_MAX_FRAME_STEP) {
    dx = (dx / d) * BUBBLE_MAX_FRAME_STEP;
    dy = (dy / d) * BUBBLE_MAX_FRAME_STEP;
  }
  b.x += dx;
  b.y += dy;
}

/** Gentle separation via velocity only (no position teleport). */
function softRepulseVelocity(bubbles: Bubble[], dt: number): void {
  const impulseCap = 42 * dt;
  for (let i = 0; i < bubbles.length; i++) {
    for (let j = i + 1; j < bubbles.length; j++) {
      const a = bubbles[i]!;
      const c = bubbles[j]!;
      if (a.popping || c.popping || a.birth < 1 || c.birth < 1) continue;
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const minDist = a.radius + c.radius + BUBBLE_GAP;
      if (d >= minDist) continue;
      const push = Math.min((minDist - d) * 0.35, impulseCap);
      const nx = dx / d;
      const ny = dy / d;
      a.vx -= nx * push;
      a.vy -= ny * push;
      c.vx += nx * push;
      c.vy += ny * push;
    }
  }
  for (const b of bubbles) {
    if (b.birth >= 1) clampSpeed(b);
  }
}

function separateBubbles(
  bubbles: Bubble[],
  width: number,
  top: number,
  bottom: number,
  reserved: ReservedZone[] = [],
): void {
  for (let iter = 0; iter < 32; iter++) {
    repulseBubbles(bubbles, width, top, bottom, reserved);
    let moved = false;
    for (const b of bubbles) {
      const beforeX = b.x;
      const beforeY = b.y;
      clampBubble(b, width, top, bottom, 12);
      nudgeOutOfReserved(b, reserved, width);
      if (b.x !== beforeX || b.y !== beforeY) moved = true;
    }
    if (!moved && iter > 4) {
      const overlaps = bubbles.some((a, i) =>
        bubbles.some(
          (c, j) => i < j && dist(a, c) < a.radius + c.radius + BUBBLE_GAP,
        ),
      );
      if (!overlaps) break;
    }
  }
}

function dist(a: Bubble, b: Bubble): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function clampBubble(
  b: Bubble,
  width: number,
  top: number,
  bottom: number,
  pad: number,
): void {
  b.x = Math.max(pad + b.radius, Math.min(width - pad - b.radius, b.x));
  b.y = Math.max(top, Math.min(bottom, b.y));
}

function pointInZone(x: number, y: number, z: ReservedZone): boolean {
  return x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
}

function nudgeOutOfReserved(b: Bubble, zones: ReservedZone[], width: number): void {
  for (const z of zones) {
    if (!pointInZone(b.x, b.y, z)) continue;
    b.y = Math.min(b.y, z.y - b.radius - BUBBLE_GAP);
    b.x += (width * 0.5 - b.x) * 0.22;
  }
}

function repulseBubbles(
  bubbles: Bubble[],
  width: number,
  top: number,
  bottom: number,
  reserved: ReservedZone[] = [],
): void {
  for (let i = 0; i < bubbles.length; i++) {
    for (let j = i + 1; j < bubbles.length; j++) {
      const a = bubbles[i]!;
      const c = bubbles[j]!;
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const minDist = a.radius + c.radius + BUBBLE_GAP;
      if (d < minDist) {
        const push = (minDist - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        c.x += nx * push;
        c.y += ny * push;
      }
    }
  }
  const pad = 12;
  for (const b of bubbles) {
    clampBubble(b, width, top, bottom, pad);
    nudgeOutOfReserved(b, reserved, width);
  }
}

export function updateBubbles(
  bubbles: Bubble[],
  dt: number,
  width: number,
  height: number,
  pad: number,
  timeSec: number,
): void {
  const minY = height * 0.05 + pad;
  const maxY = height * 0.9 - pad;
  softRepulseVelocity(bubbles, dt);
  for (const b of bubbles) {
    if (b.popping) {
      b.popT += dt;
      continue;
    }
    if (b.birth < 1) {
      b.birth = Math.min(1, b.birth + dt * 1.35);
      const t = easeOutBack(b.birth);
      const tx = lerp(b.spawnX, b.anchorX, t);
      const ty = lerp(b.spawnY, b.anchorY, t);
      applyStepCap(b, tx, ty);
      continue;
    }
    b.vx += Math.sin(timeSec * 0.65 + b.bobPhase) * 6 * dt;
    b.vy += Math.cos(timeSec * 0.52 + b.bobPhase * 1.1) * 5 * dt;
    clampSpeed(b);
    let nx = b.x + b.vx * dt;
    let ny = b.y + b.vy * dt;
    if (nx - b.radius < pad) {
      nx = pad + b.radius;
      b.vx = Math.abs(b.vx);
    }
    if (nx + b.radius > width - pad) {
      nx = width - pad - b.radius;
      b.vx = -Math.abs(b.vx);
    }
    if (ny - b.radius < minY) {
      ny = minY + b.radius;
      b.vy = Math.abs(b.vy);
    }
    if (ny + b.radius > maxY) {
      ny = maxY - b.radius;
      b.vy = -Math.abs(b.vy);
    }
    applyStepCap(b, nx, ny);
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutBack(t: number): number {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

export function drawBubbles(
  ctx: CanvasRenderingContext2D,
  bubbles: Bubble[],
  highlightQuestion: boolean,
): void {
  for (const b of bubbles) {
    if (b.popping && b.popT > 0.35) continue;
    let sizeScale = 1;
    if (b.birth < 1) {
      const t = easeOutBack(b.birth);
      sizeScale = 0.35 + t * 0.65;
    }
    const scale = b.popping ? 1 + b.popT * 3 : sizeScale;
    const alpha = b.popping ? Math.max(0, 1 - b.popT * 2.5) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    const r = b.radius * scale;
    const g = ctx.createRadialGradient(
      b.x - r * 0.3,
      b.y - r * 0.3,
      r * 0.1,
      b.x,
      b.y,
      r,
    );
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(200,230,255,0.55)');
    g.addColorStop(0.7, 'rgba(255,180,220,0.35)');
    g.addColorStop(1, 'rgba(180,255,200,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (!b.popping && b.birth > 0.25) {
      ctx.fillStyle = '#2d4a3e';
      const fontSize = Math.min(
        r * 0.82,
        (r * 1.35) / Math.max(1, String(b.value).length * 0.45),
      );
      ctx.font = `800 ${fontSize}px "Baloo 2", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = alpha * Math.min(1, (b.birth - 0.25) * 3);
      ctx.fillText(String(b.value), b.x, b.y + r * 0.05);
    }
    ctx.restore();
  }
  void highlightQuestion;
}

export function spawnConfetti(
  x: number,
  y: number,
  particles: Particle[],
): void {
  for (let i = 0; i < 24; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 280,
      vy: (Math.random() - 0.5) * 280 - 80,
      life: 0.6 + Math.random() * 0.4,
      hue: Math.random() * 360,
    });
  }
}

export function updateParticles(particles: Particle[], dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]!;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
): void {
  for (const p of particles) {
    ctx.fillStyle = `hsla(${p.hue},85%,65%,${Math.min(1, p.life)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function hitTest(bubbles: Bubble[], px: number, py: number): Bubble | null {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i]!;
    if (b.popping || b.birth < 0.85) continue;
    const hitR = b.radius + HIT_PAD_EXTRA;
    const dx = px - b.x;
    const dy = py - b.y;
    if (dx * dx + dy * dy <= hitR * hitR) return b;
  }
  return null;
}