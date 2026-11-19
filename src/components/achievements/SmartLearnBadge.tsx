import React from 'react';

export type BadgeSubject = 'CP1' | 'DS' | 'DBM';
export type BadgeVariant = 'difficult' | 'practice' | 'confident' | 'conqueror' | 'ultimate';

const PALETTES: Record<BadgeSubject, { main: string; light: string; dark: string }> = {
  CP1: { main: '#159dff', light: '#b9f4ff', dark: '#0755c9' },
  DS: { main: '#8bd52b', light: '#e7ff9b', dark: '#258b26' },
  DBM: { main: '#f02bd0', light: '#ffd2fa', dark: '#a000b6' },
};

interface SmartLearnBadgeProps {
  subject?: BadgeSubject;
  variant: BadgeVariant;
  size?: number;
  className?: string;
  title?: string;
}

export default function SmartLearnBadge({
  subject = 'CP1',
  variant,
  size = 56,
  className = '',
  title,
}: SmartLearnBadgeProps) {
  const colors = PALETTES[subject];
  const isUltimate = variant === 'ultimate';
  const primary = isUltimate ? '#159dff' : colors.main;
  const secondary = isUltimate ? '#8bd52b' : colors.light;
  const tertiary = isUltimate ? '#f02bd0' : colors.dark;
  const ringCount = variant === 'difficult' ? 1 : variant === 'practice' ? 2 : 3;
  const winged = variant === 'conqueror' || isUltimate;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={title || `${subject} ${variant} badge`}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`badge-metal-${subject}-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff5a8" />
          <stop offset=".42" stopColor="#ffb51d" />
          <stop offset="1" stopColor="#b84b08" />
        </linearGradient>
        <linearGradient id={`badge-core-${subject}-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={secondary} />
          <stop offset=".5" stopColor={primary} />
          <stop offset="1" stopColor={tertiary} />
        </linearGradient>
        <radialGradient id={`badge-glow-${subject}-${variant}`} cx=".35" cy=".25" r=".8">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
          <stop offset=".24" stopColor={secondary} />
          <stop offset="1" stopColor={primary} />
        </radialGradient>
      </defs>

      {winged && (
        <g stroke="#f6a51a" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M29 53 C18 47 9 35 8 19 C20 23 31 32 38 44 L35 61 Z" fill="#ffcf31" />
          <path d="M71 53 C82 47 91 35 92 19 C80 23 69 32 62 44 L65 61 Z" fill="#ffcf31" />
          <path d="M29 54 L13 31 M32 57 L19 43 M71 54 L87 31 M68 57 L81 43" fill="none" stroke="#fff18a" strokeWidth="3" />
          <path d="M35 60 C25 62 18 58 13 51 C24 50 31 52 39 56 M65 60 C75 62 82 58 87 51 C76 50 69 52 61 56" fill="#f59e0b" />
        </g>
      )}

      <circle cx="50" cy="50" r={variant === 'difficult' ? 34 : variant === 'practice' ? 38 : 42}
        fill={`url(#badge-metal-${subject}-${variant})`} stroke="#7e2c08" strokeWidth="3" />
      <circle cx="50" cy="50" r={variant === 'difficult' ? 29 : variant === 'practice' ? 33 : 37}
        fill="#09203b" stroke="#ffe27a" strokeWidth="2" />

      {Array.from({ length: ringCount }).map((_, index) => {
        const radius = 27 - index * 5;
        return (
          <circle key={index} cx="50" cy="50" r={radius}
            fill="none" stroke={index === 0 ? '#ffcf3f' : primary}
            strokeWidth={variant === 'confident' ? 3 : 2.5} opacity=".95" />
        );
      })}

      <circle cx="50" cy="50" r="20" fill={`url(#badge-core-${subject}-${variant})`}
        stroke="#ffdf64" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="13" fill={`url(#badge-glow-${subject}-${variant})`}
        stroke="#fff5b0" strokeWidth="1.5" />
      <path d="M42 42 L47 47 L58 36" fill="none" stroke="#fffde4" strokeWidth="3"
        strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
      <path d="M50 8 L53 15 L61 16 L55 22 L56 30 L50 26 L44 30 L45 22 L39 16 L47 15 Z"
        fill="#fff36b" stroke="#f39a16" strokeWidth="1.5" />

      {variant === 'conqueror' && (
        <path d="M37 11 L39 3 L50 10 L61 3 L63 11" fill="none" stroke="#fff18a" strokeWidth="3" />
      )}
      {isUltimate && (
        <g stroke="#ffb51d" strokeWidth="2" strokeLinejoin="round">
          <path d="M31 25 L25 8 L42 18 L50 5 L58 18 L75 8 L69 25 Z" fill="#ffd84b" />
          <path d="M35 25 H65 L62 32 H38 Z" fill="#f59e0b" />
          <circle cx="50" cy="13" r="3" fill="#f02bd0" stroke="#fff2a6" />
        </g>
      )}
      <circle cx="50" cy="50" r="3" fill="#fff9cb" />
    </svg>
  );
}
