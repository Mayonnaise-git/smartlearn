'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  Users,
  MessageSquareText,
  Send,
  X,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  ExtendedSubmission,
  fetchAllSubjects,
  fetchAllUsers,
  fetchQuestsForSubject,
  fetchSubmissions,
  sendLearningSupportMessage,
} from '@/lib/data-service';
import { Profile, Subject } from '@/types';
import { useRealtimeSubscription } from '@/lib/realtime';

const PASSING_THRESHOLD = 75;
const CORE_SUBJECT_CODES = new Set(['CP1', 'DS', 'DBM']);

type GradedResult = {
  submission: ExtendedSubmission;
  subjectName: string;
  subjectCode: string;
  percentage: number;
};

type StudentInsight = {
  student: Profile;
  graded: GradedResult[];
  belowPassing: GradedResult[];
  average: number;
  subjects: string[];
  status: 'support' | 'monitor' | 'on-track' | 'insufficient';
};

function isGradedSubmission(submission: ExtendedSubmission): boolean {
  return (submission.status === 'approved' || submission.status === 'graded')
    && submission.score !== null
    && submission.score !== undefined
    && Number.isFinite(Number(submission.score));
}

function getStudentName(student: Profile): string {
  return student.display_name?.trim() || student.email?.split('@')[0] || 'Student';
}

export default function LearningSupportPage() {
  const [students, setStudents] = useState<Profile[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [quests, setQuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [messageTarget, setMessageTarget] = useState<StudentInsight | null>(null);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageFeedback, setMessageFeedback] = useState<{ studentId: string; text: string; ok: boolean } | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);

    try {
      const [profilesResult, subjectsResult, submissionsResult, questsResult] = await Promise.all([
        fetchAllUsers(),
        fetchAllSubjects(),
        fetchSubmissions(),
        fetchQuestsForSubject(),
      ]);

      setStudents(profilesResult.filter((profile) => profile.role === 'student'));
      setSubjects(subjectsResult.filter((subject) =>
        subject.is_active !== false && CORE_SUBJECT_CODES.has(String(subject.code || '').toUpperCase())
      ));
      setSubmissions(submissionsResult);
      setQuests(questsResult);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Learning Support data load failed:', error);
      setLoadError(error instanceof Error ? error.message : 'Could not load learning-support records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeSubscription(
    ['SUBMISSIONS_UPDATED', 'USERS_UPDATED', 'SUBJECTS_UPDATED', 'QUESTS_UPDATED', 'ALL_DATA_CLEARED'],
    () => { void loadData(true); }
  );

  const insights = useMemo<StudentInsight[]>(() => {
    const activeSubjects = new Map(subjects.map((subject) => [subject.id, subject]));
    const questById = new Map(quests.map((quest) => [quest.id, quest]));
    const studentById = new Map(students.map((student) => [student.id, student]));
    const gradedByStudent = new Map<string, GradedResult[]>();

    submissions.forEach((submission) => {
      if (!studentById.has(submission.student_id) || !isGradedSubmission(submission)) return;
      const quest = questById.get(submission.quest_id);
      if (!quest) return;
      const subject = activeSubjects.get(quest.subject_id);
      if (!subject) return;

      const maxScore = Number(submission.maxScore ?? quest.max_score ?? 100);
      if (!Number.isFinite(maxScore) || maxScore <= 0) return;
      const percentage = Math.max(0, Math.min(100, (Number(submission.score) / maxScore) * 100));
      const result: GradedResult = {
        submission,
        subjectName: subject.name,
        subjectCode: subject.code,
        percentage,
      };

      // Include all graded practice/activity results as learning indicators, regardless of title.
      const existing = gradedByStudent.get(submission.student_id) || [];
      existing.push(result);
      gradedByStudent.set(submission.student_id, existing);
    });

    return students.map((student) => {
      const graded = gradedByStudent.get(student.id) || [];
      const belowPassing = graded.filter((result) => result.percentage < PASSING_THRESHOLD);
      const average = graded.length
        ? graded.reduce((total, result) => total + result.percentage, 0) / graded.length
        : 0;
      // Require repeated evidence before recommending direct support.
      // A single low result is a monitoring signal, not a student-risk label.
      const status: StudentInsight['status'] = graded.length === 0
        ? 'insufficient'
        : belowPassing.length >= 2
          ? 'support'
          : belowPassing.length === 1
            ? 'monitor'
            : 'on-track';

      return {
        student,
        graded,
        belowPassing,
        average,
        subjects: Array.from(new Set(graded.map((result) => result.subjectCode))).sort(),
        status,
      };
    }).sort((a, b) => {
      const order = { support: 0, monitor: 1, 'on-track': 2, insufficient: 3 };
      return order[a.status] - order[b.status]
        || a.average - b.average
        || getStudentName(a.student).localeCompare(getStudentName(b.student));
    });
  }, [students, subjects, submissions, quests]);

  const supportCount = insights.filter((item) => item.status === 'support').length;
  const monitorCount = insights.filter((item) => item.status === 'monitor').length;
  const onTrackCount = insights.filter((item) => item.status === 'on-track').length;
  const insufficientCount = insights.filter((item) => item.status === 'insufficient').length;
  const gradedCount = insights.reduce((total, item) => total + item.graded.length, 0);

  const openMessageComposer = (insight: StudentInsight) => {
    setMessageTarget(insight);
    setMessageFeedback(null);
    setMessageText(`Hello ${getStudentName(insight.student)},\n\nWe noticed that you may benefit from additional academic support based on your recent graded activities in SmartLearn. If you are having difficulty with any lesson, please consider reaching out to your professor or appropriate academic support personnel.\n\nRemember that asking for help is a positive step. We are here to support your learning progress!`);
  };

  const handleSendSupportMessage = async () => {
    if (!messageTarget || !messageText.trim()) return;
    setSendingMessage(true);
    setMessageFeedback(null);
    try {
      await sendLearningSupportMessage(messageTarget.student.id, messageText.trim());
      setMessageFeedback({ studentId: messageTarget.student.id, text: 'Support message sent to the student notification inbox.', ok: true });
      setMessageTarget(null);
      setMessageText('');
    } catch (error) {
      setMessageFeedback({ studentId: messageTarget.student.id, text: error instanceof Error ? error.message : 'Could not send the support message.', ok: false });
    } finally {
      setSendingMessage(false);
    }
  };

  const statusPresentation = (status: StudentInsight['status']) => {
    switch (status) {
      case 'support':
        return { label: 'Support recommended', tone: 'border-rose-500/40 bg-rose-950/30 text-rose-200' };
      case 'monitor':
        return { label: 'Monitor progress', tone: 'border-amber-500/40 bg-amber-950/30 text-amber-200' };
      case 'on-track':
        return { label: 'No current warning', tone: 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200' };
      default:
        return { label: 'Insufficient graded evidence', tone: 'border-slate-500/40 bg-slate-900/40 text-slate-200' };
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="border border-emerald-500/30 bg-gradient-to-r from-[#0d2a1f] to-[#081a13] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-300">
              <Activity className="h-6 w-6" />
              <span className="text-xs font-bold uppercase tracking-widest">Learning Support & Early Warning</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-white">Student Learning Insights</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-emerald-100/70">
              Evidence-based learning indicators from recorded Professor activities in CP1 (Computer Programming 1), including practice and testing activities.
              These results support human review and are not official academic grades, failure decisions, or dropout predictions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wide text-amber-100 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh data
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="border border-emerald-500/40 bg-emerald-950/40 px-3 py-1.5 font-bold text-emerald-200">Passing threshold: {PASSING_THRESHOLD}%</span>
          <span className="border border-emerald-900 bg-[#061710] px-3 py-1.5 text-emerald-100/70">Scored activity results only</span>
          <span className="border border-emerald-900 bg-[#061710] px-3 py-1.5 text-emerald-100/70">Core subjects only</span>
          {lastUpdated && <span className="text-emerald-200/50">Updated {lastUpdated.toLocaleTimeString()}</span>}
        </div>
      </section>

      {loadError && (
        <div role="alert" className="flex items-start gap-3 border border-red-500/40 bg-red-950/20 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div><strong>Learning-support data could not be loaded.</strong><p className="mt-1">{loadError}</p></div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-rose-200/70">Support recommended</span><AlertTriangle className="h-5 w-5 text-rose-300" /></div><strong className="mt-2 block text-3xl text-rose-200">{loading ? '—' : supportCount}</strong><p className="mt-1 text-xs text-rose-100/60">2 or more scored practice results below 75%</p></Card>
        <Card className="p-4"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-amber-200/70">Monitor progress</span><Clock3 className="h-5 w-5 text-amber-300" /></div><strong className="mt-2 block text-3xl text-amber-200">{loading ? '—' : monitorCount}</strong><p className="mt-1 text-xs text-amber-100/60">1 scored practice result below 75%</p></Card>
        <Card className="p-4"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-emerald-200/70">No current warning</span><CheckCircle2 className="h-5 w-5 text-emerald-300" /></div><strong className="mt-2 block text-3xl text-emerald-200">{loading ? '—' : onTrackCount}</strong><p className="mt-1 text-xs text-emerald-100/60">All recorded practice results are at least 75%</p></Card>
        <Card className="p-4"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-slate-200/70">Insufficient evidence</span><Users className="h-5 w-5 text-slate-300" /></div><strong className="mt-2 block text-3xl text-slate-100">{loading ? '—' : insufficientCount}</strong><p className="mt-1 text-xs text-slate-100/60">No scored core-subject practice results yet</p></Card>
      </div>

      <Card className="p-5">
        <CardHeader className="border-b-0 pb-0">
          <CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-4 w-4 text-emerald-300" />How the indicators work</CardTitle>
          <CardDescription>Every flag is traceable to saved grades. A professor or adviser should review the context before taking action.</CardDescription>
        </CardHeader>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="border border-rose-900/70 bg-[#1b0c0d] p-4"><h2 className="text-sm font-bold text-rose-200">Support recommended</h2><p className="mt-1 text-xs leading-5 text-rose-100/70">At least two scored core-subject practice results are below 75%. Review the specific results and consider offering targeted help.</p></div>
          <div className="border border-amber-900/70 bg-[#1b1608] p-4"><h2 className="text-sm font-bold text-amber-200">Monitor progress</h2><p className="mt-1 text-xs leading-5 text-amber-100/70">One scored core-subject practice result is below 75%. Treat it as an early signal, not a conclusion about the student.</p></div>
          <div className="border border-emerald-900/70 bg-[#061710] p-4"><h2 className="text-sm font-bold text-emerald-200">No current warning</h2><p className="mt-1 text-xs leading-5 text-emerald-100/70">All currently recorded practice/activity results in the supported core subjects are at least 75%. This is a learning indicator, not an official grade.</p></div>
        </div>
        <details className="mt-4 border border-amber-700/40 bg-amber-950/20 p-4 text-xs leading-5 text-amber-100/80">
          <summary className="cursor-pointer font-bold text-amber-200">Scope and limitations</summary>
          <p className="mt-2">Scored professor-created activities in CP1 (Computer Programming 1) are analyzed as learning indicators. All graded activity results are included as learning indicators, including activities titled test, testing, demo, or sample. These are practice indicators and must not be interpreted as official academic grades. Practice and testing activities are included when they have a recorded grade. Pending or unsubmitted activities are not counted as low results. Adventure Mode XP, stars, attempts, and inactivity are not used. These indicators do not change official academic grades. The current quest schema has no explicit required-activity flag, so overdue work is not calculated. Indicators support human review and do not automatically change student grades, roles, or status.</p>
        </details>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-emerald-900/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-emerald-100"><BookOpen className="h-4 w-4 text-emerald-300" />Student support review</h2>
            <p className="mt-1 text-xs text-emerald-100/60">{students.length} students · {gradedCount} recorded practice/activity results analyzed · {subjects.map((subject) => subject.code).join(', ') || 'No active core subjects'}</p>
          </div>
          <Badge variant="gold">{PASSING_THRESHOLD}% passing threshold</Badge>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-emerald-100/60">Loading recorded learning activity…</div>
        ) : insights.length === 0 ? (
          <div className="p-10 text-center text-sm text-emerald-100/60">No registered student accounts were found.</div>
        ) : (
          <div className="divide-y divide-emerald-950/80">
            {insights.map((insight) => {
              const presentation = statusPresentation(insight.status);
              return (
                <div key={insight.student.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(100px,0.65fr))_minmax(190px,1.2fr)] lg:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{getStudentName(insight.student)}</p>
                    <p className="truncate text-xs text-emerald-200/55">{insight.student.email}</p>
                    <p className="mt-1 text-[11px] text-emerald-200/45">Subjects: {insight.subjects.length ? insight.subjects.join(', ') : 'No recorded core-subject results'}</p>
                  </div>
                  <div><p className="text-[10px] uppercase tracking-wide text-emerald-100/45">Recorded results</p><strong className="text-lg text-white">{insight.graded.length}</strong></div>
                  <div><p className="text-[10px] uppercase tracking-wide text-emerald-100/45">Practice average</p><strong className={`text-lg ${insight.graded.length && insight.average < PASSING_THRESHOLD ? 'text-amber-200' : 'text-white'}`}>{insight.graded.length ? `${insight.average.toFixed(1)}%` : '—'}</strong></div>
                  <div><p className="text-[10px] uppercase tracking-wide text-emerald-100/45">Below 75%</p><strong className={`text-lg ${insight.belowPassing.length ? 'text-rose-200' : 'text-white'}`}>{insight.belowPassing.length}</strong></div>
                  <div className="min-w-0">
                    <span className={`inline-flex max-w-full border px-2.5 py-1 text-[11px] font-semibold ${presentation.tone}`}>{presentation.label}</span>
                    {insight.belowPassing.length > 0 && (
                      <p className="mt-2 text-[11px] leading-4 text-rose-100/65">
                        Low results: {insight.belowPassing.map((result) => `${result.subjectCode} ${result.percentage.toFixed(0)}%`).join(' · ')}
                      </p>
                    )}
                    {insight.status === 'support' && <p className="mt-1 text-[11px] leading-4 text-emerald-100/60">Suggested next step: professor/adviser reviews the low-scoring practice results and offers targeted support.</p>}
                    {insight.status === 'monitor' && <p className="mt-1 text-[11px] leading-4 text-emerald-100/60">Suggested next step: check the feedback and monitor the next practice activity result.</p>}
                    {insight.status === 'insufficient' && <p className="mt-1 text-[11px] leading-4 text-slate-200/55">No learning indicator can be calculated until the student has a graded activity result.</p>}
                    {(insight.status === 'support' || insight.status === 'monitor') && (
                      <button type="button" onClick={() => openMessageComposer(insight)} className="mt-3 inline-flex items-center gap-2 border border-emerald-500/40 bg-emerald-950/50 px-3 py-2 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-900/70">
                        <MessageSquareText className="h-3.5 w-3.5" /> Send support message
                      </button>
                    )}
                    {messageFeedback?.studentId === insight.student.id && <p role="status" className={`mt-2 text-[11px] ${messageFeedback.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{messageFeedback.text}</p>}
                  </div>

                </div>
              );
            })}
          </div>
        )}
        <div className="border-t border-emerald-900/60 px-5 py-3 text-[11px] text-emerald-100/45">
          {loadError ? 'Data may be incomplete because the latest refresh failed.' : `Showing ${insights.length} registered students. ${gradedCount} recorded activity results analyzed across active core subjects.`}
        </div>
      </Card>

      {messageTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="support-message-title">
          <div className="w-full max-w-xl border border-emerald-500/40 bg-[#081b14] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">Student intervention</p>
                <h2 id="support-message-title" className="mt-1 text-lg font-bold text-white">Message {getStudentName(messageTarget.student)}</h2>
                <p className="mt-1 text-xs text-emerald-100/60">{messageTarget.student.email} · {messageTarget.status === 'support' ? 'Support recommended' : 'Monitor progress'}</p>
              </div>
              <button type="button" onClick={() => setMessageTarget(null)} className="border border-emerald-900 p-2 text-emerald-200 hover:bg-emerald-950" aria-label="Close message composer"><X className="h-4 w-4" /></button>
            </div>
            <label htmlFor="support-message-body" className="mt-5 block text-xs font-semibold text-emerald-100">Message</label>
            <textarea
              id="support-message-body"
              value={messageText}
              onChange={(event) => setMessageText(event.target.value)}
              maxLength={2000}
              rows={7}
              className="mt-2 w-full resize-y border border-emerald-800 bg-[#04110c] p-3 text-sm leading-6 text-white outline-none focus:border-emerald-400"
            />
            <p className="mt-1 text-right text-[10px] text-emerald-100/40">{messageText.length}/2000 characters</p>
            <p className="mt-2 text-[11px] leading-5 text-emerald-100/55">This sends a private SmartLearn notification. It does not change the student's grades, role, or status.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setMessageTarget(null)} disabled={sendingMessage} className="border border-emerald-900 px-4 py-2 text-xs font-bold text-emerald-100">Cancel</button>
              <button type="button" onClick={() => void handleSendSupportMessage()} disabled={sendingMessage || !messageText.trim()} className="inline-flex items-center gap-2 border border-emerald-400 bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
                <Send className="h-3.5 w-3.5" /> {sendingMessage ? 'Sending…' : 'Send message'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
