import { webkit } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

const ART = '/opt/cursor/artifacts';
const BASE = process.env.BZB_BASE || 'http://127.0.0.1:4173/?qa=1';
const STORAGE_KEY = 'baby-zombie-bubbles-v1';
const VIEWPORTS = [
  { name: 'landscape', width: 1180, height: 820 },
  { name: 'portrait', width: 820, height: 1180 },
];

const root = {
  ellie: {
    level: 4,
    brainPieces: 2,
    unlocked: ['hat-none', 'hat-bow', 'extra-none', 'colour-default', 'pet-none'],
    equipped: { hat: 'hat-bow', extra: 'extra-none', colour: 'colour-default', pet: 'pet-none' },
    missStreakOnQuestion: 0,
  },
  youmi: {
    level: 4,
    brainPieces: 2,
    unlocked: ['hat-none', 'hat-bow', 'extra-none', 'colour-default', 'pet-none'],
    equipped: { hat: 'hat-bow', extra: 'extra-none', colour: 'colour-default', pet: 'pet-none' },
    missStreakOnQuestion: 0,
  },
  muted: true,
  musicEnabled: true,
};

async function zombieMetrics(page) {
  return page.evaluate(() => {
    const svg = document.querySelector('#zombie-dock .zombie-svg');
    const wardrobe = document.querySelector('.wardrobe');
    const vw = window.innerWidth;
    const pick = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, cx: r.left + r.width / 2 };
    };
    const z = pick(svg);
    const w = pick(wardrobe);
    const bubbles = [...document.querySelectorAll('#bubble-canvas')].length;
    return { vw, zombie: z, wardrobe: w, hasCanvas: bubbles > 0 };
  });
}

function overlaps(a, b, gap = 6) {
  if (!a || !b) return false;
  return !(
    a.right + gap < b.left ||
    a.left - gap > b.right ||
    a.bottom + gap < b.top ||
    a.top - gap > b.bottom
  );
}

const report = [];
let failed = false;

await mkdir(ART, { recursive: true });
const browser = await webkit.launch();

for (const vp of VIEWPORTS) {
  for (const profile of ['ellie', 'youmi']) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(BASE);
    await page.evaluate(
      ([k, r]) => localStorage.setItem(k, JSON.stringify(r)),
      [STORAGE_KEY, root],
    );
    await page.click(`[data-profile-play="${profile}"]`);
    await page.waitForSelector('.game-scene');
    await page.waitForSelector(`#zombie-dock .zombie-char-${profile === 'ellie' ? 'ellie-cute' : 'youmi-spiky'}`);
    await page.waitForFunction(() => window.__BZB?.question);
    await page.waitForTimeout(700);

    const m = await zombieMetrics(page);
    const file = path.join(ART, `webkit-${profile}-play-ipad-${vp.name}.png`);
    await page.screenshot({ path: file, fullPage: false });
    const closeup = page.locator('#zombie-dock .zombie-svg');
    await closeup.screenshot({
      path: path.join(ART, `webkit-${profile}-zombie-${vp.name}.png`),
    });

    const delta = m.zombie ? Math.abs(m.zombie.cx - m.vw / 2) : 999;
    const maxDelta = vp.width * 0.06;
    const wardOverlap = overlaps(m.zombie, m.wardrobe, 4);

    const row = { profile, vp: vp.name, file, delta, maxDelta, wardOverlap, metrics: m };
    report.push(row);
    if (delta > maxDelta) {
      console.error('Zombie not centered', row);
      failed = true;
    }
    if (wardOverlap) {
      console.error('Zombie overlaps wardrobe', row);
      failed = true;
    }
    await context.close();
  }
}

await browser.close();
await writeFile(path.join(ART, 'webkit-play-centering-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (failed) process.exit(1);