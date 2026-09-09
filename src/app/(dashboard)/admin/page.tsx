'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { BarChart3, AlertTriangle, Users, BookOpen, ShieldCheck, ArrowRight, Activity, CheckCircle, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import { fetchSystemMetrics, fetchAtRiskQueue, ComputedAtRiskStudent } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function AdminDashboardPage() {
  const { profile } = useProfile();
  const adminName = profile?.display_name || 'Dean & Administrator';

  const [metrics, setMetrics] = useState({
    totalStudents: 0,
    activeSubjects: 0,
    activeQuests: 0,
    pendingGrading: 0,
    atRiskStudents: 0,
    totalXpAwarded: 0,
  });
  const [urgentAtRisk, setUrgentAtRisk] = useState<ComputedAtRiskStudent[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [m, risk] = await Promise.all([
        fetchSystemMetrics(),
        fetchAtRiskQueue(),
      ]);
      setMetrics(m);
      setUrgentAtRisk(risk.filter((r) => !r.isResolved).slice(0, 3));
    } catch (err) {
      console.error('Error loading admin dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time synchronization across all portals!
  useRealtimeSubscription(['*'], () => {
    loadData();
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-purple-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <ShieldCheck className="w-7 h-7 text-purple-400" />
            Welcome, {adminName}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Program-level behavioral analytics, at-risk early detection, and CITCS gamification oversight in real-time.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button size="sm" variant="ghost" onClick={loadData} title="Refresh real-time stats">
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
          <Link href="/admin/analytics">
            <Button size="sm" variant="fairy">
              <BarChart3 className="w-4 h-4" /> Engagement Heatmap
            </Button>
          </Link>
        </div>
      </div>

      {/* High-level Metrics (Clickable) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/admin/users">
          <Card hoverEffect className="p-4 flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-purple-950/80 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-emerald-400/70">Enrolled Students</span>
              <div className="text-xl font-bold text-white">{metrics.totalStudents}</div>
            </div>
          </Card>
        </Link>

        <Link href="/professor/subjects">
          <Card hoverEffect className="p-4 flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-emerald-400/70">Pilot Subjects</span>
              <div className="text-xl font-bold text-white">{metrics.activeSubjects}</div>
            </div>
          </Card>
        </Link>

        <Link href="/admin/at-risk">
          <Card hoverEffect className="p-4 flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-rose-950/80 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-rose-400/80 font-semibold">At-Risk Flagged</span>
              <div className="text-xl font-bold text-white">{metrics.atRiskStudents}</div>
            </div>
          </Card>
        </Link>

        <Link href="/admin/analytics">
          <Card hoverEffect className="p-4 flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-500/40 flex items-center justify-center text-yellow-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-emerald-400/70">Total XP Awarded</span>
              <div className="text-xl font-bold text-lime-300">+{metrics.totalXpAwarded.toLocaleString()} XP</div>
            </div>
          </Card>
        </Link>
      </div>

      {/* Urgent At-Risk Section */}
      <Card className="p-6">
        <CardHeader className="border-b-0 pb-0">
          <div className="flex items-center justify-between w-full">
            <CardTitle className="text-base flex items-center gap-2 text-rose-200">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              At-Risk Student Surveillance
            </CardTitle>
            <Link href="/admin/at-risk" className="text-xs text-emerald-400 hover:text-lime-300 flex items-center gap-1">
              View Full Queue <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <CardDescription>
            Real-time automated threshold surveillance based on quiz/assignment scores and activity
          </CardDescription>
        </CardHeader>

        <div className="mt-4 flex flex-col gap-3">
          {urgentAtRisk.length > 0 ? (
            urgentAtRisk.map((s) => (
              <div
                key={s.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-950/20 border border-rose-900/40"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-900/40 border border-rose-500/30 flex items-center justify-center text-rose-300 font-bold text-xs">
                    {s.riskScore}%
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{s.studentName}</span>
                      <Badge variant="emerald">{s.subjectCode}</Badge>
                      <Badge variant={s.riskLevel === 'high' ? 'danger' : 'gold'}>
                        {s.riskLevel.toUpperCase()} RISK
                      </Badge>
                    </div>
                    <span className="text-xs text-rose-200/80">{s.reason}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link href="/admin/at-risk">
                    <Button size="sm" variant="secondary" className="text-xs">
                      Open Intervention System
                    </Button>
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 rounded-xl bg-[#061710] border border-emerald-950 text-center flex flex-col items-center gap-2">
              <CheckCircle className="w-7 h-7 text-emerald-500/60" />
              <p className="text-xs text-emerald-400/80">All enrolled students are in good academic standing. Zero at-risk flags active.</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
