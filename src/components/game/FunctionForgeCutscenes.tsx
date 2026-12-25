'use client';

import React from 'react';
import { Flame, Hammer, RotateCcw, ShieldAlert, Sparkles, Trophy, ArrowRight } from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import {
  PixelCharacter,
  type CharacterConfig,
} from '@/components/character/PixelCharacter';
import { FORGE_STATIC_ASSETS } from '@/lib/game-engine/function-forge-assets';
import { FORGE_TIERS } from '@/lib/game-engine/function-forge-bank';

interface IntroProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  isAlreadyPurified?: boolean;
  onStart: () => void;
  onExit: () => void;
}

export function FunctionForgeIntroCutscene({
  tier,
  characterConfig,
  isAlreadyPurified = false,
  onStart,
  onExit,
}: IntroProps) {
  const cfg = FORGE_TIERS[tier];
  const briefing =
    tier === 'easy'
      ? 'Welcome to the Dusk Forge! Carve 10 foundational C++ function runes—signatures, void helpers, prototypes, and return values—and socket each into a freshly forged Dusk weapon.'
      : tier === 'intermediate'
        ? 'The Dread Forge burns hot! Master 15 intermediate C++ function trials—pass-by-reference (&), live mutations, default parameters, and overloading—to temper Dread weapons.'
        : 'Blight corruption has reached the anvil! Forge 19 Blight runes across scope (::), trailing returns (->), arrays, and recursion—then carve the final Eden Rune to shatter the chains of a Cursed Abyssal Weapon!';

  return (
    <div className="relative overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#0b1220] shadow-[0_8px_0_#05080f]">
      <div className="relative aspect-[1820/560] min-h-[300px] w-full overflow-hidden">
        <img
          src={FORGE_STATIC_ASSETS.workbenchBg}
          alt="Function Forge Workbench"
          className="h-full w-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060a14] via-[#060a14]/65 to-[#060a14]/30" />

        <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-7">
          {/* Top badges */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-sm border border-amber-400/70 bg-amber-950/85 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-200">
              <Hammer size={13} /> REALM 04 · FUNCTION FORGE
            </div>
            <span className={`rounded-sm border px-2.5 py-1 font-mono text-[10px] font-black uppercase ${cfg.badgeClass}`}>
              {cfg.realmLabel} · {cfg.questionCount} FORGES
            </span>
          </div>

          {/* Center Characters + Master Runesmith Briefing */}
          <div className="my-auto grid grid-cols-1 items-end gap-4 sm:grid-cols-12">
            <div className="hidden sm:flex sm:col-span-3 justify-center">
              <div className="relative flex flex-col items-center">
                <img
                  src={FORGE_STATIC_ASSETS.professorCard}
                  alt="Master Runesmith"
                  className="h-36 w-36 rounded-sm border-2 border-amber-500/80 bg-[#1a100a] object-cover shadow-xl"
                  style={{ imageRendering: 'pixelated' }}
                />
                <span className="mt-1.5 rounded-sm border border-amber-600/80 bg-[#120b07]/90 px-2 py-0.5 text-[10px] font-black uppercase text-amber-300">
                  Master Runesmith
                </span>
              </div>
            </div>

            <div className="sm:col-span-6 space-y-3 rounded-sm border-2 border-amber-600/75 bg-[#090e1a]/92 p-4 shadow-2xl backdrop-blur-sm">
              <div className="flex items-center gap-2 text-amber-300">
                <Sparkles size={16} />
                <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-amber-100">
                  {cfg.forgeTitle}
                </h2>
              </div>
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-200">
                {briefing}
              </p>
              <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-300">
                <span className="rounded-sm border border-slate-700 bg-slate-900/90 px-2 py-0.5">
                  30 Randomized Rune Stones
                </span>
                <span className="rounded-sm border border-slate-700 bg-slate-900/90 px-2 py-0.5">
                  Stroke-Accurate C++ Carving
                </span>
                <span className="rounded-sm border border-slate-700 bg-slate-900/90 px-2 py-0.5">
                  3 Forge Shields
                </span>
                {isAlreadyPurified && (
                  <span className="rounded-sm border border-emerald-500/70 bg-emerald-950/80 px-2 py-0.5 text-emerald-200">
                    Sanctuary Purified
                  </span>
                )}
              </div>
            </div>

            <div className="hidden sm:flex sm:col-span-3 flex-col items-center">
              <div className="relative h-28 w-24 overflow-hidden rounded-sm border-2 border-sky-500/70 bg-[#0d172a]/90 shadow-xl">
                <div className="absolute left-1/2 top-1 -translate-x-1/2">
                  <PixelCharacter config={characterConfig} size={0.34} animate={true} />
                </div>
              </div>
              <span className="mt-1.5 rounded-sm border border-sky-600/70 bg-[#0a1324]/90 px-2 py-0.5 text-[10px] font-black uppercase text-sky-200">
                Apprentice Smith
              </span>
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExit}
              className="rounded-sm border border-slate-600 bg-slate-900/90 px-4 py-2 text-xs font-bold uppercase text-slate-200 hover:border-amber-400 transition"
            >
              Back to Hub
            </button>
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 rounded-sm border-2 border-amber-300 bg-amber-400 px-6 py-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-amber-950 shadow-[0_4px_0_#78350f] hover:bg-amber-300 transition"
            >
              <Hammer size={16} /> Begin Forging <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface VictoryProps {
  tier: GameDifficultyTier;
  correctCount: number;
  totalOrders: number;
  bestStreak: number;
  onRestart: () => void;
  onExit: () => void;
}

export function FunctionForgeVictoryScreen({
  tier,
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
    <div className="relative overflow-hidden rounded-sm border-2 border-emerald-400/80 bg-[#071512] shadow-[0_8px_0_#030908]">
      <div className="relative p-6 sm:p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-sm border-2 border-amber-400 bg-amber-950/80 text-amber-300 shadow-lg">
          <Trophy size={32} />
        </div>

        <p className="mt-3 text-[10px] font-black uppercase tracking-[0.25em] text-emerald-300">
          {cfg.realmLabel} · COMPLETE
        </p>
        <h2 className="mt-1 text-2xl sm:text-3xl font-black uppercase text-amber-100">
          {tier === 'advanced' ? 'Eden Weapon Purified & Forge Mastered!' : 'Function Forge Mastered!'}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm text-emerald-100/80">
          Master Runesmith salutes your craftsmanship! Every carved C++ symbol locked cleanly into its socket.
        </p>

        <div className="mt-4 flex justify-center gap-2 text-2xl text-amber-300">
          {[1, 2, 3].map((s) => (
            <span key={s} className={s <= stars ? 'opacity-100' : 'opacity-25'}>
              ★
            </span>
          ))}
        </div>

        <div className="mx-auto mt-5 grid max-w-lg grid-cols-3 gap-3">
          <div className="rounded-sm border border-emerald-700/70 bg-emerald-950/50 p-3">
            <div className="text-xl font-black text-emerald-200">
              {correctCount}/{totalOrders}
            </div>
            <div className="text-[10px] font-bold uppercase text-emerald-300/75">Runes Forged</div>
          </div>
          <div className="rounded-sm border border-amber-700/70 bg-amber-950/40 p-3">
            <div className="text-xl font-black text-amber-200">{pct}%</div>
            <div className="text-[10px] font-bold uppercase text-amber-300/75">Accuracy</div>
          </div>
          <div className="rounded-sm border border-sky-700/70 bg-sky-950/40 p-3">
            <div className="text-xl font-black text-sky-200">{bestStreak}</div>
            <div className="text-[10px] font-bold uppercase text-sky-300/75">Best Streak</div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-400 bg-amber-400 px-5 py-2.5 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 transition"
          >
            <RotateCcw size={14} /> Forge Again
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-500 bg-emerald-950 px-5 py-2.5 text-xs font-black uppercase text-emerald-100 hover:bg-emerald-900 transition"
          >
            Return to Realms
          </button>
        </div>
      </div>
    </div>
  );
}

interface DefeatProps {
  reason: 'hearts' | 'timeout';
  correctCount: number;
  totalOrders: number;
  onRestart: () => void;
  onExit: () => void;
}

export function FunctionForgeDefeatScreen({
  reason,
  correctCount,
  totalOrders,
  onRestart,
  onExit,
}: DefeatProps) {
  return (
    <div className="rounded-sm border-2 border-rose-600/80 bg-[#17090d] p-6 sm:p-8 text-center shadow-[0_8px_0_#070204]">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-sm border-2 border-rose-500 bg-rose-950 text-rose-300">
        {reason === 'timeout' ? <Flame size={30} /> : <ShieldAlert size={30} />}
      </div>
      <h2 className="mt-4 text-2xl font-black uppercase text-rose-200">
        {reason === 'timeout' ? 'Forge Fire Extinguished' : 'Too Many Cracked Runes'}
      </h2>
      <p className="mx-auto mt-2 max-w-lg text-xs sm:text-sm text-rose-100/80">
        {reason === 'timeout'
          ? 'The forge timer ran out before all runes were socketed. Reheat the anvil and try again!'
          : 'All 3 forge shields shattered from fractured rune etches. Review the C++ function hints and strike again!'}
      </p>
      <div className="mx-auto mt-5 max-w-xs rounded-sm border border-rose-800 bg-rose-950/50 p-3">
        <div className="text-2xl font-black text-rose-100">
          {correctCount}/{totalOrders}
        </div>
        <div className="text-[10px] font-bold uppercase text-rose-300/75">Weapons Forged Before Defeat</div>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-400 bg-amber-400 px-5 py-2.5 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 transition"
        >
          <RotateCcw size={14} /> Retry Forge
        </button>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-sm border border-slate-600 bg-slate-900 px-5 py-2.5 text-xs font-black uppercase text-slate-200 hover:border-amber-400 transition"
        >
          Back to Realms
        </button>
      </div>
    </div>
  );
}
