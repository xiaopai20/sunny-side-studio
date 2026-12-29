import { Chess, type Square } from 'chess.js';
import type { Puzzle } from './types';
import { heroMovesFromLine } from './linePuzzle';

const PIECE: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

function enemyLabel(hero: 'w' | 'b'): string {
  return hero === 'w' ? 'Black' : 'White';
}

function sqName(sq: string): string {
  return sq.toUpperCase();
}

function pieceNameOn(chess: Chess, sq: string): string {
  const p = chess.get(sq as Square);
  return p ? (PIECE[p.type] ?? 'piece') : 'piece';
}

function moveWord(
  chess: Chess,
  puzzle: Puzzle,
  from: string,
  to: string,
  promo?: string,
): string {
  const moving = pieceNameOn(chess, from);
  const probe = new Chess(chess.fen());
  const mv = probe.move({
    from: from as Square,
    to: to as Square,
    promotion: promo,
  });
  if (!mv) return `Use your ${moving}!`;
  const name = PIECE[mv.piece] ?? moving;
  const backRank =
    (puzzle.hero === 'w' && to[1] === '8') || (puzzle.hero === 'b' && to[1] === '1');
  if (mv.piece === 'r' && backRank && probe.isCheck()) {
    return `Your rook can check the king on the back row!`;
  }
  if (mv.piece === 'q' && probe.isCheckmate()) {
    return `Your queen can checkmate!`;
  }
  if (probe.isCheckmate()) return `Your ${name} can checkmate!`;
  if (mv.captured) {
    const cap = PIECE[mv.captured] ?? 'piece';
    return `Your ${name} can take their ${cap}!`;
  }
  if (probe.isCheck()) return `Your ${name} can check the king!`;
  if (mv.piece === 'p' && (promo || to[1] === '8' || to[1] === '1')) {
    return `Push your pawn — it can become a queen!`;
  }
  return `Move your ${name} to the best square!`;
}

function afterOpponentLine(
  puzzle: Puzzle,
  oppUci: string,
  heroMovesPlayed: number,
): string {
  const oppTo = oppUci.slice(2, 4);
  const themes = puzzle.themes ?? '';
  if (/mateIn2|backRankMate/.test(themes) || puzzle.type === 'mate2_easy') {
    return `The king went to ${sqName(oppTo)}.`;
  }
  if (/pin/.test(themes) || puzzle.type === 'pin') return `They moved.`;
  if (/fork/.test(themes) || puzzle.type === 'fork') return `They moved.`;
  if (heroMovesPlayed >= 1) return `${enemyLabel(puzzle.hero)} just moved.`;
  return `${enemyLabel(puzzle.hero)} moved.`;
}

/** Level-1 hint from the live position and upcoming hero move (always names piece). */
export function positionalHintLevel1(
  chess: Chess,
  puzzle: Puzzle,
  heroMovesPlayed: number,
  lastOpponentUci: string | null,
  heroInCheckNow: boolean,
): string {
  const heroes = heroMovesFromLine(puzzle.fen, puzzle.hero, puzzle.solution);
  const expected = heroes[heroMovesPlayed] ?? null;
  if (!expected) return `Use your pieces wisely!`;
  const from = expected.slice(0, 2);
  const to = expected.slice(2, 4);
  const promo = expected.length > 4 ? expected[4] : undefined;
  let line = '';
  if (heroMovesPlayed > 0 && lastOpponentUci) {
    line = `${afterOpponentLine(puzzle, lastOpponentUci, heroMovesPlayed)} `;
  }
  line += moveWord(chess, puzzle, from, to, promo);
  if (heroInCheckNow) line += ' (Your king is in check!)';
  return line.trim();
}

export function level1HintNamesPiece(puzzle: Puzzle): boolean {
  const chess = new Chess(puzzle.fen);
  const msg = positionalHintLevel1(chess, puzzle, 0, null, false);
  return /\b(pawn|knight|bishop|rook|queen|king)\b/i.test(msg);
}