import { webkit } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = join(fileURLToPath(import.meta.url), '..', '..');
const dist = join(pkgRoot, 'dist');
const artifacts = '/opt/cursor/artifacts';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let urlPath = (req.url ?? '/').split('?')[0] || '/';
      if (urlPath === '/') urlPath = '/index.html';
      const p = join(dist, urlPath.replace(/^\//, ''));
      if (!existsSync(p) || !extname(p)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[extname(p)] ?? 'application/octet-stream' });
      res.end(readFileSync(p));
    });
    server.listen(0, () => resolve(server));
  });
}

async function tapSquare(page, sq) {
  await page.locator(`[data-sq="${sq}"]`).click();
}

async function assertSquareBoard(page) {
  const dims = await page.locator('.board .sq').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height };
    }),
  );
  if (dims.length !== 64) throw new Error(`Expected 64 squares, got ${dims.length}`);
  const refW = dims[0].w;
  const refH = dims[0].h;
  for (let i = 0; i < dims.length; i++) {
    const { w, h } = dims[i];
    if (Math.abs(w - refW) > 1.5 || Math.abs(h - refH) > 1.5) {
      throw new Error(`Square ${i} not equal: ${w}x${h} vs ${refW}x${refH}`);
    }
    if (Math.abs(w - h) > 1.5) {
      throw new Error(`Square ${i} not square: ${w}x${h}`);
    }
  }
  const board = await page.locator('.board').boundingBox();
  if (!board) throw new Error('No board box');
  if (Math.abs(board.width - board.height) > 2) {
    throw new Error(`Board not square: ${board.width}x${board.height}`);
  }
}

async function assertNoScroll(page) {
  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return el.scrollHeight > el.clientHeight + 2;
  });
  if (overflow) throw new Error('Page scrolls vertically on play screen');
}

const server = await startServer();
const port = server.address().port;
const base = `http://127.0.0.1:${port}/`;

async function fullFlow(page, tag) {
  await page.goto(base);
  await page.waitForSelector('[data-player="youmi"]');
  await page.locator('[data-player="youmi"]').click();
  await page.screenshot({ path: `${artifacts}/chess-world-map-${tag}.png` });

  await page.locator('[data-world="rook-stars"]').click();
  await page.screenshot({ path: `${artifacts}/chess-puzzle-grid-${tag}.png` });
  const miniCells = await page.locator('.mini-board .mini-sq').count();
  if (miniCells < 64) throw new Error(`Mini board cells: ${miniCells}, expected 64`);

  await page.locator('[data-puzzle="rook-1"]').click();
  await page.locator('[data-action="coach-dismiss"]').click({ timeout: 2000 }).catch(() => {});
  await page.screenshot({ path: `${artifacts}/chess-star-hunt-${tag}.png` });

  const tryAgain = page.locator('.try-again');
  if (await tryAgain.count()) throw new Error('Try-again visible on puzzle load');

  await assertSquareBoard(page);
  await assertNoScroll(page);

  await tapSquare(page, 'e1');
  await tapSquare(page, 'a4');
  await page.waitForSelector('.try-again', { timeout: 2000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${artifacts}/chess-wrong-bounce-${tag}.png` });

  await tapSquare(page, 'e1');
  await tapSquare(page, 'e4');
  await tapSquare(page, 'e4');
  await tapSquare(page, 'e7');
  await tapSquare(page, 'e7');
  await tapSquare(page, 'h7');
  await page.getByText('Great job!');
  await page.screenshot({ path: `${artifacts}/chess-star-hunt-success-${tag}.png` });
  await page.getByRole('button', { name: 'Puzzle list' }).click();
  await page.getByRole('button', { name: 'Worlds' }).click();

  await page.locator('[data-world="mate1-easy"]').click();
  await page.locator('[data-puzzle="m1-1"]').click();
  await assertSquareBoard(page);
  await page.locator('[data-action="hint"]').click();
  await tapSquare(page, 'a1');
  await tapSquare(page, 'a8');
  await page.getByText('Great job!');
  await page.screenshot({ path: `${artifacts}/chess-mate-in-1-success-${tag}.png` });
}

for (const vp of [
  { name: 'ipad-landscape', width: 1180, height: 820 },
  { name: 'ipad-portrait', width: 820, height: 1180 },
  { name: 'desktop', width: 1280, height: 800 },
]) {
  const browser = await webkit.launch();
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));

  try {
    if (vp.name === 'ipad-landscape') await fullFlow(page, 'webkit');
    else {
      await page.goto(base);
      await page.locator('[data-player="youmi"]').click();
      await page.locator('[data-world="rook-stars"]').click();
      await page.locator('[data-puzzle="rook-1"]').click();
      await assertSquareBoard(page);
      await assertNoScroll(page);
    }
  } catch (e) {
    console.error(`QA failed (${vp.name}):`, e);
    process.exitCode = 1;
  }

  if (errors.length) {
    console.error(`Console errors (${vp.name}):`, errors);
    process.exitCode = 1;
  }
  await browser.close();
}

server.close();
if (!process.exitCode) console.log('QA WebKit pass — screenshots saved.');