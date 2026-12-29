import { Chess } from 'chess.js';
import { pieceSvgHtml } from './pieceArt';

const FILES = 'abcdefgh';

/** chess.js board row: 0 = rank 8, 7 = rank 1 */
export function squareName(file: number, boardRow: number): string {
  const rankNum = 8 - boardRow;
  return `${FILES[file]}${rankNum}`;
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
  const heroBottom = !mini && opts.heroColor === 'b';
  const rowOrder = heroBottom
    ? [7, 6, 5, 4, 3, 2, 1, 0]
    : [0, 1, 2, 3, 4, 5, 6, 7];
  const boardDataAttr = opts.boardAttr ?? 'data-board-grid';
  const orientClass = heroBottom ? ' board-flipped' : '';
  let html = `<div class="${boardClass}${orientClass}" ${boardDataAttr} data-orient="${heroBottom ? 'black-bottom' : 'white-bottom'}">`;
  for (const boardRow of rowOrder) {
    for (let f = 0; f < 8; f++) {
      const sq = squareName(f, boardRow);
      const rankNum = 8 - boardRow;
      const piece = board[boardRow]![f];
      const light = (f + rankNum) % 2 === 0;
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
      const ds = mini ? '' : ` data-sq="${sq}" role="button" tabindex="0"`;
      html += `<div class="${classes}"${ds}>${dot}${starIcon}${pHtml}</div>`;
    }
  }
  html += '</div>';
  return html;
}

export function miniBoardFromPuzzle(
  fen: string,
  stars: string[] | undefined,
  hero: 'w' | 'b' = 'w',
): string {
  return renderBoardHtml({
    fen,
    stars: new Set(stars ?? []),
    mini: true,
    heroColor: hero,
  });
}