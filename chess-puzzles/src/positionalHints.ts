import { Chess, type Square } from 'chess.js';
import type { Puzzle } from './types';
import { heroMovesFromLine } from './linePuzzle';
import { lineHintMessage } from './tacticHints';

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

function expectedHeroUci(puzzle: Puzzle, heroMovesPlayed: number): string | null {
  const heroes = heroMovesFromLine(puzzle.fen, puzzle.hero, puzzle.solution);
  return heroes[heroMovesPlayed] ?? null;
}

function moveWord(chess: Chess, from: string, to: string, promo?: string): string {
  const probe = new Chess(chess.fen());
  const mv = probe.move({
    from: from as Square,
    to: to as Square,
    promotion: promo,
  });
  if (!mv) return `Try your ${PIECE[chess.get(from as Square)?.type ?? 'p'] ?? 'piece'}!`;
  const name = PIECE[mv.piece] ?? 'piece';
  if (probe.isCheckmate()) return `Your ${name} can checkmate!`;
  if (mv.captured) {
    const cap = PIECE[mv.captured] ?? 'piece';
    return `Your ${name} can take their ${cap}!`;
  }
  if (probe.isCheck()) return `Your ${name} can check the king!`;
  return `Move your ${name} to a stronger square!`;
}

function afterOpponentLine(
  puzzle: Puzzle,
  oppUci: string,
  heroMovesPlayed: number,
): string {
  const oppTo = oppUci.slice(2, 4);
  const themes = puzzle.themes ?? '';
  if (/mateIn2|backRankMate/.test(themes) || puzzle.type === 'mate2_easy') {
    return `The king went to ${sqName(oppTo)}. Now finish the checkmate!`;
  }
  if (/pin/.test(themes) || puzzle.type === 'pin') {
    return `They moved. Now win the piece you pinned!`;
  }
  if (/fork/.test(themes) || puzzle.type === 'fork') {
    return `They moved. Now take the free piece!`;
  }
  if (heroMovesPlayed >= 1) {
    return `${enemyLabel(puzzle.hero)} just moved. Now your second trick!`;
  }
  return `${enemyLabel(puzzle.hero)} moved. Now finish your plan!`;
}

/** Level-1 hint from the live position and upcoming hero move. */
export function positionalHintLevel1(
  chess: Chess,
  puzzle: Puzzle,
  heroMovesPlayed: number,
  lastOpponentUci: string | null,
  heroInCheckNow: boolean,
): string {
  const expected = expectedHeroUci(puzzle, heroMovesPlayed);
  if (!expected) {
    return lineHintMessage(puzzle, heroMovesPlayed);
  }
  const from = expected.slice(0, 2);
  const to = expected.slice(2, 4);
  const promo = expected.length > 4 ? expected[4] : undefined;

  let line = '';
  if (heroMovesPlayed > 0 && lastOpponentUci) {
    line = `${afterOpponentLine(puzzle, lastOpponentUci, heroMovesPlayed)} `;
  } else {
    const themed = lineHintMessage(puzzle, heroMovesPlayed);
    if (!/^Try the best|^Find the first/.test(themed)) {
      return themed;
    }
  }
  line += moveWord(chess, from, to, promo);
  if (heroInCheckNow) line += ' (Your king is in check!)';
  return line.trim();
}