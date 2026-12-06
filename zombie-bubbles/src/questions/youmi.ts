import type { Question, QuestionContext } from './types';
import { buildYoumiChoices, pick, randInt, shuffle } from './utils';

const kinds = ['count_dots', 'add_small', 'compare'] as const;

function countDotsQuestion(ctx: QuestionContext, bubbleCount: number): Question {
  const maxDots = ctx.level >= 3 ? 10 : ctx.level >= 2 ? 8 : 6;
  const dotCount = randInt(1, maxDots);
  return {
    kind: 'count_dots',
    prompt: 'How many dots?',
    speechText: 'How many dots do you see?',
    correctAnswer: dotCount,
    choices: buildYoumiChoices(dotCount, bubbleCount),
    dotCount,
  };
}

export function generateYoumiQuestion(ctx: QuestionContext): Question {
  const forced = sessionStorage.getItem('bzb-force-kind');
  if (forced === 'count_dots') {
    sessionStorage.removeItem('bzb-force-kind');
    return countDotsQuestion(ctx, randInt(3, 4));
  }
  const kind = pick(kinds);
  const bubbleCount = randInt(3, 4);

  if (kind === 'count_dots') {
    return countDotsQuestion(ctx, bubbleCount);
  }

  if (kind === 'add_small') {
    const a = randInt(0, 9);
    const b = randInt(0, 10 - a);
    const correct = a + b;
    return {
      kind: 'add_small',
      prompt: `${a} + ${b} = ?`,
      speechText: `${a} plus ${b} equals what?`,
      correctAnswer: correct,
      choices: buildYoumiChoices(correct, bubbleCount),
    };
  }

  const nums = new Set<number>();
  const compareCount = randInt(2, 3);
  while (nums.size < compareCount) {
    nums.add(randInt(1, 10));
  }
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