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
    <div className={cn('inline-flex items-center gap-2.5 px-3 py-2 bg-gradient-to-r from-amber-950/90 to-[#1a0f08] border-2 border-amber-600/60 shadow-gold-glow', className)}>
      <div className="relative flex items-center justify-center w-8 h-8 bg-gradient-to-b from-yellow-300 to-amber-600 text-amber-950 font-extrabold text-sm shadow-inner border-2 border-amber-900">
        <span>{level}</span>
        <Sparkles className="w-2.5 h-2.5 absolute -top-1 -right-1 text-yellow-300 animate-pulse" />
      </div>
      <div className="flex flex-col">
        <span className="font-pixel text-[7px] uppercase font-bold tracking-wider text-amber-400/80">Level {level}</span>
        <span className="font-pixel text-[8px] font-semibold text-amber-100">{title}</span>
      </div>
    </div>
  );
}
