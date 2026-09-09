import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'fairy';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, disabled, ...props }, ref) => {
    const sizeClasses = {
      sm: 'px-3.5 py-2 text-xs font-semibold rounded-xl min-h-[36px]',
      md: 'px-5 py-2.5 text-sm font-semibold rounded-xl min-h-[42px]',
      lg: 'px-7 py-3.5 text-base font-bold rounded-2xl min-h-[48px]',
    };

    const variantClasses = {
      primary: 'game-button text-white',
      secondary: 'game-button-secondary text-emerald-200',
      outline: 'border border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/50 hover:border-emerald-400 hover:text-white',
      ghost: 'text-emerald-300/80 hover:text-emerald-100 hover:bg-emerald-950/40',
      danger: 'bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white border-b-2 border-rose-950 shadow-md shadow-rose-950/40',
      fairy: 'bg-gradient-to-r from-emerald-400 via-lime-400 to-teal-300 text-darkbg-900 font-extrabold hover:opacity-95 shadow-fairy-glow hover:scale-[1.02] active:scale-[0.98]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center gap-2.5 font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer',
          sizeClasses[size],
          variantClasses[variant],
          className
        )}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin h-4 w-4 text-current"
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
