'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  ArrowRight,
  Clock,
  CheckCircle2,
  BookOpen,
  Calendar,
  Lock,
  Filter,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { Subject, Quest } from '@/types';
import {
  fetchAllSubjects,
  fetchQuestsForSubject,
  fetchSubmissions,
  fetchStudentEnrollments,
  ExtendedSubmission,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { loadRealmProgressFromSupabase } from '@/lib/game-engine/supabase-progress';
import {
  buildStudentLearningNeedsReport,
  getTierLabel,
  StudentLearningNeedsReport,
} from '@/lib/ai/mastery-engine';
import {
  evaluateWeeklyQuestSlots,
  extractAcademicTopicScores,
  loadSyllabusConfig,
  LoadedSyllabusConfig,
} from '@/lib/ai/syllabus-service';
import { TERM_PERIOD_LABELS } from '@/lib/ai/syllabus';

type WeekFilterMode = 'all' | 'current' | 'past_and_current' | `week:${number}`;

export default function StudentQuestsPage() {
  const { profile } = useProfile();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [syllabusConfig, setSyllabusConfig] = useState<LoadedSyllabusConfig | null>(null);
  const [needsReport, setNeedsReport] = useState<StudentLearningNeedsReport | null>(null);
  const [weekFilter, setWeekFilter] = useState<WeekFilterMode>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [allSubjects, allQuests, submissionData, enrollments, loadedSyllabus, realmProgress] =
        await Promise.all([
          fetchAllSubjects(),
          fetchQuestsForSubject(),
          fetchSubmissions(undefined, profile.id),
          fetchStudentEnrollments(profile.id),
          loadSyllabusConfig(),
          loadRealmProgressFromSupabase(profile.id).catch(() => ({})),
        ]);

      const enrolledIds = new Set(enrollments.map((enrollment) => enrollment.subject_id));
      const academicSubjects = allSubjects.filter((subject) => enrolledIds.has(subject.id));
      const academicIds = new Set(academicSubjects.map((subject) => subject.id));
      const availableAcademicQuests = allQuests.filter(
        (quest) => academicIds.has(quest.subject_id) && quest.is_published !== false
      );

      const mySubmissions = submissionData.filter(
        (submission) => submission.student_id === profile.id
      );

      const academicScores = extractAcademicTopicScores(mySubmissions, allQuests);
      const report = buildStudentLearningNeedsReport({
        realmProgress,
        academicScores,
        syllabusWindow: loadedSyllabus.window,
        alignments: loadedSyllabus.alignments,
        competencies: loadedSyllabus.competencies,
      });

      setSubjects(academicSubjects);
      setQuests(availableAcademicQuests);
      setSubmissions(mySubmissions);
      setSyllabusConfig(loadedSyllabus);
      setNeedsReport(report);
    } catch (err) {
      console.error('Error loading student quests:', err);
      setError('Unable to load your quests right now. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeSubscription(
    [
      'SUBJECTS_UPDATED',
      'ENROLLMENTS_UPDATED',
      'QUESTS_UPDATED',
      'SUBMISSIONS_UPDATED',
      'ALL_DATA_CLEARED',
    ],
    () => {
      void loadData();
    }
  );

  const getSubject = useCallback(
    (quest: Quest) =>
      subjects.find(
        (subject) =>
          subject.id === quest.subject_id ||
          subject.code === (quest as any).subject_code
      ),
    [subjects]
  );

  const getSubjectCode = useCallback(
    (quest: Quest) =>
      (quest as any).subject_code || getSubject(quest)?.code || 'CP1',
    [getSubject]
  );

  const submissionByQuestId = useMemo(() => {
    const map = new Map<string, ExtendedSubmission>();
    submissions.forEach((sub) => map.set(sub.quest_id, sub));
    return map;
  }, [submissions]);

  // Steady chronological weekly quest slots (1 quest = 1 week, synced to professor realm controls)
  const weeklySlots = useMemo(() => {
    if (!syllabusConfig) return [];
    return evaluateWeeklyQuestSlots({
      quests,
      alignments: syllabusConfig.alignments,
      syllabusWindow: syllabusConfig.window,
      getSubjectCode,
    });
  }, [quests, syllabusConfig, getSubjectCode]);

  const activeWeek = syllabusConfig?.window.activeWeek ?? 1;

  // Apply Week 1-18 student filter
  const filteredSlots = useMemo(() => {
    if (weekFilter === 'all') return weeklySlots;
    if (weekFilter === 'current') return weeklySlots.filter((s) => s.weekNumber === activeWeek);
    if (weekFilter === 'past_and_current') return weeklySlots.filter((s) => s.weekNumber <= activeWeek);
    if (weekFilter.startsWith('week:')) {
      const targetWeek = Number(weekFilter.replace('week:', ''));
      return weeklySlots.filter((s) => s.weekNumber === targetWeek);
    }
    return weeklySlots;
  }, [weeklySlots, weekFilter, activeWeek]);

  // Summary counts across all weekly slots
  const summaryCounts = useMemo(() => {
    let completed = 0;
    let pending = 0;
    let open = 0;
    let locked = 0;
    let closed = 0;

    for (const slot of weeklySlots) {
      const sub = submissionByQuestId.get(slot.quest.id);
      if (sub && (sub.status === 'approved' || sub.status === 'graded')) {
        completed += 1;
      } else if (sub && sub.status === 'pending') {
        pending += 1;
      } else if (slot.accessState === 'closed') {
        closed += 1;
      } else if (slot.accessState === 'locked') {
        locked += 1;
      } else {
        open += 1;
      }
    }
    return { completed, pending, open, locked, closed };
  }, [weeklySlots, submissionByQuestId]);

  const evalByTopicId = useMemo(() => {
    const map = new Map<string, (NonNullable<typeof needsReport>['topicEvaluations'])[number]>();
    needsReport?.topicEvaluations.forEach((item) => map.set(item.topicId, item));
    return map;
  }, [needsReport]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header Banner */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
        style={{
          background: 'linear-gradient(180deg, #2b1c11 0%, #170d07 100%)',
          border: '2px solid #5a381f',
          boxShadow: 'inset 0 0 0 2px #382314, 0 4px 12px rgba(0,0,0,0.5)',
        }}
      >
        <div>
          <h1
            className="text-sm sm:text-base font-bold text-yellow-300 flex items-center gap-2 uppercase"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            <Compass className="w-5 h-5 text-amber-400" />
            Quest Board
          </h1>
          <p className="text-xs text-amber-200/75 mt-3 max-w-2xl">
            Weekly professor activities in chronological syllabus order (Weeks 1–18). All completed, pending, and untaken quests remain visible in their designated week slots, synced to your professor&apos;s realm Open / Lock / Close controls.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-[9px] font-bold">
          {syllabusConfig && (
            <span className="inline-flex items-center gap-1 px-3 py-2 bg-sky-950 text-sky-200 border border-sky-600">
              <Calendar className="w-3 h-3" />
              {(TERM_PERIOD_LABELS[syllabusConfig.window.activeTerm]?.label ||
                syllabusConfig.window.activeTerm.toUpperCase())}{' '}
              · Week {activeWeek}
            </span>
          )}
          <span className="px-2.5 py-2 bg-amber-950 text-amber-300 border border-amber-600">
            {summaryCounts.open} OPEN
          </span>
          <span className="px-2.5 py-2 bg-emerald-950 text-emerald-300 border border-emerald-700">
            {summaryCounts.completed} DONE
          </span>
          <span className="px-2.5 py-2 bg-slate-900 text-slate-300 border border-slate-700">
            {summaryCounts.locked} LOCKED
          </span>
          {summaryCounts.closed > 0 && (
            <span className="px-2.5 py-2 bg-rose-950 text-rose-200 border border-rose-700">
              {summaryCounts.closed} CLOSED
            </span>
          )}
        </div>
      </div>

      {/* Week 1–18 Filter Bar */}
      {!loading && !error && subjects.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 p-3.5"
          style={{
            background: 'linear-gradient(180deg, #1b120b 0%, #120b06 100%)',
            border: '2px solid #4e3019',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300 mr-1">
              <Filter className="w-3.5 h-3.5" /> Filter by Week:
            </span>
            <button
              type="button"
              onClick={() => setWeekFilter('all')}
              className={`border px-3 py-1.5 text-[10px] font-bold uppercase transition ${
                weekFilter === 'all'
                  ? 'border-amber-400 bg-amber-400 text-amber-950'
                  : 'border-amber-900/70 bg-[#24160c] text-amber-200/80 hover:border-amber-500'
              }`}
            >
              All Weeks (1–18)
            </button>
            <button
              type="button"
              onClick={() => setWeekFilter('current')}
              className={`border px-3 py-1.5 text-[10px] font-bold uppercase transition ${
                weekFilter === 'current'
                  ? 'border-sky-400 bg-sky-400 text-slate-950'
                  : 'border-amber-900/70 bg-[#24160c] text-sky-200/80 hover:border-sky-500'
              }`}
            >
              Current Week (W{activeWeek})
            </button>
            <button
              type="button"
              onClick={() => setWeekFilter('past_and_current')}
              className={`border px-3 py-1.5 text-[10px] font-bold uppercase transition ${
                weekFilter === 'past_and_current'
                  ? 'border-emerald-400 bg-emerald-400 text-emerald-950'
                  : 'border-amber-900/70 bg-[#24160c] text-emerald-200/80 hover:border-emerald-500'
              }`}
            >
              Past &amp; Current (W1–W{activeWeek})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="quest-week-select" className="text-[10px] font-bold uppercase text-amber-200/70">
              Jump to Week:
            </label>
            <select
              id="quest-week-select"
              value={weekFilter.startsWith('week:') ? weekFilter : ''}
              onChange={(e) => {
                const val = e.target.value;
                setWeekFilter(val ? (val as WeekFilterMode) : 'all');
              }}
              className="border border-amber-800 bg-[#0d0804] px-2.5 py-1.5 text-xs text-amber-100 focus:outline-none focus:border-amber-400"
            >
              <option value="">Select Week 1–18…</option>
              {Array.from({ length: 18 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={`week:${w}`}>
                  Week {w} ({w <= 6 ? 'Prelim' : w <= 12 ? 'Midterm' : 'Finals'})
                  {w === activeWeek ? ' ★ Current' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-amber-300 font-mono font-bold">
          Loading your weekly quests...
        </div>
      ) : error ? (
        <div className="p-6 text-center text-sm text-red-300 bg-red-950/30 border border-red-800">
          {error}
          <button
            type="button"
            onClick={() => void loadData()}
            className="block mx-auto mt-3 px-4 py-2 text-xs font-bold text-yellow-950 bg-amber-400 hover:bg-amber-300"
          >
            Try Again
          </button>
        </div>
      ) : subjects.length === 0 ? (
        <div
          className="p-8 text-center flex flex-col items-center gap-3"
          style={{
            background: '#150c06',
            border: '2px dashed #4e3019',
          }}
        >
          <BookOpen className="w-10 h-10 text-amber-500/50" />
          <h2
            className="text-sm font-bold text-yellow-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Not Enrolled in Academic Subjects Yet
          </h2>
          <p className="text-xs text-amber-200/70 max-w-md">
            Enroll in Computer Programming 1 on your Student Dashboard to access professor-posted weekly activities.
          </p>
          <Link
            href="/student"
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 text-[9px] font-bold uppercase text-amber-950 bg-gradient-to-b from-yellow-300 to-amber-500"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Go to Dashboard <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : filteredSlots.length === 0 ? (
        <div
          className="p-8 text-center flex flex-col items-center gap-3"
          style={{ background: '#140b05', border: '2px dashed #4e3019' }}
        >
          <Calendar className="w-8 h-8 text-amber-400/60" />
          <p className="text-xs text-amber-200/75 font-mono">
            No quests are assigned to this week filter yet.
          </p>
          {weekFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setWeekFilter('all')}
              className="border border-amber-400 bg-amber-400 px-3 py-1.5 text-[10px] font-black uppercase text-amber-950"
            >
              Show All Weeks (1–18)
            </button>
          )}
        </div>
      ) : (
        /* Unified Google Classroom-Style Chronological Weekly Feed */
        <section className="flex flex-col gap-3">
          {filteredSlots.map((slot) => {
            const { quest, weekNumber, alignment, accessState, statusReason } = slot;
            const subject = getSubject(quest);
            const subjectCode = getSubjectCode(quest);
            const sub = submissionByQuestId.get(quest.id);
            const isCompleted = Boolean(sub && (sub.status === 'approved' || sub.status === 'graded'));
            const isPending = Boolean(sub && sub.status === 'pending');
            const evalItem = slot.topicId ? evalByTopicId.get(slot.topicId) : null;
            const isCurrentWeek = weekNumber === activeWeek;
            const isPastUntaken = !isCompleted && !isPending && accessState === 'open' && weekNumber < activeWeek;

            const cardBorder = isCompleted
              ? 'border-emerald-600/80 bg-gradient-to-r from-[#0e261b] to-[#091811]'
              : isPending
                ? 'border-amber-500/70 bg-gradient-to-r from-[#24190a] to-[#140e06]'
                : accessState === 'closed'
                  ? 'border-stone-700 bg-gradient-to-r from-[#171917] to-[#0f110f] opacity-85'
                  : accessState === 'locked'
                    ? 'border-slate-700/80 bg-gradient-to-r from-[#13161d] to-[#0c0e13] opacity-80'
                    : isCurrentWeek
                      ? 'border-amber-400 bg-gradient-to-r from-[#27180c] to-[#160d06]'
                      : 'border-[#52341d] bg-gradient-to-r from-[#211309] to-[#150a04]';

            return (
              <article
                key={quest.id}
                className={`border-2 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition ${cardBorder}`}
              >
                {/* Left: Week Slot Badge + Quest Details */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {/* Steady Week Slot Indicator */}
                  <div
                    className={`shrink-0 w-16 py-2.5 text-center border-2 ${
                      isCompleted
                        ? 'border-emerald-500 bg-emerald-950/80 text-emerald-200'
                        : isCurrentWeek && accessState === 'open'
                          ? 'border-amber-400 bg-amber-950/90 text-amber-200'
                          : accessState === 'locked' || accessState === 'closed'
                            ? 'border-stone-700 bg-stone-900 text-stone-400'
                            : 'border-amber-800 bg-[#1a0f07] text-amber-300'
                    }`}
                  >
                    <span className="block text-[8px] font-black uppercase tracking-widest opacity-80">
                      WEEK
                    </span>
                    <span className="block text-lg font-black leading-tight">
                      {String(weekNumber).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* Top Tags Row */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      <span
                        className="text-[8px] px-2 py-0.5 bg-sky-950 text-sky-300 border border-sky-600 font-bold"
                        style={{ fontFamily: "'Press Start 2P', monospace" }}
                      >
                        {subjectCode.toUpperCase()}
                      </span>
                      {alignment && (
                        <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-950/80 text-emerald-200 border border-emerald-700/80">
                          {alignment.cloCode} · {alignment.competencyIds.join(', ')}
                        </span>
                      )}
                      {isCurrentWeek && accessState === 'open' && !isCompleted && (
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-amber-400 text-amber-950">
                          Current Week
                        </span>
                      )}
                      {isPastUntaken && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-amber-950 text-amber-300 border border-amber-500/80">
                          <AlertCircle className="w-3 h-3" /> Not Taken Yet (Past Week)
                        </span>
                      )}
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/70">
                          <CheckCircle2 className="w-3 h-3" /> Completed
                          {sub?.score != null ? ` · ${sub.score}/${quest.max_score || 100}` : ''}
                        </span>
                      )}
                      {isPending && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-amber-500/20 text-amber-200 border border-amber-500/70">
                          <Clock className="w-3 h-3" /> Pending Review
                        </span>
                      )}
                      {!isCompleted && !isPending && accessState === 'locked' && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-slate-900 text-slate-300 border border-slate-600">
                          <Lock className="w-3 h-3" /> Locked
                        </span>
                      )}
                      {!isCompleted && !isPending && accessState === 'closed' && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-rose-950 text-rose-200 border border-rose-700">
                          <XCircle className="w-3 h-3" /> Closed
                        </span>
                      )}
                    </div>

                    <h3 className={`text-sm font-bold ${isCompleted ? 'text-emerald-100' : accessState !== 'open' ? 'text-stone-300' : 'text-yellow-200'}`}>
                      {quest.title}
                    </h3>
                    <p className="text-[11px] text-sky-200/70 mt-0.5">
                      {subject?.name || 'Computer Programming 1'}
                      {evalItem && (
                        <span className="text-amber-300/80">
                          {' '}· {evalItem.realmTitle} ({evalItem.topicName})
                        </span>
                      )}
                    </p>
                    {evalItem && (
                      <p className="text-[10px] text-emerald-200/75 mt-1">
                        Mastery: <strong>{evalItem.masteryScore}%</strong> · Level:{' '}
                        <strong>{getTierLabel(evalItem.recommendedTier)}</strong>
                      </p>
                    )}
                    <p className="text-xs text-amber-200/65 line-clamp-2 mt-1.5">
                      {quest.description || 'Complete the instructions inside this quest.'}
                    </p>
                    {!isCompleted && !isPending && statusReason && (
                      <p className="text-[11px] text-rose-300/90 mt-1.5 font-mono">
                        {statusReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Action Column */}
                <div className="shrink-0 flex flex-col items-stretch sm:items-end justify-center gap-2 lg:min-w-[190px]">
                  {isCompleted ? (
                    <Link
                      href={`/student/subjects/${String(subjectCode).toLowerCase()}/quests/${quest.id}`}
                      className="inline-flex items-center justify-center gap-1.5 border border-emerald-500/70 bg-emerald-950/70 px-4 py-2 text-[10px] font-black uppercase tracking-wider text-emerald-200 hover:bg-emerald-900/70"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> View Submission
                    </Link>
                  ) : isPending ? (
                    <Link
                      href={`/student/subjects/${String(subjectCode).toLowerCase()}/quests/${quest.id}`}
                      className="inline-flex items-center justify-center gap-1.5 border border-amber-500/70 bg-amber-950/70 px-4 py-2 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-900/70"
                    >
                      <Clock className="w-3.5 h-3.5" /> Submitted · Review
                    </Link>
                  ) : accessState === 'closed' ? (
                    <div className="inline-flex items-center justify-center gap-1.5 border border-rose-800 bg-rose-950/50 px-4 py-2 text-[10px] font-black uppercase tracking-wider text-rose-200">
                      <XCircle className="w-3.5 h-3.5" /> Period Closed
                    </div>
                  ) : accessState === 'locked' ? (
                    <div className="inline-flex items-center justify-center gap-1.5 border border-slate-700 bg-slate-900/80 px-4 py-2 text-[10px] font-black uppercase tracking-wider text-slate-300">
                      <Lock className="w-3.5 h-3.5" /> Locked (W{weekNumber})
                    </div>
                  ) : (
                    <Link
                      href={`/student/subjects/${String(subjectCode).toLowerCase()}/quests/${quest.id}`}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 bg-gradient-to-b from-yellow-400 to-amber-500 text-amber-950 font-bold text-[9px] uppercase tracking-wider hover:brightness-110 active:translate-y-0.5"
                      style={{
                        fontFamily: "'Press Start 2P', monospace",
                        boxShadow: '0 3px 0 #78350f, inset 0 1px 0 #fef08a',
                      }}
                    >
                      Accept Quest <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
