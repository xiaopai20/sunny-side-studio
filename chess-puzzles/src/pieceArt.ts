const WHITE: Record<string, string> = {
  k: '♔',
  q: '♕',
  r: '♖',
  b: '♗',
  n: '♘',
  p: '♙',
};
const BLACK: Record<string, string> = {
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

export function pieceGlyph(piece: { type: string; color: string } | null): string {
  if (!piece) return '';
  const m = piece.color === 'w' ? WHITE : BLACK;
  return m[piece.type] ?? '';
}

export function piecePreviewGlyph(code?: string): string {
  if (!code) return '♟';
  return WHITE[code] ?? '♟';
}