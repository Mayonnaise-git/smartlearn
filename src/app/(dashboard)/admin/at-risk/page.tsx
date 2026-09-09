'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle, ShieldAlert, Sliders, Send } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AT_RISK_THRESHOLDS } from '@/lib/constants';
import { fetchAtRiskQueue, saveAtRiskQueue, ComputedAtRiskStudent } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function AtRiskSystemPage() {
  const [flags, setFlags] = useState<ComputedAtRiskStudent[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const data = await fetchAtRiskQueue();
      setFlags(data);
    } catch (err) {
      console.error('Error loading at-risk flags:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time listener
  useRealtimeSubscription(['AT_RISK_UPDATED', 'SUBMISSIONS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  const handleNotify = (id: string) => {
    const updated = flags.map((f) => (f.id === id ? { ...f, notified: true } : f));
    setFlags(updated);
    saveAtRiskQueue(updated);
  };

  const handleResolveToggle = (id: string) => {
    const updated = flags.map((f) => (f.id === id ? { ...f, isResolved: !f.isResolved } : f));
    setFlags(updated);
    saveAtRiskQueue(updated);
  };

  const activeCount = flags.filter((f) => !f.isResolved).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#1c0d12] to-[#081a13] border border-rose-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <ShieldAlert className="w-7 h-7 text-rose-400" />
            At-Risk Early Intervention System
          </h1>
          <p className="text-xs sm:text-sm text-rose-300/80 mt-1">
            Automated threshold surveillance to prevent CITCS student dropouts and failure before midterms.
          </p>
        </div>

        <Badge variant="danger" size="md">
          {activeCount} Active Flags
        </Badge>
      </div>

      {/* Threshold Configuration Overview */}
      <Card className="p-5">
        <CardHeader className="border-b-0 pb-0">
          <CardTitle className="text-sm flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-400" />
            Active Surveillance Thresholds
          </CardTitle>
        </CardHeader>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-xs">
          <div className="p-3 rounded-xl bg-[#061710] border border-emerald-950">
            <span className="text-emerald-400 font-semibold">Inactivity Alarm</span>
            <p className="text-emerald-100 font-bold text-sm mt-0.5">&gt; {AT_RISK_THRESHOLDS.INACTIVITY_DAYS} Days Inactive</p>
            <span className="text-[10px] text-emerald-500/70">No login or quest submission</span>
          </div>

          <div className="p-3 rounded-xl bg-[#061710] border border-emerald-950">
            <span className="text-emerald-400 font-semibold">Low Completion Rate</span>
            <p className="text-emerald-100 font-bold text-sm mt-0.5">&lt; {AT_RISK_THRESHOLDS.MIN_COMPLETION_RATE * 100}% Completed</p>
            <span className="text-[10px] text-emerald-500/70">When &gt; 50% semester has passed</span>
          </div>

          <div className="p-3 rounded-xl bg-[#061710] border border-emerald-950">
            <span className="text-emerald-400 font-semibold">Failing Grade Average</span>
            <p className="text-emerald-100 font-bold text-sm mt-0.5">&lt; {AT_RISK_THRESHOLDS.FAILING_SCORE_AVERAGE}% Average</p>
            <span className="text-[10px] text-emerald-500/70">Across graded submissions</span>
          </div>
        </div>
      </Card>

      {/* Flagged Students Table */}
      <Card glow className="p-6">
        <CardHeader className="border-b-0 pb-0">
          <CardTitle className="text-base flex items-center gap-2 text-rose-200">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
            Flagged Students Intervention Queue ({flags.length})
          </CardTitle>
          <CardDescription>
            Review automated risk assessments and trigger academic advising notifications
          </CardDescription>
        </CardHeader>

        <div className="mt-4 flex flex-col gap-3">
          {loading ? (
            <div className="p-8 text-center text-xs text-emerald-400">Loading surveillance queue...</div>
          ) : flags.length > 0 ? (
            flags.map((flag) => (
              <div
                key={flag.id}
                className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  flag.isResolved
                    ? 'bg-emerald-950/20 border-emerald-900/40 opacity-60'
                    : 'bg-rose-950/20 border-rose-900/50'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                      flag.riskLevel === 'high'
                        ? 'bg-rose-900/50 text-rose-300 border border-rose-500/40'
                        : 'bg-amber-900/50 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {flag.riskScore}%
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{flag.studentName}</span>
                      <Badge variant="emerald">{flag.subjectCode}</Badge>
                      <Badge variant={flag.riskLevel === 'high' ? 'danger' : 'gold'}>
                        {flag.riskLevel.toUpperCase()} RISK
                      </Badge>
                    </div>
                    <p className="text-xs text-rose-200/80 mt-0.5">{flag.reason}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!flag.notified ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleNotify(flag.id)}
                      className="text-xs"
                    >
                      <Send className="w-3.5 h-3.5" /> Dispatch Alert
                    </Button>
                  ) : (
                    <span className="text-xs text-emerald-400 font-semibold px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Notified Prof & Student
                    </span>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleResolveToggle(flag.id)}
                    className="text-xs"
                  >
                    {flag.isResolved ? 'Re-open' : 'Mark Resolved'}
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 rounded-xl bg-[#061710] border border-emerald-950 text-center flex flex-col items-center gap-2">
              <CheckCircle className="w-8 h-8 text-emerald-500/60" />
              <h4 className="text-sm font-bold text-white">Surveillance Queue Clear</h4>
              <p className="text-xs text-emerald-400/80 max-w-md">
                No students currently meet at-risk thresholds. If a professor grades a submission below 60%, the student will appear here automatically in real-time!
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
