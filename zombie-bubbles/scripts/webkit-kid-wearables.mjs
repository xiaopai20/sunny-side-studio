import { webkit } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';

const ART = '/opt/cursor/artifacts';
const BASE = process.env.BZB_BASE || 'http://127.0.0.1:4173';
const STORAGE_KEY = 'baby-zombie-bubbles-v1';

const KID_UNLOCKS = [
  'hat-kid-unicorn-headband',
  'hat-kid-swirl',
  'hat-kid-zigzag-top',
  'hat-kid-star-top',
  'hat-kid-flower-sun',
  'hat-kid-cat-headband',
  'hat-kid-polka-top',
  'hat-kid-zigzag-sun',
  'scarf-kid-polka',
  'scarf-kid-striped',
];

function profileState(level) {
  const base = [
    'hat-none',
    'hat-bow',
    'extra-none',
    'scarf-none',
    'colour-default',
    'pet-none',
    ...KID_UNLOCKS,
  ];
  return {
    level,
    brainPieces: 0,
    unlocked: base,
    equipped: {
      hat: 'hat-kid-unicorn-headband',
      extra: 'extra-none',
      scarf: 'scarf-kid-striped',
      colour: 'colour-default',
      pet: 'pet-none',
    },
    missStreakOnQuestion: 0,
  };
}

function storageRoot() {
  return {
    ellie: profileState(20),
    youmi: profileState(20),
    muted: true,
    musicEnabled: false,
  };
}

async function openPlay(page, profile) {
  await page.goto(`${BASE}/?qa=1`);
  await page.evaluate(
    ([k, root]) => localStorage.setItem(k, JSON.stringify(root)),
    [STORAGE_KEY, storageRoot()],
  );
  await page.click(`[data-profile-play="${profile}"]`);
  await page.waitForSelector('.game-scene');
  await page.waitForSelector('#zombie-dock .zombie-figure');
  await page.waitForTimeout(500);
}

async function main() {
  await mkdir(ART, { recursive: true });
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  await openPlay(page, 'ellie');
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-ellie-kid-hat-scarf.png'),
  });

  await openPlay(page, 'youmi');
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-youmi-kid-hat-scarf.png'),
  });

  await page.goto(`${BASE}/?qa=kid-contact`);
  await page.waitForSelector('.qa-kid-contact-sheet');
  await page.waitForTimeout(300);
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-kid-wearables-contact.png'),
    fullPage: true,
  });

  await browser.close();
  console.log('Kid wearables WebKit screenshots saved to', ART);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});