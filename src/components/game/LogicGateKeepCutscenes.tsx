'use client';

import React, { useEffect, useState } from 'react';
import { FastForward, Sparkles, Scale, ShieldAlert } from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';
import { LOGIC_GATE_TIERS } from '@/lib/game-engine/logic-gate-keep-bank';
import {
  GATEHOUSE_ANCHORS,
  LOGIC_GATE_SETTINGS,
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
    'Grand Citadel Judge: "Take this Arcane Logic Staff! Use the levers for travelers—and BLAST the towering 3× Final Boss with this Staff!"',
    `You ascend behind the Guardhouse Balcony railing. Protect ${setting.name} from ${tierInfo.boss.name} with flawless C++ logic!`,
  ];

  return (
    <div className="space-y-2.5">
      <LogicGateKeepStage
        settingId={settingId}
        balconyLayer={
          step === 2 ? (
            <div
              className="absolute transition-all duration-700"
              style={{
                left: `${GATEHOUSE_ANCHORS.balconyCenterX}%`,
                bottom: `${GATEHOUSE_ANCHORS.balconyFloorBottomPct}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <div className="relative">
                <BattlePixelHero
                  config={characterConfig}
                  pose="cheer"
                  facing={-1}
                  scale={1.08}
                  hasSword={false}
                />
                <img
                  src="/images/logic-gate-keep/prop-arcane-staff.png"
                  alt="Arcane Logic Staff"
                  className="pointer-events-none absolute -right-5 -top-4 w-9 h-auto rotate-12"
                  style={{
                    imageRendering: 'pixelated',
                    filter: 'drop-shadow(0 0 12px rgba(56,189,248,0.95))',
                  }}
                />
              </div>
            </div>
          ) : null
        }
        bridgeLayer={
          step < 2 ? (
            <>
              {/* Proportional Player Avatar on left side of bridge facing Judge */}
              <div
                className="absolute transition-all duration-700"
                style={{
                  left: step === 0 ? '33%' : '38%',
                  bottom: `${GATEHOUSE_ANCHORS.bridgeGroundBottomPct}%`,
                  transform: 'translateX(-50%)',
                  filter: setting.spriteFilter,
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={step === 1 ? 'cheer' : 'idle'}
                  facing={1}
                  scale={1.85}
                  hasSword={false}
                />
              </div>

              {/* Arcane Logic Staff passing cleanly from Judge to Player */}
              <div
                className="absolute transition-all duration-1000 ease-out"
                style={{
                  left: step === 0 ? '57%' : '45%',
                  bottom: step === 0 ? '20%' : '23%',
                  width: '7%',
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
                  className="w-full h-auto animate-pulse"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              {/* Grand Citadel Judge on right side of bridge facing Player */}
              <div
                className="absolute transition-all duration-700"
                style={{
                  left: '67%',
                  bottom: `${GATEHOUSE_ANCHORS.bridgeGroundBottomPct - 0.5}%`,
                  height: '28%',
                  transform: 'translateX(-50%)',
                  filter: setting.spriteFilter,
                }}
              >
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.png"
                  alt="Grand Citadel Judge"
                  className="h-full w-auto object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            </>
          ) : null
        }
        overlayLayer={
          <>
            <div className="absolute left-3 top-3 flex items-center gap-2 border border-amber-400/75 bg-black/80 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200">
              <Sparkles size={12} className="text-amber-300" />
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
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
            >
              <FastForward size={12} /> Skip Intro
            </button>
          </>
        }
      />

      {/* Dialogue Caption Bar cleanly BELOW the stage (never clipped!) */}
      <div className="mx-auto max-w-4xl rounded-sm border-2 border-amber-500/60 bg-[#0b101d] px-4 py-2.5 text-center shadow-lg">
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
    }, 8600);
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
    <div className="space-y-2.5">
      <LogicGateKeepStage
        settingId={settingId}
        shaking={phase === 2}
        borderClassOverride="border-red-600 shadow-[0_6px_0_#090204]"
        bridgeLayer={
          phase >= 1 ? (
            <>
              {/* Dramatic dark crimson tribunal shroud */}
              <div className="pointer-events-none absolute inset-0 bg-[#120307]/60" />

              {/* Tribunal spotlight on the condemned player */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[22%] bg-gradient-to-b from-red-500/25 via-red-600/12 to-transparent"
                style={{ left: '25%' }}
              />

              {/* Defeated Player proportional on the stone bridge */}
              <div
                className="absolute transition-all duration-500"
                style={{
                  left: '36%',
                  bottom: `${GATEHOUSE_ANCHORS.bridgeGroundBottomPct}%`,
                  transform: 'translateX(-50%)',
                  opacity: phase === 2 ? 0.5 : 1,
                  filter:
                    phase === 2
                      ? 'grayscale(0.75) brightness(0.65)'
                      : setting.spriteFilter,
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={phase === 2 ? 'hurt' : 'shocked'}
                  facing={1}
                  scale={1.85}
                  hasSword={false}
                />
              </div>

              {/* Towering Grand Citadel Judge on the right */}
              <div
                className="absolute transition-all duration-500"
                style={{
                  left: '66%',
                  bottom: `${GATEHOUSE_ANCHORS.bridgeGroundBottomPct - 0.5}%`,
                  height: '32%',
                  transform:
                    phase === 2
                      ? 'translateX(-50%) scale(1.07) translateY(-3px)'
                      : 'translateX(-50%) scale(1)',
                  filter:
                    phase === 2
                      ? 'drop-shadow(0 0 18px rgba(239,68,68,0.95))'
                      : setting.spriteFilter,
                }}
              >
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.png"
                  alt="Grand Citadel Judge"
                  className="h-full w-auto object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            </>
          ) : null
        }
        vfxLayer={
          phase === 2 ? (
            <>
              <div
                className="pointer-events-none absolute animate-ping"
                style={{
                  left: '36%',
                  bottom: '16%',
                  width: '15%',
                  transform: 'translateX(-50%)',
                }}
              >
                <img
                  src="/images/logic-gate-keep/vfx-impact-smash.png"
                  alt="Judgment Strike"
                  className="w-full h-auto mix-blend-screen"
                  style={{
                    imageRendering: 'pixelated',
                    filter: setting.impactFilter,
                  }}
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-red-600/20 animate-pulse" />
            </>
          ) : null
        }
        overlayLayer={
          <>
            <div className="absolute left-3 top-3 flex items-center gap-2 border border-red-500/80 bg-red-950/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-red-200">
              <Scale size={12} className="text-amber-300" />
              <span>
                {setting.name} ·{' '}
                {phase === 0
                  ? 'GATE BREACHED'
                  : phase === 1
                    ? 'GRAND CITADEL TRIBUNAL'
                    : 'VERDICT: DEATH SENTENCE'}
              </span>
            </div>

            <button
              type="button"
              onClick={onDone}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-red-400/70 bg-black/85 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-red-200 hover:bg-red-600 hover:text-white transition"
            >
              <FastForward size={12} /> Skip
            </button>

            {phase === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 px-6 text-center">
                <ShieldAlert size={44} className="text-red-500 animate-bounce" />
                <p className="mt-2 text-base sm:text-xl font-black uppercase tracking-widest text-red-300 drop-shadow-[0_3px_0_#000]">
                  {reasonText}
                </p>
                <p className="mt-1.5 text-xs text-red-100/80 font-mono">
                  Summoning the Grand Citadel Judge...
                </p>
              </div>
            )}
          </>
        }
      />

      {/* Fully Visible Tribunal Verdict Caption BELOW the stage */}
      <div className="mx-auto max-w-4xl rounded-sm border-2 border-red-500/80 bg-[#1a050a] px-4 py-2.5 text-center shadow-lg">
        <p className="text-xs sm:text-sm font-black text-red-100 leading-relaxed">
          {phase === 0 &&
            `The defenses of ${setting.name} have crumbled! The Grand Citadel Judge arrives to inspect the breach...`}
          {phase === 1 &&
            'Grand Citadel Judge: "You swore to uphold the Laws of Control Structures, yet you let chaos into the Keep!"'}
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
    <div className="space-y-2.5">
      <LogicGateKeepStage
        settingId={activeSettingId}
        portcullisOpen={isPurified}
        balconyLayer={
          phase === 'descend' ? (
            <div
              className="absolute transition-all duration-700"
              style={{
                left: `${GATEHOUSE_ANCHORS.balconyCenterX}%`,
                bottom: `${GATEHOUSE_ANCHORS.balconyFloorBottomPct}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <BattlePixelHero
                config={characterConfig}
                pose="run"
                facing={1}
                scale={1.08}
                hasSword={false}
              />
            </div>
          ) : null
        }
        bridgeLayer={
          <>
            {/* Floating Logic Gate Gem & Crown on the Stone Bridge */}
            <div
              className="absolute transition-all duration-700"
              style={{
                left: '57%',
                bottom: isPurified ? '25%' : '18%',
                width: isPurified ? '9%' : '7.5%',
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
                className={`w-full h-auto ${isPurified ? 'animate-bounce' : 'animate-pulse'}`}
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            {/* Player descends onto the bridge, chants with Staff, then DANCES in Eden! */}
            {phase !== 'descend' && (
              <div
                className="absolute transition-all duration-700"
                style={{
                  left: '43%',
                  bottom: `${GATEHOUSE_ANCHORS.bridgeGroundBottomPct}%`,
                  transform: 'translateX(-50%)',
                  filter: activeSetting.spriteFilter,
                }}
              >
                <div className="relative">
                  <BattlePixelHero
                    config={characterConfig}
                    pose={isPurified ? 'dance' : 'cheer'}
                    facing={1}
                    scale={1.85}
                    hasSword={false}
                  />
                  {!isPurified && (
                    <img
                      src="/images/logic-gate-keep/prop-arcane-staff.png"
                      alt="Arcane Logic Staff"
                      className="pointer-events-none absolute -right-7 -top-4 w-10 h-auto rotate-12"
                      style={{
                        imageRendering: 'pixelated',
                        filter: 'drop-shadow(0 0 16px rgba(56,189,248,0.95))',
                      }}
                    />
                  )}
                  {isPurified && (
                    <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-300 bg-amber-950/95 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow">
                      GREAT JOB! ♪
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        }
        vfxLayer={
          isPurified ? (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-amber-300/15 via-sky-200/10 to-amber-100/20 animate-pulse" />
          ) : null
        }
        overlayLayer={
          <>
            <div className="absolute left-3 top-3 flex items-center gap-2 border border-amber-400/80 bg-black/80 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-200">
              <Sparkles size={12} className="text-sky-300" />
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
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
            >
              <FastForward size={12} /> Skip
            </button>
          </>
        }
      />

      {/* Incantation / Purification Caption cleanly BELOW the stage */}
      <div className="mx-auto max-w-4xl rounded-sm border-2 border-sky-400/70 bg-[#081221] px-4 py-2.5 text-center shadow-lg">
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
            Eden Dawn breaks over Logic Gate Keep! Every branch is balanced, every gate stands true! ♪
          </p>
        )}
      </div>
    </div>
  );
}
