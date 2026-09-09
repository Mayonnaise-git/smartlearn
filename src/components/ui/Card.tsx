import React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  hoverEffect?: boolean;
}

export function Card({ className, glow = false, hoverEffect = false, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'p-6 transition-all duration-300',
        glow ? 'rpg-panel-glow' : 'rpg-panel',
        hoverEffect && 'hover:border-emerald-400/60 hover:-translate-y-1 hover:shadow-card-glow cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-center justify-between gap-4 pb-4 border-b border-emerald-900/40', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-lg font-bold tracking-tight text-emerald-100 leading-snug', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs text-emerald-400/80 leading-relaxed mt-1', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('pt-4 flex flex-col gap-3', className)} {...props}>
      {children}
    </div>
  );
}
