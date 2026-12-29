export const WORLD_THEME: Record<string, { bg: string; border: string; accent: string }> = {
  'rook-stars': { bg: 'linear-gradient(135deg,#fff3cd,#ffeaa7)', border: '#f39c12', accent: '#e67e22' },
  'bishop-stars': { bg: 'linear-gradient(135deg,#e8daef,#d7bde2)', border: '#8e44ad', accent: '#9b59b6' },
  'queen-stars': { bg: 'linear-gradient(135deg,#fdebd0,#f5cba7)', border: '#d68910', accent: '#f1c40f' },
  'king-stars': { bg: 'linear-gradient(135deg,#d6eaf8,#aed6f1)', border: '#2980b9', accent: '#3498db' },
  'knight-stars': { bg: 'linear-gradient(135deg,#d5f5e3,#abebc6)', border: '#27ae60', accent: '#2ecc71' },
  'pawn-stars': { bg: 'linear-gradient(135deg,#fadbd8,#f5b7b1)', border: '#e74c3c', accent: '#e67e22' },
  'capture-easy': { bg: 'linear-gradient(135deg,#fcf3cf,#f9e79f)', border: '#f4d03f', accent: '#f39c12' },
  'capture-save': { bg: 'linear-gradient(135deg,#d4efdf,#a9dfbf)', border: '#52be80', accent: '#1e8449' },
  check: { bg: 'linear-gradient(135deg,#fadbd8,#f1948a)', border: '#e74c3c', accent: '#c0392b' },
  'mate1-easy': { bg: 'linear-gradient(135deg,#d6eaff,#85c1ff)', border: '#3498db', accent: '#5b8def' },
  'mate1-more': { bg: 'linear-gradient(135deg,#f5e6ff,#d7b8ff)', border: '#9b59b6', accent: '#8e44ad' },
  'mate1-queen': { bg: 'linear-gradient(135deg,#f5e6ff,#d7b8ff)', border: '#9b59b6', accent: '#8e44ad' },
  'mate1-tricky': { bg: 'linear-gradient(135deg,#ffe6f0,#ffb8d9)', border: '#e84393', accent: '#fd79a8' },
  mate2: { bg: 'linear-gradient(135deg,#e8f8f5,#76d7c4)', border: '#1abc9c', accent: '#16a085' },
  'two-move-tricks': { bg: 'linear-gradient(135deg,#fff4e6,#ffcc80)', border: '#f39c12', accent: '#e67e22' },
  'mate-in-2-easy': { bg: 'linear-gradient(135deg,#e8f8f5,#a3e4d7)', border: '#1abc9c', accent: '#148f77' },
  'sneaky-tricks': { bg: 'linear-gradient(135deg,#f5eef8,#d2b4de)', border: '#8e44ad', accent: '#6c3483' },
  fork: { bg: 'linear-gradient(135deg,#fef9e7,#f8c471)', border: '#f39c12', accent: '#d35400' },
  pin: { bg: 'linear-gradient(135deg,#ebf5fb,#85c1e9)', border: '#5dade2', accent: '#2874a6' },
  'win-material': { bg: 'linear-gradient(135deg,#f4ecf7,#bb8fce)', border: '#7d3c98', accent: '#6c3483' },
};

export function themeForWorld(id: string) {
  return WORLD_THEME[id] ?? { bg: '#fff', border: '#ddd', accent: '#5b8def' };
}