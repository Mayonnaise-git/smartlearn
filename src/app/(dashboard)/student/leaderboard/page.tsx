'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Trophy, Users, User, Filter } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StudentPortraitBadge } from '@/components/character/StudentPortraitBadge';
import { useProfile } from '@/hooks/useProfile';
import { fetchAllSubjects, fetchStudentLeaderboard, fetchGuildLeaderboard } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function LeaderboardPage() {
  const { profile } = useProfile();
  const [activeTab, setActiveTab] = useState<'individual' | 'guild'>('individual');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [leaderboardRows, setLeaderboardRows] = useState<any[]>([]);
  const [guildRows, setGuildRows] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const allSubsPromise = fetchAllSubjects();
      const [allSubs] = await Promise.all([allSubsPromise]);
      // Only CP1 (Computer Programming 1) is active as a leaderboard filter.
      const adventureSubjects = allSubs.filter((subject: any) =>
        String(subject.code || '').trim().toUpperCase() === 'CP1'
      );
      setSubjects(adventureSubjects);

      // Dedicated SECURITY DEFINER RPCs read Adventure progress without
      // depending on academic enrollment or professor-submission XP.
      const subjectFilter = selectedSubject === 'ALL' ? null : selectedSubject;
      const leaderboard = await fetchStudentLeaderboard(subjectFilter);
      // Guilds are global now. Their standings always use all Adventure
      // subjects; the subject selector applies only to Individual Rankings.
      const guildLeaderboard = await fetchGuildLeaderboard(null).catch((error) => {
        console.warn('Guild standings are unavailable. Check that the Adventure leaderboard migrations are applied:', error);
        return [];
      });
      setGuildRows(guildLeaderboard.map((guild, index) => ({ ...guild, rank: index + 1 })));

      const rows = leaderboard.map((student) => {
        const totalXp = Number(student.total_xp || 0);
        const level = Math.min(10, Math.floor(Math.max(0, totalXp) / 200) + 1);
        const name = student.display_name || 'Student';

        return {
          id: student.student_id,
          name,
          xp: totalXp,
          level,
          avatar: name.substring(0, 2).toUpperCase(),
          avatarUrl: (student as any).avatar_url || (profile?.id === student.student_id ? profile?.avatar_url : null),
          isCurrentUser: profile?.id === student.student_id,
        };
      });

      rows.sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
      const ranked = rows.map((row, index) => ({ ...row, rank: index + 1 }));
      setLeaderboardRows(ranked);
    } catch (err) {
      console.error('Error loading leaderboard:', err);
      setLeaderboardRows([]);
      setGuildRows([]);
    } finally {
      setLoading(false);
    }
  }, [profile, selectedSubject]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time synchronization
  // Refresh only for Adventure progress or guild/profile changes.
  // Academic submissions and professor-posted quests never affect these rankings.
  useRealtimeSubscription(
    ['ADVENTURE_PROGRESS_UPDATED', 'GUILDS_UPDATED', 'USERS_UPDATED', 'ALL_DATA_CLEARED'],
    () => loadData()
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 pixel-page-banner bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-yellow-400" />
            Social Leaderboard
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Adventure Mode rankings based only on completed learning realms and earned Adventure XP.
          </p>
        </div>

        {/* Subject filter is for individual rankings only. Guild standings
            always compare overall Adventure XP across CP1, DS, and DBM. */}
        {activeTab === 'individual' && (
          <div className="flex items-center gap-2 bg-[#061710] p-1.5 rounded-xl border border-emerald-950">
            <Filter className="w-4 h-4 text-emerald-400 ml-2" />
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              aria-label="Filter individual leaderboard by subject"
              className="bg-transparent text-xs text-emerald-200 font-semibold focus:outline-none pr-3"
            >
              <option value="ALL" className="bg-[#081a13]">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.code} className="bg-[#081a13]">{s.name} ({s.code})</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-emerald-900/60 pb-3">
        <button
          onClick={() => setActiveTab('individual')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'individual'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-emerald-400/70 hover:text-emerald-200'
            }`}
        >
          <User className="w-4 h-4" /> Individual Rankings
        </button>
        <button
          onClick={() => setActiveTab('guild')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === 'guild'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-emerald-400/70 hover:text-emerald-200'
            }`}
        >
          <Users className="w-4 h-4" /> Guild Standings
        </button>
      </div>

      {/* Leaderboard Table Card */}
      <Card glow className="p-3 sm:p-6">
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
                    className={`flex items-center justify-between gap-2 sm:gap-4 p-3 sm:p-4 rounded-xl transition-all ${s.isCurrentUser
                        ? 'bg-emerald-900/40 border-2 border-emerald-400/60 shadow-fairy-glow'
                        : 'bg-emerald-950/40 border border-emerald-900/50 hover:border-emerald-700/50'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
                      {/* Rank Badge */}
                      <div
                        className={`w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl flex items-center justify-center font-bold text-xs sm:text-sm border ${isTop3 ? (medalColors as any)[s.rank] : 'bg-[#061710] border-emerald-950 text-emerald-500'
                          }`}
                      >
                        {s.rank === 1 ? '🥇' : s.rank === 2 ? '🥈' : s.rank === 3 ? '🥉' : `#${s.rank}`}
                      </div>

                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <StudentPortraitBadge
                          avatarUrl={s.avatarUrl}
                          seedKey={String(s.id || s.name)}
                          sizeClass="w-9 h-9 sm:w-10 sm:h-10"
                          borderClass={s.isCurrentUser ? 'border-2 border-amber-400' : 'border border-emerald-500/50'}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <span className="text-xs sm:text-sm font-bold text-white truncate">{s.name}</span>
                            {s.isCurrentUser && <Badge variant="emerald">You</Badge>}
                          </div>
                          <span className="text-[11px] sm:text-xs text-emerald-400/70">Level {s.level} Adventurer</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs sm:text-sm font-black text-lime-300">+{s.xp.toLocaleString()} XP</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-emerald-400/70">
              No students are available in this leaderboard yet.
            </div>
          )
        ) : (
          guildRows.length > 0 ? (
            <div className="flex flex-col gap-3">
              {guildRows.map((guild) => (
                <div key={guild.guild_id} className="flex items-center justify-between gap-4 p-4 rounded-xl bg-emerald-950/40 border border-emerald-900/50">
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm border border-emerald-700 text-emerald-200">#{guild.rank}</div>
                    <div>
                      <div className="text-sm font-bold text-white">{guild.guild_name}</div>
                      <div className="text-xs text-emerald-400/70">{guild.subject_code} · {guild.member_count} members · {Number(guild.total_xp || 0).toLocaleString()} total XP</div>
                    </div>
                  </div>
                  <div className="text-sm font-black text-lime-300">{Number(guild.average_xp || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} avg XP</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-emerald-400/70">No guild standings yet. Guilds will appear after members join and play Adventure Mode.</div>
          )
        )}
      </Card>
    </div>
  );
}
