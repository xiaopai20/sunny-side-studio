import type { Puzzle } from './types';
import { heroMovesFromLine } from './linePuzzle';

const THEME_STEP: Record<string, [string, string]> = {
  fork: ['Make your piece attack two enemies at once!', 'Then grab the free piece!'],
  skewer: ['Line up through a piece so the king must move!', 'Then take what is behind!'],
  discoveredAttack: ['Step one piece out of the way…', 'Surprise! Your hidden piece attacks!'],
  attraction: ['Lure their piece to a bad square first!', 'Now your trick works—take or win!'],
  deflection: ['Make them move a guard away!', 'Now take what was protected!'],
  hangingPiece: ['Set up the capture…', 'Then take the piece they left loose!'],
  trappedPiece: ['Cut off where their piece can run!', 'Now win the trapped piece!'],
  pin: ['Pin a piece so it cannot move away!', 'Win the piece or take what is behind!'],
  doubleCheck: ['Give two checks at once—the king must move!', 'Then finish the trick!'],
  backRankMate: [
    'The king is stuck on the back row behind his pawns!',
    'Then the checkmate line!',
  ],
  mateIn2: ['Give a check that keeps the king in danger!', 'Then checkmate!'],
};

const DEFAULT_TWO: [string, string] = [
  'Find the first little trick…',
  'Then finish with your second move!',
];

function primaryTheme(puzzle: Puzzle): string | null {
  const raw = puzzle.themes ?? '';
  const set = new Set(raw.split(/\s+/).filter(Boolean));
  const order = [
    'fork',
    'skewer',
    'discoveredAttack',
    'attraction',
    'deflection',
    'hangingPiece',
    'trappedPiece',
    'pin',
    'doubleCheck',
    'backRankMate',
    'mateIn2',
  ];
  for (const t of order) if (set.has(t)) return t;
  return null;
}

/** Kid hint copy for multi-step tactics (1-based step). */
export function lineHintMessage(puzzle: Puzzle, heroMovesPlayed: number): string {
  const heroes = heroMovesFromLine(puzzle.fen, puzzle.hero, puzzle.solution);
  const step = Math.min(heroMovesPlayed, heroes.length - 1);
  const theme = primaryTheme(puzzle);
  const pair = (theme && THEME_STEP[theme]) ?? DEFAULT_TWO;
  if (puzzle.type === 'mate2' || puzzle.type === 'mate2_easy') {
    return pair[step] ?? THEME_STEP.mateIn2![step] ?? DEFAULT_TWO[step]!;
  }
  return pair[step] ?? DEFAULT_TWO[step] ?? 'Try the best square!';
}