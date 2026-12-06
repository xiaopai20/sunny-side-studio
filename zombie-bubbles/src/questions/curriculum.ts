import type { ProfileId } from '../assets/config';
import type { QuestionKind } from './types';
import { randInt } from './utils';

export type KindWeight = {
  kind: QuestionKind;
  weight: number;
};

export type CurriculumBand = {
  id: string;
  minLevel: number;
  label: string;
  kinds: KindWeight[];
  /** Choice / number ranges for this band (generators read these). */
  choiceMax: number;
  choiceMin?: number;
};

export const YOUMI_BANDS: CurriculumBand[] = [
  {
    id: 'youmi-l1-2',
    minLevel: 1,
    label: 'L1–2',
    choiceMin: 0,
    choiceMax: 5,
    kinds: [
      { kind: 'count_dots', weight: 4 },
      { kind: 'compare', weight: 2 },
      { kind: 'add_small', weight: 3 },
    ],
  },
  {
    id: 'youmi-l3-4',
    minLevel: 3,
    label: 'L3–4',
    choiceMin: 0,
    choiceMax: 10,
    kinds: [
      { kind: 'count_dots', weight: 3 },
      { kind: 'add_small', weight: 3 },
      { kind: 'what_after', weight: 2 },
    ],
  },
  {
    id: 'youmi-l5-6',
    minLevel: 5,
    label: 'L5–6',
    choiceMin: 0,
    choiceMax: 20,
    kinds: [
      { kind: 'subtract_dots', weight: 3 },
      { kind: 'before_after', weight: 2 },
      { kind: 'count_dots', weight: 2 },
    ],
  },
  {
    id: 'youmi-l7-9',
    minLevel: 7,
    label: 'L7–9',
    choiceMin: 0,
    choiceMax: 20,
    kinds: [
      { kind: 'make_ten', weight: 2 },
      { kind: 'doubles', weight: 2 },
      { kind: 'add_small', weight: 3 },
      { kind: 'compare', weight: 2 },
    ],
  },
  {
    id: 'youmi-l10-12',
    minLevel: 10,
    label: 'L10–12',
    choiceMin: 0,
    choiceMax: 20,
    kinds: [
      { kind: 'add_sub', weight: 4 },
      { kind: 'skip_count', weight: 2 },
    ],
  },
  {
    id: 'youmi-l13',
    minLevel: 13,
    label: 'L13+',
    choiceMin: 0,
    choiceMax: 50,
    kinds: [
      { kind: 'missing_number', weight: 3 },
      { kind: 'story_sum', weight: 2 },
      { kind: 'add_three', weight: 2 },
      { kind: 'compare', weight: 2 },
      { kind: 'add_sub', weight: 2 },
    ],
  },
];

export const ELLIE_BANDS: CurriculumBand[] = [
  {
    id: 'ellie-l1-2',
    minLevel: 1,
    label: 'L1–2',
    choiceMin: 0,
    choiceMax: 20,
    kinds: [
      { kind: 'add_sub', weight: 4 },
      { kind: 'times_table', weight: 3 },
    ],
  },
  {
    id: 'ellie-l3-4',
    minLevel: 3,
    label: 'L3–4',
    choiceMin: 0,
    choiceMax: 50,
    kinds: [
      { kind: 'add_sub', weight: 4 },
      { kind: 'missing_number', weight: 3 },
      { kind: 'times_table', weight: 2 },
    ],
  },
  {
    id: 'ellie-l5-6',
    minLevel: 5,
    label: 'L5–6',
    choiceMin: 0,
    choiceMax: 100,
    kinds: [
      { kind: 'add_sub', weight: 4 },
      { kind: 'times_table', weight: 2 },
      { kind: 'divide_fact', weight: 2 },
    ],
  },
  {
    id: 'ellie-l7-9',
    minLevel: 7,
    label: 'L7–9',
    choiceMin: 0,
    choiceMax: 100,
    kinds: [
      { kind: 'times_table', weight: 3 },
      { kind: 'divide_fact', weight: 3 },
      { kind: 'missing_number', weight: 3 },
      { kind: 'fraction_part', weight: 2 },
    ],
  },
  {
    id: 'ellie-l10-12',
    minLevel: 10,
    label: 'L10–12',
    choiceMin: 0,
    choiceMax: 999,
    kinds: [
      { kind: 'add_sub', weight: 3 },
      { kind: 'times_table', weight: 3 },
      { kind: 'fraction_part', weight: 2 },
    ],
  },
  {
    id: 'ellie-l13',
    minLevel: 13,
    label: 'L13+',
    choiceMin: 0,
    choiceMax: 999,
    kinds: [
      { kind: 'mult_2digit', weight: 3 },
      { kind: 'word_problem', weight: 3 },
      { kind: 'add_sub', weight: 2 },
      { kind: 'times_table', weight: 2 },
    ],
  },
];

export function bandsFor(profile: ProfileId): CurriculumBand[] {
  return profile === 'youmi' ? YOUMI_BANDS : ELLIE_BANDS;
}

export function bandIndexForLevel(level: number, bands: CurriculumBand[]): number {
  let idx = 0;
  for (let i = 0; i < bands.length; i++) {
    if (level >= bands[i]!.minLevel) idx = i;
  }
  return idx;
}

export function pickWeightedKind(band: CurriculumBand): QuestionKind {
  const total = band.kinds.reduce((s, k) => s + k.weight, 0);
  let r = randInt(1, total);
  for (const k of band.kinds) {
    r -= k.weight;
    if (r <= 0) return k.kind;
  }
  return band.kinds[band.kinds.length - 1]!.kind;
}

export function resolveBand(
  profile: ProfileId,
  level: number,
  opts: { review?: boolean; bandShift?: number; forceBandId?: string },
): CurriculumBand {
  const bands = bandsFor(profile);
  if (opts.forceBandId) {
    return bands.find((b) => b.id === opts.forceBandId) ?? bands[0]!;
  }
  let idx = bandIndexForLevel(level, bands);
  if (opts.review && idx > 0) {
    idx = Math.max(0, idx - randInt(1, Math.min(3, idx)));
  }
  if (opts.bandShift) {
    idx = Math.max(0, Math.min(bands.length - 1, idx + opts.bandShift));
  }
  return bands[idx]!;
}

/** Widen caps for post-curve levels (L13+). */
export function scaledCap(
  band: CurriculumBand,
  level: number,
  profile: ProfileId,
): number {
  if (band.minLevel < 13) return band.choiceMax;
  const extra = Math.min(profile === 'youmi' ? 30 : 200, level - 13);
  return band.choiceMax + (profile === 'youmi' ? extra * 2 : extra * 5);
}