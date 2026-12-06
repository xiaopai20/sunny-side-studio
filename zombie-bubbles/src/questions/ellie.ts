import {
  type CurriculumBand,
  pickWeightedKind,
  resolveBand,
  scaledCap,
} from './curriculum';
import type { Question, QuestionContext, QuestionKind } from './types';
import { buildChoices, pick, plausibleDistractors, randInt } from './utils';

export function generateEllieQuestion(ctx: QuestionContext): Question {
  const band = resolveBand('ellie', ctx.level, ctx);
  const kind = pickWeightedKind(band);
  return generateEllieKind(band, kind, ctx, randInt(3, 4));
}

export function generateEllieKind(
  band: CurriculumBand,
  kind: QuestionKind,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  switch (kind) {
    case 'add_sub':
      return genAddSub(band, ctx, bubbleCount);
    case 'times_table':
      return genTimes(band, ctx, bubbleCount);
    case 'missing_number':
      return genMissing(band, ctx, bubbleCount);
    case 'divide_fact':
      return genDivide(band, ctx, bubbleCount);
    case 'fraction_part':
      return genFraction(band, ctx, bubbleCount);
    case 'mult_2digit':
      return genMult2d(band, ctx, bubbleCount);
    case 'word_problem':
      return genWord(band, ctx, bubbleCount);
    default:
      return genAddSub(band, ctx, bubbleCount);
  }
}

function cap(band: CurriculumBand, level: number): number {
  return scaledCap(band, level, 'ellie');
}

function choices(
  correct: number,
  count: number,
  band: CurriculumBand,
  level: number,
  distractorFn = plausibleDistractors,
): number[] {
  const max = cap(band, level);
  return buildChoices(correct, count, distractorFn, {
    min: band.choiceMin ?? 0,
    max,
  });
}

function genAddSub(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  let limit = 20;
  let regroup = true;
  if (band.id === 'ellie-l1-2') {
    limit = 20;
    regroup = false;
  } else if (band.id === 'ellie-l3-4') {
    limit = 50;
    regroup = false;
  } else if (band.id === 'ellie-l5-6') {
    limit = 100;
    regroup = true;
  } else if (band.id === 'ellie-l10-12') {
    limit = 999;
    regroup = true;
  } else if (band.id === 'ellie-l13') {
    limit = Math.min(999, 200 + (ctx.level - 13) * 20);
  }

  const add = Math.random() > 0.42;
  if (add) {
    const a = randInt(0, regroup ? limit : Math.min(50, limit));
    const b = randInt(0, regroup ? limit - a : Math.min(50 - a, limit - a));
    const correct = a + b;
    return {
      kind: 'add_sub',
      prompt: `${a} + ${b} = ?`,
      speechText: `${a} plus ${b} equals what?`,
      correctAnswer: correct,
      choices: choices(correct, bubbleCount, band, ctx.level),
    };
  }
  const b = randInt(1, Math.min(limit, 99));
  const a = randInt(b, Math.min(limit, 150));
  const correct = a - b;
  return {
    kind: 'add_sub',
    prompt: `${a} − ${b} = ?`,
    speechText: `${a} minus ${b} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function tablesForBand(band: CurriculumBand, level: number): number[] {
  if (band.id === 'ellie-l1-2') return [2, 5, 10];
  if (band.id === 'ellie-l3-4') return [2, 3, 5, 10];
  if (band.id === 'ellie-l5-6') return [2, 3, 4, 5, 10];
  if (band.id === 'ellie-l7-9') return [2, 3, 4, 5, 6, 7, 8, 9, 10];
  if (band.id === 'ellie-l10-12') return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  void level;
  return [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
}

function genTimes(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const table = pick(tablesForBand(band, ctx.level));
  const nMax = table === 10 && band.id === 'ellie-l10-12' ? 12 : table === 10 ? 10 : 12;
  const n = randInt(1, nMax);
  const correct = table * n;
  return {
    kind: 'times_table',
    prompt: `${table} × ${n} = ?`,
    speechText: `${table} times ${n} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level, (c, u) => {
      const alt = [c + table, c - table, c + 10, c - 10, c + 1, c - 1, c + n, c - n];
      return alt.filter((v) => v >= 0 && !u.has(v));
    }),
  };
}

function genMissing(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const limit =
    band.id === 'ellie-l3-4' ? 50 : band.id === 'ellie-l7-9' ? 100 : 100;
  const missingLeft = Math.random() > 0.5;
  if (missingLeft) {
    const b = randInt(1, Math.min(30, limit));
    const correct = randInt(1, limit - b);
    const sum = correct + b;
    return {
      kind: 'missing_number',
      prompt: `□ + ${b} = ${sum}`,
      speechText: `Something plus ${b} equals ${sum}. What is the missing number?`,
      correctAnswer: correct,
      choices: choices(correct, bubbleCount, band, ctx.level),
    };
  }
  const a = randInt(5, limit);
  const correct = randInt(1, limit - 5);
  const sum = a + correct;
  return {
    kind: 'missing_number',
    prompt: `${a} + □ = ${sum}`,
    speechText: `${a} plus something equals ${sum}. What is the missing number?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genDivide(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const table = pick([2, 3, 4, 5, 10] as const);
  const n = randInt(2, 10);
  const product = table * n;
  const correct = n;
  return {
    kind: 'divide_fact',
    prompt: `${product} ÷ ${table} = ?`,
    speechText: `${product} divided by ${table} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level, (c, u) => {
      return [c + 1, c - 1, c + 2, table, n + 1].filter((v) => v > 0 && !u.has(v));
    }),
  };
}

function genFraction(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const denom = pick([2, 4, 3] as const);
  const whole = pick([12, 16, 20, 24, 8, 4].filter((w) => w % denom === 0));
  const num = pick(denom === 2 ? ([1] as const) : denom === 4 ? ([1] as const) : ([1, 2] as const));
  const correct = (whole / denom) * num;
  const label = num === 1 && denom === 2 ? 'half' : denom === 4 ? 'quarter' : 'third';
  return {
    kind: 'fraction_part',
    prompt: `${num}/${denom} of ${whole} = ?`,
    speechText: `What is ${label} of ${whole}?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genMult2d(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const a = randInt(11, 24 + Math.min(20, ctx.level - 13));
  const b = randInt(2, 9);
  const correct = a * b;
  return {
    kind: 'mult_2digit',
    prompt: `${a} × ${b} = ?`,
    speechText: `${a} times ${b} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level, (c, u) => {
      return [c + b, c - b, c + 10, c - 10, a + b, a * (b + 1)].filter(
        (v) => v >= 0 && !u.has(v),
      );
    }),
  };
}

function genWord(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const type = pick(['money', 'time'] as const);
  if (type === 'money') {
    const dollars = randInt(1, 8);
    const cents = pick([0, 25, 50, 75] as const);
    const add = randInt(1, 4);
    const correct = dollars + add;
    return {
      kind: 'word_problem',
      prompt: `You have $${dollars}${cents ? `.${cents}` : ''}. You get $${add} more. How many dollars now?`,
      speechText: `You have ${dollars} dollars. You get ${add} more dollars. How many dollars do you have now?`,
      correctAnswer: correct,
      choices: choices(correct, bubbleCount, band, ctx.level),
    };
  }
  const mins = randInt(10, 40);
  const add = pick([5, 10, 15] as const);
  const correct = mins + add;
  return {
    kind: 'word_problem',
    prompt: `${mins} minutes pass, then ${add} more. Total minutes?`,
    speechText: `${mins} minutes go by, then ${add} more minutes. How many minutes altogether?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}