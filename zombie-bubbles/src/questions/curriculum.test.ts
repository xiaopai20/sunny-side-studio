import { describe, expect, it } from 'vitest';
import {
  ELLIE_BANDS,
  YOUMI_BANDS,
  pickWeightedKind,
  resolveBand,
  type CurriculumBand,
} from './curriculum';
import { generateEllieKind } from './ellie';
import { generateYoumiKind } from './youmi';
import type { Question } from './types';

function choiceCeiling(band: CurriculumBand): number {
  const kinds = new Set(band.kinds.map((k) => k.kind));
  if (kinds.has('times_table') || kinds.has('divide_fact')) {
    return Math.max(band.choiceMax, 120);
  }
  if (kinds.has('mult_2digit') || band.minLevel >= 13) {
    return Math.max(band.choiceMax, 999);
  }
  return band.choiceMax + 15;
}

function assertQuestion(q: Question, band: CurriculumBand): void {
  const bandMin = band.choiceMin ?? 0;
  const ceiling = choiceCeiling(band);
  expect(q.choices.length).toBeGreaterThanOrEqual(2);
  expect(q.choices).toContain(q.correctAnswer);
  expect(new Set(q.choices).size).toBe(q.choices.length);
  for (const c of q.choices) {
    expect(c).toBeGreaterThanOrEqual(bandMin);
    expect(c).toBeLessThanOrEqual(ceiling);
    expect(Number.isFinite(c)).toBe(true);
  }
  expect(q.prompt.length).toBeGreaterThan(0);
  expect(q.speechText.length).toBeGreaterThan(0);
}

describe('Youmi curriculum bands', () => {
  for (const band of YOUMI_BANDS) {
    it(`${band.id} generates valid questions`, () => {
      const level = band.minLevel;
      for (let i = 0; i < 60; i++) {
        const kind = pickWeightedKind(band);
        const q = generateYoumiKind(band, kind, { level }, 4);
        assertQuestion(q, band);
      }
    });
  }
});

describe('Ellie curriculum bands', () => {
  for (const band of ELLIE_BANDS) {
    it(`${band.id} generates valid questions`, () => {
      const level = band.minLevel;
      for (let i = 0; i < 60; i++) {
        const kind = pickWeightedKind(band);
        const q = generateEllieKind(band, kind, { level }, 4);
        assertQuestion(q, band);
      }
    });
  }
});

describe('Level 9 maps to expected band (no reset)', () => {
  it('youmi level 9 uses l7-9 band', () => {
    const band = resolveBand('youmi', 9, {});
    expect(band.id).toBe('youmi-l7-9');
  });
});

describe('Sample prompts per band', () => {
  it('logs one sample per youmi band', () => {
    for (const band of YOUMI_BANDS) {
      const kind = band.kinds[0]!.kind;
      const q = generateYoumiKind(band, kind, { level: band.minLevel }, 3);
      expect(q.prompt).toBeTruthy();
    }
  });
});