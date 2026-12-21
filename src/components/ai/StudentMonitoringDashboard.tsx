'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Brain,
  CheckCheck,
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { useRealtimeSubscription } from '@/lib/realtime';
import { CANONICAL_TOPICS } from '@/lib/constants';
import {
  CLASSIFICATION_META,
  DEFAULT_NOTIFICATION_PREFERENCES,
  MonitoredStudentProfile,
  MonitoringDashboardSummary,
  MonitoringNotification,
  MonitoringNotificationPreferences,
  NotificationFrequency,
  StudentClassification,
  loadMonitoringDashboardData,
  loadMonitoringNotifications,
  loadNotificationPreferences,
  markAllMonitoringNotificationsRead,
  markMonitoringNotificationRead,
  resolveMonitoringNotification,
  saveNotificationPreferences,
} from '@/lib/ai/monitoring-engine';

interface StudentMonitoringDashboardProps {
  portalRole: 'professor' | 'admin';
}

type ActivePanel = 'students' | 'notifications' | 'preferences';
type SortKey = 'priority' | 'mastery_desc' | 'mastery_asc' | 'accuracy_desc' | 'recent';

export function StudentMonitoringDashboard({ portalRole }: StudentMonitoringDashboardProps) {
  const { profile } = useProfile();

  const [summary, setSummary] = useState<MonitoringDashboardSummary | null>(null);
  const [notifications, setNotifications] = useState<MonitoringNotification[]>([]);
  const [prefs, setPrefs] = useState<MonitoringNotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [activePanel, setActivePanel] = useState<ActivePanel>('students');

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [classificationFilter, setClassificationFilter] = useState<'all' | StudentClassification>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('priority');

  // Notifications filter
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'unresolved'>('all');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState('');

  // Selected individual student profile modal
  const [selectedStudent, setSelectedStudent] = useState<MonitoredStudentProfile | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, notifs, loadedPrefs] = await Promise.all([
        loadMonitoringDashboardData({
          viewerRole: portalRole,
          viewerId: profile?.id,
        }),
        loadMonitoringNotifications(),
        loadNotificationPreferences(profile?.id),
      ]);
      setSummary(dash);
      setNotifications(notifs);
      setPrefs(loadedPrefs);
    } catch (err) {
      console.error('Failed to load AI student monitoring dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [portalRole, profile?.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useRealtimeSubscription(
    ['NOTIFICATIONS_UPDATED', 'ADVENTURE_PROGRESS_UPDATED', 'SUBMISSIONS_UPDATED', 'ENTRANCE_PASS_COMPLETED'],
    () => {
      void loadAll();
    }
  );

  // Role-based access check (students cannot access other students' monitoring records)
  if (profile && profile.role !== 'professor' && profile.role !== 'admin') {
    return (
      <div className="border-2 border-rose-500/70 bg-rose-950/40 p-6 text-center text-rose-200 space-y-2">
        <ShieldAlert className="mx-auto h-8 w-8 text-rose-400" />
        <h2 className="text-sm font-black uppercase tracking-wider">Restricted Academic Monitoring Area</h2>
        <p className="text-xs text-rose-200/80">
          Student monitoring reports and AI alerts are restricted to authorized professors and administrators.
        </p>
      </div>
    );
  }

  const cp1Topics = useMemo(
    () => CANONICAL_TOPICS.filter((t) => t.id.startsWith('cp1_')),
    []
  );

  const filteredStudents = useMemo(() => {
    if (!summary) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = summary.students.filter((st) => {
      if (classificationFilter !== 'all' && st.classification !== classificationFilter) return false;
      if (q && !st.studentName.toLowerCase().includes(q) && !st.email.toLowerCase().includes(q)) {
        return false;
      }
      if (topicFilter !== 'all') {
        const tEval = st.topicEvaluations.find((e) => e.topicId === topicFilter);
        if (!tEval || !tEval.hasEvidence) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'mastery_desc':
          return b.overallMastery - a.overallMastery;
        case 'mastery_asc':
          return a.overallMastery - b.overallMastery;
        case 'accuracy_desc':
          return b.accuracyPercent - a.accuracyPercent;
        case 'recent': {
          const ta = a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : 0;
          const tb = b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : 0;
          return tb - ta;
        }
        default:
          return (
            CLASSIFICATION_META[a.classification].priority -
              CLASSIFICATION_META[b.classification].priority || b.overallMastery - a.overallMastery
          );
      }
    });
  }, [summary, searchQuery, classificationFilter, topicFilter, sortBy]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (notifFilter === 'unread') return !n.isRead;
      if (notifFilter === 'unresolved') return !n.resolved;
      return true;
    });
  }, [notifications, notifFilter]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSavePreferences = async () => {
    if (!profile?.id) return;
    setSavingPrefs(true);
    setPrefsSavedMsg('');
    await saveNotificationPreferences(profile.id, prefs);
    setSavingPrefs(false);
    setPrefsSavedMsg('Notification preferences saved.');
    setTimeout(() => setPrefsSavedMsg(''), 3000);
  };

  const handleMarkRead = async (id: string) => {
    await markMonitoringNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await markAllMonitoringNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleResolve = async (id: string) => {
    await resolveMonitoringNotification(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, resolved: true, isRead: true } : n))
    );
  };

  const formatTimeAgo = (iso?: string | null) => {
    if (!iso) return 'No recent activity';
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="border-2 border-emerald-500/40 bg-[#0b1d15] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-300">
            <Brain className="w-5 h-5" />
            <span className="text-[10px] font-black uppercase tracking-widest">
              {portalRole === 'admin' ? 'Administrator Oversight' : 'Professor Command'} · AI Academic Monitoring
            </span>
          </div>
          <h1 className="text-xl font-black text-emerald-50">
            AI Student Monitoring &amp; Real-Time Notification Center
          </h1>
          <p className="text-xs text-emerald-100/70 max-w-3xl">
            Evidence-based student classification integrated with CP1 Mastery Tracking, Difficulty Unlocking, and Entrance Pass Diagnostics. Students are never penalized for slow response times or limited initial attempts.
          </p>
        </div>

        {/* Section Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePanel('students')}
            className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-black uppercase tracking-wider transition ${
              activePanel === 'students'
                ? 'border-amber-400 bg-amber-400 text-amber-950'
                : 'border-emerald-800 bg-[#07150f] text-emerald-200 hover:border-amber-400'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Students ({summary?.totalMonitored ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setActivePanel('notifications')}
            className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-black uppercase tracking-wider transition ${
              activePanel === 'notifications'
                ? 'border-purple-300 bg-purple-500 text-white'
                : 'border-purple-700/80 bg-purple-950/60 text-purple-200 hover:border-amber-400'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>AI Alerts</span>
            {unreadCount > 0 && (
              <span className="border border-black/30 bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-amber-950">
                {unreadCount} NEW
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActivePanel('preferences')}
            className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-black uppercase tracking-wider transition ${
              activePanel === 'preferences'
                ? 'border-sky-300 bg-sky-400 text-sky-950'
                : 'border-emerald-800 bg-[#07150f] text-emerald-200 hover:border-sky-400'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>Preferences</span>
          </button>
        </div>
      </div>

      {/* 5-Card KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => {
            setActivePanel('students');
            setClassificationFilter('all');
          }}
          className="border border-emerald-800 bg-[#0b1d15] p-4 text-left transition hover:border-amber-400"
        >
          <p className="text-[10px] font-black uppercase tracking-wider text-emerald-300/80">Total Monitored</p>
          <p className="mt-1 text-2xl font-black text-emerald-50">{summary?.totalMonitored ?? 0}</p>
          <p className="mt-1 text-[10px] text-emerald-200/60">Active CITCS roster</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActivePanel('students');
            setClassificationFilter('high_mastery');
          }}
          className="border border-emerald-500/60 bg-emerald-950/40 p-4 text-left transition hover:border-emerald-300"
        >
          <p className="text-[10px] font-black uppercase tracking-wider text-emerald-300">High Mastery</p>
          <p className="mt-1 text-2xl font-black text-emerald-200">{summary?.highMasteryCount ?? 0}</p>
          <p className="mt-1 text-[10px] text-emerald-200/70">Ready for enrichment</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActivePanel('students');
            setClassificationFilter('progressing_well');
          }}
          className="border border-sky-500/60 bg-sky-950/40 p-4 text-left transition hover:border-sky-300"
        >
          <p className="text-[10px] font-black uppercase tracking-wider text-sky-300">Progressing Well</p>
          <p className="mt-1 text-2xl font-black text-sky-200">{summary?.progressingWellCount ?? 0}</p>
          <p className="mt-1 text-[10px] text-sky-200/70">Meeting unlock tiers</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActivePanel('students');
            setClassificationFilter('needs_attention');
          }}
          className="border border-amber-500/60 bg-amber-950/40 p-4 text-left transition hover:border-amber-300"
        >
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">Needs Attention</p>
          <p className="mt-1 text-2xl font-black text-amber-200">{summary?.needsAttentionCount ?? 0}</p>
          <p className="mt-1 text-[10px] text-amber-200/70">Needs extra practice</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActivePanel('students');
            setClassificationFilter('at_risk');
          }}
          className="border border-rose-500/60 bg-rose-950/40 p-4 text-left transition hover:border-rose-300"
        >
          <p className="text-[10px] font-black uppercase tracking-wider text-rose-300">At Risk</p>
          <p className="mt-1 text-2xl font-black text-rose-200">{summary?.atRiskCount ?? 0}</p>
          <p className="mt-1 text-[10px] text-rose-200/70">Intervention advised</p>
        </button>
      </div>

      {loading ? (
        <div className="border border-emerald-800 bg-[#0b1d15] p-12 text-center text-xs text-emerald-200/70 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
          Analyzing live student mastery, difficulty unlocks, and AI alerts...
        </div>
      ) : activePanel === 'students' ? (
        <div className="border border-emerald-800 bg-[#0b1d15] p-5 space-y-4">
          {/* Filter & Sort Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-emerald-300/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student name or email..."
                className="w-full pl-8 pr-3 py-2 bg-[#07150f] border border-emerald-800 text-xs text-emerald-100 placeholder:text-emerald-300/40"
              />
            </div>

            <select
              value={classificationFilter}
              onChange={(e) => setClassificationFilter(e.target.value as 'all' | StudentClassification)}
              className="px-3 py-2 bg-[#07150f] border border-emerald-800 text-xs text-emerald-100"
            >
              <option value="all">All Classifications</option>
              <option value="at_risk">At Risk of Falling Behind</option>
              <option value="needs_attention">Needs Attention</option>
              <option value="progressing_well">Progressing Well</option>
              <option value="high_mastery">High Mastery</option>
              <option value="insufficient_data">Awaiting Assessment Evidence</option>
            </select>

            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="px-3 py-2 bg-[#07150f] border border-emerald-800 text-xs text-emerald-100"
            >
              <option value="all">All CP1 Syllabus Topics</option>
              {cp1Topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.realm_title})
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="px-3 py-2 bg-[#07150f] border border-emerald-800 text-xs text-emerald-100"
            >
              <option value="priority">Sort: Intervention Priority</option>
              <option value="mastery_desc">Sort: Highest Mastery %</option>
              <option value="mastery_asc">Sort: Lowest Mastery %</option>
              <option value="accuracy_desc">Sort: Highest Accuracy</option>
              <option value="recent">Sort: Most Recent Activity</option>
            </select>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="border border-emerald-900 bg-[#07150f] p-8 text-center text-xs text-emerald-200/65">
              No monitored students match the selected filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudents.map((st) => {
                const meta = CLASSIFICATION_META[st.classification];
                return (
                  <div
                    key={st.studentId}
                    onClick={() => setSelectedStudent(st)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedStudent(st);
                    }}
                    className="border border-emerald-800/90 bg-[#07150f] p-4 transition hover:border-amber-400 cursor-pointer space-y-3"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-black text-amber-50">{st.studentName}</h3>
                          <span className={`border px-2 py-0.5 text-[9px] font-black uppercase ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <span className="border border-purple-600/70 bg-purple-950/70 px-2 py-0.5 text-[9px] font-bold uppercase text-purple-200">
                            Unlocked: {st.highestUnlockedTier}
                          </span>
                          {st.trend === 'improving' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                              <TrendingUp className="w-3 h-3" /> +{st.trendDelta}%
                            </span>
                          )}
                          {st.trend === 'declining' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-300">
                              <TrendingDown className="w-3 h-3" /> {st.trendDelta}%
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-emerald-200/60 mt-0.5">{st.email}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 shrink-0 text-xs">
                        <div>
                          <span className="block text-[9px] uppercase text-emerald-300/60">Mastery</span>
                          <strong className="text-sm text-amber-200">{st.overallMastery}%</strong>
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase text-emerald-300/60">Accuracy</span>
                          <strong className="text-sm text-emerald-200">{st.accuracyPercent}%</strong>
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase text-emerald-300/60">Avg Time</span>
                          <strong className="text-sm text-sky-200">
                            {st.avgResponseSeconds ? `${st.avgResponseSeconds}s` : '—'}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase text-emerald-300/60">Attempts</span>
                          <strong className="text-sm text-purple-200">{st.totalAttempts}</strong>
                        </div>
                        <span className="border border-amber-400/70 bg-amber-950/60 px-3 py-1.5 text-[10px] font-black uppercase text-amber-200">
                          View Report →
                        </span>
                      </div>
                    </div>

                    {/* Topic-specific Mastery Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {st.topicEvaluations.map((te) => (
                        <div
                          key={te.topicId}
                          className="border border-emerald-900 bg-[#05100b] px-2.5 py-1.5 text-[10px]"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-sky-300">{te.alignment.cloCode}</span>
                            <span
                              className={`font-black ${
                                !te.hasEvidence
                                  ? 'text-stone-500'
                                  : te.masteryScore >= 80
                                    ? 'text-emerald-300'
                                    : te.masteryScore >= 60
                                      ? 'text-amber-300'
                                      : 'text-rose-300'
                              }`}
                            >
                              {te.hasEvidence ? `${te.masteryScore}%` : '—'}
                            </span>
                          </div>
                          <p className="truncate text-emerald-100/70 text-[9px] mt-0.5">{te.realmTitle}</p>
                        </div>
                      ))}
                    </div>

                    {/* Top AI Recommendation Preview */}
                    {st.aiRecommendations[0] && (
                      <div className="flex items-start gap-2 border-t border-emerald-900/80 pt-2 text-[11px] text-emerald-100/80">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-amber-200">AI Recommendation:</strong> {st.aiRecommendations[0]}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activePanel === 'notifications' ? (
        <div className="border border-purple-700/70 bg-[#120b1e] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-purple-300" />
              {(['all', 'unread', 'unresolved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setNotifFilter(f)}
                  className={`border px-3 py-1 text-[10px] font-black uppercase ${
                    notifFilter === f
                      ? 'border-amber-400 bg-amber-400 text-amber-950'
                      : 'border-purple-800 bg-[#0b0714] text-purple-200 hover:border-amber-400'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1.5 border border-emerald-500/70 bg-emerald-950/70 px-3 py-1.5 text-[10px] font-black uppercase text-emerald-200 hover:bg-emerald-500 hover:text-emerald-950"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
              </button>
            )}
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="border border-purple-900 bg-[#0b0714] p-8 text-center text-xs text-purple-200/65">
              No AI monitoring alerts yet. Alerts trigger automatically as students unlock difficulties, achieve mastery, improve, or need guidance.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`border p-4 space-y-2 transition ${
                    notif.resolved
                      ? 'border-stone-800 bg-[#0d0a14] opacity-70'
                      : !notif.isRead
                        ? 'border-amber-400/70 bg-[#1a102b]'
                        : 'border-purple-800/80 bg-[#130c20]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {notif.severity === 'critical' || notif.severity === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-400" />
                        ) : notif.severity === 'positive' ? (
                          <Award className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Activity className="w-4 h-4 text-sky-400" />
                        )}
                        <span className="text-xs font-black text-amber-100">{notif.title}</span>
                        {!notif.isRead && (
                          <span className="bg-amber-400 px-1.5 py-0.5 text-[8px] font-black uppercase text-amber-950">
                            UNREAD
                          </span>
                        )}
                        {notif.resolved && (
                          <span className="border border-emerald-500/60 bg-emerald-950 px-1.5 py-0.5 text-[8px] font-black uppercase text-emerald-300">
                            RESOLVED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-purple-100/90">{notif.message}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] text-purple-300/70 shrink-0">
                      <Clock className="w-3 h-3" /> {formatTimeAgo(notif.createdAt)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] border-t border-purple-900/70 pt-2">
                    <p className="text-purple-200/75">
                      <strong className="text-sky-300">Reason:</strong> {notif.reason}
                    </p>
                    <p className="text-emerald-200/85">
                      <strong className="text-amber-300">Recommended Action:</strong> {notif.recommendedAction}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] font-mono text-purple-300/60">
                      Student: {notif.studentName} · Topic: {notif.topicName}
                    </span>
                    <div className="flex items-center gap-2">
                      {!notif.isRead && (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(notif.id)}
                          className="border border-sky-500/70 bg-sky-950/60 px-2.5 py-1 text-[9px] font-bold uppercase text-sky-200 hover:bg-sky-400 hover:text-sky-950"
                        >
                          Mark Read
                        </button>
                      )}
                      {!notif.resolved && (
                        <button
                          type="button"
                          onClick={() => void handleResolve(notif.id)}
                          className="border border-emerald-500/70 bg-emerald-950/60 px-2.5 py-1 text-[9px] font-bold uppercase text-emerald-200 hover:bg-emerald-400 hover:text-emerald-950"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Notification Preferences Panel */
        <div className="border border-sky-700/70 bg-[#0b1821] p-5 space-y-5 max-w-2xl">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-sky-200">
              AI Notification Preferences &amp; Frequency
            </h2>
            <p className="text-xs text-sky-100/70 mt-1">
              Customize which student performance triggers notify you. Duplicate alerts for the same unresolved issue are automatically grouped and prevented.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
              Notification Frequency
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'realtime', label: 'Real-Time' },
                  { id: 'daily_digest', label: 'Daily Digest' },
                  { id: 'weekly_summary', label: 'Weekly Summary' },
                ] as Array<{ id: NotificationFrequency; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, frequency: opt.id }))}
                  className={`border px-3 py-2 text-xs font-black uppercase ${
                    prefs.frequency === opt.id
                      ? 'border-amber-400 bg-amber-400 text-amber-950'
                      : 'border-sky-800 bg-[#071118] text-sky-200 hover:border-sky-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {(
              [
                { key: 'notifyMastery', label: 'Mastery Achievement Alerts (≥85% mastered topic)' },
                { key: 'notifyUnlock', label: 'Difficulty Unlock Alerts (Intermediate / Advanced unlocked)' },
                { key: 'notifyStruggle', label: 'Academic Guidance Alerts (Repeated <60% attempts)' },
                { key: 'notifyDecline', label: 'Performance Decline Alerts (-15% drop from prior baseline)' },
                { key: 'notifyImprovement', label: 'Learning Improvement Alerts (+15% accuracy gain)' },
              ] as Array<{ key: keyof MonitoringNotificationPreferences; label: string }>
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 border border-sky-900 bg-[#071118] px-3.5 py-2.5 text-xs text-sky-100 cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => void handleSavePreferences()}
              className="border-2 border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {savingPrefs ? 'Saving...' : 'Save Preferences'}
            </button>
            {prefsSavedMsg && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="w-4 h-4" /> {prefsSavedMsg}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Individual Student Performance Report Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto border-2 border-amber-400/80 bg-[#0b1913] p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-emerald-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-black text-amber-100">{selectedStudent.studentName}</h2>
                  <span
                    className={`border px-2.5 py-0.5 text-[10px] font-black uppercase ${
                      CLASSIFICATION_META[selectedStudent.classification].badgeClass
                    }`}
                  >
                    {selectedStudent.classificationLabel}
                  </span>
                </div>
                <p className="text-xs text-emerald-200/65 mt-0.5">{selectedStudent.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="border border-emerald-800 bg-[#07150f] p-1.5 text-emerald-200 hover:border-amber-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Why AI Assigned This Classification */}
            <div className="border border-sky-500/50 bg-sky-950/35 p-3.5 text-xs space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                Why the AI Assigned &ldquo;{selectedStudent.classificationLabel}&rdquo;
              </p>
              <p className="text-sky-100/90 leading-relaxed">{selectedStudent.classificationReason}</p>
            </div>

            {/* Core Telemetry Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="border border-emerald-800 bg-[#07150f] p-3">
                <span className="text-[10px] uppercase text-emerald-300/70">Overall Mastery</span>
                <p className="text-xl font-black text-amber-200 mt-1">{selectedStudent.overallMastery}%</p>
              </div>
              <div className="border border-emerald-800 bg-[#07150f] p-3">
                <span className="text-[10px] uppercase text-emerald-300/70">Answer Accuracy</span>
                <p className="text-xl font-black text-emerald-200 mt-1">{selectedStudent.accuracyPercent}%</p>
              </div>
              <div className="border border-emerald-800 bg-[#07150f] p-3">
                <span className="text-[10px] uppercase text-emerald-300/70">Avg Response Time</span>
                <p className="text-xl font-black text-sky-200 mt-1">
                  {selectedStudent.avgResponseSeconds ? `${selectedStudent.avgResponseSeconds}s` : '—'}
                </p>
              </div>
              <div className="border border-emerald-800 bg-[#07150f] p-3">
                <span className="text-[10px] uppercase text-emerald-300/70">Total Attempts</span>
                <p className="text-xl font-black text-purple-200 mt-1">{selectedStudent.totalAttempts}</p>
              </div>
            </div>

            {/* Per-Topic Mastery & Easy / Intermediate / Advanced Breakdown */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> CP1 Syllabus Mastery &amp; Difficulty Unlocks
              </h3>
              <div className="space-y-2">
                {selectedStudent.topicEvaluations.map((te) => (
                  <div key={te.topicId} className="border border-emerald-800 bg-[#07150f] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-black text-sky-300 mr-2">{te.alignment.cloCode}</span>
                        <span className="text-xs font-bold text-emerald-50">
                          {te.topicName} ({te.realmTitle})
                        </span>
                      </div>
                      <span className="text-xs font-black text-amber-200">
                        {te.hasEvidence ? `${te.masteryScore}% · ${te.masteryLevel.toUpperCase()}` : 'Not Yet Assessed'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      {(['easy', 'intermediate', 'advanced'] as const).map((tier) => {
                        const unlocked = te.unlockedTiers.includes(tier);
                        const score = te.tierScores[tier];
                        return (
                          <div
                            key={tier}
                            className={`border px-2.5 py-1.5 flex items-center justify-between ${
                              unlocked
                                ? 'border-emerald-700 bg-emerald-950/50 text-emerald-100'
                                : 'border-stone-800 bg-stone-950/60 text-stone-500'
                            }`}
                          >
                            <span className="uppercase font-bold">
                              {tier === 'intermediate' ? 'Interim' : tier}
                            </span>
                            <span className="font-mono font-black">
                              {score !== null ? `${score}%` : unlocked ? 'Unlocked' : 'Locked'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Areas for Improvement */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="border border-emerald-700/70 bg-emerald-950/30 p-3.5 space-y-1.5">
                <p className="text-[10px] font-black uppercase text-emerald-300">Strengths</p>
                {selectedStudent.strengths.length > 0 ? (
                  <ul className="list-disc pl-4 space-y-1 text-emerald-100/85">
                    {selectedStudent.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-emerald-200/60">No mastered topics recorded yet.</p>
                )}
              </div>
              <div className="border border-amber-700/70 bg-amber-950/30 p-3.5 space-y-1.5">
                <p className="text-[10px] font-black uppercase text-amber-300">Areas Requiring Improvement</p>
                {selectedStudent.areasForImprovement.length > 0 ? (
                  <ul className="list-disc pl-4 space-y-1 text-amber-100/85">
                    {selectedStudent.areasForImprovement.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-amber-200/60">No struggling topics flagged.</p>
                )}
              </div>
            </div>

            {/* AI-Generated Professor Recommendations */}
            <div className="border border-purple-500/60 bg-purple-950/35 p-4 space-y-2 text-xs">
              <p className="text-[10px] font-black uppercase tracking-wider text-purple-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> AI-Generated Professor Recommendations
              </p>
              <ul className="list-disc pl-4 space-y-1.5 text-purple-100/90">
                {selectedStudent.aiRecommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>

            {/* Learning Progress History */}
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-sky-300">
                Recent Learning Progress History
              </h3>
              {selectedStudent.history.length === 0 ? (
                <p className="text-xs text-emerald-200/60">No recorded assessment attempts yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {selectedStudent.history.map((h, idx) => (
                    <div
                      key={`${h.topicId}-${idx}`}
                      className="flex items-center justify-between border border-emerald-900 bg-[#07150f] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-emerald-50">{h.label}</span>
                        <span className="ml-2 text-[10px] uppercase text-emerald-300/60">
                          {h.source.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-black ${
                            h.score >= 80
                              ? 'text-emerald-300'
                              : h.score >= 60
                                ? 'text-amber-300'
                                : 'text-rose-300'
                          }`}
                        >
                          {h.score}%
                        </span>
                        <span className="text-[10px] text-emerald-300/60">{formatTimeAgo(h.date)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
