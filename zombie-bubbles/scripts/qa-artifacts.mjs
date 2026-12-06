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
    musicEnabled: true,
  };
}

async function waitGame(page) {
  await page.waitForSelector('.game-scene');
  await page.waitForTimeout(700);
}

async function waitBzb(page) {
  await page.waitForFunction(() => window.__BZB?.question);
}

async function waitYoumiWavyMouth(page) {
  await page.waitForFunction(() => {
    const dock = document.querySelector('.zombie-dock');
    if (!dock || dock.classList.contains('blowing')) return false;
    return !!dock.querySelector('.youmi-mouth');
  });
  await page.waitForTimeout(250);
}

async function assertNoUiOverlap(page, label) {
  const overlaps = await page.evaluate(() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return null;
      return { sel, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    };
    const overlapsPair = (a, b, gap = 4) => {
      const separate =
        a.right + gap < b.left ||
        a.left - gap > b.right ||
        a.bottom + gap < b.top ||
        a.top - gap > b.bottom;
      return !separate;
    };
    const mustSeparate = [
      ['.brain-meter', '#question-panel'],
      ['#question-panel', '.wardrobe'],
      ['#zombie-dock .zombie-figure', '.wardrobe'],
    ];
    const hits = [];
    for (const [selA, selB] of mustSeparate) {
      const a = pick(selA);
      const b = pick(selB);
      if (a && b && overlapsPair(a, b)) hits.push([selA, selB]);
    }
  const q = pick('#question-panel');
  const dots = document.querySelector('.dots-row');
  if (q && dots) {
    const d = dots.getBoundingClientRect();
    const brain = pick('.brain-meter');
    if (brain && overlapsPair(brain, { sel: '.dots-row', left: d.left, right: d.right, top: d.top, bottom: d.bottom })) {
      hits.push(['.brain-meter', '.dots-row']);
    }
  }
    return hits;
  });
  if (overlaps.length) {
    console.error('UI overlap', label, overlaps);
    process.exitCode = 1;
  }
}

await mkdir(ART, { recursive: true });

async function checkYoumiChoices(page) {
  await page.goto(BASE);
  await page.evaluate(
    ([k, root]) => localStorage.setItem(k, JSON.stringify(root)),
    [STORAGE_KEY, defaultRoot()],
  );
  await page.click('[data-profile-play="youmi"]');
  await page.waitForSelector('.game-scene');
  await page.waitForFunction(() => window.__BZB?.question);
  for (let i = 0; i < 40; i++) {
    const bad = await page.evaluate(() => {
      const q = window.__BZB?.question;
      if (!q) return [];
      return q.choices.filter((n) => n < 0);
    });
    if (bad?.length) {
      console.error('Youmi choice has negative:', bad);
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

async function checkYoumiChatterIdle(page, label) {
  const before = await page.evaluate(() => window.__BZB_QA?.youmiChatterTicks ?? 0);
  await page.waitForTimeout(20_000);
  const after = await page.evaluate(() => window.__BZB_QA?.youmiChatterTicks ?? 0);
  const delta = after - before;
  if (delta < 3) {
    console.error('Youmi chatter too slow on', label, { before, after, delta });
    process.exitCode = 1;
  }
}

async function checkYoumiGameIdleWithStableBubbles(page) {
  const chatterBefore = await page.evaluate(() => window.__BZB_QA?.youmiChatterTicks ?? 0);
  await page.waitForFunction(
    () =>
      window.__BZB?.getBubblePositions?.()?.length > 0 &&
      window.__BZB.getBubblePositions().every((b) => b.birth >= 1),
    undefined,
    { timeout: 8000 },
  );
  let prev = await page.evaluate(() =>
    window.__BZB.getBubblePositions().map((b) => ({ id: b.id, x: b.x, y: b.y })),
  );
  let maxSampleMove = 0;
  for (let i = 0; i < 80; i++) {
    await page.waitForTimeout(250);
    const pos = await page.evaluate(() => window.__BZB.getBubblePositions());
    for (const p of pos) {
      const last = prev.find((b) => b.id === p.id);
      if (!last) continue;
      maxSampleMove = Math.max(
        maxSampleMove,
        Math.hypot(p.x - last.x, p.y - last.y),
      );
    }
    prev = pos.map((p) => ({ id: p.id, x: p.x, y: p.y }));
  }
  const chatterAfter = await page.evaluate(() => window.__BZB_QA?.youmiChatterTicks ?? 0);
  if (chatterAfter - chatterBefore < 3) {
    console.error('Youmi chatter too slow on game idle', { chatterBefore, chatterAfter });
    process.exitCode = 1;
  }
  if (maxSampleMove > 40) {
    console.error('Answer bubble jumped between samples', { maxSampleMove });
    process.exitCode = 1;
  }
}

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
await checkYoumiChatterIdle(page, 'home screen');

// --- Level map ---
await page.click('[data-level-map="youmi"]');
await page.waitForSelector('.level-map-scene');
await page.screenshot({ path: path.join(ART, 'youmi-level-map.png') });
await page.click('.level-map-back');
await page.waitForSelector('.start-scene');

// --- Youmi dots ---
await page.evaluate((k) => sessionStorage.setItem('bzb-force-kind', 'count_dots'), STORAGE_KEY);
await page.click('[data-profile-play="youmi"]');
await waitGame(page);
await checkYoumiGameIdleWithStableBubbles(page);
await page.waitForSelector('.dots-row');
await page.waitForTimeout(500);
await page.setViewportSize({ width: 1024, height: 768 });
await waitYoumiWavyMouth(page);
await page.screenshot({ path: path.join(ART, 'youmi-landscape.png') });
await assertNoUiOverlap(page, 'youmi-landscape-1024x768');
await waitBzb(page);
await page.evaluate(
  ([k, root]) => {
    root.youmi.brainPieces = 2;
    localStorage.setItem(k, JSON.stringify(root));
  },
  [STORAGE_KEY, defaultRoot()],
);
await page.reload();
await page.waitForSelector('.start-scene');
await page.click('[data-profile-play="youmi"]');
await waitGame(page);
await waitBzb(page);
await page.evaluate(() => window.__BZB.tapWrong());
await page.waitForTimeout(500);
await page.waitForSelector('.wrong-reaction-active', { timeout: 3000 });
await page.screenshot({ path: path.join(ART, 'youmi-wrong-answer-reaction.png') });
await page.waitForTimeout(900);
await page.evaluate(() => window.__BZB.tapCorrect());
await page.waitForTimeout(1000);

// --- Ellie gameplay ---
await page.click('.back-btn');
await page.waitForSelector('.start-scene');
await page.click('[data-profile-play="ellie"]');
await waitGame(page);
await page.waitForTimeout(600);
await page.setViewportSize({ width: 1024, height: 768 });
await page.screenshot({ path: path.join(ART, 'ellie-landscape.png') });
await page.locator('.zombie-char-ellie-cute').screenshot({
  path: path.join(ART, 'ellie-landscape-face.png'),
});
await assertNoUiOverlap(page, 'ellie-landscape-1024x768');
await waitBzb(page);
await page.evaluate(
  ([k, root]) => {
    root.ellie.brainPieces = 3;
    root.ellie.level = 2;
    localStorage.setItem(k, JSON.stringify(root));
  },
  [STORAGE_KEY, defaultRoot()],
);
await page.reload();
await page.waitForSelector('.start-scene');
await page.click('[data-profile-play="ellie"]');
await waitGame(page);
await waitBzb(page);
const beforeWrong = await page.evaluate(() => ({
  brains: window.__BZB.profile.brainPieces,
  level: window.__BZB.profile.level,
  q: window.__BZB.question.prompt,
}));
await page.evaluate(() => window.__BZB.tapWrong());
await page.waitForTimeout(500);
await page.waitForSelector('.wrong-reaction-active', { timeout: 3000 });
await page.screenshot({ path: path.join(ART, 'wrong-answer-reaction.png') });
await page.waitForTimeout(700);
const afterWrong = await page.evaluate(() => ({
  brains: window.__BZB.profile.brainPieces,
  level: window.__BZB.profile.level,
  q: window.__BZB.question.prompt,
}));
if (afterWrong.brains !== beforeWrong.brains - 1) {
  console.error('Wrong tap should lose 1 brain', beforeWrong, afterWrong);
  process.exitCode = 1;
}
if (afterWrong.level !== beforeWrong.level) {
  console.error('Wrong tap must not drop level', beforeWrong, afterWrong);
  process.exitCode = 1;
}
if (afterWrong.q !== beforeWrong.q) {
  console.error('Wrong tap should keep same question', beforeWrong.q, afterWrong.q);
  process.exitCode = 1;
}
const levelKeep = beforeWrong.level;
await page.evaluate(
  ([k, root, lvl]) => {
    root.ellie.brainPieces = 0;
    root.ellie.level = lvl;
    localStorage.setItem(k, JSON.stringify(root));
  },
  [STORAGE_KEY, defaultRoot(), levelKeep],
);
await page.reload();
await page.click('[data-profile-play="ellie"]');
await waitGame(page);
await waitBzb(page);
await page.evaluate(() => window.__BZB.tapWrong());
await page.waitForTimeout(1100);
const atZero = await page.evaluate(() => window.__BZB.profile.brainPieces);
if (atZero !== 0) {
  console.error('Brains should not go below 0', atZero);
  process.exitCode = 1;
}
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
await page.click('[data-profile-play="ellie"]');
await waitGame(page);
await waitBzb(page);
await page.evaluate(() => window.__BZB.tapCorrect());
await page.waitForSelector('.celebrate-scene', { timeout: 5000 });
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(ART, 'level-up-reveal.png') });
await page.screenshot({ path: path.join(ART, 'level-up.png') });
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
await page.click('[data-profile-play="ellie"]');
await waitGame(page);
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(ART, 'wardrobe.png') });
await page.click('.wardrobe-tab[data-tab="extra"]');
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(ART, 'wardrobe-tabs.png') });
await page.click('.wardrobe-tab[data-tab="hat"]');

// --- Youmi level 9 retroactive unlocks (migration) ---
await page.evaluate(
  ([k, root]) => {
    root.youmi.level = 9;
    root.youmi.brainPieces = 4;
    root.youmi.hatsUnlocked = ['none', 'bow', 'party', 'flower', 'crown', 'wizard', 'star'];
    root.youmi.equippedHat = 'bow';
    localStorage.setItem(k, JSON.stringify(root));
  },
  [STORAGE_KEY, defaultRoot()],
);
await page.reload();
await page.waitForSelector('.start-scene');
await page.click('[data-profile-play="youmi"]');
await waitGame(page);
await waitYoumiWavyMouth(page);
await page.waitForSelector('.wardrobe-tabs');
await page.screenshot({ path: path.join(ART, 'youmi-level-9-wardrobe.png') });

// --- Persistence check ---
const levelBefore = await page.evaluate((k) => {
  const r = JSON.parse(localStorage.getItem(k));
  return r.ellie.level;
}, STORAGE_KEY);
await page.reload();
await page.waitForSelector('.start-scene');
const levelCard = await page.locator('[data-profile-play="ellie"]').locator('.profile-level').textContent();
if (!levelCard?.includes(String(levelBefore))) {
  console.error('Persistence mismatch', levelBefore, levelCard);
  process.exitCode = 1;
}

// --- Portrait iPad ---
await page.setViewportSize({ width: 768, height: 1024 });
await page.click('[data-profile-play="youmi"]');
await waitGame(page);
await waitYoumiWavyMouth(page);
await page.screenshot({ path: path.join(ART, 'youmi-portrait.png') });
await assertNoUiOverlap(page, 'youmi-portrait-768x1024');

// --- Extra viewports smoke ---
for (const [w, h] of [
  [1024, 768],
  [1440, 900],
  [768, 1024],
  [390, 844],
]) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(BASE);
  await page.click('[data-profile-play="ellie"]');
  await waitGame(page);
  await waitBzb(page);
  await page.waitForTimeout(w <= 420 ? 1200 : 400);
  await assertNoUiOverlap(page, `ellie-${w}x${h}`);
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