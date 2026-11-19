import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'emerald' | 'gold' | 'mana' | 'violet' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
}

export function Badge({ className, variant = 'emerald', size = 'sm', children, ...props }: BadgeProps) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[11px] font-medium tracking-wide',
    md: 'px-2.5 py-1 text-xs font-semibold',
  };

  const variantClasses = {
    emerald: 'bg-gradient-to-r from-emerald-900 to-emerald-700 text-emerald-200 border border-emerald-500/30',
    gold: 'bg-gradient-to-r from-amber-900 to-amber-600 text-amber-200 border border-amber-500/40',
    mana: 'bg-gradient-to-r from-sky-900 to-sky-600 text-sky-200 border border-sky-500/30',
    violet: 'bg-gradient-to-r from-purple-900 to-purple-600 text-purple-200 border border-purple-500/30',
    danger: 'bg-gradient-to-r from-rose-900 to-rose-600 text-rose-200 border border-rose-500/40',
    neutral: 'bg-gradient-to-r from-emerald-800 to-emerald-600 text-emerald-300 border border-emerald-900/50',
  };

  return (
    <span
      className={cn(
        'pixel-tag inline-flex items-center gap-1.5 rounded-none uppercase tracking-wider',
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
