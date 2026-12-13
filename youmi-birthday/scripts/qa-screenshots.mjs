import { webkit } from 'playwright';
import { mkdir } from 'fs/promises';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const ART = '/opt/cursor/artifacts';
import { createServer } from 'net';

async function freePort(preferred = 4178) {
  for (let p = preferred; p < preferred + 20; p++) {
    const ok = await new Promise((resolve) => {
      const s = createServer();
      s.once('error', () => resolve(false));
      s.listen(p, '127.0.0.1', () => {
        s.close(() => resolve(true));
      });
    });
    if (ok) return p;
  }
  return preferred;
}

const PORT = await freePort(Number(process.env.YOUMI_QA_PORT || 4178));
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VIEWPORTS = [
  { name: 'desktop-1280x800', width: 1280, height: 800 },
  { name: 'ipad-landscape-1180x820', width: 1180, height: 820 },
  { name: 'ipad-portrait-820x1180', width: 820, height: 1180 },
];

function startPreview() {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      'npx',
      ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
      { cwd: path.join(__dirname, '..'), stdio: 'pipe' },
    );
    let ready = false;
    proc.stdout.on('data', (d) => {
      if (d.toString().includes('Local:') && !ready) {
        ready = true;
        resolve(proc);
      }
    });
    proc.stderr.on('data', (d) => console.error(d.toString()));
    proc.on('error', reject);
    setTimeout(() => {
      if (!ready) {
        ready = true;
        resolve(proc);
      }
    }, 4000);
  });
}

function attachErrorCollector(page, tag, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.push(`[${tag}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => bucket.push(`[${tag}] ${err.message}`));
  page.on('response', (res) => {
    const url = res.url();
    if (url.includes('/voices/') && res.status() >= 400) {
      bucket.push(`[${tag}] HTTP ${res.status()} ${url}`);
    }
  });
}

async function main() {
  await mkdir(ART, { recursive: true });
  const preview = await startPreview();
  const base = `http://127.0.0.1:${PORT}/`;

  await new Promise((resolve) => {
    const p = spawn('npx', ['playwright', 'install', 'webkit'], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
    });
    p.on('close', () => resolve());
  });

  const browser = await webkit.launch();
  const allErrors = [];

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`[${vp.name}] ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`[${vp.name}] ${err.message}`));
    attachErrorCollector(page, vp.name, errors);

    await page.goto(base, { waitUntil: 'networkidle' });
    await page.waitForSelector('.card-frame');
    await page.waitForTimeout(500);

    await page.screenshot({
      path: path.join(ART, `youmi-birthday-${vp.name}-idle.png`),
      fullPage: false,
    });
    allErrors.push(...errors);
    await ctx.close();
  }

  // Interaction shot (desktop)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const ixErrors = [];
  attachErrorCollector(page, 'interaction', ixErrors);
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.click('.card-scene', { position: { x: 640, y: 400 } });
  const violet = page.locator('[data-interactive="violet"]').first();
  await violet.click();
  await page.waitForTimeout(500);
  const bubble1 = await page.locator('.speech-bubble:not(.hidden)').textContent();
  await violet.click();
  await page.waitForTimeout(500);
  const bubble2 = await page.locator('.speech-bubble:not(.hidden)').textContent();
  await page.locator('[data-interactive="cake"]').click();
  await page.waitForTimeout(450);

  await page.screenshot({
    path: path.join(ART, 'youmi-birthday-interaction-sparkles-bubble.png'),
    fullPage: false,
  });

  await browser.close();
  preview.kill('SIGTERM');

  if (bubble1 && bubble2 && bubble1 === bubble2) {
    console.warn('Warning: consecutive violet hovers may have same line; second was leaf:', bubble2);
  }
  console.log('QA bubbles:', { violet: bubble1, leaf: bubble2 });

  const flat = [...allErrors, ...ixErrors];
  if (flat.length) {
    console.error('Console errors:', flat);
    process.exit(1);
  }
  console.log('QA OK — screenshots in', ART);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});