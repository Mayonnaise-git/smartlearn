'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Trophy, Users, User, Medal, Sparkles, Filter } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useProfile } from '@/hooks/useProfile';
import { fetchAllUsers, fetchSubmissions, fetchAllSubjects } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function LeaderboardPage() {
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState<'individual' | 'guild'>('individual');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [leaderboardRows, setLeaderboardRows] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [users, subs, allSubs] = await Promise.all([
        fetchAllUsers(),
        fetchSubmissions(),
        fetchAllSubjects(),
      ]);

      setSubjects(allSubs);

      // Aggregate XP per student
      const xpMap = new Map<string, number>();
      subs.forEach((s) => {
        if (s.status === 'approved' || s.status === 'graded') {
          const prev = xpMap.get(s.student_id) || 0;
          xpMap.set(s.student_id, prev + (s.xp_awarded || 0));
        }
      });

      const studentsOnly = users.filter((u) => u.role === 'student');

      // If current user is a student, ensure they appear even if not in list
      if (profile && !studentsOnly.some((s) => s.id === profile.id)) {
        studentsOnly.push(profile);
      }

      const rows = studentsOnly.map((st) => {
        const totalXp = xpMap.get(st.id) || 0;
        const level = Math.max(1, Math.floor(totalXp / 100) + 1);
        const name = st.display_name || st.email.split('@')[0];

        return {
          id: st.id,
          name,
          xp: totalXp,
          level,
          avatar: name.substring(0, 2).toUpperCase(),
          isCurrentUser: profile?.id === st.id,
        };
      });

      // Sort descending by XP
      rows.sort((a, b) => b.xp - a.xp);

      // Assign ranks
      const ranked = rows.map((r, idx) => ({ ...r, rank: idx + 1 }));
      setLeaderboardRows(ranked);
    } catch (err) {
      console.error('Error loading leaderboard:', err);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time synchronization
  useRealtimeSubscription(['XP_UPDATED', 'SUBMISSIONS_UPDATED', 'USERS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-yellow-400" />
            Social Leaderboard
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Real-time CITCS ranking with instant live XP sync whenever professors award grades.
          </p>
        </div>

        {/* Subject Filter Dropdown */}
        <div className="flex items-center gap-2 bg-[#061710] p-1.5 rounded-xl border border-emerald-950">
          <Filter className="w-4 h-4 text-emerald-400 ml-2" />
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            aria-label="Filter leaderboard by subject"
            className="bg-transparent text-xs text-emerald-200 font-semibold focus:outline-none pr-3"
          >
            <option value="ALL" className="bg-[#081a13]">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.code} className="bg-[#081a13]">{s.name} ({s.code})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-emerald-900/60 pb-3">
        <button
          onClick={() => setActiveTab('individual')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'individual'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-emerald-400/70 hover:text-emerald-200'
          }`}
        >
          <User className="w-4 h-4" /> Individual Rankings
        </button>
        <button
          onClick={() => setActiveTab('guild')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'guild'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-emerald-400/70 hover:text-emerald-200'
          }`}
        >
          <Users className="w-4 h-4" /> Guild Standings
        </button>
      </div>

      {/* Leaderboard Table Card */}
      <Card glow className="p-6">
        {activeTab === 'individual' ? (
          loading ? (
            <div className="p-8 text-center text-xs text-emerald-400">Loading live rankings...</div>
          ) : leaderboardRows.length > 0 ? (
            <div className="flex flex-col gap-3">
              {leaderboardRows.map((s) => {
                const isTop3 = s.rank <= 3;
                const medalColors = {
                  1: 'text-yellow-400 bg-amber-950/80 border-amber-500/50 shadow-gold-glow',
                  2: 'text-slate-300 bg-slate-900/80 border-slate-500/50',
                  3: 'text-amber-600 bg-amber-950/40 border-amber-700/50',
                };

                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                      s.isCurrentUser
                        ? 'bg-emerald-900/40 border-2 border-emerald-400/60 shadow-fairy-glow'
                        : 'bg-emerald-950/40 border border-emerald-900/50 hover:border-emerald-700/50'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Rank Badge */}
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm border ${
                          isTop3 ? (medalColors as any)[s.rank] : 'bg-[#061710] border-emerald-950 text-emerald-500'
                        }`}
                      >
                        {s.rank === 1 ? '🥇' : s.rank === 2 ? '🥈' : s.rank === 3 ? '🥉' : `#${s.rank}`}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-800/60 flex items-center justify-center text-xs font-bold text-emerald-100">
                          {s.avatar}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-white">{s.name}</span>
                            {s.isCurrentUser && <Badge variant="emerald">You</Badge>}
                          </div>
                          <span className="text-xs text-emerald-400/70">Level {s.level} Adventurer</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-black text-lime-300">+{s.xp.toLocaleString()} XP</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-emerald-400/70">
              No students enrolled or graded yet. Complete and grade quests to populate live rankings!
            </div>
          )
        ) : (
          <div className="p-8 text-center text-xs text-emerald-400/70">
            No guilds formed yet. Create or join a 5-member study guild to unlock guild rankings!
          </div>
        )}
      </Card>
    </div>
  );
}
