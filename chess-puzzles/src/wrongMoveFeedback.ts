import { Chess, type Square } from 'chess.js';
import type { HuntPiece } from './starHunt';
import type { Puzzle } from './types';
import { illegalMoveMessage, notBestMessage } from './feedback';

const PIECE_NAME: Record<string, string> = {
  r: 'rook',
  b: 'bishop',
  q: 'queen',
  k: 'king',
  n: 'knight',
  p: 'pawn',
};

function attackerName(chess: Chess, square: string, enemy: 'w' | 'b'): string | null {
  const parts = chess.fen().split(' ');
  parts[1] = enemy;
  const probe = new Chess(parts.join(' '));
  for (const m of probe.moves({ verbose: true })) {
    if (m.to !== square) continue;
    const p = probe.get(m.from);
    if (p) return PIECE_NAME[p.type] ?? 'piece';
  }
  return null;
}

function heroStillTakenMessage(fen: string, hero: 'w' | 'b', movedTo: string): string | null {
  const chess = new Chess(fen);
  const enemy = hero === 'w' ? 'b' : 'w';
  const onMoved = chess.get(movedTo as Square);
  if (onMoved && onMoved.color === hero && onMoved.type !== 'k') {
    const att = attackerName(chess, movedTo, enemy);
    if (att) {
      const name = PIECE_NAME[onMoved.type] ?? 'piece';
      return `The ${att} can still take your ${name}!`;
    }
  }
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (!p || p.color !== hero || p.type === 'k') continue;
      const sq = `${'abcdefgh'[f]}${8 - r}`;
      const att = attackerName(chess, sq, enemy);
      if (!att) continue;
      const name = PIECE_NAME[p.type] ?? 'piece';
      return `Your ${name} is still in danger!`;
    }
  }
  return null;
}

/** Kid-friendly wrong-move line when we can infer why; otherwise null. */
export function specificWrongMessage(
  puzzle: Puzzle,
  from: string,
  to: string,
  huntType?: HuntPiece,
): string | null {
  if (puzzle.type === 'star_hunt') {
    return illegalMoveMessage(puzzle, huntType);
  }

  const probe = new Chess(puzzle.fen);
  const mv = probe.move({ from: from as Square, to: to as Square });
  if (!mv) return illegalMoveMessage(puzzle, huntType);

  if (puzzle.type === 'mate1') {
    if (!probe.isCheck()) return "That's not check yet!";
    if (!probe.isCheckmate()) return 'The king can still escape!';
    return null;
  }

  if (puzzle.type === 'check') {
    if (!probe.isCheck()) return "That's not check yet!";
    return null;
  }

  if (puzzle.type === 'capture' && puzzle.savePiece) {
    const line = heroStillTakenMessage(probe.fen(), puzzle.hero, to);
    if (line) return line;
    return null;
  }

  if (puzzle.type === 'capture' && !puzzle.savePiece) {
    if (!mv.captured) return "That piece can't take anything there!";
    return null;
  }

  if (puzzle.type === 'mate2') {
    return null;
  }

  return null;
}

export function wrongMoveMessage(
  puzzle: Puzzle,
  from: string,
  to: string,
  huntType?: HuntPiece,
): string {
  return (
    specificWrongMessage(puzzle, from, to, huntType) ??
    notBestMessage(puzzle, from, to)
  );
}