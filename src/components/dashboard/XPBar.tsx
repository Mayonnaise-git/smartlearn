import React from 'react';
import { Zap } from 'lucide-react';
import { getLevelFromXp } from '@/lib/utils';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { LevelBadge } from './LevelBadge';
import { cn } from '@/lib/utils';

export interface XPBarProps {
  totalXp: number;
  className?: string;
}

export function XPBar({ totalXp, className }: XPBarProps) {
  const { level, title, currentLevelXp, nextLevelXp, progressPercent } = getLevelFromXp(totalXp);
  const currentProgressXp = totalXp - currentLevelXp;
  const xpNeeded = nextLevelXp - currentLevelXp;

  return (
    <div className={cn('rpg-panel p-4 flex flex-col md:flex-row items-center gap-4 justify-between', className)}>
      <div className="flex items-center gap-3 w-full md:w-auto">
        <LevelBadge level={level} title={title} />
      </div>

      <div className="flex-1 w-full flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-1.5 text-emerald-300">
            <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
            <span>Total XP: <strong className="text-white font-bold">{totalXp.toLocaleString()}</strong></span>
          </div>
          <span className="text-emerald-400/80 text-[11px]">
            {currentProgressXp} / {xpNeeded} XP to Level {level + 1}
          </span>
        </div>

        <ProgressBar
          value={currentProgressXp}
          max={xpNeeded}
          variant="xp"
          size="md"
        />
      </div>
    </div>
  );
}
