'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Compass, Zap, Flame, Trophy, Award, BookOpen, ArrowRight, CheckCircle2, Clock, FolderPlus } from 'lucide-react';
import { XPBar } from '@/components/dashboard/XPBar';
import { StreakFlame } from '@/components/dashboard/StreakFlame';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import { Subject, Quest } from '@/types';
import {
  fetchAllSubjects,
  fetchQuestsForSubject,
  fetchSubmissions,
  ExtendedSubmission,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function StudentDashboardPage() {
  const { profile } = useProfile();
  const userName = profile?.display_name || profile?.email?.split('@')[0] || 'Adventurer';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [allQuests, setAllQuests] = useState<Quest[]>([]);
  const [submissions, setSubmissions] = useState<ExtendedSubmission[]>([]);
  const [totalXp, setTotalXp] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [subs, quests, subsData] = await Promise.all([
        fetchAllSubjects(),
        fetchQuestsForSubject(),
        fetchSubmissions(undefined, profile?.id),
      ]);

      const mySubs = profile?.id
        ? subsData.filter((s) => s.student_id === profile.id)
        : subsData;

      setSubjects(subs);
      setAllQuests(quests);
      setSubmissions(mySubs);

      // Sum all approved / graded XP for this student
      const earned = mySubs
        .filter((s) => s.status === 'approved' || s.status === 'graded')
        .reduce((sum, s) => sum + (s.xp_awarded || 0), 0);
      setTotalXp(earned);
    } catch (err) {
      console.error('Error loading student dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time listener: instantly update when subjects, quests, submissions, or XP change!
  useRealtimeSubscription(
    ['SUBJECTS_UPDATED', 'QUESTS_UPDATED', 'SUBMISSIONS_UPDATED', 'XP_UPDATED', 'ALL_DATA_CLEARED'],
    () => {
      loadData();
    }
  );

  // Available quests that student hasn't completed yet
  const completedQuestIds = new Set(
    submissions.filter((s) => s.status === 'approved').map((s) => s.quest_id)
  );
  const pendingQuestIds = new Set(
    submissions.filter((s) => s.status === 'pending').map((s) => s.quest_id)
  );

  const activeQuests = allQuests.filter((q) => !completedQuestIds.has(q.id));

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome & XP Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Welcome, <span className="text-emerald-400">{userName}</span>! 👋
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            CITCS Adventurer · Start your journey across real-time gamified subjects.
          </p>
        </div>
        <StreakFlame currentStreak={totalXp > 0 ? 1 : 0} longestStreak={totalXp > 0 ? 1 : 0} />
      </div>

      {/* Main XP Progress Bar */}
      <XPBar totalXp={totalXp} />

      {/* Grid: Enrolled Subjects Progress & Active Quests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Enrolled Subjects & Progress Map Gateways */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-emerald-100 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-400" />
              Subjects & Progress Maps
            </h2>
            <span className="text-xs text-emerald-400/60">{subjects.length} Active Courses</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-emerald-400">Loading live courses...</div>
          ) : subjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {subjects.map((sub) => {
                const subQuests = allQuests.filter(
                  (q) => q.subject_id === sub.id || (q as any).subject_code === sub.code
                );
                const completedInSub = subQuests.filter((q) => completedQuestIds.has(q.id)).length;
                const progressPct =
                  subQuests.length > 0 ? Math.round((completedInSub / subQuests.length) * 100) : 0;

                return (
                  <Card key={sub.id} hoverEffect className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-950/80 border border-emerald-500/30 flex items-center justify-center font-mono font-bold text-sm text-lime-300">
                          {sub.code}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">{sub.name}</h3>
                          <p className="text-xs text-emerald-400/70">
                            {subQuests.length} Quests Total · {completedInSub} Completed
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right hidden sm:block">
                          <span className="text-xs font-bold text-emerald-300">{progressPct}%</span>
                          <div className="w-24 h-2 bg-[#051811] rounded-full overflow-hidden border border-emerald-950 mt-1">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>

                        <Link href={`/student/subjects/${sub.code.toLowerCase()}`}>
                          <Button size="sm" variant="primary">
                            Progress Map <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="p-10 rounded-2xl bg-[#091f16] border border-dashed border-emerald-800/60 text-center flex flex-col items-center gap-3">
              <FolderPlus className="w-10 h-10 text-emerald-500/50" />
              <h3 className="text-base font-bold text-white">No Subjects Available Yet</h3>
              <p className="text-xs text-emerald-400/70 max-w-md">
                Switch to the <strong>Professor Portal</strong> to create a subject! As soon as you add one, it will appear here in real-time.
              </p>
              <Link href="/professor">
                <Button size="sm" variant="fairy" className="mt-2">
                  Go to Professor Portal →
                </Button>
              </Link>
            </div>
          )}

          {/* Active Quests List */}
          <div className="mt-2 flex flex-col gap-3">
            <h2 className="text-lg font-bold text-emerald-100 flex items-center gap-2">
              <Compass className="w-5 h-5 text-emerald-400" />
              Available Quests ({activeQuests.length})
            </h2>

            {activeQuests.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeQuests.map((q) => {
                  const isPending = pendingQuestIds.has(q.id);
                  const subCode = (q as any).subject_code || (subjects.find(s => s.id === q.subject_id)?.code) || 'CP1';

                  return (
                    <Card key={q.id} className="p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="emerald">{subCode}</Badge>
                          <Badge variant="gold">+{q.xp_reward} XP</Badge>
                        </div>
                        <h4 className="text-sm font-bold text-emerald-100">{q.title}</h4>
                        <p className="text-xs text-emerald-400/70 line-clamp-2 mt-1">
                          {q.description || 'No description'}
                        </p>
                      </div>

                      {isPending ? (
                        <div className="p-2 rounded-xl bg-amber-950/40 border border-amber-500/30 text-center text-xs text-amber-300 font-semibold flex items-center justify-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Pending Professor Review
                        </div>
                      ) : (
                        <Link href={`/student/subjects/${subCode.toLowerCase()}/quests/${q.id}`}>
                          <Button size="sm" variant="fairy" className="w-full">
                            Accept Quest <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      )}
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-[#061710] border border-emerald-950 text-center text-xs text-emerald-400/70">
                No active quests to complete right now. You are all caught up!
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Badges & Social Links */}
        <div className="flex flex-col gap-6">
          <Card glow className="p-5">
            <CardHeader className="border-b-0 pb-0">
              <div className="flex items-center justify-between w-full">
                <CardTitle className="text-base flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  Your Badges
                </CardTitle>
                <Link href="/student/achievements" className="text-xs text-emerald-400 hover:text-lime-300">
                  View All
                </Link>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-4">
              {totalXp > 0 ? (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-900/50">
                  <span className="text-2xl">🌱</span>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-emerald-100">First Commit</span>
                    <span className="text-[10px] text-emerald-400/60">Unlocked via Quest Submission</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#061710] border border-emerald-950 text-center text-xs text-emerald-500/70">
                  No badges earned yet. Complete your first quest to unlock the <strong>First Commit</strong> badge!
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Links */}
          <Card className="p-5 flex flex-col gap-3">
            <h3 className="text-sm font-bold text-emerald-100 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-lime-400" />
              Real-time Social Hub
            </h3>
            <p className="text-xs text-emerald-400/70">
              Compete with classmates on the live leaderboard as XP is awarded.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <Link href="/student/leaderboard">
                <Button size="sm" variant="outline" className="w-full text-xs">
                  Leaderboard
                </Button>
              </Link>
              <Link href="/student/guilds">
                <Button size="sm" variant="outline" className="w-full text-xs">
                  Guild Hub
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
