'use client';

import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Gamepad2,
  Sparkles,
  ShieldAlert,
  Trophy,
  RotateCcw,
  BookOpen,
  Swords,
  Skull,
  CheckCircle2,
  Lock,
  Calendar,
  Brain,
  Flame,
  Sprout,
} from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { useAdventureFullscreen } from '@/contexts/AdventureFullscreenContext';
import { createClient } from '@/lib/supabase/client';
import { broadcastRealtimeEvent } from '@/lib/realtime';
import { GAME_SCENARIOS } from '@/lib/game-engine/scenarios';
import { CANONICAL_TOPICS, PILOT_SUBJECTS } from '@/lib/constants';
import { getExplorationMap } from '@/lib/game-engine/exploration-maps';
import {
  GameDifficultyTier,
  GameScenario,
  SavedRealmProgress,
  PlayerRunState,
} from '@/lib/game-engine/types';
import { recordRealmCompletion, recordFailedRealmAttempt, starsForScore, xpForScore } from '@/lib/game-engine/progress';
import { evaluateStageDecision } from '@/lib/game-engine/evaluate-stage';
import { applyAnswerOutcome } from '@/lib/game-engine/run-rules';
import {
  loadRealmProgressFromSupabase,
  calculateCanonicalAdventureXp,
  calculateCanonicalAdventureRelicCount,
  saveRealmProgressToSupabase,
} from '@/lib/game-engine/supabase-progress';
import {
  buildStudentLearningNeedsReport,
  getTierLabel,
  ratingForDifficultyTier,
  TopicAcademicScore,
} from '@/lib/ai/mastery-engine';
import {
  extractAcademicTopicScores,
  loadSyllabusConfig,
  LoadedSyllabusConfig,
} from '@/lib/ai/syllabus-service';
import { evaluateAndEmitRealTimePerformanceAlerts } from '@/lib/ai/monitoring-engine';
import { TERM_PERIOD_LABELS, resolveRealmTimerSeconds } from '@/lib/ai/syllabus';
import { fetchQuestsForSubject, fetchSubmissions } from '@/lib/data-service';
import { SyntaxValleyGame } from '@/components/game/SyntaxValleyGame';
import {
  LogicGateKeepGame,
  type LogicGateShiftMeta,
} from '@/components/game/LogicGateKeepGame';
import { LoopingLabyrinthGame } from '@/components/game/LoopingLabyrinthGame';
import { FunctionForgeGame } from '@/components/game/FunctionForgeGame';
import { ArrayApothecaryGame } from '@/components/game/ArrayApothecaryGame';
import { AzragothBossGame, type AzragothBossResult } from '@/components/game/AzragothBossGame';
import { recordLogicGateTelemetry } from '@/lib/game-engine/logic-gate-telemetry';
import { EntrancePassGame } from '@/components/game/EntrancePassGame';
import {
  Cp1TopicId,
  DEFAULT_ENTRANCE_PASS_MODES,
  EntrancePassResult,
  REALM_PROFESSORS,
  getEntrancePassAccessModes,
  loadStudentEntrancePassesByTopic,
} from '@/lib/game-engine/entrance-pass-bank';
import { RealmAccessMode } from '@/lib/ai/syllabus';
import { AdventureHUD } from '@/components/game/AdventureHUD';
import { GameWorldCanvas } from '@/components/game/GameWorldCanvas';
import { PlayableRPGRoom } from '@/components/game/PlayableRPGRoom';
import { CodeTerminal } from '@/components/game/CodeTerminal';
import { FeedbackDialog } from '@/components/game/FeedbackDialog';
import { RealmCompletionScreen } from '@/components/game/RealmCompletionScreen';
import { RealmCard, type RealmWorldMode } from '@/components/game/RealmCard';
import { StudyScrollModal } from '@/components/game/StudyScrollModal';
import { StudyHallView } from '@/components/game/StudyHallView';
import {
  StudyScrollMaterial,
  StudyTermPeriod,
  STUDY_TERM_META,
  isScrollVisibleToStudent,
  loadStudentReadScrollIds,
  loadStudyScrollMaterials,
  resolveScrollWeek,
  setStudentScrollRead,
} from '@/lib/study-scrolls';
import {
  PixelCharacter,
  CharacterConfig,
  DEFAULT_CHARACTER,
} from '@/components/character/PixelCharacter';
import { TopicDifficultyRating } from '@/types';

/**
 * The table's RLS policies require student_id = auth.uid().
 * Verify that the profile ID and the active Supabase session match before
 * loading or writing progress, so a profile/session mismatch is visible.
 */
async function assertAuthenticatedStudent(profileId: string): Promise<void> {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) {
    throw new Error(`Could not verify your Supabase session: ${error.message}`);
  }
  if (!user) {
    throw new Error('Your Supabase session has expired. Please sign in again.');
  }
  if (user.id !== profileId) {
    throw new Error(
      'Your SmartLearn profile does not match the signed-in Supabase account. Please sign out and sign in again.'
    );
  }
}

type DifficultyPreference = {
  topic_id: string;
  difficulty: TopicDifficultyRating;
};

function scenarioTierForRating(rating?: TopicDifficultyRating) {
  return rating === 'struggling'
    ? 'easy'
    : rating === 'moderate'
      ? 'intermediate'
      : rating === 'confident'
        ? 'advanced'
        : null;
}

/**
 * Keep mastery records independent for each self-selected difficulty.
 * Older records keyed only by scenario ID remain in Supabase as history,
 * but are not reused as proof that another difficulty has been completed.
 */
function getDifficultyProgressKey(scenarioId: string, difficulty?: TopicDifficultyRating): string {
  return `${scenarioId}::${difficulty || 'unrated'}`;
}

export default function GameRealmPage() {
  const { profile } = useProfile();
  const { setFullscreenGame } = useAdventureFullscreen();

  // Character appearance configuration from student profile
  const [characterConfig, setCharacterConfig] = useState<CharacterConfig>(DEFAULT_CHARACTER);
  const [characterReady, setCharacterReady] = useState(false);

  // Student's saved difficulty preferences (from My Topics self-assessment)
  const [topicPreferences, setTopicPreferences] = useState<Record<string, TopicDifficultyRating>>({});
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  // Realm progress is loaded from and saved directly to Supabase.
  const [realmProgress, setRealmProgress] = useState<Record<string, SavedRealmProgress>>({});
  const [loaded, setLoaded] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);

  // Syllabus & AI Mastery Engine state
  const [syllabusConfig, setSyllabusConfig] = useState<LoadedSyllabusConfig | null>(null);
  const [academicScores, setAcademicScores] = useState<TopicAcademicScore[]>([]);
  const [selectedTierByTopic, setSelectedTierByTopic] = useState<Record<string, GameDifficultyTier>>({});
  const [bossFightMode, setBossFightMode] = useState(false);
  const [bossFightNotice, setBossFightNotice] = useState(false);

  // Global Realm World Mode: Auto -> Cursed (Red) -> Purified (Emerald Green) -> ??? (Purple Sealed)
  const [realmWorldMode, setRealmWorldMode] = useState<RealmWorldMode>('auto');
  useEffect(() => {
    try {
      const savedMode = window.localStorage.getItem('smartlearn_realm_world_mode');
      if (
        savedMode === 'auto' ||
        savedMode === 'cursed' ||
        savedMode === 'purified' ||
        savedMode === 'mystery'
      ) {
        setRealmWorldMode(savedMode);
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const cycleRealmWorldMode = useCallback(() => {
    setRealmWorldMode((prev) => {
      const order: RealmWorldMode[] = ['auto', 'cursed', 'purified', 'mystery'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      try {
        window.localStorage.setItem('smartlearn_realm_world_mode', next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  // Adventure Mode is organized by the three predefined learning subjects.
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<string>('CP1');
  useEffect(() => {
    const requestedSubject = new URLSearchParams(window.location.search).get('subject');
    if (requestedSubject && PILOT_SUBJECTS.some((subject) => subject.code === requestedSubject)) {
      setSelectedSubjectCode(requestedSubject);
    }
  }, []);

  // Active game session state (null = viewing realm selection)
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [activeEntrancePass, setActiveEntrancePass] = useState<{
    topicId: Cp1TopicId;
    realmTitle: string;
    cloCode: string;
  } | null>(null);
  const [activeBossFight, setActiveBossFight] = useState(false);
  const [bossRecord, setBossRecord] = useState<{
    conquered: boolean;
    bestScore: number;
    bestStreak: number;
    attempts: number;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const storageKey = `smartlearn_boss_azragoth_record_v1_${profile?.id || 'guest'}`;
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        setBossRecord(JSON.parse(raw));
      }
    } catch {
      // Ignore storage read errors
    }
  }, [profile?.id]);

  const handleBossComplete = useCallback(
    (result: AzragothBossResult) => {
      setBossRecord((prev) => {
        const next = {
          conquered: Boolean(prev?.conquered || result.defeatedBoss),
          bestScore: Math.max(prev?.bestScore ?? 0, result.score),
          bestStreak: Math.max(prev?.bestStreak ?? 0, result.bestStreak),
          attempts: (prev?.attempts ?? 0) + 1,
        };
        try {
          const storageKey = `smartlearn_boss_azragoth_record_v1_${profile?.id || 'guest'}`;
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage write errors
        }
        return next;
      });
    },
    [profile?.id]
  );
  const [entrancePassByTopic, setEntrancePassByTopic] = useState<Record<string, EntrancePassResult>>({});
  const [entrancePassModes, setEntrancePassModes] = useState<Record<Cp1TopicId, RealmAccessMode>>(
    DEFAULT_ENTRANCE_PASS_MODES
  );
  const [entrancePassLoaded, setEntrancePassLoaded] = useState(false);

  // Study Scroll (Professor-posted modules & built-in CP1 reference per realm)
  const [studyMaterials, setStudyMaterials] = useState<StudyScrollMaterial[]>([]);
  const [readScrollIds, setReadScrollIds] = useState<Set<string>>(new Set());
  const [activeStudyScroll, setActiveStudyScroll] = useState<{
    topicId: string;
    realmName: string;
    topicName: string;
    scenarioId: string;
    canEnter: boolean;
    aiFocusNote?: string | null;
    initialTermFilter?: 'all' | StudyTermPeriod;
    initialStatusFilter?: 'all' | 'this-week' | 'past' | 'unread' | 'completed';
  } | null>(null);

  useEffect(() => {
    let active = true;
    loadStudyScrollMaterials({ publishedOnly: true }).then((items) => {
      if (active) setStudyMaterials(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!profile?.id) return;
    loadStudentReadScrollIds(profile.id).then((ids) => {
      if (active) setReadScrollIds(ids);
    });
    return () => {
      active = false;
    };
  }, [profile?.id]);

  const handleToggleScrollRead = useCallback(
    async (scrollId: string, nextRead: boolean) => {
      setReadScrollIds((prev) => {
        const next = new Set(prev);
        if (nextRead) next.add(scrollId);
        else next.delete(scrollId);
        return next;
      });
      if (profile?.id) {
        await setStudentScrollRead(profile.id, scrollId, nextRead);
      }
    },
    [profile?.id]
  );

  // The player must physically reach and interact with the scene gate before the learning encounter appears.
  const [hasReachedGate, setHasReachedGate] = useState(false);

  // Synchronous guard prevents rapid repeated clicks from resolving one encounter more than once.
  const resolvingEncounterRef = useRef(false);

  // Current run state inside a chosen realm
  const [runState, setRunState] = useState<PlayerRunState>({
    scenarioId: '',
    currentStageIndex: 0,
    hearts: 3,
    score: 0,
    selectedOptionId: null,
    isChecked: false,
    isSimulating: false,
    simulationStep: 0,
    activeFeedback: null,
    stageCompleted: false,
    isGameOver: false,
    isFinished: false,
  });

  // Completion metrics for current run
  const [completionResult, setCompletionResult] = useState<{
    scorePercentage: number;
    xpEarned: number;
    stars: number;
    isFlawless: boolean;
    relicUnlocked: boolean;
    isSaved: boolean;
  } | null>(null);

  // ── 1. Parse student's custom avatar from profile + verify latest from Supabase ──
  useEffect(() => {
    if (!profile) {
      setCharacterReady(false);
      return;
    }

    const applyAvatarUrl = (avatarUrl?: string | null) => {
      if (avatarUrl?.startsWith('character:')) {
        try {
          const parsed = JSON.parse(avatarUrl.replace('character:', ''));
          setCharacterConfig({ ...DEFAULT_CHARACTER, ...parsed });
        } catch {
          setCharacterConfig(DEFAULT_CHARACTER);
        }
      } else {
        setCharacterConfig(DEFAULT_CHARACTER);
      }
      setCharacterReady(true);
    };

    // Apply immediately from cached profile
    applyAvatarUrl(profile.avatar_url);

    // Also re-sync directly from Supabase so any recent Character Customization change is always reflected!
    let cancelled = false;
    const supabase = createClient();
    void supabase
      .from('profiles')
      .select('avatar_url')
      .eq('id', profile.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data?.avatar_url) {
          applyAvatarUrl(data.avatar_url);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [profile?.id, profile?.avatar_url]);

  // ── 2. Load student topic difficulty preferences from Supabase ────────────
  const loadPreferences = useCallback(async () => {
    if (!profile?.id) {
      setPreferencesLoaded(false);
      return;
    }
    setPreferencesLoaded(false);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('student_topic_difficulties')
        .select('topic_id, difficulty')
        .eq('student_id', profile.id);

      if (!error && data) {
        const prefMap: Record<string, TopicDifficultyRating> = {};
        data.forEach((row: { topic_id: string; difficulty: TopicDifficultyRating }) => {
          prefMap[row.topic_id] = row.difficulty;
        });
        setTopicPreferences(prefMap);
      }
    } catch (err) {
      console.warn('Could not load student topic difficulties:', err);
    } finally {
      setPreferencesLoaded(true);
    }
  }, [profile?.id]);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  // ── 3. Load saved realm progress directly from Supabase ───────────────────
  useEffect(() => {
    let cancelled = false;

    const loadProgress = async () => {
      if (!profile?.id) {
        setRealmProgress({});
        setLoaded(false);
        return;
      }

      setLoaded(false);
      setProgressError(null);

      try {
        await assertAuthenticatedStudent(profile.id);
        const [progress, loadedSyllabus, quests, subs, epByTopic, epMode] = await Promise.all([
          loadRealmProgressFromSupabase(profile.id),
          loadSyllabusConfig(),
          fetchQuestsForSubject().catch(() => []),
          fetchSubmissions(undefined, profile.id).catch(() => []),
          loadStudentEntrancePassesByTopic(profile.id).catch(() => ({})),
          getEntrancePassAccessModes().catch(() => ({ ...DEFAULT_ENTRANCE_PASS_MODES })),
        ]);
        if (!cancelled) {
          setRealmProgress(progress);
          setSyllabusConfig(loadedSyllabus);
          setAcademicScores(extractAcademicTopicScores(subs, quests));
          setEntrancePassByTopic(epByTopic);
          setEntrancePassModes(epMode);
          setEntrancePassLoaded(true);
        }
      } catch (error) {
        console.error('Could not load Adventure Mode progress:', error);
        if (!cancelled) {
          setRealmProgress({});
          setProgressError(
            error instanceof Error
              ? error.message
              : 'Could not load Adventure Mode progress from Supabase.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
          setEntrancePassLoaded(true);
        }
      }
    };

    void loadProgress();
    return () => {
      cancelled = true;
    };
  }, [profile?.id]);

  // Active scenario reference
  const activeScenario = useMemo(
    () => GAME_SCENARIOS.find((s) => s.id === activeScenarioId) || null,
    [activeScenarioId]
  );

  const currentStage = useMemo(() => {
    if (!activeScenario) return null;
    return activeScenario.stages[runState.currentStageIndex] || null;
  }, [activeScenario, runState.currentStageIndex]);

  // ── Total Aggregate Practice XP & Relics ──────────────────────────────────
  const totalPracticeXp = useMemo(() => {
    return calculateCanonicalAdventureXp(realmProgress);
  }, [realmProgress]);

  const unlockedRelicsCount = useMemo(
    () => calculateCanonicalAdventureRelicCount(realmProgress, GAME_SCENARIOS),
    [realmProgress]
  );

  // ── AI Mastery & Syllabus-Aligned Learning Needs Report (+ Per-Realm Entrance Pass Tier Bypass!) ──
  const entrancePassTiersByTopic = useMemo(() => {
    const map: Record<string, GameDifficultyTier[]> = {};
    Object.entries(entrancePassByTopic).forEach(([tId, res]) => {
      map[tId] = res.unlockedTiers;
    });
    return map;
  }, [entrancePassByTopic]);

  const learningNeedsReport = useMemo(() => {
    return buildStudentLearningNeedsReport({
      realmProgress,
      selfRatings: topicPreferences,
      academicScores,
      syllabusWindow: syllabusConfig?.window,
      alignments: syllabusConfig?.alignments,
      competencies: syllabusConfig?.competencies,
      entrancePassTiersByTopic,
    });
  }, [realmProgress, topicPreferences, academicScores, syllabusConfig, entrancePassTiersByTopic]);

  const topicEvaluationMap = useMemo(() => {
    const map = new Map<string, (typeof learningNeedsReport.topicEvaluations)[number]>();
    learningNeedsReport.topicEvaluations.forEach((item) => map.set(item.topicId, item));
    return map;
  }, [learningNeedsReport]);

  // Keep subject realms in their designated chronological syllabus slots (Week 1 -> Week 18).
  const subjectTopicCards = useMemo(() => {
    const evaluations = learningNeedsReport.topicEvaluations
      .filter((item) => item.subjectCode === selectedSubjectCode)
      .sort((a, b) => a.alignment.weekStart - b.alignment.weekStart);

    return evaluations
      .map((evaluation) => {
        const chosenTier = selectedTierByTopic[evaluation.topicId];
        let activeTier: GameDifficultyTier =
          chosenTier && evaluation.unlockedTiers.includes(chosenTier)
            ? chosenTier
            : evaluation.recommendedTier;

        // In Purified mode, if the default tier isn't completed yet, prefer the highest completed tier.
        // In Cursed mode, allow playing ANY unlocked tier (even if not yet completed/purified).
        if (
          realmWorldMode === 'purified' &&
          !evaluation.tierCompleted[activeTier]
        ) {
          const completedOrder: GameDifficultyTier[] = ['advanced', 'intermediate', 'easy'];
          const highestCompleted = completedOrder.find((t) => evaluation.tierCompleted[t]);
          if (highestCompleted) {
            activeTier = highestCompleted;
          }
        }

        const scenario = GAME_SCENARIOS.find(
          (item) => item.topicId === evaluation.topicId && item.difficultyTier === activeTier
        );
        return scenario ? { evaluation, activeTier, scenario } : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [learningNeedsReport, selectedSubjectCode, selectedTierByTopic, realmWorldMode]);

  const displayedScenarios = useMemo(
    () => subjectTopicCards.map((card) => card.scenario),
    [subjectTopicCards]
  );

  const selectedSubject = PILOT_SUBJECTS.find((subject) => subject.code === selectedSubjectCode);

  // ── Launch a Realm (enforcing syllabus access + mastery-gated tier rules) ──
  const startRealm = (scenarioId: string) => {
    if (!loaded) return;
    const scenario = GAME_SCENARIOS.find((s) => s.id === scenarioId);
    if (scenario) {
      const evalItem = topicEvaluationMap.get(scenario.topicId);
      if (evalItem && !evalItem.isRealmOpen) {
        setProgressError(
          `Realm Locked: ${evalItem.realmTitle} is currently closed. ${evalItem.lockReason || 'Wait for the scheduled syllabus week or for your professor to open it.'}`
        );
        return;
      }
      if (evalItem && !evalItem.unlockedTiers.includes(scenario.difficultyTier)) {
        setProgressError(
          `Mastery Rule: ${getTierLabel(scenario.difficultyTier)} is locked for ${evalItem.topicName}. ${evalItem.nextUnlockRule || 'Complete the preceding difficulty tier first.'}`
        );
        return;
      }
    }
    setProgressError(null);
    resolvingEncounterRef.current = false;
    setActiveScenarioId(scenarioId);
    setHasReachedGate(false);
    setCompletionResult(null);
    setRunState({
      scenarioId,
      currentStageIndex: 0,
      hearts: 3,
      score: 0,
      selectedOptionId: null,
      isChecked: false,
      isSimulating: false,
      simulationStep: 0,
      activeFeedback: null,
      stageCompleted: false,
      isGameOver: false,
      isFinished: false,
    });
  };

  // Allow the Student Dashboard AI Panel and Progress Map to deep-link to an unlocked realm.
  const requestedScenarioHandled = useRef(false);
  useEffect(() => {
    if (requestedScenarioHandled.current || !loaded || !preferencesLoaded) return;
    const requestedScenarioId = new URLSearchParams(window.location.search).get('scenario');
    if (!requestedScenarioId) return;
    const requestedScenario = GAME_SCENARIOS.find((scenario) => scenario.id === requestedScenarioId);
    if (requestedScenario) {
      const evalItem = topicEvaluationMap.get(requestedScenario.topicId);
      if (!evalItem || (evalItem.isRealmOpen && evalItem.unlockedTiers.includes(requestedScenario.difficultyTier))) {
        requestedScenarioHandled.current = true;
        startRealm(requestedScenario.id);
      }
    }
  }, [loaded, preferencesLoaded, topicEvaluationMap]);


  // ── Select an Option in Current Stage ─────────────────────────────────────
  const handleSelectOption = (optionId: string) => {
    if (runState.isChecked || runState.isSimulating) return;
    setRunState((prev) => ({
      ...prev,
      selectedOptionId: optionId,
    }));
  };

  // ── Execute Decision (run a visible, step-by-step simulation) ─────────────
  const handleExecuteDecision = async () => {
    if (
      !currentStage ||
      !runState.selectedOptionId ||
      runState.isChecked ||
      runState.isSimulating ||
      runState.isGameOver ||
      resolvingEncounterRef.current
    ) return;

    resolvingEncounterRef.current = true;
    const selectedOptionId = runState.selectedOptionId;
    const decision = evaluateStageDecision(currentStage, selectedOptionId);
    if (!decision) return;

    const { isCorrect, title: outcomeTitle, feedback: feedbackText, explanation: explanationText, trace: stepTrace } = decision;
    const env = currentStage.environment;

    // Loop challenges use their authored iteration trace. Other mechanics use
    // three consistent simulation phases: evaluate, resolve, and apply outcome.
    const simulationLength =
      stepTrace?.length
        ? stepTrace.length
        : 3;

    setRunState((prev) => ({
      ...prev,
      isSimulating: true,
      simulationStep: 0,
    }));

    for (let step = 1; step <= simulationLength; step += 1) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 520));
      setRunState((prev) => ({
        ...prev,
        isSimulating: true,
        simulationStep: step,
      }));
    }

    // Reveal the outcome only after the simulation sequence has finished.
    const outcome = applyAnswerOutcome(runState, isCorrect);
    const heartsAfterDecision = outcome.hearts;
    const scoreAfterDecision = outcome.score;
    const isOutOfHearts = outcome.isGameOver;

    setRunState((prev) => ({
      ...prev,
      isSimulating: false,
      isChecked: true,
      stageCompleted: true,
      score: scoreAfterDecision,
      hearts: heartsAfterDecision,
      isGameOver: isOutOfHearts,
      activeFeedback: {
        isCorrect,
        title: outcomeTitle,
        feedback: feedbackText,
        explanation: explanationText,
        trace: stepTrace,
      },
    }));

    // Keep the synchronous lock until the student advances, restarts, or exits.

    // A failed attempt is retained as attempt history, but earns no XP/stars/relic.
    if (isOutOfHearts && profile?.id && activeScenario) {
      const progressKey = getDifficultyProgressKey(
        activeScenario.id,
        ratingForDifficultyTier(activeScenario.difficultyTier)
      );
      const nextProgress = recordFailedRealmAttempt({
        scenarioId: progressKey,
        correctCount: scoreAfterDecision,
        totalStages: activeScenario.stages.length,
        existingProgress: realmProgress,
      });
      try {
        await assertAuthenticatedStudent(profile.id);
        await saveRealmProgressToSupabase(
          profile.id,
          progressKey,
          nextProgress[progressKey]
        );
        setRealmProgress(nextProgress);
      } catch (error) {
        console.error('Could not save failed Adventure Mode attempt:', error);
        setProgressError(error instanceof Error ? error.message : 'Failed attempt history could not be saved.');
      }
    }
  };

  // ── Advance to Next Stage or Finish Realm ─────────────────────────────────
  const handleNextStage = async () => {
    if (!activeScenario || runState.isGameOver) return;

    const nextIndex = runState.currentStageIndex + 1;
    const isLastStage = nextIndex >= activeScenario.stages.length;

    if (!isLastStage) {
      setHasReachedGate(false);
      setRunState((prev) => ({
        ...prev,
        currentStageIndex: nextIndex,
        selectedOptionId: null,
        isChecked: false,
        isSimulating: false,
        simulationStep: 0,
        activeFeedback: null,
        stageCompleted: false,
      }));
      resolvingEncounterRef.current = false;
    } else {
      // Realm is completed!
      // Final score is runState.score
      const finalScore = runState.score;
      const totalStages = activeScenario.stages.length;

      if (profile?.id) {
        const scenarioProgressKey = getDifficultyProgressKey(
          activeScenario.id,
          ratingForDifficultyTier(activeScenario.difficultyTier)
        );
        const { updatedRecord, currentResult } = recordRealmCompletion({
          profileId: profile.id,
          scenarioId: scenarioProgressKey,
          correctCount: finalScore,
          totalStages,
          relicName: activeScenario.relicReward?.name,
          existingProgress: realmProgress,
        });

        // Persist to Supabase before showing the updated realm as saved.
        try {
          setProgressError(null);
          await assertAuthenticatedStudent(profile.id);
          await saveRealmProgressToSupabase(
            profile.id,
            scenarioProgressKey,
            updatedRecord
          );
          broadcastRealtimeEvent('ADVENTURE_PROGRESS_UPDATED', { student_id: profile.id, xpEarned: updatedRecord.xp });

          // Confirm the write by reading the row back from Supabase.
          const confirmedProgress = await loadRealmProgressFromSupabase(profile.id);
          if (!confirmedProgress[scenarioProgressKey]) {
            throw new Error(
              'Supabase accepted the save request, but the completed realm could not be read back. Check the student_realm_progress RLS policies.'
            );
          }

          setRealmProgress(confirmedProgress);
          setCompletionResult({ ...currentResult, isSaved: true });
        } catch (error) {
          console.error('Could not save Adventure Mode progress:', error);
          setProgressError(
            error instanceof Error
              ? error.message
              : 'Your result could not be saved to Supabase. Please try again.'
          );
          // Keep the result visible, but do not claim it was saved.
          setCompletionResult({ ...currentResult, isSaved: false });
        }
      } else {
        // No authenticated profile means this result cannot be persisted.
        // The UI may show the run result, but it must not be counted as saved progress.
        const scorePercentage = totalStages > 0 ? Math.round((finalScore / totalStages) * 100) : 0;
        const xpEarned = xpForScore(finalScore, totalStages);
        const stars = starsForScore(scorePercentage);
        setCompletionResult({
          scorePercentage,
          xpEarned,
          stars,
          isFlawless: finalScore === totalStages,
          relicUnlocked: finalScore === totalStages,
          isSaved: false,
        });
      }

      setRunState((prev) => ({
        ...prev,
        isFinished: true,
      }));
    }
  };

  // ── Syntax Valley Custom Game Completion & Failure Handlers ───────────────
  const handleCustomRealmComplete = async (
    correctCount: number,
    totalEncounters: number,
    meta?: LogicGateShiftMeta
  ) => {
    if (!activeScenario) return;
    if (profile?.id && meta) {
      recordLogicGateTelemetry(profile.id, meta);
    }
    if (profile?.id) {
      const scenarioProgressKey = getDifficultyProgressKey(
        activeScenario.id,
        ratingForDifficultyTier(activeScenario.difficultyTier)
      );
      const { updatedRecord, currentResult } = recordRealmCompletion({
        profileId: profile.id,
        scenarioId: scenarioProgressKey,
        correctCount,
        totalStages: totalEncounters,
        relicName: activeScenario.relicReward?.name,
        existingProgress: realmProgress,
      });

      try {
        setProgressError(null);
        await assertAuthenticatedStudent(profile.id);
        await saveRealmProgressToSupabase(profile.id, scenarioProgressKey, updatedRecord);
        broadcastRealtimeEvent('ADVENTURE_PROGRESS_UPDATED', {
          student_id: profile.id,
          xpEarned: updatedRecord.xp,
        });
        const confirmedProgress = await loadRealmProgressFromSupabase(profile.id);
        setRealmProgress(confirmedProgress);
        setCompletionResult({ ...currentResult, isSaved: Boolean(confirmedProgress[scenarioProgressKey]) });
        const unlockedForAlert: GameDifficultyTier[] =
          currentResult.scorePercentage >= 75
            ? ['easy', 'intermediate', 'advanced']
            : currentResult.scorePercentage >= 60
              ? ['easy', 'intermediate']
              : ['easy'];
        void evaluateAndEmitRealTimePerformanceAlerts({
          studentId: profile.id,
          studentName: profile.display_name || profile.email || 'CITCS Student',
          topicId: activeScenario.id,
          topicName: activeScenario.title,
          scorePercent: currentResult.scorePercentage,
          attempts: updatedRecord.attempts || 1,
          unlockedTiers: unlockedForAlert,
          source: 'adventure',
        });
      } catch (error) {
        console.error('Could not save Syntax Valley progress:', error);
        setProgressError(
          error instanceof Error ? error.message : 'Your result could not be saved to Supabase.'
        );
        setCompletionResult({ ...currentResult, isSaved: false });
      }
    } else {
      const scorePercentage = totalEncounters > 0 ? Math.round((correctCount / totalEncounters) * 100) : 0;
      const xpEarned = xpForScore(correctCount, totalEncounters);
      const stars = starsForScore(scorePercentage);
      setCompletionResult({
        scorePercentage,
        xpEarned,
        stars,
        isFlawless: correctCount === totalEncounters,
        relicUnlocked: stars === 3,
        isSaved: false,
      });
    }

    setRunState((prev) => ({
      ...prev,
      score: correctCount,
      isFinished: true,
    }));
  };

  const handleCustomRealmFailed = async (
    correctCount: number,
    totalEncounters: number,
    _reason?: 'hearts' | 'timeout' | 'anticheat',
    meta?: LogicGateShiftMeta
  ) => {
    if (!activeScenario || !profile?.id) return;
    if (meta) {
      recordLogicGateTelemetry(profile.id, meta);
    }
    const progressKey = getDifficultyProgressKey(
      activeScenario.id,
      ratingForDifficultyTier(activeScenario.difficultyTier)
    );
    const nextProgress = recordFailedRealmAttempt({
      scenarioId: progressKey,
      correctCount,
      totalStages: totalEncounters,
      existingProgress: realmProgress,
    });
    try {
      await assertAuthenticatedStudent(profile.id);
      await saveRealmProgressToSupabase(profile.id, progressKey, nextProgress[progressKey]);
      setRealmProgress(nextProgress);
      const failPct =
        totalEncounters > 0 ? Math.round((correctCount / totalEncounters) * 100) : 0;
      void evaluateAndEmitRealTimePerformanceAlerts({
        studentId: profile.id,
        studentName: profile.display_name || profile.email || 'CITCS Student',
        topicId: activeScenario.id,
        topicName: activeScenario.title,
        scorePercent: failPct,
        attempts: nextProgress[progressKey]?.attempts || 1,
        unlockedTiers: ['easy'],
        source: 'adventure',
      });
    } catch (error) {
      console.error('Could not save failed Syntax Valley attempt:', error);
    }
  };

  // ── Restart Current Realm ─────────────────────────────────────────────────
  const handleRestart = () => {
    resolvingEncounterRef.current = false;
    if (activeScenarioId) {
      startRealm(activeScenarioId);
    }
  };

  // ── Exit to Realm Selection Screen ────────────────────────────────────────
  const handleExitToHub = async () => {
    setActiveScenarioId(null);
    setCompletionResult(null);
    if (profile?.id) {
      try {
        await assertAuthenticatedStudent(profile.id);
        const progress = await loadRealmProgressFromSupabase(profile.id);
        setRealmProgress(progress);
        setProgressError(null);
      } catch (error) {
        console.error('Could not refresh Adventure Mode progress:', error);
        setProgressError(
          error instanceof Error
            ? error.message
            : 'Could not refresh Adventure Mode progress from Supabase.'
        );
      }
    }
  };

  const isGameActive = Boolean(activeScenario || activeEntrancePass || activeBossFight);

  useEffect(() => {
    setFullscreenGame(isGameActive);
    return () => setFullscreenGame(false);
  }, [isGameActive, setFullscreenGame]);

  return (
    <div
      className={
        isGameActive
          ? 'flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden text-emerald-50'
          : 'mx-auto max-w-6xl space-y-6 text-emerald-50'
      }
    >
      {/* ── TOP NAVIGATION LINK (hidden during full-viewport gameplay) ── */}
      {!isGameActive && (
        <div className="flex items-center justify-between">
          <Link
            href="/student"
            className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300 hover:text-amber-300 transition"
          >
            <ArrowLeft size={15} />
            <span>Back to Student Hub</span>
          </Link>

          <div className="flex items-center gap-2 text-[10px] text-emerald-200/60 font-mono">
            <span>Optional Practice Mode</span>
            <span>&middot;</span>
            <span>Independent of Course Grades</span>
          </div>
        </div>
      )}

      {progressError && (
        <div role="alert" className="border border-red-700 bg-red-950/70 px-4 py-3 text-xs text-red-200">
          <strong>Adventure progress sync issue:</strong> {progressError}
        </div>
      )}

      {!loaded && profile?.id && (
        <div className="border border-emerald-800 bg-[#0d2218] px-4 py-3 text-xs text-emerald-200">
          Loading your saved Adventure Mode progress from Supabase...
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* VIEW A: REALM SELECTION HUB                                         */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeBossFight ? (
        <AzragothBossGame
          characterConfig={characterConfig}
          characterReady={characterReady}
          studentName={profile?.display_name || 'Adventurer'}
          onComplete={handleBossComplete}
          onExit={() => setActiveBossFight(false)}
        />
      ) : activeEntrancePass && profile?.id ? (
        /* ─────────────────────────────────────────────────────────────────── */
        /* VIEW A-0: PER-REALM ENTRANCE PASS (10-ITEM MEDIEVAL WIZARD EXAM)    */
        /* ─────────────────────────────────────────────────────────────────── */
        <div className="flex-1 min-h-0 overflow-y-auto">
          <EntrancePassGame
            studentId={profile.id}
            studentName={profile.display_name || 'Student'}
            topicId={activeEntrancePass.topicId}
            realmTitle={activeEntrancePass.realmTitle}
            cloCode={activeEntrancePass.cloCode}
            onComplete={(result) => {
              setEntrancePassByTopic((prev) => ({ ...prev, [result.topicId]: result }));
              setActiveEntrancePass(null);
            }}
            onExit={() => setActiveEntrancePass(null)}
          />
        </div>
      ) : !activeScenario ? (
        <>
          {/* Main Hero Header */}
          <header className="relative overflow-hidden border-2 border-amber-600 bg-gradient-to-br from-[#2a170b] via-[#14261d] to-[#081710] p-6 sm:p-8 shadow-[0_8px_0_#050b07]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-amber-300">
                  <Gamepad2 size={20} />
                  <span className="text-[10px] font-black uppercase tracking-[.25em]">
                    SmartLearn Hybrid RPG &middot; Adventure Mode
                  </span>
                </div>
                <h1 className="mt-2 text-2xl font-black text-amber-100 sm:text-3xl">
                  Choose Your Adventure Realm
                </h1>
                <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-6 text-emerald-100/80">
                  Select a programming topic to explore through interactive RPG mini-games.
                  Encounter castle drawbridges, modulo portcullises, and clockwork labyrinths.
                  Completely optional and self-paced—no professor grading or approval required.
                </p>
              </div>

              {/* Character Card / Practice Trophy Summary */}
              <div className="flex items-center gap-4 border-2 border-amber-700 bg-[#1e1008] p-3 shadow-[0_4px_0_#0d0603]">
                <div
                  className="h-20 w-16 overflow-hidden border-2 border-amber-500 relative shrink-0"
                  style={{
                    background: 'linear-gradient(180deg, #2b547e 0%, #1c3550 60%, #141f2c 100%)',
                    boxShadow: 'inset 0 0 0 1px #fcd34d, inset 0 0 10px rgba(0,0,0,0.6)',
                  }}
                >
                  <img
                    src="/images/character/wardrobe-plmun-bg.webp?v=2"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-50"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  {characterReady ? (
                    <div className="relative z-10 w-full h-full pt-0.5">
                      <PixelCharacter config={characterConfig} variant="bust" animate={true} />
                    </div>
                  ) : (
                    <div className="h-full w-full animate-pulse bg-amber-900/30" aria-label="Loading avatar" />
                  )}
                </div>
                <div className="text-left font-mono">
                  <span className="text-[9px] font-black uppercase tracking-wider text-amber-400">
                    ADVENTURER STATS
                  </span>
                  <p className="text-sm font-black text-lime-300">
                    {totalPracticeXp} PRACTICE XP
                  </p>
                  <p className="text-[9px] text-stone-300">
                    {unlockedRelicsCount} of {GAME_SCENARIOS.length} Relics Found
                  </p>
                </div>
              </div>
            </div>

            {/* Feature Pills */}
            <div className="mt-6 flex flex-wrap items-center gap-2 text-[10px] font-bold">
              <span className="border border-emerald-600 bg-emerald-950/80 px-3 py-1 text-emerald-300">
                REUSABLE RPG ENGINE
              </span>
              <span className="border border-amber-600 bg-amber-950/80 px-3 py-1 text-amber-300">
                INTERACTIVE PATHS &amp; MAZES
              </span>
              <span className="border border-cyan-600 bg-cyan-950/80 px-3 py-1 text-cyan-300">
                ZERO PROFESSOR DEPENDENCY
              </span>
            </div>
          </header>

          {/* Study Hall: Living 16-bit Pixel-Art Fantasy Interface Rendered Directly In Place */}
          <StudyHallView
            subjectCode={selectedSubject?.code || 'CP1'}
            subjectName={selectedSubject?.name || 'Computer Programming 1'}
            activeWeek={learningNeedsReport.syllabusWindow.activeWeek}
            materials={studyMaterials}
            readScrollIds={readScrollIds}
            onToggleRead={(scrollId, nextRead) => void handleToggleScrollRead(scrollId, nextRead)}
          />

          <section id="adventure-realms-section" className="scroll-mt-20 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                    {selectedSubject?.code || selectedSubjectCode} Syllabus-Aligned Realms
                  </p>
                  <span className="inline-flex items-center gap-1 border border-sky-500/50 bg-sky-950/60 px-2 py-0.5 text-[9px] font-bold uppercase text-sky-200">
                    <Calendar size={11} /> {TERM_PERIOD_LABELS[learningNeedsReport.syllabusWindow.activeTerm].label} · Week {learningNeedsReport.syllabusWindow.activeWeek}
                  </span>
                </div>
                <h2 className="mt-1 text-xl font-black text-emerald-50">{selectedSubject?.name || 'Selected Subject'}</h2>
                <p className="mt-1 text-xs text-emerald-100/65">
                  Organized in chronological syllabus order (Weeks 1–18) with AI-highlighted current learning needs. Difficulty levels unlock strictly by mastery rules (Easy ≥60% → Intermediate ≥75% → Advanced).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={cycleRealmWorldMode}
                  title="Global Realm World Mode: Auto -> Cursed (replay cleared realms in cursed form) -> Purified (Eden realms) -> ??? (sealed mystery)"
                  className={`inline-flex items-center gap-1.5 border px-3 py-2 text-[10px] font-black uppercase tracking-wider transition ${
                    realmWorldMode === 'cursed'
                      ? 'border-rose-500 bg-rose-950/90 text-rose-200 shadow-[0_0_12px_-2px_rgba(244,63,94,0.5)] hover:border-rose-300'
                      : realmWorldMode === 'purified'
                        ? 'border-emerald-400 bg-[#0e241b] text-emerald-200 shadow-[0_0_12px_-2px_rgba(52,211,153,0.4)] hover:border-emerald-300'
                        : realmWorldMode === 'mystery'
                          ? 'border-purple-400 bg-purple-950/90 text-purple-200 shadow-[0_0_16px_-2px_rgba(168,85,247,0.65)] hover:border-fuchsia-300'
                          : 'border-emerald-700 bg-[#0d2018] text-emerald-200 hover:border-amber-400'
                  }`}
                >
                  {realmWorldMode === 'cursed' ? (
                    <Flame size={12} className="text-rose-400" />
                  ) : realmWorldMode === 'purified' ? (
                    <Sprout size={12} className="text-emerald-300" />
                  ) : realmWorldMode === 'mystery' ? (
                    <Lock size={12} className="text-fuchsia-300" />
                  ) : (
                    <Sparkles size={12} className="text-amber-300" />
                  )}
                  <span>
                    {realmWorldMode === 'auto'
                      ? 'REALM: AUTO'
                      : realmWorldMode === 'cursed'
                        ? 'REALM: CURSED'
                        : realmWorldMode === 'purified'
                          ? 'REALM: PURIFIED'
                          : 'REALM: ???'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBossFightMode((prev) => !prev);
                    setBossFightNotice(false);
                  }}
                  className={`inline-flex items-center gap-1.5 border px-3 py-2 text-[10px] font-black uppercase tracking-wider transition ${
                    bossFightMode
                      ? 'border-rose-400 bg-rose-600 text-white shadow-[0_0_14px_-2px_rgba(244,63,94,0.65)] hover:bg-rose-500'
                      : 'border-rose-600/80 bg-[#230b14] text-rose-200 hover:border-amber-400 hover:text-amber-200'
                  }`}
                >
                  <Swords size={12} /> {bossFightMode ? 'Back to Realms' : 'Boss Fight'}
                </button>
                <span
                  className={`border px-3 py-2 text-[10px] font-mono ${
                    bossFightMode
                      ? 'border-rose-700/80 bg-rose-950/60 text-rose-200'
                      : realmWorldMode === 'mystery'
                        ? 'border-purple-700/80 bg-purple-950/60 text-purple-200'
                        : 'border-emerald-800 bg-[#0d2018] text-emerald-200/75'
                  }`}
                >
                  {bossFightMode
                    ? '1 BOSS REALM · MERGED'
                    : realmWorldMode === 'mystery'
                      ? `0 OPEN · ${subjectTopicCards.length} SEALED`
                      : `${subjectTopicCards.filter((c) => c.evaluation.isRealmOpen).length} OPEN · ${subjectTopicCards.filter((c) => !c.evaluation.isRealmOpen).length} LOCKED`}
                </span>
              </div>
            </div>

            {!loaded ? (
              <div className="border border-emerald-800 bg-[#0d2018] p-6 text-center text-xs text-emerald-100/70">
                Evaluating your mastery rules and syllabus alignment...
              </div>
            ) : bossFightMode ? (
              /* Single Merged Boss Fight Realm — spans the exact width of all 3 slots & retains the exact realm card height/length (blank thumbnail for now, no 2 realms below) */
              <div className="w-full">
                <div className="flex flex-col gap-1.5">
                  {/* Top Syllabus / Mastery Bar (matches exact h-[22px] of standard realm slots) */}
                  <div className="flex h-[22px] items-center justify-between gap-1.5 overflow-hidden text-[9px] whitespace-nowrap">
                    <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                      <span className="shrink-0 font-black uppercase tracking-wider text-rose-200 border border-rose-600/80 bg-rose-950/90 px-1.5 py-0.5">
                        CP1-CLO1–CLO5 · W1–W18
                      </span>
                      <span className="shrink-0 font-bold text-amber-200 border border-amber-600/70 bg-amber-950/70 px-1.5 py-0.5">
                        ALL REALMS MERGED
                      </span>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 font-black uppercase text-rose-200 border border-rose-500/80 bg-rose-950/90 px-1.5 py-0.5">
                      <Skull size={10} className="text-rose-300" /> Final Exam Boss Fight
                    </span>
                  </div>

                  {/* Single Merged Boss Realm Card (exact h-[540px] card length, spanning full 3-slot width — no difficulty tiers) */}
                  <div className="group relative flex h-[540px] w-full flex-col overflow-hidden border-2 border-rose-600/85 bg-gradient-to-b from-[#230b14] to-[#0e060b] text-left shadow-[0_6px_0_#090205,0_0_26px_-6px_rgba(244,63,94,0.45)] transition-all duration-200">
                    {/* Boss Thumbnail Stage (exact h-36 height) */}
                    <div className="relative h-36 w-full shrink-0 overflow-hidden border-b-2 border-black/60 bg-[#09050a]">
                      <img
                        src="/images/boss-fight/boss-azragoth-thumb.webp"
                        alt="The Sovereign Boss Citadel — Final Exam Boss Fight"
                        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e060b] via-black/25 to-black/45" />
                      {/* Top-left Boss Realm Slot Tag */}
                      <div className="absolute left-3 top-2.5 z-10 flex items-center gap-1.5">
                        <span className="border border-rose-400/50 bg-black/80 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-300">
                          BOSS REALM
                        </span>
                        <span className="border border-white/10 bg-black/70 px-1.5 py-0.5 text-[8px] font-bold uppercase text-stone-200">
                          FINAL GAUNTLET · W1–W18
                        </span>
                      </div>

                      {/* Top-right Boss Fight Badge */}
                      <div className="absolute right-3 top-2.5 z-10 flex items-center gap-1.5">
                        {bossRecord?.conquered && (
                          <span className="inline-flex items-center gap-1 border border-amber-400 bg-amber-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.45)]">
                            <Trophy size={10} className="text-amber-300" /> CONQUERED · {bossRecord.bestScore}%
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 border border-rose-400/80 bg-rose-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-rose-200">
                          <Flame size={10} className="text-rose-400" /> BOSS FIGHT
                        </span>
                      </div>
                    </div>

                    {/* Card Body (exact same vertical structure & spacing as standard RealmCard) */}
                    <div className="flex flex-1 flex-col justify-between px-4 py-3.5">
                      <div>
                        <div className="flex h-5 items-center justify-between gap-1.5 overflow-hidden">
                          <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
                            <span className="shrink-0 border border-rose-600/80 bg-rose-950/70 px-1.5 py-0.5 text-[7.5px] font-bold uppercase whitespace-nowrap text-rose-200">
                              FINAL EXAM · FULL SYLLABUS BOSS GAUNTLET
                            </span>
                            <span className="truncate text-[9.5px] font-mono text-stone-400">
                              All 5 C++ Topics &amp; Whole Syllabus Combined
                            </span>
                          </div>
                        </div>

                        <h3 className="mt-1.5 truncate text-[16px] font-black leading-5 text-rose-100">
                          The Sovereign Boss Citadel · Final Exam Boss Fight
                        </h3>
                        <p className="mt-0.5 truncate text-[11px] font-semibold leading-4 text-amber-300/90">
                          Comprehensive C++ Final Exam · Variables, Logic Gates, Loops, Functions &amp; Arrays
                        </p>

                        <p className="mt-2 h-[74px] overflow-hidden text-[11px] leading-[18px] text-stone-300/90">
                          All five realms and the entire syllabus converge into a single comprehensive Final Exam boss battle.
                          Face the combined trials of Syntax Valley, Logic Gate Keep, Looping Labyrinth, Function Forge, and Array Apothecary.
                        </p>

                        <div className="mt-2.5 flex h-9 items-center gap-2 overflow-hidden border border-rose-500/80 bg-rose-950/60 px-2.5 text-[9.5px] font-bold leading-tight text-rose-200">
                          <ShieldAlert size={13} className="shrink-0 text-rose-400" />
                          <span className="truncate">
                            {bossFightNotice
                              ? 'FINAL EXAM BOSS ARENA PREPARING · Thumbnail & boss encounter ready for configuration!'
                              : 'COMPREHENSIVE FINAL EXAM · All 5 Topics & Full Syllabus (CP1-CLO1 to CP1-CLO5)'}
                          </span>
                        </div>
                      </div>

                      {/* Footer (matches exact RealmCard footer structure) */}
                      <div className="mt-2.5 shrink-0 border-t border-stone-800/80 pt-2.5">
                        <div className="mb-2 flex h-4 items-center truncate text-[10px] font-mono text-stone-400">
                          ULTIMATE BOSS REALM &middot; CONQUER TO CLAIM THE SOVEREIGN CROWN
                        </div>

                        <div className="mb-2.5 flex h-7 items-center justify-between gap-2 overflow-hidden rounded border border-rose-800/60 bg-rose-950/35 px-2 text-[9px] text-rose-200">
                          <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-bold">
                            <Swords size={11} className="shrink-0 text-amber-300" />
                            <span className="truncate">
                              Relic: Sovereign C++ Boss Crest {bossRecord?.conquered ? '· CLAIMED' : ''}
                            </span>
                          </span>
                          {bossRecord && (
                            <span className="shrink-0 font-mono text-[8.5px] text-amber-300">
                              Best: {bossRecord.bestScore}% · {bossRecord.bestStreak}x Streak
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setBossFightNotice(false);
                            setActiveBossFight(true);
                          }}
                          className="flex w-full items-center justify-center gap-2 border-2 border-rose-400 bg-rose-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-[0_3px_0_#4c0519] transition hover:bg-rose-500 active:translate-y-0.5"
                        >
                          <Swords size={14} /> Enter Boss Fight
                        </button>

                        <p className="mt-2 truncate text-[9.5px] text-stone-400">
                          Merged single-slot boss realm &mdash; click &ldquo;Back to Realms&rdquo; above to return to the 5 standard realms.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : subjectTopicCards.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {subjectTopicCards.map(({ evaluation, activeTier, scenario }, index) => {
                  const tierRating = ratingForDifficultyTier(activeTier);
                  const saved =
                    realmProgress[getDifficultyProgressKey(scenario.id, tierRating)] ||
                    realmProgress[scenario.id];
                  const completedTiersCount = (
                    ['easy', 'intermediate', 'advanced'] as GameDifficultyTier[]
                  ).filter((t) => evaluation.tierCompleted[t]).length;
                  const allTiersCompleted = completedTiersCount === 3;

                  if (realmWorldMode === 'mystery') {
                    return (
                      <div
                        id={`realm-${scenario.id}`}
                        key={evaluation.topicId}
                        className="scroll-mt-24 flex flex-col gap-1.5"
                      >
                        <div className="flex h-[22px] items-center justify-between gap-1.5 overflow-hidden text-[9px] whitespace-nowrap">
                          <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                            <span className="shrink-0 font-black uppercase tracking-wider text-purple-200 border border-purple-700/80 bg-purple-950/80 px-1.5 py-0.5">
                              {evaluation.alignment.cloCode} · W{evaluation.alignment.weekStart}–W{evaluation.alignment.weekEnd}
                            </span>
                            <span className="shrink-0 font-mono font-bold text-fuchsia-200/90 border border-purple-800/80 bg-[#140822] px-1.5 py-0.5">
                              ??? · INCANTATION
                            </span>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 font-black uppercase text-purple-200 border border-purple-500/80 bg-purple-950/90 px-1.5 py-0.5">
                            <Lock size={10} className="text-fuchsia-300" /> Sealed
                          </span>
                        </div>

                        <RealmCard
                          scenario={scenario}
                          index={index}
                          savedProgress={saved}
                          studentDifficulty={tierRating}
                          onSelect={startRealm}
                          isLocked={true}
                          worldModeOverride="mystery"
                          accessMode={evaluation.accessMode}
                          opensWeek={evaluation.alignment.weekStart}
                          scheduleTag={`${evaluation.alignment.termPeriod.toUpperCase()} W${evaluation.alignment.weekStart}–W${evaluation.alignment.weekEnd}`}
                          footerRule="Bound by an arcane code incantation. Complete all realms to uncover."
                        />
                      </div>
                    );
                  }

                  if (!evaluation.isRealmOpen) {
                    return (
                      <div
                        id={`realm-${scenario.id}`}
                        key={evaluation.topicId}
                        className="scroll-mt-24 flex flex-col gap-1.5"
                      >
                        <div className="flex h-[22px] items-center justify-between gap-1.5 overflow-hidden text-[9px] whitespace-nowrap">
                          <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                            <span className="shrink-0 font-black uppercase tracking-wider text-stone-300 border border-stone-700 bg-stone-900 px-1.5 py-0.5">
                              {evaluation.alignment.cloCode} · W{evaluation.alignment.weekStart}–W{evaluation.alignment.weekEnd}
                            </span>
                            {evaluation.competencies.map((comp) => (
                              <span
                                key={comp.id}
                                className="shrink-0 font-bold text-stone-300 border border-stone-700 bg-stone-900 px-1.5 py-0.5"
                              >
                                {comp.code}
                              </span>
                            ))}
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 font-black uppercase text-rose-200 border border-rose-700/80 bg-rose-950/70 px-1.5 py-0.5">
                            <Lock size={10} />{' '}
                            {evaluation.accessMode === 'closed'
                              ? 'Closed'
                              : evaluation.accessMode === 'locked'
                                ? 'Locked'
                                : `Opens W${evaluation.alignment.weekStart}`}
                          </span>
                        </div>

                        <div className="grid h-[26px] grid-cols-3 gap-1 opacity-45">
                          {(['easy', 'intermediate', 'advanced'] as GameDifficultyTier[]).map((tier) => (
                            <div
                              key={tier}
                              className="flex h-full items-center justify-center gap-1 border border-stone-800 bg-[#121212] px-2 text-[9px] font-black uppercase tracking-wider text-stone-500"
                            >
                              <Lock size={9} />
                              <span>{tier === 'easy' ? 'Easy' : tier === 'intermediate' ? 'Interm.' : 'Advanced'}</span>
                            </div>
                          ))}
                        </div>

                        <RealmCard
                          scenario={scenario}
                          index={index}
                          savedProgress={saved}
                          studentDifficulty={tierRating}
                          onSelect={startRealm}
                          isLocked={true}
                          accessMode={evaluation.accessMode}
                          lockReason={evaluation.lockReason}
                          opensWeek={evaluation.alignment.weekStart}
                          scheduleTag={`${evaluation.alignment.termPeriod.toUpperCase()} W${evaluation.alignment.weekStart}–W${evaluation.alignment.weekEnd}`}
                          footerRule={
                            evaluation.accessMode === 'closed'
                              ? 'Closed by professor.'
                              : `Scheduled to open in Week ${evaluation.alignment.weekStart}.`
                          }
                        />
                      </div>
                    );
                  }

                  const realmEntranceDone = Boolean(entrancePassByTopic[evaluation.topicId]);
                  const realmEntranceMode: RealmAccessMode =
                    entrancePassModes[evaluation.topicId as Cp1TopicId] || 'auto';
                  const needsRealmEntrancePass =
                    realmWorldMode === 'auto' &&
                    entrancePassLoaded &&
                    (realmEntranceMode === 'auto' || realmEntranceMode === 'open') &&
                    !realmEntranceDone;

                  const needsEasyPrereq =
                    realmWorldMode === 'purified' && completedTiersCount === 0;

                  const openRealmEntrancePass = () =>
                    setActiveEntrancePass({
                      topicId: evaluation.topicId as Cp1TopicId,
                      realmTitle: evaluation.realmTitle,
                      cloCode: evaluation.alignment.cloCode,
                    });

                  // BIG, WIDE ENTRANCE PASS CARD DIRECTLY INSIDE THE REALM SLOT until the student passes it!
                  if (needsRealmEntrancePass) {
                    const prof =
                      REALM_PROFESSORS[evaluation.topicId as Cp1TopicId] ||
                      REALM_PROFESSORS.cp1_variables;
                    return (
                      <div
                        id={`realm-${scenario.id}`}
                        key={evaluation.topicId}
                        className="scroll-mt-24 flex flex-col gap-1.5"
                      >
                        <div className="flex h-[22px] items-center justify-between gap-1.5 overflow-hidden text-[9px] whitespace-nowrap">
                          <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                            <span className="shrink-0 font-black uppercase tracking-wider text-amber-300 border border-purple-500/80 bg-purple-950/90 px-1.5 py-0.5">
                              {evaluation.alignment.cloCode} · W{evaluation.alignment.weekStart}–W{evaluation.alignment.weekEnd}
                            </span>
                            <span className="truncate font-bold text-purple-200 border border-purple-700/70 bg-purple-950/70 px-1.5 py-0.5">
                              ENTRANCE PASS · 30 ITEMS
                            </span>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 font-black uppercase text-amber-300 border border-amber-400/70 bg-amber-950/80 px-1.5 py-0.5">
                            <Brain size={10} /> Eligibility Gate
                          </span>
                        </div>

                        <div
                          onClick={openRealmEntrancePass}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') openRealmEntrancePass();
                          }}
                          className="group relative flex h-[572px] cursor-pointer overflow-hidden border border-amber-400/80 bg-[#130a1e] p-3.5 shadow-[0_6px_0_#090412] transition hover:border-amber-300 hover:-translate-y-0.5"
                        >
                          <div className="flex w-full gap-3.5">
                            {/* Left: Full Clean Arched Pixel-Art Professor Portrait (Zero Name Label) */}
                            <div className="relative w-[124px] sm:w-[136px] shrink-0 self-stretch overflow-hidden border border-amber-400/50 bg-[#141e26] shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
                              <img
                                src={prof.cardImage}
                                alt={prof.name}
                                className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-[1.03]"
                                style={{ imageRendering: 'pixelated' }}
                              />
                            </div>

                            {/* Right: Structured Entrance Pass Details & CTA */}
                            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 py-0.5">
                              <div className="space-y-2.5">
                                <div className="flex flex-col items-start gap-1.5">
                                  <span className="border border-amber-400/80 bg-black/50 px-2 py-0.5 text-[8px] font-black uppercase tracking-widest text-amber-300">
                                    REALM {String(index + 1).padStart(2, '0')} · ENTRANCE PASS
                                  </span>
                                  <span className="border border-purple-500/70 bg-purple-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-purple-200">
                                    30 MCQS
                                  </span>
                                </div>

                                <div>
                                  <h3 className="text-sm sm:text-base font-black leading-snug text-amber-50">
                                    {evaluation.realmTitle}
                                  </h3>
                                  <p className="mt-0.5 text-[10px] font-black uppercase tracking-wider text-amber-400">
                                    {prof.name}
                                  </p>
                                </div>

                                <p className="text-[11px] leading-relaxed text-purple-100/80">
                                  Complete 30 {evaluation.alignment.cloCode} C++ scrolls to unlock your eligible difficulties for {evaluation.realmTitle}.
                                </p>

                                <div>
                                  <span className="inline-block border border-sky-400/60 bg-sky-950/50 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-sky-200">
                                    {prof.stampStyleLabel}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openRealmEntrancePass();
                                }}
                                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-[2px] bg-amber-400 px-3 text-[10px] font-black uppercase tracking-wider text-amber-950 shadow-[0_3px_0_#78350f] transition hover:bg-amber-300"
                              >
                                <Sparkles size={13} /> Enter Exam Hall
                              </button>
                              <p className="mt-2 h-5 truncate text-[10px] leading-5 text-purple-200/75">
                                High ≥80% (All Tiers) · Medium ≥50% (Easy + Interm.)
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div id={`realm-${scenario.id}`} key={evaluation.topicId} className="scroll-mt-24 flex flex-col gap-1.5">
                      {/* Syllabus, Competency & Time Alignment Strip (Locked Single-Line Height) */}
                      <div className="flex h-[22px] items-center justify-between gap-1.5 overflow-hidden text-[9px] whitespace-nowrap">
                        <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                          <span className="shrink-0 font-black uppercase tracking-wider text-sky-200 border border-sky-700/70 bg-sky-950/70 px-1.5 py-0.5">
                            {evaluation.alignment.cloCode} · W{evaluation.alignment.weekStart}–W{evaluation.alignment.weekEnd}
                          </span>
                          {evaluation.competencies.map((comp) => (
                            <span
                              key={comp.id}
                              className="shrink-0 font-bold text-emerald-200 border border-emerald-700/70 bg-emerald-950/70 px-1.5 py-0.5"
                            >
                              {comp.code}
                            </span>
                          ))}
                        </div>
                        {evaluation.isCurrentLearningNeed ? (
                          <span className="inline-flex shrink-0 items-center gap-1 font-black uppercase text-amber-300 border border-amber-400/70 bg-amber-950/80 px-1.5 py-0.5">
                            <Brain size={10} /> Need · {evaluation.masteryScore}%
                          </span>
                        ) : (
                          <span className="shrink-0 font-bold text-emerald-300/80 border border-emerald-800 bg-[#0d2018] px-1.5 py-0.5">
                            Mastery: {evaluation.masteryScore}%
                          </span>
                        )}
                      </div>

                      {/* Mastery-Gated Difficulty Tier Switcher (Locked Height) */}
                      <div className={`grid h-[26px] grid-cols-3 gap-1 ${needsEasyPrereq ? 'opacity-50' : ''}`}>
                        {(['easy', 'intermediate', 'advanced'] as GameDifficultyTier[]).map((tier) => {
                          const unlocked = !needsEasyPrereq && evaluation.unlockedTiers.includes(tier);
                          const isSelected = activeTier === tier;
                          const label = tier === 'easy' ? 'Easy' : tier === 'intermediate' ? 'Interm.' : 'Advanced';
                          return (
                            <button
                              key={tier}
                              type="button"
                              disabled={!unlocked}
                              onClick={() =>
                                setSelectedTierByTopic((prev) => ({ ...prev, [evaluation.topicId]: tier }))
                              }
                              title={
                                needsEasyPrereq
                                  ? 'Finish easy difficulty first'
                                  : unlocked
                                    ? `Select ${getTierLabel(tier)}`
                                    : evaluation.nextUnlockRule || 'Locked by mastery rules'
                              }
                              className={`flex h-full items-center justify-center gap-1 border px-2 text-[9px] font-black uppercase tracking-wider transition ${
                                isSelected && unlocked
                                  ? 'border-amber-400 bg-amber-400 text-amber-950'
                                  : unlocked
                                    ? 'border-emerald-700 bg-[#0e241b] text-emerald-200 hover:border-amber-400/70'
                                    : 'border-stone-800 bg-[#121212] text-stone-500 cursor-not-allowed'
                              }`}
                            >
                              {!unlocked && <Lock size={9} />}
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <RealmCard
                        scenario={scenario}
                        index={index}
                        savedProgress={saved}
                        studentDifficulty={tierRating}
                        onSelect={startRealm}
                        worldModeOverride={realmWorldMode}
                        prereqLockMessage={needsEasyPrereq ? 'Finish easy difficulty first' : null}
                        accessMode={evaluation.accessMode}
                        opensWeek={evaluation.alignment.weekStart}
                        completedTiersCount={completedTiersCount}
                        allTiersCompleted={allTiersCompleted}
                        scheduleTag={`${evaluation.alignment.termPeriod.toUpperCase()} W${evaluation.alignment.weekStart}–W${evaluation.alignment.weekEnd}`}
                        footerRule={
                          needsEasyPrereq
                            ? 'Switch to Auto mode and finish Easy difficulty first to unlock.'
                            : realmWorldMode === 'cursed'
                              ? 'Cursed Mode active — playing this unlocked tier in its cursed form.'
                              : realmWorldMode === 'purified'
                                ? 'Global Purified Mode active — exploring the purified Eden realm.'
                                : evaluation.nextUnlockRule
                                  ? `Rule: ${evaluation.nextUnlockRule
                                      .replace(' (or reach 85% composite mastery) to master this competency.', ' to master competency.')
                                      .replace('Foundational (Easy)', 'Foundational')}`
                                  : 'All difficulty tiers unlocked for this realm.'
                        }
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                className={`border-2 border-dashed p-8 text-center ${
                  realmWorldMode === 'cursed'
                    ? 'border-rose-700/80 bg-[#1a0a10]'
                    : 'border-emerald-800 bg-[#0d2018]'
                }`}
              >
                {realmWorldMode === 'cursed' ? (
                  <>
                    <Flame className="mx-auto text-rose-400" size={28} />
                    <h3 className="mt-3 text-sm font-black uppercase text-rose-200">
                      No cleared realms available for Cursed Replay yet
                    </h3>
                    <p className="mx-auto mt-2 max-w-xl text-xs leading-5 text-rose-100/75">
                      Complete a realm first in Auto mode, then toggle back to Cursed mode anytime to revisit its original cursed battlefield.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRealmWorldMode('auto');
                        try {
                          window.localStorage.setItem('smartlearn_realm_world_mode', 'auto');
                        } catch {}
                      }}
                      className="mt-4 inline-flex border border-amber-500 bg-amber-500 px-4 py-2 text-[10px] font-black uppercase text-amber-950"
                    >
                      Switch to Realm: Auto
                    </button>
                  </>
                ) : realmWorldMode === 'purified' ? (
                  <>
                    <Sprout className="mx-auto text-emerald-300" size={28} />
                    <h3 className="mt-3 text-sm font-black uppercase text-emerald-200">
                      No purified realms unlocked yet
                    </h3>
                    <p className="mx-auto mt-2 max-w-xl text-xs leading-5 text-emerald-100/75">
                      Purify a realm by defeating its challenge in Auto mode to see its Eden sanctuary here.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRealmWorldMode('auto');
                        try {
                          window.localStorage.setItem('smartlearn_realm_world_mode', 'auto');
                        } catch {}
                      }}
                      className="mt-4 inline-flex border border-amber-500 bg-amber-500 px-4 py-2 text-[10px] font-black uppercase text-amber-950"
                    >
                      Switch to Realm: Auto
                    </button>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mx-auto text-emerald-300" size={28} />
                    <h3 className="mt-3 text-sm font-black uppercase text-emerald-200">
                      No realms available in this view
                    </h3>
                    <p className="mx-auto mt-2 max-w-xl text-xs leading-5 text-emerald-100/70">
                      Switch back to the syllabus realms for {selectedSubject?.name || selectedSubjectCode}.
                    </p>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Engine Scalability Explainer Note for Panelists */}
          <section className="border border-stone-800 bg-[#08100c] p-4 text-[11px] leading-5 text-stone-400">
            <p className="font-bold text-amber-300/90 uppercase tracking-wider text-[10px] mb-1">
              Architecture Note &middot; Scalable Game Engine Pattern:
            </p>
            <p>
              SmartLearn V6 decouples reusable game mechanics (path selection, loop mazes, state registers)
              from educational scenarios. New programming topics (such as Function Forge, Array Apothecary,
              or Pointer Peak) are added via modular scenario configurations without duplicating game engine code.
            </p>
          </section>

          {activeStudyScroll && (
            <StudyScrollModal
              topicId={activeStudyScroll.topicId}
              realmName={activeStudyScroll.realmName}
              topicName={activeStudyScroll.topicName}
              materials={
                activeStudyScroll.topicId === 'all'
                  ? studyMaterials
                  : studyMaterials.filter((m) => m.topicId === activeStudyScroll.topicId)
              }
              activeWeek={learningNeedsReport.syllabusWindow.activeWeek}
              initialTermFilter={activeStudyScroll.initialTermFilter}
              initialStatusFilter={activeStudyScroll.initialStatusFilter}
              readScrollIds={readScrollIds}
              onToggleRead={(scrollId, nextRead) => void handleToggleScrollRead(scrollId, nextRead)}
              aiFocusNote={activeStudyScroll.aiFocusNote}
              canEnterRealm={activeStudyScroll.canEnter}
              onEnterRealm={() => startRealm(activeStudyScroll.scenarioId)}
              onClose={() => setActiveStudyScroll(null)}
            />
          )}
        </>
      ) : activeScenario.topicId === 'cp1_variables' ? (
        /* ─────────────────────────────────────────────────────────────────── */
        /* VIEW B-1: REALM 01 — SYNTAX VALLEY CUSTOM FOREST RPG EXPERIENCE     */
        /* ─────────────────────────────────────────────────────────────────── */
        <SyntaxValleyGame
          key={`${activeScenario.id}-${realmWorldMode}`}
          tier={activeScenario.difficultyTier}
          characterConfig={characterConfig}
          characterReady={characterReady}
          isAlreadyPurified={
            realmWorldMode === 'cursed'
              ? false
              : realmWorldMode === 'purified'
                ? true
                : Boolean(
                    realmProgress[
                      getDifficultyProgressKey(
                        activeScenario.id,
                        ratingForDifficultyTier(activeScenario.difficultyTier)
                      )
                    ]?.completed
                  )
          }
          timerSeconds={resolveRealmTimerSeconds(
            topicEvaluationMap.get('cp1_variables')?.alignment,
            activeScenario.difficultyTier
          )}
          onComplete={handleCustomRealmComplete}
          onFailed={handleCustomRealmFailed}
          onExit={handleExitToHub}
        />
      ) : activeScenario.topicId === 'cp1_conditionals' ? (
        /* ─────────────────────────────────────────────────────────────────── */
        /* VIEW B-2: REALM 02 — LOGIC GATE KEEP ROYAL GATEHOUSE EXPERIENCE     */
        /* ─────────────────────────────────────────────────────────────────── */
        <LogicGateKeepGame
          key={`${activeScenario.id}-${realmWorldMode}`}
          tier={activeScenario.difficultyTier}
          characterConfig={characterConfig}
          characterReady={characterReady}
          isAlreadyPurified={
            realmWorldMode === 'cursed'
              ? false
              : realmWorldMode === 'purified'
                ? true
                : Boolean(
                    realmProgress[
                      getDifficultyProgressKey(
                        activeScenario.id,
                        ratingForDifficultyTier(activeScenario.difficultyTier)
                      )
                    ]?.completed
                  )
          }
          timerSeconds={resolveRealmTimerSeconds(
            topicEvaluationMap.get('cp1_conditionals')?.alignment,
            activeScenario.difficultyTier
          )}
          onComplete={handleCustomRealmComplete}
          onFailed={handleCustomRealmFailed}
          onExit={handleExitToHub}
        />
      ) : activeScenario.topicId === 'cp1_loops' ? (
        /* ─────────────────────────────────────────────────────────────────── */
        /* VIEW B-3: REALM 03 — LOOPING LABYRINTH CHRONO-CANNON EXPERIENCE     */
        /* ─────────────────────────────────────────────────────────────────── */
        <LoopingLabyrinthGame
          key={`${activeScenario.id}-${realmWorldMode}`}
          tier={activeScenario.difficultyTier}
          characterConfig={characterConfig}
          characterReady={characterReady}
          isAlreadyPurified={
            realmWorldMode === 'cursed'
              ? false
              : realmWorldMode === 'purified'
                ? true
                : Boolean(
                    realmProgress[
                      getDifficultyProgressKey(
                        activeScenario.id,
                        ratingForDifficultyTier(activeScenario.difficultyTier)
                      )
                    ]?.completed
                  )
          }
          timerSeconds={resolveRealmTimerSeconds(
            topicEvaluationMap.get('cp1_loops')?.alignment,
            activeScenario.difficultyTier
          )}
          onComplete={handleCustomRealmComplete}
          onFailed={handleCustomRealmFailed}
          onExit={handleExitToHub}
        />
      ) : activeScenario.topicId === 'cp1_functions' ? (
        /* ─────────────────────────────────────────────────────────────────── */
        /* VIEW B-4: REALM 04 — FUNCTION FORGE POV RUNESMITH EXPERIENCE        */
        /* ─────────────────────────────────────────────────────────────────── */
        <FunctionForgeGame
          key={`${activeScenario.id}-${realmWorldMode}`}
          tier={activeScenario.difficultyTier}
          characterConfig={characterConfig}
          characterReady={characterReady}
          isAlreadyPurified={
            realmWorldMode === 'cursed'
              ? false
              : realmWorldMode === 'purified'
                ? true
                : Boolean(
                    realmProgress[
                      getDifficultyProgressKey(
                        activeScenario.id,
                        ratingForDifficultyTier(activeScenario.difficultyTier)
                      )
                    ]?.completed
                  )
          }
          timerSeconds={resolveRealmTimerSeconds(
            topicEvaluationMap.get('cp1_functions')?.alignment,
            activeScenario.difficultyTier
          )}
          onComplete={handleCustomRealmComplete}
          onFailed={handleCustomRealmFailed}
          onExit={handleExitToHub}
        />
      ) : activeScenario.topicId === 'cp1_arrays' ? (
        /* ─────────────────────────────────────────────────────────────────── */
        /* VIEW B-5: REALM 05 — ARRAY APOTHECARY POTION-ORGAN RHYTHM GAME      */
        /* ─────────────────────────────────────────────────────────────────── */
        <ArrayApothecaryGame
          key={`${activeScenario.id}-${realmWorldMode}`}
          tier={activeScenario.difficultyTier}
          characterConfig={characterConfig}
          characterReady={characterReady}
          isAlreadyPurified={
            realmWorldMode === 'cursed'
              ? false
              : realmWorldMode === 'purified'
                ? true
                : Boolean(
                    realmProgress[
                      getDifficultyProgressKey(
                        activeScenario.id,
                        ratingForDifficultyTier(activeScenario.difficultyTier)
                      )
                    ]?.completed
                  )
          }
          timerSeconds={resolveRealmTimerSeconds(
            topicEvaluationMap.get('cp1_arrays')?.alignment,
            activeScenario.difficultyTier
          )}
          onComplete={handleCustomRealmComplete}
          onFailed={handleCustomRealmFailed}
          onExit={handleExitToHub}
        />
      ) : (
        /* ─────────────────────────────────────────────────────────────────── */
        /* VIEW B: ACTIVE INTERACTIVE RPG REALM SESSION                        */
        /* ─────────────────────────────────────────────────────────────────── */
        <div className="flex-1 min-h-0 overflow-y-auto space-y-4">
          {/* Top In-Game Adventure HUD */}
          <AdventureHUD
            scenarioTitle={activeScenario.title}
            realmName={activeScenario.realmName}
            conceptBadge={activeScenario.conceptBadge}
            currentStageIndex={runState.currentStageIndex}
            totalStages={activeScenario.stages.length}
            hearts={runState.hearts}
            score={runState.score}
            characterConfig={characterConfig}
            onExit={handleExitToHub}
            relicName={activeScenario.relicReward?.name}
            relicIcon={activeScenario.relicReward?.icon}
          />

          {!runState.isFinished && !runState.isGameOver && currentStage ? (
            <>
              {/* Reusable top-down exploration: reach the gate before the learning encounter */}
              {!hasReachedGate && (
                <PlayableRPGRoom
                  key={`${activeScenario.id}-${runState.currentStageIndex}`}
                  stageTitle={currentStage.title}
                  characterConfig={characterConfig}
                  mapConfig={getExplorationMap(activeScenario.id, currentStage.id)}
                  onReachGate={() => setHasReachedGate(true)}
                />
              )}

              {/* Main Interactive Stage: Canvas & Environment Viewport */}
              {hasReachedGate && <GameWorldCanvas
                stage={currentStage}
                characterConfig={characterConfig}
                activeOptionId={runState.selectedOptionId}
                isChecked={runState.isChecked}
                isSimulating={runState.isSimulating}
                simulationStep={runState.simulationStep}
                stageCompleted={runState.stageCompleted}
              />}

              {/* Code Terminal & Decision Controls are unlocked by in-world interaction */}
              {hasReachedGate && <CodeTerminal
                stage={currentStage}
                selectedOptionId={runState.selectedOptionId}
                onSelectOption={handleSelectOption}
                onExecute={handleExecuteDecision}
                isChecked={runState.isChecked}
                isSimulating={runState.isSimulating}
              />}

              {/* Immediate Feedback Dialogue when decision has been made */}
              {runState.isChecked && runState.activeFeedback && (
                <FeedbackDialog
                  isCorrect={runState.activeFeedback.isCorrect}
                  outcomeTitle={runState.activeFeedback.title}
                  feedbackText={runState.activeFeedback.feedback}
                  explanation={runState.activeFeedback.explanation}
                  stepTrace={runState.activeFeedback.trace}
                  onNext={handleNextStage}
                  isLastStage={
                    runState.currentStageIndex + 1 === activeScenario.stages.length
                  }
                />
              )}
            </>
          ) : runState.isGameOver ? (
            <section role="alert" className="border-2 border-red-700 bg-[#180b0b] p-7 text-center text-red-50 shadow-[0_8px_0_#070303]">
              <div className="mx-auto flex h-16 w-16 items-center justify-center border-2 border-red-500 bg-red-950 text-3xl">♥</div>
              <h2 className="mt-4 text-2xl font-black uppercase text-red-200">Adventure Failed</h2>
              <p className="mt-2 text-xs leading-6 text-red-100/80">
                You used all 3 shields. This run has ended, so no XP, stars, or relic reward was granted.
                Your previous best score and earned rewards are preserved. You can retry without losing previous progress.
              </p>
              <div className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-3">
                <div className="border border-red-800 bg-red-950/50 p-3">
                  <p className="text-2xl font-black">{runState.score}/{activeScenario.stages.length}</p>
                  <p className="text-[10px] uppercase text-red-200/70">Correct encounters</p>
                </div>
                <div className="border border-red-800 bg-red-950/50 p-3">
                  <p className="text-2xl font-black">0</p>
                  <p className="text-[10px] uppercase text-red-200/70">XP earned this run</p>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button onClick={handleRestart} className="border-2 border-amber-400 bg-amber-500 px-5 py-3 text-xs font-black uppercase text-amber-950 hover:bg-amber-400">Retry Realm</button>
                <button onClick={handleExitToHub} className="border border-emerald-600 bg-emerald-950 px-5 py-3 text-xs font-black uppercase text-emerald-100 hover:bg-emerald-900">Back to Realm Selection</button>
              </div>
            </section>
          ) : (
            /* Victory / Completion Screen */
            completionResult && (
              <RealmCompletionScreen
                scenario={activeScenario}
                score={runState.score}
                totalStages={activeScenario.stages.length}
                scorePercentage={completionResult.scorePercentage}
                xpEarned={completionResult.xpEarned}
                stars={completionResult.stars}
                isFlawless={completionResult.isFlawless}
                relicUnlocked={completionResult.relicUnlocked}
                isSaved={completionResult.isSaved}
                onRestart={handleRestart}
                onExit={handleExitToHub}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}
