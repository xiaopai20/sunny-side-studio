/**
 * Mid-solve screenshots after hero move 1 + opponent reply (step 2, Your turn!).
 */
import { chromium } from 'playwright';
import { startDistServer } from './e2e-lib.mjs';
import { puzzles } from './e2e-lib.mjs';

const artifacts = '/opt/cursor/artifacts';
const viewports = [
  { name: '1180x820', width: 1180, height: 820 },
  { name: '820x1180', width: 820, height: 1180 },
];

function findPuzzle(id) {
  for (const w of puzzles.worlds) {
    const p = w.puzzles.find((x) => x.id === id);
    if (p) return p;
  }
  throw new Error(`missing ${id}`);
}

const puzzle = findPuzzle('t2-1');
const heroes = puzzle.solution.filter((_, i, arr) => {
  const chessTurn = i % 2 === 0;
  return chessTurn;
});
const uci1 = puzzle.solution[0];

const srv = await startDistServer();
const base = `http://127.0.0.1:${srv.address().port}/`;

for (const vp of viewports) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await page.goto(base);
  await page.evaluate(() => localStorage.clear());
  await page.goto(base);
  await page.locator('[data-player="youmi"]').click();
  await page.locator('[data-world="two-move-tricks"]').click();
  const worldCoach = page.locator('[data-coach="world-two-move-tricks"]');
  await worldCoach.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
  await page.locator('[data-action="coach-ok"]').click({ timeout: 2000 });
  await worldCoach.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
  await page.locator('[data-puzzle="t2-1"]').click();
  await page.waitForSelector('.board');
  await page.locator('[data-action="concept-ok"]').click({ timeout: 3000 }).catch(() => {});
  const from = uci1.slice(0, 2);
  const to = uci1.slice(2, 4);
  await page.locator(`[data-sq="${from}"]`).click();
  await page.locator(`[data-sq="${to}"]`).click();
  await page.waitForTimeout(950);
  await page.locator('.your-turn-msg, .line-progress-label').first().waitFor({ timeout: 5000 });
  await page.screenshot({
    path: `${artifacts}/line-midsolve-${vp.name}-t2-1.png`,
    fullPage: false,
  });
  await browser.close();
}

srv.close();
console.log('Mid-solve screenshots in', artifacts);