export type BurstKind = 'sparkle' | 'confetti' | 'star' | 'ember' | 'snowglobe';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: BurstKind;
  rot: number;
  vr: number;
}

export class ParticleCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private raf = 0;
  private ambient: Particle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2d context required');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.seedAmbient();
    this.loop();
  }

  resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private seedAmbient(): void {
    for (let i = 0; i < 35; i++) {
      this.ambient.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.15,
        vy: -0.05 - Math.random() * 0.2,
        life: 9999,
        maxLife: 9999,
        size: 1 + Math.random() * 2,
        color: `rgba(255, ${200 + Math.random() * 55}, 120, ${0.3 + Math.random() * 0.4})`,
        kind: 'sparkle',
        rot: Math.random() * Math.PI,
        vr: 0,
      });
    }
  }

  burst(x: number, y: number, kind: BurstKind, count = 24): void {
    const palettes: Record<BurstKind, string[]> = {
      sparkle: ['#fff9c4', '#e1bee7', '#81d4fa', '#ffffff'],
      confetti: ['#f48fb1', '#ffd54f', '#ce93d8', '#81d4fa', '#a5d6a7'],
      star: ['#ffd700', '#fff59d', '#ffffff'],
      ember: ['#ffab40', '#ff6f00', '#ffd54f'],
      snowglobe: ['#b3e5fc', '#ffffff', '#81d4fa'],
    };
    const colors = palettes[kind];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const sp = 1.5 + Math.random() * 4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 0,
        maxLife: 40 + Math.random() * 40,
        size: kind === 'confetti' ? 4 + Math.random() * 4 : 2 + Math.random() * 3,
        color: colors[i % colors.length]!,
        kind,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.2,
      });
    }
  }

  shootingStar(): void {
    const x = Math.random() * window.innerWidth * 0.5;
    const y = Math.random() * window.innerHeight * 0.3;
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        x: x + i * 8,
        y: y + i * 4,
        vx: 6,
        vy: 2,
        life: 0,
        maxLife: 20 + i,
        size: 3,
        color: '#fffde7',
        kind: 'star',
        rot: 0,
        vr: 0,
      });
    }
  }

  private loop = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.ctx.clearRect(0, 0, w, h);
    for (const p of this.ambient) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < 0) p.y = h;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      const tw = 0.4 + Math.sin(performance.now() * 0.003 + p.x) * 0.3;
      this.ctx.fillStyle = p.color.replace(/[\d.]+\)$/, `${tw})`);
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
  for (const list of [this.particles]) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]!;
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.rot += p.vr;
        const t = 1 - p.life / p.maxLife;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.globalAlpha = t;
        this.ctx.fillStyle = p.color;
        if (p.kind === 'confetti') {
          this.ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else {
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          this.ctx.fill();
        }
        this.ctx.restore();
      }
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  destroy(): void {
    cancelAnimationFrame(this.raf);
  }
}