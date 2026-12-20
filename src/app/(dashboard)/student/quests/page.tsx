'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  ArrowRight,
  Clock,
  CheckCircle2,
  BookOpen,
  Sparkles,
  Brain,
  Calendar,
  Lock,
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
  extractAcademicTopicScores,
  loadSyllabusConfig,
  resolveQuestTopicId,
} from '@/lib/ai/syllabus-service';
import { TERM_PERIOD_LABELS } from '@/lib/ai/syllabus';

export default function StudentQuestsPage() {
  const { profile } = useProfile();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [needsReport, setNeedsReport] = useState<StudentLearningNeedsReport | null>(null);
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
      const [allSubjects, allQuests, submissionData, enrollments, syllabusConfig, realmProgress] = await Promise.all([
        fetchAllSubjects(),
        fetchQuestsForSubject(),
        fetchSubmissions(undefined, profile.id),
        fetchStudentEnrollments(profile.id),
        loadSyllabusConfig(),
        loadRealmProgressFromSupabase(profile.id).catch(() => ({})),
      ]);

      // Adventure Mode uses the same core subject codes (CP1, DS, DBM),
      // but its learning content is separate from professor-managed quests.
      // Identify academic subjects by the student's actual enrollment records,
      // not by excluding the core subject codes.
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
        syllabusWindow: syllabusConfig.window,
        alignments: syllabusConfig.alignments,
        competencies: syllabusConfig.competencies,
      });

      setSubjects(academicSubjects);
      setQuests(availableAcademicQuests);
      setSubmissions(mySubmissions);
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

  const completedQuestIds = new Set(
    submissions
      .filter(
        (submission) =>
          submission.status === 'approved' || submission.status === 'graded'
      )
      .map((submission) => submission.quest_id)
  );

  const pendingQuestIds = new Set(
    submissions
      .filter((submission) => submission.status === 'pending')
      .map((submission) => submission.quest_id)
  );

  const getSubject = (quest: Quest) =>
    subjects.find(
      (subject) =>
        subject.id === quest.subject_id ||
        subject.code === (quest as any).subject_code
    );

  const getSubjectCode = (quest: Quest) =>
    (quest as any).subject_code || getSubject(quest)?.code || 'subject';

  const getCompletedSubmission = (questId: string) =>
    submissions.find(
      (submission) =>
        submission.quest_id === questId &&
        (submission.status === 'approved' || submission.status === 'graded')
    );

  const getTopicEvaluationForQuest = (quest: Quest) => {
    if (!needsReport) return null;
    const topicId = resolveQuestTopicId(quest, getSubjectCode(quest));
    if (!topicId) return null;
    return needsReport.topicEvaluations.find((item) => item.topicId === topicId) || null;
  };

  // Prioritize assessments aligned to current-period learning needs first
  const activeQuests = quests
    .filter((quest) => !completedQuestIds.has(quest.id))
    .sort((a, b) => {
      const evalA = getTopicEvaluationForQuest(a);
      const evalB = getTopicEvaluationForQuest(b);
      return (evalB?.priorityScore ?? 0) - (evalA?.priorityScore ?? 0);
    });
  const completedQuests = quests.filter((quest) =>
    completedQuestIds.has(quest.id)
  );

  return (
    <div className="flex flex-col gap-6">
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
          <p className="text-xs text-amber-200/70 mt-3">
            View optional quizzes and activities posted by professors for your enrolled academic subjects. Adventure Mode quests remain separate.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-[9px] font-bold">
          {needsReport && (
            <span className="inline-flex items-center gap-1 px-3 py-2 bg-sky-950 text-sky-200 border border-sky-600">
              <Calendar className="w-3 h-3" />
              {(TERM_PERIOD_LABELS[needsReport.syllabusWindow.activeTerm]?.label || needsReport.syllabusWindow.activeTerm.toUpperCase())} · W{needsReport.syllabusWindow.activeWeek}
            </span>
          )}
          <span className="px-3 py-2 bg-amber-950 text-amber-300 border border-amber-600">
            {activeQuests.length} ACTIVE
          </span>
          <span className="px-3 py-2 bg-emerald-950 text-emerald-300 border border-emerald-700">
            {completedQuests.length} COMPLETED
          </span>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-xs text-amber-300 font-mono font-bold">
          Loading your quests...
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
            No Core Subject Activities Yet
          </h2>
          <p className="text-xs text-amber-200/70 max-w-md">
            Your three core subjects are already available. Professor-created activities will appear here when published.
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
        <>
          <section className="flex flex-col gap-3">
            <div
              className="flex items-center justify-between p-3"
              style={{
                background: 'linear-gradient(180deg, #2b1c11 0%, #170d07 100%)',
                border: '2px solid #5a381f',
                boxShadow: 'inset 0 0 0 2px #382314',
              }}
            >
              <h2
                className="text-xs sm:text-sm font-bold text-yellow-300 flex items-center gap-2 uppercase"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                Available Quests ({activeQuests.length})
              </h2>
            </div>

            {activeQuests.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeQuests.map((quest) => {
                  const isPending = pendingQuestIds.has(quest.id);
                  const subject = getSubject(quest);
                  const subjectCode = getSubjectCode(quest);
                  const evalItem = getTopicEvaluationForQuest(quest);

                  return (
                    <article
                      key={quest.id}
                      className="p-4 flex flex-col justify-between gap-4"
                      style={{
                        background:
                          'linear-gradient(180deg, #211309 0%, #150a04 100%)',
                        border: evalItem?.isCurrentLearningNeed ? '2px solid #f59e0b' : '2px solid #52341d',
                        boxShadow: 'inset 0 0 0 2px #362010',
                      }}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="text-[8px] px-2 py-1 bg-sky-950 text-sky-300 border border-sky-600 font-bold"
                              style={{ fontFamily: "'Press Start 2P', monospace" }}
                            >
                              {subjectCode.toUpperCase()}
                            </span>
                            {evalItem && (
                              <span className="text-[9px] font-bold px-2 py-0.5 bg-emerald-950 text-emerald-200 border border-emerald-700">
                                {evalItem.alignment.cloCode} · {evalItem.competencies.map((c) => c.code).join(', ')}
                              </span>
                            )}
                          </div>
                          {evalItem?.isCurrentLearningNeed && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 bg-amber-950 text-amber-300 border border-amber-400">
                              <Brain className="w-3 h-3" /> Aligned to Current Need
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-yellow-200">
                          {quest.title}
                        </h3>
                        <p className="text-[11px] text-sky-200/60 mt-1">
                          {subject?.name || 'Enrolled subject'}
                          {evalItem && (
                            <span className="text-amber-300/80">
                              {' '}· {evalItem.topicName} ({evalItem.alignment.termPeriod.toUpperCase()} W{evalItem.alignment.weekStart}–W{evalItem.alignment.weekEnd})
                            </span>
                          )}
                        </p>
                        {evalItem && (
                          <p className="text-[10px] text-emerald-200/75 mt-1">
                            Your Mastery: <strong>{evalItem.masteryScore}%</strong> · Recommended Level: <strong>{getTierLabel(evalItem.recommendedTier)}</strong>
                          </p>
                        )}
                        <p className="text-xs text-amber-200/70 line-clamp-3 mt-2">
                          {quest.description ||
                            'Complete the instructions inside this quest.'}
                        </p>
                      </div>

                      {isPending ? (
                        <div className="p-2 bg-amber-950/60 border border-amber-600 text-center text-xs text-amber-300 font-mono flex items-center justify-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          Pending Review
                        </div>
                      ) : evalItem && !evalItem.isRealmOpen ? (
                        <div className="p-2 bg-rose-950/50 border border-rose-700/80 text-center text-[11px] text-rose-200 font-mono flex items-center justify-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>{evalItem.lockReason || 'Locked until scheduled syllabus week'}</span>
                        </div>
                      ) : (
                        <Link
                          href={`/student/subjects/${String(
                            subjectCode
                          ).toLowerCase()}/quests/${quest.id}`}
                          className="w-full py-2 bg-gradient-to-b from-yellow-400 to-amber-500 text-amber-950 font-bold text-[9px] uppercase tracking-wider flex items-center justify-center gap-1 hover:brightness-110 active:translate-y-0.5"
                          style={{
                            fontFamily: "'Press Start 2P', monospace",
                            boxShadow:
                              '0 3px 0 #78350f, inset 0 1px 0 #fef08a',
                          }}
                        >
                          Accept Quest <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div
                className="p-8 text-center text-xs text-amber-200/60 font-mono"
                style={{ background: '#120904', border: '1px solid #331c0c' }}
              >
                No active quests right now. You are fully caught up!
              </div>
            )}
          </section>

          {completedQuests.length > 0 && (
            <section className="flex flex-col gap-3">
              <div
                className="flex items-center justify-between p-3"
                style={{
                  background:
                    'linear-gradient(180deg, #10291d 0%, #091a12 100%)',
                  border: '2px solid #245b3e',
                  boxShadow: 'inset 0 0 0 2px #163c29',
                }}
              >
                <h2
                  className="text-xs sm:text-sm font-bold text-emerald-300 flex items-center gap-2 uppercase"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Completed Quests ({completedQuests.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {completedQuests.map((quest) => {
                  const subject = getSubject(quest);
                  const subjectCode = getSubjectCode(quest);
                  const completedSubmission = getCompletedSubmission(quest.id);

                  return (
                    <article
                      key={quest.id}
                      className="p-4 flex flex-col gap-3"
                      style={{
                        background:
                          'linear-gradient(180deg, #10291d 0%, #091a12 100%)',
                        border: '2px solid #245b3e',
                        boxShadow: 'inset 0 0 0 2px #163c29',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[8px] px-2 py-1 bg-sky-950 text-sky-300 border border-sky-600 font-bold">
                          {subjectCode.toUpperCase()}
                        </span>
                        <span className="text-[8px] px-2 py-1 bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold">
                          COMPLETED
                        </span>
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-emerald-100">
                          {quest.title}
                        </h3>
                        <p className="text-[11px] text-emerald-300/60 mt-1">
                          {subject?.name || 'Enrolled subject'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300">
                        <span>
                          Score:{' '}
                          {completedSubmission?.score != null
                            ? `${completedSubmission.score}%`
                            : 'Graded'}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
