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
  const displayLabel = isAlreadyPurified
    ? `EDEN FORGE · ${tier.toUpperCase()}`
    : cfg.realmLabel;
  const displayBadgeClass = isAlreadyPurified
    ? 'border-emerald-400/80 bg-emerald-950/85 text-emerald-200'
    : cfg.badgeClass;
  const displayTitle = isAlreadyPurified ? 'Eden Cleansing Workbench' : cfg.forgeTitle;
  const briefing = isAlreadyPurified
    ? `Welcome to the Purified Eden Forge! Every weapon arrives bound in abyssal chains—carve ${cfg.questionCount} C++ Eden Purity runes to shatter each curse and transform every blade into a gleaming Cleansed Eden weapon!`
    : tier === 'easy'
      ? 'Welcome to the Dusk Forge! Carve 10 foundational C++ function runes—signatures, void helpers, prototypes, and return values—and socket each into a freshly forged Dusk weapon.'
      : tier === 'intermediate'
        ? 'The Dread Forge burns hot! Master 15 intermediate C++ function trials—pass-by-reference (&), live mutations, default parameters, and overloading—to temper Dread weapons.'
        : 'Blight corruption has reached the anvil! Forge 20 Blight runes across scope (::), pointers (->), arrays, and recursion to temper every Blight weapon!';

  return (
    <div className="relative overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#0b1220] shadow-[0_8px_0_#05080f]">
      <div className="relative min-h-[340px] w-full overflow-hidden">
        <img
          src={FORGE_STATIC_ASSETS.workbenchBg}
          alt="Function Forge Workbench"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060a14] via-[#060a14]/72 to-[#060a14]/35" />

        <div className="relative z-10 flex min-h-[340px] flex-col justify-between gap-4 p-4 sm:p-7">
          {/* Top badges */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-sm border border-amber-400/80 bg-amber-950/90 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-200 shadow-md">
              <Hammer size={13} /> REALM 04 · FUNCTION FORGE
            </div>
            <span className={`rounded-sm border px-2.5 py-1 font-mono text-[10px] font-black uppercase shadow-md ${displayBadgeClass}`}>
              {displayLabel} · {cfg.questionCount} FORGES
            </span>
          </div>

          {/* Center Characters + Master Runesmith Briefing */}
          <div className="my-auto grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="hidden sm:flex sm:col-span-3 justify-center">
              <div className="relative flex flex-col items-center">
                <div className="rounded-sm border-2 border-amber-400/90 bg-[#1a100a] p-0.5 shadow-[0_0_24px_rgba(245,158,11,0.3)]">
                  <img
                    src={FORGE_STATIC_ASSETS.professorCard}
                    alt="Master Runesmith"
                    className="h-36 w-36 rounded-sm object-cover"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <span className="mt-1.5 rounded-sm border border-amber-500/80 bg-[#120b07]/95 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 shadow">
                  Master Runesmith
                </span>
              </div>
            </div>

            <div className="sm:col-span-6 space-y-3 rounded-sm border-2 border-amber-500/80 bg-[#080d19]/92 p-4 sm:p-5 shadow-2xl backdrop-blur-sm">
              <div className="flex items-center gap-2 text-amber-300">
                <Sparkles size={16} />
                <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-amber-100">
                  {displayTitle}
                </h2>
              </div>
              <p className="text-xs sm:text-[13px] leading-relaxed text-slate-200">
                {briefing}
              </p>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-200">
                <span className="rounded-sm border border-amber-500/50 bg-amber-950/60 px-2 py-0.5 text-amber-200">
                  1. Carve C++ Rune
                </span>
                <span className="rounded-sm border border-sky-500/50 bg-sky-950/60 px-2 py-0.5 text-sky-200">
                  2. Socket Weapon
                </span>
                <span className="rounded-sm border border-emerald-500/50 bg-emerald-950/60 px-2 py-0.5 text-emerald-200">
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
            </div>

            <div className="hidden sm:flex sm:col-span-3 flex-col items-center">
              <div className="relative h-32 w-28 overflow-hidden rounded-sm border-2 border-sky-400/80 bg-[#0d172a]/95 shadow-[0_0_20px_rgba(56,189,248,0.22)]">
                <div className="absolute left-1/2 top-2 -translate-x-1/2">
                  <PixelCharacter config={characterConfig} size={0.36} animate={true} />
                </div>
              </div>
              <span className="mt-1.5 rounded-sm border border-sky-500/80 bg-[#0a1324]/95 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-sky-200 shadow">
                Apprentice Smith
              </span>
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onExit}
              className="rounded-sm border border-slate-600 bg-slate-900/90 px-4 py-2 text-xs font-bold uppercase text-slate-200 hover:border-amber-400 hover:text-amber-200 transition"
            >
              Back to Hub
            </button>
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 rounded-sm border-2 border-amber-300 bg-amber-400 px-6 py-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-amber-950 shadow-[0_4px_0_#78350f] hover:bg-amber-300 active:translate-y-0.5 transition"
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
  isAlreadyPurified?: boolean;
  correctCount: number;
  totalOrders: number;
  bestStreak: number;
  onRestart: () => void;
  onExit: () => void;
}

export function FunctionForgeVictoryScreen({
  tier,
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
    <div className="relative overflow-hidden rounded-sm border-2 border-emerald-400/85 bg-[#071512] shadow-[0_8px_0_#030908]">
      <img
        src={FORGE_STATIC_ASSETS.workbenchBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-25"
        style={{ imageRendering: 'pixelated' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/75 via-[#071512]/88 to-[#040c0a]/96" />

      <div className="relative z-10 p-6 sm:p-8 text-center">
        <div className="mx-auto flex items-center justify-center gap-4">
          <img
            src={FORGE_STATIC_ASSETS.professorCard}
            alt="Master Runesmith"
            className="hidden sm:block h-20 w-20 rounded-sm border-2 border-amber-400/85 bg-[#1a100a] object-cover shadow-[0_0_18px_rgba(251,191,36,0.35)]"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="flex h-16 w-16 items-center justify-center rounded-sm border-2 border-amber-300 bg-amber-950/90 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.4)]">
            <Trophy size={32} />
          </div>
        </div>

        <p className="mt-3 text-[10px] font-black uppercase tracking-[0.25em] text-emerald-300">
          {isAlreadyPurified ? `EDEN FORGE · ${tier.toUpperCase()}` : cfg.realmLabel} · COMPLETE
        </p>
        <h2 className="mt-1 text-2xl sm:text-3xl font-black uppercase text-amber-100 drop-shadow">
          {isAlreadyPurified ? 'Eden Arsenal Purified & Forge Mastered!' : 'Function Forge Mastered!'}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm text-emerald-100/85">
          Master Runesmith salutes your craftsmanship! Every carved C++ rune locked cleanly into its socket and stowed safely in the chest.
        </p>

        <div className="mt-4 flex justify-center gap-2.5 text-3xl text-amber-300">
          {[1, 2, 3].map((s) => (
            <span
              key={s}
              className={
                s <= stars
                  ? 'opacity-100 drop-shadow-[0_0_10px_rgba(253,224,71,0.75)]'
                  : 'opacity-20'
              }
            >
              ★
            </span>
          ))}
        </div>

        <div className="mx-auto mt-5 grid max-w-lg grid-cols-3 gap-3">
          <div className="rounded-sm border border-emerald-500/70 bg-emerald-950/65 p-3 backdrop-blur-xs">
            <div className="text-xl font-black text-emerald-200">
              {correctCount}/{totalOrders}
            </div>
            <div className="text-[10px] font-bold uppercase text-emerald-300/80">Runes Forged</div>
          </div>
          <div className="rounded-sm border border-amber-500/70 bg-amber-950/55 p-3 backdrop-blur-xs">
            <div className="text-xl font-black text-amber-200">{pct}%</div>
            <div className="text-[10px] font-bold uppercase text-amber-300/80">Accuracy</div>
          </div>
          <div className="rounded-sm border border-sky-500/70 bg-sky-950/55 p-3 backdrop-blur-xs">
            <div className="text-xl font-black text-sky-200">{bestStreak}</div>
            <div className="text-[10px] font-bold uppercase text-sky-300/80">Best Streak</div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-5 py-2.5 text-xs font-black uppercase text-amber-950 shadow-[0_3px_0_#78350f] hover:bg-amber-300 transition"
          >
            <RotateCcw size={14} /> Forge Again
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400/80 bg-emerald-950/90 px-5 py-2.5 text-xs font-black uppercase text-emerald-100 hover:bg-emerald-900 transition"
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
    <div className="relative overflow-hidden rounded-sm border-2 border-rose-500/85 bg-[#17090d] shadow-[0_8px_0_#070204]">
      <img
        src={FORGE_STATIC_ASSETS.workbenchBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-20 grayscale-[35%]"
        style={{ imageRendering: 'pixelated' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-rose-950/75 via-[#17090d]/88 to-[#0b0406]/96" />

      <div className="relative z-10 p-6 sm:p-8 text-center">
        <div className="mx-auto flex items-center justify-center gap-4">
          <img
            src={FORGE_STATIC_ASSETS.professorCard}
            alt="Master Runesmith"
            className="hidden sm:block h-20 w-20 rounded-sm border-2 border-rose-500/80 bg-[#1a0c0c] object-cover shadow-lg"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="flex h-16 w-16 items-center justify-center rounded-sm border-2 border-rose-400 bg-rose-950/90 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.35)]">
            {reason === 'timeout' ? <Flame size={30} /> : <ShieldAlert size={30} />}
          </div>
        </div>

        <h2 className="mt-4 text-2xl sm:text-3xl font-black uppercase text-rose-200 drop-shadow">
          {reason === 'timeout' ? 'Forge Fire Extinguished' : 'Too Many Cracked Runes'}
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-xs sm:text-sm text-rose-100/85">
          {reason === 'timeout'
            ? 'The forge timer ran out before all runes were socketed. Reheat the anvil and try again!'
            : '"Even the finest steel cracks before it holds an edge. Review your C++ function syntax and strike again!"'}
        </p>

        <div className="mx-auto mt-5 max-w-xs rounded-sm border border-rose-700/80 bg-rose-950/65 p-3 backdrop-blur-xs">
          <div className="text-2xl font-black text-rose-100">
            {correctCount}/{totalOrders}
          </div>
          <div className="text-[10px] font-bold uppercase text-rose-300/80">Weapons Forged Before Defeat</div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-5 py-2.5 text-xs font-black uppercase text-amber-950 shadow-[0_3px_0_#78350f] hover:bg-amber-300 transition"
          >
            <RotateCcw size={14} /> Retry Forge
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-sm border border-slate-500 bg-slate-900/90 px-5 py-2.5 text-xs font-black uppercase text-slate-200 hover:border-amber-400 transition"
          >
            Back to Realms
          </button>
        </div>
      </div>
    </div>
  );
}
