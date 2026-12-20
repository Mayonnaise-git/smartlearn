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
  ScrollText,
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

const TILT_CLASSES = [
  'sm:-rotate-[0.9deg]',
  'sm:rotate-[0.8deg]',
  'sm:-rotate-[0.5deg]',
  'sm:rotate-[1deg]',
  'sm:-rotate-[0.7deg]',
];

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

  // Apply Week 1–18 student filter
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
          border: '2px solid #7c4d28',
          boxShadow: 'inset 0 0 0 2px #382314, 0 6px 16px rgba(0,0,0,0.55)',
        }}
      >
        <div>
          <h1
            className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2 uppercase"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            <Compass className="w-5 h-5 text-amber-400" />
            Guild Quest Board
          </h1>
          <p className="text-xs text-amber-100/75 mt-3 max-w-2xl">
            Weekly professor quests pinned in chronological syllabus order (Weeks 1–18). Past and completed notices remain posted on the board and stay synced to your professor&apos;s realm controls.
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
            background: 'linear-gradient(180deg, #21150c 0%, #140c06 100%)',
            border: '2px solid #5e3a1e',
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
                  : 'border-amber-900/70 bg-[#2a1a0e] text-amber-200/80 hover:border-amber-500'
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
                  : 'border-amber-900/70 bg-[#2a1a0e] text-sky-200/80 hover:border-sky-500'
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
                  : 'border-amber-900/70 bg-[#2a1a0e] text-emerald-200/80 hover:border-emerald-500'
              }`}
            >
              Past &amp; Current (W1–W{activeWeek})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="quest-week-select" className="text-[10px] font-bold uppercase text-amber-200/75">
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
          Loading pinned notices on the Quest Board...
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
            Enroll in Computer Programming 1 on your Student Dashboard to view professor-posted quests on the board.
          </p>
          <Link
            href="/student"
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 text-[9px] font-bold uppercase text-amber-950 bg-gradient-to-b from-yellow-300 to-amber-500"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Go to Dashboard <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        /* ── WOODEN RPG GUILD NOTICE BOARD FRAME ── */
        <section
          className="relative overflow-hidden p-5 sm:p-7"
          style={{
            background:
              'repeating-linear-gradient(90deg, #2b1c12 0px, #2b1c12 78px, #23160d 78px, #23160d 80px)',
            border: '6px solid #4e311c',
            boxShadow:
              'inset 0 0 0 2px #7c4f2a, inset 0 12px 32px rgba(0,0,0,0.65), 0 12px 28px rgba(0,0,0,0.6)',
          }}
        >
          {/* Decorative Iron Corner Rivets */}
          <span className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 rounded-full border border-stone-500 bg-stone-700 shadow-inner" />
          <span className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 rounded-full border border-stone-500 bg-stone-700 shadow-inner" />
          <span className="pointer-events-none absolute left-2.5 bottom-2.5 h-3 w-3 rounded-full border border-stone-500 bg-stone-700 shadow-inner" />
          <span className="pointer-events-none absolute right-2.5 bottom-2.5 h-3 w-3 rounded-full border border-stone-500 bg-stone-700 shadow-inner" />

          {filteredSlots.length === 0 ? (
            <div className="my-6 p-8 text-center flex flex-col items-center gap-3 border-2 border-dashed border-amber-700/60 bg-black/35">
              <Calendar className="w-8 h-8 text-amber-400/70" />
              <p className="text-xs text-amber-100/80 font-mono">
                No quest notices are pinned for this week filter yet.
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
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredSlots.map((slot, idx) => {
                const { quest, weekNumber, alignment, accessState, statusReason } = slot;
                const subject = getSubject(quest);
                const subjectCode = getSubjectCode(quest);
                const sub = submissionByQuestId.get(quest.id);
                const isCompleted = Boolean(sub && (sub.status === 'approved' || sub.status === 'graded'));
                const isPending = Boolean(sub && sub.status === 'pending');
                const evalItem = slot.topicId ? evalByTopicId.get(slot.topicId) : null;
                const isCurrentWeek = weekNumber === activeWeek;
                const isPastUntaken = !isCompleted && !isPending && accessState === 'open' && weekNumber < activeWeek;
                const isSealed = !isCompleted && !isPending && (accessState === 'locked' || accessState === 'closed');
                const tiltClass = TILT_CLASSES[idx % TILT_CLASSES.length];

                return (
                  <article
                    key={quest.id}
                    className={`group relative flex flex-col justify-between p-5 pt-7 transition-all duration-200 hover:rotate-0 hover:-translate-y-1 ${tiltClass} ${
                      isSealed
                        ? 'border-2 border-stone-600/80 text-stone-200'
                        : 'border-2 border-[#b89558] text-[#2a1b0e]'
                    }`}
                    style={
                      isSealed
                        ? {
                            background: 'linear-gradient(175deg, #272524 0%, #1c1a19 100%)',
                            boxShadow: '0 8px 16px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.06)',
                          }
                        : {
                            background:
                              'linear-gradient(175deg, #f5e7c4 0%, #ead5a7 60%, #dfc48e 100%)',
                            boxShadow:
                              '0 8px 18px rgba(0,0,0,0.5), inset 0 0 24px rgba(139,90,43,0.16)',
                          }
                    }
                  >
                    {/* Top Center Metallic Push-Pin / Nail */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 flex flex-col items-center"
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full border shadow-md ${
                          isCompleted
                            ? 'border-emerald-800 bg-emerald-500'
                            : isCurrentWeek && !isSealed
                              ? 'border-amber-900 bg-amber-400'
                              : isSealed
                                ? 'border-stone-500 bg-stone-600'
                                : 'border-red-950 bg-red-600'
                        }`}
                      />
                    </div>

                    {/* Top-Right Week Wax Tag */}
                    <div
                      className={`absolute right-3 top-2.5 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border ${
                        isCurrentWeek && !isSealed
                          ? 'border-amber-700 bg-amber-500 text-amber-950'
                          : isSealed
                            ? 'border-stone-600 bg-stone-800 text-stone-300'
                            : 'border-[#9c7840] bg-[#d6b77b] text-[#2a1b0e]'
                      }`}
                    >
                      WEEK {String(weekNumber).padStart(2, '0')}
                    </div>

                    {/* Completed Circular Ink Stamp Overlay (RPG Quest Board style) */}
                    {isCompleted && (
                      <div className="pointer-events-none absolute right-4 bottom-16 z-10 -rotate-12 select-none">
                        <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full border-[3px] border-dashed border-orange-700/80 bg-orange-600/15 text-center shadow-sm">
                          <span className="text-[8px] font-black uppercase tracking-widest text-orange-800">
                            MISSION
                          </span>
                          <span className="text-[10px] font-black uppercase text-orange-900 leading-tight">
                            COMPLETED
                          </span>
                          {sub?.score != null && (
                            <span className="mt-0.5 text-[9px] font-black text-orange-800">
                              {sub.score}/{quest.max_score || 100}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Pending Review Stamp */}
                    {isPending && (
                      <div className="pointer-events-none absolute right-4 bottom-16 z-10 -rotate-12 select-none">
                        <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-dashed border-amber-800/80 bg-amber-600/15 text-center">
                          <span className="text-[8px] font-black uppercase tracking-wider text-amber-900">
                            UNDER
                          </span>
                          <span className="text-[9px] font-black uppercase text-amber-950">
                            REVIEW
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Card Content */}
                    <div className="relative z-0">
                      {/* Emblem + Metadata */}
                      <div className="flex items-center gap-2.5 mb-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${
                            isCompleted
                              ? 'border-emerald-700 bg-emerald-700/15 text-emerald-800'
                              : isSealed
                                ? 'border-stone-600 bg-stone-800 text-stone-400'
                                : 'border-[#8a6532] bg-[#8a6532]/15 text-[#5c3d16]'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : accessState === 'closed' && isSealed ? (
                            <XCircle className="w-4 h-4 text-rose-400" />
                          ) : isSealed ? (
                            <Lock className="w-4 h-4 text-amber-400" />
                          ) : (
                            <ScrollText className="w-4 h-4" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`text-[8px] font-black uppercase px-1.5 py-0.5 ${
                                isSealed
                                  ? 'bg-stone-800 text-stone-300 border border-stone-600'
                                  : 'bg-[#3b2511] text-amber-200'
                              }`}
                            >
                              {subjectCode.toUpperCase()}
                            </span>
                            {alignment && (
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 border ${
                                  isSealed
                                    ? 'border-stone-700 bg-stone-900 text-stone-400'
                                    : 'border-[#9c7840] bg-[#e5cc97] text-[#3b2511]'
                                }`}
                              >
                                {alignment.cloCode}
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[10px] font-semibold truncate mt-0.5 ${
                              isSealed ? 'text-stone-400' : 'text-[#6a481e]'
                            }`}
                          >
                            {evalItem ? evalItem.realmTitle : subject?.name || 'Computer Programming 1'}
                          </p>
                        </div>
                      </div>

                      {/* Quest Title */}
                      <h3
                        className={`text-sm font-black leading-snug ${
                          isSealed ? 'text-stone-200' : 'text-[#241508]'
                        }`}
                      >
                        {quest.title}
                      </h3>

                      {/* Status Notice Strip */}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {isCurrentWeek && accessState === 'open' && !isCompleted && !isPending && (
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 bg-emerald-800 text-emerald-100">
                            Active This Week
                          </span>
                        )}
                        {isPastUntaken && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-amber-800 text-amber-100">
                            <AlertCircle className="w-3 h-3" /> Not Taken Yet
                          </span>
                        )}
                        {isSealed && accessState === 'locked' && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-slate-800 text-amber-300 border border-slate-600">
                            <Lock className="w-3 h-3" /> Locked · Opens W{weekNumber}
                          </span>
                        )}
                        {isSealed && accessState === 'closed' && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-rose-950 text-rose-200 border border-rose-700">
                            <XCircle className="w-3 h-3" /> Realm Closed
                          </span>
                        )}
                      </div>

                      {/* Description */}
                      <p
                        className={`mt-2.5 text-xs leading-5 line-clamp-3 ${
                          isSealed ? 'text-stone-400' : 'text-[#4a3217]'
                        }`}
                      >
                        {quest.description || 'Complete the instructions inside this quest notice.'}
                      </p>

                      {evalItem && !isSealed && (
                        <p className="mt-2 text-[10px] font-semibold text-[#5e3d17] border-t border-[#c4a163] pt-2">
                          Mastery: <strong>{evalItem.masteryScore}%</strong> · {getTierLabel(evalItem.recommendedTier)}
                        </p>
                      )}

                      {isSealed && statusReason && (
                        <p className="mt-2.5 text-[10px] font-mono text-rose-300/90 border-t border-stone-700 pt-2">
                          {statusReason}
                        </p>
                      )}
                    </div>

                    {/* Footer Action */}
                    <div
                      className={`mt-4 pt-3 border-t ${
                        isSealed ? 'border-stone-700' : 'border-[#c4a163]'
                      }`}
                    >
                      {isCompleted ? (
                        <Link
                          href={`/student/subjects/${String(subjectCode).toLowerCase()}/quests/${quest.id}`}
                          className="w-full py-2 px-3 flex items-center justify-center gap-1.5 border-2 border-emerald-800 bg-emerald-700 text-emerald-50 text-[10px] font-black uppercase tracking-wider hover:bg-emerald-600"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> View Completed Quest
                        </Link>
                      ) : isPending ? (
                        <Link
                          href={`/student/subjects/${String(subjectCode).toLowerCase()}/quests/${quest.id}`}
                          className="w-full py-2 px-3 flex items-center justify-center gap-1.5 border-2 border-amber-800 bg-amber-700 text-amber-50 text-[10px] font-black uppercase tracking-wider hover:bg-amber-600"
                        >
                          <Clock className="w-3.5 h-3.5" /> Pending Review
                        </Link>
                      ) : accessState === 'closed' ? (
                        <div className="w-full py-2 px-3 flex items-center justify-center gap-1.5 border border-rose-800 bg-rose-950/60 text-rose-200 text-[10px] font-black uppercase tracking-wider">
                          <XCircle className="w-3.5 h-3.5" /> Notice Closed
                        </div>
                      ) : accessState === 'locked' ? (
                        <div className="w-full py-2 px-3 flex items-center justify-center gap-1.5 border border-stone-700 bg-stone-900 text-stone-400 text-[10px] font-black uppercase tracking-wider">
                          <Lock className="w-3.5 h-3.5" /> Sealed Until Week {weekNumber}
                        </div>
                      ) : (
                        <Link
                          href={`/student/subjects/${String(subjectCode).toLowerCase()}/quests/${quest.id}`}
                          className="w-full py-2.5 px-3 flex items-center justify-center gap-1.5 bg-[#3b2511] text-amber-200 border-2 border-[#231407] font-bold text-[9px] uppercase tracking-wider hover:bg-[#523418] transition"
                          style={{ fontFamily: "'Press Start 2P', monospace" }}
                        >
                          Take Quest <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Bottom Board Progress Footer (just like the reference board!) */}
          <div className="mt-7 flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-3 border-2 border-[#6e4625] bg-[#170e07]/90 px-5 py-2 text-[11px] font-mono text-amber-200/90 shadow-lg">
              <span>
                Active Syllabus: <strong className="text-amber-300">Week {activeWeek}</strong>
              </span>
              <span className="text-amber-700">&middot;</span>
              <span>
                Quest Progress:{' '}
                <strong className="text-emerald-300">
                  {summaryCounts.completed}/{weeklySlots.length}
                </strong>{' '}
                completed
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
