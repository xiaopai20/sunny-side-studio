export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick<T>(arr: readonly T[]): T {
  return arr[randInt(0, arr.length - 1)]!;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export interface ChoiceBounds {
  min: number;
  max: number;
}

/** Build 3–4 unique bubble choices including the correct answer. */
export function buildChoices(
  correct: number,
  count: number,
  distractorFn: (correct: number, used: Set<number>) => number[],
  bounds?: ChoiceBounds,
): number[] {
  const min = bounds?.min ?? 0;
  const max = bounds?.max ?? Number.POSITIVE_INFINITY;
  const inRange = (n: number) => n >= min && n <= max;
  const used = new Set<number>([correct]);
  const out = [correct];
  const pool = distractorFn(correct, used);
  for (const d of shuffle(pool)) {
    if (out.length >= count) break;
    if (!used.has(d) && inRange(d)) {
      used.add(d);
      out.push(d);
    }
  }
  const deltas = [-2, -1, 1, 2, -3, 3];
  while (out.length < count) {
    let added = false;
    for (const d of shuffle(deltas)) {
      const extra = correct + d;
      if (inRange(extra) && !used.has(extra)) {
        used.add(extra);
        out.push(extra);
        added = true;
        break;
      }
    }
    if (!added) {
      for (let n = min; n <= max && out.length < count; n++) {
        if (!used.has(n)) {
          used.add(n);
          out.push(n);
        }
      }
    }
    if (out.length < count && out.length === used.size) break;
  }
  return shuffle(out).slice(0, count);
}

export function youmiDistractors(
  correct: number,
  used: Set<number>,
): number[] {
  return [-2, -1, 1, 2]
    .map((d) => correct + d)
    .filter((n) => n >= 0 && n <= 10 && !used.has(n));
}

const YOUMI_BOUNDS: ChoiceBounds = { min: 0, max: 10 };

export function buildYoumiChoices(correct: number, count: number): number[] {
  return buildChoices(correct, count, youmiDistractors, YOUMI_BOUNDS);
}

export function plausibleDistractors(
  correct: number,
  used: Set<number>,
): number[] {
  const deltas = [-10, -2, -1, 1, 2, 10];
  const candidates: number[] = [];
  for (const d of deltas) {
    const v = correct + d;
    if (v >= 0 && !used.has(v)) candidates.push(v);
  }
  if (correct > 0) candidates.push(correct - 1, correct + 1);
  return [...new Set(candidates)];
}