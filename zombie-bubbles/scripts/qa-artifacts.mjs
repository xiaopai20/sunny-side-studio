import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';

const ART = '/opt/cursor/artifacts';
const BASE = 'http://127.0.0.1:4173/?qa=1';

const STORAGE_KEY = 'baby-zombie-bubbles-v1';

function defaultRoot() {
  return {
    ellie: {
      level: 1,
      brainPieces: 0,
      hatsUnlocked: ['none', 'bow'],
      equippedHat: 'bow',
      missStreakOnQuestion: 0,
    },
    youmi: {
      level: 1,
      brainPieces: 0,
      hatsUnlocked: ['none', 'bow'],
      equippedHat: 'bow',
      missStreakOnQuestion: 0,
    },
    muted: true,
  };
}

async function waitGame(page) {
  await page.waitForSelector('.game-scene');
  await page.waitForTimeout(700);
}

async function waitBzb(page) {
  await page.waitForFunction(() => window.__BZB?.question);
}

await mkdir(ART, { recursive: true });

async function checkYoumiChoices(page) {
  await page.goto(BASE);
  await page.evaluate(
    ([k, root]) => localStorage.setItem(k, JSON.stringify(root)),
    [STORAGE_KEY, defaultRoot()],
  );
  await page.click('[data-profile="youmi"]');
  await page.waitForSelector('.game-scene');
  await page.waitForFunction(() => window.__BZB?.question);
  for (let i = 0; i < 40; i++) {
    const bad = await page.evaluate(() => {
      const q = window.__BZB?.question;
      if (!q) return [];
      return q.choices.filter((n) => n < 0 || n > 10);
    });
    if (bad?.length) {
      console.error('Youmi choice out of 0-10:', bad);
      process.exitCode = 1;
      break;
    }
    await page.evaluate(() => window.__BZB?.tapCorrect());
    await page.waitForTimeout(400);
  }
}

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

await checkYoumiChoices(page);

// --- Start screen (1024x768) ---
await page.setViewportSize({ width: 1024, height: 768 });
await page.goto(BASE);
const fresh = defaultRoot();
await page.evaluate(
  ([k, root]) => localStorage.setItem(k, JSON.stringify(root)),
  [STORAGE_KEY, fresh],
);
await page.reload();
await page.waitForSelector('.start-scene');
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(ART, 'start-screen.png') });

// --- Youmi dots ---
await page.evaluate((k) => sessionStorage.setItem('bzb-force-kind', 'count_dots'), STORAGE_KEY);
await page.click('[data-profile="youmi"]');
await waitGame(page);
await page.waitForSelector('.dots-row');
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(ART, 'youmi-dots-gameplay.png') });
await waitBzb(page);
await page.evaluate(() => window.__BZB.tapCorrect());
await page.waitForTimeout(1000);

// --- Ellie gameplay ---
await page.click('.back-btn');
await page.waitForSelector('.start-scene');
await page.click('[data-profile="ellie"]');
await waitGame(page);
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(ART, 'ellie-gameplay.png') });
await waitBzb(page);
await page.evaluate(() => window.__BZB.tapWrong());
await page.waitForTimeout(400);
await page.evaluate(() => window.__BZB.tapWrong());
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(ART, 'ellie-hint-glow.png') });
await page.evaluate(() => window.__BZB.tapCorrect());
await page.waitForTimeout(1000);

// --- Level up ---
await page.evaluate(
  ([k, root]) => {
    root.ellie.brainPieces = 9;
    localStorage.setItem(k, JSON.stringify(root));
  },
  [STORAGE_KEY, defaultRoot()],
);
await page.reload();
await page.waitForSelector('.start-scene');
await page.click('[data-profile="ellie"]');
await waitGame(page);
await waitBzb(page);
await page.evaluate(() => window.__BZB.tapCorrect());
await page.waitForSelector('.celebrate-scene', { timeout: 5000 });
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(ART, 'level-up-celebration.png') });
await page.click('.continue-btn');
await waitGame(page);
await page.waitForTimeout(400);

// Unlock more hats for wardrobe shot
await page.evaluate(
  ([k, root]) => {
    root.ellie.level = 4;
    root.ellie.hatsUnlocked = ['none', 'bow', 'party', 'flower', 'crown'];
    root.ellie.equippedHat = 'crown';
    localStorage.setItem(k, JSON.stringify(root));
  },
  [STORAGE_KEY, defaultRoot()],
);
await page.reload();
await page.waitForSelector('.start-scene');
await page.click('[data-profile="ellie"]');
await waitGame(page);
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(ART, 'wardrobe.png') });

// --- Persistence check ---
const levelBefore = await page.evaluate((k) => {
  const r = JSON.parse(localStorage.getItem(k));
  return r.ellie.level;
}, STORAGE_KEY);
await page.reload();
await page.waitForSelector('.start-scene');
const levelCard = await page.locator('[data-profile="ellie"] .profile-level').textContent();
if (!levelCard?.includes(String(levelBefore))) {
  console.error('Persistence mismatch', levelBefore, levelCard);
  process.exitCode = 1;
}

// --- Portrait iPad ---
await page.setViewportSize({ width: 768, height: 1024 });
await page.click('[data-profile="youmi"]');
await waitGame(page);
await page.waitForTimeout(1400);
await page.screenshot({ path: path.join(ART, 'ipad-portrait-youmi.png') });

// --- Extra viewports smoke ---
for (const [w, h] of [
  [1024, 768],
  [1440, 900],
]) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(BASE);
  await page.click('[data-profile="ellie"]');
  await waitGame(page);
  await waitBzb(page);
  const bounds = await page.evaluate(() => {
    const canvas = document.getElementById('bubble-canvas');
    const r = canvas.getBoundingClientRect();
    const bubbles = window.__BZB.bubbles.filter((b) => !b.popping);
    return bubbles.map((b) => ({
      v: b.value,
      x: b.x,
      y: b.y,
      r: b.radius,
      out:
        b.x - b.radius < 0 ||
        b.x + b.radius > r.width ||
        b.y - b.radius < 0 ||
        b.y + b.radius > r.height,
    }));
  });
  const out = bounds.filter((b) => b.out);
  if (out.length) {
    console.error('Bubbles out of canvas at', w, h, out);
    process.exitCode = 1;
  }
  const overlaps = await page.evaluate(() => {
    const bs = window.__BZB.bubbles.filter((b) => !b.popping && b.birth >= 1);
    for (let i = 0; i < bs.length; i++) {
      for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i];
        const b = bs[j];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d < a.radius + b.radius + 8) return [a.value, b.value, d];
      }
    }
    return null;
  });
  if (overlaps) {
    console.error('Overlapping bubbles at', w, h, overlaps);
    process.exitCode = 1;
  }
}

await browser.close();
console.log('Artifacts written to', ART);