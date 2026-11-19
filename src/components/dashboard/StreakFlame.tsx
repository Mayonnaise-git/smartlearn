import React from 'react';
import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StreakFlameProps {
  currentStreak: number;
  longestStreak?: number;
  className?: string;
}

export function StreakFlame({ currentStreak, longestStreak, className }: StreakFlameProps) {
  const isHot = currentStreak >= 3;
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-3 py-2 border-2 transition-all',
        isHot
          ? 'bg-[#2a1a0f] border-amber-600/70 shadow-gold-glow text-amber-200'
          : 'bg-[#1a0f08] border-amber-900/70 text-amber-300/80',
        className
      )}
    >
      <div className="relative">
        <Flame
          className={cn(
            'w-5 h-5 transition-transform duration-300',
            isHot ? 'text-amber-400 animate-bounce' : 'text-emerald-500/70'
          )}
        />
      </div>
      <div className="flex flex-col">
        <div className="flex items-center gap-1">
          <span className="font-pixel text-[9px] font-bold tracking-tight text-white">{currentStreak}</span>
          <span className="font-pixel text-[7px] uppercase tracking-wider font-semibold text-amber-400/80">Day Streak</span>
        </div>
        {longestStreak !== undefined && (
          <span className="text-[9px] text-emerald-400/60">Best: {longestStreak}d</span>
        )}
      </div>
    </div>
  );
}
