import type { Question, QuestionContext } from './types';
import { buildChoices, pick, plausibleDistractors, randInt } from './utils';

const kinds = ['add_sub', 'times_table', 'missing_number'] as const;

export function generateEllieQuestion(ctx: QuestionContext): Question {
  const kind = pick(kinds);
  const bubbleCount = randInt(3, 4);
  const cap = Math.min(100, 40 + ctx.level * 8);

  if (kind === 'add_sub') {
    const add = Math.random() > 0.4;
    if (add) {
      const a = randInt(0, cap);
      const b = randInt(0, Math.min(cap, 100 - a));
      const correct = a + b;
      return {
        kind: 'add_sub',
        prompt: `${a} + ${b} = ?`,
        speechText: `${a} plus ${b} equals what?`,
        correctAnswer: correct,
        choices: buildChoices(correct, bubbleCount, plausibleDistractors),
      };
    }
    const b = randInt(0, Math.min(cap, 50));
    const correct = randInt(0, cap);
    const a = correct + b;
    if (a > 100) {
      const a2 = randInt(b, 100);
      const correct2 = a2 - b;
      return {
        kind: 'add_sub',
        prompt: `${a2} − ${b} = ?`,
        speechText: `${a2} minus ${b} equals what?`,
        correctAnswer: correct2,
        choices: buildChoices(correct2, bubbleCount, plausibleDistractors),
      };
    }
    return {
      kind: 'add_sub',
      prompt: `${a} − ${b} = ?`,
      speechText: `${a} minus ${b} equals what?`,
      correctAnswer: correct,
      choices: buildChoices(correct, bubbleCount, plausibleDistractors),
    };
  }

  if (kind === 'times_table') {
    const table = pick([2, 5, 10] as const);
    const n = randInt(1, table === 10 ? 10 : 12);
    const correct = table * n;
    return {
      kind: 'times_table',
      prompt: `${table} × ${n} = ?`,
      speechText: `${table} times ${n} equals what?`,
      correctAnswer: correct,
      choices: buildChoices(correct, bubbleCount, (c, u) => {
        const alt = [c + table, c - table, c + 10, c - 10, c + 1, c - 1];
        return alt.filter((v) => v >= 0 && !u.has(v));
      }),
    };
  }

  const missingLeft = Math.random() > 0.5;
  if (missingLeft) {
    const b = randInt(1, 20);
    const correct = randInt(1, 30);
    const sum = correct + b;
    return {
      kind: 'missing_number',
      prompt: `□ + ${b} = ${sum}`,
      speechText: `Something plus ${b} equals ${sum}. What is the missing number?`,
      correctAnswer: correct,
      choices: buildChoices(correct, bubbleCount, plausibleDistractors),
    };
  }
  const a = randInt(5, 40);
  const correct = randInt(1, 25);
  const sum = a + correct;
  return {
    kind: 'missing_number',
    prompt: `${a} + □ = ${sum}`,
    speechText: `${a} plus something equals ${sum}. What is the missing number?`,
    correctAnswer: correct,
    choices: buildChoices(correct, bubbleCount, plausibleDistractors),
  };
}