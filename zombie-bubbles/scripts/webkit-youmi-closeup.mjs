import { webkit } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';

const ART = '/opt/cursor/artifacts';
const BASE = process.env.BZB_BASE || 'http://127.0.0.1:4173';
const STORAGE_KEY = 'baby-zombie-bubbles-v1';

await mkdir(ART, { recursive: true });

const browser = await webkit.launch();
const context = await browser.newContext({
  viewport: { width: 1180, height: 820 },
  isMobile: true,
  hasTouch: true,
});
const page = await context.newPage();
await page.goto(`${BASE}/?qa=1`);
await page.evaluate(
  (k) =>
    localStorage.setItem(
      k,
      JSON.stringify({
        ellie: { level: 1, brainPieces: 0, unlocked: ['hat-none', 'hat-bow', 'extra-none', 'colour-default', 'pet-none'], equipped: { hat: 'hat-none', extra: 'extra-none', colour: 'colour-default', pet: 'pet-none' }, missStreakOnQuestion: 0 },
        youmi: { level: 1, brainPieces: 0, unlocked: ['hat-none', 'hat-bow', 'extra-none', 'colour-default', 'pet-none'], equipped: { hat: 'hat-none', extra: 'extra-none', colour: 'colour-default', pet: 'pet-none' }, missStreakOnQuestion: 0 },
        muted: true,
        musicEnabled: true,
      }),
    ),
  STORAGE_KEY,
);
await page.click('[data-profile-play="youmi"]');
await page.waitForSelector('.game-scene');
await page.waitForSelector('.zombie-char-youmi-spiky');
await page.waitForTimeout(900);
await page.screenshot({
  path: path.join(ART, 'webkit-youmi-play-ipad-landscape.png'),
  fullPage: false,
});
const zombie = page.locator('#zombie-dock .zombie-char-youmi-spiky');
await zombie.screenshot({
  path: path.join(ART, 'webkit-youmi-zombie-closeup-ipad-landscape.png'),
});
await browser.close();
console.log('saved webkit youmi play + closeup');