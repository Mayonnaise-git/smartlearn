'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { BarChart3, Calendar, Flame, Activity } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { fetchSubmissions, fetchAllSubjects, fetchQuestsForSubject, ExtendedSubmission } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function AnalyticsHeatmapPage() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = ['12–2 AM', '2–4 AM', '4–6 AM', '6–8 AM', '8–10 AM', '10 AM–12 PM', '12–2 PM', '2–4 PM', '4–6 PM', '6–8 PM', '8–10 PM', '10 PM–12 AM'];

  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoadError(null);
      const [subs, allSubs, allQuests] = await Promise.all([
        fetchSubmissions(),
        fetchAllSubjects(),
        fetchQuestsForSubject(),
      ]);

      setSubmissions(subs);

      // Count only records that belong to the subject being summarized.
      // Approval rate is based on submitted work, not quest count; a quest
      // can receive many student submissions, so those are different units.
      const subjectMetrics = allSubs.map((sub) => {
        const subQuests = allQuests.filter((q) => q.subject_id === sub.id);
        const questIds = new Set(subQuests.map((q) => q.id));
        const subSubmissions = subs.filter((submission) => questIds.has(submission.quest_id));
        const approvedCount = subSubmissions.filter((submission) => submission.status === 'approved').length;
        const pendingCount = subSubmissions.filter((submission) => submission.status === 'pending').length;
        const approvalRate = subSubmissions.length > 0
          ? Math.round((approvedCount / subSubmissions.length) * 100)
          : 0;
        return {
          ...sub,
          approvalRate,
          questCount: subQuests.length,
          submissionCount: subSubmissions.length,
          approvedCount,
          pendingCount,
        };
      });

      setSubjects(subjectMetrics);
    } catch (err) {
      console.error('Error loading analytics:', err);
      setLoadError(err instanceof Error ? err.message : 'Could not load analytics data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time listener
  useRealtimeSubscription(['SUBMISSIONS_UPDATED', 'SUBJECTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  // Dynamically build matrix from real submission timestamps
  const heatmapData = days.map((_, dayIdx) => {
    return hours.map((_, hourIdx) => {
      // Calculate real counts for that day & hour bucket
      const matching = submissions.filter((s) => {
        const d = new Date(s.submitted_at);
        const dayOfWeek = (d.getDay() + 6) % 7; // Monday = 0
        const hour = d.getHours();
        const bucketIndex = Math.floor(hour / 2);
        return dayOfWeek === dayIdx && bucketIndex === hourIdx;
      });

      return matching.length;
    });
  });

  const getIntensityClass = (level: number) => {
    if (level >= 4) return 'bg-lime-400 text-darkbg-900 shadow-sm shadow-lime-400/50 font-bold';
    switch (level) {
      case 3:
        return 'bg-emerald-500 text-white font-semibold';
      case 2:
        return 'bg-emerald-700/80 text-emerald-100';
      case 1:
        return 'bg-emerald-900/50 text-emerald-300';
      default:
        return 'bg-[#051811] text-emerald-700';
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 pixel-page-banner bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-emerald-400" />
            Behavioral Analytics & Engagement Heatmap
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Submission activity by local day and time, plus subject-level grading summaries from saved records.
          </p>
        </div>

        <Badge variant="gold" size="md">
          {submissions.length} Total Submissions
        </Badge>
      </div>

      {/* Engagement Heatmap Card */}
      <Card glow className="p-6">
        <CardHeader className="border-b-0 pb-0">
          <div className="flex items-center justify-between w-full">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              Live Submission Heatmap Matrix (Day × Hour)
            </CardTitle>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-emerald-500/60">0</span>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-[#051811] border border-emerald-950" />
                <span className="w-3 h-3 rounded bg-emerald-900/50" />
                <span className="w-3 h-3 rounded bg-emerald-700/80" />
                <span className="w-3 h-3 rounded bg-emerald-500" />
                <span className="w-3 h-3 rounded bg-lime-400" />
              </div>
              <span className="text-emerald-300 font-semibold">Peak</span>
            </div>
          </div>
          <CardDescription>Each cell counts submitted records in that local day-and-hour window. This is activity volume, not student performance. The matrix covers all 24 hours in the browser’s local timezone.</CardDescription>
        </CardHeader>

        {/* Heatmap Grid */}
        <div className="mt-6 overflow-x-auto">
          <div className="min-w-[980px] flex flex-col gap-2">
            {/* Hour column headers */}
            <div className="grid grid-cols-[44px_repeat(12,minmax(64px,1fr))] gap-2 text-center text-[10px] font-mono font-bold text-emerald-400/70 pb-1">
              <span></span>
              {hours.map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>

            {/* Day rows */}
            {days.map((day, dIdx) => (
              <div key={day} className="grid grid-cols-[44px_repeat(12,minmax(64px,1fr))] gap-2 items-center">
                <span className="text-xs font-bold text-emerald-200 text-right pr-2">{day}</span>
                {heatmapData[dIdx].map((val, hIdx) => (
                  <div
                    key={hIdx}
                    title={`${day} @ ${hours[hIdx]}: ${val > 0 ? `${val} submission(s)` : 'No submissions'}`}
                    className={`h-10 rounded-xl flex items-center justify-center text-xs transition-all duration-200 hover:scale-105 cursor-pointer ${getIntensityClass(
                      val
                    )}`}
                  >
                    {val > 0 ? val : ''}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-emerald-900/60 flex items-center justify-between text-xs text-emerald-400/80">
          <span className="flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-400" />
            Active Submissions: <strong>{submissions.length} Total Recorded</strong>
          </span>
          <span className="text-[11px] font-mono text-emerald-500/60">
            Times shown in your browser's local timezone
          </span>
        </div>
      </Card>

      {loadError && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-950/20 p-4 text-sm text-red-200">
          Analytics could not be loaded: {loadError}
        </div>
      )}

      {loading && (
        <div className="rounded-xl border border-emerald-900 bg-[#061710] p-6 text-center text-sm text-emerald-200/70">
          Loading verified analytics…
        </div>
      )}

      {/* Breakdown Cards Grid */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-bold text-emerald-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          Subject Submission Summary ({subjects.length})
        </h3>

        {!loading && subjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {subjects.map((sub) => (
              <Card key={sub.id} className="p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  {sub.name} ({sub.code})
                </h4>
                <div className="text-2xl font-black text-white">{sub.approvalRate}%</div>
                <p className="text-xs text-emerald-400/70 mt-1">Approval rate of submitted work</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-black/20 p-2"><strong className="block text-base text-white">{sub.questCount}</strong><span className="text-[10px] text-emerald-300/65">Quests</span></div>
                  <div className="rounded-lg bg-black/20 p-2"><strong className="block text-base text-white">{sub.submissionCount}</strong><span className="text-[10px] text-emerald-300/65">Submitted</span></div>
                  <div className="rounded-lg bg-black/20 p-2"><strong className="block text-base text-white">{sub.pendingCount}</strong><span className="text-[10px] text-emerald-300/65">Pending</span></div>
                </div>
              </Card>
            ))}
          </div>
        ) : !loading && !loadError ? (
          <div className="p-8 rounded-xl bg-[#061710] border border-emerald-950 text-center text-xs text-emerald-400/70">
            No active subjects are available for analytics yet.
          </div>
        ) : null}
      </div>
    </div>
  );
}
