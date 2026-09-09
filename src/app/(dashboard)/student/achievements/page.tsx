'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Award, Lock, Sparkles, CheckCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge as UiBadge } from '@/components/ui/Badge';
import { INITIAL_BADGES } from '@/lib/constants';
import { fetchSubmissions } from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function AchievementsPage() {
  const [totalXp, setTotalXp] = useState(0);
  const [completedQuests, setCompletedQuests] = useState(0);

  const loadData = useCallback(async () => {
    try {
      const subs = await fetchSubmissions();
      const approved = subs.filter((s) => s.status === 'approved' || s.status === 'graded');
      const xp = approved.reduce((sum, s) => sum + (s.xp_awarded || 0), 0);
      setTotalXp(xp);
      setCompletedQuests(approved.length);
    } catch (e) {
      console.error('Error loading achievements:', e);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSubscription(['XP_UPDATED', 'SUBMISSIONS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  const earnedBadgeNames = new Set<string>();
  if (completedQuests >= 1) earnedBadgeNames.add('First Commit');
  if (completedQuests >= 10) earnedBadgeNames.add('Syntax Slayer');
  if (completedQuests >= 8) earnedBadgeNames.add('Linked List Legend');
  if (totalXp >= 500) earnedBadgeNames.add('Query Master');
  if (totalXp >= 100) earnedBadgeNames.add('Streak Warrior');

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Award className="w-7 h-7 text-amber-400" />
            Badges & Achievements Gallery
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Unlock trophies across programming milestones, streak consistency, and mission mastery in real-time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <UiBadge variant="gold" size="md">
            {earnedBadgeNames.size} / {INITIAL_BADGES.length} Unlocked
          </UiBadge>
        </div>
      </div>

      {/* Grid of Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {INITIAL_BADGES.map((b) => {
          const isUnlocked = earnedBadgeNames.has(b.name || '');

          return (
            <Card
              key={b.name}
              glow={isUnlocked}
              className={`p-5 transition-all flex flex-col justify-between gap-4 ${
                isUnlocked
                  ? 'border-emerald-500/40 bg-gradient-to-b from-[#0f2c20] to-[#081a13]'
                  : 'opacity-60 grayscale hover:grayscale-0 hover:opacity-90'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner ${
                      isUnlocked
                        ? 'bg-emerald-950 border border-lime-400/60 shadow-fairy-glow'
                        : 'bg-[#05140e] border border-emerald-950 text-emerald-700'
                    }`}
                  >
                    {isUnlocked ? (
                      <Sparkles className="w-6 h-6 text-lime-300 animate-pulse" />
                    ) : (
                      <Lock className="w-5 h-5" />
                    )}
                  </div>

                  <UiBadge variant={isUnlocked ? 'gold' : 'neutral'}>
                    {isUnlocked ? 'Earned' : 'Locked'}
                  </UiBadge>
                </div>

                <h3 className="text-base font-bold text-emerald-100">{b.name}</h3>
                <p className="text-xs text-emerald-400/70 mt-1.5 leading-relaxed">{b.description}</p>
              </div>

              <div className="pt-3 border-t border-emerald-900/50 flex items-center justify-between text-xs">
                <span className="text-[11px] font-mono text-emerald-500/80 uppercase">
                  Criteria: {b.rule_json?.type}
                </span>
                {isUnlocked ? (
                  <span className="text-lime-300 font-semibold flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Claimed
                  </span>
                ) : (
                  <span className="text-emerald-500/60 font-medium">In Progress</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
