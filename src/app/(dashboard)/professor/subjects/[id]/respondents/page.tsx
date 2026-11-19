'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { ArrowLeft, Users, Clock, FileText, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ExtendedSubmission, fetchSubmissions } from '@/lib/data-service';
import { fetchQuestsForSubject } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { Quest } from '@/types';

function formatSubmittedAt(value?: string): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

function statusLabel(status: ExtendedSubmission['status']): string {
  if (status === 'pending') return 'Pending review';
  if (status === 'approved' || status === 'graded') return 'Graded';
  if (status === 'rejected') return 'Returned';
  return status;
}

function statusVariant(status: ExtendedSubmission['status']): 'emerald' | 'gold' | 'neutral' {
  if (status === 'pending') return 'gold';
  if (status === 'approved' || status === 'graded') return 'emerald';
  return 'neutral';
}

export default function ProfessorQuestRespondentsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const subjectCode = (params?.id as string)?.toUpperCase() || 'CP1';
  const questId = searchParams.get('questId');

  const [quest, setQuest] = useState<Quest | null>(null);
  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRespondents = useCallback(async () => {
    if (!questId) {
      setError('No quest was selected. Return to the subject hub and choose Respondents beside a quest.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [quests, allSubmissions] = await Promise.all([
        fetchQuestsForSubject(subjectCode),
        fetchSubmissions(subjectCode),
      ]);

      const selectedQuest = quests.find((item) => item.id === questId) || null;
      setQuest(selectedQuest);
      setSubmissions(allSubmissions.filter((submission) => submission.quest_id === questId));

      if (!selectedQuest) {
        setError('The selected quest could not be found in this subject.');
      }
    } catch (err) {
      console.error('Error loading quest respondents:', err);
      setError(err instanceof Error ? err.message : 'Could not load respondents.');
    } finally {
      setLoading(false);
    }
  }, [questId, subjectCode]);

  useEffect(() => {
    loadRespondents();
  }, [loadRespondents]);

  useRealtimeSubscription(['SUBMISSIONS_UPDATED', 'QUESTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadRespondents();
  });

  const respondentCount = useMemo(
    () => new Set(submissions.map((submission) => submission.student_id)).size,
    [submissions]
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href={`/professor/subjects/${subjectCode.toLowerCase()}`}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {subjectCode} Hub
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 pixel-page-banner bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2">
            <Users className="w-7 h-7 text-emerald-400" />
            Quest Respondents
          </h1>
          <p className="text-xs sm:text-sm text-emerald-300/80 mt-1">
            Students who have submitted this optional academic quest.
          </p>
          {quest && <p className="text-sm font-semibold text-white mt-3">{quest.title}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="md">{respondentCount} Respondents</Badge>
          <Button size="sm" variant="outline" onClick={loadRespondents} disabled={loading}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-emerald-400">Loading respondents...</div>
      ) : error ? (
        <Card className="p-8 border border-rose-500/30">
          <p className="text-sm text-rose-300">{error}</p>
        </Card>
      ) : submissions.length === 0 ? (
        <Card className="p-12 text-center flex flex-col items-center gap-3">
          <Users className="w-12 h-12 text-emerald-500/50" />
          <h2 className="text-base font-bold text-white">No Respondents Yet</h2>
          <p className="text-xs text-emerald-400/70 max-w-md">
            No students have submitted this quest yet. Since academic quests are optional, students who have not submitted are not listed here.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-emerald-300/80">
              {submissions.length} submission{submissions.length === 1 ? '' : 's'} from {respondentCount} student{respondentCount === 1 ? '' : 's'}
            </p>
          </div>

          {submissions.map((submission) => (
            <Card key={submission.id} className="p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-white">{submission.studentName || 'Student'}</h2>
                  <p className="text-xs text-emerald-400/70 mt-1 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Submitted {formatSubmittedAt(submission.submitted_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant(submission.status)}>{statusLabel(submission.status)}</Badge>
                  {submission.score !== null && submission.score !== undefined && (
                    <Badge variant="neutral">{submission.score}/{submission.maxScore ?? 100}</Badge>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-emerald-800/50 bg-[#061a13] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-400 flex items-center gap-2 mb-2">
                  <FileText className="w-3.5 h-3.5" /> Submitted response
                </p>
                <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed text-emerald-100 font-mono">
                  {submission.content || 'No response content was stored.'}
                </pre>
              </div>

              {submission.grade_notes && (
                <div className="text-xs text-emerald-200/80">
                  <span className="font-semibold text-emerald-300">Professor feedback:</span> {submission.grade_notes}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
