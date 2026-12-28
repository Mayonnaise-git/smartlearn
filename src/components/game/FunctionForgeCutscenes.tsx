'use client';

import React, { useState } from 'react';
import { Flame, Hammer, RotateCcw, ShieldAlert, Sparkles, Trophy, ArrowRight } from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { FORGE_TIERS } from '@/lib/game-engine/function-forge-bank';
import {
  FunctionForgeCinematicCamera,
  FunctionForgeIntroCamera,
} from '@/components/game/FunctionForgeCinematicCamera';

interface IntroProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  isAlreadyPurified?: boolean;
  onStart: () => void;
  onExit: () => void;
}

export function FunctionForgeIntroCutscene({
  tier,
  isAlreadyPurified = false,
  onStart,
  onExit,
}: IntroProps) {
  const [launching, setLaunching] = useState(false);
  const cfg = FORGE_TIERS[tier];
  const displayLabel = isAlreadyPurified
    ? `EDEN FORGE · ${tier.toUpperCase()}`
    : cfg.realmLabel;
  const displayBadgeClass = isAlreadyPurified
    ? 'border-emerald-400/80 bg-emerald-950/90 text-emerald-200'
    : cfg.badgeClass;
  const displayTitle = isAlreadyPurified ? 'Eden Cleansing Workbench' : cfg.forgeTitle;
  const briefing = isAlreadyPurified
    ? `Every weapon arrives bound in abyssal chains—carve ${cfg.questionCount} C++ Eden Purity runes to shatter each curse and forge gleaming Cleansed Eden blades!`
    : tier === 'easy'
      ? 'Carve 10 foundational C++ function runes—signatures, void helpers, prototypes, and return values—and socket each into a freshly forged Dusk weapon.'
      : tier === 'intermediate'
        ? 'Master 15 intermediate C++ function trials—pass-by-reference (&), live mutations, default parameters, and overloading—to temper Dread weapons.'
        : 'Forge 20 Blight runes across scope (::), pointers (->), arrays, and recursion to temper every Blight weapon at the anvil!';

  return (
    <FunctionForgeIntroCamera launching={launching} onPanComplete={onStart}>
      <div className="w-full max-w-xl rounded-sm border-2 border-amber-500/90 bg-[#080d19]/92 px-4 py-3 sm:px-5 sm:py-4 shadow-[0_12px_36px_rgba(0,0,0,0.78)]">
        <div className="flex flex-col gap-2">
          {/* Top badges */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400/80 bg-amber-950/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-amber-200">
              <Hammer size={11} /> REALM 04 · MASTER RUNESMITH
            </span>
            <span
              className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-black uppercase ${displayBadgeClass}`}
            >
              {displayLabel} · {cfg.questionCount} FORGES
            </span>
          </div>

          {/* Title + Briefing */}
          <div className="flex items-center gap-1.5 text-amber-300">
            <Sparkles size={15} />
            <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-amber-100">
              {displayTitle}
            </h2>
          </div>
          <p className="text-[11px] sm:text-xs leading-snug text-slate-200">
            &ldquo;{briefing}&rdquo;
          </p>

          {/* Compact 3-Step Flow Chips */}
          <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-200">
            <span className="rounded-sm border border-amber-500/50 bg-amber-950/65 px-2 py-0.5 text-amber-200">
              1. Carve C++ Rune
            </span>
            <span className="rounded-sm border border-sky-500/50 bg-sky-950/65 px-2 py-0.5 text-sky-200">
              2. Socket Weapon
            </span>
            <span className="rounded-sm border border-emerald-500/50 bg-emerald-950/65 px-2 py-0.5 text-emerald-200">
              3. Stow in Chest
            </span>
            <span className="rounded-sm border border-slate-700 bg-slate-900/90 px-2 py-0.5 text-slate-300">
              3 Forge Shields
            </span>
            {isAlreadyPurified && (
              <span className="rounded-sm border border-emerald-400/80 bg-emerald-950/85 px-2 py-0.5 font-bold text-emerald-200">
                ★ Sanctuary Purified
              </span>
            )}
          </div>

          {/* Controls */}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onExit}
              disabled={launching}
              className="rounded-sm border border-slate-600 bg-slate-900/90 px-3.5 py-1.5 text-[11px] font-bold uppercase text-slate-200 hover:border-amber-400 hover:text-amber-200 transition disabled:opacity-50"
            >
              Back to Hub
            </button>
            <button
              type="button"
              onClick={() => setLaunching(true)}
              disabled={launching}
              className="inline-flex items-center gap-2 rounded-sm border-2 border-amber-300 bg-amber-400 px-5 py-2 text-xs font-black uppercase tracking-wider text-amber-950 shadow-[0_3px_0_#78350f] hover:bg-amber-300 active:translate-y-0.5 transition disabled:opacity-60"
            >
              <Hammer size={14} /> Begin Forging <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </FunctionForgeIntroCamera>
  );
}

interface VictoryProps {
  tier: GameDifficultyTier;
  characterConfig?: CharacterConfig;
  isAlreadyPurified?: boolean;
  correctCount: number;
  totalOrders: number;
  bestStreak: number;
  onRestart: () => void;
  onExit: () => void;
}

export function FunctionForgeVictoryScreen({
  tier,
  characterConfig,
  isAlreadyPurified = false,
  correctCount,
  totalOrders,
  bestStreak,
  onRestart,
  onExit,
}: VictoryProps) {
  const pct = totalOrders > 0 ? Math.round((correctCount / totalOrders) * 100) : 0;
  const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
  const cfg = FORGE_TIERS[tier];

  return (
    <FunctionForgeCinematicCamera outcome="victory" characterConfig={characterConfig}>
      <div className="w-full max-w-lg rounded-sm border-2 border-emerald-400/90 bg-[#06120f]/90 px-4 py-3 sm:px-5 sm:py-4 shadow-[0_12px_36px_rgba(0,0,0,0.72)]">
        <div className="flex flex-col gap-2 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-300/80 bg-emerald-950/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-emerald-200">
              <Trophy size={11} /> SUCCESS · {isAlreadyPurified ? `EDEN FORGE (${tier.toUpperCase()})` : cfg.realmLabel}
            </span>
            <div className="flex gap-1 text-base text-amber-300 leading-none">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={
                    s <= stars
                      ? 'opacity-100 drop-shadow-[0_0_8px_rgba(253,224,71,0.75)]'
                      : 'opacity-20'
                  }
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          <h2 className="text-lg sm:text-xl font-black uppercase text-amber-100 drop-shadow">
            {isAlreadyPurified ? 'Success — Eden Arsenal Purified!' : 'Success — Runes Forged & Socketed!'}
          </h2>
          <p className="text-[11px] sm:text-xs text-emerald-100/90 leading-snug">
            Master Runesmith shakes your hand in approval! Every carved C++ runestone locked cleanly into its weapon socket and stowed safely in the chest.
          </p>

          <div className="mt-1 grid grid-cols-3 gap-2">
            <div className="rounded-sm border border-emerald-500/70 bg-emerald-950/75 px-2 py-1.5 text-center">
              <div className="text-sm sm:text-base font-black text-emerald-200">
                {correctCount}/{totalOrders}
              </div>
              <div className="text-[9px] font-bold uppercase text-emerald-300/85">Runes Forged</div>
            </div>
            <div className="rounded-sm border border-amber-500/70 bg-amber-950/65 px-2 py-1.5 text-center">
              <div className="text-sm sm:text-base font-black text-amber-200">{pct}%</div>
              <div className="text-[9px] font-bold uppercase text-amber-300/85">Accuracy</div>
            </div>
            <div className="rounded-sm border border-sky-500/70 bg-sky-950/65 px-2 py-1.5 text-center">
              <div className="text-sm sm:text-base font-black text-sky-200">{bestStreak}</div>
              <div className="text-[9px] font-bold uppercase text-sky-300/85">Best Streak</div>
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-3.5 py-1.5 text-[11px] font-black uppercase text-amber-950 shadow-[0_3px_0_#78350f] hover:bg-amber-300 transition"
            >
              <RotateCcw size={13} /> Forge Again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400/80 bg-emerald-950/90 px-3.5 py-1.5 text-[11px] font-black uppercase text-emerald-100 hover:bg-emerald-900 transition"
            >
              Return to Realms
            </button>
          </div>
        </div>
      </div>
    </FunctionForgeCinematicCamera>
  );
}

interface DefeatProps {
  characterConfig?: CharacterConfig;
  reason: 'hearts' | 'timeout';
  correctCount: number;
  totalOrders: number;
  onRestart: () => void;
  onExit: () => void;
}

export function FunctionForgeDefeatScreen({
  characterConfig,
  reason,
  correctCount,
  totalOrders,
  onRestart,
  onExit,
}: DefeatProps) {
  return (
    <FunctionForgeCinematicCamera outcome="defeat" characterConfig={characterConfig}>
      <div className="w-full max-w-lg rounded-sm border-2 border-rose-500/90 bg-[#15080c]/92 px-4 py-3 sm:px-5 sm:py-4 shadow-[0_12px_36px_rgba(0,0,0,0.78)]">
        <div className="flex flex-col gap-2 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-rose-400/85 bg-rose-950/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-rose-200">
              {reason === 'timeout' ? <Flame size={11} /> : <ShieldAlert size={11} />}
              FAILED · {correctCount}/{totalOrders} RUNES FORGED
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black uppercase text-rose-200 drop-shadow">
            {reason === 'timeout' ? 'Failed — Forge Fire Extinguished' : 'Failed — Too Many Cracked Runes'}
          </h2>
          <p className="text-[11px] sm:text-xs text-rose-100/90 leading-snug">
            {reason === 'timeout'
              ? 'Master Runesmith bonked your helmet for letting the forge go cold! Reheat the anvil and try again.'
              : '"Ow! Watch that C++ function syntax, apprentice! Shake off the bump, review your runes, and strike again!"'}
          </p>

          <div className="mt-1.5 flex flex-wrap justify-center sm:justify-start gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-3.5 py-1.5 text-[11px] font-black uppercase text-amber-950 shadow-[0_3px_0_#78350f] hover:bg-amber-300 transition"
            >
              <RotateCcw size={13} /> Retry Forge
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-sm border border-slate-500 bg-slate-900/90 px-3.5 py-1.5 text-[11px] font-black uppercase text-slate-200 hover:border-amber-400 transition"
            >
              Back to Realms
            </button>
          </div>
        </div>
      </div>
    </FunctionForgeCinematicCamera>
  );
}
