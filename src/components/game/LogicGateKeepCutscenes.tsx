'use client';

import React, { useEffect, useState } from 'react';
import { FastForward, Sparkles, Scale, ShieldAlert } from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';
import { LOGIC_GATE_TIERS } from '@/lib/game-engine/logic-gate-keep-bank';
import {
  LOGIC_GATE_SETTINGS,
  normYToBottomPct,
  settingIdForTier,
} from '@/lib/game-engine/logic-gate-keep-settings';
import { LogicGateKeepStage } from '@/components/game/LogicGateKeepStage';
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
  const settingId = settingIdForTier(tier);
  const setting = LOGIC_GATE_SETTINGS[settingId];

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
    `Grand Citadel Judge: "Gatekeeper! Disguised spies march toward Logic Gate Keep (${setting.name})."`,
    'Grand Citadel Judge: "Take this Arcane Logic Staff! Use the levers for travelers—and BLAST the towering Final Boss with this Staff!"',
    `You ascend behind the Guardhouse Balcony railing. Protect ${setting.name} from ${tierInfo.boss.name} with flawless C++ logic!`,
  ];

  return (
    <div className="flex w-full flex-col gap-2.5">
      <LogicGateKeepStage
        settingId={settingId}
        balconyLayer={(metrics) =>
          step === 2 ? (
            <div
              className="absolute transition-all duration-700"
              style={{
                left: `${(metrics.anchors.balcony.centerX * 100).toFixed(2)}%`,
                bottom: `${normYToBottomPct(metrics.anchors.balcony.floorY).toFixed(2)}%`,
                transform: 'translateX(-50%)',
                transformOrigin: 'bottom center',
              }}
            >
              <div className="relative">
                <BattlePixelHero
                  config={characterConfig}
                  pose="cheer"
                  facing={-1}
                  scale={metrics.heroScaleForNormHeight(metrics.anchors.balcony.avatarHeightNorm)}
                  hasSword={false}
                />
                <img
                  src="/images/logic-gate-keep/prop-arcane-staff.png"
                  alt="Arcane Logic Staff"
                  className="pointer-events-none absolute -right-4 -top-3 h-auto w-7 rotate-12"
                  style={{
                    imageRendering: 'pixelated',
                    filter: 'drop-shadow(0 0 12px rgba(56,189,248,0.95))',
                  }}
                />
              </div>
            </div>
          ) : null
        }
        bridgeLayer={(metrics) =>
          step < 2 ? (
            <>
              <div
                className="absolute transition-all duration-700"
                style={{
                  left: `${((metrics.anchors.bridge.heroCutsceneX + (step === 1 ? 0.025 : 0)) * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY).toFixed(2)}%`,
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: setting.spriteFilter,
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={step === 1 ? 'cheer' : 'idle'}
                  facing={1}
                  scale={metrics.heroScaleForNormHeight(metrics.anchors.bridge.heroCutsceneHeightNorm)}
                  hasSword={false}
                />
              </div>

              <div
                className="absolute transition-all duration-1000 ease-out"
                style={{
                  left: `${(((step === 0 ? 0.535 : 0.468)) * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY - (step === 0 ? 0.06 : 0.09)).toFixed(2)}%`,
                  width: '4.2%',
                  transform: step === 0 ? 'rotate(-18deg) scale(0.95)' : 'rotate(12deg) scale(1.12)',
                  filter:
                    step === 1
                      ? 'drop-shadow(0 0 16px rgba(56,189,248,1)) drop-shadow(0 0 28px rgba(168,85,247,0.85))'
                      : 'drop-shadow(0 0 8px rgba(56,189,248,0.7))',
                }}
              >
                <img
                  src="/images/logic-gate-keep/prop-arcane-staff.png"
                  alt="Arcane Logic Staff"
                  className="h-auto w-full animate-pulse"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              <div
                className="absolute transition-all duration-700"
                style={{
                  left: `${(metrics.anchors.bridge.judgeCutsceneX * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY).toFixed(2)}%`,
                  height: `${(metrics.anchors.bridge.judgeHeightNorm * 100).toFixed(2)}%`,
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: setting.spriteFilter,
                }}
              >
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.png"
                  alt="Grand Citadel Judge"
                  className="h-full w-auto object-contain object-bottom"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            </>
          ) : null
        }
        overlayLayer={
          <>
            <div className="absolute left-3 top-3 flex items-center gap-2 border border-amber-400/75 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
              <Sparkles size={13} className="text-amber-300" />
              <span>
                {setting.name} ·{' '}
                {step === 0
                  ? 'ACT I · THE CITADEL SUMMONS'
                  : step === 1
                    ? 'ACT II · THE ARCANE LOGIC STAFF'
                    : 'ACT III · MAN THE GATEHOUSE'}
              </span>
            </div>

            <button
              type="button"
              onClick={onDone}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
            >
              <FastForward size={12} /> Skip Intro
            </button>
          </>
        }
      />

      <div className="w-full rounded-sm border-2 border-amber-500/60 bg-[#0b101d] px-5 py-3.5 text-center shadow-lg">
        <p className="whitespace-normal break-words text-xs sm:text-sm font-bold text-amber-100 leading-relaxed">
          {captions[step]}
        </p>
        <div className="mt-2 flex items-center justify-center gap-1.5">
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
  const settingId = settingIdForTier(tier);
  const setting = LOGIC_GATE_SETTINGS[settingId];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setPhase(1);
      pixelSfx.playBossWarning();
    }, 2400);
    const t2 = window.setTimeout(() => {
      setPhase(2);
      pixelSfx.playShieldBreak();
    }, 5200);
    const t3 = window.setTimeout(() => {
      onDone();
    }, 8800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onDone]);

  const reasonText =
    reason === 'timeout'
      ? 'TIME EXPIRED — THE KEEP FELL BEFORE DAWN!'
      : 'THE CASTLE WAS BREACHED — ALL SHIELDS LOST!';

  return (
    <div className="flex w-full flex-col gap-2.5">
      <LogicGateKeepStage
        settingId={settingId}
        shaking={phase === 2}
        borderClassOverride="border-red-600 shadow-[0_6px_0_#090204]"
        bridgeLayer={(metrics) =>
          phase >= 1 ? (
            <>
              <div className="pointer-events-none absolute inset-0 bg-[#120307]/60" />

              <div
                className="pointer-events-none absolute bottom-0 top-0 w-[16%] bg-gradient-to-b from-red-500/25 via-red-600/12 to-transparent"
                style={{
                  left: `${((metrics.anchors.bridge.heroCutsceneX - 0.08) * 100).toFixed(2)}%`,
                }}
              />

              <div
                className="absolute transition-all duration-500"
                style={{
                  left: `${(metrics.anchors.bridge.heroCutsceneX * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY).toFixed(2)}%`,
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  opacity: phase === 2 ? 0.55 : 1,
                  filter:
                    phase === 2
                      ? 'grayscale(0.75) brightness(0.68)'
                      : setting.spriteFilter,
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={phase === 2 ? 'hurt' : 'shocked'}
                  facing={1}
                  scale={metrics.heroScaleForNormHeight(metrics.anchors.bridge.heroCutsceneHeightNorm)}
                  hasSword={false}
                />
              </div>

              <div
                className="absolute transition-all duration-500"
                style={{
                  left: `${(metrics.anchors.bridge.judgeCutsceneX * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY).toFixed(2)}%`,
                  height: `${(metrics.anchors.bridge.judgeHeightNorm * 100).toFixed(2)}%`,
                  transform:
                    phase === 2
                      ? 'translateX(-50%) scale(1.06) translateY(-2px)'
                      : 'translateX(-50%) scale(1)',
                  transformOrigin: 'bottom center',
                  filter:
                    phase === 2
                      ? 'drop-shadow(0 0 18px rgba(239,68,68,0.95))'
                      : setting.spriteFilter,
                }}
              >
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.png"
                  alt="Grand Citadel Judge"
                  className="h-full w-auto object-contain object-bottom"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            </>
          ) : null
        }
        vfxLayer={(metrics) =>
          phase === 2 ? (
            <>
              <div
                className="pointer-events-none absolute"
                style={{
                  left: `${(metrics.anchors.bridge.heroCutsceneX * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY - 0.05).toFixed(2)}%`,
                  width: '9%',
                  transform: 'translateX(-50%)',
                }}
              >
                <img
                  src="/images/logic-gate-keep/vfx-impact-smash.png"
                  alt="Judgment Strike"
                  className="h-auto w-full"
                  style={{
                    imageRendering: 'pixelated',
                    filter: setting.impactFilter,
                  }}
                />
              </div>
              <div className="pointer-events-none absolute inset-0 animate-pulse bg-red-600/18" />
            </>
          ) : null
        }
        overlayLayer={
          <>
            <div className="absolute left-3 top-3 flex items-center gap-2 border border-red-500/80 bg-red-950/90 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-red-200">
              <Scale size={13} className="text-amber-300" />
              <span>
                {setting.name} ·{' '}
                {phase === 0
                  ? 'KINGDOM BREACHED'
                  : phase === 1
                    ? 'GRAND CITADEL TRIBUNAL'
                    : 'VERDICT: DEATH SENTENCE'}
              </span>
            </div>

            <button
              type="button"
              onClick={onDone}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-red-400/70 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-red-200 hover:bg-red-600 hover:text-white transition"
            >
              <FastForward size={12} /> Skip
            </button>

            {phase === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 px-6 text-center">
                <ShieldAlert size={44} className="text-red-500" />
                <p className="mt-2 text-base sm:text-xl font-black uppercase tracking-widest text-red-300 drop-shadow-[0_3px_0_#000]">
                  {reasonText}
                </p>
                <p className="mt-1.5 font-mono text-xs text-red-100/85">
                  Summoning the Grand Citadel Judge...
                </p>
              </div>
            )}
          </>
        }
      />

      <div className="w-full rounded-sm border-2 border-red-500/80 bg-[#1a050a] px-5 py-3.5 text-center shadow-lg">
        <p className="whitespace-normal break-words text-xs sm:text-sm font-black text-red-100 leading-relaxed">
          {phase === 0 &&
            `The defenses of ${setting.name} have failed! Monsters slipped past your watch, and the Grand Citadel Judge arrives...`}
          {phase === 1 &&
            'Grand Citadel Judge: "You swore to guard the Keep by the Laws of Control Structures, yet you let monsters walk straight inside!"'}
          {phase === 2 &&
            'Grand Citadel Judge: "GUILTY OF BROKEN LOGIC! BY GRAND CITADEL DECREE — YOU ARE SENTENCED TO DEATH!"'}
        </p>
      </div>
    </div>
  );
}

// ── 3. VICTORY CUTSCENE: DESCEND FOR THE GEM, LOGIC GATE INCANTATION & EDEN ───

interface LogicGateVictoryCutsceneProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  onDone: () => void;
}

const INCANTATION_LINES = [
  'if (gateSecured && bossDefeated) {',
  '  switch (realm) { case LOGIC_KEEP: purifyGem(); break; }',
  '  return EDEN_DAWN; // Logic Gate Keep is purified!',
];

export function LogicGateVictoryCutscene({
  tier,
  characterConfig,
  onDone,
}: LogicGateVictoryCutsceneProps) {
  const [phase, setPhase] = useState<'descend' | 'chant1' | 'chant2' | 'chant3' | 'purified'>(
    'descend'
  );
  const startSettingId = settingIdForTier(tier);
  const isPurified = phase === 'purified';
  const activeSettingId = isPurified ? 'eden' : startSettingId;
  const activeSetting = LOGIC_GATE_SETTINGS[activeSettingId];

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

  const chantIndex =
    phase === 'chant1' ? 0 : phase === 'chant2' ? 1 : phase === 'chant3' ? 2 : -1;

  return (
    <div className="flex w-full flex-col gap-2.5">
      <LogicGateKeepStage
        settingId={activeSettingId}
        portcullisOpen={isPurified}
        balconyLayer={(metrics) =>
          phase === 'descend' ? (
            <div
              className="absolute transition-all duration-700"
              style={{
                left: `${(metrics.anchors.balcony.centerX * 100).toFixed(2)}%`,
                bottom: `${normYToBottomPct(metrics.anchors.balcony.floorY).toFixed(2)}%`,
                transform: 'translateX(-50%)',
                transformOrigin: 'bottom center',
              }}
            >
              <BattlePixelHero
                config={characterConfig}
                pose="run"
                facing={1}
                scale={metrics.heroScaleForNormHeight(metrics.anchors.balcony.avatarHeightNorm)}
                hasSword={false}
              />
            </div>
          ) : null
        }
        bridgeLayer={(metrics) => (
          <>
            <div
              className="absolute transition-all duration-700"
              style={{
                left: `${(metrics.anchors.bridge.gemX * 100).toFixed(2)}%`,
                bottom: `${normYToBottomPct(
                  isPurified ? metrics.anchors.bridge.gemY - 0.04 : metrics.anchors.bridge.gemY
                ).toFixed(2)}%`,
                width: isPurified ? '5.2%' : '4.4%',
                transform: 'translateX(-50%)',
                filter: isPurified
                  ? 'drop-shadow(0 0 22px rgba(56,189,248,1)) drop-shadow(0 0 36px rgba(251,191,36,0.95))'
                  : chantIndex >= 0
                    ? 'drop-shadow(0 0 14px rgba(56,189,248,0.85))'
                    : 'brightness(0.8)',
              }}
            >
              <img
                src="/images/logic-gate-keep/relic-royal-gem.png"
                alt="Logic Gate Keep Gem"
                className="h-auto w-full animate-pulse"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            {phase !== 'descend' && (
              <div
                className="absolute transition-all duration-700"
                style={{
                  left: `${(metrics.anchors.bridge.heroCutsceneX * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY).toFixed(2)}%`,
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: activeSetting.spriteFilter,
                }}
              >
                <div className="relative">
                  <BattlePixelHero
                    config={characterConfig}
                    pose={isPurified ? 'dance' : 'cheer'}
                    facing={1}
                    scale={metrics.heroScaleForNormHeight(metrics.anchors.bridge.heroCutsceneHeightNorm)}
                    hasSword={false}
                  />
                  {!isPurified && (
                    <img
                      src="/images/logic-gate-keep/prop-arcane-staff.png"
                      alt="Arcane Logic Staff"
                      className="pointer-events-none absolute -right-6 -top-4 h-auto w-8 rotate-12"
                      style={{
                        imageRendering: 'pixelated',
                        filter: 'drop-shadow(0 0 16px rgba(56,189,248,0.95))',
                      }}
                    />
                  )}
                  {isPurified && (
                    <div className="pointer-events-none absolute -top-7 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-300 bg-amber-950/95 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow">
                      GREAT JOB! ♪
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
        vfxLayer={
          isPurified ? (
            <div className="pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-t from-amber-300/15 via-sky-200/10 to-amber-100/20" />
          ) : null
        }
        overlayLayer={
          <>
            <div className="absolute left-3 top-3 flex items-center gap-2 border border-amber-400/80 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
              <Sparkles size={13} className="text-sky-300" />
              <span>
                {phase === 'descend'
                  ? 'DESCENDING TO THE LOGIC GEM'
                  : isPurified
                    ? 'EDEN · LOGIC GATE KEEP PURIFIED!'
                    : 'INCANTATION OF LOGIC GATE KEEP'}
              </span>
            </div>

            <button
              type="button"
              onClick={onDone}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
            >
              <FastForward size={12} /> Skip
            </button>
          </>
        }
      />

      <div className="w-full rounded-sm border-2 border-sky-400/70 bg-[#081221] px-5 py-3.5 text-center shadow-lg">
        {phase === 'descend' && (
          <p className="whitespace-normal break-words text-xs sm:text-sm font-bold text-amber-100 leading-relaxed">
            You descend from the Guardhouse Balcony to claim the Royal Logic Gate Gem!
          </p>
        )}
        {chantIndex >= 0 && (
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-sky-300">
              Chanting the Incantation of Logic Gate Keep ({chantIndex + 1}/3)
            </p>
            <p className="mt-1 whitespace-normal break-words font-mono text-xs sm:text-sm font-black text-amber-200">
              {INCANTATION_LINES[chantIndex]}
            </p>
          </div>
        )}
        {isPurified && (
          <p className="whitespace-normal break-words text-xs sm:text-sm font-black text-emerald-200 leading-relaxed">
            Eden Dawn breaks over Logic Gate Keep! Every branch is balanced, every gate stands true! ♪
          </p>
        )}
      </div>
    </div>
  );
}
