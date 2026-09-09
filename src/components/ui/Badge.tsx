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
    emerald: 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30',
    gold: 'bg-amber-950/80 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/20',
    mana: 'bg-sky-950/80 text-sky-300 border border-sky-500/30 shadow-sm shadow-sky-500/20',
    violet: 'bg-purple-950/80 text-purple-300 border border-purple-500/30',
    danger: 'bg-rose-950/80 text-rose-300 border border-rose-500/40',
    neutral: 'bg-emerald-950/40 text-emerald-400/80 border border-emerald-900/50',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full uppercase tracking-wider',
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
