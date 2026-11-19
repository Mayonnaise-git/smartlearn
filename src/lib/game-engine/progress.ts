import type { SavedRealmProgress } from './types';

export interface SaveRealmResultParams {
  profileId: string;
  scenarioId: string;
  correctCount: number;
  totalStages: number;
  relicName?: string;
}

export interface SaveRealmResultOutput {
  allProgress: Record<string, SavedRealmProgress>;
  updatedRecord: SavedRealmProgress;
  currentResult: {
    scorePercentage: number;
    xpEarned: number;
    stars: number;
    isFlawless: boolean;
    relicUnlocked: boolean;
    isNewPersonalBest: boolean;
  };
}

/** Scores are evidence from completed Adventure encounters only; XP is never converted into a score. */
export function normalizeBestScore(progress?: Partial<SavedRealmProgress> | null): number {
  const score = Number(progress?.bestScore);
  return Number.isFinite(score) && score >= 0 && score <= 100 ? Math.round(score) : 0;
}

/** Transparent score bands shared by every difficulty tier. */
export function starsForScore(scorePercentage: number): number {
  if (scorePercentage >= 90) return 3;
  if (scorePercentage >= 75) return 2;
  if (scorePercentage >= 60) return 1;
  return 0;
}

/** Ten XP per correct encounter. The stored reward is a personal-best total, not replay-farmable. */
export function xpForScore(correctCount: number, _totalStages: number): number {
  return Math.max(0, Math.floor(Number(correctCount) || 0)) * 10;
}

export function recordRealmCompletion({
  scenarioId,
  correctCount,
  totalStages,
  relicName,
  existingProgress = {},
}: SaveRealmResultParams & { existingProgress?: Record<string, SavedRealmProgress> }): SaveRealmResultOutput {
  const safeTotalStages = Math.max(0, Math.floor(Number(totalStages) || 0));
  const clampedCorrect = Math.max(0, Math.min(Math.floor(Number(correctCount) || 0), safeTotalStages));
  const scorePercentage = safeTotalStages > 0 ? Math.round((clampedCorrect / safeTotalStages) * 100) : 0;
  const previous = existingProgress[scenarioId];
  const previousBest = normalizeBestScore(previous);
  const previousXp = Math.max(0, Number(previous?.xp) || 0);
  const previousStars = Math.max(0, Math.min(3, Number(previous?.stars) || 0));
  const isFlawless = safeTotalStages > 0 && clampedCorrect === safeTotalStages;
  const stars = starsForScore(scorePercentage);
  const newBest = Math.max(previousBest, scorePercentage);
  const newBestXp = Math.max(previousXp, xpForScore(clampedCorrect, safeTotalStages));
  const xpEarned = Math.max(0, newBestXp - previousXp);
  const updatedRecord: SavedRealmProgress = {
    completed: true,
    bestScore: newBest,
    xp: newBestXp,
    stars: Math.max(previousStars, stars),
    relicUnlocked: Boolean(previous?.relicUnlocked) || stars === 3,
    relicName: (stars === 3 || previous?.relicUnlocked) ? (relicName || previous?.relicName) : previous?.relicName,
    attempts: Math.max(0, Number(previous?.attempts) || 0) + 1,
    lastPlayedAt: new Date().toISOString(),
  };
  return {
    allProgress: { ...existingProgress, [scenarioId]: updatedRecord },
    updatedRecord,
    currentResult: {
      scorePercentage,
      xpEarned,
      stars,
      isFlawless,
      relicUnlocked: updatedRecord.relicUnlocked,
      isNewPersonalBest: scorePercentage > previousBest,
    },
  };
}

/** Failed runs are recorded honestly for attempt/best-score history, but award no XP, stars, or relic. */
export function recordFailedRealmAttempt({
  scenarioId,
  correctCount,
  totalStages,
  existingProgress = {},
}: Pick<SaveRealmResultParams, 'scenarioId' | 'correctCount' | 'totalStages'> & {
  existingProgress?: Record<string, SavedRealmProgress>;
}): Record<string, SavedRealmProgress> {
  const previous = existingProgress[scenarioId];
  const updated: SavedRealmProgress = {
    completed: Boolean(previous?.completed),
    bestScore: normalizeBestScore(previous),
    xp: Math.max(0, Number(previous?.xp) || 0),
    stars: Math.max(0, Math.min(3, Number(previous?.stars) || 0)),
    relicUnlocked: Boolean(previous?.relicUnlocked),
    relicName: previous?.relicName,
    attempts: Math.max(0, Number(previous?.attempts) || 0) + 1,
    lastPlayedAt: new Date().toISOString(),
  };
  return { ...existingProgress, [scenarioId]: updated };
}
