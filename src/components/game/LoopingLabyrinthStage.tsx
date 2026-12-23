'use client';

import React, { useEffect } from 'react';
import { Shield, Skull, Sparkles } from 'lucide-react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { CannonOperatorAvatar } from '@/components/game/CannonOperatorAvatar';
import {
  LABYRINTH_ASSETS,
  type LabyrinthTierConfig,
} from '@/lib/game-engine/looping-labyrinth-bank';
import {
  LABYRINTH_SCENE_ANCHORS,
  getEnemyCombatConfig,
} from '@/lib/game-engine/labyrinth-combat-config';
import {
  sampleProjectilePosition,
  type LabyrinthSimState,
} from '@/lib/game-engine/labyrinth-engine';

interface LoopingLabyrinthStageProps {
  tierCfg: LabyrinthTierConfig;
  sim: LabyrinthSimState;
  characterConfig: CharacterConfig;
  isPurified: boolean;
  cloLabel: string;
  speaker: string;
  dialogue: string;
  /** True during the dramatic "+5 Extra Shells Found & Reloading" sequence */
  reserveReloadActive?: boolean;
  /** Remaining emergency reserve shells (1..5) when in reserve phase */
  reserveShellsLeft?: number;
  /** True when all reserve shells are spent and operator flees to face the inevitable */
  isFleeing?: boolean;
  /** Elapsed seconds (0..15.2) during the Advanced Tier Wave 5 Epic Aeon Paradox Arrival sequence */
  aeonEventSec?: number | null;
  /** Optional skip callback for the Wave 5 Aeon Arrival sequence */
  onSkipAeonEvent?: () => void;
}

// Exact object-cover compensated coordinates for Advanced Tier (1820x512 map inside 1820x560 stage: xScale = 560/512 = 1.09375)
const ADVANCED_BEACON_ORB = { x: 61.76, y: 25.5 } as const;
// Depth Z of the Central Beacon Tower: Upper Lane enemies (y=48.5..56.5 -> z=485..565) pass BEHIND it;
// Lower Lane enemies (y=76.5..85.0 -> z=765..850) march IN FRONT of it.
const ADVANCED_BEACON_DEPTH_Z = 605;

// Pixel-measured crystal gem bounds on bg-labyrinth-advanced.png (1024x288 object-covered into 1820x560)
// Glow is embedded strictly inside each crystal gem facet area (never spilling onto the pedestal!)
const ADVANCED_PYLON_POSITIONS = [
  { x: 53.31, y: 55.38, w: 0.72, h: 4.95, tipY: 53.0, behindBeacon: false }, // Wave 2: Left Crystal Gem
  { x: 60.47, y: 63.37, w: 1.02, h: 6.95, tipY: 60.0, behindBeacon: false }, // Wave 3: Front-Center Crystal Gem
  { x: 70.83, y: 54.69, w: 0.82, h: 5.65, tipY: 52.0, behindBeacon: false }, // Wave 4: Right Crystal Gem
  { x: 62.6, y: 42.5, w: 0, h: 0, tipY: 41.5, behindBeacon: true },          // Wave 5: Hidden Rear Pylon behind Beacon (signal only!)
] as const;

const CHRONO_CHEER_LINES = [
  'Strike true, Champion!',
  'Even a God can fall!',
  'Fire the God-Killing Cannon!',
  'I believe in you!',
] as const;

export function LoopingLabyrinthStage({
  tierCfg,
  sim,
  characterConfig,
  isPurified,
  cloLabel,
  speaker,
  dialogue,
  reserveReloadActive = false,
  reserveShellsLeft = 0,
  isFleeing = false,
  aeonEventSec = null,
  onSkipAeonEvent,
}: LoopingLabyrinthStageProps) {
  const anchors = LABYRINTH_SCENE_ANCHORS[sim.tier];
  const bastionHpPct = Math.max(0, Math.min(100, (sim.bastionHp / sim.bastionMaxHp) * 100));
  const activeBoss = sim.enemies.find((e) => e.spec.isBoss && e.state !== 'dead');

  // Preload all multi-frame animation PNGs + Advanced Wave 5 assets for this tier
  useEffect(() => {
    const urls = new Set<string>();
    for (const spec of [...tierCfg.enemies, tierCfg.boss]) {
      const cfg = getEnemyCombatConfig(spec.id);
      if (cfg.animFrames) {
        cfg.animFrames.move.forEach((u) => urls.add(u));
        cfg.animFrames.attack.forEach((u) => urls.add(u));
        if (cfg.animFrames.hit) urls.add(cfg.animFrames.hit);
      }
    }
    if (sim.tier === 'advanced') {
      urls.add(LABYRINTH_ASSETS.advancedAeonArrival);
      urls.add(LABYRINTH_ASSETS.advancedCrater);
      urls.add(LABYRINTH_ASSETS.aeonDescent);
      urls.add(LABYRINTH_ASSETS.beaconSummonBeam);
      urls.add(LABYRINTH_ASSETS.beaconOverlayIntact);
      urls.add(LABYRINTH_ASSETS.beaconOverlayCrater);
      urls.add(LABYRINTH_ASSETS.beaconOverlayEden);
      urls.add(LABYRINTH_ASSETS.godCannonIdle);
      urls.add(LABYRINTH_ASSETS.godCannonFire);
      urls.add(LABYRINTH_ASSETS.godBullet);
      urls.add(LABYRINTH_ASSETS.godImpact);
    }
    urls.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [tierCfg, sim.tier]);

  // Depth-sort all enemies by ground Y coordinate (smaller Y = further back, larger Y = in front)
  const depthSortedEnemies = [...sim.enemies].sort((a, b) => a.pos.y - b.pos.y);

  const isCannonFiring = sim.cannonRecoilTimerSec > 0;
  const isAerialAim = sim.cannonMode === 'aerial' && (isCannonFiring || sim.queuedShots.length > 0);
  const screenShake = sim.screenShakeTimerSec > 0;
  const isAdvanced = sim.tier === 'advanced';
  const isAeonEvent = aeonEventSec !== null;
  const aeonT = aeonEventSec ?? 0;

  // Dynamic Advanced Tier backdrop progression:
  // Waves 1-4 -> bg-labyrinth-advanced.png
  // Aeon Arrival (6.8s..13.0s) -> bg-labyrinth-advanced-aeon-arrival.png
  // Post-Arrival / Crater (13.0s+ or godCannonUnlocked) -> bg-labyrinth-advanced-crater.png
  const activeBackdrop = isAdvanced
    ? isAeonEvent && aeonT >= 6.8 && aeonT < 13.0
      ? LABYRINTH_ASSETS.advancedAeonArrival
      : (isAeonEvent && aeonT >= 13.0) || sim.godCannonUnlocked
        ? LABYRINTH_ASSETS.advancedCrater
        : tierCfg.bgActive
    : tierCfg.bgActive;

  const showGodCannon = sim.godCannonUnlocked || (isAeonEvent && aeonT >= 10.6);
  const showChronoSupport = sim.godCannonUnlocked || (isAeonEvent && aeonT >= 9.6);
  const showShatteredPortal = sim.portalShattered || (isAeonEvent && aeonT >= 13.2);
  // Pylon charging starts on Wave 2:
  // Wave 1 = 0/4 (dormant), Wave 2 = 1/4, Wave 3 = 2/4, Wave 4 = 3/4, Wave 5 / Aeon Event = 4/4 (ready to summon Aeon!)
  const litPylonsCount = isAdvanced
    ? isAeonEvent || sim.godCannonUnlocked
      ? 4
      : Math.max(0, Math.min(4, sim.currentWaveNumber - 1))
    : 0;
  const isShowingEdenOnAdvanced =
    isAdvanced && isPurified && !(isAeonEvent && aeonT >= 6.8) && !sim.godCannonUnlocked;
  const activeBeaconOverlay = isAdvanced
    ? isAeonEvent && aeonT >= 6.8 && aeonT < 13.0
      ? null
      : isShowingEdenOnAdvanced
        ? LABYRINTH_ASSETS.beaconOverlayEden
        : (isAeonEvent && aeonT >= 13.0) || sim.godCannonUnlocked
          ? LABYRINTH_ASSETS.beaconOverlayCrater
          : LABYRINTH_ASSETS.beaconOverlayIntact
    : null;
  const animClock = isAeonEvent ? aeonT : sim.elapsedSec;
  const showBeaconPowerEffects =
    isAdvanced && !sim.godCannonUnlocked && !(isAeonEvent && aeonT >= 3.0);

  return (
    <div
      className={`relative aspect-[1820/560] w-full overflow-hidden bg-[#0a101d] select-none transition-transform duration-75 ${
        screenShake || (isAeonEvent && ((aeonT >= 6.8 && aeonT < 7.4) || (aeonT >= 13.0 && aeonT < 13.6)))
          ? 'translate-x-1 -translate-y-0.5'
          : ''
      }`}
    >
      {/* Active Labyrinth Backdrop (Dusk / Dread / Blight -> Aeon Arrival -> Crater) */}
      <img
        src={activeBackdrop}
        alt={tierCfg.realmLabel}
        className="absolute inset-0 h-full w-full object-cover"
        style={{
          filter:
            isAeonEvent && aeonT >= 7.2 && aeonT < 9.6
              ? 'saturate(0.35) hue-rotate(195deg) brightness(0.88) contrast(1.18)'
              : undefined,
        }}
      />

      {/* Sunlit Eden Backdrop cross-fades in when purified (yields to Wave 5 Aeon Arrival/Crater on Advanced) */}
      <img
        src={tierCfg.bgEden}
        alt={`${tierCfg.realmLabel} (Purified Eden)`}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          isPurified && !(isAdvanced && ((isAeonEvent && aeonT >= 6.8) || sim.godCannonUnlocked))
            ? 'opacity-100'
            : 'opacity-0'
        }`}
      />

      {/* ADVANCED TIER: Depth-Sorted Central Beacon Tower Overlay (Intact, Crater, and Broken Eden)
          Sits at zIndex=605 so Upper-Lane enemies (y=48.5..56.5 -> z=485..565) walk cleanly BEHIND the Beacon,
          while Lower-Lane enemies (y=76.5..85 -> z=765..850) march cleanly IN FRONT of it. */}
      {activeBeaconOverlay && (
        <img
          src={activeBeaconOverlay}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: ADVANCED_BEACON_DEPTH_Z }}
        />
      )}

      {/* ADVANCED TIER: Hidden 4th Rear Pylon Signal Rising BEHIND the Beacon (Wave 5 — pylon body itself stays unseen!) */}
      {showBeaconPowerEffects && litPylonsCount >= 4 && (() => {
        const rear = ADVANCED_PYLON_POSITIONS[3];
        return (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: ADVANCED_BEACON_DEPTH_Z - 15 }}
          >
            {/* Subtle arcane signal beam emerging cleanly from behind the Beacon tower into the armillary orb */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
            >
              <line
                x1={rear.x}
                y1={rear.tipY}
                x2={ADVANCED_BEACON_ORB.x}
                y2={ADVANCED_BEACON_ORB.y}
                stroke="rgba(56,189,248,0.62)"
                strokeWidth="0.46"
                strokeLinecap="round"
              />
              <line
                x1={rear.x}
                y1={rear.tipY}
                x2={ADVANCED_BEACON_ORB.x}
                y2={ADVANCED_BEACON_ORB.y}
                stroke="rgba(255,255,255,0.95)"
                strokeWidth="0.18"
                strokeDasharray="1.8 1.2"
                strokeDashoffset={-animClock * 16}
                strokeLinecap="round"
              />
            </svg>
          </div>
        );
      })()}

      {/* ADVANCED TIER: Tightly-Embedded Crystal Gem Illuminations + Living Beacon Armillary Core (Waves 2 -> 5) */}
      {showBeaconPowerEffects && litPylonsCount > 0 && (() => {
        const chargeRatio = litPylonsCount / 4; // 0.25 -> 0.50 -> 0.75 -> 1.00
        const beaconBreath = 0.92 + Math.sin(animClock * (2.6 + litPylonsCount * 1.1)) * 0.1;
        return (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: ADVANCED_BEACON_DEPTH_Z + 25 }}
          >
            {/* Crisp SVG Arcane Power Conduits feeding from each lit crystal gem apex into the Armillary Orb */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
            >
              {ADVANCED_PYLON_POSITIONS.slice(0, Math.min(3, litPylonsCount)).map((py, idx) => (
                <g key={`pylon-tether-${idx}`}>
                  <line
                    x1={py.x}
                    y1={py.tipY}
                    x2={ADVANCED_BEACON_ORB.x}
                    y2={ADVANCED_BEACON_ORB.y}
                    stroke="rgba(56,189,248,0.48)"
                    strokeWidth="0.38"
                    strokeLinecap="round"
                  />
                  <line
                    x1={py.x}
                    y1={py.tipY}
                    x2={ADVANCED_BEACON_ORB.x}
                    y2={ADVANCED_BEACON_ORB.y}
                    stroke="rgba(224,242,254,0.95)"
                    strokeWidth="0.14"
                    strokeDasharray="1.5 1.2"
                    strokeDashoffset={-animClock * 14 - idx * 2}
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </svg>

            {/* Crystal Gem-Only Illumination locked precisely inside each pedestal's hexagonal crystal gem */}
            {ADVANCED_PYLON_POSITIONS.slice(0, Math.min(3, litPylonsCount)).map((py, idx) => {
              const pulse = 0.94 + Math.sin(animClock * 5.2 + idx * 1.4) * 0.08;
              return (
                <div
                  key={`pylon-crystal-${idx}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700"
                  style={{
                    left: `${py.x}%`,
                    top: `${py.y}%`,
                    width: `${py.w}%`,
                    height: `${py.h}%`,
                  }}
                >
                  {/* Faceted cyan-white crystal glow strictly bounded inside the stone gem polygon */}
                  <div
                    className="h-full w-full mix-blend-screen"
                    style={{
                      clipPath: 'polygon(50% 0%, 100% 28%, 94% 100%, 6% 100%, 0% 28%)',
                      background:
                        'linear-gradient(to top, rgba(14,165,233,0.82) 0%, rgba(125,211,252,0.96) 55%, rgba(255,255,255,1) 100%)',
                      filter: 'drop-shadow(0 0 4px rgba(56,189,248,0.95))',
                      transform: `scale(${pulse})`,
                    }}
                  />
                  {/* Crisp inner crystal core ridge */}
                  <div
                    className="absolute left-1/2 top-[16%] h-[70%] w-[1.5px] -translate-x-1/2 bg-white/95"
                    style={{ boxShadow: '0 0 3px rgba(186,230,253,0.95)' }}
                  />
                  {/* Compact 4-point star glint right at the gem's pointed tip */}
                  <div
                    className="absolute left-1/2 top-0 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(56,189,248,0.92) 35%, transparent 72%)',
                      clipPath:
                        'polygon(50% 0%, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0% 50%, 42% 42%)',
                      transform: `translate(-50%, -50%) scale(${0.82 + Math.sin(animClock * 7 + idx) * 0.18})`,
                    }}
                  />
                </div>
              );
            })}

            {/* Living Beacon Armillary Core — progressively awakens with each pylon (Wave 2 -> Wave 5) */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-1000"
              style={{ left: `${ADVANCED_BEACON_ORB.x}%`, top: `${ADVANCED_BEACON_ORB.y}%` }}
            >
              {/* Soft outer atmospheric halo that expands and warms as more pylons feed it */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen transition-all duration-1000"
                style={{
                  width: `${26 + litPylonsCount * 16}px`,
                  height: `${26 + litPylonsCount * 16}px`,
                  opacity: 0.32 + chargeRatio * 0.62,
                  background:
                    litPylonsCount >= 3
                      ? 'radial-gradient(circle, rgba(254,240,138,0.75) 0%, rgba(56,189,248,0.55) 42%, transparent 75%)'
                      : 'radial-gradient(circle, rgba(165,243,252,0.7) 0%, rgba(56,189,248,0.42) 45%, transparent 75%)',
                  transform: `translate(-50%, -50%) scale(${beaconBreath})`,
                }}
              />

              {/* Rotating Living Armillary Energy Rings (speed & vibrancy scale with pylon count) */}
              <svg
                viewBox="0 0 80 80"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 mix-blend-screen transition-all duration-1000"
                style={{
                  width: `${28 + litPylonsCount * 11}px`,
                  height: `${28 + litPylonsCount * 11}px`,
                  opacity: 0.35 + chargeRatio * 0.65,
                }}
              >
                <g transform={`rotate(${animClock * (22 + litPylonsCount * 24)} 40 40)`}>
                  <circle
                    cx="40"
                    cy="40"
                    r="30"
                    fill="none"
                    stroke={litPylonsCount >= 3 ? '#fef08a' : '#67e8f9'}
                    strokeWidth="1.6"
                    strokeDasharray="10 7 4 7"
                  />
                </g>
                {litPylonsCount >= 2 && (
                  <g transform={`rotate(${-animClock * (34 + litPylonsCount * 28)} 40 40)`}>
                    <circle
                      cx="40"
                      cy="40"
                      r="20"
                      fill="none"
                      stroke="#bae6fd"
                      strokeWidth="1.5"
                      strokeDasharray="8 6"
                    />
                  </g>
                )}
              </svg>

              {/* Bright Breathing Core Orb */}
              <div
                className="relative rounded-full mix-blend-screen transition-all duration-1000"
                style={{
                  width: `${10 + litPylonsCount * 5}px`,
                  height: `${10 + litPylonsCount * 5}px`,
                  background:
                    'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(125,211,252,0.96) 40%, rgba(56,189,248,0.58) 70%, transparent 100%)',
                  boxShadow: `0 0 ${6 + litPylonsCount * 6}px rgba(56,189,248,0.95)`,
                  transform: `scale(${beaconBreath})`,
                }}
              />
              {/* Starlight Apex Cross */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 mix-blend-screen transition-all duration-1000"
                style={{
                  width: `${14 + litPylonsCount * 7}px`,
                  height: `${14 + litPylonsCount * 7}px`,
                  opacity: 0.45 + chargeRatio * 0.55,
                  background:
                    'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(254,240,138,0.9) 34%, transparent 72%)',
                  clipPath:
                    'polygon(50% 0%, 56% 44%, 100% 50%, 56% 56%, 50% 100%, 44% 56%, 0% 50%, 44% 44%)',
                }}
              />
            </div>
          </div>
        );
      })()}

      {/* Top-Left Compact Dialogue & Last Cannon Roll Banner */}
      <div className="pointer-events-none absolute left-2.5 top-2 z-40 flex max-w-[38%] flex-col gap-1">
        <div className="rounded-sm border border-slate-600/80 bg-[#070d18]/85 px-2.5 py-1 shadow-lg backdrop-blur-[2px]">
          <div className="text-[9px] font-black uppercase tracking-wider text-amber-300">
            {speaker}
          </div>
          <p className="mt-0.5 line-clamp-2 text-[10px] italic leading-snug text-amber-100/95">
            &ldquo;{dialogue}&rdquo;
          </p>
        </div>

        {sim.cannonJamTimerSec > 0 ? (
          <div className="inline-flex w-fit items-center gap-1.5 rounded-sm border border-rose-500 bg-rose-950/95 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-200 shadow-lg">
            <span>CANNON JAMMED · {sim.cannonJamTimerSec.toFixed(1)}s</span>
          </div>
        ) : (
          sim.lastAttackBanner &&
          sim.elapsedSec - sim.lastAttackBanner.timestampSec < 3.2 && (
            <div
              className={`inline-flex w-fit items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-lg ${
                sim.lastAttackBanner.outcomeType === 'aerial'
                  ? 'border-cyan-400 bg-cyan-950/92 text-cyan-200'
                  : 'border-amber-400/80 bg-amber-950/90 text-amber-200'
              }`}
            >
              <Sparkles size={11} />
              <span>
                {sim.lastAttackBanner.label}
                {sim.lastAttackBanner.triggeredByPity ? ' (PITY GUARANTEED!)' : ''}
              </span>
            </div>
          )
        )}
      </div>

      {/* Top-Center Intimidating Boss HP Banner when Tier Boss is on the Battlefield */}
      {activeBoss && (
        <div className="pointer-events-none absolute left-1/2 top-2 z-40 w-[34%] min-w-[210px] -translate-x-1/2 rounded-sm border-2 border-rose-500/90 bg-[#1a060d]/92 px-3 py-1.5 shadow-[0_4px_16px_rgba(244,63,94,0.45)]">
          <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-rose-200">
            <span className="inline-flex items-center gap-1 truncate">
              <Skull size={12} className="shrink-0 text-rose-400" />
              {activeBoss.spec.name}
            </span>
            <span className="font-mono text-rose-300">
              {Math.ceil(activeBoss.hp)}/{activeBoss.maxHp}
            </span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-rose-900 bg-slate-950">
            <div
              className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-all duration-150"
              style={{ width: `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Top-Right CLO Badge + Aerial Pity Charge Meter */}
      <div className="pointer-events-none absolute right-2.5 top-2 z-40 flex flex-col items-end gap-1">
        <div className="rounded-sm border border-sky-600/75 bg-[#071526]/88 px-2.5 py-1 text-right text-[10px] font-bold text-sky-200 shadow-lg">
          {cloLabel}
        </div>
        <div className="flex items-center gap-1.5 rounded-sm border border-cyan-700/70 bg-[#061422]/88 px-2 py-0.5 text-[9px] font-mono font-bold text-cyan-200">
          <span>AERIAL PITY</span>
          <div className="flex gap-0.5">
            {[0, 1, 2, 3, 4].map((slot) => (
              <span
                key={slot}
                className={`h-1.5 w-2.5 rounded-[1px] ${
                  slot < sim.consecutiveNonAerial ? 'bg-cyan-400' : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="text-amber-300">
            {sim.consecutiveNonAerial >= 5 ? 'NEXT!' : `${sim.consecutiveNonAerial}/5`}
          </span>
        </div>
      </div>

      {/* Bastion Health Bar anchored cleanly over Watchtower Gate */}
      <div
        className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${anchors.bastionPos.x}%`, top: `${anchors.bastionPos.y}%` }}
      >
        <div className="flex flex-col items-center rounded-sm border border-slate-600/90 bg-[#080f1d]/90 px-2 py-0.5 shadow-md">
          <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-200">
            <Shield size={10} className="text-emerald-400" />
            <span>
              BASTION {Math.ceil(sim.bastionHp)}/{sim.bastionMaxHp}
            </span>
          </div>
          <div className="mt-0.5 h-1.5 w-20 overflow-hidden rounded-full border border-black bg-slate-900">
            <div
              className={`h-full transition-all duration-200 ${
                bastionHpPct > 50
                  ? 'bg-emerald-400'
                  : bastionHpPct > 25
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${bastionHpPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Right Circular Portal Pedestal: Intact Rift Portal -> Shattered by Demigod Aeon -> Purified Relic */}
      {isPurified ? (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{
            left: `${anchors.portalPos.x}%`,
            top: `${anchors.portalPos.y}%`,
            zIndex: Math.round(anchors.portalPos.y * 10),
          }}
        >
          <img
            src={LABYRINTH_ASSETS.relic}
            alt="Purified Chrono Relic"
            className="h-20 sm:h-24 w-auto drop-shadow-[0_0_24px_rgba(250,204,21,0.95)]"
          />
        </div>
      ) : showShatteredPortal ? (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{
            left: `${anchors.portalPos.x}%`,
            top: `${anchors.portalPos.y}%`,
            zIndex: Math.round(anchors.portalPos.y * 10),
          }}
        >
          {/* Shattered Rift Portal rubble & dying temporal fracture */}
          <div className="relative flex flex-col items-center">
            <div className="h-4 w-20 rounded-full bg-rose-950/75 blur-[3px]" />
            <img
              src={LABYRINTH_ASSETS.vfxDebris}
              alt="Shattered Rift Portal"
              className="-mt-10 h-14 w-auto opacity-85 drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]"
            />
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{
            left: `${anchors.portalPos.x}%`,
            top: `${anchors.portalPos.y}%`,
            zIndex: Math.round(anchors.portalPos.y * 10),
          }}
        >
          <div
            className="mx-auto mb-[-8px] h-2.5 w-20 rounded-full bg-purple-950/75 blur-[2px]"
            aria-hidden="true"
          />
          <img
            src={LABYRINTH_ASSETS.portal}
            alt="Chrono-Rift Portal"
            className="h-24 sm:h-28 w-auto drop-shadow-[0_0_18px_rgba(168,85,247,0.8)]"
          />
        </div>
      )}

      {/* ADVANCED WAVE 5: Professor Chrono stays right beside the Hero on the Watchtower cheering & motivating (pure support!) */}
      {showChronoSupport && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{
            left: `${anchors.operatorPos.x - 5.8}%`,
            top: `${anchors.operatorPos.y + 0.5}%`,
            zIndex: Math.round(anchors.operatorPos.y * 10) + 1,
          }}
        >
          {!isAeonEvent && (
            <div className="mb-1 whitespace-nowrap rounded-sm border border-amber-300/85 bg-[#081320]/92 px-1.5 py-0.5 text-[8px] font-black text-amber-200 shadow-md">
              {CHRONO_CHEER_LINES[Math.floor(sim.elapsedSec / 4.5) % CHRONO_CHEER_LINES.length]}
            </div>
          )}
          <div className="relative flex flex-col items-center">
            <div className="absolute -bottom-0.5 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-black/70 blur-[2px]" />
            <img
              src={
                isAeonEvent && aeonT < 12.6
                  ? LABYRINTH_ASSETS.victoryChronoCast
                  : LABYRINTH_ASSETS.masterChrono
              }
              alt="Professor Chrono Supporting"
              className="relative z-10 h-16 sm:h-20 w-auto origin-bottom drop-shadow-[0_0_10px_rgba(250,204,21,0.55)]"
            />
          </div>
        </div>
      )}

      {/* Left Watchtower Rooftop: Swordless Cannon Operator Avatar (reloads +5 reserve OR flees!) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full transition-all duration-700"
        style={{
          left: `${anchors.operatorPos.x}%`,
          top: `${anchors.operatorPos.y}%`,
          zIndex: Math.round(anchors.operatorPos.y * 10) + 1,
          transform: isFleeing
            ? 'translate(-260%, -100%) scaleX(-1)'
            : 'translate(-50%, -100%)',
          opacity: isFleeing ? 0 : 1,
        }}
      >
        <CannonOperatorAvatar
          config={characterConfig}
          state={reserveReloadActive ? 'reloading' : sim.operatorState}
          cannonMode={sim.cannonMode}
          className="h-14 sm:h-16 w-auto"
        />
      </div>

      {/* Dramatic In-Stage "+5 Extra Shells Found & Reloading" Visual Banner */}
      {reserveReloadActive && (
        <div className="pointer-events-none absolute left-1/2 top-[28%] z-[970] -translate-x-1/2 -translate-y-1/2">
          <div className="flex flex-col items-center rounded-sm border-2 border-amber-400 bg-[#1a1204]/95 px-5 py-3 text-center shadow-[0_0_32px_rgba(251,191,36,0.65)]">
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              EMERGENCY RESERVE FOUND!
            </span>
            <div className="mt-1 text-sm sm:text-base font-black text-amber-100">
              Avatar Found +5 Extra Chrono-Shells &amp; Reloads the Cannon!
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <img
                  key={i}
                  src={LABYRINTH_ASSETS.vfxBolt}
                  alt=""
                  className="h-6 w-auto animate-pulse drop-shadow-[0_0_8px_rgba(250,204,21,0.95)]"
                  style={{ animationDelay: `${i * 90}ms` }}
                />
              ))}
            </div>
            <span className="mt-1 text-[10px] font-mono text-amber-200/90">
              Uncredited Last Stand · Eliminate the remaining monsters or flee!
            </span>
          </div>
        </div>
      )}

      {/* Dramatic In-Stage "Out of Ammo — Fleeing the Watchtower" Banner */}
      {isFleeing && (
        <div className="pointer-events-none absolute left-1/2 top-[30%] z-[975] -translate-x-1/2 -translate-y-1/2">
          <div className="flex flex-col items-center rounded-sm border-2 border-rose-500 bg-[#1c060c]/95 px-5 py-3 text-center shadow-[0_0_32px_rgba(244,63,94,0.75)]">
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-400">
              0 CHRONO-SHELLS REMAINING
            </span>
            <div className="mt-1 text-sm sm:text-base font-black text-rose-100">
              Cannon Dry — Avatar Flees the Watchtower to Face the Inevitable...
            </div>
          </div>
        </div>
      )}

      {/* Compact Reserve Ammo Indicator floating over Watchtower when in Reserve Phase */}
      {!reserveReloadActive && !isFleeing && reserveShellsLeft > 0 && (
        <div
          className="pointer-events-none absolute z-[955] -translate-x-1/2"
          style={{ left: `${anchors.cannonPos.x}%`, top: `${anchors.cannonPos.y - 24}%` }}
        >
          <div className="flex items-center gap-1 rounded-sm border border-amber-400/90 bg-amber-950/92 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200 shadow">
            <span>RESERVE</span>
            {Array.from({ length: reserveShellsLeft }).map((_, idx) => (
              <span
                key={idx}
                className="inline-block h-2 w-1.5 rounded-[1px] bg-amber-300 shadow-[0_0_4px_rgba(250,204,21,0.9)]"
              />
            ))}
          </div>
        </div>
      )}

      {/* Left Watchtower Rooftop: Grounded Chrono-Cannon (recoil + aerial upward elevation) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full transition-transform duration-100"
        style={{
          left: `${anchors.cannonPos.x}%`,
          top: `${anchors.cannonPos.y}%`,
          zIndex: Math.round(anchors.cannonPos.y * 10) + 2,
          transform: `translate(${isCannonFiring ? '-58%' : '-50%'}, -100%) rotate(${
            isAerialAim ? '-26deg' : isCannonFiring ? '-5deg' : '0deg'
          })`,
        }}
      >
        <div className="relative flex flex-col items-center">
          {showGodCannon && (
            <div className="pointer-events-none absolute inset-0 rounded-full bg-amber-300/35 blur-md mix-blend-screen" />
          )}
          <img
            src={
              showGodCannon
                ? isCannonFiring
                  ? LABYRINTH_ASSETS.godCannonFire
                  : LABYRINTH_ASSETS.godCannonIdle
                : isCannonFiring
                  ? LABYRINTH_ASSETS.cannonFire
                  : LABYRINTH_ASSETS.cannonIdle
            }
            alt={showGodCannon ? 'God-Killing Chrono-Cannon' : 'Chrono-Cannon'}
            className={`w-auto ${
              showGodCannon
                ? 'h-16 sm:h-[82px] drop-shadow-[0_0_14px_rgba(250,204,21,0.85)]'
                : 'h-14 sm:h-[72px] drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)]'
            }`}
          />
          <div
            className="-mt-1.5 h-2 w-14 rounded-full bg-black/55 blur-[1.5px]"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Continuous Kingdom Rush-Style Grounded, Depth-Sorted, Frame-Animated Enemies & Boss */}
      {depthSortedEnemies.map((enemy) => {
        const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
        const isDying = enemy.state === 'dying';
        const isAttacking = enemy.state === 'attacking_bastion' && enemy.attackAnimTimerSec > 0;
        const isBoss = Boolean(enemy.spec.isBoss);
        const loco = enemy.combat.locomotion;
        const frames = enemy.combat.animFrames;

        // Resolve active sprite frame from multi-frame animation sheet (falling back to static sprite)
        let activeSprite = enemy.spec.sprite;
        if (frames) {
          if (enemy.hitFlashTimerSec > 0.04 && frames.hit) {
            activeSprite = frames.hit;
          } else if (isAttacking && frames.attack.length > 0) {
            if (frames.attack.length >= 2) {
              // 2-stage boss attack: first 45% = windup, final 55% = smash
              const attackProgress =
                1 - enemy.attackAnimTimerSec / Math.max(0.1, enemy.attackAnimDurationSec);
              activeSprite = attackProgress < 0.45 ? frames.attack[0] : frames.attack[1];
            } else {
              activeSprite = frames.attack[0];
            }
          } else if (frames.move.length > 0) {
            // Ping-pong 3-frame cycle (0 -> 1 -> 2 -> 1) for smooth legs/wings/stomp
            const cycle = frames.move.length === 3 ? [0, 1, 2, 1] : frames.move.map((_, i) => i);
            const frameIdx = cycle[Math.floor(enemy.walkPhase) % cycle.length];
            activeSprite = frames.move[frameIdx] || enemy.spec.sprite;
          }
        }

        // Real-world body physics per locomotion type (NEVER random floating!)
        let offsetY = 0;
        let tiltDeg = 0;
        let shadowScale = 1;

        if (enemy.state === 'marching') {
          if (loco === 'crawl') {
            // Low ground-hugging slither/scuttle aligned with path slope
            offsetY = Math.abs(Math.sin(enemy.walkPhase * 1.4)) * -1.4;
            tiltDeg = enemy.slopeDeg + Math.sin(enemy.walkPhase * 1.4) * 2.8;
          } else if (loco === 'float') {
            // Smooth levitation hover above ground shadow
            const hover = Math.sin(enemy.walkPhase * 0.9);
            offsetY = -6 - hover * 3.8;
            tiltDeg = enemy.slopeDeg * 0.5 + Math.cos(enemy.walkPhase * 0.9) * 2.5;
            shadowScale = 0.82 - hover * 0.1;
          } else if (loco === 'fly') {
            // Distinct airborne wing-flap lift synced to upstroke/downstroke with dynamic ground shadow below
            const flap = Math.sin(enemy.walkPhase * 1.15);
            offsetY = (isBoss ? -18 : -13) - flap * (isBoss ? 6.5 : 5.0);
            tiltDeg = enemy.slopeDeg * 0.6 - flap * 3.4;
            shadowScale = 0.7 - flap * 0.14;
          } else if (loco === 'titan') {
            // Heavy colossus ground-planted stomp (minimal lift, weight-shift sway)
            offsetY = Math.abs(Math.sin(enemy.walkPhase)) * -1.6;
            tiltDeg = Math.sin(enemy.walkPhase) * 1.4;
          } else {
            // Armored infantry march (crisp rhythmic step)
            offsetY = Math.abs(Math.sin(enemy.walkPhase)) * -2.0;
            tiltDeg = enemy.slopeDeg * 0.4 + Math.sin(enemy.walkPhase) * 2.0;
          }
        } else if (isAttacking) {
          tiltDeg = isBoss ? -3 : -6;
          if (loco === 'fly') offsetY = (isBoss ? -14 : -10) - Math.sin(enemy.walkPhase * 1.15) * 3.5;
          else if (loco === 'float') offsetY = -5;
        } else {
          if (loco === 'fly') {
            const flap = Math.sin(enemy.walkPhase * 1.15);
            offsetY = (isBoss ? -16 : -11) - flap * (isBoss ? 5.5 : 4.0);
            shadowScale = 0.72 - flap * 0.12;
          } else if (loco === 'float') {
            offsetY = -5 - Math.sin(sim.elapsedSec * 3.5) * 2.5;
            shadowScale = 0.84;
          }
        }

        const lungeX = isAttacking ? (isBoss ? -5 : -6) : 0;
        const flipX = enemy.facingDir === 'right' ? -1 : 1;

        return (
          <div
            key={enemy.uid}
            className="pointer-events-none absolute flex flex-col items-center"
            style={{
              left: `${enemy.pos.x}%`,
              top: `${enemy.pos.y}%`,
              height: `${enemy.combat.heightPct}%`,
              zIndex: Math.round(enemy.pos.y * 10) + (isBoss ? 5 : 0),
              transform: `translate(-50%, -100%)`,
              opacity: isDying ? Math.max(0, enemy.deathTimerSec / 0.45) : 1,
            }}
          >
            {/* Compact Grounded HP Bar above monster (Boss also has the grand top banner) */}
            {!isDying && (
              <div
                className="mb-0.5 flex flex-col items-center whitespace-nowrap"
                style={{ transform: `translateY(${Math.min(0, offsetY * 0.6)}px)` }}
              >
                {isBoss && (
                  <span className="mb-0.5 rounded-sm border border-rose-400 bg-rose-950/95 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-rose-100 shadow">
                    BOSS · {enemy.spec.name.split(',')[0]}
                  </span>
                )}
                <div
                  className={`overflow-hidden rounded-full border border-black/90 bg-slate-950/90 ${
                    isBoss ? 'h-2 w-20' : 'h-1.5 w-11'
                  }`}
                >
                  <div
                    className={`h-full transition-all duration-100 ${
                      isBoss
                        ? 'bg-rose-500'
                        : hpPct > 55
                          ? 'bg-emerald-400'
                          : hpPct > 25
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Ground-contact shadow & Final Boss Arcane Aura pinned to path surface */}
            <div className="relative flex h-full items-end justify-center">
              {isBoss && !isDying && (
                <>
                  {/* Radiating Crimson-Cyan Final Boss Energy Halo */}
                  <div
                    className="pointer-events-none absolute bottom-[12%] left-1/2 h-[88%] w-[150%] -translate-x-1/2 rounded-full mix-blend-screen blur-xl"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(244,63,94,0.58) 0%, rgba(56,189,248,0.34) 48%, transparent 74%)',
                      transform: `translateX(-50%) scale(${0.92 + Math.sin(sim.elapsedSec * 4.2) * 0.12})`,
                    }}
                  />
                  {/* Ground-Projected Isometric Pulsing Boss Ring */}
                  <div
                    className="pointer-events-none absolute bottom-[-6px] left-1/2 -translate-x-1/2 rounded-full border-2 border-rose-400/85 shadow-[0_0_20px_rgba(244,63,94,0.9),inset_0_0_12px_rgba(56,189,248,0.65)]"
                    style={{
                      width: `${enemy.combat.shadowWidthPx + 24}px`,
                      height: '20px',
                      transform: `translateX(-50%) scale(${0.94 + Math.sin(sim.elapsedSec * 4.8) * 0.08})`,
                    }}
                  />
                </>
              )}
              <div
                className="absolute bottom-[-2px] left-1/2 rounded-full bg-black/60 blur-[1.5px]"
                style={{
                  width: `${enemy.combat.shadowWidthPx}px`,
                  height: isBoss ? '14px' : '6px',
                  transform: `translateX(-50%) scale(${shadowScale})`,
                }}
              />
              <div
                className="relative flex h-full items-end justify-center"
                style={{
                  transform: `translate(${lungeX}px, ${offsetY}px) scaleX(${flipX}) rotate(${tiltDeg}deg) scale(${
                    isDying ? 0.75 : 1
                  })`,
                  transition: 'transform 55ms linear',
                }}
              >
                <img
                  src={activeSprite}
                  alt={enemy.spec.name}
                  className="relative h-full w-auto object-contain"
                  style={{
                    filter:
                      enemy.hitFlashTimerSec > 0
                        ? 'brightness(2.2) saturate(0.4) drop-shadow(0 0 8px rgba(255,255,255,0.95))'
                        : isBoss
                          ? 'drop-shadow(0 0 18px rgba(244,63,94,0.85)) drop-shadow(0 6px 8px rgba(0,0,0,0.85))'
                          : 'drop-shadow(0 2px 3px rgba(0,0,0,0.75))',
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}

      {/* Real Active Projectiles (Direct Cannonbolts + Parabolic Aerial Shells) */}
      {sim.projectiles.map((proj) => {
        const { x, y, angleDeg } = sampleProjectilePosition(proj);
        return (
          <div
            key={proj.uid}
            className="pointer-events-none absolute z-[920]"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              transform: `translate(-50%, -50%) rotate(${angleDeg}deg)`,
            }}
          >
            <img
              src={sim.godCannonUnlocked ? LABYRINTH_ASSETS.godBullet : LABYRINTH_ASSETS.vfxBolt}
              alt=""
              className={
                proj.mode === 'aerial'
                  ? 'h-9 sm:h-11 w-auto mix-blend-screen drop-shadow-[0_0_14px_rgba(34,211,238,0.95)]'
                  : sim.godCannonUnlocked
                    ? 'h-8 sm:h-10 w-auto mix-blend-screen drop-shadow-[0_0_16px_rgba(250,204,21,0.95)]'
                    : 'h-7 sm:h-9 w-auto mix-blend-screen drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]'
              }
            />
          </div>
        );
      })}

      {/* Real Impact Explosions, Muzzle Smoke & Bastion Gate Strikes */}
      {sim.impacts.map((vfx) => {
        const lifePct = Math.min(1, vfx.ageSec / vfx.durationSec);
        const opacity = Math.max(0, 1 - lifePct);
        const scale = 0.75 + lifePct * 0.55;
        return (
          <div
            key={vfx.uid}
            className="pointer-events-none absolute z-[940]"
            style={{
              left: `${vfx.pos.x}%`,
              top: `${vfx.pos.y}%`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity,
            }}
          >
            {vfx.kind === 'muzzle_smoke' && (
              <img
                src={LABYRINTH_ASSETS.vfxSmoke}
                alt=""
                className="h-10 w-auto opacity-80"
              />
            )}
            {vfx.kind === 'impact' && (
              <img
                src={sim.godCannonUnlocked ? LABYRINTH_ASSETS.godImpact : LABYRINTH_ASSETS.vfxImpact}
                alt=""
                className="h-16 sm:h-20 w-auto mix-blend-screen drop-shadow-[0_0_16px_rgba(250,204,21,0.9)]"
              />
            )}
            {vfx.kind === 'aerial_impact' && (
              <div className="relative flex items-center justify-center">
                <img
                  src={LABYRINTH_ASSETS.vfxShockwave}
                  alt=""
                  className="h-24 w-auto mix-blend-screen"
                />
                <img
                  src={LABYRINTH_ASSETS.vfxImpact}
                  alt=""
                  className="absolute h-20 w-auto mix-blend-screen drop-shadow-[0_0_20px_rgba(34,211,238,0.95)]"
                />
              </div>
            )}
            {vfx.kind === 'bastion_hit' && (
              <img
                src={LABYRINTH_ASSETS.vfxRiftStrike}
                alt=""
                className="h-24 sm:h-28 w-auto mix-blend-screen drop-shadow-[0_0_18px_rgba(244,63,94,0.95)]"
              />
            )}
          </div>
        );
      })}

      {/* Floating Real Damage Popups */}
      {sim.damagePopups.map((pop) => {
        const lifePct = Math.min(1, pop.ageSec / pop.durationSec);
        return (
          <div
            key={pop.uid}
            className={`pointer-events-none absolute z-[960] font-mono font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
              pop.isCritOrAerial
                ? 'text-sm sm:text-base text-cyan-300'
                : 'text-xs sm:text-sm text-amber-300'
            }`}
            style={{
              left: `${pop.pos.x}%`,
              top: `${pop.pos.y - lifePct * 7}%`,
              transform: 'translate(-50%, -50%)',
              opacity: Math.max(0, 1 - lifePct * 1.1),
            }}
          >
            -{pop.amount}
          </div>
        );
      })}
      {/* ── ADVANCED TIER WAVE 5 EPIC AEON PARADOX EVENT OVERLAY (Beacon -> Galactic Descent -> Freeze -> God-Killing Upgrade -> Portal Shatter) ── */}
      {isAeonEvent && (
        <div className="absolute inset-0 z-[980] overflow-hidden">
          {/* STAGE 1 (0.0s .. 3.0s): EMBEDDED BEACON SUMMON BEAM SHOOTING TO THE TOP OF THE SCREEN + RED DOOM ALERT */}
          {aeonT < 3.0 && (() => {
            const beamReveal = Math.min(1, aeonT / 0.55);
            const beamPulse = 0.96 + Math.sin(aeonT * 14) * 0.05;
            return (
              <>
                {/* Razor-sharp inner celestial beam shaft piercing from the armillary orb straight through the top edge of the screen */}
                <div
                  className="pointer-events-none absolute top-0 -translate-x-1/2 mix-blend-screen"
                  style={{
                    left: `${ADVANCED_BEACON_ORB.x}%`,
                    bottom: `${100 - ADVANCED_BEACON_ORB.y - 2}%`,
                    width: '18px',
                    clipPath: `inset(${(1 - beamReveal) * 100}% 0 0 0)`,
                    background:
                      'linear-gradient(to right, transparent 0%, rgba(125,211,252,0.85) 22%, rgba(255,255,255,1) 50%, rgba(125,211,252,0.85) 78%, transparent 100%)',
                    boxShadow: '0 0 22px 4px rgba(56,189,248,0.85)',
                  }}
                />
                {/* Embedded LIGHT OF THE BEACON (SUMMON) sprite — seamlessly anchored on the armillary orb & extending cleanly to top: 0 */}
                <div
                  className="pointer-events-none absolute top-0 -translate-x-1/2"
                  style={{
                    left: `${ADVANCED_BEACON_ORB.x}%`,
                    bottom: `${100 - ADVANCED_BEACON_ORB.y - 4.5}%`,
                    width: '21%',
                    minWidth: '175px',
                    clipPath: `inset(${(1 - beamReveal) * 100}% 0 0 0)`,
                  }}
                >
                  <img
                    src={LABYRINTH_ASSETS.beaconSummonBeam}
                    alt="Light of the Beacon Summon Signal"
                    className="h-full w-full object-fill mix-blend-screen"
                    style={{
                      filter:
                        'contrast(1.16) saturate(1.22) brightness(1.08) drop-shadow(0 0 10px rgba(56,189,248,0.85))',
                      transform: `scaleX(${beamPulse})`,
                    }}
                  />
                </div>
                {/* Sky-piercing crown flare right at the top border of the screen (y=0%) so it shoots cleanly into the galaxies */}
                <div
                  className="pointer-events-none absolute top-0 -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                  style={{
                    left: `${ADVANCED_BEACON_ORB.x}%`,
                    width: '180px',
                    height: '46px',
                    opacity: beamReveal,
                    background:
                      'radial-gradient(ellipse at center, rgba(255,255,255,0.98) 0%, rgba(125,211,252,0.85) 38%, rgba(250,204,21,0.35) 68%, transparent 100%)',
                  }}
                />
                {/* Pulsing Red Signal Vignette around screen edges */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    boxShadow: 'inset 0 0 90px 28px rgba(220,38,38,0.75)',
                    opacity: 0.55 + Math.abs(Math.sin(aeonT * 7)) * 0.45,
                  }}
                />
                <div className="pointer-events-none absolute left-[32%] top-[22%] -translate-x-1/2 rounded-sm border-2 border-rose-500 bg-rose-950/95 px-5 py-2 text-center shadow-[0_0_40px_rgba(244,63,94,0.9)]">
                  <div className="text-[10px] font-black uppercase tracking-[0.28em] text-amber-300">
                    ALL 4 PYLONS IGNITED · BEACON SIGNAL LOCKED
                  </div>
                  <div className="mt-1 font-mono text-sm sm:text-lg font-black uppercase tracking-wider text-rose-100">
                    ⚠ AN IMPENDING DOOM IS COMING ⚠
                  </div>
                </div>
              </>
            );
          })()}

          {/* STAGE 2 (3.0s .. 6.8s): AEON GALACTIC DESCENT CUTSCENE (Descending downwards from the galaxies!) */}
          {aeonT >= 3.0 && aeonT < 6.8 && (() => {
            const dT = Math.min(1, (aeonT - 3.0) / 3.8);
            const panY = -12 + dT * 24;
            return (
              <div className="absolute inset-0 bg-[#05030c]">
                <img
                  src={LABYRINTH_ASSETS.aeonDescent}
                  alt="Aeon Paradox Descending from the Galaxies"
                  className="h-[135%] w-full object-cover"
                  style={{
                    transform: `translateY(${panY}%) scale(${1.08 - dT * 0.06})`,
                    filter: 'contrast(1.08) saturate(1.15)',
                  }}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07040e]/85 via-transparent to-[#07040e]/55" />
                <div className="pointer-events-none absolute inset-x-0 bottom-5 flex flex-col items-center text-center">
                  <span className="rounded-sm border border-purple-400/80 bg-purple-950/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.28em] text-purple-200">
                    COSMIC ENTITY · SIGNAL ANSWERED
                  </span>
                  <h3 className="mt-1 font-mono text-xl sm:text-3xl font-black uppercase tracking-wider text-amber-100 drop-shadow-[0_0_24px_rgba(168,85,247,0.95)]">
                    AEON PARADOX DESCENDS
                  </h3>
                </div>
              </div>
            );
          })()}

          {/* STAGE 3 (6.8s .. 9.6s): COLOSSAL AEON ARRIVES & FREEZES TIME */}
          {aeonT >= 6.8 && aeonT < 9.6 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="rounded-sm border-2 border-cyan-400/85 bg-[#061826]/90 px-5 py-2 text-center shadow-[0_0_32px_rgba(56,189,248,0.75)]">
                <div className="text-[10px] font-black uppercase tracking-[0.26em] text-cyan-300">
                  AEON PARADOX · TEMPORAL ABSOLUTE
                </div>
                <div className="mt-0.5 font-mono text-sm sm:text-base font-black text-white">
                  &ldquo;TIME ITSELF BOWS TO MY INFINITE LOOP!&rdquo;
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4 (9.6s .. 13.0s): PROFESSOR CHRONO UNFREEZES TIME, CLEARS HORDE & FORGES GOD-KILLING CANNON */}
          {aeonT >= 9.6 && aeonT < 13.0 && (
            <>
              {aeonT < 10.6 && (
                <div
                  className="pointer-events-none absolute inset-0 bg-amber-100 mix-blend-screen"
                  style={{ opacity: Math.max(0, 1 - (aeonT - 9.6) / 1.0) * 0.75 }}
                />
              )}
              <div className="pointer-events-none absolute left-1/2 top-[18%] -translate-x-1/2 rounded-sm border-2 border-amber-400 bg-[#1a1204]/95 px-5 py-2.5 text-center shadow-[0_0_34px_rgba(251,191,36,0.85)]">
                <div className="text-[10px] font-black uppercase tracking-[0.26em] text-amber-300">
                  PROFESSOR CHRONO · DIVINE UPGRADE
                </div>
                <div className="mt-0.5 font-mono text-sm sm:text-base font-black text-amber-100">
                  GOD-KILLING CHRONO-CANNON &amp; BULLETS UNLOCKED!
                </div>
              </div>
            </>
          )}

          {/* STAGE 5 (13.0s .. 15.2s): DEMIGOD TRANSFORMATION & PORTAL SHATTER */}
          {aeonT >= 13.0 && (
            <>
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen blur-xl"
                style={{
                  left: `${anchors.portalPos.x}%`,
                  top: `${anchors.portalPos.y - 8}%`,
                  width: `${100 + (aeonT - 13.0) * 90}px`,
                  height: `${100 + (aeonT - 13.0) * 90}px`,
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(168,85,247,0.85) 45%, transparent 78%)',
                  opacity: Math.max(0, 1 - (aeonT - 13.0) / 1.6),
                }}
              />
              <div className="pointer-events-none absolute left-1/2 top-[20%] -translate-x-1/2 rounded-sm border-2 border-purple-400 bg-[#140720]/92 px-5 py-2 text-center shadow-[0_0_30px_rgba(168,85,247,0.8)]">
                <div className="text-[10px] font-black uppercase tracking-[0.24em] text-purple-300">
                  DEMIGOD FORM MANIFESTED · RIFT PORTAL SHATTERED!
                </div>
                <div className="mt-0.5 font-mono text-sm font-black text-amber-100">
                  AEON PARADOX ENTERS THE LABYRINTH!
                </div>
              </div>
            </>
          )}

          {/* Skip Button for Replays */}
          {onSkipAeonEvent && (
            <button
              type="button"
              onClick={onSkipAeonEvent}
              className="absolute right-3 top-3 z-[990] rounded-sm border border-amber-400/80 bg-[#0b1220]/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-950 transition"
            >
              Skip Cutscene →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
