import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

const ART = '/opt/cursor/artifacts';
const BASE = process.env.PW_BASE ?? 'http://127.0.0.1:4173';

const issues = [];

async function getCorrect(page) {
  return page.evaluate(() => {
    const q = (window).__qaQuestion;
    return q?.correctAnswer ?? null;
  });
}

async function tapCorrectBubble(page) {
  return page.evaluate(() => {
    const q = (window).__qaQuestion;
    const bubbles = (window).__qaBubbles;
    if (!q || !bubbles) return false;
    const b = bubbles.find((x) => x.value === q.correctAnswer && !x.popping);
    if (!b) return false;
    const canvas = document.getElementById('bubble-canvas');
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const x = rect.left + b.x;
    const y = rect.top + b.y;
    canvas.dispatchEvent(
      new MouseEvent('click', { clientX: x, clientY: y, bubbles: true }),
    );
    return true;
  });
}

async function tapWrongBubble(page) {
  return page.evaluate(() => {
    const q = (window).__qaQuestion;
    const bubbles = (window).__qaBubbles;
    if (!q || !bubbles) return false;
    const b = bubbles.find((x) => x.value !== q.correctAnswer && !x.popping);
    if (!b) return false;
    const canvas = document.getElementById('bubble-canvas');
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(
      new MouseEvent('click', {
        clientX: rect.left + b.x,
        clientY: rect.top + b.y,
        bubbles: true,
      }),
    );
    return true;
  });
}

async function forceQuestion(page, profile, kind, extra = {}) {
  await page.evaluate(
    ({ profile, kind, extra }) => {
      localStorage.removeItem('baby-zombie-bubbles-v1');
      (window).__qaForceKind = kind;
      (window).__qaForceExtra = extra;
    },
    { profile, kind, extra },
  );
  await page.reload();
  await page.waitForSelector('[data-profile]');
  await page.click(`[data-profile="${profile}"]`);
  await page.waitForSelector('.game-scene');
  await page.waitForTimeout(800);
}

await mkdir(ART, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

// Inject QA hooks via addInitScript after first load
await page.addInitScript(() => {
  window.__qaForceKind = null;
  window.__qaForceExtra = null;
});

await page.goto(BASE);
await page.waitForSelector('.start-scene');

// Expose hooks by patching after modules load - use evaluate on each navigation
async function installHooks(page) {
  await page.evaluate(() => {
    const iv = setInterval(() => {
      if ((window).__qaInstalled) return;
      const app = document.querySelector('#app');
      if (!app) return;
      (window).__qaInstalled = true;
      clearInterval(iv);
    }, 50);
  });
}

const viewports = [
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1440x900', width: 1440, height: 900 },
];

for (const vp of viewports) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.goto(BASE);
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      sw: doc.scrollWidth,
      cw: doc.clientWidth,
      sh: doc.scrollHeight,
      ch: doc.clientHeight,
    };
  });
  if (overflow.sw > overflow.cw + 2 || overflow.sh > overflow.ch + 2) {
    issues.push(`Scroll overflow at ${vp.name}`);
  }
}

await page.setViewportSize({ width: 1024, height: 768 });
await page.goto(BASE);
await page.screenshot({ path: path.join(ART, '01-start-screen.png') });

// We'll use localStorage + rebuild with dev hooks in a separate script that imports game
await browser.close();

await writeFile(
  path.join(ART, 'qa-issues.json'),
  JSON.stringify({ issues, note: 'partial - need hooks in build' }, null, 2),
);
console.log('issues', issues);