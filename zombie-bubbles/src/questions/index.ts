import type { ProfileId } from '../assets/config';
import { generateEllieQuestion } from './ellie';
import type { Question, QuestionContext } from './types';
import { generateYoumiQuestion } from './youmi';

export type { Question, QuestionContext } from './types';

export function generateQuestion(
  profile: ProfileId,
  ctx: QuestionContext,
): Question {
  if (profile === 'youmi') return generateYoumiQuestion(ctx);
  return generateEllieQuestion(ctx);
}