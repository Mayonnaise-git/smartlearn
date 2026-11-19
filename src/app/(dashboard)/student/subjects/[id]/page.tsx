'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Subject, Quest } from '@/types';
import {
  fetchAllSubjects,
  fetchQuestsForSubject,
  fetchSubmissions,
  ExtendedSubmission,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { useProfile } from '@/hooks/useProfile';

export default function StudentAcademicSubjectPage() {
  const params = useParams();
  const routeId = String(params?.id || '');
  const { profile } = useProfile();

  const [subject, setSubject] = useState<Subject | null>(null);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!routeId) return;

    setLoading(true);
    setError('');

    try {
      const allSubjects = await fetchAllSubjects();
      const matchedSubject = allSubjects.find(
        (item) =>
          item.id.toLowerCase() === routeId.toLowerCase() ||
          item.code.toLowerCase() === routeId.toLowerCase()
      );

      if (!matchedSubject || matchedSubject.is_active === false) {
        setSubject(null);
        setQuests([]);
        setSubmissions([]);
        setError('This subject is unavailable or has been archived.');
        return;
      }

      setSubject(matchedSubject);

      const [subjectQuests, studentSubmissions] = await Promise.all([
        fetchQuestsForSubject(matchedSubject.id),
        profile?.id
          ? fetchSubmissions(matchedSubject.id, profile.id)
          : Promise.resolve([] as ExtendedSubmission[]),
      ]);

      // Academic subject pages show professor-authored, published LMS quests only.
      // Adventure Mode content and its progress systems are intentionally separate.
      const publishedAcademicQuests = subjectQuests.filter(
        (quest) => quest.is_published === true
      );

      setQuests(publishedAcademicQuests);
      setSubmissions(
        studentSubmissions.filter((submission) => submission.student_id === profile?.id)
      );
    } catch (loadError) {
      console.error('Error loading academic subject:', loadError);
      setError('Unable to load this subject right now. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, [routeId, profile?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeSubscription(
    ['SUBJECTS_UPDATED', 'ENROLLMENTS_UPDATED', 'QUESTS_UPDATED', 'SUBMISSIONS_UPDATED'],
    () => void loadData()
  );

  const submissionByQuest = useMemo(() => {
    const map = new Map<string, ExtendedSubmission>();
    submissions.forEach((submission) => map.set(submission.quest_id, submission));
    return map;
  }, [submissions]);

  // The academic student portal is activity-only. Legacy quiz/assignment rows are not displayed.
  const isActivity = (quest: Quest) => String(quest.quest_type || 'activity').toLowerCase() === 'activity';

  const activityQuests = quests.filter(isActivity);

  const completedQuests = activityQuests.filter((quest) => {
    const status = submissionByQuest.get(quest.id)?.status;
    return status === 'approved' || status === 'graded';
  });

  const activeQuests = activityQuests.filter((quest) => {
    const status = submissionByQuest.get(quest.id)?.status;
    return status !== 'approved' && status !== 'graded';
  });

  const renderQuestCard = (quest: Quest, completed: boolean) => {
    const submission = submissionByQuest.get(quest.id);
    const pending = submission?.status === 'pending';

    return (
      <article
        key={quest.id}
        className={`flex flex-col justify-between gap-4 p-4 ${
          completed
            ? 'border-2 border-emerald-700 bg-gradient-to-b from-[#10291d] to-[#091a12]'
            : 'border-2 border-[#52341d] bg-gradient-to-b from-[#211309] to-[#150a04]'
        }`}
        style={{ boxShadow: completed ? 'inset 0 0 0 2px #163c29' : 'inset 0 0 0 2px #362010' }}
      >
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="border border-sky-600 bg-sky-950 px-2 py-1 text-[8px] font-bold text-sky-300">
              {subject?.code || 'SUBJECT'}
            </span>
            {completed ? (
              <span className="border border-emerald-700 bg-emerald-950 px-2 py-1 text-[8px] font-bold text-emerald-300">
                COMPLETED
              </span>
            ) : pending ? (
              <span className="border border-amber-600 bg-amber-950 px-2 py-1 text-[8px] font-bold text-amber-300">
                PENDING REVIEW
              </span>
            ) : (
              <span className="border border-sky-700 bg-sky-950 px-2 py-1 text-[8px] font-bold text-sky-300">
                ACTIVITY
              </span>
            )}
          </div>

          <h3 className={`text-sm font-bold ${completed ? 'text-emerald-100' : 'text-yellow-200'}`}>
            {quest.title}
          </h3>
          <p className={`mt-1 text-[11px] ${completed ? 'text-emerald-300/60' : 'text-sky-200/60'}`}>
            ACTIVITY
          </p>
          <p className={`mt-2 line-clamp-3 text-xs ${completed ? 'text-emerald-200/70' : 'text-amber-200/70'}`}>
            {quest.description || 'Complete the professor-provided instructions for this activity.'}
          </p>
        </div>

        {completed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300">
            <span>
              Score: {submission?.score != null ? `${submission.score}%` : 'Graded'}
            </span>
            <Link
              href={`/student/subjects/${String(subject?.code || '').toLowerCase()}/quests/${quest.id}`}
              className="inline-flex items-center gap-1 font-semibold text-emerald-200 hover:text-white"
            >
              Review <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : pending ? (
          <div className="flex items-center justify-center gap-2 border border-amber-600/60 bg-amber-950/50 p-2 text-xs font-semibold text-amber-300">
            <Clock className="h-3.5 w-3.5" /> Submitted — waiting for professor review
          </div>
        ) : (
          <Link
            href={`/student/subjects/${String(subject?.code || '').toLowerCase()}/quests/${quest.id}`}
            className="flex w-full items-center justify-center gap-1 bg-gradient-to-b from-yellow-400 to-amber-500 py-2 text-[9px] font-bold uppercase tracking-wider text-amber-950 hover:brightness-110"
            style={{ boxShadow: '0 3px 0 #78350f, inset 0 1px 0 #fef08a' }}
          >
            Open Activity <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </article>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/student"
        className="inline-flex items-center gap-1.5 text-xs text-emerald-400 transition-colors hover:text-lime-300"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Student Dashboard
      </Link>

      <header
        className="flex flex-col gap-3 border-2 border-[#5a381f] p-5 sm:flex-row sm:items-center sm:justify-between"
        style={{
          background: 'linear-gradient(180deg, #2b1c11 0%, #170d07 100%)',
          boxShadow: 'inset 0 0 0 2px #382314, 0 4px 12px rgba(0,0,0,0.5)',
        }}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center border border-sky-600 bg-sky-950 font-mono text-sm font-extrabold text-sky-300">
            {subject?.code || '...'}
          </div>
          <div>
            <h1 className="text-base font-bold text-yellow-300">
              {subject?.name || 'Academic Subject'}
            </h1>
            <p className="mt-1 text-xs text-amber-200/70">
              Professor-created coding activities with manual professor grading
            </p>
          </div>
        </div>
        {subject && (
          <span className="w-fit border border-sky-700 bg-sky-950 px-3 py-2 text-[9px] font-bold text-sky-300">
            {subject.code}
          </span>
        )}
      </header>

      {loading ? (
        <div className="p-10 text-center text-xs font-mono font-bold text-amber-300">
          Loading academic activities...
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 border border-red-800 bg-red-950/30 p-7 text-center">
          <p className="text-sm text-red-300">{error}</p>
          <Button size="sm" variant="secondary" onClick={() => void loadData()}>
            <RefreshCw className="mr-2 h-3.5 w-3.5" /> Try Again
          </Button>
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-2 border-[#5a381f] bg-gradient-to-b from-[#2b1c11] to-[#170d07] p-3">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase text-yellow-300">
                <FileText className="h-4 w-4 text-amber-400" />
                Available Activities ({activeQuests.length})
              </h2>
            </div>
            {activeQuests.length ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {activeQuests.map((quest) => renderQuestCard(quest, false))}
              </div>
            ) : (
              <p className="border border-[#52341d] bg-[#150c06] p-4 text-xs text-amber-200/60">
                No published activities.
              </p>
            )}
            {completedQuests.length > 0 && (
              <>
                <div className="flex items-center justify-between border-2 border-emerald-800 bg-gradient-to-b from-[#10291d] to-[#091a12] p-3">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Completed Activities ({completedQuests.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {completedQuests.map((quest) => renderQuestCard(quest, true))}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
