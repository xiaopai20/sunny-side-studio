import { webkit } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

const ART = '/opt/cursor/artifacts';
const BASE = process.env.BZB_BASE || 'http://127.0.0.1:4173/?qa=1';
const STORAGE_KEY = 'baby-zombie-bubbles-v1';

const VIEWPORTS = [
  { name: 'ipad-landscape', width: 1180, height: 820 },
  { name: 'ipad-portrait', width: 820, height: 1180 },
];

function defaultRoot() {
  return {
    ellie: {
      level: 3,
      brainPieces: 2,
      hatsUnlocked: ['none', 'bow'],
      equippedHat: 'bow',
      missStreakOnQuestion: 0,
    },
    youmi: {
      level: 3,
      brainPieces: 2,
      hatsUnlocked: ['none', 'bow'],
      equippedHat: 'bow',
      missStreakOnQuestion: 0,
    },
    muted: true,
    musicEnabled: true,
  };
}

async function figureBox(page) {
  return page.evaluate(() => {
    const svg = document.querySelector('#zombie-dock .zombie-svg');
    const fig = document.querySelector('#zombie-dock .zombie-figure');
    const pick = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        width: r.width,
        height: r.height,
        top: r.top,
        left: r.left,
      };
    };
    return { figure: pick(fig), svg: pick(svg) };
  });
}

async function shot(page, filePath) {
  await page.screenshot({ path: filePath, fullPage: false });
}

async function openYoumiGame(page) {
  await page.goto(BASE);
  await page.evaluate(
    ([k, root]) => localStorage.setItem(k, JSON.stringify(root)),
    [STORAGE_KEY, defaultRoot()],
  );
  await page.click('[data-profile-play="youmi"]');
  await page.waitForSelector('.game-scene');
  await page.waitForSelector('#zombie-dock .zombie-char-youmi-spiky');
  await page.waitForTimeout(800);
}

async function openYoumiHome(page) {
  await page.goto(BASE);
  await page.evaluate(
    ([k, root]) => localStorage.setItem(k, JSON.stringify(root)),
    [STORAGE_KEY, defaultRoot()],
  );
  await page.waitForSelector('[data-profile-play="youmi"]');
  await page.waitForTimeout(300);
}

async function openEllieGame(page) {
  await page.goto(BASE);
  await page.evaluate(
    ([k, root]) => localStorage.setItem(k, JSON.stringify(root)),
    [STORAGE_KEY, defaultRoot()],
  );
  await page.click('[data-profile-play="ellie"]');
  await page.waitForSelector('.game-scene');
  await page.waitForSelector('#zombie-dock .zombie-char-ellie-cute');
  await page.waitForTimeout(600);
}

const reports = [];

await mkdir(ART, { recursive: true });

const browser = await webkit.launch();
try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();

    await openYoumiGame(page);
    const youmiGameBox = await figureBox(page);
    const gamePath = path.join(ART, `webkit-youmi-game-${vp.name}.png`);
    await shot(page, gamePath);
    reports.push({ screen: 'youmi-game', vp: vp.name, box: youmiGameBox, file: gamePath });

    await page.click('.back-btn');
    await page.waitForSelector('[data-profile-play="youmi"]');
    await page.click('[data-level-map="youmi"]');
    await page.waitForSelector('.level-map-scene');
    const mapPath = path.join(ART, `webkit-youmi-level-map-${vp.name}.png`);
    await shot(page, mapPath);
    reports.push({ screen: 'youmi-level-map', vp: vp.name, file: mapPath });
    await page.click('.level-map-back');
    await page.waitForSelector('.start-scene');
    const homePath = path.join(ART, `webkit-youmi-home-${vp.name}.png`);
    await shot(page, homePath);
    const youmiHomeBox = await figureBox(page);
    reports.push({ screen: 'youmi-home', vp: vp.name, box: youmiHomeBox, file: homePath });

    await openYoumiGame(page);
    await page.click('.wardrobe-toggle, .wardrobe button, .wardrobe');
    await page.waitForTimeout(400);
    const wardPath = path.join(ART, `webkit-youmi-wardrobe-${vp.name}.png`);
    await shot(page, wardPath);
    reports.push({ screen: 'youmi-wardrobe', vp: vp.name, file: wardPath });

    await openEllieGame(page);
    const ellieBox = await figureBox(page);
    const elliePath = path.join(ART, `webkit-ellie-game-${vp.name}.png`);
    await shot(page, elliePath);
    reports.push({ screen: 'ellie-game', vp: vp.name, box: ellieBox, file: elliePath });

    await context.close();
  }
} finally {
  await browser.close();
}

let failed = false;
for (const row of reports) {
  if (row.box?.svg && (row.box.svg.width < 8 || row.box.svg.height < 8)) {
    console.error('SVG bbox too small:', row);
    failed = true;
  }
  if (row.screen.includes('game') && row.box?.figure && (row.box.figure.width < 8 || row.box.figure.height < 8)) {
    console.error('Figure bbox too small:', row);
    failed = true;
  }
}

await writeFile(
  path.join(ART, 'webkit-ipad-bbox-report.json'),
  JSON.stringify(reports, null, 2),
);

console.log(JSON.stringify(reports, null, 2));
if (failed) process.exit(1);