export type QuestionKind =
  | 'count_dots'
  | 'add_small'
  | 'compare'
  | 'what_after'
  | 'subtract_dots'
  | 'before_after'
  | 'make_ten'
  | 'doubles'
  | 'skip_count'
  | 'add_sub'
  | 'missing_number'
  | 'story_sum'
  | 'add_three'
  | 'times_table'
  | 'divide_fact'
  | 'fraction_part'
  | 'mult_2digit'
  | 'word_problem';

export interface Question {
  kind: QuestionKind;
  prompt: string;
  speechText: string;
  correctAnswer: number;
  choices: number[];
  dotCount?: number;
  dotsRemoved?: number;
  dotLayout?: 'row' | 'tenframe';
}

export interface QuestionContext {
  level: number;
  /** One-shot easier band after 2 wrong answers in a row. */
  bandShift?: -1 | 0 | 1;
  /** ~25% review from an earlier band. */
  review?: boolean;
  /** Test hook: force a curriculum band id. */
  forceBandId?: string;
}