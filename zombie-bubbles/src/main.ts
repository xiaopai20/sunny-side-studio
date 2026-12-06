import './styles.css';
import {
  designerArtUrl,
  GAME_CONFIG,
  HATS,
  PROFILE_META,
  type HatId,
  type ProfileId,
} from './assets/config';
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
import { generateQuestion, type Question } from './questions';
import {
  applyBrainPiece,
  getProfile,
  isMuted,
  loseBrainPiece,
  saveProfile,
  zombieScale,
  type ProfileState,
} from './storage/profile';
import { speak, warmupVoices } from './ui/speech';
import { brainChunkMarkup } from './ui/brain';
import { spawnBrainDropFx } from './ui/brainDropFx';
import { renderZombie } from './ui/zombie';
import {
  pickWrongReaction,
  type WrongReactionId,
} from './ui/wrongReaction';

type Screen = 'start' | 'game' | 'celebrate';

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
let celebrateHat: HatId | null = null;
let raf = 0;
let lastT = 0;
let inputLocked = false;
let wrongReaction: WrongReactionId | null = null;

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
    ? 'Sounds are off (pops & effects). Tap for sound — no background music.'
    : 'Game sounds on (bubble pops, yum, boings). No background music.';
}

function triggerBlow(): void {
  blowUntil = performance.now() + 800;
  syncZombieDockClasses();
  window.setTimeout(() => {
    syncZombieDockClasses();
  }, 800);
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
}

function resetBubblesForQuestion(animate = true): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#bubble-canvas');
  if (!canvas || !question || !profile) return;
  const { w, h } = canvasCssSize(canvas);
  bubbleSpawn = mouthOrigin(w, h);
  bubbles = createBubbles(
    question.choices,
    w,
    h,
    profile.level,
    bubbleSpawn,
  );
  if (animate) {
    triggerBlow();
    updateZombieDom();
  }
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
      dotsRow.className = 'dots-row';
      dotsRow.setAttribute('aria-hidden', 'true');
      panel.insertBefore(dotsRow, panel.querySelector('.speaker-btn'));
    }
    dotsRow.innerHTML = Array.from({ length: question.dotCount })
      .map(() => '<span class="dot"></span>')
      .join('');
  } else if (dotsRow) {
    dotsRow.remove();
  }
}

function bindHatButtons(): void {
  app.querySelectorAll('.hat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!profileId || !profile) return;
      const hat = (btn as HTMLElement).dataset.hat as HatId;
      profile = { ...profile, equippedHat: hat };
      saveProfile(profileId, profile);
      app.querySelectorAll('.hat-btn').forEach((b) => {
        b.classList.toggle(
          'on',
          (b as HTMLElement).dataset.hat === hat,
        );
      });
      updateZombieDom();
    });
  });
}

function mount(): void {
  preventZoomAndSelect();
  warmupVoices();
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

function startGame(id: ProfileId): void {
  ensureAudio();
  profileId = id;
  profile = getProfile(id);
  questionMisses = 0;
  screen = 'game';
  newQuestion();
  render();
  requestAnimationFrame(loop);
}

function newQuestion(): void {
  if (!profileId || !profile) return;
  question = generateQuestion(profileId, { level: profile.level });
  questionMisses = 0;
  showHint = false;
  mood = 'happy';
  scratch = false;
  speechVisible = false;
  particles = [];
  const canvas = document.querySelector<HTMLCanvasElement>('#bubble-canvas');
  if (canvas && question) {
    resizeCanvas(canvas);
    resetBubblesForQuestion();
    syncQuestionPanelDom();
  }
  if (profileId === 'youmi' && question) {
    setTimeout(() => speak(question!.speechText), 400);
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
  updateBubbles(bubbles, dt, w, h, 12);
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

function onBubbleTap(clientX: number, clientY: number): void {
  if (inputLocked || !question || !profileId || !profile) return;
  const canvas = document.querySelector<HTMLCanvasElement>('#bubble-canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const hit = hitTest(bubbles, x, y);
  if (!hit) return;
  ensureAudio();
  if (hit.value === question.correctAnswer) {
    inputLocked = true;
    hit.popping = true;
    playPop(true);
    spawnConfetti(hit.x, hit.y, particles);
    mood = 'munch';
    scratch = false;
    speechText = 'Yum!';
    speechVisible = true;
    playYum();
    const result = applyBrainPiece(profileId);
    profile = result.state;
    saveProfile(profileId, { ...profile, missStreakOnQuestion: 0 });
    updateHud();
    setTimeout(() => {
      inputLocked = false;
      if (result.leveledUp) {
        celebrateHat = result.newHat;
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
    inputLocked = true;
    hit.popping = true;
    playPop(false);
    questionMisses += 1;
    const react = pickWrongReaction();
    wrongReaction = react.id;
    mood = 'confused';
    scratch = false;
    speechText = react.line;
    speechVisible = true;
    if (react.sound === 'boing') playCartoonBoing();
    else playCartoonWah();

    if (profile.brainPieces > 0) spawnBrainDropFx();
    const lost = loseBrainPiece(profileId);
    profile = {
      ...lost.state,
      missStreakOnQuestion: questionMisses,
    };
    saveProfile(profileId, profile);

    if (questionMisses >= GAME_CONFIG.missesBeforeHint) {
      showHint = true;
      document.getElementById('question-panel')?.classList.add('question-hint');
    }
    updateHud();
    updateZombieDom();

    window.setTimeout(() => {
      bubbles = bubbles.filter((b) => !(b.popping && b.id === hit.id));
      wrongReaction = null;
      mood = 'happy';
      speechVisible = false;
      inputLocked = false;
      updateZombieDom();
    }, 1000);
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
  if (screen === 'start') {
    app.innerHTML = renderStart();
    bindStart();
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

function renderStart(): string {
  const muted = isMuted();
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
            return `
            <button class="profile-card" data-profile="${id}" type="button" aria-label="Play as ${m.displayName}">
              <div class="card-zombie">${renderZombie({ tint: m.zombieTint, hat: p.equippedHat, scale: 0.85, mood: 'happy', scratch: false })}</div>
              <span class="profile-name">${m.displayName}</span>
              <span class="profile-sub">${m.subtitle}</span>
              <span class="profile-level">Level ${p.level}</span>
            </button>`;
          })
          .join('')}
      </div>
      <figure class="designer-credit">
        <img src="${designerArtUrl()}" width="80" height="80" alt="" loading="lazy" decoding="async" />
        <figcaption>Zombie designed by Ellie</figcaption>
      </figure>
      <button class="icon-btn mute-global" type="button" aria-label="${sfxMuteLabel(muted)}" title="${sfxMuteTitle(muted)}">
        ${muted ? '🔇' : '🔊'}
      </button>
    </div>`;
}

function renderGame(): string {
  const id = profileId!;
  const p = profile!;
  const m = PROFILE_META[id];
  const q = question!;
  const muted = isMuted();
  const brains = p.brainPieces;
  const hintClass = showHint ? ' question-hint' : '';
  const dots =
    q.dotCount != null
      ? `<div class="dots-row" aria-hidden="true">${Array.from({ length: q.dotCount })
          .map(() => '<span class="dot"></span>')
          .join('')}</div>`
      : '';

  return `
    <div class="scene game-scene">
      <div class="top-bar">
        <button class="text-btn back-btn" type="button">← Home</button>
        <span class="player-tag">${m.displayName}</span>
        <button class="icon-btn mute-btn" type="button" aria-label="${sfxMuteLabel(muted)}" title="${sfxMuteTitle(muted)}">${muted ? '🔇' : '🔊'}</button>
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
          ${renderZombie({
            tint: m.zombieTint,
            hat: p.equippedHat,
            scale: zombieScale(p.level),
            mood: displayMood(),
            scratch,
          })}
          <div class="speech-bubble ${speechVisible ? 'show' : ''}" id="speech-bubble">${escapeHtml(speechText)}</div>
        </div>
        <aside class="wardrobe">
          <p class="wardrobe-title">Hats</p>
          <div class="hat-row">
            ${p.hatsUnlocked
              .map((hid) => {
                const h = HATS.find((x) => x.id === hid);
                const on = p.equippedHat === hid;
                return `<button class="hat-btn ${on ? 'on' : ''}" data-hat="${hid}" type="button" title="${h?.label ?? hid}">${hatEmoji(hid)}</button>`;
              })
              .join('')}
          </div>
        </aside>
      </div>
    </div>`;
}

function hatEmoji(id: HatId): string {
  const map: Record<string, string> = {
    none: '👶',
    bow: '🎀',
    party: '🎉',
    flower: '🌸',
    crown: '👑',
    wizard: '🧙',
    star: '⭐',
  };
  return map[id] ?? '🎩';
}

function renderCelebrate(): string {
  const m = PROFILE_META[profileId!];
  const hatLabel =
    celebrateHat && HATS.find((h) => h.id === celebrateHat)?.label;
  return `
    <div class="scene celebrate-scene">
      <div class="celebrate-card">
        <h2>Level ${profile!.level}!</h2>
        <p>You helped your zombie grow smarter!</p>
        ${hatLabel ? `<p class="new-hat">New hat: ${escapeHtml(hatLabel)}</p>` : ''}
        <div class="celebrate-zombie">${renderZombie({
          tint: m.zombieTint,
          hat: profile!.equippedHat,
          scale: zombieScale(profile!.level),
          mood: 'happy',
          scratch: false,
        })}</div>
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
  app.querySelectorAll('[data-profile]').forEach((el) => {
    el.addEventListener('click', () => {
      startGame((el as HTMLElement).dataset.profile as ProfileId);
    });
  });
  app.querySelector('.mute-global')?.addEventListener('click', () => {
    toggleMute();
    render();
  });
}

function bindCelebrate(): void {
  app.querySelector('.continue-btn')?.addEventListener('click', () => {
    celebrateHat = null;
    screen = 'game';
    newQuestion();
    render();
  });
}

function bindGame(): void {
  syncZombieDockClasses();
  const canvas = app.querySelector<HTMLCanvasElement>('#bubble-canvas')!;
  resizeCanvas(canvas);
  if (question) resetBubblesForQuestion();
  const tap = (e: MouseEvent | TouchEvent) => {
    const pt =
      'touches' in e ? e.changedTouches[0]! : (e as MouseEvent);
    onBubbleTap(pt.clientX, pt.clientY);
  };
  canvas.addEventListener('click', tap);
  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    tap(e);
  });

  app.querySelector('.back-btn')?.addEventListener('click', () => {
    cancelAnimationFrame(raf);
    screen = 'start';
    profileId = null;
    render();
  });
  app.querySelector('.mute-btn')?.addEventListener('click', () => {
    toggleMute();
    const btn = app.querySelector('.mute-btn');
    if (btn) {
      const m = isMuted();
      btn.textContent = m ? '🔇' : '🔊';
      btn.setAttribute('aria-label', sfxMuteLabel(m));
      btn.setAttribute('title', sfxMuteTitle(m));
    }
  });
  app.querySelector('.speaker-btn')?.addEventListener('click', () => {
    if (question) speak(question.speechText);
  });
  bindHatButtons();
  window.addEventListener('resize', () => {
    resizeCanvas(canvas);
    resetBubblesForQuestion(false);
  });

  if (new URLSearchParams(location.search).has('qa')) {
    (window as unknown as { __BZB: object }).__BZB = {
      get question() {
        return question;
      },
      get bubbles() {
        return bubbles;
      },
      get profile() {
        return profile;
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
    };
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
  const speechHtml = speechVisible
    ? `<div class="speech-bubble show" id="speech-bubble">${escapeHtml(speechText)}</div>`
    : `<div class="speech-bubble" id="speech-bubble">${escapeHtml(speechText)}</div>`;
  const zombieHtml = renderZombie({
    tint: m.zombieTint,
    hat: profile.equippedHat,
    scale: zombieScale(profile.level),
    mood: displayMood(),
    scratch,
    reaction: wrongReaction,
  });
  dock.innerHTML = `${zombieHtml}${speechHtml}`;
  syncZombieDockClasses();
}

mount();