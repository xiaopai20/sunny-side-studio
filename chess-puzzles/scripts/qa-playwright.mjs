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

const server = await startServer();
const port = server.address().port;
const base = `http://127.0.0.1:${port}/`;

async function fullFlow(page) {
  await page.goto(base);
  await page.waitForSelector('[data-player="youmi"]');
  await page.screenshot({ path: `${artifacts}/chess-player-picker.png` });

  await page.locator('[data-player="youmi"]').click();
  await page.screenshot({ path: `${artifacts}/chess-world-map.png` });

  await page.getByText('Rook Stars').click();
  await page.screenshot({ path: `${artifacts}/chess-puzzle-grid.png` });

  await page.locator('[data-puzzle="rook-1"]').click();
  await page.screenshot({ path: `${artifacts}/chess-star-hunt.png` });

  await tapSquare(page, 'e1');
  await tapSquare(page, 'a4');
  await page.getByText('Hmm, try again');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${artifacts}/chess-wrong-bounce.png` });

  await tapSquare(page, 'e1');
  await tapSquare(page, 'e4');
  await tapSquare(page, 'e4');
  await tapSquare(page, 'e7');
  await tapSquare(page, 'e7');
  await tapSquare(page, 'h7');
  await page.getByText('Yay — you did it!');
  await page.getByRole('button', { name: 'Back to puzzle list' }).click();
  await page.getByRole('button', { name: '← Worlds' }).click();

  await page.getByText('Capture It').click();
  await page.locator('[data-puzzle="cap-1"]').click();
  await tapSquare(page, 'c1');
  await tapSquare(page, 'b2');
  await page.getByText('Yay — you did it!');
  await page.getByRole('button', { name: 'Back to puzzle list' }).click();
  await page.getByRole('button', { name: '← Worlds' }).click();

  await page.getByText('Checkmate in 1').click();
  await page.locator('[data-puzzle="m1-1"]').click();
  await page.getByRole('button', { name: 'Hint' }).click();
  await page.getByRole('button', { name: 'Hint' }).click();
  await page.screenshot({ path: `${artifacts}/chess-mate-hint-success.png` });
  await tapSquare(page, 'a1');
  await tapSquare(page, 'a8');
  await page.getByText('Yay — you did it!');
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

  if (vp.name === 'ipad-landscape') await fullFlow(page);
  else await page.goto(base);

  if (errors.length) {
    console.error(`Console errors (${vp.name}):`, errors);
    process.exitCode = 1;
  }
  await browser.close();
}

server.close();
console.log('QA WebKit pass — screenshots saved.');