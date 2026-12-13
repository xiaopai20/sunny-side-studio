import {
  playBirthdayPhrase,
  playBoing,
  playCelesta,
  playChime,
  playFanfare,
  playHarpArpeggio,
  playPop,
  playSparkle,
  playSqueak,
  playWishChime,
  playXylophoneNote,
} from '../audio/engine';
import type { ParticleCanvas } from '../fx/particles';

export type ReactionFn = (el: HTMLElement, fx: ParticleCanvas) => void;

export interface Reaction {
  anim: string;
  line: string;
  run: ReactionFn;
}

export class ReactionPool {
  private last = -1;
  private readonly pool: Reaction[];

  constructor(pool: Reaction[]) {
    this.pool = pool;
  }

  pick(): Reaction {
    let idx: number;
    do {
      idx = Math.floor(Math.random() * this.pool.length);
    } while (idx === this.last && this.pool.length > 1);
    this.last = idx;
    return this.pool[idx]!;
  }
}

function centerOf(el: HTMLElement): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function burstAt(el: HTMLElement, fx: ParticleCanvas, kind: Parameters<ParticleCanvas['burst']>[2]): void {
  const { x, y } = centerOf(el);
  fx.burst(x, y, kind);
}

export const violetBodyPool = new ReactionPool([
  {
    anim: 'react-bounce',
    line: 'Youmi! You are six today! Hooray!',
    run: (el, fx) => {
      playHarpArpeggio(0);
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-twirl',
    line: 'Twirl twirl! Happy birthday sparkle!',
    run: (el, fx) => {
      playChime(1.2);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-jump',
    line: 'Jump jump! Six candles for you!',
    run: (el, fx) => {
      playBoing(1.1);
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-hearts',
    line: 'Puff puff! I blow hearts for you!',
    run: (el, fx) => {
      playSparkle();
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-wink',
    line: 'Wink wink! Forest Violet loves you!',
    run: (el, fx) => {
      playChime(0.9);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-sparkle-burst',
    line: 'Six is extra magical! Yahoo!',
    run: (el, fx) => {
      playFanfare();
      burstAt(el, fx, 'confetti');
    },
  },
]);

export const leafLeftPool = new ReactionPool([
  {
    anim: 'react-leaf-shimmer',
    line: 'Shimmer shimmer! Sparkly blue leaves!',
    run: (el, fx) => {
      playSparkle();
      burstAt(el, fx, 'snowglobe');
    },
  },
  {
    anim: 'react-leaf-flutter',
    line: 'Flutter like a butterfly wing!',
    run: (el, fx) => {
      playChime(1.4);
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-leaf-neon',
    line: 'Neon blue magic! So sparkly!',
    run: (el, fx) => {
      playCelesta();
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-leaf-ice',
    line: 'Icy stardust! Brrr-shiny!',
    run: (el, fx) => {
      playSparkle();
      burstAt(el, fx, 'snowglobe');
    },
  },
  {
    anim: 'react-leaf-wave',
    line: 'Wave wave! Blue leaf power!',
    run: (el, fx) => {
      playHarpArpeggio(2);
      burstAt(el, fx, 'sparkle');
    },
  },
]);

export const leafRightPool = leafLeftPool;

export const crownPool = new ReactionPool([
  {
    anim: 'react-bloom',
    line: 'Bloom bloom! Flower crown party!',
    run: (el, fx) => {
      playHarpArpeggio(1);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-petal-shower',
    line: 'Petal shower! So pretty!',
    run: (el, fx) => {
      playSparkle();
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-butterfly',
    line: 'Butterflies love your crown!',
    run: (el, fx) => {
      playChime(1.1);
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-rainbow',
    line: 'Rainbow glow! Yay!',
    run: (el, fx) => {
      playCelesta();
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-spin-crown',
    line: 'Spinny flowers! Wheee!',
    run: (el, fx) => {
      playBoing(1.3);
      burstAt(el, fx, 'sparkle');
    },
  },
]);

export const cakePool = new ReactionPool([
  {
    anim: 'react-flame-dance',
    line: 'Dance dance little flames!',
    run: (el, fx) => {
      playBirthdayPhrase(0);
      burstAt(el, fx, 'ember');
    },
  },
  {
    anim: 'react-blow-relight',
    line: 'Whoosh! Magic relight! Six!',
    run: (el, fx) => {
      playBirthdayPhrase(2);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-frosting',
    line: 'Frosting sparkles! Yummy!',
    run: (el, fx) => {
      playChime(1);
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-cake-bounce',
    line: 'Happy Birthday to You-mi!',
    run: (el, fx) => {
      for (let i = 0; i < 4; i++) setTimeout(() => playBirthdayPhrase(i), i * 200);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-candle-six',
    line: 'Number six shines so bright!',
    run: (el, fx) => {
      playFanfare();
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-berry-pop',
    line: 'Berry pop! Sweet six!',
    run: (el, fx) => {
      playPop();
      burstAt(el, fx, 'sparkle');
    },
  },
]);

export function balloonPool(id: number): ReactionPool {
  return new ReactionPool([
    {
      anim: 'react-balloon-bob',
      line: `Balloon ${id + 1} says boing!`,
      run: (el, fx) => {
        playBoing(0.9 + id * 0.05);
        burstAt(el, fx, 'sparkle');
      },
    },
    {
      anim: 'react-balloon-spin',
      line: 'Spinny balloon! Wheee!',
      run: (el, fx) => {
        playSqueak();
        burstAt(el, fx, 'star');
      },
    },
    {
      anim: 'react-balloon-pop',
      line: 'Pop! Stars float back up!',
      run: (el, fx) => {
        playPop();
        burstAt(el, fx, 'confetti');
        el.classList.add('balloon-popped');
        setTimeout(() => el.classList.remove('balloon-popped'), 600);
      },
    },
    {
      anim: 'react-balloon-shift',
      line: 'Color magic shift!',
      run: (el, fx) => {
        playChime(1.15);
        el.style.filter = `hue-rotate(${60 + id * 30}deg)`;
        setTimeout(() => {
          el.style.filter = '';
        }, 800);
        burstAt(el, fx, 'sparkle');
      },
    },
    {
      anim: 'react-balloon-boing',
      line: 'Musical boing boing!',
      run: (el, fx) => {
        playBoing(1.2);
        setTimeout(() => playBoing(1.4), 120);
        burstAt(el, fx, 'sparkle');
      },
    },
  ]);
}

export function buntingPool(letterIndex: number): ReactionPool {
  return new ReactionPool([
    {
      anim: 'react-flag-swing',
      line: `Flag says hi! Note ${letterIndex + 1}!`,
      run: (el, fx) => {
        playXylophoneNote(letterIndex);
        burstAt(el, fx, 'sparkle');
      },
    },
    {
      anim: 'react-flag-flip',
      line: 'Flip flip! Fairy spark!',
      run: (el, fx) => {
        playXylophoneNote(letterIndex + 2);
        burstAt(el, fx, 'star');
      },
    },
    {
      anim: 'react-flag-wave',
      line: 'Wave the banner high!',
      run: (el, fx) => {
        playXylophoneNote(letterIndex + 4);
        burstAt(el, fx, 'sparkle');
      },
    },
    {
      anim: 'react-flag-shimmer',
      line: 'Shiny happy letter!',
      run: (el, fx) => {
        playSparkle();
        burstAt(el, fx, 'confetti');
      },
    },
    {
      anim: 'react-flag-bounce',
      line: 'Bouncy bunting! Yay!',
      run: (el, fx) => {
        playChime(1 + letterIndex * 0.02);
        burstAt(el, fx, 'sparkle');
      },
    },
  ]);
}

export function candlePool(id: number): ReactionPool {
  return new ReactionPool([
    {
      anim: 'react-candle-dance',
      line: 'Flame dance! Cozy cozy!',
      run: (el, fx) => {
        playWishChime();
        burstAt(el, fx, 'ember');
      },
    },
    {
      anim: 'react-candle-gold',
      line: 'Golden wish for Youmi!',
      run: (el, fx) => {
        el.classList.add('flame-gold');
        setTimeout(() => el.classList.remove('flame-gold'), 900);
        playChime(1);
        burstAt(el, fx, 'ember');
      },
    },
    {
      anim: 'react-candle-violet',
      line: 'Violet flame magic!',
      run: (el, fx) => {
        el.classList.add('flame-violet');
        setTimeout(() => el.classList.remove('flame-violet'), 900);
        playChime(1.2);
        burstAt(el, fx, 'sparkle');
      },
    },
    {
      anim: 'react-candle-blue',
      line: 'Sparkly blue flame! Cool!',
      run: (el, fx) => {
        el.classList.add('flame-blue');
        setTimeout(() => el.classList.remove('flame-blue'), 900);
        playCelesta();
        burstAt(el, fx, 'snowglobe');
      },
    },
    {
      anim: 'react-candle-rainbow',
      line: 'Rainbow flame! Make a wish!',
      run: (el, fx) => {
        el.classList.add('flame-rainbow');
        setTimeout(() => el.classList.remove('flame-rainbow'), 900);
        playHarpArpeggio(id);
        burstAt(el, fx, 'confetti');
      },
    },
    {
      anim: 'react-candle-ember',
      line: 'Floating embers! Whee!',
      run: (el, fx) => {
        playSparkle();
        burstAt(el, fx, 'ember');
      },
    },
  ]);
}

export const forestLightsPool = new ReactionPool([
  {
    anim: 'react-shooting-star',
    line: 'Shooting star! Wish big!',
    run: (_el, fx) => {
      fx.shootingStar();
      playCelesta();
    },
  },
  {
    anim: 'react-sparkle-rain',
    line: 'Sparkle rain! Ahhhh!',
    run: (el, fx) => {
      const { x, y } = centerOf(el);
      fx.burst(x, y, 'sparkle', 40);
      playSparkle();
    },
  },
  {
    anim: 'react-firefly',
    line: 'Firefly friends say hi!',
    run: (el, fx) => {
      burstAt(el, fx, 'ember');
      playChime(1.3);
    },
  },
  {
    anim: 'react-celesta',
    line: 'Twinkle twinkle forest!',
    run: (el, fx) => {
      playCelesta();
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-tree-glow',
    line: 'Trees glow for Youmi!',
    run: (el, fx) => {
      playWishChime();
      burstAt(el, fx, 'sparkle');
    },
  },
]);

export const miniCakePool = new ReactionPool([
  {
    anim: 'react-mini-bounce',
    line: 'Tiny fairy cake! Nom nom!',
    run: (el, fx) => {
      playPop();
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-mini-spin',
    line: 'Spin the sweet treat!',
    run: (el, fx) => {
      playChime(1.1);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-mini-chime',
    line: 'Ding ding fairy bells!',
    run: (el, fx) => {
      playWishChime();
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-mini-glitter',
    line: 'Sugar glitter blast!',
    run: (el, fx) => {
      playSparkle();
      burstAt(el, fx, 'sparkle');
    },
  },
]);

export const domePool = new ReactionPool([
  {
    anim: 'react-globe-swirl',
    line: 'Snowglobe swirl! Magic inside!',
    run: (el, fx) => {
      playCelesta();
      burstAt(el, fx, 'snowglobe');
    },
  },
  {
    anim: 'react-globe-fireflies',
    line: 'Fireflies escape! Catch them!',
    run: (el, fx) => {
      burstAt(el, fx, 'ember');
      playSparkle();
    },
  },
  {
    anim: 'react-globe-chime',
    line: 'Glass dome says ding!',
    run: (el, fx) => {
      playChime(1.25);
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-globe-spin',
    line: 'Round and round fairy lights!',
    run: (el, fx) => {
      playHarpArpeggio(3);
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-globe-glow',
    line: 'Glow glow cozy dome!',
    run: (el, fx) => {
      playWishChime();
      burstAt(el, fx, 'snowglobe');
    },
  },
]);

export const starCharmPool = new ReactionPool([
  {
    anim: 'react-star-spin',
    line: 'Lucky star spin!',
    run: (el, fx) => {
      playFanfare();
      burstAt(el, fx, 'star');
    },
  },
  {
    anim: 'react-star-orbit',
    line: 'Comet orbit! Zoom!',
    run: (_el, fx) => {
      playSparkle();
      fx.shootingStar();
    },
  },
  {
    anim: 'react-star-chime',
    line: 'Golden chime for you!',
    run: (el, fx) => {
      playChime(1.5);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-star-bounce',
    line: 'Bounce the star charm!',
    run: (el, fx) => {
      playBoing(1.4);
      burstAt(el, fx, 'sparkle');
    },
  },
]);

export const greetingPool = new ReactionPool([
  {
    anim: 'react-rainbow-wave',
    line: 'Happy Birthday Youmi! Six six six!',
    run: (el, fx) => {
      playFanfare();
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-confetti-cannon',
    line: 'Confetti cannon! Yahoo!',
    run: (el, fx) => {
      const { x, y } = centerOf(el);
      fx.burst(x, y, 'confetti', 50);
      playBirthdayPhrase(0);
    },
  },
  {
    anim: 'react-letter-wave',
    line: 'Wavy happy letters!',
    run: (el, fx) => {
      for (let i = 0; i < 6; i++) setTimeout(() => playBirthdayPhrase(i), i * 150);
      burstAt(el, fx, 'sparkle');
    },
  },
  {
    anim: 'react-cheer',
    line: 'Three cheers for birthday Youmi!',
    run: (el, fx) => {
      playHarpArpeggio(0);
      burstAt(el, fx, 'confetti');
    },
  },
  {
    anim: 'react-sparkle-text',
    line: 'You shine brighter than stars!',
    run: (el, fx) => {
      playCelesta();
      burstAt(el, fx, 'star');
    },
  },
]);