import { Chess } from 'chess.js';
import { pieceSvgHtml } from './pieceArt';

const FILES = 'abcdefgh';

export function sqName(file: number, rank: number): string {
  return `${FILES[file]}${rank + 1}`;
}

export type BoardRenderOpts = {
  fen?: string;
  chess?: Chess;
  stars?: Set<string>;
  collectedStars?: Set<string>;
  selectedSq?: string | null;
  legalTargets?: string[];
  hintFrom?: string;
  hintTo?: string;
  bounceSq?: string | null;
  heroColor?: 'w' | 'b';
  mini?: boolean;
  boardAttr?: string;
};

export function renderBoardHtml(opts: BoardRenderOpts): string {
  const chess = opts.chess ?? (opts.fen ? new Chess(opts.fen) : new Chess());
  const board = chess.board();
  const stars = opts.stars ?? new Set<string>();
  const collected = opts.collectedStars ?? new Set<string>();
  const legal = new Set(opts.legalTargets ?? []);
  const mini = opts.mini ?? false;
  const boardClass = mini ? 'mini-board' : 'board';
  const sqClass = mini ? 'mini-sq' : 'sq';
  const boardDataAttr = opts.boardAttr ?? 'data-board-grid';
  let html = `<div class="${boardClass}" ${boardDataAttr}>`;
  for (let r = 7; r >= 0; r--) {
    for (let f = 0; f < 8; f++) {
      const sq = sqName(f, r);
      const piece = board[r]![f];
      const light = (r + f) % 2 === 0;
      const classes = [
        sqClass,
        light ? 'light' : 'dark',
        stars.has(sq) && !collected.has(sq) ? 'star' : '',
        opts.bounceSq === sq ? 'bounce' : '',
        opts.hintFrom === sq ? 'hint-from' : '',
        opts.hintTo === sq ? 'hint-to' : '',
        opts.selectedSq === sq ? 'selected' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const dot = !mini && legal.has(sq) ? '<span class="dot"></span>' : '';
      const starIcon = mini && stars.has(sq) && !collected.has(sq) ? '<span class="mini-star">⭐</span>' : '';
      const pHtml = piece ? pieceSvgHtml(piece, mini ? 'piece-svg mini' : 'piece-svg') : '';
      const ds = mini ? '' : ` data-sq="${sq}" draggable="true" role="button" tabindex="0"`;
      html += `<div class="${classes}"${ds}>${dot}${starIcon}${pHtml}</div>`;
    }
  }
  html += '</div>';
  return html;
}

export function miniBoardFromPuzzle(fen: string, stars: string[] | undefined): string {
  return renderBoardHtml({
    fen,
    stars: new Set(stars ?? []),
    mini: true,
  });
}