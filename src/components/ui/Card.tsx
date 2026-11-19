import React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  hoverEffect?: boolean;
  pixelCorners?: boolean;
}

export function Card({ className, glow = false, hoverEffect = false, pixelCorners = false, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'p-6 transition-all duration-200 relative',
        glow ? 'pixel-panel-glow' : 'pixel-panel',
        hoverEffect && 'hover:-translate-y-0.5 cursor-pointer',
        pixelCorners && 'pixel-corners',
        className
      )}
      style={{
        background: 'linear-gradient(180deg, #2a1a0f 0%, #170d07 100%)',
        boxShadow: 'inset 0 0 0 2px #59391f, inset 0 0 0 4px #150a04',
        border: '2px solid #8c5b32',
      }}
      {...props}
    >
      {/* Pixel corner accents */}
      {pixelCorners && (
        <>
          <div className="absolute top-0 left-0 w-2 h-2 bg-lime-400/60" />
          <div className="absolute top-0 right-0 w-2 h-2 bg-lime-400/60" />
          <div className="absolute bottom-0 left-0 w-2 h-2 bg-emerald-700/60" />
          <div className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-700/60" />
        </>
      )}
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center justify-between gap-4 pb-4', className)}
      style={{ borderBottom: '2px solid rgba(140,91,50,0.3)' }}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('font-bold tracking-tight text-amber-100 leading-snug', className)}
      style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '11px', lineHeight: '1.8' }}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs text-amber-400/80 leading-relaxed mt-1', className)} {...props}>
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
