import type { PlayerRunState } from './types';

export interface AnswerOutcome {
  hearts: number;
  score: number;
  isGameOver: boolean;
}

/** Three total incorrect answers end the current run immediately. */
export function applyAnswerOutcome(
  current: Pick<PlayerRunState, 'hearts' | 'score'>,
  isCorrect: boolean
): AnswerOutcome {
  const hearts = isCorrect ? current.hearts : Math.max(0, current.hearts - 1);
  const score = isCorrect ? current.score + 1 : current.score;
  return {
    hearts,
    score,
    isGameOver: !isCorrect && hearts === 0,
  };
}
