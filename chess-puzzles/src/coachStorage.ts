export const COACH_STORAGE_KEY = 'chess-puzzle-quest-coaches-v1';

export type CoachStore = Record<string, boolean>;

export function loadCoachStore(): CoachStore {
  try {
    const raw = localStorage.getItem(COACH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CoachStore) : {};
  } catch {
    return {};
  }
}

export function saveCoachStore(s: CoachStore): void {
  localStorage.setItem(COACH_STORAGE_KEY, JSON.stringify(s));
}