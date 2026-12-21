/**
 * SmartLearn Adaptive Competency & Mastery AI Engine
 *
 * Implements the four capstone panelist requirements deterministically and transparently:
 * 1. Determines student learning needs based on Program Competencies (PO1-PO5).
 * 2. Aligns every topic, game, and assessment to the PLMun CITCS syllabus (CLOs + Weeks/Terms).
 * 3. Prioritizes games and assessments to match the learning needs to be acquired at the active time window.
 * 4. Aligns the student's level of learning (Foundational -> Intermediate -> Advanced) to explicit mastery rules.
 */

import { CANONICAL_TOPICS } from '@/lib/constants';
import { normalizeBestScore } from '@/lib/game-engine/progress';
import type { GameDifficultyTier, SavedRealmProgress } from '@/lib/game-engine/types';
import type { TopicDifficultyRating } from '@/types';
import {
  ActiveSyllabusWindow,
  CANONICAL_SYLLABUS_ALIGNMENTS,
  DEFAULT_SYLLABUS_WINDOW,
  PROGRAM_COMPETENCIES,
  ProgramCompetency,
  RealmAccessMode,
  SyllabusTermPeriod,
  SyllabusTopicAlignment,
  evaluateRealmAccess,
  getTermOrder,
} from './syllabus';

export type MasteryLevel = 'novice' | 'developing' | 'proficient' | 'mastered';
export type TimeAlignmentStatus = 'current' | 'overdue' | 'upcoming';
export type CompetencyStatus = 'critical_gap' | 'needs_focus' | 'on_track' | 'mastered';

/**
 * Explicit Mastery Progression Rules (auditable for capstone defense):
 * - Easy (Foundational): Always unlocked as entry level.
 * - Intermediate (Need Practice): Unlocks when Easy is completed with >= 60% (1+ star) OR composite mastery >= 60%.
 * - Advanced (Confident): Unlocks when Intermediate is completed with >= 75% (2+ stars) OR composite mastery >= 80%.
 * - Mastered: Advanced completed with >= 90% (3 stars) OR composite mastery >= 85% with Advanced completed.
 */
export const MASTERY_RULES = {
  UNLOCK_INTERMEDIATE_SCORE: 60,
  UNLOCK_ADVANCED_SCORE: 75,
  MASTERY_SCORE_THRESHOLD: 85,
  ADVANCED_FLAWLESS_THRESHOLD: 90,
  COMPETENCY_CRITICAL_THRESHOLD: 50,
  COMPETENCY_TARGET_THRESHOLD: 75,
} as const;

export interface TopicAcademicScore {
  topicId: string;
  percentage: number; // 0-100
}

export interface TopicMasteryEvaluation {
  topicId: string;
  topicName: string;
  realmTitle: string;
  subjectCode: 'CP1' | 'DS' | 'DBM';
  alignment: SyllabusTopicAlignment;
  competencies: ProgramCompetency[];
  masteryScore: number; // 0-100 composite mastery
  masteryLevel: MasteryLevel;
  hasEvidence: boolean;
  tierScores: Record<GameDifficultyTier, number | null>;
  tierCompleted: Record<GameDifficultyTier, boolean>;
  unlockedTiers: GameDifficultyTier[];
  recommendedTier: GameDifficultyTier;
  nextUnlockRule: string | null;
  ruleRationale: string;
  timeStatus: TimeAlignmentStatus;
  priorityScore: number; // Higher = more urgent learning need right now
  isCurrentLearningNeed: boolean;
  isRealmOpen: boolean;
  accessMode: RealmAccessMode;
  lockReason: string | null;
}

export interface CompetencyMasterySummary {
  competency: ProgramCompetency;
  masteryScore: number;
  gapScore: number; // 100 - masteryScore
  status: CompetencyStatus;
  topicCount: number;
  masteredTopicCount: number;
  currentPeriodTopicIds: string[];
  weakestTopicId: string | null;
}

export interface StudentLearningNeedsReport {
  generatedAt: string;
  syllabusWindow: ActiveSyllabusWindow;
  overallMasteryScore: number;
  competencySummaries: CompetencyMasterySummary[];
  topicEvaluations: TopicMasteryEvaluation[];
  priorityLearningNeeds: TopicMasteryEvaluation[]; // Top urgent needs aligned to current time
  currentPeriodTopics: TopicMasteryEvaluation[];
  overdueTopics: TopicMasteryEvaluation[];
  upcomingTopics: TopicMasteryEvaluation[];
  aiSummary: string;
}

const TIER_TO_RATING_SUFFIX: Record<GameDifficultyTier, TopicDifficultyRating> = {
  easy: 'struggling',
  intermediate: 'moderate',
  advanced: 'confident',
};

const TIER_LABELS: Record<GameDifficultyTier, string> = {
  easy: 'Foundational (Easy)',
  intermediate: 'Intermediate (Need Practice)',
  advanced: 'Advanced (Confident)',
};

export function getTierLabel(tier: GameDifficultyTier): string {
  return TIER_LABELS[tier];
}

export function ratingForDifficultyTier(tier: GameDifficultyTier): TopicDifficultyRating {
  return TIER_TO_RATING_SUFFIX[tier];
}

export function difficultyTierForRating(rating?: TopicDifficultyRating | null): GameDifficultyTier {
  if (rating === 'confident') return 'advanced';
  if (rating === 'moderate') return 'intermediate';
  return 'easy';
}

/**
 * Looks up saved progress for a specific (topicId, difficultyTier) pair across both
 * new difficulty-keyed records (`topic__tier::rating`) and legacy scenario-only keys.
 */
function findTierProgress(
  topicId: string,
  tier: GameDifficultyTier,
  realmProgress: Record<string, SavedRealmProgress>
): SavedRealmProgress | null {
  const scenarioId = `${topicId}__${tier}`;
  const ratingSuffix = TIER_TO_RATING_SUFFIX[tier];
  const keyed = realmProgress[`${scenarioId}::${ratingSuffix}`];
  if (keyed) return keyed;

  // Check any key starting with `${scenarioId}::` or exact `${scenarioId}`
  if (realmProgress[scenarioId]) return realmProgress[scenarioId];
  const prefix = `${scenarioId}::`;
  for (const [key, value] of Object.entries(realmProgress)) {
    if (key.startsWith(prefix) && value) return value;
  }
  return null;
}

export function classifyTimeAlignment(
  alignment: SyllabusTopicAlignment,
  window: ActiveSyllabusWindow
): TimeAlignmentStatus {
  const activeWeek = Math.max(1, Math.min(18, Math.round(window.activeWeek || 1)));
  const topicTermOrder = getTermOrder(alignment.termPeriod);
  const activeTermOrder = getTermOrder(window.activeTerm);

  if (
    (activeWeek >= alignment.weekStart && activeWeek <= alignment.weekEnd) ||
    (alignment.termPeriod === window.activeTerm && activeWeek >= alignment.weekStart)
  ) {
    return 'current';
  }
  if (activeWeek > alignment.weekEnd || topicTermOrder < activeTermOrder) {
    return 'overdue';
  }
  return 'upcoming';
}

/**
 * Evaluates a single topic's mastery, unlocked learning levels, and time-aligned priority.
 */
export function evaluateTopicMastery(params: {
  topicId: string;
  realmProgress: Record<string, SavedRealmProgress>;
  selfRating?: TopicDifficultyRating;
  academicScores?: TopicAcademicScore[];
  syllabusWindow?: ActiveSyllabusWindow;
  alignments?: SyllabusTopicAlignment[];
  competencies?: ProgramCompetency[];
  entrancePassTiers?: GameDifficultyTier[];
}): TopicMasteryEvaluation | null {
  const {
    topicId,
    realmProgress,
    selfRating,
    academicScores = [],
    syllabusWindow = DEFAULT_SYLLABUS_WINDOW,
    alignments = CANONICAL_SYLLABUS_ALIGNMENTS,
    competencies = PROGRAM_COMPETENCIES,
    entrancePassTiers = [],
  } = params;

  const topic = CANONICAL_TOPICS.find((t) => t.id === topicId);
  const alignment = alignments.find((a) => a.topicId === topicId);
  if (!topic || !alignment) return null;

  const easyProg = findTierProgress(topicId, 'easy', realmProgress);
  const intProg = findTierProgress(topicId, 'intermediate', realmProgress);
  const advProg = findTierProgress(topicId, 'advanced', realmProgress);

  const easyScore = easyProg?.completed ? normalizeBestScore(easyProg) : null;
  const intScore = intProg?.completed ? normalizeBestScore(intProg) : null;
  const advScore = advProg?.completed ? normalizeBestScore(advProg) : null;

  const tierScores: Record<GameDifficultyTier, number | null> = {
    easy: easyScore,
    intermediate: intScore,
    advanced: advScore,
  };
  const tierCompleted: Record<GameDifficultyTier, boolean> = {
    easy: Boolean(easyProg?.completed),
    intermediate: Boolean(intProg?.completed),
    advanced: Boolean(advProg?.completed),
  };

  // Weighted mastery evidence:
  // - Easy mastery demonstrates up to 65% of full topic mastery
  // - Intermediate demonstrates up to 85%
  // - Advanced demonstrates up to 100%
  const evidenceScores: number[] = [];
  if (easyScore !== null) evidenceScores.push(Math.round(easyScore * 0.65));
  if (intScore !== null) evidenceScores.push(Math.round(intScore * 0.85));
  if (advScore !== null) evidenceScores.push(advScore);

  const matchingAcademic = academicScores.filter((s) => s.topicId === topicId);
  const academicAvg =
    matchingAcademic.length > 0
      ? Math.round(
          matchingAcademic.reduce((sum, s) => sum + Math.max(0, Math.min(100, s.percentage)), 0) /
            matchingAcademic.length
        )
      : null;

  const hasEvidence = evidenceScores.length > 0 || academicAvg !== null;

  let masteryScore = 0;
  if (evidenceScores.length > 0 && academicAvg !== null) {
    const adventureBest = Math.max(...evidenceScores);
    masteryScore = Math.round(adventureBest * 0.7 + academicAvg * 0.3);
  } else if (evidenceScores.length > 0) {
    masteryScore = Math.max(...evidenceScores);
  } else if (academicAvg !== null) {
    masteryScore = academicAvg;
  } else if (selfRating) {
    // Cold-start prior only (never unlocks higher tiers without performance evidence)
    masteryScore = selfRating === 'confident' ? 45 : selfRating === 'moderate' ? 30 : 15;
  }

  // ── Explicit Mastery Rules for Level Gating (+ Entrance Pass Bypass!) ─────
  const unlockedTiers: GameDifficultyTier[] = ['easy'];
  const entranceBypassIntermediate = entrancePassTiers.includes('intermediate');
  const entranceBypassAdvanced = entrancePassTiers.includes('advanced');

  const intermediateUnlocked =
    entranceBypassIntermediate ||
    (easyScore !== null && easyScore >= MASTERY_RULES.UNLOCK_INTERMEDIATE_SCORE) ||
    (academicAvg !== null && academicAvg >= MASTERY_RULES.UNLOCK_INTERMEDIATE_SCORE) ||
    intScore !== null ||
    advScore !== null;

  if (intermediateUnlocked) {
    unlockedTiers.push('intermediate');
  }

  const advancedUnlocked =
    entranceBypassAdvanced ||
    (intScore !== null && intScore >= MASTERY_RULES.UNLOCK_ADVANCED_SCORE) ||
    (academicAvg !== null && academicAvg >= MASTERY_RULES.UNLOCK_ADVANCED_SCORE && intermediateUnlocked) ||
    advScore !== null;

  if (advancedUnlocked) {
    unlockedTiers.push('advanced');
  }

  // ── Mastery Level Classification & Recommended Tier ────────────────────────
  let masteryLevel: MasteryLevel = 'novice';
  let recommendedTier: GameDifficultyTier = 'easy';
  let nextUnlockRule: string | null = null;
  let ruleRationale = '';

  const isMastered =
    (advScore !== null && advScore >= MASTERY_RULES.ADVANCED_FLAWLESS_THRESHOLD) ||
    (advScore !== null && masteryScore >= MASTERY_RULES.MASTERY_SCORE_THRESHOLD);

  if (isMastered) {
    masteryLevel = 'mastered';
    recommendedTier = 'advanced';
    nextUnlockRule = null;
    ruleRationale = `Mastery achieved (${masteryScore}%). Advanced tier cleared with ${advScore}%.`;
  } else if (advancedUnlocked) {
    masteryLevel = 'proficient';
    recommendedTier = 'advanced';
    nextUnlockRule = `Score ${MASTERY_RULES.ADVANCED_FLAWLESS_THRESHOLD}%+ on Advanced (or reach ${MASTERY_RULES.MASTERY_SCORE_THRESHOLD}% composite mastery) to master this competency.`;
    ruleRationale = `Intermediate cleared (${intScore ?? academicAvg}%). Rule unlocks Advanced level (10 encounters).`;
  } else if (intermediateUnlocked) {
    masteryLevel = 'developing';
    recommendedTier = 'intermediate';
    nextUnlockRule = `Score ${MASTERY_RULES.UNLOCK_ADVANCED_SCORE}%+ (2★) on Intermediate to unlock Advanced level.`;
    ruleRationale = `Foundational cleared (${easyScore ?? academicAvg}%). Rule promotes learner to Intermediate level (8 encounters).`;
  } else {
    masteryLevel = 'novice';
    recommendedTier = 'easy';
    nextUnlockRule = `Score ${MASTERY_RULES.UNLOCK_INTERMEDIATE_SCORE}%+ (1★) on Foundational (Easy) to unlock Intermediate level.`;
    ruleRationale = hasEvidence
      ? `Foundational mastery below ${MASTERY_RULES.UNLOCK_INTERMEDIATE_SCORE}% (${easyScore ?? masteryScore}%). Rule keeps learner at Foundational level (5 encounters) until mastered.`
      : `No mastery evidence recorded yet. Rule starts learner at Foundational level (5 encounters).`;
  }

  // ── Time Alignment, Realm Access Lock & Learning Need Priority ─────────────
  const timeStatus = classifyTimeAlignment(alignment, syllabusWindow);
  const access = evaluateRealmAccess(alignment, syllabusWindow);
  const gap = Math.max(0, alignment.targetMasteryScore - masteryScore);
  const isUnmastered = masteryScore < alignment.targetMasteryScore;

  // Priority formula:
  // - Locked realms get 0 priority so open current-period realms always lead
  // - Current-period unmastered topics get +100 base priority
  // - Overdue unmastered topics get +85 base priority (remediation)
  // - Upcoming (manually opened) topics get +25 base priority
  // - Plus competency gap magnitude (0-75)
  let priorityScore = 0;
  if (!access.isOpen) {
    priorityScore = 0;
  } else if (isUnmastered) {
    const timeWeight = timeStatus === 'current' ? 100 : timeStatus === 'overdue' ? 85 : 25;
    priorityScore = Math.round(timeWeight + gap);
  } else {
    priorityScore = timeStatus === 'current' ? 15 : 5;
  }

  const isCurrentLearningNeed =
    access.isOpen && isUnmastered && (timeStatus === 'current' || timeStatus === 'overdue');

  const topicCompetencies = alignment.competencyIds
    .map((id) => competencies.find((c) => c.id === id))
    .filter((c): c is ProgramCompetency => Boolean(c));

  return {
    topicId: topic.id,
    topicName: topic.name,
    realmTitle: topic.realm_title,
    subjectCode: alignment.subjectCode,
    alignment,
    competencies: topicCompetencies,
    masteryScore,
    masteryLevel,
    hasEvidence,
    tierScores,
    tierCompleted,
    unlockedTiers,
    recommendedTier,
    nextUnlockRule,
    ruleRationale,
    timeStatus,
    priorityScore,
    isCurrentLearningNeed,
    isRealmOpen: access.isOpen,
    accessMode: access.accessMode,
    lockReason: access.lockReason,
  };
}

/**
 * Generates the complete AI Learning Needs Report for a student across all subjects
 * (or filtered to a specific subject).
 */
export function buildStudentLearningNeedsReport(params: {
  realmProgress: Record<string, SavedRealmProgress>;
  selfRatings?: Record<string, TopicDifficultyRating>;
  academicScores?: TopicAcademicScore[];
  syllabusWindow?: ActiveSyllabusWindow;
  alignments?: SyllabusTopicAlignment[];
  competencies?: ProgramCompetency[];
  subjectFilter?: 'CP1' | 'DS' | 'DBM';
  entrancePassTiers?: GameDifficultyTier[];
  entrancePassTiersByTopic?: Record<string, GameDifficultyTier[]>;
}): StudentLearningNeedsReport {
  const {
    realmProgress,
    selfRatings = {},
    academicScores = [],
    syllabusWindow = DEFAULT_SYLLABUS_WINDOW,
    alignments = CANONICAL_SYLLABUS_ALIGNMENTS,
    competencies = PROGRAM_COMPETENCIES,
    subjectFilter,
    entrancePassTiers = [],
    entrancePassTiersByTopic,
  } = params;

  const targetTopics = CANONICAL_TOPICS.filter(
    (topic) => !subjectFilter || topic.subject_code === subjectFilter
  );

  const topicEvaluations = targetTopics
    .map((topic) =>
      evaluateTopicMastery({
        topicId: topic.id,
        realmProgress,
        selfRating: selfRatings[topic.id],
        academicScores,
        syllabusWindow,
        alignments,
        competencies,
        entrancePassTiers: entrancePassTiersByTopic?.[topic.id] ?? entrancePassTiers,
      })
    )
    .filter((item): item is TopicMasteryEvaluation => Boolean(item));

  // Roll up into Program Competency mastery summaries
  const competencySummaries: CompetencyMasterySummary[] = competencies.map((competency) => {
    const linked = topicEvaluations.filter((evalItem) =>
      evalItem.alignment.competencyIds.includes(competency.id)
    );
    const masteryScore =
      linked.length > 0
        ? Math.round(linked.reduce((sum, item) => sum + item.masteryScore, 0) / linked.length)
        : 0;
    const gapScore = Math.max(0, 100 - masteryScore);
    const masteredTopicCount = linked.filter((item) => item.masteryLevel === 'mastered').length;
    const currentPeriodTopicIds = linked
      .filter((item) => item.timeStatus === 'current')
      .map((item) => item.topicId);

    const weakest = [...linked].sort((a, b) => a.masteryScore - b.masteryScore)[0] ?? null;

    let status: CompetencyStatus = 'on_track';
    if (masteryScore >= MASTERY_RULES.MASTERY_SCORE_THRESHOLD) {
      status = 'mastered';
    } else if (masteryScore < MASTERY_RULES.COMPETENCY_CRITICAL_THRESHOLD) {
      status = 'critical_gap';
    } else if (masteryScore < MASTERY_RULES.COMPETENCY_TARGET_THRESHOLD) {
      status = 'needs_focus';
    }

    return {
      competency,
      masteryScore,
      gapScore,
      status,
      topicCount: linked.length,
      masteredTopicCount,
      currentPeriodTopicIds,
      weakestTopicId: weakest?.topicId ?? null,
    };
  });

  const overallMasteryScore =
    topicEvaluations.length > 0
      ? Math.round(
          topicEvaluations.reduce((sum, item) => sum + item.masteryScore, 0) /
            topicEvaluations.length
        )
      : 0;

  const sortedByNeed = [...topicEvaluations].sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
    return a.alignment.weekStart - b.alignment.weekStart;
  });

  const priorityLearningNeeds = sortedByNeed.filter((item) => item.isCurrentLearningNeed).slice(0, 5);
  const currentPeriodTopics = topicEvaluations.filter((item) => item.timeStatus === 'current');
  const overdueTopics = topicEvaluations.filter((item) => item.timeStatus === 'overdue');
  const upcomingTopics = topicEvaluations.filter((item) => item.timeStatus === 'upcoming');

  const topNeed = priorityLearningNeeds[0] ?? sortedByNeed[0];
  const weakestComp = [...competencySummaries].sort((a, b) => a.masteryScore - b.masteryScore)[0];

  const aiSummary = topNeed
    ? `For ${syllabusWindow.activeTerm.toUpperCase()} (Week ${syllabusWindow.activeWeek}), your top syllabus-aligned learning need is "${topNeed.topicName}" (${topNeed.subjectCode} · ${topNeed.alignment.cloCode}, ${topNeed.masteryScore}% mastery). Based on mastery rules, SmartLearn recommends starting at ${getTierLabel(topNeed.recommendedTier)}. Primary competency focus: ${weakestComp?.competency.code} (${weakestComp?.competency.title} — ${weakestComp?.masteryScore}% mastery).`
    : `All current ${syllabusWindow.activeTerm.toUpperCase()} (Week ${syllabusWindow.activeWeek}) syllabus competencies are on track with ${overallMasteryScore}% overall mastery.`;

  return {
    generatedAt: new Date().toISOString(),
    syllabusWindow,
    overallMasteryScore,
    competencySummaries,
    topicEvaluations,
    priorityLearningNeeds,
    currentPeriodTopics,
    overdueTopics,
    upcomingTopics,
    aiSummary,
  };
}
