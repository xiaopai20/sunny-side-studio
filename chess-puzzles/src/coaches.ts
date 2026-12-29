const KEY = 'chess-puzzle-quest-coaches-v1';

type CoachStore = Record<string, boolean>;

function load(): CoachStore {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CoachStore) : {};
  } catch {
    return {};
  }
}

function save(s: CoachStore) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function coachSeen(id: string): boolean {
  return load()[id] === true;
}

export function markCoachSeen(id: string): void {
  const s = load();
  s[id] = true;
  save(s);
}

export const WORLD_EXPLAINERS: Record<string, { title: string; body: string }> = {
  check: {
    title: 'What is Check?',
    body: 'Check means the king is under attack! Your job is to find a move that makes check happen.',
  },
  'mate1-easy': {
    title: 'What is Checkmate?',
    body: 'Checkmate means the king is in check and cannot escape. One perfect move wins the game!',
  },
};