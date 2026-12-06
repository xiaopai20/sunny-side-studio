import { describe, expect, it } from 'vitest';
import {
  isPracticeSession,
  levelMapMaxStone,
  stoneState,
} from './levelMap';

describe('levelMapMaxStone', () => {
  it('shows at least 12 stones', () => {
    expect(levelMapMaxStone(1)).toBeGreaterThanOrEqual(12);
  });
});

describe('stoneState', () => {
  it('marks reached levels and next goal', () => {
    expect(stoneState(5, 9)).toBe('replay');
    expect(stoneState(9, 9)).toBe('unlocked');
    expect(stoneState(10, 9)).toBe('goal');
    expect(stoneState(11, 9)).toBe('locked');
  });
});

describe('isPracticeSession', () => {
  it('only advances progress at highest level', () => {
    expect(isPracticeSession(9, 9)).toBe(false);
    expect(isPracticeSession(3, 9)).toBe(true);
  });
});