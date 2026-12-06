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

function equipped(hat, scarf) {
  return {
    hat,
    extra: 'extra-none',
    scarf,
    colour: 'colour-default',
    pet: 'pet-none',
  };
}

function profile(level, brainPieces, eq) {
  return {
    level,
    brainPieces,
    unlocked: [
      'hat-none',
      'hat-bow',
      'extra-none',
      'scarf-none',
      'colour-default',
      'pet-none',
      ...KID_UNLOCKS,
    ],
    equipped: eq,
    missStreakOnQuestion: 0,
  };
}

function root(ellie, youmi) {
  return { ellie, youmi, muted: true, musicEnabled: false };
}

async function openGame(page, who, save) {
  await page.goto(`${BASE}/?qa=1`);
  await page.evaluate(
    ([k, data]) => localStorage.setItem(k, JSON.stringify(data)),
    [STORAGE_KEY, save],
  );
  await page.click(`[data-profile-play="${who}"]`);
  await page.waitForSelector('.game-scene');
  await page.waitForSelector('#zombie-dock .zombie-figure');
  await page.waitForTimeout(600);
}

async function waitAnswer(page) {
  await page.waitForFunction(() => window.__BZB?.question != null);
  await page.waitForFunction(
    () => window.__BZB?.bubbles?.length > 0 && window.__BZB.bubbles.every((b) => b.birth >= 0.85),
  );
  await page.waitForTimeout(200);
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

  await openGame(
    page,
    'ellie',
    root(
      profile(
        20,
        0,
        equipped('hat-kid-unicorn-headband', 'scarf-kid-polka'),
      ),
      profile(3, 0, equipped('hat-bow', 'scarf-none')),
    ),
  );
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-ellie-unicorn-polka-scarf.png'),
  });

  await openGame(
    page,
    'youmi',
    root(
      profile(3, 0, equipped('hat-bow', 'scarf-none')),
      profile(
        20,
        0,
        equipped('hat-kid-unicorn-headband', 'scarf-kid-polka'),
      ),
    ),
  );
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-youmi-unicorn-polka-scarf.png'),
  });

  await openGame(
    page,
    'ellie',
    root(
      profile(
        20,
        0,
        equipped('hat-kid-star-top', 'scarf-kid-striped'),
      ),
      profile(3, 0, equipped('hat-bow', 'scarf-none')),
    ),
  );
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-ellie-star-striped-scarf.png'),
  });

  await openGame(
    page,
    'youmi',
    root(
      profile(3, 0, equipped('hat-bow', 'scarf-none')),
      profile(
        20,
        0,
        equipped('hat-kid-star-top', 'scarf-kid-striped'),
      ),
    ),
  );
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-youmi-star-striped-scarf.png'),
  });

  await openGame(
    page,
    'youmi',
    root(
      profile(3, 0, equipped('hat-bow', 'scarf-none')),
      profile(20, 0, equipped('hat-kid-star-top', 'scarf-kid-striped')),
    ),
  );
  await page.click('.wardrobe-tab[data-tab="extra"]');
  await page.waitForTimeout(200);
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-wardrobe-tabs-visible.png'),
  });

  await page.goto(`${BASE}/?qa=kid-contact`);
  await page.waitForSelector('.qa-kid-contact-sheet');
  await page.waitForTimeout(300);
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-kid-wearables-contact.png'),
    fullPage: true,
  });

  await openGame(
    page,
    'ellie',
    root(profile(4, 9, equipped('hat-bow', 'scarf-none')), profile(3, 0, equipped('hat-bow', 'scarf-none'))),
  );
  await waitAnswer(page);
  const before = await page.evaluate(() => ({
    brains: window.__BZB?.brainFilledCount ?? 0,
    practising: window.__BZB?.practising,
  }));
  await page.evaluate(() => window.__BZB?.tapCorrect());
  await page.waitForSelector('.celebrate-scene', { timeout: 8000 });
  await page.click('.continue-btn');
  await page.waitForSelector('.game-scene', { timeout: 5000 });
  await page.waitForTimeout(400);
  const afterContinue = await page.evaluate(() => ({
    practising: window.__BZB?.practising,
    brains: window.__BZB?.brainFilledCount ?? 0,
    level: window.__BZB?.profile?.level,
  }));
  await waitAnswer(page);
  await waitAnswer(page);
  await page.evaluate(() => window.__BZB?.tapCorrect());
  await page.waitForTimeout(1200);
  const afterCorrect = await page.evaluate(() => ({
    practising: window.__BZB?.practising,
    brains: window.__BZB?.brainFilledCount ?? 0,
  }));
  await page.screenshot({
    path: path.join(ART, 'webkit-ipad-brain-after-level-up.png'),
  });

  console.log(JSON.stringify({ before, afterContinue, afterCorrect }, null, 2));
  if (afterContinue.practising) {
    throw new Error('Still in practice mode after level-up continue');
  }
  if (afterCorrect.brains < 1) {
    throw new Error('Brain bar did not fill after correct answer post level-up');
  }

  await browser.close();
  console.log('QA passed — artifacts in', ART);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});