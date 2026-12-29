/**
 * Visual layout checks at real viewport sizes (fresh localStorage).
 */
import { chromium } from 'playwright';
import { startDistServer } from './e2e-lib.mjs';

const artifacts = '/opt/cursor/artifacts';
const viewports = [
  { name: '1180x820', width: 1180, height: 820 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '820x1180', width: 820, height: 1180 },
  { name: '1280x800', width: 1280, height: 800 },
];

const srv = await startDistServer();
const base = `http://127.0.0.1:${srv.address().port}/`;

async function freshOpen(page, path = '/') {
  await page.goto(base + path.replace(/^\//, ''));
  await page.evaluate(() => localStorage.clear());
  await page.goto(base);
}

for (const vp of viewports) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await freshOpen(page);
  await page.locator('[data-player="youmi"]').click();
  await page.waitForSelector('[data-world]');
  await page.screenshot({ path: `${artifacts}/layout-${vp.name}-world-map.png`, fullPage: false });

  await page.locator('[data-world="rook-stars"]').click();
  await page.locator('[data-puzzle="rook-1"]').click();
  await page.waitForSelector('.board');
  await page.locator('[data-action="concept-ok"]').click({ timeout: 1500 }).catch(() => {});
  await page.screenshot({ path: `${artifacts}/layout-${vp.name}-rook-tap-coach.png` });

  await page.locator('[data-action="hint"]').click();
  await page.waitForSelector('.hint-msg', { timeout: 3000 });
  await page.screenshot({ path: `${artifacts}/layout-${vp.name}-rook-hint.png` });

  await freshOpen(page);
  await page.locator('[data-player="youmi"]').click();
  await page.locator('[data-world="capture-easy"]').click();
  await page.locator('[data-puzzle="cap-1"]').click();
  await page.waitForSelector('.board');
  await page.locator('[data-action="concept-ok"]').click({ timeout: 1500 }).catch(() => {});
  await page.locator('[data-sq="c1"]').click();
  await page.locator('[data-sq="c2"]').click();
  await page.waitForSelector('.feedback-msg', { timeout: 4000 });
  await page.screenshot({ path: `${artifacts}/layout-${vp.name}-wrong-msg.png` });

  await freshOpen(page);
  await page.locator('[data-player="youmi"]').click();
  await page.locator('[data-world="capture-save"]').click();
  await page.locator('[data-puzzle="save-5"]').click();
  await page.waitForSelector('.board');
  await page.locator('[data-action="concept-ok"]').click({ timeout: 1500 }).catch(() => {});
  await page.screenshot({ path: `${artifacts}/layout-${vp.name}-save-puzzle.png` });

  await browser.close();
}

srv.close();
console.log('Layout screenshots written to', artifacts);