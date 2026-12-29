import type { HuntPiece } from './starHunt';
import type { Puzzle } from './types';

const PIECE_NAME: Record<string, string> = {
  r: 'rook',
  b: 'bishop',
  q: 'queen',
  k: 'king',
  n: 'knight',
  p: 'pawn',
};

const RULE: Record<HuntPiece, string> = {
  r: 'Rooks can only go straight — up, down, left, or right!',
  b: 'Bishops can only go on diagonals!',
  q: 'Queens go straight or diagonal!',
  k: 'Kings can only step one square at a time!',
  n: 'Knights jump in a capital L shape!',
  p: 'Pawns march forward one step (or two on their first move)!',
};

export function illegalMoveMessage(puzzle: Puzzle, huntType?: HuntPiece): string {
  if (puzzle.type === 'star_hunt' && huntType) return RULE[huntType];
  const p = puzzle.previewPiece ?? 'q';
  return RULE[(p.charAt(0) as HuntPiece) in RULE ? (p.charAt(0) as HuntPiece) : 'q'];
}

export function notBestMessage(): string {
  return 'Good try! Can you find an even better move?';
}

export function pieceName(puzzle: Puzzle): string {
  const p = puzzle.previewPiece ?? 'piece';
  return PIECE_NAME[p.charAt(0)] ?? 'piece';
}