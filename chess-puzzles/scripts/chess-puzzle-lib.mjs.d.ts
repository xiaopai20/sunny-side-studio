export function saveRejectReason(
  fen: string,
  hero: 'w' | 'b',
  uci: string,
): string | null;

export function tacticalThreatMessage(
  chess: import('chess.js').Chess,
  hero: 'w' | 'b',
  movedTo: string,
): string | null;