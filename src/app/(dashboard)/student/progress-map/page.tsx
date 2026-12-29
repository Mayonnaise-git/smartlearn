"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { createClient } from '@/lib/supabase/client';
import { CANONICAL_TOPICS, PILOT_SUBJECTS } from '@/lib/constants';
import { GAME_SCENARIOS } from '@/lib/game-engine/scenarios';
import {
  calculateCanonicalAdventureXp,
  loadRealmProgressFromSupabase,
} from '@/lib/game-engine/supabase-progress';
import type { SavedRealmProgress } from '@/lib/game-engine/types';
import type { TopicDifficultyRating } from '@/types';
import {
  buildStudentLearningNeedsReport,
  ratingForDifficultyTier,
} from '@/lib/ai/mastery-engine';
import {
  extractAcademicTopicScores,
  loadSyllabusConfig,
  LoadedSyllabusConfig,
} from '@/lib/ai/syllabus-service';
import { fetchQuestsForSubject, fetchSubmissions } from '@/lib/data-service';
import { TERM_PERIOD_LABELS } from '@/lib/ai/syllabus';
import {
  DEFAULT_CHARACTER,
  type CharacterConfig,
} from '@/components/character/PixelCharacter';
import {
  RpgProgressWorldMap,
  type ProgressMapStageItem,
} from '@/components/game/RpgProgressWorldMap';

const progressKey = (scenarioId: string, rating?: TopicDifficultyRating) =>
  `${scenarioId}::${rating || 'unrated'}`;

export default function AdventureProgressMapPage() {
  const { profile } = useProfile();
  const [preferences, setPreferences] = useState<Record<string, TopicDifficultyRating>>({});
  const [progress, setProgress] = useState<Record<string, SavedRealmProgress>>({});
  const [syllabusConfig, setSyllabusConfig] = useState<LoadedSyllabusConfig | null>(null);
  const [academicScores, setAcademicScores] = useState<Array<{ topicId: string; percentage: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [subjectCode, setSubjectCode] = useState<'CP1' | 'DS' | 'DBM'>('CP1');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [characterConfig, setCharacterConfig] = useState<CharacterConfig>(DEFAULT_CHARACTER);

  // Load the student's live pixel character from profile.avatar_url (same pattern as Adventure Mode)
  useEffect(() => {
    if (!profile?.avatar_url) {
      setCharacterConfig(DEFAULT_CHARACTER);
      return;
    }
    try {
      const parsed = JSON.parse(profile.avatar_url);
      if (parsed && typeof parsed === 'object') {
        setCharacterConfig({ ...DEFAULT_CHARACTER, ...parsed });
      } else {
        setCharacterConfig(DEFAULT_CHARACTER);
      }
    } catch {
      setCharacterConfig(DEFAULT_CHARACTER);
    }
  }, [profile?.avatar_url]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!profile?.id) return;
      setLoading(true);
      setError('');
      try {
        const supabase = createClient();
        const [{ data, error: preferenceError }, savedProgress, loadedSyllabus, quests, subs] =
          await Promise.all([
            supabase
              .from('student_topic_difficulties')
              .select('topic_id, difficulty')
              .eq('student_id', profile.id),
            loadRealmProgressFromSupabase(profile.id),
            loadSyllabusConfig(),
            fetchQuestsForSubject().catch(() => []),
            fetchSubmissions(undefined, profile.id).catch(() => []),
          ]);
        if (preferenceError) throw preferenceError;
        if (!cancelled) {
          const next: Record<string, TopicDifficultyRating> = {};
          (data || []).forEach((row: { topic_id: string; difficulty: TopicDifficultyRating }) => {
            next[row.topic_id] = row.difficulty;
          });
          setPreferences(next);
          setProgress(savedProgress);
          setSyllabusConfig(loadedSyllabus);
          setAcademicScores(extractAcademicTopicScores(subs, quests));
        }
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : 'Unable to load your Adventure Mode progress.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [profile?.id]);

  // Reset stage selection whenever subject changes so the new subject's active stage is focused
  useEffect(() => {
    setSelectedTopicId(null);
  }, [subjectCode]);

  const report = useMemo(() => {
    if (!syllabusConfig) return null;
    return buildStudentLearningNeedsReport({
      realmProgress: progress,
      selfRatings: preferences,
      academicScores,
      syllabusWindow: syllabusConfig.window,
      alignments: syllabusConfig.alignments,
      competencies: syllabusConfig.competencies,
      subjectFilter: subjectCode,
    });
  }, [progress, preferences, academicScores, syllabusConfig, subjectCode]);

  const topics = useMemo(
    () =>
      CANONICAL_TOPICS.filter((topic) => topic.subject_code === subjectCode).sort(
        (a, b) => a.order_index - b.order_index
      ),
    [subjectCode]
  );
  const subject = PILOT_SUBJECTS.find((item) => item.code === subjectCode);

  const summary = useMemo(() => {
    const evalMap = new Map(
      (report?.topicEvaluations || []).map((item) => [item.topicId, item])
    );

    const states: ProgressMapStageItem[] = topics.map((topic) => {
      const evaluation = evalMap.get(topic.id);
      const recommendedTier = evaluation?.recommendedTier || 'easy';
      const scenario = GAME_SCENARIOS.find(
        (item) => item.topicId === topic.id && item.difficultyTier === recommendedTier
      );
      const rating = ratingForDifficultyTier(recommendedTier);
      const record = scenario
        ? progress[progressKey(scenario.id, rating)] || progress[scenario.id]
        : undefined;
      const status: ProgressMapStageItem['status'] = !scenario
        ? 'content'
        : evaluation && !evaluation.isRealmOpen
          ? 'locked'
          : evaluation?.masteryLevel === 'mastered'
            ? 'mastered'
            : evaluation?.isCurrentLearningNeed
              ? 'priority'
              : record?.completed
                ? 'completed'
                : 'unlocked';

      return { topic, evaluation, scenario, record, status };
    });

    const earnedStars = states.reduce(
      (sum, item) => sum + (item.record?.stars ?? (item.status === 'mastered' ? 3 : 0)),
      0
    );

    return {
      states,
      mastered: states.filter((x) => x.status === 'mastered').length,
      priority: states.filter((x) => x.status === 'priority').length,
      inProgress: states.filter((x) => x.status === 'completed' || x.status === 'unlocked').length,
      avgMastery:
        report && report.topicEvaluations.length > 0 ? report.overallMasteryScore : 0,
      earnedStars,
      maxStars: Math.max(3, states.length * 3),
    };
  }, [topics, progress, report]);

  const totalXp = useMemo(() => calculateCanonicalAdventureXp(progress), [progress]);
  const studentLevel = Math.max(1, Math.floor(totalXp / 500) + 1);
  const studentName = profile?.display_name || 'Student';

  const termLabel = syllabusConfig
    ? `${TERM_PERIOD_LABELS[syllabusConfig.window.activeTerm].label} · Week ${syllabusConfig.window.activeWeek}`
    : 'Loading syllabus...';

  return (
    <RpgProgressWorldMap
      studentName={studentName}
      studentLevel={studentLevel}
      totalXp={totalXp}
      earnedStars={summary.earnedStars}
      maxStars={summary.maxStars}
      avgMastery={summary.avgMastery}
      masteredCount={summary.mastered}
      priorityCount={summary.priority}
      characterConfig={characterConfig}
      subjectCode={subjectCode}
      onSubjectChange={setSubjectCode}
      subjectName={subject?.name || subjectCode}
      termLabel={termLabel}
      stages={summary.states}
      selectedTopicId={selectedTopicId}
      onSelectTopic={setSelectedTopicId}
      loading={loading}
      error={error}
    />
  );
}
