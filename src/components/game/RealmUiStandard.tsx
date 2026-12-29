'use client';

import React from 'react';

/**
 * SmartLearn Official Full-Viewport Responsive Realm UI Design System.
 *
 * Shared layout primitives & visual tokens applied across all Adventure Mode realms
 * (Syntax Valley, Logic Gate Keep, Looping Labyrinth, Function Forge, Array Apothecary,
 * and future realms).
 *
 * Architecture guarantees:
 * - Full-viewport flex shell (100% width & 100dvh height, zero page scrolling)
 * - Responsive battlefield/stage area that preserves pixel-art proportions
 * - Dedicated reserved feedback region (`RealmFeedbackSlot`) so hints, errors,
 *   warnings, and explanations NEVER shift or expand the game viewport height
 */
export const REALM_UI_TOKENS = {
  rootStack: 'flex h-full min-h-0 w-full flex-1 flex-col gap-1.5 sm:gap-2 overflow-hidden',
  hudBar:
    'shrink-0 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 rounded-sm border-2 px-2 sm:px-3 py-1 sm:py-1.5 shadow-[0_3px_0_#050811]',
  hudDivider: 'hidden sm:block h-4 w-px bg-slate-700',
  hudTimerPill:
    'inline-flex items-center gap-1 rounded-sm border border-slate-700 bg-slate-900 px-2 sm:px-2.5 py-1 font-mono text-[11px] sm:text-xs font-bold text-amber-200',
  hudIconBtn:
    'rounded-sm border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-amber-400 hover:text-amber-300 transition',
  hudExitBtn:
    'inline-flex items-center gap-1 rounded-sm border border-red-800 bg-red-950/60 px-2.5 py-1 text-[11px] font-black uppercase text-red-200 hover:bg-red-800 transition',
  unifiedFrame:
    'flex min-h-0 flex-1 flex-col overflow-hidden rounded-sm border-2 border-slate-700 bg-[#0b1220] shadow-[0_6px_0_#05080f]',
  stageDialogueOverlay:
    'pointer-events-none absolute left-1.5 top-1.5 sm:left-2.5 sm:top-2.5 z-30 max-w-[56%] sm:max-w-[38%] rounded-sm border border-slate-600/80 bg-[#070d18]/85 px-2 py-1 sm:px-2.5 sm:py-1.5 shadow-lg backdrop-blur-[2px]',
  stageCloBadge:
    'pointer-events-none absolute right-1.5 top-1.5 sm:right-2.5 sm:top-2.5 z-30 max-w-[38%] sm:max-w-[30%] rounded-sm border border-sky-600/75 bg-[#071526]/88 px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-right text-[9px] sm:text-[10px] font-bold text-sky-200 shadow-lg backdrop-blur-[2px]',
  terminalOuter: 'flex min-h-0 flex-1 flex-col overflow-hidden p-1.5 sm:p-2.5',
  terminalInner:
    'flex min-h-0 flex-1 flex-col gap-1.5 sm:gap-2 overflow-hidden rounded-sm border border-slate-700/80 bg-[#060b14] p-2 sm:p-2.5',
  terminalBodyScroll: 'flex min-h-0 flex-1 flex-col gap-1.5 sm:gap-2 overflow-y-auto pr-0.5',
  terminalHeader:
    'shrink-0 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2',
  terminalTitle:
    'flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-300',
  terminalSubtitle: 'text-[10px] sm:text-[11px] font-mono text-slate-400',
  terminalGrid: 'grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-12 lg:items-stretch',
  codeBox:
    'flex-1 overflow-auto rounded-sm border border-slate-700/80 bg-[#03070f] px-2.5 py-1.5 sm:px-3 sm:py-2 font-mono text-[11px] sm:text-xs leading-snug text-emerald-300',
  editorTextarea:
    'min-h-[64px] flex-1 w-full rounded-sm border-2 border-slate-700 bg-[#040812] p-2 sm:p-2.5 font-mono text-xs text-emerald-200 focus:border-amber-400 focus:outline-none disabled:opacity-60 resize-none',
  tokenChip:
    'border border-slate-700 bg-[#0d1628] px-2 py-1 sm:px-1.5 sm:py-0.5 font-mono text-[11px] sm:text-[10px] font-bold text-emerald-300 hover:border-amber-400 hover:text-amber-200 active:scale-95 disabled:opacity-40',
  primaryCtaBtn:
    'inline-flex items-center justify-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 active:scale-95 transition disabled:opacity-50',
  optionBase:
    'min-h-[38px] sm:min-h-0 rounded-sm border-2 px-2.5 py-1.5 sm:px-3 sm:py-2 text-left font-mono text-xs sm:text-[13px] font-bold transition active:scale-[0.99] disabled:cursor-not-allowed',
  optionIdle:
    'border-slate-700 bg-[#111b2e] text-slate-100 hover:border-amber-400 hover:bg-[#182640]',
  optionSelected:
    'border-amber-400 bg-amber-950/85 text-amber-100',
  optionCorrect:
    'border-emerald-400 bg-emerald-950/90 text-emerald-200',
  optionWrong:
    'border-red-500 bg-red-950/90 text-red-200',
  optionMuted:
    'border-slate-800 bg-slate-900/50 text-slate-500',
  optionLetterBadge:
    'mr-2 inline-block border border-amber-400/60 px-1.5 py-0.5 text-[10px] font-black text-amber-300',
  hintBanner:
    'flex items-start gap-2 rounded-sm border border-amber-500/70 bg-amber-950/60 px-2.5 py-1.5 text-[11px] text-amber-100',
  feedbackCorrect:
    'flex flex-wrap items-center justify-between gap-2 rounded-sm border-2 border-emerald-500/80 bg-emerald-950/75 px-3 py-1.5 text-emerald-100',
  feedbackWrong:
    'flex flex-wrap items-center justify-between gap-2 rounded-sm border-2 border-red-500/80 bg-red-950/75 px-3 py-1.5 text-red-100',
} as const;

export function RealmTopHudBar({
  borderClass = 'border-amber-600/70',
  bgClass = 'bg-[#0d1424]',
  left,
  right,
}: {
  borderClass?: string;
  bgClass?: string;
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <div className={`${REALM_UI_TOKENS.hudBar} ${borderClass} ${bgClass}`}>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">{left}</div>
      <div className="flex flex-wrap items-center gap-1.5">{right}</div>
    </div>
  );
}

export function RealmStageHudOverlay({
  speaker,
  speakerClass = 'text-amber-300',
  dialogue,
  cloLabel,
}: {
  speaker: string;
  speakerClass?: string;
  dialogue: string;
  cloLabel: string;
}) {
  return (
    <>
      <div className={REALM_UI_TOKENS.stageDialogueOverlay}>
        <div className={`text-[10px] font-black uppercase tracking-wider leading-tight ${speakerClass}`}>
          {speaker}
        </div>
        <p className="mt-0.5 line-clamp-2 whitespace-normal break-words text-[10px] sm:text-[11px] italic leading-snug text-amber-100/95">
          &ldquo;{dialogue}&rdquo;
        </p>
      </div>
      <div className={REALM_UI_TOKENS.stageCloBadge}>{cloLabel}</div>
    </>
  );
}

export type RealmFeedbackTone = 'idle' | 'hint' | 'warning' | 'correct' | 'wrong';

const FEEDBACK_SLOT_STYLES: Record<RealmFeedbackTone, string> = {
  idle: 'border-slate-800/90 bg-[#080f1d] text-slate-400',
  hint: 'border-amber-500/75 bg-amber-950/60 text-amber-100',
  warning: 'border-red-500/85 bg-red-950/80 text-red-100',
  correct: 'border-emerald-500/80 bg-emerald-950/75 text-emerald-100',
  wrong: 'border-red-500/80 bg-red-950/75 text-red-100',
};

/**
 * Dedicated, fixed-height feedback region inside the game terminal.
 * Guarantees that dynamic hints, warnings, compiler errors, and answer explanations
 * NEVER expand the overall game viewport height or push the battlefield off-screen.
 * Long explanations wrap and scroll cleanly inside this reserved band.
 */
export function RealmFeedbackSlot({
  tone = 'idle',
  icon,
  children,
  action,
  className = '',
}: {
  tone?: RealmFeedbackTone;
  icon?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'warning' || tone === 'wrong' ? 'alert' : 'status'}
      aria-live="polite"
      className={`shrink-0 h-[64px] sm:h-[68px] flex items-center justify-between gap-2.5 rounded-sm border-2 px-2.5 sm:px-3 py-1.5 transition-colors ${FEEDBACK_SLOT_STYLES[tone]} ${className}`}
    >
      <div className="flex min-w-0 flex-1 h-full items-start gap-2 overflow-y-auto pr-1 text-[11px] sm:text-xs leading-snug">
        {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
        <div className="min-w-0 flex-1 my-auto whitespace-normal break-words">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
