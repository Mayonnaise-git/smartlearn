'use client';

import React from 'react';
import { GameScenario, SavedRealmProgress } from '@/lib/game-engine/types';
import {
  Sparkles,
  CheckCircle2,
  Trophy,
  Star,
  ShieldAlert,
  Gamepad2,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { TopicDifficultyRating } from '@/types';

interface RealmCardProps {
  scenario: GameScenario;
  index: number;
  savedProgress?: SavedRealmProgress;
  studentDifficulty?: TopicDifficultyRating;
  onSelect: (scenarioId: string) => void;
  isLocked?: boolean;
  lockReason?: string | null;
  scheduleTag?: string;
}

interface PortalPalette {
  ringOuter: string;
  ringInner: string;
  coreGlow: string;
  borderGlow: string;
  moteColor: string;
  badgeText: string;
  emblem: string;
}

const PORTAL_THEMES: Record<string, PortalPalette> = {
  cp1_variables: {
    ringOuter: 'conic-gradient(from 0deg, #10b981, #34d399, transparent 45%, #84cc16, #10b981)',
    ringInner: 'conic-gradient(from 180deg, #a3e635, transparent 50%, #34d399, #059669)',
    coreGlow: 'radial-gradient(circle, rgba(163,230,53,0.65) 0%, rgba(16,185,129,0.35) 45%, rgba(6,24,18,0.95) 78%)',
    borderGlow: 'rgba(52, 211, 153, 0.45)',
    moteColor: '#bef264',
    badgeText: 'text-emerald-300',
    emblem: '⚡',
  },
  cp1_conditionals: {
    ringOuter: 'conic-gradient(from 0deg, #0ea5e9, #38bdf8, transparent 45%, #22d3ee, #0284c7)',
    ringInner: 'conic-gradient(from 180deg, #67e8f9, transparent 50%, #38bdf8, #0369a1)',
    coreGlow: 'radial-gradient(circle, rgba(103,232,249,0.65) 0%, rgba(14,165,233,0.35) 45%, rgba(7,20,34,0.95) 78%)',
    borderGlow: 'rgba(56, 189, 248, 0.45)',
    moteColor: '#67e8f9',
    badgeText: 'text-sky-300',
    emblem: '🗝️',
  },
  cp1_loops: {
    ringOuter: 'conic-gradient(from 0deg, #f59e0b, #fbbf24, transparent 45%, #fde047, #d97706)',
    ringInner: 'conic-gradient(from 180deg, #fef08a, transparent 50%, #fbbf24, #b45309)',
    coreGlow: 'radial-gradient(circle, rgba(253,224,71,0.65) 0%, rgba(245,158,11,0.35) 45%, rgba(28,16,6,0.95) 78%)',
    borderGlow: 'rgba(251, 191, 36, 0.45)',
    moteColor: '#fde047',
    badgeText: 'text-amber-300',
    emblem: '🌀',
  },
  cp1_functions: {
    ringOuter: 'conic-gradient(from 0deg, #f97316, #fb923c, transparent 45%, #facc15, #c2410c)',
    ringInner: 'conic-gradient(from 180deg, #fed7aa, transparent 50%, #fb923c, #9a3412)',
    coreGlow: 'radial-gradient(circle, rgba(251,146,60,0.68) 0%, rgba(234,88,12,0.35) 45%, rgba(30,13,6,0.95) 78%)',
    borderGlow: 'rgba(251, 146, 60, 0.45)',
    moteColor: '#fdba74',
    badgeText: 'text-orange-300',
    emblem: '🔥',
  },
  cp1_arrays: {
    ringOuter: 'conic-gradient(from 0deg, #a855f7, #c084fc, transparent 45%, #e879f9, #7e22ce)',
    ringInner: 'conic-gradient(from 180deg, #f0abfc, transparent 50%, #c084fc, #6b21a8)',
    coreGlow: 'radial-gradient(circle, rgba(232,121,249,0.65) 0%, rgba(168,85,247,0.35) 45%, rgba(20,10,32,0.95) 78%)',
    borderGlow: 'rgba(192, 132, 252, 0.45)',
    moteColor: '#e879f9',
    badgeText: 'text-fuchsia-300',
    emblem: '💎',
  },
};

function ChainOverlaySvg() {
  // Renders two heavy diagonal iron chains crossing across the sealed portal
  const links = Array.from({ length: 13 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 320 200"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full realm-chain-overlay z-20"
    >
      <defs>
        <linearGradient id="ironChainGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="45%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>
      {/* Diagonal Chain 1: Top-Left to Bottom-Right */}
      <g>
        {links.map((i) => {
          const x = -10 + i * 28;
          const y = -8 + i * 17.5;
          return (
            <rect
              key={`c1-${i}`}
              x={x}
              y={y}
              width={26}
              height={11}
              rx={5.5}
              fill="none"
              stroke="url(#ironChainGrad)"
              strokeWidth={4.2}
              transform={`rotate(32 ${x + 13} ${y + 5.5})`}
            />
          );
        })}
      </g>
      {/* Diagonal Chain 2: Bottom-Left to Top-Right */}
      <g>
        {links.map((i) => {
          const x = -10 + i * 28;
          const y = 196 - i * 17.5;
          return (
            <rect
              key={`c2-${i}`}
              x={x}
              y={y}
              width={26}
              height={11}
              rx={5.5}
              fill="none"
              stroke="url(#ironChainGrad)"
              strokeWidth={4.2}
              transform={`rotate(-32 ${x + 13} ${y + 5.5})`}
            />
          );
        })}
      </g>
    </svg>
  );
}

export function RealmCard({
  scenario,
  index,
  savedProgress,
  studentDifficulty,
  onSelect,
  isLocked = false,
  lockReason = null,
  scheduleTag,
}: RealmCardProps) {
  const isCompleted = !isLocked && savedProgress?.completed;
  const bestScore = savedProgress?.bestScore;
  const xp = savedProgress?.xp;
  const stars = savedProgress?.stars || 0;
  const relicUnlocked = !isLocked && savedProgress?.relicUnlocked;
  const theme = PORTAL_THEMES[scenario.topicId] || PORTAL_THEMES.cp1_variables;

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden border-2 text-left transition-all duration-300 ${
        isLocked
          ? 'border-stone-700/90 bg-gradient-to-b from-[#171618] via-[#101112] to-[#0a0b0c] shadow-[0_6px_0_#050506]'
          : isCompleted
            ? 'border-emerald-500/80 bg-gradient-to-b from-[#0e261c] via-[#0a1b14] to-[#07130e] hover:-translate-y-1 hover:border-emerald-300 shadow-[0_6px_0_#04100a]'
            : 'border-amber-700/70 bg-gradient-to-b from-[#131f1a] via-[#0c1612] to-[#07100c] hover:-translate-y-1 hover:border-amber-400 shadow-[0_6px_0_#050a07]'
      }`}
      style={
        !isLocked
          ? {
              boxShadow: `0 6px 0 #050a07, 0 0 22px -6px ${theme.borderGlow}`,
            }
          : undefined
      }
    >
      {/* ── TOP PORTAL ARCHWAY GATEWAY ── */}
      <div
        className={`relative h-44 w-full overflow-hidden border-b-2 flex items-center justify-center ${
          isLocked
            ? 'border-stone-800 bg-[#0d0d0f]'
            : 'border-amber-900/60 bg-[#060f0b]'
        }`}
      >
        {/* Subtle carved stone pillar framing */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 border-r border-white/5 bg-gradient-to-r from-black/70 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-4 border-l border-white/5 bg-gradient-to-l from-black/70 to-transparent" />

        {/* Top-left Realm index badge */}
        <div className="absolute left-3 top-2.5 z-10 flex items-center gap-1.5">
          <span
            className={`px-2 py-0.5 text-[9px] font-black uppercase tracking-widest border ${
              isLocked
                ? 'border-stone-700 bg-stone-900/90 text-stone-400'
                : 'border-amber-500/60 bg-black/75 text-amber-300'
            }`}
          >
            PORTAL 0{index + 1}
          </span>
          {scheduleTag && (
            <span className="px-1.5 py-0.5 text-[8px] font-bold uppercase border border-white/10 bg-black/70 text-stone-300">
              {scheduleTag}
            </span>
          )}
        </div>

        {/* Top-right status icon */}
        <div className="absolute right-3 top-2.5 z-10">
          {isLocked ? (
            <span className="inline-flex items-center gap-1 border border-rose-700/80 bg-rose-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-rose-200">
              <Lock size={10} /> SEALED
            </span>
          ) : isCompleted ? (
            <span className="inline-flex items-center gap-1 border border-lime-500/60 bg-emerald-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-lime-300">
              <CheckCircle2 size={11} /> CONQUERED
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 border border-amber-500/40 bg-black/70 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-amber-300">
              <Sparkles size={10} /> OPEN
            </span>
          )}
        </div>

        {/* Archway Portal Gate */}
        <div
          className={`relative mt-5 flex h-32 w-32 items-center justify-center rounded-t-full rounded-b-xl border-2 p-2 ${
            isLocked
              ? 'border-stone-700 bg-[#131316] grayscale opacity-55'
              : 'border-amber-500/50 bg-black/60'
          }`}
          style={
            !isLocked
              ? {
                  boxShadow: `inset 0 0 18px ${theme.borderGlow}, 0 0 24px -4px ${theme.borderGlow}`,
                }
              : undefined
          }
        >
          {/* Outer swirling energy ring */}
          <div
            className={`absolute inset-1 rounded-full ${isLocked ? 'opacity-25' : 'realm-vortex-outer opacity-90 group-hover:opacity-100'}`}
            style={{
              background: isLocked
                ? 'conic-gradient(from 0deg, #52525b, transparent 55%, #3f3f46)'
                : theme.ringOuter,
              WebkitMaskImage: 'radial-gradient(circle, transparent 55%, black 58%)',
              maskImage: 'radial-gradient(circle, transparent 55%, black 58%)',
            }}
          />

          {/* Inner counter-rotating arcane ring */}
          <div
            className={`absolute inset-3.5 rounded-full ${isLocked ? 'opacity-20' : 'realm-vortex-inner opacity-85'}`}
            style={{
              background: isLocked
                ? 'conic-gradient(from 90deg, #71717a, transparent 60%, #27272a)'
                : theme.ringInner,
              WebkitMaskImage: 'radial-gradient(circle, transparent 58%, black 62%)',
              maskImage: 'radial-gradient(circle, transparent 58%, black 62%)',
            }}
          />

          {/* Pulsing Portal Core */}
          <div
            className={`absolute inset-5 rounded-full ${isLocked ? 'opacity-40' : 'realm-portal-core'}`}
            style={{
              background: isLocked
                ? 'radial-gradient(circle, rgba(82,82,91,0.45) 0%, rgba(15,15,18,0.95) 75%)'
                : theme.coreGlow,
            }}
          />

          {/* Floating Arcane Motes (Open Portals Only) */}
          {!isLocked && (
            <>
              <span
                className="realm-mote pointer-events-none absolute left-6 bottom-6 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: theme.moteColor, animationDelay: '0s' }}
              />
              <span
                className="realm-mote pointer-events-none absolute right-7 bottom-5 h-1 w-1 rounded-full"
                style={{ backgroundColor: theme.moteColor, animationDelay: '1.1s' }}
              />
              <span
                className="realm-mote pointer-events-none absolute left-1/2 bottom-4 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: theme.moteColor, animationDelay: '2.1s' }}
              />
            </>
          )}

          {/* Center Floating Realm Emblem */}
          <div
            className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full border text-xl ${
              isLocked
                ? 'border-stone-600 bg-stone-900/90 text-stone-500'
                : 'realm-portal-emblem border-white/25 bg-black/50 backdrop-blur-sm shadow-lg'
            }`}
          >
            {isLocked ? <Lock size={20} className="text-stone-400" /> : scenario.relicReward?.icon || theme.emblem}
          </div>
        </div>

        {/* ── LOCKED CHAINS + COMING SOON OVERLAY ── */}
        {isLocked && (
          <>
            <ChainOverlaySvg />
            <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/35">
              {/* Diagonal Coming Soon Banner */}
              <div
                className="-rotate-6 border-y-2 border-amber-400/90 bg-gradient-to-r from-[#1f1209]/95 via-[#3b1c0b]/95 to-[#1f1209]/95 px-7 py-1.5 text-center shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
              >
                <div className="flex items-center justify-center gap-1.5 text-amber-300">
                  <Lock size={12} className="shrink-0" />
                  <span
                    className="text-[11px] font-black uppercase tracking-[0.22em]"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    COMING SOON
                  </span>
                </div>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-amber-100/80">
                  Realm Sealed
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── CARD BODY ── */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`border px-2 py-0.5 text-[8px] font-bold uppercase ${
                isLocked
                  ? 'border-stone-700 bg-stone-900 text-stone-400'
                  : 'border-emerald-700/60 bg-emerald-950/70 text-emerald-300'
              }`}
            >
              {scenario.conceptBadge}
            </span>
            <span className="text-[10px] font-mono text-stone-400">
              {scenario.mechanicLabel}
            </span>
          </div>

          <h3
            className={`mt-2.5 text-lg font-black transition ${
              isLocked
                ? 'text-stone-300'
                : 'text-amber-100 group-hover:text-amber-300'
            }`}
          >
            {scenario.realmName}
          </h3>
          <p className={`mt-0.5 text-xs font-semibold ${isLocked ? 'text-stone-500' : theme.badgeText}`}>
            {scenario.title}
          </p>

          <p className={`mt-2.5 text-xs leading-5 ${isLocked ? 'text-stone-500' : 'text-stone-300/90'}`}>
            {scenario.introStory}
          </p>

          {isLocked ? (
            <div className="mt-3 flex items-start gap-2 border border-rose-900/70 bg-rose-950/35 px-3 py-2 text-[10px] leading-4 text-rose-200/90">
              <Lock size={13} className="mt-0.5 shrink-0 text-rose-400" />
              <span>{lockReason || 'This realm is sealed until its scheduled syllabus week.'}</span>
            </div>
          ) : (
            studentDifficulty && (
              <div
                className={`mt-3 flex items-center gap-2 border px-2.5 py-1.5 text-[9px] font-bold ${
                  studentDifficulty === 'struggling'
                    ? 'border-amber-500/80 bg-amber-950/60 text-amber-200'
                    : studentDifficulty === 'moderate'
                      ? 'border-cyan-600/80 bg-cyan-950/60 text-cyan-200'
                      : 'border-emerald-600/60 bg-emerald-950/60 text-emerald-300'
                }`}
              >
                {studentDifficulty === 'struggling' && <ShieldAlert size={13} className="text-amber-400 shrink-0" />}
                <span>
                  {studentDifficulty === 'struggling'
                    ? 'FOUNDATIONAL REALM · 5 Encounters'
                    : studentDifficulty === 'moderate'
                      ? 'INTERMEDIATE REALM · 8 Encounters'
                      : 'ADVANCED REALM · 10 Encounters'}
                </span>
              </div>
            )
          )}
        </div>

        {/* ── FOOTER: STATS + ACTION ── */}
        <div className="mt-5 border-t border-stone-800/80 pt-3">
          {!isLocked && savedProgress && typeof bestScore === 'number' ? (
            <div className="mb-3 flex items-center justify-between text-[10px] font-mono">
              <div className="flex items-center gap-1.5 text-lime-300 font-black">
                <Trophy size={13} />
                <span>
                  BEST: {bestScore}% &middot; {xp} XP
                </span>
              </div>
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    size={12}
                    className={s <= stars ? 'fill-amber-400 text-amber-400' : 'text-stone-700'}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="mb-3 text-[10px] font-mono text-stone-500">
              {isLocked ? 'AWAITING PROFESSOR / SYLLABUS UNLOCK' : 'NOT YET ATTEMPTED · 0% RECORD'}
            </div>
          )}

          {relicUnlocked && scenario.relicReward && (
            <div className="mb-3 flex items-center gap-2 rounded border border-amber-800/40 bg-amber-950/30 px-2 py-1 text-[9px] text-amber-200">
              <span>{scenario.relicReward.icon}</span>
              <span className="font-bold">{scenario.relicReward.name}</span>
            </div>
          )}

          {isLocked ? (
            <button
              type="button"
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 border-2 border-stone-700 bg-stone-900 py-2.5 text-xs font-black uppercase text-stone-500"
            >
              <Lock size={14} />
              <span>PORTAL SEALED</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(scenario.id)}
              className="flex w-full items-center justify-center gap-2 border-2 border-amber-400 bg-amber-500 py-2.5 text-xs font-black uppercase text-amber-950 transition hover:bg-amber-400 shadow-[0_3px_0_#92400e]"
            >
              <Gamepad2 size={15} />
              <span>ENTER PORTAL</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
