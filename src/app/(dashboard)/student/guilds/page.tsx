'use client';

import React, { useState, useEffect } from 'react';
import { Users, Shield, Plus, Trophy, Sparkles, UserPlus, FolderPlus } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import { useRealtimeSubscription, broadcastRealtimeEvent } from '@/lib/realtime';

export default function GuildsPage() {
  const { profile } = useProfile();
  const [guilds, setGuilds] = useState<any[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [guildName, setGuildName] = useState('');
  const [guildDesc, setGuildDesc] = useState('');
  const [guildSubject, setGuildSubject] = useState('Computer Programming 1');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem('smartlearn_sim_guilds');
      if (raw) {
        try {
          setGuilds(JSON.parse(raw));
        } catch {
          setGuilds([]);
        }
      }
    }
  }, []);

  useRealtimeSubscription(['ALL_DATA_CLEARED'], () => {
    setGuilds([]);
  });

  const handleCreateGuild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guildName.trim()) return;

    const newGuild = {
      id: `guild_${Date.now()}`,
      name: guildName.trim(),
      subject: guildSubject,
      description: guildDesc.trim() || 'PLMun study group for collaborative missions.',
      memberCount: 1,
      maxMembers: 5,
      totalGuildXp: 0,
      rank: guilds.length + 1,
      members: [
        {
          name: profile?.display_name || profile?.email?.split('@')[0] || 'Guild Founder',
          role: 'Guild Leader',
          xp: 0,
          level: 1,
        },
      ],
    };

    const updated = [...guilds, newGuild];
    setGuilds(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('smartlearn_sim_guilds', JSON.stringify(updated));
    }
    setShowCreateModal(false);
    setGuildName('');
    setGuildDesc('');
    broadcastRealtimeEvent('USERS_UPDATED');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-emerald-400" />
            CITCS Guild Hub
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Form or join 5-member study guilds to earn 20% bonus XP on collaborative quests.
          </p>
        </div>

        <Button size="sm" variant="fairy" onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4" /> Create Guild
        </Button>
      </div>

      {guilds.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {guilds.map((g) => (
            <Card key={g.id} glow className="p-6 flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <Badge variant="emerald">{g.subject}</Badge>
                  <span className="text-xs font-mono text-emerald-400">Rank #{g.rank}</span>
                </div>

                <div className="w-12 h-12 rounded-2xl bg-emerald-950/80 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-fairy-glow">
                  <Shield className="w-6 h-6 text-lime-300" />
                </div>

                <h2 className="text-lg font-bold text-white">{g.name}</h2>
                <p className="text-xs text-emerald-300/80 leading-relaxed">{g.description}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#061710] border border-emerald-950 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-400">Total Guild XP</span>
                  <span className="font-extrabold text-lime-300">+{g.totalGuildXp} XP</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-400">Members</span>
                  <span className="font-semibold text-emerald-100">
                    {g.memberCount} / {g.maxMembers}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-[#091f16] border border-dashed border-emerald-800/60 text-center flex flex-col items-center gap-3">
          <FolderPlus className="w-12 h-12 text-emerald-500/50" />
          <h3 className="text-base font-bold text-white">No Study Guilds Created Yet</h3>
          <p className="text-xs text-emerald-400/70 max-w-md">
            Create a collaborative study guild to team up with classmates and earn shared group bonuses.
          </p>
          <Button size="md" variant="fairy" onClick={() => setShowCreateModal(true)} className="mt-2">
            <Plus className="w-4 h-4" /> Create Your First Guild
          </Button>
        </div>
      )}

      {/* Create Guild Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-2xl bg-[#091f16] border border-emerald-500/40 shadow-card-glow flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-emerald-900/60 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                Found Study Guild
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-emerald-400/70 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateGuild} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Guild Name</label>
                <input
                  type="text"
                  value={guildName}
                  onChange={(e) => setGuildName(e.target.value)}
                  placeholder="e.g. Recursive Knights"
                  required
                  className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Affiliated Subject</label>
                <input
                  type="text"
                  value={guildSubject}
                  onChange={(e) => setGuildSubject(e.target.value)}
                  placeholder="e.g. Data Structures"
                  required
                  className="w-full px-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-emerald-200">Motto / Description</label>
                <textarea
                  rows={3}
                  value={guildDesc}
                  onChange={(e) => setGuildDesc(e.target.value)}
                  placeholder="What is your guild mission?"
                  className="w-full p-3 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="pt-3 border-t border-emerald-900/60 flex items-center justify-end gap-3">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="fairy">
                  Found Guild
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
