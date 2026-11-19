import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'fairy';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, disabled, style, ...props }, ref) => {
    const sizeClasses = {
      sm: 'px-4 py-2 min-h-[34px]',
      md: 'px-5 py-3 min-h-[42px]',
      lg: 'px-7 py-4 min-h-[50px]',
    };

    const pixelFontStyle = {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: size === 'lg' ? '9px' : size === 'sm' ? '7px' : '8px',
      letterSpacing: '0.05em',
      lineHeight: '1.6',
      borderRadius: 0,
      textTransform: 'uppercase' as const,
      imageRendering: 'pixelated' as const,
    };

    const variantStyles: Record<string, React.CSSProperties> = {
      primary: {
        background: 'linear-gradient(180deg, #fbbf24 0%, #b45309 100%)',
        color: '#451a03',
        boxShadow: '0 4px 0 #78350f, 0 6px 0 #451a03, inset 0 1px 0 rgba(255,255,255,0.25)',
      },
      secondary: {
        background: 'linear-gradient(180deg, #3d2415 0%, #2a1a0f 100%)',
        color: '#fbbf24',
        boxShadow: '0 3px 0 rgba(0,0,0,0.5), inset 0 0 0 2px rgba(140,91,50,0.35)',
      },
      outline: {
        background: 'transparent',
        color: '#fbbf24',
        boxShadow: 'inset 0 0 0 2px rgba(140,91,50,0.4)',
      },
      ghost: {
        background: 'transparent',
        color: '#fcd34d',
        boxShadow: 'none',
      },
      danger: {
        background: 'linear-gradient(180deg, #f43f5e 0%, #be123c 100%)',
        color: '#ffffff',
        boxShadow: '0 4px 0 #7f1d1d, 0 6px 0 #450a0a',
      },
      fairy: {
        background: 'linear-gradient(180deg, #fde68a 0%, #fbbf24 50%, #b45309 100%)',
        color: '#451a03',
        boxShadow: '0 4px 0 #78350f, 0 6px 0 #451a03, 0 0 20px rgba(251,191,36,0.4)',
      },
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center gap-2.5 font-bold select-none cursor-pointer',
          'transition-all duration-75 disabled:opacity-50 disabled:cursor-not-allowed',
          'active:[transform:translateY(4px)] active:![box-shadow:none]',
          'hover:brightness-110',
          sizeClasses[size],
          className
        )}
        style={{
          ...pixelFontStyle,
          ...variantStyles[variant],
          ...style,
        }}
        onMouseDown={(e) => {
          if (disabled || isLoading) return;
          const el = e.currentTarget;
          el.style.transform = 'translateY(4px)';
          el.style.boxShadow = variantStyles[variant]?.boxShadow
            ? (variantStyles[variant].boxShadow as string).replace(/0 4px 0[^,]+,?\s*0 6px 0[^,]+,?\s*/, '')
            : 'none';
          props.onMouseDown?.(e);
        }}
        onMouseUp={(e) => {
          if (disabled || isLoading) return;
          const el = e.currentTarget;
          el.style.transform = '';
          el.style.boxShadow = variantStyles[variant]?.boxShadow as string || '';
          props.onMouseUp?.(e);
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget;
          el.style.transform = '';
          el.style.boxShadow = variantStyles[variant]?.boxShadow as string || '';
          props.onMouseLeave?.(e);
        }}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin h-3.5 w-3.5 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
