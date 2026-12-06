import './styles.css';
import {
  designerArtUrl,
  GAME_CONFIG,
  PROFILE_META,
  type ProfileId,
} from './assets/config';
import {
  armMusicFromUserGesture,
  onTabVisibilityChange,
  toggleMusicEnabled,
} from './audio/music';
import {
  ensureAudio,
  playCartoonBoing,
  playCartoonWah,
  playLevelUp,
  playPop,
  playYum,
  toggleMute,
} from './audio/sounds';
import {
  createBubbles,
  rescaleBubblesForViewport,
  answerBubbleReserveZones,
  type ReservedZone,
  drawBubbles,
  drawParticles,
  hitTest,
  mouthOrigin,
  spawnConfetti,
  updateBubbles,
  updateParticles,
  type Bubble,
  type Particle,
  type SpawnOrigin,
} from './game/bubbles';
import { generateQuestion, type Question, type QuestionContext } from './questions';
import {
  equipReward,
  lookupReward,
  type Reward,
  type RewardCategory,
} from './rewards';
import { isPracticeSession } from './progress/levelMap';
import {
  applyBrainPiece,
  clearRetroNotice,
  getProfile,
  isMusicEnabled,
  isMuted,
  loseBrainPiece,
  saveProfile,
  setProfileProgressLevel,
  zombieScale,
  type ProfileState,
} from './storage/profile';
import {
  bindGrownupsGate,
  renderGrownupsOverlay,
} from './ui/grownupsGate';
import {
  bindLevelMapScreen,
  renderLevelMapScreen,
} from './ui/levelMapScreen';
import {
  cancelSpeech,
  isPrioritySpeechActive,
  speakGoofyLine,
  speakQuestion,
  unlockSpeechFromUserGesture,
  warmupVoices,
} from './ui/speech';
import {
  getYoumiChatterLoopTicks,
  startYoumiIdleChatter,
  stopYoumiIdleChatter,
  syncYoumiChatterDock,
  youmiChatterCardMarkup,
  youmiChatterGameMarkup,
} from './ui/youmiIdleChatter';
import { brainChunkMarkup } from './ui/brain';
import { spawnBrainDropFx } from './ui/brainDropFx';
import { characterForProfile, renderZombie } from './ui/zombie';
import { pickCorrectCelebration } from './ui/celebrationLines';
import {
  pickWrongReaction,
  type WrongReactionId,
} from './ui/wrongReaction';
type Screen = 'start' | 'game' | 'celebrate' | 'levelMap';

const app = document.querySelector<HTMLDivElement>('#app')!;

let screen: Screen = 'start';
let profileId: ProfileId | null = null;
let profile: ProfileState | null = null;
let question: Question | null = null;
let questionMisses = 0;
let showHint = false;
let bubbles: Bubble[] = [];
let particles: Particle[] = [];
let mood: 'happy' | 'confused' | 'munch' | 'blow' = 'happy';
let blowUntil = 0;
let bubbleSpawn: SpawnOrigin = { x: 0, y: 0 };
let scratch = false;
let speechText = '';
let speechVisible = false;
let celebrateReward: Reward | null = null;
let celebrateWearNew = true;
let wardrobeTab: RewardCategory = 'hat';
let raf = 0;
let lastT = 0;
let inputLocked = false;
let wrongReaction: WrongReactionId | null = null;
let wrongDismissAfter = 0;
let wrongBubbleHitId: number | null = null;
let wrongEndTimer = 0;
let answerReserveZones: ReservedZone[] = [];
let playfieldW = 0;
let playfieldH = 0;
let playfieldResizeHandler: (() => void) | null = null;
let questionChatterQuietUntil = 0;
let consecutiveCorrect = 0;
let consecutiveWrong = 0;
let levelMapProfile: ProfileId | null = null;
/** Level used for questions this session (saved level = highest reached). */
let sessionPlayLevel: number | null = null;

function canvasCssSize(canvas: HTMLCanvasElement): { w: number; h: number } {
  const rect = canvas.getBoundingClientRect();
  return { w: rect.width, h: rect.height };
}

function displayMood(): 'happy' | 'confused' | 'munch' | 'blow' {
  if (performance.now() < blowUntil) return 'blow';
  return mood;
}

function sfxMuteLabel(muted: boolean): string {
  return muted ? 'Unmute game sounds' : 'Mute game sounds';
}

function sfxMuteTitle(muted: boolean): string {
  return muted
    ? 'Game sounds off (pops, voices, boings). Question 🔈 still works.'
    : 'Game sounds on (pops, silly lines, boings). Use 🎵 for music.';
}

function musicToggleLabel(on: boolean): string {
  return on ? 'Turn off background music' : 'Turn on background music';
}

function triggerBlow(): void {
  const ms = 520;
  blowUntil = performance.now() + ms;
  syncZombieDockClasses();
  updateZombieDom();
  window.setTimeout(() => {
    syncZombieDockClasses();
    updateZombieDom();
  }, ms + 30);
}

function youmiChatterSpeechDeferred(): boolean {
  return (
    wrongReaction != null ||
    isPrioritySpeechActive() ||
    performance.now() < questionChatterQuietUntil
  );
}

function savedHighestLevel(): number {
  return profile?.level ?? 1;
}

function activePlayLevel(): number {
  if (sessionPlayLevel != null) return sessionPlayLevel;
  return savedHighestLevel();
}

function practisingNow(): boolean {
  return (
    profile != null &&
    isPracticeSession(activePlayLevel(), savedHighestLevel())
  );
}

function zombieDockInner(zombieHtml: string): string {
  if (profileId !== 'youmi' || screen !== 'game') {
    return zombieHtml;
  }
  return `<div class="zombie-dock-layout">${youmiChatterGameMarkup()}${zombieHtml}</div>`;
}

function syncZombieDockClasses(): void {
  const dock = document.getElementById('zombie-dock');
  if (!dock) return;
  const dm = displayMood();
  dock.classList.toggle('blowing', dm === 'blow');
  dock.classList.toggle('mood-munch', mood === 'munch');
  dock.classList.toggle('mood-confused', mood === 'confused');
  const reactions: WrongReactionId[] = [
    'dizzy',
    'sneeze',
    'hair-boing',
    'goofy',
  ];
  for (const id of reactions) {
    dock.classList.toggle(`reaction-${id}`, wrongReaction === id);
  }
  dock.classList.toggle('wrong-reaction-active', wrongReaction != null);
  syncYoumiChatterDock(false);
}

function resetBubblesForQuestion(animate = true): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#bubble-canvas');
  if (!canvas || !question || !profile || !profileId) return;
  const { w, h } = canvasCssSize(canvas);
  playfieldW = w;
  playfieldH = h;
  bubbleSpawn = mouthOrigin(w, h);
  answerReserveZones = answerBubbleReserveZones(profileId, w, h);
  bubbles = createBubbles(
    question.choices,
    w,
    h,
    profile.level,
    bubbleSpawn,
    answerReserveZones,
  );
  if (animate) {
    triggerBlow();
    updateZombieDom();
  }
}

function handlePlayfieldResize(canvas: HTMLCanvasElement): void {
  if (screen !== 'game' || !question || !profileId) return;
  const prevW = playfieldW;
  const prevH = playfieldH;
  resizeCanvas(canvas);
  const { w, h } = canvasCssSize(canvas);
  if (bubbles.length > 0 && prevW > 0 && prevH > 0) {
    rescaleBubblesForViewport(bubbles, prevW, prevH, w, h);
    bubbleSpawn = mouthOrigin(w, h);
    answerReserveZones = answerBubbleReserveZones(profileId, w, h);
  }
  playfieldW = w;
  playfieldH = h;
}

function dotsMarkup(q: Question): string {
  if (q.dotCount == null) return '';
  const layout = q.dotLayout === 'tenframe' ? ' dots-row--tenframe' : '';
  const removed = q.dotsRemoved ?? 0;
  const inner = Array.from({ length: q.dotCount }, (_, i) => {
    const crossed = removed > 0 && i >= q.dotCount! - removed;
    return `<span class="dot${crossed ? ' dot--crossed' : ''}"></span>`;
  }).join('');
  return `<div class="dots-row${layout}" aria-hidden="true">${inner}</div>`;
}

function buildQuestionContext(): QuestionContext {
  let bandShift: -1 | 0 | 1 = 0;
  if (consecutiveWrong >= 2) {
    bandShift = -1;
    consecutiveWrong = 0;
  } else if (consecutiveCorrect >= 5) {
    bandShift = 1;
    consecutiveCorrect = 0;
  }
  return { level: activePlayLevel(), bandShift };
}

function syncQuestionPanelDom(): void {
  if (!question) return;
  const panel = document.getElementById('question-panel');
  if (!panel) return;
  panel.classList.toggle('question-hint', showHint);
  const textEl = panel.querySelector('.question-text');
  if (textEl) textEl.textContent = question.prompt;
  let dotsRow = panel.querySelector('.dots-row');
  if (question.dotCount != null) {
    if (!dotsRow) {
      dotsRow = document.createElement('div');
      dotsRow.setAttribute('aria-hidden', 'true');
      panel.insertBefore(dotsRow, panel.querySelector('.speaker-btn'));
    }
    const tmp = document.createElement('div');
    tmp.innerHTML = dotsMarkup(question);
    const fresh = tmp.firstElementChild!;
    dotsRow.replaceWith(fresh);
  } else if (dotsRow) {
    dotsRow.remove();
  }
}

function renderWardrobe(p: ProfileState): string {
  const tabs: { id: RewardCategory; label: string }[] = [
    { id: 'hat', label: 'Hats' },
    { id: 'scarf', label: 'Scarves' },
    { id: 'extra', label: 'Extras' },
    { id: 'colour', label: 'Colours' },
    { id: 'pet', label: 'Pets' },
  ];
  const items = p.unlocked
    .map((id) => lookupReward(id))
    .filter((r): r is Reward => r != null && r.category === wardrobeTab)
    .sort((a, b) => a.level - b.level || a.label.localeCompare(b.label));
  const equippedId = p.equipped[wardrobeTab];
  return `
    <aside class="wardrobe">
      <div class="wardrobe-tabs" role="tablist" aria-label="Wardrobe categories">
        ${tabs
          .map(
            (t) =>
              `<button type="button" class="wardrobe-tab ${wardrobeTab === t.id ? 'on' : ''}" data-tab="${t.id}" role="tab" aria-selected="${wardrobeTab === t.id}">${t.label}</button>`,
          )
          .join('')}
      </div>
      <div class="wardrobe-items" role="tabpanel">
        ${items
          .map(
            (r) =>
              `<button type="button" class="wardrobe-item ${equippedId === r.id ? 'on' : ''}${r.designedByKids ? ' wardrobe-item--kid-design' : ''}" data-reward-id="${r.id}" title="${escapeHtml(r.label)}${r.designedByKids ? ' — Designed by Ellie & Youmi' : ''}" aria-label="${escapeHtml(r.label)}${r.designedByKids ? ' — Designed by Ellie & Youmi' : ''}"><span class="wardrobe-emoji" aria-hidden="true">${r.emoji}</span>${r.designedByKids ? '<span class="wardrobe-kid-badge" aria-hidden="true" title="Designed by Ellie & Youmi">✦</span>' : ''}</button>`,
          )
          .join('')}
      </div>
    </aside>`;
}

function bindWardrobe(): void {
  app.querySelectorAll('.wardrobe-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (!profileId || !profile) return;
      wardrobeTab = (tab as HTMLElement).dataset.tab as RewardCategory;
      const aside = app.querySelector('.wardrobe');
      if (aside) {
        aside.outerHTML = renderWardrobe(profile);
        bindWardrobe();
      }
    });
  });
  app.querySelectorAll('.wardrobe-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!profileId || !profile) return;
      const id = (btn as HTMLElement).dataset.rewardId!;
      const reward = lookupReward(id);
      if (!reward) return;
      profile = { ...profile, equipped: equipReward(profile.equipped, reward) };
      saveProfile(profileId, profile);
      const aside = app.querySelector('.wardrobe');
      if (aside) {
        aside.outerHTML = renderWardrobe(profile);
        bindWardrobe();
      }
      updateZombieDom();
    });
  });
}

function onUserGesture(): void {
  armMusicFromUserGesture();
  unlockSpeechFromUserGesture();
}

function mount(): void {
  if (new URLSearchParams(location.search).get('qa') === 'kid-contact') {
    preventZoomAndSelect();
    import('./qa/kidWearablesContact').then(({ mountKidWearablesContact }) => {
      mountKidWearablesContact(app);
    });
    return;
  }
  preventZoomAndSelect();
  warmupVoices();
  const gesture = () => onUserGesture();
  document.addEventListener('pointerdown', gesture, { once: true, passive: true });
  document.addEventListener('keydown', gesture, { once: true });
  document.addEventListener('visibilitychange', () => {
    onTabVisibilityChange(document.hidden);
  });
  if (new URLSearchParams(location.search).has('qa')) {
    (window as unknown as { __BZB_QA: object }).__BZB_QA = {
      get youmiChatterTicks() {
        return getYoumiChatterLoopTicks();
      },
    };
  }
  render();
}

function preventZoomAndSelect(): void {
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );
  let last = 0;
  document.addEventListener(
    'touchend',
    (e) => {
      const now = Date.now();
      if (now - last <= 300) e.preventDefault();
      last = now;
    },
    { passive: false },
  );
}

function startGame(id: ProfileId, atLevel?: number): void {
  onUserGesture();
  ensureAudio();
  profileId = id;
  profile = getProfile(id);
  const p = profile;
  sessionPlayLevel = atLevel ?? p.level;
  if (profile.retroNoticePending && profile.retroNoticePending > 0) {
    const n = profile.retroNoticePending;
    clearRetroNotice(id);
    profile = getProfile(id);
    window.setTimeout(() => {
      window.alert(
        `You unlocked ${n} new thing${n === 1 ? '' : 's'}! Open the wardrobe to try them on.`,
      );
    }, 400);
  }
  questionMisses = 0;
  consecutiveCorrect = 0;
  consecutiveWrong = 0;
  screen = 'game';
  newQuestion();
  render();
  requestAnimationFrame(loop);
}

function newQuestion(): void {
  if (!profileId || !profile) return;
  question = generateQuestion(profileId, buildQuestionContext());
  questionMisses = 0;
  showHint = false;
  mood = 'happy';
  scratch = false;
  speechVisible = false;
  questionChatterQuietUntil = performance.now() + 2000;
  syncYoumiChatterDock(false);
  particles = [];
  const canvas = document.querySelector<HTMLCanvasElement>('#bubble-canvas');
  if (canvas && question) {
    resizeCanvas(canvas);
    resetBubblesForQuestion();
    syncQuestionPanelDom();
  }
  if (profileId === 'youmi' && question) {
    setTimeout(() => speakQuestion(question!.speechText), 400);
  }
}

function resizeCanvas(canvas: HTMLCanvasElement): void {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function loop(t: number): void {
  if (screen !== 'game') return;
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  const canvas = document.querySelector<HTMLCanvasElement>('#bubble-canvas');
  if (!canvas) {
    raf = requestAnimationFrame(loop);
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  updateBubbles(bubbles, dt, w, h, 12, t / 1000);
  updateParticles(particles, dt);
  if (performance.now() < blowUntil) updateZombieDom();
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    drawBubbles(ctx, bubbles, showHint);
    drawParticles(ctx, particles);
  }
  raf = requestAnimationFrame(loop);
}

function finishWrongReaction(): void {
  window.clearTimeout(wrongEndTimer);
  wrongEndTimer = 0;
  wrongReaction = null;
  wrongDismissAfter = 0;
  if (wrongBubbleHitId != null) {
    const id = wrongBubbleHitId;
    bubbles = bubbles.filter((b) => !(b.popping && b.id === id));
    wrongBubbleHitId = null;
  }
  cancelSpeech();
  mood = 'happy';
  speechVisible = false;
  inputLocked = false;
  updateZombieDom();
}

function onBubbleTap(clientX: number, clientY: number): void {
  if (!question || !profileId || !profile) return;
  onUserGesture();
  const canvas = document.querySelector<HTMLCanvasElement>('#bubble-canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const hit = hitTest(bubbles, x, y);
  if (
    wrongReaction &&
    performance.now() >= wrongDismissAfter
  ) {
    finishWrongReaction();
    if (!hit) return;
  }
  if (inputLocked) return;
  if (!hit) return;
  ensureAudio();
  if (hit.value === question.correctAnswer) {
    consecutiveCorrect += 1;
    consecutiveWrong = 0;
    inputLocked = true;
    hit.popping = true;
    playPop(true);
    spawnConfetti(hit.x, hit.y, particles);
    mood = 'munch';
    scratch = false;
    const celebrate = pickCorrectCelebration(profileId);
    speechText = celebrate.line;
    speechVisible = true;
    playYum();
    if (celebrate.speak) {
      void speakGoofyLine(celebrate.line, celebrate.spoken);
    }
    let leveledUp = false;
    let newReward: Reward | null = null;
    if (!practisingNow()) {
      const result = applyBrainPiece(profileId);
      profile = result.state;
      leveledUp = result.leveledUp;
      newReward = result.newReward;
      saveProfile(profileId, { ...profile, missStreakOnQuestion: 0 });
      updateHud();
    } else {
      saveProfile(profileId, { ...profile, missStreakOnQuestion: 0 });
    }
    setTimeout(() => {
      inputLocked = false;
      if (leveledUp && profile) {
        sessionPlayLevel = profile.level;
        celebrateReward = newReward;
        celebrateWearNew = true;
        screen = 'celebrate';
        playLevelUp();
        cancelAnimationFrame(raf);
        render();
        return;
      }
      newQuestion();
      updateZombieDom();
      hideSpeechLater();
    }, 900);
  } else {
    consecutiveWrong += 1;
    consecutiveCorrect = 0;
    inputLocked = true;
    hit.popping = true;
    wrongBubbleHitId = hit.id;
    playPop(false);
    questionMisses += 1;
    const react = pickWrongReaction(profileId);
    wrongReaction = react.id;
    wrongDismissAfter = performance.now() + 1000;
    mood = 'confused';
    scratch = false;
    speechText = react.line;
    speechVisible = true;
    if (react.sound === 'boing') playCartoonBoing();
    else playCartoonWah();

    if (!practisingNow()) {
      if (profile.brainPieces > 0) spawnBrainDropFx();
      const lost = loseBrainPiece(profileId);
      profile = {
        ...lost.state,
        missStreakOnQuestion: questionMisses,
      };
      saveProfile(profileId, profile);
    } else {
      profile = { ...profile, missStreakOnQuestion: questionMisses };
      saveProfile(profileId, profile);
    }

    if (questionMisses >= GAME_CONFIG.missesBeforeHint) {
      showHint = true;
      document.getElementById('question-panel')?.classList.add('question-hint');
    }
    updateHud();
    updateZombieDom();

    const speechDone = speakGoofyLine(react.line, react.spoken);
    const minHold = new Promise<void>((r) => {
      wrongEndTimer = window.setTimeout(() => r(), 3000);
    });
    void Promise.all([speechDone, minHold]).then(() => {
      if (wrongReaction) finishWrongReaction();
    });
  }
}

function hideSpeechLater(): void {
  setTimeout(() => {
    speechVisible = false;
    mood = 'happy';
    updateZombieDom();
  }, 1200);
}

function render(): void {
  cancelAnimationFrame(raf);
  stopYoumiIdleChatter();
  if (screen === 'start') {
    app.innerHTML = renderStart();
    bindStart();
    return;
  }
  if (screen === 'levelMap' && levelMapProfile) {
    app.innerHTML = renderLevelMapScreen(
      levelMapProfile,
      getProfile(levelMapProfile),
    );
    bindLevelMapScreen(
      app,
      (lv) => startGame(levelMapProfile!, lv),
      () => {
        levelMapProfile = null;
        screen = 'start';
        render();
      },
    );
    return;
  }
  if (screen === 'celebrate' && profile && profileId) {
    app.innerHTML = renderCelebrate();
    bindCelebrate();
    return;
  }
  if (screen === 'game' && profile && profileId) {
    app.innerHTML = renderGame();
    bindGame();
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }
}

function renderAudioToggles(muted: boolean, musicOn: boolean): string {
  return `
    <div class="audio-toggles">
      <button class="icon-btn music-btn" type="button" aria-label="${musicToggleLabel(musicOn)}" title="${musicToggleLabel(musicOn)}">${musicOn ? '🎵' : '🔕'}</button>
      <button class="icon-btn mute-btn mute-global" type="button" aria-label="${sfxMuteLabel(muted)}" title="${sfxMuteTitle(muted)}">${muted ? '🔇' : '🔊'}</button>
    </div>`;
}

function renderStart(): string {
  const muted = isMuted();
  const musicOn = isMusicEnabled();
  return `
    <div class="scene start-scene">
      <header class="title-block">
        <h1>Baby Zombie Bubbles</h1>
        <p class="tagline">Teach your zombie friend some maths!</p>
      </header>
      <div class="profile-grid">
        ${(['ellie', 'youmi'] as const)
          .map((id) => {
            const m = PROFILE_META[id];
            const p = getProfile(id);
            const zombiePreview = renderZombie({
              character: characterForProfile(id),
              tint: m.zombieTint,
              equipped: p.equipped,
              scale: 0.85,
              mood: 'happy',
              scratch: false,
            });
            const cardZombie =
              id === 'youmi'
                ? `<div class="card-zombie card-zombie--youmi">${youmiChatterCardMarkup()}${zombiePreview}</div>`
                : `<div class="card-zombie">${zombiePreview}</div>`;
            return `
            <div class="profile-card-wrap">
              <button class="profile-card" data-profile-play="${id}" type="button" aria-label="Play as ${m.displayName} at level ${p.level}">
                ${cardZombie}
                <span class="profile-name">${m.displayName}</span>
                <span class="profile-sub">${m.subtitle}</span>
                <span class="profile-level">Level ${p.level}</span>
              </button>
              <button class="level-map-btn" type="button" data-level-map="${id}" aria-label="Choose level for ${m.displayName}">🗺️ Choose level</button>
            </div>`;
          })
          .join('')}
      </div>
      <figure class="designer-credits" aria-label="Zombie character art by Ellie and Youmi">
        <div class="designer-credit-item">
          <img src="${designerArtUrl('ellie')}" width="72" height="72" alt="" loading="lazy" decoding="async" />
          <figcaption>Zombie designed by Ellie</figcaption>
        </div>
        <div class="designer-credit-item">
          <img src="${designerArtUrl('youmi')}" width="72" height="72" alt="" loading="lazy" decoding="async" />
          <figcaption>Zombie designed by Youmi</figcaption>
        </div>
      </figure>
      <div class="start-footer">
        ${renderAudioToggles(muted, musicOn)}
        <button class="grownups-hold-btn" type="button" aria-label="Grown-ups settings (press and hold)">Grown-ups</button>
      </div>
      ${renderGrownupsOverlay()}
    </div>`;
}

function renderGame(): string {
  const id = profileId!;
  const p = profile!;
  const m = PROFILE_META[id];
  const q = question!;
  const muted = isMuted();
  const musicOn = isMusicEnabled();
  const brains = p.brainPieces;
  const speechClass = wrongReaction
    ? 'speech-bubble speech-big show'
    : speechVisible
      ? 'speech-bubble show'
      : 'speech-bubble';
  const hintClass = showHint ? ' question-hint' : '';
  const dots = dotsMarkup(q);

  return `
    <div class="scene game-scene">
      <div class="top-bar">
        <button class="text-btn back-btn" type="button">← Home</button>
        <span class="player-tag">${m.displayName}${practisingNow() ? ` · L${activePlayLevel()} practice` : ''}</span>
        ${renderAudioToggles(muted, musicOn)}
      </div>
      <header class="game-hud">
        <div class="brain-meter" aria-label="Brain progress ${brains} of ${GAME_CONFIG.brainsPerLevel}">
          <span class="brain-label">Brain pieces</span>
          <div class="brain-bar">${Array.from({ length: GAME_CONFIG.brainsPerLevel })
            .map((_, i) => brainChunkMarkup(i < brains))
            .join('')}</div>
        </div>
        <div class="question-panel${hintClass}" id="question-panel">
          <div class="question-text">${escapeHtml(q.prompt)}</div>
          ${dots}
          <button class="speaker-btn" type="button" aria-label="Read question aloud" title="Read question aloud (voice)">🔈</button>
        </div>
      </header>
      <div class="play-stage">
        <div class="bubble-playfield">
          <canvas id="bubble-canvas" class="bubble-canvas"></canvas>
        </div>
        <div class="zombie-dock" id="zombie-dock">
          ${zombieDockInner(
            renderZombie({
              character: characterForProfile(id),
              tint: m.zombieTint,
              equipped: p.equipped,
              scale: zombieScale(activePlayLevel()),
              mood: displayMood(),
              scratch,
            }),
          )}
          <div class="${speechClass}" id="speech-bubble">${escapeHtml(speechText)}</div>
        </div>
        ${renderWardrobe(p)}
      </div>
    </div>`;
}

function celebrateEquipped(): ProfileState['equipped'] {
  if (!profile || !celebrateReward || !celebrateWearNew) {
    return profile!.equipped;
  }
  return equipReward(profile.equipped, celebrateReward);
}

function renderCelebrate(): string {
  const m = PROFILE_META[profileId!];
  const reward = celebrateReward;
  const previewEquipped = celebrateEquipped();
  return `
    <div class="scene celebrate-scene">
      <div class="celebrate-card celebrate-card--reward">
        <h2>Level ${profile!.level}!</h2>
        <p>You helped your zombie grow smarter!</p>
        ${
          reward
            ? `<p class="reward-reveal" role="status"><span class="reward-reveal-emoji" aria-hidden="true">${reward.emoji}</span> New: <strong>${escapeHtml(reward.label)}</strong>${reward.designedByKids ? ' — designed by Ellie &amp; Youmi' : ''}!</p>`
            : ''
        }
        <div class="celebrate-zombie">${renderZombie({
          character: characterForProfile(profileId!),
          tint: m.zombieTint,
          equipped: previewEquipped,
          scale: zombieScale(profile!.level),
          mood: 'happy',
          scratch: false,
        })}</div>
        ${
          reward
            ? `<label class="wear-now"><input type="checkbox" class="wear-now-input" ${celebrateWearNew ? 'checked' : ''}/> Wear it now!</label>`
            : ''
        }
        <button class="primary-btn continue-btn" type="button">Keep playing!</button>
      </div>
    </div>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function bindStart(): void {
  app.querySelectorAll('[data-profile-play]').forEach((el) => {
    el.addEventListener('click', () => {
      onUserGesture();
      startGame((el as HTMLElement).dataset.profilePlay as ProfileId);
    });
  });
  app.querySelectorAll('[data-level-map]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onUserGesture();
      levelMapProfile = (el as HTMLElement).dataset.levelMap as ProfileId;
      screen = 'levelMap';
      stopYoumiIdleChatter();
      render();
    });
  });
  bindGrownupsGate(app, {
    getLevel: (id) => getProfile(id).level,
    onSave: (id, lv) => {
      setProfileProgressLevel(id, lv);
      if (screen === 'start') render();
    },
  });
  bindAudioToggles();
  startYoumiIdleChatter('home', youmiChatterSpeechDeferred);
}

function bindAudioToggles(): void {
  app.querySelector('.music-btn')?.addEventListener('click', () => {
    onUserGesture();
    const on = toggleMusicEnabled();
    const btn = app.querySelector('.music-btn');
    if (btn) {
      btn.textContent = on ? '🎵' : '🔕';
      btn.setAttribute('aria-label', musicToggleLabel(on));
      btn.setAttribute('title', musicToggleLabel(on));
    }
  });
  app.querySelector('.mute-global')?.addEventListener('click', () => {
    onUserGesture();
    toggleMute();
    if (screen === 'start') {
      render();
      return;
    }
    const b = app.querySelector('.mute-global');
    if (b) {
      const m = isMuted();
      b.textContent = m ? '🔇' : '🔊';
      b.setAttribute('aria-label', sfxMuteLabel(m));
      b.setAttribute('title', sfxMuteTitle(m));
    }
  });
}

function bindCelebrate(): void {
  app.querySelector('.wear-now-input')?.addEventListener('change', (e) => {
    celebrateWearNew = (e.target as HTMLInputElement).checked;
    const card = app.querySelector('.celebrate-zombie');
    if (card && profileId && profile) {
      const m = PROFILE_META[profileId];
      card.innerHTML = renderZombie({
        character: characterForProfile(profileId),
        tint: m.zombieTint,
        equipped: celebrateEquipped(),
        scale: zombieScale(profile.level),
        mood: 'happy',
        scratch: false,
      });
    }
  });
  app.querySelector('.continue-btn')?.addEventListener('click', () => {
    if (celebrateReward && celebrateWearNew && profileId && profile) {
      profile = {
        ...profile,
        equipped: equipReward(profile.equipped, celebrateReward),
      };
      saveProfile(profileId, profile);
    }
    celebrateReward = null;
    if (profileId && profile) {
      profile = getProfile(profileId);
      sessionPlayLevel = profile.level;
    }
    screen = 'game';
    newQuestion();
    render();
    updateHud();
  });
}

function bindGame(): void {
  syncZombieDockClasses();
  const canvas = app.querySelector<HTMLCanvasElement>('#bubble-canvas')!;
  resizeCanvas(canvas);
  if (question) resetBubblesForQuestion();
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    onBubbleTap(e.clientX, e.clientY);
  });

  app.querySelector('.back-btn')?.addEventListener('click', () => {
    cancelAnimationFrame(raf);
    stopYoumiIdleChatter();
    screen = 'start';
    profileId = null;
    profile = null;
    sessionPlayLevel = null;
    render();
  });
  bindAudioToggles();
  app.querySelector('.speaker-btn')?.addEventListener('click', () => {
    if (question) speakQuestion(question.speechText);
  });
  bindWardrobe();
  const onPlayfieldResize = () => handlePlayfieldResize(canvas);
  if (playfieldResizeHandler) {
    window.removeEventListener('resize', playfieldResizeHandler);
    window.visualViewport?.removeEventListener('resize', playfieldResizeHandler);
    window.visualViewport?.removeEventListener('scroll', playfieldResizeHandler);
  }
  playfieldResizeHandler = onPlayfieldResize;
  window.addEventListener('resize', onPlayfieldResize);
  window.visualViewport?.addEventListener('resize', onPlayfieldResize);
  window.visualViewport?.addEventListener('scroll', onPlayfieldResize);

  if (new URLSearchParams(location.search).has('qa')) {
    (window as unknown as { __BZB: object }).__BZB = {
      get question() {
        return question;
      },
      get bubbles() {
        return bubbles;
      },
      getBubblePositions: () =>
        bubbles.map((b) => ({
          id: b.id,
          value: b.value,
          x: b.x,
          y: b.y,
          anchorX: b.anchorX,
          anchorY: b.anchorY,
          birth: b.birth,
        })),
      get profile() {
        return profile;
      },
      get youmiChatterTicks() {
        return getYoumiChatterLoopTicks();
      },
      get playLevel() {
        return activePlayLevel();
      },
      tapCorrect: () => {
        const b = bubbles.find(
          (x) => x.value === question?.correctAnswer && !x.popping,
        );
        if (!b || !canvas) return;
        const r = canvas.getBoundingClientRect();
        onBubbleTap(r.left + b.x, r.top + b.y);
      },
      tapWrong: () => {
        const b = bubbles.find(
          (x) => x.value !== question?.correctAnswer && !x.popping,
        );
        if (!b || !canvas) return;
        const r = canvas.getBoundingClientRect();
        onBubbleTap(r.left + b.x, r.top + b.y);
      },
      get practising() {
        return practisingNow();
      },
      get brainFilledCount() {
        return document.querySelectorAll('.brain-bar .brain-chunk.filled')
          .length;
      },
      continueCelebrate() {
        app.querySelector<HTMLButtonElement>('.continue-btn')?.click();
      },
    };
  }

  if (profileId === 'youmi') {
    syncYoumiChatterDock(false);
    startYoumiIdleChatter('game', youmiChatterSpeechDeferred);
  }
}

function updateHud(): void {
  if (!profile) return;
  const brains = profile.brainPieces;
  const bar = document.querySelector('.brain-bar');
  if (bar) {
    bar.innerHTML = Array.from({ length: GAME_CONFIG.brainsPerLevel })
      .map((_, i) => brainChunkMarkup(i < brains))
      .join('');
  }
}

function updateZombieDom(): void {
  const dock = document.getElementById('zombie-dock');
  if (!dock || !profileId || !profile) return;
  const m = PROFILE_META[profileId];
  const speechClass = wrongReaction
    ? 'speech-bubble speech-big show'
    : speechVisible
      ? 'speech-bubble show'
      : 'speech-bubble';
  const speechHtml = `<div class="${speechClass}" id="speech-bubble">${escapeHtml(speechText)}</div>`;
  const zombieHtml = renderZombie({
    character: characterForProfile(profileId),
    tint: m.zombieTint,
    equipped: profile.equipped,
    scale: zombieScale(activePlayLevel()),
    mood: displayMood(),
    scratch,
    reaction: wrongReaction,
  });
  dock.innerHTML = `${zombieDockInner(zombieHtml)}${speechHtml}`;
  syncZombieDockClasses();
}

mount();