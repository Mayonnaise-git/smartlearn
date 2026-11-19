'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { BarChart3, AlertTriangle, Users, BookOpen, ShieldCheck, ArrowRight, Activity, CheckCircle, RefreshCw, Radio, Gauge, Crown } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import { fetchSystemMetrics } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function AdminDashboardPage() {
  const { profile } = useProfile();
  const adminName = profile?.display_name || 'Dean & Administrator';

  const [metrics, setMetrics] = useState({
    totalStudents: 0,
    activeSubjects: 0,
    activeQuests: 0,
    pendingGrading: 0,
    totalSubmissions: 0,
    approvedSubmissions: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const m = await fetchSystemMetrics();
      setMetrics(m);
    } catch (err) {
      console.error('Error loading admin dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSubscription(['*'], () => {
    loadData();
  });

  const metricCards = [
    { label: 'Registered Students', value: metrics.totalStudents, icon: Users, tone: '#c084fc', href: '/admin/users', code: 'ROSTER' },
    { label: 'Active Subjects', value: metrics.activeSubjects, icon: BookOpen, tone: '#34d399', href: '/admin/analytics', code: 'SUBJECTS' },
    { label: 'Learning Support', value: 'Review', icon: AlertTriangle, tone: '#34d399', href: '/admin/at-risk', code: 'INSIGHTS' },
    { label: 'Quest Submissions', value: metrics.totalSubmissions, icon: Activity, tone: '#fbbf24', href: '/admin/analytics', code: 'SUBMISSIONS' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="admin-command-hud">
        <div className="admin-command-crown"><Crown className="w-8 h-8" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="pixel-kicker">DEAN CONTROL CONSOLE</span>
            <span className="pixel-live-chip"><span /> SYSTEM LIVE</span>
          </div>
          <h1 className="text-xl sm:text-2xl text-amber-100">Welcome, <span className="text-purple-300">{adminName}</span></h1>
          <p className="text-xs text-amber-200/60 mt-2 max-w-3xl leading-relaxed">
            Review platform engagement, learning activity, user accounts, and SmartLearn operations across CITCS.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row xl:flex-col gap-2 w-full sm:w-auto">
          <Button size="sm" variant="secondary" onClick={loadData} title="Refresh real-time stats">
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
          <Link href="/admin/analytics" className="contents">
            <Button size="sm" variant="fairy"><BarChart3 className="w-4 h-4" /> Heatmap</Button>
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {metricCards.map((metric) => {
          const Icon = metric.icon;
          return (
            <Link href={metric.href} key={metric.label} className="admin-metric-tile" style={{ '--metric-tone': metric.tone } as React.CSSProperties}>
              <div className="admin-metric-top"><span>{metric.code}</span><Icon className="w-4 h-4" /></div>
              <strong>{metric.value}</strong>
              <p>{metric.label}</p>
              <div className="admin-metric-open">OPEN MODULE <ArrowRight className="w-3 h-3" /></div>
            </Link>
          );
        })}
      </div>

      <section className="admin-monitor-panel">
        <div className="admin-monitor-titlebar">
          <div>
            <div className="flex items-center gap-2"><Activity className="w-4 h-4 text-emerald-400" /><h2>LEARNING SUPPORT OVERVIEW</h2></div>
            <p>Learning activity insights help the Admin identify students who may benefit from additional academic support.</p>
          </div>
          <Link href="/admin/at-risk" className="pixel-text-action">VIEW INSIGHTS →</Link>
        </div>
        <div className="p-4 sm:p-5 text-xs leading-5 text-emerald-100/70">
          Monitor student participation and recorded learning activity to help identify students who may benefit from additional academic guidance. These indicators support informed decisions by the Admin.
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/admin/analytics" className="admin-quick-module">
          <Gauge className="w-6 h-6 text-sky-300" />
          <div><h3>ENGAGEMENT HEATMAP</h3><p>Inspect module intensity and activity trends.</p></div>
          <ArrowRight className="w-4 h-4 ml-auto" />
        </Link>
        <Link href="/admin/users" className="admin-quick-module">
          <ShieldCheck className="w-6 h-6 text-purple-300" />
          <div><h3>USER & RBAC CONSOLE</h3><p>Review accounts and manage portal roles.</p></div>
          <ArrowRight className="w-4 h-4 ml-auto" />
        </Link>
      </div>
    </div>
  );
}
