'use client';

import React, { useEffect, useRef, useState } from 'react';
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

/** Shared responsive 1820x512 cutscene stage frame matching LogicGateKeepStage proportions */
export function LogicGateCutsceneBackdrop({
  bgPath,
  alt,
  borderClass = 'border-amber-500/80 shadow-[0_6px_0_#070b14]',
  shaking = false,
  children,
}: {
  bgPath: string;
  alt: string;
  borderClass?: string;
  shaking?: boolean;
  children: (heroScaleForNormHeight: (heightNorm: number) => number) => React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [renderedHeight, setRenderedHeight] = useState(290);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 0) setRenderedHeight(rect.height);
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const heroScaleForNormHeight = (heightNorm: number) => {
    const raw = (renderedHeight * heightNorm) / 60;
    return Math.max(0.75, Math.min(2.6, Number(raw.toFixed(2))));
  };

  return (
    <div
      className={`relative flex w-full justify-center overflow-hidden border-2 bg-[#060911] ${borderClass} ${
        shaking ? 'animate-[shake_0.35s_ease-in-out_1]' : ''
      }`}
    >
      <div
        ref={boxRef}
        className="relative w-full overflow-hidden select-none"
        style={{
          aspectRatio: `${1820 / 512}`,
          maxHeight: 'clamp(255px, 42vh, 360px)',
        }}
      >
        <img
          src={bgPath}
          alt={alt}
          className="absolute inset-0 z-0 h-full w-full object-fill"
          style={{ imageRendering: 'pixelated' }}
        />
        {children(heroScaleForNormHeight)}
      </div>
    </div>
  );
}

// ── 1. INTRO CUTSCENE: GRAND CITADEL TRIBUNAL COURTYARD + ARCANE LOGIC STAFF ──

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
    `You ascend behind the Guardhouse Balcony railing with your Arcane Logic Staff. Protect ${setting.name} from ${tierInfo.boss.name}!`,
  ];

  return (
    <div className="flex w-full flex-col gap-2.5">
      {step < 2 ? (
        <LogicGateCutsceneBackdrop
          bgPath="/images/logic-gate-keep/bg-cutscene-intro.png"
          alt="Grand Citadel Tribunal Courtyard"
          borderClass="border-amber-500/85 shadow-[0_6px_0_#070b14]"
        >
          {(heroScale) => (
            <>
              {/* Subtle golden sunrise vignette */}
              <div
                className="pointer-events-none absolute inset-0 z-[5]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, transparent 62%, rgba(10,8,20,0.34) 100%)',
                }}
              />

              {/* New Grand Citadel Judge standing in front of the Tribunal Podium */}
              <div
                className="absolute z-20 transition-all duration-700"
                style={{
                  left: '38%',
                  bottom: '10%',
                  height: '46%',
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.75))',
                }}
              >
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.png"
                  alt="Grand Citadel Judge"
                  className="h-full w-auto object-contain object-bottom"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              {/* Arcane Logic Staff offered by the Judge in Act I before equipping in Act II */}
              {step === 0 && (
                <div
                  className="pointer-events-none absolute z-25 transition-all duration-700"
                  style={{
                    left: '46.5%',
                    bottom: '22%',
                    width: '4.4%',
                    transform: 'translateX(-50%) rotate(14deg)',
                    filter:
                      'drop-shadow(0 0 14px rgba(56,189,248,0.95)) drop-shadow(0 0 24px rgba(251,191,36,0.65))',
                  }}
                >
                  <img
                    src="/images/logic-gate-keep/prop-arcane-staff.png"
                    alt="Arcane Logic Staff"
                    className="h-auto w-full animate-pulse"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              )}

              {/* Student Adventurer facing the Judge, equipping the Arcane Logic Staff in hand in Act II */}
              <div
                className="absolute z-20 transition-all duration-700"
                style={{
                  left: step === 0 ? '57%' : '53%',
                  bottom: '10%',
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.72))',
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={step === 1 ? 'cheer' : 'idle'}
                  facing={-1}
                  scale={heroScale(0.35)}
                  hasSword={false}
                  hasStaff={step === 1}
                />
              </div>

              {/* Header Badge + Skip Button */}
              <div className="absolute left-3 top-3 z-30 flex items-center gap-2 border border-amber-400/75 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
                <Sparkles size={13} className="text-amber-300" />
                <span>
                  {setting.name} ·{' '}
                  {step === 0 ? 'ACT I · THE CITADEL SUMMONS' : 'ACT II · THE ARCANE LOGIC STAFF'}
                </span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
              >
                <FastForward size={12} /> Skip Intro
              </button>
            </>
          )}
        </LogicGateCutsceneBackdrop>
      ) : (
        <LogicGateKeepStage
          settingId={settingId}
          balconyLayer={(metrics) => (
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
                pose="cheer"
                facing={-1}
                scale={metrics.heroScaleForNormHeight(metrics.anchors.balcony.avatarHeightNorm)}
                hasSword={false}
                hasStaff
              />
            </div>
          )}
          overlayLayer={
            <>
              <div className="absolute left-3 top-3 flex items-center gap-2 border border-amber-400/75 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
                <Sparkles size={13} className="text-amber-300" />
                <span>{setting.name} · ACT III · MAN THE GATEHOUSE</span>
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
      )}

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

// ── 2. DEFEAT CUTSCENE: EXECUTION COURTYARD — GRAND CITADEL JUDGE VERDICT ────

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
    }, 2200);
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
      {phase === 0 ? (
        <LogicGateKeepStage
          settingId={settingId}
          borderClassOverride="border-red-600 shadow-[0_6px_0_#090204]"
          overlayLayer={
            <>
              <div className="absolute left-3 top-3 flex items-center gap-2 border border-red-500/80 bg-red-950/90 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-red-200">
                <Scale size={13} className="text-amber-300" />
                <span>{setting.name} · KINGDOM BREACHED</span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-red-400/70 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-red-200 hover:bg-red-600 hover:text-white transition"
              >
                <FastForward size={12} /> Skip
              </button>

              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 px-6 text-center">
                <ShieldAlert size={44} className="text-red-500" />
                <p className="mt-2 text-base sm:text-xl font-black uppercase tracking-widest text-red-300 drop-shadow-[0_3px_0_#000]">
                  {reasonText}
                </p>
                <p className="mt-1.5 font-mono text-xs text-red-100/85">
                  Escorting you to the Citadel Execution Courtyard...
                </p>
              </div>
            </>
          }
        />
      ) : (
        <LogicGateCutsceneBackdrop
          bgPath="/images/logic-gate-keep/bg-cutscene-defeat.png"
          alt="Grand Citadel Execution Courtyard"
          borderClass="border-red-600 shadow-[0_6px_0_#090204]"
          shaking={phase === 2}
        >
          {(heroScale) => (
            <>
              {/* Crimson dramatic spotlight on the wooden execution scaffold */}
              <div
                className="pointer-events-none absolute inset-0 z-[5]"
                style={{
                  background:
                    phase === 2
                      ? 'radial-gradient(circle at 50% 55%, rgba(220,38,38,0.22) 0%, rgba(10,2,4,0.58) 100%)'
                      : 'radial-gradient(circle at 50% 55%, transparent 45%, rgba(8,2,5,0.48) 100%)',
                }}
              />

              {/* Defeated Student Adventurer standing on the execution scaffold */}
              <div
                className="absolute z-20 transition-all duration-500"
                style={{
                  left: '44.5%',
                  bottom: '28%',
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  opacity: phase === 2 ? 0.55 : 1,
                  filter:
                    phase === 2
                      ? 'grayscale(0.75) brightness(0.65)'
                      : 'drop-shadow(0 6px 8px rgba(0,0,0,0.9))',
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={phase === 2 ? 'hurt' : 'shocked'}
                  facing={1}
                  scale={heroScale(0.32)}
                  hasSword={false}
                />
              </div>

              {/* New Grand Citadel Judge standing on the scaffold pronouncing the Death Sentence */}
              <div
                className="absolute z-20 transition-all duration-500"
                style={{
                  left: '58.5%',
                  bottom: '28%',
                  height: '44%',
                  transform:
                    phase === 2
                      ? 'translateX(-50%) scale(1.07) translateY(-2px)'
                      : 'translateX(-50%) scale(1)',
                  transformOrigin: 'bottom center',
                  filter:
                    phase === 2
                      ? 'drop-shadow(0 0 18px rgba(239,68,68,0.95)) drop-shadow(0 6px 8px rgba(0,0,0,0.9))'
                      : 'drop-shadow(0 6px 8px rgba(0,0,0,0.9))',
                }}
              >
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.png"
                  alt="Grand Citadel Judge"
                  className="h-full w-auto object-contain object-bottom"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              {/* Verdict Impact Strike VFX */}
              {phase === 2 && (
                <>
                  <div
                    className="pointer-events-none absolute z-30"
                    style={{
                      left: '44.5%',
                      bottom: '34%',
                      width: '9.5%',
                      transform: 'translateX(-50%)',
                    }}
                  >
                    <img
                      src="/images/logic-gate-keep/vfx-impact-smash.png"
                      alt="Judgment Strike"
                      className="h-auto w-full"
                      style={{
                        imageRendering: 'pixelated',
                        filter: 'drop-shadow(0 0 16px rgba(239,68,68,0.95))',
                      }}
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-0 z-25 animate-pulse bg-red-600/18" />
                </>
              )}

              {/* Header Badge + Skip Button */}
              <div className="absolute left-3 top-3 z-30 flex items-center gap-2 border border-red-500/80 bg-red-950/90 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-red-200">
                <Scale size={13} className="text-amber-300" />
                <span>
                  {phase === 1 ? 'GRAND CITADEL TRIBUNAL' : 'VERDICT: DEATH SENTENCE'}
                </span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-red-400/70 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-red-200 hover:bg-red-600 hover:text-white transition"
              >
                <FastForward size={12} /> Skip
              </button>
            </>
          )}
        </LogicGateCutsceneBackdrop>
      )}

      <div className="w-full rounded-sm border-2 border-red-500/80 bg-[#1a050a] px-5 py-3.5 text-center shadow-lg">
        <p className="whitespace-normal break-words text-xs sm:text-sm font-black text-red-100 leading-relaxed">
          {phase === 0 &&
            `The defenses of ${setting.name} have failed! Monsters slipped past your watch, and the Grand Citadel Judge summons you...`}
          {phase === 1 &&
            'Grand Citadel Judge: "You swore to guard Logic Gate Keep by the Laws of Control Structures, yet you let threats walk straight inside!"'}
          {phase === 2 &&
            'Grand Citadel Judge: "GUILTY OF BROKEN LOGIC! BY GRAND CITADEL DECREE — YOU ARE SENTENCED TO DEATH!"'}
        </p>
      </div>
    </div>
  );
}

// ── 3. VICTORY CUTSCENE: DESCEND FOR THE GEM, INCANTATION & ROYAL CELEBRATION ─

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
  const activeSetting = LOGIC_GATE_SETTINGS[startSettingId];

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
    }, 11800);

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
      {!isPurified ? (
        <LogicGateKeepStage
          settingId={startSettingId}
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
                  hasStaff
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
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.gemY).toFixed(2)}%`,
                  width: '4.4%',
                  transform: 'translateX(-50%)',
                  filter:
                    chantIndex >= 0
                      ? 'drop-shadow(0 0 16px rgba(56,189,248,0.95))'
                      : 'brightness(0.85)',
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
                  <BattlePixelHero
                    config={characterConfig}
                    pose="cheer"
                    facing={1}
                    scale={metrics.heroScaleForNormHeight(metrics.anchors.bridge.heroCutsceneHeightNorm)}
                    hasSword={false}
                    hasStaff
                  />
                </div>
              )}
            </>
          )}
          overlayLayer={
            <>
              <div className="absolute left-3 top-3 flex items-center gap-2 border border-amber-400/80 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
                <Sparkles size={13} className="text-sky-300" />
                <span>
                  {phase === 'descend'
                    ? 'DESCENDING TO THE LOGIC GEM'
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
      ) : (
        <LogicGateVictoryCelebrationStage
          characterConfig={characterConfig}
          headerLabel="ROYAL CELEBRATION · LOGIC GATE KEEP PURIFIED!"
          onSkip={onDone}
        />
      )}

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
            Grand Citadel Judge: &ldquo;Hmph... Splendid logic, Gatekeeper. Ha! The entire Citadel celebrates your triumph!&rdquo; ♪
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Shared Victory Celebration Courtyard Scene used in both the Victory Cutscene finale
 * and the Victory Summary screen: dancing avatar, glowing Gem, dignified chuckling Judge,
 * and joyful jumping/cheering NPCs in the crowd.
 */
export function LogicGateVictoryCelebrationStage({
  characterConfig,
  headerLabel,
  centerBanner,
  onSkip,
}: {
  characterConfig: CharacterConfig;
  headerLabel?: string;
  centerBanner?: React.ReactNode;
  onSkip?: () => void;
}) {
  const cheeringNpcs = [
    {
      id: 'crowd-left-far',
      src: '/images/logic-gate-keep/ally-courier.png',
      alt: 'Cheering Guard',
      left: '16.5%',
      bottom: '13%',
      height: '25%',
      delay: '0.15s',
      dur: '0.72s',
      flip: false,
      callout: 'CHEERS!',
    },
    {
      id: 'crowd-merchant',
      src: '/images/logic-gate-keep/ally-merchant.png',
      alt: 'Merchant Bram cheering',
      left: '25%',
      bottom: '9.5%',
      height: '30%',
      delay: '0s',
      dur: '0.68s',
      flip: false,
      callout: 'HUZZAH!',
    },
    {
      id: 'crowd-herbalist',
      src: '/images/logic-gate-keep/ally-herbalist.png',
      alt: 'Lyra cheering',
      left: '34%',
      bottom: '11.5%',
      height: '28%',
      delay: '0.28s',
      dur: '0.64s',
      flip: false,
      callout: 'OUR HERO!',
    },
    {
      id: 'crowd-courier',
      src: '/images/logic-gate-keep/ally-courier.png',
      alt: 'Sir Aldric cheering',
      left: '72.5%',
      bottom: '10.5%',
      height: '30%',
      delay: '0.12s',
      dur: '0.70s',
      flip: true,
      callout: 'BRAVO!',
    },
    {
      id: 'crowd-right-far',
      src: '/images/logic-gate-keep/ally-herbalist.png',
      alt: 'Cheering Citizen',
      left: '81.5%',
      bottom: '13%',
      height: '25%',
      delay: '0.35s',
      dur: '0.66s',
      flip: true,
      callout: '♪ VICTORY!',
    },
  ];

  return (
    <LogicGateCutsceneBackdrop
      bgPath="/images/logic-gate-keep/bg-cutscene-victory.png"
      alt="Royal Celebration Courtyard Victory"
      borderClass="border-amber-400 shadow-[0_6px_0_#0b1d28]"
    >
      {(heroScale) => (
        <>
          <style jsx>{`
            @keyframes lgkNpcCheerJump {
              0%, 100% {
                transform: translateX(-50%) translateY(0px) scaleY(1);
              }
              15% {
                transform: translateX(-50%) translateY(2px) scaleY(0.95);
              }
              45% {
                transform: translateX(-50%) translateY(-13px) scaleY(1.03);
              }
              75% {
                transform: translateX(-50%) translateY(0px) scaleY(0.97);
              }
            }
            @keyframes lgkJudgeChuckle {
              0%, 60%, 100% {
                transform: translateX(-50%) translateY(0px);
              }
              68%, 82% {
                transform: translateX(-50%) translateY(-2px);
              }
              75%, 90% {
                transform: translateX(-50%) translateY(1px);
              }
            }
          `}</style>

          {/* Golden celebration glow */}
          <div className="pointer-events-none absolute inset-0 z-[5] animate-pulse bg-gradient-to-t from-amber-300/12 via-transparent to-sky-200/10" />

          {/* Joyful jumping & cheering NPCs across the crowd promenade */}
          {cheeringNpcs.map((npc) => (
            <div
              key={npc.id}
              className="pointer-events-none absolute z-[18] flex items-end justify-center"
              style={{
                left: npc.left,
                bottom: npc.bottom,
                height: npc.height,
                transformOrigin: 'bottom center',
                filter: 'drop-shadow(0 4px 5px rgba(15,23,42,0.68))',
                animation: `lgkNpcCheerJump ${npc.dur} ease-in-out ${npc.delay} infinite`,
              }}
            >
              <div className="pointer-events-none absolute -top-6 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-300/80 bg-[#0b192c]/90 px-1.5 py-0.5 text-[9px] font-black tracking-wide text-amber-200 shadow">
                {npc.callout}
              </div>
              <img
                src={npc.src}
                alt={npc.alt}
                className="h-full w-auto max-w-none object-contain object-bottom"
                style={{
                  imageRendering: 'pixelated',
                  transform: npc.flip ? 'scaleX(-1)' : undefined,
                }}
              />
            </div>
          ))}

          {/* Activated Royal Logic Gate Gem floating between the hero and the Judge */}
          <div
            className="pointer-events-none absolute z-20 animate-pulse"
            style={{
              left: '51.5%',
              bottom: '24%',
              width: '4.6%',
              transform: 'translateX(-50%)',
              filter:
                'drop-shadow(0 0 20px rgba(56,189,248,1)) drop-shadow(0 0 32px rgba(251,191,36,0.95))',
            }}
          >
            <img
              src="/images/logic-gate-keep/relic-royal-gem.png"
              alt="Activated Logic Gate Gem"
              className="h-auto w-full"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Victorious Dancing Student Avatar in the center promenade */}
          <div
            className="pointer-events-none absolute z-[22]"
            style={{
              left: '44.5%',
              bottom: '9.5%',
              transform: 'translateX(-50%)',
              transformOrigin: 'bottom center',
              filter: 'drop-shadow(0 5px 6px rgba(15,23,42,0.75))',
            }}
          >
            <div className="relative">
              <div className="pointer-events-none absolute -top-7 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-300 bg-amber-950/95 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow">
                GREAT JOB! ♪
              </div>
              <BattlePixelHero
                config={characterConfig}
                pose="dance"
                facing={1}
                scale={heroScale(0.35)}
                hasSword={false}
              />
            </div>
          </div>

          {/* Grand Citadel Judge congratulating & giving a dignified, restrained chuckle */}
          <div
            className="pointer-events-none absolute z-[21] flex items-end justify-center"
            style={{
              left: '60.5%',
              bottom: '9.5%',
              height: '41%',
              transformOrigin: 'bottom center',
              filter: 'drop-shadow(0 6px 7px rgba(15,23,42,0.78))',
              animation: 'lgkJudgeChuckle 2.4s ease-in-out infinite',
            }}
          >
            <div className="pointer-events-none absolute -top-10 left-1/2 w-max max-w-[190px] -translate-x-1/2 rounded-sm border border-amber-400/90 bg-[#1a0b10]/92 px-2.5 py-1 text-center shadow-lg">
              <div className="text-[8px] font-black uppercase tracking-wider text-amber-300">
                Grand Citadel Judge
              </div>
              <div className="text-[9px] font-bold leading-tight text-amber-100">
                &ldquo;Hmph… Ha! Well done, Gatekeeper!&rdquo;
              </div>
            </div>
            <img
              src="/images/logic-gate-keep/npc-citadel-judge.png"
              alt="Grand Citadel Judge congratulating"
              className="h-full w-auto max-w-none object-contain object-bottom"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {headerLabel && (
            <div className="absolute left-3 top-3 z-30 flex items-center gap-2 border border-amber-400/80 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
              <Sparkles size={13} className="text-sky-300" />
              <span>{headerLabel}</span>
            </div>
          )}

          {centerBanner && (
            <div className="absolute inset-x-0 top-3 z-30 flex justify-center">
              {centerBanner}
            </div>
          )}

          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
            >
              <FastForward size={12} /> Skip
            </button>
          )}
        </>
      )}
    </LogicGateCutsceneBackdrop>
  );
}
