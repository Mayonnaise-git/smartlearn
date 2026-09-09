'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { BarChart3, Calendar, Flame, Activity } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { fetchSubmissions, fetchAllSubjects, fetchQuestsForSubject, ExtendedSubmission } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function AnalyticsHeatmapPage() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = ['8 AM', '10 AM', '12 PM', '2 PM', '4 PM', '6 PM', '8 PM', '10 PM'];

  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [subs, allSubs, allQuests] = await Promise.all([
        fetchSubmissions(),
        fetchAllSubjects(),
        fetchQuestsForSubject(),
      ]);

      setSubmissions(subs);

      // Compute actual completion rates per subject
      const subjectMetrics = allSubs.map((sub) => {
        const subQuests = allQuests.filter(
          (q) => q.subject_id === sub.id || (q as any).subject_code === sub.code
        );
        const subApproved = subs.filter(
          (s) => (s.subject_code === sub.code || s.status === 'approved')
        );
        const rate = subQuests.length > 0 ? Math.min(100, Math.round((subApproved.length / subQuests.length) * 100)) : 0;
        return {
          ...sub,
          completionRate: rate,
          questCount: subQuests.length,
          submissionCount: subApproved.length,
        };
      });

      setSubjects(subjectMetrics);
    } catch (err) {
      console.error('Error loading analytics:', err);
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
        const bucketHour = 8 + hourIdx * 2;
        return dayOfWeek === dayIdx && Math.abs(hour - bucketHour) <= 1;
      });

      if (matching.length >= 4) return 4;
      if (matching.length === 3) return 3;
      if (matching.length === 2) return 2;
      if (matching.length === 1) return 1;
      return 0;
    });
  });

  const getIntensityClass = (level: number) => {
    switch (level) {
      case 4:
        return 'bg-lime-400 text-darkbg-900 shadow-sm shadow-lime-400/50 font-bold';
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-emerald-400" />
            Behavioral Analytics & Engagement Heatmap
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Real-time tracking of student quest submissions and activity timestamps across all active subjects.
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
          <CardDescription>Aggregate student quest submissions recorded in real time</CardDescription>
        </CardHeader>

        {/* Heatmap Grid */}
        <div className="mt-6 overflow-x-auto">
          <div className="min-w-[600px] flex flex-col gap-2">
            {/* Hour column headers */}
            <div className="grid grid-cols-9 gap-2 text-center text-[10px] font-mono font-bold text-emerald-400/70 pb-1">
              <span></span>
              {hours.map((h) => (
                <span key={h}>{h}</span>
              ))}
            </div>

            {/* Day rows */}
            {days.map((day, dIdx) => (
              <div key={day} className="grid grid-cols-9 gap-2 items-center">
                <span className="text-xs font-bold text-emerald-200 text-right pr-2">{day}</span>
                {heatmapData[dIdx].map((val, hIdx) => (
                  <div
                    key={hIdx}
                    title={`${day} @ ${hours[hIdx]}: ${val > 0 ? `${val} activity event(s)` : 'No submissions'}`}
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
            Realtime DB Feed Active
          </span>
        </div>
      </Card>

      {/* Breakdown Cards Grid */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-bold text-emerald-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          Course Completion Metrics ({subjects.length})
        </h3>

        {subjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {subjects.map((sub) => (
              <Card key={sub.id} className="p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  {sub.name} ({sub.code})
                </h4>
                <div className="text-2xl font-black text-white">{sub.completionRate}%</div>
                <p className="text-xs text-emerald-400/70 mt-1">
                  {sub.questCount} Quests · {sub.submissionCount} Graded
                </p>
              </Card>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-xl bg-[#061710] border border-emerald-950 text-center text-xs text-emerald-400/70">
            No subjects active yet. As soon as subjects are created in the Professor Portal, metrics will appear here.
          </div>
        )}
      </div>
    </div>
  );
}
