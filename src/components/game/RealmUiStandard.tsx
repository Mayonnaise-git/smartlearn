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
 * - Full-viewport flex shell (100% width & 100dvh height, zero outer page scrolling)
 * - Exact aspect-ratio stage framing (`RealmAspectStageShell`) — zero sprite/background squishing
 * - Clean reserved feedback area (`RealmFeedbackSlot`) exclusively for Hints, Warnings,
 *   and Answer Explanations (zero permanent filler instructions)
 * - Consistent full-viewport cutscene framing (`RealmCutsceneShell`) for all intro/victory/defeat scenes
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
  terminalOuter: 'flex min-h-0 flex-1 flex-col overflow-hidden p-1.5 sm:p-2',
  terminalInner:
    'flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden rounded-sm border border-slate-700/80 bg-[#060b14] p-2 sm:p-2.5',
  terminalBodyScroll: 'flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5',
  terminalHeader:
    'shrink-0 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2',
  terminalTitle:
    'flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-300',
  terminalSubtitle: 'text-[10px] sm:text-[11px] font-mono text-slate-400',
  terminalGrid: 'grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-12 lg:items-stretch',
  codeBox:
    'flex-1 overflow-auto rounded-sm border border-slate-700/80 bg-[#03070f] px-2.5 py-1.5 sm:px-3 sm:py-2 font-mono text-[11px] sm:text-xs leading-snug text-emerald-300',
  editorTextarea:
    'min-h-[60px] flex-1 w-full rounded-sm border-2 border-slate-700 bg-[#040812] p-2 sm:p-2.5 font-mono text-xs text-emerald-200 focus:border-amber-400 focus:outline-none disabled:opacity-60 resize-none',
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
  idle: 'border-slate-800/60 bg-[#050912]/70 text-transparent',
  hint: 'border-amber-500/75 bg-amber-950/60 text-amber-100',
  warning: 'border-red-500/85 bg-red-950/80 text-red-100',
  correct: 'border-emerald-500/80 bg-emerald-950/75 text-emerald-100',
  wrong: 'border-red-500/80 bg-red-950/75 text-red-100',
};

/**
 * Dedicated reserved feedback region inside the game terminal.
 * Exclusively displays dynamic Hints, Warnings, and Answer Explanations —
 * never permanent filler instructions. When idle, stays cleanly empty and unobtrusive.
 * Guarantees dynamic text NEVER expands the viewport or pushes the battlefield off-screen.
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
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const isIdle = tone === 'idle' && !children && !action;
  if (isIdle) {
    return null;
  }
  return (
    <div
      role={tone === 'warning' || tone === 'wrong' ? 'alert' : 'status'}
      aria-live="polite"
      className={`shrink-0 min-h-[40px] max-h-[54px] flex items-center justify-between gap-2 rounded-sm border-2 px-2.5 sm:px-3 py-1 transition-all ${FEEDBACK_SLOT_STYLES[tone]} ${className}`}
    >
      <div className="flex min-w-0 flex-1 max-h-[44px] items-start gap-2 overflow-y-auto pr-1 text-[11px] sm:text-xs leading-snug">
        {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
        <div className="min-w-0 flex-1 my-auto whitespace-normal break-words">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Reusable exact-aspect-ratio stage framing shell for panoramic pixel-art realms.
 * Uses `min(50dvh, calc((100vw - 24px) * aspectH / aspectW))` so the stage preserves
 * 1:1 natural pixel proportions (zero stretching, 100% intact monster pathways) while
 * leaving ~315px+ for the C++ terminal + Hint/Feedback bar so answers NEVER scroll off-screen.
 */
export function RealmAspectStageShell({
  ambientBgSrc,
  aspectW = 1820,
  aspectH = 560,
  bgClass = 'bg-[#070c17]',
  borderClass = 'border-b-2 border-slate-700',
  children,
}: {
  ambientBgSrc?: string;
  aspectW?: number;
  aspectH?: number;
  bgClass?: string;
  borderClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative shrink-0 flex w-full items-center justify-center overflow-hidden ${bgClass} ${borderClass}`}
      style={{
        height: `min(50dvh, calc((100vw - 24px) * ${aspectH} / ${aspectW}))`,
      }}
    >
      {ambientBgSrc && (
        <img
          src={ambientBgSrc}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden h-full w-full scale-105 object-cover opacity-35 blur-md sm:block"
        />
      )}
      {children}
    </div>
  );
}

/**
 * Reusable full-viewport container for all Intro, Victory, Defeat, and Narrative cutscenes.
 * Keeps cutscenes centered within 100dvh, preserves artwork aspect ratios, and allows
 * internal scrolling only if a narrow mobile screen needs it so CTAs are never clipped.
 */
export function RealmCutsceneShell({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex h-full min-h-0 w-full flex-1 flex-col items-center justify-start sm:justify-center overflow-y-auto p-1 sm:p-2 ${className}`}
    >
      <div className="w-full max-w-[1440px]">{children}</div>
    </div>
  );
}
