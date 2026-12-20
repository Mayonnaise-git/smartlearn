"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CircleDashed,
  Compass,
  LockKeyhole,
  MapPinned,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { createClient } from '@/lib/supabase/client';
import { CANONICAL_TOPICS, PILOT_SUBJECTS } from '@/lib/constants';
import { GAME_SCENARIOS } from '@/lib/game-engine/scenarios';
import { loadRealmProgressFromSupabase } from '@/lib/game-engine/supabase-progress';
import type { SavedRealmProgress } from '@/lib/game-engine/types';
import type { TopicDifficultyRating } from '@/types';
import {
  buildStudentLearningNeedsReport,
  getTierLabel,
  ratingForDifficultyTier,
} from '@/lib/ai/mastery-engine';
import {
  extractAcademicTopicScores,
  loadSyllabusConfig,
  LoadedSyllabusConfig,
} from '@/lib/ai/syllabus-service';
import { fetchQuestsForSubject, fetchSubmissions } from '@/lib/data-service';
import { TERM_PERIOD_LABELS } from '@/lib/ai/syllabus';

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

    const states = topics.map((topic) => {
      const evaluation = evalMap.get(topic.id);
      const recommendedTier = evaluation?.recommendedTier || 'easy';
      const scenario = GAME_SCENARIOS.find(
        (item) => item.topicId === topic.id && item.difficultyTier === recommendedTier
      );
      const rating = ratingForDifficultyTier(recommendedTier);
      const record = scenario
        ? progress[progressKey(scenario.id, rating)] || progress[scenario.id]
        : undefined;
      const status = !scenario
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

    return {
      states,
      mastered: states.filter((x) => x.status === 'mastered').length,
      priority: states.filter((x) => x.status === 'priority').length,
      inProgress: states.filter((x) => x.status === 'completed' || x.status === 'unlocked').length,
      avgMastery:
        report && report.topicEvaluations.length > 0 ? report.overallMasteryScore : 0,
    };
  }, [topics, progress, report]);

  const termLabel = syllabusConfig
    ? `${TERM_PERIOD_LABELS[syllabusConfig.window.activeTerm].label} · Week ${syllabusConfig.window.activeWeek}`
    : 'Loading syllabus...';

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden border-2 border-amber-700 bg-gradient-to-br from-[#24170e] via-[#172b24] to-[#101b18] p-5 sm:p-7 shadow-xl">
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border border-emerald-300/10" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPinned size={15} /> Syllabus-Aligned Progress Map
              </span>
              <span className="inline-flex items-center gap-1 border border-sky-500/50 bg-sky-950/60 px-2 py-0.5 text-sky-200 tracking-wider">
                <Calendar size={12} /> {termLabel}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-wide text-emerald-50 sm:text-3xl">
              Adventure Mastery Map
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-100/70">
              Your competency- and syllabus-aligned route across {subject?.name}. Learning levels
              automatically advance from Foundational → Intermediate → Advanced based on mastery rules.
            </p>
          </div>
          <Link
            href={`/student/realm?subject=${subjectCode}`}
            className="inline-flex items-center justify-center gap-2 border border-amber-400 bg-amber-400 px-4 py-3 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300"
          >
            Open Adventure Mode <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-emerald-900 bg-[#10231d] p-4">
          <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-200/50">Mastered</p>
          <p className="mt-2 text-2xl font-black text-emerald-300">{loading ? '—' : summary.mastered}</p>
        </div>
        <div className="border border-amber-900 bg-[#281e12] p-4">
          <p className="text-[9px] font-bold uppercase tracking-widest text-amber-200/50">Current Needs</p>
          <p className="mt-2 text-2xl font-black text-amber-300">{loading ? '—' : summary.priority}</p>
        </div>
        <div className="border border-sky-900 bg-[#101e29] p-4">
          <p className="text-[9px] font-bold uppercase tracking-widest text-sky-200/50">Subject Mastery</p>
          <p className="mt-2 text-2xl font-black text-sky-300">{loading ? '—' : `${summary.avgMastery}%`}</p>
        </div>
        <div className="border border-violet-900 bg-[#20172b] p-4">
          <p className="text-[9px] font-bold uppercase tracking-widest text-violet-200/50">Syllabus Topics</p>
          <p className="mt-2 text-2xl font-black text-violet-300">{topics.length}</p>
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        {PILOT_SUBJECTS.map((item) => (
          <button
            key={item.code}
            onClick={() => setSubjectCode(item.code as 'CP1' | 'DS' | 'DBM')}
            className={`border px-4 py-3 text-left transition ${
              subjectCode === item.code
                ? 'border-amber-400 bg-amber-400 text-amber-950'
                : 'border-amber-900 bg-[#21160e] text-amber-100/70 hover:border-amber-600'
            }`}
          >
            <span className="block text-[9px] font-black tracking-widest">{item.code}</span>
            <span className="mt-1 block text-xs font-bold">{item.name}</span>
          </button>
        ))}
      </section>

      <section className="border border-amber-900/70 bg-[#17130f] p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-500">
              Syllabus &amp; Competency Progression
            </p>
            <h2 className="mt-1 text-lg font-black text-amber-50">{subject?.name}</h2>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-amber-100/50">
            <Compass size={15} />
            {topics.length} syllabus topics
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-amber-100/60">
            Loading your syllabus-aligned mastery map...
          </div>
        ) : error ? (
          <div className="border border-red-900 bg-red-950/30 p-4 text-sm text-red-200">{error}</div>
        ) : (
          <div className="relative space-y-3">
            <div className="absolute bottom-8 left-[27px] top-8 w-px bg-gradient-to-b from-emerald-500/60 via-amber-500/30 to-transparent" />
            {summary.states.map(({ topic, evaluation, scenario, record, status }, index) => {
              const mastered = status === 'mastered';
              const priority = status === 'priority';
              const locked = status === 'locked';
              const Icon = locked ? LockKeyhole : mastered ? CheckCircle2 : priority ? ShieldCheck : scenario ? CircleDashed : LockKeyhole;
              return (
                <div
                  key={topic.id}
                  className={`relative flex flex-col sm:flex-row gap-4 border p-4 ${
                    locked
                      ? 'border-stone-800 bg-[#141312] opacity-80'
                      : mastered
                        ? 'border-emerald-700/70 bg-emerald-950/25'
                        : priority
                          ? 'border-amber-500/70 bg-amber-950/20'
                          : 'border-sky-800/60 bg-sky-950/15'
                  }`}
                >
                  <div
                    className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center border-2 bg-[#17130f] ${
                      locked
                        ? 'border-rose-700 text-rose-400'
                        : mastered
                          ? 'border-emerald-400 text-emerald-300'
                          : priority
                            ? 'border-amber-400 text-amber-300'
                            : 'border-sky-400 text-sky-300'
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] font-black tracking-widest text-amber-500">
                        REALM {String(index + 1).padStart(2, '0')}
                      </span>
                      {evaluation && (
                        <>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 border border-sky-700/80 bg-sky-950/70 text-sky-200">
                            {evaluation.alignment.cloCode} · {evaluation.alignment.termPeriod.toUpperCase()} W
                            {evaluation.alignment.weekStart}–W{evaluation.alignment.weekEnd}
                          </span>
                          {evaluation.competencies.map((c) => (
                            <span
                              key={c.id}
                              className="text-[9px] font-bold px-1.5 py-0.5 border border-emerald-700/80 bg-emerald-950/70 text-emerald-200"
                            >
                              {c.code}
                            </span>
                          ))}
                          {evaluation.isCurrentLearningNeed && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 border border-amber-400 bg-amber-950 text-amber-300">
                              Current Learning Need
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-black text-amber-50">{topic.realm_title}</h3>
                    <p className="mt-0.5 text-xs font-semibold text-amber-100/85">{topic.name}</p>
                    <p className="mt-1 text-[11px] leading-5 text-amber-100/55">
                      {evaluation?.alignment.cloStatement || topic.description}
                    </p>

                    {evaluation && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[10px]">
                        <span className="font-bold text-emerald-300">
                          Mastery: {evaluation.masteryScore}% ({evaluation.masteryLevel.toUpperCase()})
                        </span>
                        <span className="text-amber-300">
                          Assigned Level: {getTierLabel(evaluation.recommendedTier)}
                        </span>
                        <span className="text-sky-200/80">
                          Unlocked: {evaluation.unlockedTiers.join(' → ')}
                        </span>
                      </div>
                    )}

                    {evaluation?.nextUnlockRule && (
                      <p className="mt-1 text-[10px] text-amber-200/65">
                        Mastery Rule: {evaluation.nextUnlockRule}
                      </p>
                    )}

                    {record && (
                      <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-emerald-200/80">
                        <span>{record.bestScore}% best score</span>
                        <span>{record.xp} XP</span>
                        <span>{record.stars} stars</span>
                        {record.relicUnlocked && (
                          <span className="inline-flex items-center gap-1">
                            <Trophy size={11} /> Relic earned
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {locked ? (
                    <div className="my-auto shrink-0 border border-rose-800/80 bg-rose-950/40 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-rose-200 text-center max-w-[200px]">
                      {evaluation?.lockReason || 'Locked by syllabus'}
                    </div>
                  ) : scenario && (
                    <Link
                      href={`/student/realm?subject=${subjectCode}&scenario=${encodeURIComponent(scenario.id)}`}
                      className={`my-auto inline-flex shrink-0 items-center gap-1 border px-3 py-2 text-[9px] font-black uppercase tracking-wider ${
                        priority
                          ? 'border-amber-400 bg-amber-400 text-amber-950 hover:bg-amber-300'
                          : 'border-sky-500/70 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20'
                      }`}
                    >
                      {mastered ? 'Replay' : 'Play Assigned Level'} <ArrowRight size={12} />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 text-[10px] leading-5 text-amber-100/45">
        <Sparkles size={13} className="mt-0.5 shrink-0" />
        This map aligns Adventure Mode realms with PLMun CITCS Program Competencies (PO1–PO5), Course
        Learning Outcomes, and the active syllabus timeline. Difficulty tiers unlock strictly by mastery rules.
      </p>
    </div>
  );
}
