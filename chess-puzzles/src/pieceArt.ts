/** cburnett SVG pieces — see THIRD_PARTY_NOTICES.md */

const svgs = import.meta.glob('./assets/pieces/cburnett/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const TYPE_FILE: Record<string, string> = {
  p: 'P',
  n: 'N',
  b: 'B',
  r: 'R',
  q: 'Q',
  k: 'K',
};

function svgPath(piece: { type: string; color: string }): string {
  const t = TYPE_FILE[piece.type.toLowerCase()] ?? 'P';
  const file = `${piece.color}${t}`;
  return `./assets/pieces/cburnett/${file}.svg`;
}

function prepareSvg(raw: string, color: string): string {
  let s = raw.replace(/<\?xml[^>]*>\s*/i, '').replace(/^<svg/i, '<svg class="piece-svg-inner"');
  if (color === 'b') {
    s = s
      .replace(/stroke="#ececec"/gi, 'stroke="#1a1a1a"')
      .replace(/stroke="#fff\b"/gi, 'stroke="#2d3436"')
      .replace(/fill="#fff\b"/gi, 'fill="#1a1a1a"');
  }
  return s;
}

export function pieceSvgHtml(piece: { type: string; color: string } | null, className = 'piece-svg'): string {
  if (!piece) return '';
  const raw = svgs[svgPath(piece)];
  if (!raw) return '';
  const inner = prepareSvg(raw, piece.color);
  const tone = piece.color === 'w' ? 'piece-white' : 'piece-black';
  return `<span class="${className} ${tone}" aria-hidden="true">${inner}</span>`;
}
