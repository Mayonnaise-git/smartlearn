import React from 'react';
import { Sparkles, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LevelBadgeProps {
  level: number;
  title: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function LevelBadge({ level, title, size = 'md', className }: LevelBadgeProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-950/90 to-darkbg-card border border-emerald-500/40 shadow-fairy-glow', className)}>
      <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-700 text-darkbg-900 font-extrabold text-sm shadow-inner">
        <span>{level}</span>
        <Sparkles className="w-2.5 h-2.5 absolute -top-1 -right-1 text-yellow-300 animate-pulse" />
      </div>
      <div className="flex flex-col">
        <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400/80">Level {level}</span>
        <span className="text-xs font-semibold text-emerald-100">{title}</span>
      </div>
    </div>
  );
}
