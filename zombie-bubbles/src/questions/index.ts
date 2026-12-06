import type { ProfileId } from '../assets/config';
import { generateEllieQuestion } from './ellie';
import type { Question, QuestionContext } from './types';
import { generateYoumiQuestion } from './youmi';

export type { Question, QuestionContext } from './types';

export {
  ELLIE_BANDS,
  YOUMI_BANDS,
  bandIndexForLevel,
  resolveBand,
} from './curriculum';
export { generateEllieKind } from './ellie';
export { generateYoumiKind } from './youmi';

export function generateQuestion(
  profile: ProfileId,
  ctx: QuestionContext,
): Question {
  const review = ctx.review ?? Math.random() < 0.25;
  const fullCtx = { ...ctx, review };
  if (profile === 'youmi') return generateYoumiQuestion(fullCtx);
  return generateEllieQuestion(fullCtx);
}