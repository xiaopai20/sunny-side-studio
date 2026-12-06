import {
  type CurriculumBand,
  pickWeightedKind,
  resolveBand,
  scaledCap,
} from './curriculum';
import type { Question, QuestionContext, QuestionKind } from './types';
import { buildChoices, pick, randInt, shuffle, youmiDistractors } from './utils';

export function generateYoumiQuestion(ctx: QuestionContext): Question {
  const forced = sessionStorage.getItem('bzb-force-kind');
  const band = resolveBand('youmi', ctx.level, ctx);
  const bubbleCount = randInt(3, 4);
  if (forced === 'count_dots') {
    sessionStorage.removeItem('bzb-force-kind');
    return genCountDots(band, ctx, bubbleCount, { max: 10, tenFrame: true });
  }
  const kind = pickWeightedKind(band);
  return generateYoumiKind(band, kind, ctx, bubbleCount);
}

function choiceBounds(band: CurriculumBand, level: number) {
  const max = scaledCap(band, level, 'youmi');
  return { min: band.choiceMin ?? 0, max };
}

function choices(
  correct: number,
  count: number,
  band: CurriculumBand,
  level: number,
): number[] {
  const b = choiceBounds(band, level);
  return buildChoices(correct, count, youmiDistractors, b);
}

export function generateYoumiKind(
  band: CurriculumBand,
  kind: QuestionKind,
  ctx: QuestionContext,
  bubbleCount = randInt(3, 4),
): Question {
  switch (kind) {
    case 'count_dots':
      return genCountDotsForBand(band, ctx, bubbleCount);
    case 'add_small':
      return genAddSmall(band, ctx, bubbleCount);
    case 'compare':
      return genCompare(band, ctx, bubbleCount);
    case 'what_after':
      return genWhatAfter(band, ctx, bubbleCount);
    case 'subtract_dots':
      return genSubtractDots(band, ctx, bubbleCount);
    case 'before_after':
      return genBeforeAfter(band, ctx, bubbleCount);
    case 'make_ten':
      return genMakeTen(ctx, bubbleCount);
    case 'doubles':
      return genDoubles(band, ctx, bubbleCount);
    case 'skip_count':
      return genSkipCount(band, ctx, bubbleCount);
    case 'add_sub':
      return genAddSub(band, ctx, bubbleCount);
    case 'missing_number':
      return genMissing(band, ctx, bubbleCount);
    case 'story_sum':
      return genStory(band, ctx, bubbleCount);
    case 'add_three':
      return genAddThree(band, ctx, bubbleCount);
    default:
      return genAddSmall(band, ctx, bubbleCount);
  }
}

function genCountDotsForBand(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  if (band.id === 'youmi-l1-2') {
    return genCountDots(band, ctx, bubbleCount, { max: 5, tenFrame: false });
  }
  if (band.id === 'youmi-l5-6') {
    return genCountDots(band, ctx, bubbleCount, { max: 15, tenFrame: false });
  }
  return genCountDots(band, ctx, bubbleCount, { max: 10, tenFrame: true });
}

function genCountDots(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
  opts: { max: number; tenFrame: boolean },
): Question {
  const dotCount = randInt(1, opts.max);
  return {
    kind: 'count_dots',
    prompt: 'How many dots?',
    speechText: 'How many dots do you see?',
    correctAnswer: dotCount,
    choices: choices(dotCount, bubbleCount, band, ctx.level),
    dotCount,
    dotLayout: opts.tenFrame ? 'tenframe' : 'row',
  };
}

function genAddSmall(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  let maxSum = 10;
  if (band.id === 'youmi-l1-2') maxSum = 5;
  else if (band.id === 'youmi-l7-9') maxSum = 15;
  else if (band.id === 'youmi-l13') maxSum = Math.min(scaledCap(band, ctx.level, 'youmi'), 20 + (ctx.level - 13) * 2);
  const a = randInt(0, maxSum);
  const b = randInt(0, maxSum - a);
  const correct = a + b;
  const showDots = band.id === 'youmi-l1-2' || band.id === 'youmi-l3-4';
  return {
    kind: 'add_small',
    prompt: `${a} + ${b} = ?`,
    speechText: `${a} plus ${b} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
    dotCount: showDots ? correct : undefined,
    dotLayout: band.id === 'youmi-l3-4' ? 'tenframe' : 'row',
  };
}

function genCompare(
  band: CurriculumBand,
  ctx: QuestionContext,
  _bubbleCount: number,
): Question {
  let max = 10;
  if (band.id === 'youmi-l1-2') max = 5;
  else if (band.id === 'youmi-l7-9') max = 20;
  else if (band.id === 'youmi-l13') max = scaledCap(band, ctx.level, 'youmi');
  const compareCount = randInt(2, 3);
  const nums = new Set<number>();
  while (nums.size < compareCount) nums.add(randInt(1, max));
  const list = [...nums];
  const correct = Math.max(...list);
  return {
    kind: 'compare',
    prompt: 'Which number is bigger?',
    speechText: 'Which number is bigger?',
    correctAnswer: correct,
    choices: shuffle(list),
  };
}

function genWhatAfter(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const max = band.id === 'youmi-l3-4' ? 9 : 19;
  const n = randInt(0, max - 1);
  const correct = n + 1;
  return {
    kind: 'what_after',
    prompt: `What comes after ${n}?`,
    speechText: `What comes after ${n}?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genSubtractDots(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const total = randInt(3, 10);
  const remove = randInt(1, total - 1);
  const correct = total - remove;
  return {
    kind: 'subtract_dots',
    prompt: `${total} take away ${remove} = ?`,
    speechText: `${total} take away ${remove} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
    dotCount: total,
    dotsRemoved: remove,
    dotLayout: 'tenframe',
  };
}

function genBeforeAfter(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const before = Math.random() > 0.5;
  const n = randInt(2, 19);
  const correct = before ? n - 1 : n + 1;
  return {
    kind: 'before_after',
    prompt: before ? `What is before ${n}?` : `What is after ${n}?`,
    speechText: before
      ? `What number is before ${n}?`
      : `What number is after ${n}?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genMakeTen(ctx: QuestionContext, bubbleCount: number): Question {
  const band = resolveBand('youmi', ctx.level, ctx);
  const a = randInt(1, 9);
  const correct = 10 - a;
  return {
    kind: 'make_ten',
    prompt: `${a} + □ = 10`,
    speechText: `${a} plus something equals ten. What is the missing number?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genDoubles(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const n = randInt(1, 9);
  const correct = n + n;
  return {
    kind: 'doubles',
    prompt: `${n} + ${n} = ?`,
    speechText: `Double ${n}. What is ${n} plus ${n}?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genSkipCount(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const pattern = pick([
    { step: 2, start: 2, label: '2, 4, 6' },
    { step: 5, start: 5, label: '5, 10, 15' },
    { step: 10, start: 10, label: '10, 20' },
  ] as const);
  const seq =
    pattern.step === 10
      ? [pattern.start, pattern.start + pattern.step]
      : [pattern.start, pattern.start + pattern.step, pattern.start + pattern.step * 2];
  const correct = seq[seq.length - 1]! + pattern.step;
  return {
    kind: 'skip_count',
    prompt: `${seq.join(', ')}, □`,
    speechText: `What comes next in the pattern ${seq.join(', ')}?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genAddSub(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const max = band.id === 'youmi-l13' ? Math.min(20 + (ctx.level - 13) * 2, scaledCap(band, ctx.level, 'youmi')) : 20;
  if (Math.random() > 0.5) {
    const a = randInt(0, max);
    const b = randInt(0, max - a);
    const correct = a + b;
    return {
      kind: 'add_sub',
      prompt: `${a} + ${b} = ?`,
      speechText: `${a} plus ${b} equals what?`,
      correctAnswer: correct,
      choices: choices(correct, bubbleCount, band, ctx.level),
    };
  }
  const b = randInt(1, max);
  const a = randInt(b, max);
  const correct = a - b;
  return {
    kind: 'add_sub',
    prompt: `${a} − ${b} = ?`,
    speechText: `${a} minus ${b} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genMissing(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const cap = Math.min(20 + (ctx.level - 13) * 2, scaledCap(band, ctx.level, 'youmi'));
  const b = randInt(1, Math.min(9, cap));
  const correct = randInt(1, cap - b);
  const sum = correct + b;
  return {
    kind: 'missing_number',
    prompt: `□ + ${b} = ${sum}`,
    speechText: `Something plus ${b} equals ${sum}. What is the missing number?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genStory(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const a = randInt(1, 5);
  const b = randInt(1, 5);
  const correct = a + b;
  const thing = pick(['cats', 'birds', 'flowers', 'friends'] as const);
  return {
    kind: 'story_sum',
    prompt: `${a} ${thing}, ${b} more come. How many?`,
    speechText: `${a} ${thing}, and ${b} more come. How many altogether?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}

function genAddThree(
  band: CurriculumBand,
  ctx: QuestionContext,
  bubbleCount: number,
): Question {
  const a = randInt(1, 4);
  const b = randInt(1, 4);
  const c = randInt(1, 4);
  const correct = a + b + c;
  return {
    kind: 'add_three',
    prompt: `${a} + ${b} + ${c} = ?`,
    speechText: `${a} plus ${b} plus ${c} equals what?`,
    correctAnswer: correct,
    choices: choices(correct, bubbleCount, band, ctx.level),
  };
}