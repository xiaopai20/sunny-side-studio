import { loadCoachStore, saveCoachStore } from './coachStorage';

export function coachSeen(id: string): boolean {
  return loadCoachStore()[id] === true;
}

export function markCoachSeen(id: string): void {
  const s = loadCoachStore();
  s[id] = true;
  saveCoachStore(s);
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
  'two-move-tricks': {
    title: 'Two-move tricks',
    body: 'You get two moves! Your opponent moves in between. Watch what they do, then finish the trick.',
  },
  'mate-in-2-easy': {
    title: 'Mate in two',
    body: 'Two of your moves to checkmate! Move one, wait for their reply, then finish the king.',
  },
  'sneaky-tricks': {
    title: 'Sneaky tricks',
    body: 'Look for hidden attacks—skewers, discoveries, and traps. Two moves can win a piece or mate!',
  },
};