import { Chess, type Square } from 'chess.js';

export const CHECK_KEEP_SAFE = 'Your king is in check! Keep him safe first.';
export const CHECK_MOVE_KING = 'Your king is in check! Move the king or block.';
export const PINNED_STUCK = 'This piece is stuck guarding your king!';
export const NO_MOVES = 'This piece has no moves right now.';

export function findKingSquare(chess: Chess, color: 'w' | 'b'): string | null {
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = b[r][f];
      if (p && p.type === 'k' && p.color === color) {
        return `${'abcdefgh'[f]}${8 - r}`;
      }
    }
  }
  return null;
}

export function heroInCheck(chess: Chess, hero: 'w' | 'b'): boolean {
  return chess.turn() === hero && chess.inCheck();
}

export function legalTargetsFor(chess: Chess, from: string): string[] {
  return chess.moves({ square: from as Square, verbose: true }).map((m) => m.to);
}

/** Why a hero piece cannot move (when it has zero legal moves). */
export function whyPieceCannotMove(chess: Chess, sq: string, hero: 'w' | 'b'): string {
  const piece = chess.get(sq as Square);
  if (!piece || piece.color !== hero) return NO_MOVES;
  if (chess.inCheck() && piece.type !== 'k') {
    return CHECK_MOVE_KING;
  }
  if (piece.type === 'k') return NO_MOVES;
  if (isLikelyPinned(chess, sq as Square, hero)) return PINNED_STUCK;
  return NO_MOVES;
}

/** True if moving this piece would expose the hero king (absolute pin). */
function isLikelyPinned(chess: Chess, sq: Square, hero: 'w' | 'b'): boolean {
  const piece = chess.get(sq);
  if (!piece || piece.color !== hero || piece.type === 'k') return false;
  const probe = new Chess(chess.fen());
  probe.remove(sq);
  const enemy = hero === 'w' ? 'b' : 'w';
  const parts = probe.fen().split(' ');
  parts[1] = enemy;
  return new Chess(parts.join(' ')).inCheck();
}