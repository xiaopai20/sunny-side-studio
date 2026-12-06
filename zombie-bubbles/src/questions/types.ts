export type QuestionKind =
  | 'count_dots'
  | 'add_small'
  | 'compare'
  | 'add_sub'
  | 'times_table'
  | 'missing_number';

export interface Question {
  kind: QuestionKind;
  prompt: string;
  speechText: string;
  correctAnswer: number;
  choices: number[];
  dotCount?: number;
}

export interface QuestionContext {
  level: number;
}