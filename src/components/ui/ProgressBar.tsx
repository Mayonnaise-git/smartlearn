import React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number; // 0 to 100
  max?: number;
  variant?: 'xp' | 'mana' | 'emerald' | 'gold';
  showLabel?: boolean;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ProgressBar({
  value,
  max = 100,
  variant = 'xp',
  showLabel = false,
  label,
  size = 'md',
  className,
  ...props
}: ProgressBarProps) {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)));

  const sizeClasses = {
    sm: 'h-1.5',
    md: 'h-3',
    lg: 'h-4',
  };

  const gradientClasses = {
    xp: 'xp-gradient-bar',
    mana: 'mana-gradient-bar',
    emerald: 'bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-sm shadow-emerald-500/50',
    gold: 'bg-gradient-to-r from-amber-600 to-yellow-400 shadow-sm shadow-yellow-500/50',
  };

  return (
    <div className={cn('w-full flex flex-col gap-1.5', className)} {...props}>
      {(showLabel || label) && (
        <div className="flex items-center justify-between text-xs text-emerald-300/80 font-medium">
          <span>{label}</span>
          <span>{percentage}%</span>
        </div>
      )}
      <div className={cn('w-full bg-[#051811] rounded-full overflow-hidden border border-emerald-950 p-[1px]', sizeClasses[size])}>
        <div
          className={cn('h-full rounded-full transition-all duration-500 ease-out', gradientClasses[variant])}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
