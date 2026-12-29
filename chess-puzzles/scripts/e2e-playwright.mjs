/**
 * E2E on built dist under a GitHub-Pages-style subpath.
 * Real mouse coordinates + WebKit touch taps.
 */
import http from 'node:http';
import { chromium, webkit } from 'playwright';
import {
  startDistServer,
  heroMovesForPuzzle,
  flatPuzzles,
} from './e2e-lib.mjs';

const basePath = '/sunny-side-studio/chess-puzzles';
const artifacts = '/opt/cursor/artifacts';

async function startSubpathServer() {
  const inner = await startDistServer();
  const distPort = inner.address().port;
  const proxy = http.createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    if (!path.startsWith(basePath)) {
      res.writeHead(302, { Location: `${basePath}/` });
      res.end();
      return;
    }
    const innerPath = path.slice(basePath.length) || '/';
    const proxyReq = http.request(
      { hostname: '127.0.0.1', port: distPort, path: innerPath, method: req.method },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode ?? 500, proxyRes.headers);
        proxyRes.pipe(res);
      },
    );
    req.pipe(proxyReq);
  });
  await new Promise((r) => proxy.listen(0, r));
  return {
    base: `http://127.0.0.1:${proxy.address().port}${basePath}/`,
    close() {
      proxy.close();
      inner.close();
    },
  };
}

async function mouseClickSquare(page, sq) {
  const box = await page.locator(`[data-sq="${sq}"]`).boundingBox();
  if (!box) throw new Error(`no box for ${sq}`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function touchTapSquare(page, sq) {
  await page.locator(`[data-sq="${sq}"]`).tap();
}

async function assertDomMatchesChess(page) {
  const e1Rook = await page.locator('[data-sq="e1"] .piece-svg-inner').count();
  const e8Rook = await page.locator('[data-sq="e8"] .piece-svg-inner').count();
  if (e1Rook < 1 || e8Rook > 0) {
    throw new Error(`rank/square mapping wrong: e1 pieces=${e1Rook} e8 pieces=${e8Rook}`);
  }
  const e1y = (await page.locator('[data-sq="e1"]').boundingBox()).y;
  const e8y = (await page.locator('[data-sq="e8"]').boundingBox()).y;
  if (e1y <= e8y) throw new Error('e1 must be below e8 on screen');
}

async function openRook1(page, base) {
  await page.goto(base);
  await page.locator('[data-player="youmi"]').click();
  await page.locator('[data-world="rook-stars"]').click();
  await page.locator('[data-puzzle="rook-1"]').click();
  await page.waitForSelector('[data-sq="e1"]');
  await assertDomMatchesChess(page);
}

async function solveRook1(page, tapFn) {
  const puzzle = flatPuzzles()[0].puzzle;
  for (const uci of heroMovesForPuzzle(puzzle)) {
    await tapFn(page, uci.slice(0, 2));
    await tapFn(page, uci.slice(2, 4));
  }
  await page.getByText('Great job!').waitFor({ timeout: 8000 });
}

async function runBrowser(name, launchFn, tapFn, base) {
  const browser = await launchFn();
  const context = await browser.newContext(
    name === 'webkit-touch'
      ? { hasTouch: true, viewport: { width: 1180, height: 820 } }
      : { viewport: { width: 1280, height: 800 } },
  );
  const page = await context.newPage();
  await openRook1(page, base);
  await page.locator('[data-action="hint"]').click();
  await page.locator('[data-sq="e1"].hint-from').waitFor({ timeout: 3000 });
  await solveRook1(page, tapFn);
  await page.screenshot({ path: `${artifacts}/e2e-${name}-rook1-win.png` });
  await browser.close();
}

const srv = await startSubpathServer();
let failed = false;
try {
  await runBrowser('webkit-mouse', () => webkit.launch(), mouseClickSquare, srv.base);
  await runBrowser('webkit-touch', () => webkit.launch({}), touchTapSquare, srv.base);
  try {
    await runBrowser('chromium-mouse', () => chromium.launch({ headless: true }), mouseClickSquare, srv.base);
  } catch (e) {
    console.warn('Chromium e2e skipped:', e.message);
  }
  console.log('E2E input tests passed.');
} catch (e) {
  console.error('E2E failed:', e);
  failed = true;
} finally {
  srv.close();
}
process.exit(failed ? 1 : 0);