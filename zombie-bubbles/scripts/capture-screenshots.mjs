import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '../docs/screenshots');
const base = process.env.PW_BASE ?? 'http://127.0.0.1:4173';

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
await page.goto(base);
await page.waitForSelector('.start-scene');
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(outDir, 'start-screen.png'), fullPage: false });

await page.click('[data-profile="ellie"]');
await page.waitForSelector('.game-scene');
await page.waitForTimeout(1200);
await page.screenshot({ path: path.join(outDir, 'gameplay.png'), fullPage: false });

await browser.close();
console.log('Saved screenshots to', outDir);