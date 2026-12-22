'use client';

import React, { useEffect, useState } from 'react';
import { FastForward, Sparkles, Scale, ShieldAlert } from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';
import { LOGIC_GATE_TIERS } from '@/lib/game-engine/logic-gate-keep-bank';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';

// ── 1. INTRO CUTSCENE: GRAND CITADEL JUDGE HANDS OVER THE ARCANE LOGIC STAFF ──

interface LogicGateIntroCutsceneProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  onDone: () => void;
}

export function LogicGateIntroCutscene({
  tier,
  characterConfig,
  onDone,
}: LogicGateIntroCutsceneProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const tierInfo = LOGIC_GATE_TIERS[tier];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setStep(1);
      pixelSfx.playHintScroll();
    }, 3400);
    const t2 = window.setTimeout(() => {
      setStep(2);
      pixelSfx.playNpcHelp();
    }, 7000);
    const t3 = window.setTimeout(() => {
      onDone();
    }, 10500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onDone]);

  const captions = [
    'Grand Citadel Judge: "Gatekeeper! Spies disguised in cloaks march toward Logic Gate Keep."',
    'Grand Citadel Judge: "Take this Arcane Logic Staff! Use the levers for travelers—and BLAST the towering Final Boss with this Staff!"',
    `You ascend to the Guardhouse Balcony. Protect the Keep from ${tierInfo.boss.name} with flawless C++ logic!`,
  ];

  return (
    <div className="relative w-full overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#090d16] shadow-[0_10px_0_#04070d]">
      <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
        {/* Background */}
        <img
          src={tierInfo.bgPath}
          alt={tierInfo.title}
          className="h-full w-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Cinematic top & bottom letterbox bars */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/85 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/95 via-black/75 to-transparent" />

        {/* Scene Title Pill */}
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2 border border-amber-400/70 bg-black/80 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
          <Sparkles size={12} className="text-amber-300" />
          <span>
            {step === 0
              ? 'ACT I · THE CITADEL SUMMONS'
              : step === 1
                ? 'ACT II · THE ARCANE LOGIC STAFF'
                : 'ACT III · MAN THE GATEHOUSE'}
          </span>
        </div>

        {/* Skip Button */}
        <button
          type="button"
          onClick={onDone}
          className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
        >
          <FastForward size={12} /> Skip Intro
        </button>

        {/* Actors on the bridge during Steps 0 & 1 */}
        {step < 2 && (
          <>
            {/* Player Avatar on left side of bridge facing right */}
            <div
              className="absolute z-10 transition-all duration-700"
              style={{
                left: step === 0 ? '28%' : '34%',
                bottom: '13%',
                width: '10%',
              }}
            >
              <BattlePixelHero
                config={characterConfig}
                pose={step === 1 ? 'cheer' : 'idle'}
                facing={1}
                scale={1.45}
                hasSword={false}
              />
            </div>

            {/* Arcane Logic Staff floating from Judge to Player */}
            <div
              className="absolute z-20 transition-all duration-1000 ease-out"
              style={{
                left: step === 0 ? '56%' : '39%',
                bottom: step === 0 ? '22%' : '26%',
                width: '8%',
                transform: step === 0 ? 'rotate(-18deg) scale(0.95)' : 'rotate(12deg) scale(1.15)',
                filter:
                  step === 1
                    ? 'drop-shadow(0 0 16px rgba(56,189,248,0.95)) drop-shadow(0 0 30px rgba(168,85,247,0.8))'
                    : 'drop-shadow(0 0 8px rgba(56,189,248,0.6))',
              }}
            >
              <img
                src="/images/logic-gate-keep/prop-arcane-staff.png"
                alt="Arcane Logic Staff"
                className="w-full h-auto animate-pulse"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            {/* Grand Citadel Judge on right side of bridge facing left */}
            <div
              className="absolute z-10 transition-all duration-700"
              style={{
                left: '61%',
                bottom: '12%',
                width: '13%',
              }}
            >
              <img
                src="/images/logic-gate-keep/npc-citadel-judge.png"
                alt="Grand Citadel Judge"
                className="w-full h-auto drop-shadow-[0_6px_8px_rgba(0,0,0,0.7)]"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </>
        )}

        {/* Step 2: Hero arrives on the Guardhouse Balcony holding the Staff! */}
        {step === 2 && (
          <div
            className="absolute z-10 flex items-end justify-center"
            style={{
              left: '58%',
              bottom: '57%',
              width: '9%',
            }}
          >
            <div className="relative">
              <BattlePixelHero
                config={characterConfig}
                pose="cheer"
                facing={-1}
                scale={1.1}
                hasSword={false}
              />
              <img
                src="/images/logic-gate-keep/prop-arcane-staff.png"
                alt="Arcane Logic Staff"
                className="pointer-events-none absolute -right-5 -top-4 w-10 h-auto rotate-12 drop-shadow-[0_0_12px_rgba(56,189,248,0.9)]"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>
        )}

        {/* Dialogue Caption Bar */}
        <div className="absolute inset-x-4 bottom-3 z-20 rounded-sm border border-amber-500/60 bg-[#0b101d]/95 px-4 py-2.5 text-center shadow-lg">
          <p className="text-xs sm:text-sm font-bold text-amber-100 leading-relaxed">
            {captions[step]}
          </p>
          <div className="mt-1.5 flex items-center justify-center gap-1.5">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? 'w-6 bg-amber-400' : 'w-2 bg-amber-900'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 2. DEFEAT CUTSCENE: GRAND CITADEL JUDGE SENTENCES PLAYER TO DEATH ─────────

interface LogicGateDefeatCutsceneProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  reason: 'hearts' | 'timeout' | 'anticheat';
  onDone: () => void;
}

export function LogicGateDefeatCutscene({
  tier,
  characterConfig,
  reason,
  onDone,
}: LogicGateDefeatCutsceneProps) {
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const tierInfo = LOGIC_GATE_TIERS[tier];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setPhase(1);
      pixelSfx.playBossWarning();
    }, 2600);
    const t2 = window.setTimeout(() => {
      setPhase(2);
      pixelSfx.playShieldBreak();
    }, 5600);
    const t3 = window.setTimeout(() => {
      onDone();
    }, 9000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onDone]);

  const reasonText =
    reason === 'timeout'
      ? 'TIME EXPIRED — THE KEEP FELL BEFORE DAWN!'
      : 'ALL CASTLE SHIELDS SHATTERED — THE GATE WAS BREACHED!';

  return (
    <div className="relative w-full overflow-hidden rounded-sm border-2 border-red-600 bg-[#120408] shadow-[0_10px_0_#070103]">
      <div
        className={`relative aspect-[16/9] w-full overflow-hidden select-none ${
          phase === 2 ? 'animate-[shake_0.35s_ease-in-out_2]' : ''
        }`}
      >
        {/* Darkened Gatehouse Backdrop */}
        <img
          src={tierInfo.bgPath}
          alt="Breached Keep"
          className="h-full w-full object-cover brightness-[0.35] saturate-150"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Crimson Judicial Vignette */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(185,28,28,0.12)_0%,rgba(20,2,8,0.92)_80%)]" />

        {/* Header Tag */}
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2 border border-red-500/80 bg-red-950/90 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-red-200">
          <Scale size={12} className="text-amber-300" />
          <span>
            {phase === 0
              ? 'GATE BREACHED'
              : phase === 1
                ? 'GRAND CITADEL TRIBUNAL'
                : 'VERDICT: DEATH SENTENCE'}
          </span>
        </div>

        {/* Skip Button */}
        <button
          type="button"
          onClick={onDone}
          className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-red-400/70 bg-black/85 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-red-200 hover:bg-red-600 hover:text-white transition"
        >
          <FastForward size={12} /> Skip
        </button>

        {/* Phase 0: Breached Gate Warning */}
        {phase === 0 && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
            <ShieldAlert size={48} className="text-red-500 animate-bounce" />
            <p className="mt-3 text-lg sm:text-2xl font-black uppercase tracking-widest text-red-300 drop-shadow-[0_3px_0_#000]">
              {reasonText}
            </p>
            <p className="mt-2 text-xs text-red-100/80 font-mono">
              Summoning the Grand Citadel Judge...
            </p>
          </div>
        )}

        {/* Phase 1 & 2: Tribunal on the Bridge */}
        {phase >= 1 && (
          <>
            {/* Spotlight beam on the defeated player */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-10 w-44 bg-gradient-to-b from-red-500/25 via-red-600/10 to-transparent"
              style={{ left: '25%' }}
            />

            {/* Defeated Player on the left */}
            <div
              className="absolute z-10 transition-all duration-500"
              style={{
                left: '31%',
                bottom: '13%',
                opacity: phase === 2 ? 0.45 : 1,
                filter: phase === 2 ? 'grayscale(0.7) brightness(0.6)' : 'none',
              }}
            >
              <BattlePixelHero
                config={characterConfig}
                pose={phase === 2 ? 'hurt' : 'shocked'}
                facing={1}
                scale={1.45}
                hasSword={false}
              />
            </div>

            {/* Grand Citadel Judge towering on the right */}
            <div
              className="absolute z-20 transition-all duration-500"
              style={{
                left: '56%',
                bottom: '11%',
                width: '18%',
                transform: phase === 2 ? 'scale(1.08) translateY(-4px)' : 'scale(1)',
                filter:
                  phase === 2
                    ? 'drop-shadow(0 0 22px rgba(239,68,68,0.95))'
                    : 'drop-shadow(0 6px 12px rgba(0,0,0,0.9))',
              }}
            >
              <img
                src="/images/logic-gate-keep/npc-citadel-judge.png"
                alt="Grand Citadel Judge"
                className="w-full h-auto"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            {/* Phase 2: Crimson Judgment Impact Smash on Player */}
            {phase === 2 && (
              <>
                <div
                  className="pointer-events-none absolute z-30 animate-ping"
                  style={{ left: '29%', bottom: '18%', width: '16%' }}
                >
                  <img
                    src="/images/logic-gate-keep/vfx-impact-smash.png"
                    alt="Judgment Strike"
                    className="w-full h-auto"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 z-20 bg-red-600/25 animate-pulse" />
              </>
            )}
          </>
        )}

        {/* Dialogue Box */}
        <div className="absolute inset-x-4 bottom-3 z-30 rounded-sm border border-red-500/80 bg-[#1a050a]/95 px-4 py-2.5 text-center shadow-lg">
          <p className="text-xs sm:text-sm font-black text-red-100">
            {phase === 0 &&
              'The Keep’s defenses have crumbled! The Grand Citadel Judge arrives to inspect the breach...'}
            {phase === 1 &&
              'Grand Citadel Judge: "You swore to uphold the Laws of Control Structures, yet you let chaos into the Keep!"'}
            {phase === 2 &&
              'Grand Citadel Judge: "GUILTY OF BROKEN LOGIC! BY GRAND CITADEL DECREE — YOU ARE SENTENCED TO DEATH!"'}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── 3. VICTORY CUTSCENE: DESCEND FOR THE GEM, LOGIC GATE INCANTATION & DANCE ──

interface LogicGateVictoryCutsceneProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  onDone: () => void;
}

const INCANTATION_LINES = [
  'if (gateSecured && bossDefeated) {',
  '  switch (realm) { case LOGIC_KEEP: purifyGem(); break; }',
  '  return GOLDEN_DAWN; // Logic Gate Keep is free!',
];

export function LogicGateVictoryCutscene({
  tier,
  characterConfig,
  onDone,
}: LogicGateVictoryCutsceneProps) {
  const [phase, setPhase] = useState<'descend' | 'chant1' | 'chant2' | 'chant3' | 'purified'>('descend');
  const tierInfo = LOGIC_GATE_TIERS[tier];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setPhase('chant1');
      pixelSfx.playHintScroll();
    }, 2000);
    const t2 = window.setTimeout(() => {
      setPhase('chant2');
      pixelSfx.playCriticalSlash();
    }, 4000);
    const t3 = window.setTimeout(() => {
      setPhase('chant3');
      pixelSfx.playCriticalSlash();
    }, 6000);
    const t4 = window.setTimeout(() => {
      setPhase('purified');
      pixelSfx.playPurifyVictory();
    }, 8000);
    const t5 = window.setTimeout(() => {
      onDone();
    }, 11500);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [onDone]);

  const isPurified = phase === 'purified';
  const chantIndex =
    phase === 'chant1' ? 0 : phase === 'chant2' ? 1 : phase === 'chant3' ? 2 : -1;

  return (
    <div className="relative w-full overflow-hidden rounded-sm border-2 border-amber-400 bg-[#081520] shadow-[0_10px_0_#040b12]">
      <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
        {/* Background swaps to Purified Golden Dawn on purification shockwave */}
        <img
          src={isPurified ? '/images/logic-gate-keep/bg-keep-purified.png' : tierInfo.bgPath}
          alt="Logic Gate Keep Purification"
          className="h-full w-full object-cover transition-all duration-1000"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Purification Flash Ring */}
        {isPurified && (
          <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-amber-300/20 via-sky-200/10 to-amber-100/25 animate-pulse" />
        )}

        {/* Phase Header */}
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2 border border-amber-400/80 bg-black/80 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
          <Sparkles size={12} className="text-sky-300" />
          <span>
            {phase === 'descend'
              ? 'DESCENDING TO THE LOGIC GEM'
              : isPurified
                ? 'LOGIC GATE KEEP PURIFIED!'
                : 'INCANTATION OF LOGIC GATE KEEP'}
          </span>
        </div>

        {/* Skip Button */}
        <button
          type="button"
          onClick={onDone}
          className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
        >
          <FastForward size={12} /> Skip
        </button>

        {/* Floating Logic Gate Gem & Crown on the Stone Bridge */}
        <div
          className="absolute z-20 transition-all duration-700"
          style={{
            left: '54%',
            bottom: isPurified ? '27%' : '18%',
            width: isPurified ? '10%' : '8%',
            filter: isPurified
              ? 'drop-shadow(0 0 24px rgba(56,189,248,1)) drop-shadow(0 0 42px rgba(251,191,36,0.95))'
              : chantIndex >= 0
                ? 'drop-shadow(0 0 14px rgba(56,189,248,0.85))'
                : 'brightness(0.75)',
          }}
        >
          <img
            src="/images/logic-gate-keep/relic-royal-gem.png"
            alt="Logic Gate Keep Gem"
            className={`w-full h-auto ${isPurified ? 'animate-bounce' : 'animate-pulse'}`}
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        {/* Player descends from balcony down onto the stone bridge, chants, then DANCES */}
        <div
          className="absolute z-20 transition-all duration-1000 ease-out"
          style={{
            left: phase === 'descend' ? '59%' : '42%',
            bottom: phase === 'descend' ? '55%' : '13%',
          }}
        >
          <div className="relative">
            <BattlePixelHero
              config={characterConfig}
              pose={
                phase === 'descend'
                  ? 'run'
                  : isPurified
                    ? 'dance'
                    : 'cheer'
              }
              facing={1}
              scale={phase === 'descend' ? 1.1 : 1.5}
              hasSword={false}
            />
            {!isPurified && phase !== 'descend' && (
              <img
                src="/images/logic-gate-keep/prop-arcane-staff.png"
                alt="Arcane Logic Staff"
                className="pointer-events-none absolute -right-7 -top-4 w-11 h-auto rotate-12 drop-shadow-[0_0_16px_rgba(56,189,248,0.95)]"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
            {isPurified && (
              <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-300 bg-amber-950/90 px-2 py-0.5 text-[10px] font-black text-amber-200 shadow">
                GREAT JOB! ♪
              </div>
            )}
          </div>
        </div>

        {/* Incantation / Purification Caption */}
        <div className="absolute inset-x-4 bottom-3 z-30 rounded-sm border border-sky-400/70 bg-[#081221]/95 px-4 py-2.5 text-center shadow-lg">
          {phase === 'descend' && (
            <p className="text-xs sm:text-sm font-bold text-amber-100">
              You descend from the Guardhouse Balcony to claim the Royal Logic Gate Gem!
            </p>
          )}
          {chantIndex >= 0 && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-sky-300">
                Chanting the Incantation of Logic Gate Keep ({chantIndex + 1}/3)
              </p>
              <p className="mt-1 font-mono text-xs sm:text-sm font-black text-amber-200">
                {INCANTATION_LINES[chantIndex]}
              </p>
            </div>
          )}
          {isPurified && (
            <p className="text-xs sm:text-sm font-black text-emerald-200">
              Golden Dawn breaks over Logic Gate Keep! Every branch is balanced, every gate stands true! ♪
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
