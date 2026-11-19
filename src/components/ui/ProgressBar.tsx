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

  const gradientStyles: Record<string, React.CSSProperties> = {
    xp: {
      background: 'linear-gradient(90deg, #15803d 0%, #4ade80 50%, #86efac 100%)',
      boxShadow: '0 0 6px rgba(74,222,128,0.5)',
    },
    mana: {
      background: 'linear-gradient(90deg, #0369a1 0%, #38bdf8 50%, #7dd3fc 100%)',
      boxShadow: '0 0 6px rgba(56,189,248,0.5)',
    },
    emerald: {
      background: 'linear-gradient(90deg, #15803d 0%, #4ade80 100%)',
      boxShadow: '0 0 6px rgba(74,222,128,0.4)',
    },
    gold: {
      background: 'linear-gradient(90deg, #b45309 0%, #fbbf24 50%, #fde68a 100%)',
      boxShadow: '0 0 6px rgba(251,191,36,0.5)',
    },
  };

  return (
    <div className={cn('w-full flex flex-col gap-1.5', className)} {...props}>
      {(showLabel || label) && (
        <div className="flex items-center justify-between text-xs text-amber-300/80 font-medium">
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '7px' }}>{label}</span>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '7px' }}>{percentage}%</span>
        </div>
      )}
      <div
        className={cn('w-full overflow-hidden p-[1px]', sizeClasses[size])}
        style={{
          background: '#140b05',
          border: '2px solid #59391f',
          boxShadow: 'inset 0 0 0 1px #2a1a0f',
        }}
      >
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%`, ...gradientStyles[variant] }}
        />
      </div>
    </div>
  );
}
