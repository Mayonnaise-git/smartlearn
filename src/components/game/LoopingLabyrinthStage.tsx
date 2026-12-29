'use client';

import React, { useEffect } from 'react';
import { Shield, Skull, Sparkles } from 'lucide-react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { CannonOperatorAvatar } from '@/components/game/CannonOperatorAvatar';
import {
  IndividualChronoBarrier,
  SpinningRiftPortal,
} from '@/components/game/LoopingLabyrinthCutscenes';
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
const ADVANCED_BEACON_ORB = { x: 61.95, y: 24.4 } as const;
// Depth Z of the Central Beacon Tower: Upper Lane enemies (y=48.5..56.5 -> z=485..565) pass BEHIND it;
// Lower Lane enemies (y=76.5..85.0 -> z=765..850) march IN FRONT of it.
const ADVANCED_BEACON_DEPTH_Z = 605;

// Pixel-measured crystal gem bounds on bg-labyrinth-advanced.png (1024x288 object-covered into 1820x560)
// Glow is embedded strictly inside each crystal gem facet area (matching each stone pylon's exact size!)
const ADVANCED_PYLON_POSITIONS = [
  { x: 53.31, y: 55.35, w: 0.64, h: 4.55, tipY: 53.1, behindBeacon: false }, // Wave 2: Left Crystal Gem
  { x: 60.47, y: 63.0, w: 0.78, h: 5.55, tipY: 60.3, behindBeacon: false },  // Wave 3: Front-Center Crystal Gem
  { x: 70.83, y: 54.65, w: 0.70, h: 4.95, tipY: 52.2, behindBeacon: false }, // Wave 4: Right Crystal Gem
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
      urls.add(LABYRINTH_ASSETS.colossalAeonOverlay);
      urls.add(LABYRINTH_ASSETS.advancedCrater);
      urls.add(LABYRINTH_ASSETS.aeonDescent);
      urls.add(LABYRINTH_ASSETS.aeonDescentEyesLit);
      LABYRINTH_ASSETS.aeonShrinkFrames.forEach((u) => urls.add(u));
      urls.add(LABYRINTH_ASSETS.aeonCompressionOrb);
      LABYRINTH_ASSETS.aeonDeathFrames.forEach((u) => urls.add(u));
      urls.add(LABYRINTH_ASSETS.aeonTemporalSlash);
      urls.add(LABYRINTH_ASSETS.portalBroken);
      urls.add(LABYRINTH_ASSETS.portalVortexDisc);
      urls.add(LABYRINTH_ASSETS.portalShatterExplosion);
      urls.add(LABYRINTH_ASSETS.beaconSummonBeam);
      urls.add(LABYRINTH_ASSETS.beaconOrbAwakening);
      urls.add(LABYRINTH_ASSETS.beaconOrbFull);
      urls.add(LABYRINTH_ASSETS.pylonEnergyStream);
      urls.add(LABYRINTH_ASSETS.chronoRelicAura);
      urls.add(LABYRINTH_ASSETS.beaconOverlayIntact);
      urls.add(LABYRINTH_ASSETS.beaconOverlayCrater);
      urls.add(LABYRINTH_ASSETS.beaconOverlayEden);
      urls.add(LABYRINTH_ASSETS.godCannonIdle);
      urls.add(LABYRINTH_ASSETS.godCannonFire);
      urls.add(LABYRINTH_ASSETS.godCannonUpgrade);
      urls.add(LABYRINTH_ASSETS.cannonForgeTransforming);
      urls.add(LABYRINTH_ASSETS.godBullet);
      urls.add(LABYRINTH_ASSETS.godImpact);
      urls.add(LABYRINTH_ASSETS.chronoIncantation);
      urls.add(LABYRINTH_ASSETS.chronoCastBarrier);
      urls.add(LABYRINTH_ASSETS.chronoBracing);
      urls.add(LABYRINTH_ASSETS.barrierIntact);
      urls.add(LABYRINTH_ASSETS.barrierRelease);
      urls.add(LABYRINTH_ASSETS.timestopShockwave);
      urls.add(LABYRINTH_ASSETS.timestopGroundClock);
      urls.add(LABYRINTH_ASSETS.cosmicTeleportFlash);
      urls.add(LABYRINTH_ASSETS.skyRiftTear);
      urls.add(LABYRINTH_ASSETS.chronoPurgePillar);
      urls.add(LABYRINTH_ASSETS.chronoPurgeSigil);
      urls.add(LABYRINTH_ASSETS.groundImpactShockwave);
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

  // Dynamic Advanced Tier backdrop progression (24.5s unrushed movie-quality Wave 5 sequence):
  // Waves 1-4 -> bg-labyrinth-advanced.png
  // Colossal Aeon Arrival & Extended Time Stop (10.4s..20.2s) -> bg-labyrinth-advanced-aeon-arrival.png
  // Demigod Shrink-in-Place & Crater (20.2s+ or godCannonUnlocked) -> bg-labyrinth-advanced-crater.png
  const activeBackdrop = isAdvanced
    ? isAeonEvent && aeonT >= 10.4 && aeonT < 20.2
      ? LABYRINTH_ASSETS.advancedAeonArrival
      : (isAeonEvent && aeonT >= 20.2) || sim.godCannonUnlocked
        ? LABYRINTH_ASSETS.advancedCrater
        : tierCfg.bgActive
    : tierCfg.bgActive;

  const showGodCannon = sim.godCannonUnlocked || (isAeonEvent && aeonT >= 19.25);
  // Professor Chrono steps into the frozen world at 12.7s inside her intact Chrono Barrier — holds for a full 4.1s before unfreezing time!
  const showChronoSupport = sim.godCannonUnlocked || (isAeonEvent && aeonT >= 12.7);
  // Portal shatters at the EXACT moment teleporting Demigod Aeon impacts the portal pedestal (22.3s)!
  const showShatteredPortal = sim.portalShattered || (isAeonEvent && aeonT >= 22.3);
  const showCraterSmoke = isAdvanced && ((isAeonEvent && aeonT >= 20.2) || sim.godCannonUnlocked);
  const showDemigodManifest = isAdvanced && isAeonEvent && aeonT >= 22.4;

  // Smooth Expanding Inverted-Color Time Stop (11.2s..16.8s):
  // 11.2s..12.6s: Spherical inverted-color wave smoothly grows from Colossal Aeon (0% -> 150%) devouring the map!
  // 12.6s..16.8s: Entire map frozen in inverted colors (Adventurer freezes too! Only Colossal Aeon & shielded Chrono unaffected!)
  // 16.8s..17.3s: Inverted colors smoothly recede back to normal as Chrono releases her barrier!
  const easeSmooth = (x: number) => {
    const c = Math.max(0, Math.min(1, x));
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  };
  const timeStopExpandPct =
    isAdvanced && isAeonEvent && aeonT >= 11.2 && aeonT < 16.8
      ? aeonT < 12.6
        ? easeSmooth((aeonT - 11.2) / 1.4) * 150
        : 150
      : isAdvanced && isAeonEvent && aeonT >= 16.8 && aeonT < 17.25
        ? (1 - easeSmooth((aeonT - 16.8) / 0.45)) * 150
        : 0;
  const isTimeStopped = timeStopExpandPct > 1;
  const isMapFullyInverted = timeStopExpandPct >= 100;
  const timeStopFilter = isMapFullyInverted
    ? 'invert(1) hue-rotate(180deg) contrast(1.16) saturate(1.2)'
    : undefined;
  const chronoBarrierReleaseT =
    isAeonEvent && aeonT >= 16.7 && aeonT < 17.45 ? (aeonT - 16.7) / 0.75 : -1;
  const showChronoTimeStopBarrier =
    isAdvanced && isAeonEvent && aeonT >= 12.7 && aeonT < 16.85;

  // Pure smooth 60fps math interpolation for Hero step-back during cannon forge (17.8s..20.4s):
  const heroStepBackPct =
    isAeonEvent && aeonT >= 17.8 && aeonT < 19.65
      ? -4.8 * easeSmooth((aeonT - 17.8) / 0.55)
      : isAeonEvent && aeonT >= 19.65 && aeonT < 20.4
        ? -4.8 * (1 - easeSmooth((aeonT - 19.65) / 0.75))
        : 0;
  const heroRearmingCannon = isAeonEvent && aeonT >= 19.65 && aeonT < 20.8;
  const showUpgradeOrb = isAeonEvent && aeonT >= 18.2 && aeonT < 19.65;
  const showChronoEnemyWipe = isAeonEvent && aeonT >= 16.9 && aeonT < 18.2;

  // Satisfying squash-and-stretch physics on the Chrono-Cannon during the God-Killing transformation!
  let cannonScaleX = 1;
  let cannonScaleY = 1;
  if (isAeonEvent && aeonT >= 18.4 && aeonT < 19.25) {
    const sq = easeSmooth((aeonT - 18.4) / 0.85);
    cannonScaleX = 1 + sq * 0.12;
    cannonScaleY = 1 - sq * 0.12;
  } else if (isAeonEvent && aeonT >= 19.25 && aeonT < 19.85) {
    const pop = (aeonT - 19.25) / 0.6;
    const bounce = Math.sin(pop * Math.PI) * (1 - pop * 0.65);
    cannonScaleX = 1 - bounce * 0.1;
    cannonScaleY = 1 + bounce * 0.15;
  }
  const activeCannonX = anchors.cannonPos.x + (showGodCannon ? 1.15 : 0);
  const activeOperatorX = anchors.operatorPos.x + (showGodCannon ? -0.35 : 0) + heroStepBackPct;
  // Pylon charging starts on Wave 2:
  // Wave 1 = 0/4 (dormant), Wave 2 = 1/4, Wave 3 = 2/4, Wave 4 = 3/4, Wave 5 / Aeon Event = 4/4 (ready to summon Aeon!)
  const litPylonsCount = isAdvanced
    ? isAeonEvent || sim.godCannonUnlocked
      ? 4
      : Math.max(0, Math.min(4, sim.currentWaveNumber - 1))
    : 0;
  const isShowingEdenOnAdvanced =
    isAdvanced && isPurified && !(isAeonEvent && aeonT >= 10.4) && !sim.godCannonUnlocked;
  const activeBeaconOverlay = isAdvanced
    ? isAeonEvent && aeonT >= 10.4 && aeonT < 20.2
      ? null
      : isShowingEdenOnAdvanced
        ? LABYRINTH_ASSETS.beaconOverlayEden
        : (isAeonEvent && aeonT >= 20.2) || sim.godCannonUnlocked
          ? LABYRINTH_ASSETS.beaconOverlayCrater
          : LABYRINTH_ASSETS.beaconOverlayIntact
    : null;
  // Freeze animation clock dead still during Time Stop so the world visibly locks in place!
  const animClock = isMapFullyInverted ? 12.6 : isAeonEvent ? aeonT : sim.elapsedSec;
  const showBeaconPowerEffects =
    isAdvanced && !sim.godCannonUnlocked && !(isAeonEvent && aeonT >= 3.6);

  return (
    <div className="relative flex w-full items-center justify-center overflow-hidden bg-[#070c17] sm:h-[clamp(235px,45dvh,420px)]">
      {/* Subtle atmospheric edge backdrop behind the exact-aspect 1820:560 stage */}
      <img
        src={activeBackdrop}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden h-full w-full scale-105 object-cover opacity-30 blur-md sm:block"
      />
      <div
        className={`relative aspect-[1820/560] w-full sm:h-full sm:w-auto sm:max-w-full overflow-hidden bg-[#0a101d] select-none shadow-[0_0_28px_rgba(0,0,0,0.75)] transition-transform duration-75 ${
        screenShake || (isAeonEvent && ((aeonT >= 10.4 && aeonT < 11.0) || (aeonT >= 22.3 && aeonT < 22.85)))
          ? 'translate-x-1 -translate-y-0.5'
          : ''
      }`}
    >
      {/* Base Active Labyrinth Backdrop (normal colors) */}
      <img
        src={activeBackdrop}
        alt={tierCfg.realmLabel}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* SMOOTH EXPANDING INVERTED-COLOR TIME STOP LAYER:
          Grows smoothly as a circular wave from Colossal Aeon (0% -> 150%), visibly devouring the map in inverted colors! */}
      {isTimeStopped && (
        <img
          src={activeBackdrop}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{
            zIndex: 45,
            filter: 'invert(1) hue-rotate(180deg) contrast(1.16) saturate(1.2)',
            clipPath: `circle(${timeStopExpandPct}% at 52% 28%)`,
          }}
        />
      )}

      {/* COLOSSAL AEON LIVE LAYER (Time Stop ONLY — stays in 100% NORMAL un-inverted colors above the inverted map!) */}
      {isTimeStopped && (
        <img
          src={LABYRINTH_ASSETS.colossalAeonOverlay}
          alt="Colossal Aeon (Unaffected by Time Stop)"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{
            zIndex: 420,
            filter:
              'contrast(1.08) saturate(1.06) drop-shadow(0 6px 14px rgba(0,0,0,0.65)) drop-shadow(0 0 14px rgba(103,232,249,0.45))',
          }}
        />
      )}

      {/* Sunlit Eden Backdrop cross-fades in when purified (yields to Wave 5 Aeon Arrival/Crater on Advanced) */}
      <img
        src={tierCfg.bgEden}
        alt={`${tierCfg.realmLabel} (Purified Eden)`}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          isPurified && !(isAdvanced && ((isAeonEvent && aeonT >= 10.4) || sim.godCannonUnlocked))
            ? 'opacity-100'
            : 'opacity-0'
        }`}
      />

      {/* ADVANCED TIER CRATER: Natural, Sharpened Moving Smoke Plumes & Rising Ash over Aeon's Destruction Site */}
      {showCraterSmoke && (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ zIndex: 180 }}
        >
          {[
            { left: 53.5, top: 34, w: 'h-24 sm:h-28', speed: 0.14, phase: 0.0, drift: 14 },
            { left: 58.2, top: 31, w: 'h-28 sm:h-32', speed: 0.11, phase: 0.36, drift: -10 },
            { left: 62.5, top: 35, w: 'h-22 sm:h-26', speed: 0.16, phase: 0.68, drift: 12 },
          ].map((plume, idx) => {
            const cycle = (animClock * plume.speed + plume.phase) % 1;
            const riseY = -cycle * 44;
            const driftX = Math.sin(cycle * Math.PI * 1.4 + idx) * plume.drift;
            const opacity =
              cycle < 0.2
                ? (cycle / 0.2) * 0.52
                : Math.max(0, (1 - (cycle - 0.2) / 0.8) * 0.52);
            const scale = 0.78 + cycle * 0.55;
            return (
              <img
                key={`crater-smoke-${idx}`}
                src={LABYRINTH_ASSETS.vfxSmoke}
                alt=""
                className={`absolute ${plume.w} w-auto`}
                style={{
                  left: `${plume.left}%`,
                  top: `${plume.top}%`,
                  transform: `translate(calc(-50% + ${driftX}px), calc(-50% + ${riseY}px)) scale(${scale})`,
                  opacity,
                  filter: 'contrast(1.32) brightness(0.72) saturate(0.95) drop-shadow(0 6px 8px rgba(127,29,29,0.45))',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 68% 68% at 50% 52%, black 42%, transparent 100%)',
                  maskImage:
                    'radial-gradient(ellipse 68% 68% at 50% 52%, black 42%, transparent 100%)',
                }}
              />
            );
          })}
          {/* Crisp rising hot ash & ember pixels drifting upward out of the crater */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const p = (animClock * (0.22 + (i % 3) * 0.06) + i * 0.17) % 1;
            const xPct = 51 + ((i * 2.1) % 13) + Math.sin(animClock * 1.8 + i) * 0.6;
            const yPct = 41 - p * 26;
            const op = Math.sin(p * Math.PI) * 0.88;
            return (
              <span
                key={`crater-ash-${i}`}
                className="absolute"
                style={{
                  left: `${xPct}%`,
                  top: `${yPct}%`,
                  width: i % 3 === 0 ? '3px' : '2px',
                  height: i % 3 === 0 ? '3px' : '2px',
                  backgroundColor: i % 2 === 0 ? '#fb923c' : '#cbd5e1',
                  opacity: op,
                  boxShadow: i % 2 === 0 ? '0 0 4px #f97316' : '0 0 2px #0f172a',
                  imageRendering: 'pixelated',
                }}
              />
            );
          })}
        </div>
      )}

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

      {/* ADVANCED TIER: Hidden 4th Rear Pylon Flowing Energy Stream Rising BEHIND the Beacon (Wave 5) */}
      {showBeaconPowerEffects && litPylonsCount >= 4 && (() => {
        const rear = ADVANCED_PYLON_POSITIONS[3];
        const dx = (ADVANCED_BEACON_ORB.x - rear.x) * 18.2;
        const dy = (ADVANCED_BEACON_ORB.y - rear.tipY) * 5.6;
        const lenPctW = Math.sqrt(dx * dx + dy * dy) / 18.2;
        const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: ADVANCED_BEACON_DEPTH_Z - 15 }}
          >
            <div
              className="absolute origin-left mix-blend-screen"
              style={{
                left: `${rear.x}%`,
                top: `${rear.tipY}%`,
                width: `${lenPctW}%`,
                height: '26px',
                transform: `translateY(-50%) rotate(${angleDeg}deg)`,
                backgroundImage: `url(${LABYRINTH_ASSETS.pylonEnergyStream})`,
                backgroundRepeat: 'repeat-x',
                backgroundSize: 'auto 100%',
                backgroundPosition: `${animClock * 115}px center`,
                opacity: 0.85,
                WebkitMaskImage:
                  'linear-gradient(to bottom, transparent 0%, black 24%, black 76%, transparent 100%)',
                maskImage:
                  'linear-gradient(to bottom, transparent 0%, black 24%, black 76%, transparent 100%)',
                filter: 'contrast(1.18) saturate(1.2)',
              }}
            />
          </div>
        );
      })()}

      {/* ADVANCED TIER: Continuously Flowing Pixel-Art Pylon Energy Streams + Seamlessly Embedded Beacon Orbs (Waves 2 -> 5) */}
      {showBeaconPowerEffects && litPylonsCount > 0 && (() => {
        const chargeRatio = litPylonsCount / 4; // 0.25 -> 0.50 -> 0.75 -> 1.00
        const fullBlend = litPylonsCount >= 4 ? 1 : litPylonsCount === 3 ? 0.45 : 0;
        return (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: ADVANCED_BEACON_DEPTH_Z + 25 }}
          >
            {/* Continuously Flowing Pixel-Art Arcane Energy Streams surging smoothly from each crystal gem into the Beacon Orb */}
            {ADVANCED_PYLON_POSITIONS.slice(0, Math.min(3, litPylonsCount)).map((py, idx) => {
              const dx = (ADVANCED_BEACON_ORB.x - py.x) * 18.2;
              const dy = (ADVANCED_BEACON_ORB.y - py.tipY) * 5.6;
              const lenPctW = Math.sqrt(dx * dx + dy * dy) / 18.2;
              const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
              return (
                <div
                  key={`pylon-stream-${idx}`}
                  className="pointer-events-none absolute origin-left mix-blend-screen transition-opacity duration-700"
                  style={{
                    left: `${py.x}%`,
                    top: `${py.tipY}%`,
                    width: `${lenPctW}%`,
                    height: '24px',
                    transform: `translateY(-50%) rotate(${angleDeg}deg)`,
                    backgroundImage: `url(${LABYRINTH_ASSETS.pylonEnergyStream})`,
                    backgroundRepeat: 'repeat-x',
                    backgroundSize: 'auto 100%',
                    backgroundPosition: `${animClock * 115 + idx * 38}px center`,
                    opacity: 0.9,
                    WebkitMaskImage:
                      'linear-gradient(to bottom, transparent 0%, black 24%, black 76%, transparent 100%)',
                    maskImage:
                      'linear-gradient(to bottom, transparent 0%, black 24%, black 76%, transparent 100%)',
                    filter: 'contrast(1.18) saturate(1.2)',
                  }}
                />
              );
            })}

            {/* Steady, Razor-Sharp Crystal Gem-Only Illumination (NO beating/pulsing!) */}
            {ADVANCED_PYLON_POSITIONS.slice(0, Math.min(3, litPylonsCount)).map((py, idx) => (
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
                <div
                  className="h-full w-full mix-blend-screen"
                  style={{
                    clipPath: 'polygon(50% 0%, 100% 28%, 94% 100%, 6% 100%, 0% 28%)',
                    background:
                      'linear-gradient(to top, rgba(14,165,233,0.8) 0%, rgba(125,211,252,0.95) 55%, rgba(255,255,255,1) 100%)',
                    filter: 'drop-shadow(0 0 4px rgba(56,189,248,0.9))',
                  }}
                />
                <div
                  className="absolute left-1/2 top-[16%] h-[70%] w-[1.5px] -translate-x-1/2 bg-white/95"
                  style={{ boxShadow: '0 0 3px rgba(186,230,253,0.95)' }}
                />
              </div>
            ))}

            {/* Seamlessly Embedded Beacon Armillary Core (radially feathered so ZERO dark corners ever cut over the sky/moon!) */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-1000"
              style={{ left: `${ADVANCED_BEACON_ORB.x}%`, top: `${ADVANCED_BEACON_ORB.y}%` }}
            >
              <img
                src={LABYRINTH_ASSETS.beaconOrbAwakening}
                alt="Beacon Awakening"
                className="pointer-events-none mix-blend-screen transition-all duration-1000"
                style={{
                  width: `${44 + litPylonsCount * 9}px`,
                  height: 'auto',
                  opacity: (0.52 + chargeRatio * 0.34) * (1 - fullBlend * 0.55),
                  transform: `rotate(${animClock * 18}deg)`,
                  WebkitMaskImage:
                    'radial-gradient(circle at center, black 34%, rgba(0,0,0,0.45) 54%, transparent 70%)',
                  maskImage:
                    'radial-gradient(circle at center, black 34%, rgba(0,0,0,0.45) 54%, transparent 70%)',
                  filter: 'contrast(1.16) saturate(1.15)',
                }}
              />
              {fullBlend > 0 && (
                <img
                  src={LABYRINTH_ASSETS.beaconOrbFull}
                  alt="Beacon Full Charge"
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 mix-blend-screen transition-all duration-1000"
                  style={{
                    width: `${60 + litPylonsCount * 8}px`,
                    height: 'auto',
                    opacity: fullBlend * 0.86,
                    transform: `translate(-50%, -50%) rotate(${-animClock * 22}deg)`,
                    WebkitMaskImage:
                      'radial-gradient(circle at center, black 36%, rgba(0,0,0,0.45) 56%, transparent 72%)',
                    maskImage:
                      'radial-gradient(circle at center, black 36%, rgba(0,0,0,0.45) 56%, transparent 72%)',
                    filter: 'contrast(1.18) saturate(1.18)',
                  }}
                />
              )}
            </div>
          </div>
        );
      })()}

      {/* Top-Left Sleek Semi-Transparent Caption Box (compact ratio so the Watchtower Cannon never overlaps it!) */}
      <div className="pointer-events-none absolute left-2 top-1.5 z-40 flex max-w-[28%] flex-col gap-1">
        <div className="rounded-sm border border-slate-500/45 bg-[#070d18]/55 px-2 py-1 shadow-md backdrop-blur-[2px]">
          <div className="truncate text-[8.5px] font-black uppercase tracking-wider text-amber-300/95">
            {speaker}
          </div>
          <p className="mt-0.5 line-clamp-2 text-[9px] italic leading-tight text-amber-100/90">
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
            filter: timeStopFilter,
          }}
        >
          {/* Real Broken Portal grounded directly onto the stone pedestal with ambient shadow + dying sparks */}
          <div className="relative flex flex-col items-center">
            <div
              className="pointer-events-none absolute bottom-0 left-1/2 h-3.5 w-24 -translate-x-1/2 rounded-full bg-black/80 blur-[2.5px]"
              aria-hidden="true"
            />
            <img
              src={LABYRINTH_ASSETS.portalBroken}
              alt="Shattered Chrono-Rift Portal"
              className="relative z-10 h-24 sm:h-28 w-auto"
              style={{
                filter:
                  'contrast(1.12) brightness(0.92) saturate(0.94) drop-shadow(0 5px 8px rgba(0,0,0,0.9))',
              }}
            />
            {/* Subtle dying purple/cyan sparks drifting gently from the fractured ring */}
            <svg
              viewBox="0 0 120 120"
              className="pointer-events-none absolute inset-0 h-full w-full mix-blend-screen"
            >
              {[0, 1, 2, 3, 4].map((i) => {
                const p = (animClock * (0.34 + i * 0.07) + i * 0.21) % 1;
                const sx = 34 + i * 13 + Math.sin(animClock * 2.1 + i) * 4;
                const sy = 88 - p * 38;
                const op = Math.sin(p * Math.PI) * 0.78;
                return (
                  <circle
                    key={`broken-sp-${i}`}
                    cx={sx}
                    cy={sy}
                    r={i % 2 === 0 ? 1.8 : 1.3}
                    fill={i % 2 === 0 ? '#c084fc' : '#67e8f9'}
                    opacity={op}
                  />
                );
              })}
            </svg>
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{
            left: `${anchors.portalPos.x}%`,
            top: `${anchors.portalPos.y}%`,
            zIndex: Math.round(anchors.portalPos.y * 10),
            filter: timeStopFilter,
          }}
        >
          <SpinningRiftPortal
            t={animClock}
            sizeClass="h-24 sm:h-28"
            outwardIntensity={0.92}
          />
        </div>
      )}

      {/* ADVANCED WAVE 5: Professor Chrono (UNAFFECTED by Time Stop — appears inside her intact spherical Chrono Barrier, then releases it when Time Stop breaks!) */}
      {showChronoSupport && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{
            left: `${anchors.operatorPos.x - 5.2}%`,
            top: `${anchors.operatorPos.y + 0.3}%`,
            zIndex: isTimeStopped ? 985 : Math.round(anchors.operatorPos.y * 10) + 1,
          }}
        >
          {!isAeonEvent && (
            <div className="mb-1 whitespace-nowrap rounded-sm border border-amber-300/85 bg-[#081320]/92 px-1.5 py-0.5 text-[8px] font-black text-amber-200 shadow-md">
              {CHRONO_CHEER_LINES[Math.floor(sim.elapsedSec / 4.5) % CHRONO_CHEER_LINES.length]}
            </div>
          )}
          <div className="relative flex flex-col items-center">
            <div className="absolute -bottom-0.5 left-1/2 h-1.5 w-9 -translate-x-1/2 rounded-full bg-black/70 blur-[2px]" />
            <img
              src={
                isAeonEvent && aeonT < 16.8
                  ? LABYRINTH_ASSETS.chronoBracing
                  : isAeonEvent && aeonT < 18.2
                    ? LABYRINTH_ASSETS.chronoCastBarrier
                    : isAeonEvent && aeonT < 19.8
                      ? LABYRINTH_ASSETS.chronoIncantation
                      : LABYRINTH_ASSETS.masterChrono
              }
              alt="Professor Chrono Supporting"
              className="relative z-10 h-13 sm:h-[58px] w-auto origin-bottom drop-shadow-[0_0_8px_rgba(250,204,21,0.55)]"
            />
            {/* Real pixel-art intact spherical Chrono Barrier (and dissolving release sprite when Time Stop ends!) */}
            {(showChronoTimeStopBarrier || chronoBarrierReleaseT >= 0) && (
              <IndividualChronoBarrier
                t={aeonT}
                phaseOffset={0.4}
                sizeClass="h-18 w-18 sm:h-20 sm:w-20"
                appearProgress={Math.min(1, (aeonT - 12.7) / 0.45)}
                releaseProgress={chronoBarrierReleaseT}
              />
            )}
          </div>
        </div>
      )}

      {/* Left Watchtower Rooftop: Cannon Operator Avatar — stands BEHIND the cannon when manning/firing, and steps IN FRONT of the cannon when reloading or whacking a 2.5s jam! */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
        style={{
          left: `${activeOperatorX}%`,
          top: `${anchors.operatorPos.y}%`,
          zIndex:
            sim.cannonJamTimerSec > 0 || reserveReloadActive || heroRearmingCannon || sim.operatorState === 'reloading'
              ? Math.round(anchors.cannonPos.y * 10) + 12
              : Math.round(anchors.cannonPos.y * 10) - 2,
          transform: isFleeing
            ? 'translate(-260%, -100%) scaleX(-1)'
            : sim.cannonJamTimerSec > 0 || reserveReloadActive || heroRearmingCannon || sim.operatorState === 'reloading'
              ? 'translate(calc(-50% + 10px), -100%)'
              : 'translate(-50%, -100%)',
          opacity: isFleeing ? 0 : 1,
          transition: isFleeing
            ? 'transform 700ms ease-in, opacity 700ms ease-in'
            : 'transform 240ms ease-out',
          filter: isTimeStopped
            ? timeStopFilter
            : showGodCannon
              ? 'drop-shadow(0 0 6px rgba(253,224,71,0.55))'
              : undefined,
        }}
      >
        <CannonOperatorAvatar
          config={characterConfig}
          state={
            reserveReloadActive || heroRearmingCannon
              ? 'reloading'
              : showUpgradeOrb
                ? 'idle'
                : sim.operatorState
          }
          isJammed={sim.cannonJamTimerSec > 0}
          cannonMode={sim.cannonMode}
          frozen={isMapFullyInverted}
          className="h-15 sm:h-[66px] w-auto"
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

      {/* Left Watchtower Rooftop: Grounded Chrono-Cannon / Upgraded God-Killing Cannon (squash-and-stretch forge + recoil + Time Stop inversion) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full origin-bottom"
        style={{
          left: `${activeCannonX}%`,
          top: `${anchors.cannonPos.y}%`,
          zIndex: Math.round(anchors.cannonPos.y * 10) + 2,
          filter: timeStopFilter,
          transform: `translate(${isCannonFiring ? '-58%' : '-50%'}, -100%) scale(${
            isCannonFiring ? cannonScaleX * 0.93 : cannonScaleX
          }, ${isCannonFiring ? cannonScaleY * 1.07 : cannonScaleY}) rotate(${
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
              isAeonEvent && aeonT >= 18.65 && aeonT < 19.25
                ? LABYRINTH_ASSETS.cannonForgeTransforming
                : showGodCannon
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
                ? 'h-14 sm:h-[74px] drop-shadow-[0_0_12px_rgba(250,204,21,0.8)]'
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

        // Resolve active sprite frame from multi-frame animation sheet (plus Demigod Aeon's 3-frame death sequence!)
        let activeSprite = enemy.spec.sprite;
        if (isDying && enemy.spec.id === 'aeon_paradox') {
          const deathProgress = 1 - Math.max(0, enemy.deathTimerSec / 0.45);
          const dIdx = Math.min(2, Math.floor(deathProgress * 3));
          activeSprite = LABYRINTH_ASSETS.aeonDeathFrames[dIdx];
        } else if (frames) {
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
        // During Wave 5 Professor Chrono's purge (16.9s..18.2s), remaining regular enemies visibly dissolve!
        const chronoWipeProgress =
          !isBoss && isAeonEvent && aeonT >= 17.05
            ? Math.min(1, (aeonT - 17.05) / 0.85)
            : 0;
        if (!isBoss && isAeonEvent && aeonT >= 18.0) return null;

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
              opacity: isDying
                ? Math.max(0, enemy.deathTimerSec / 0.45)
                : Math.max(0, 1 - chronoWipeProgress),
              filter: timeStopFilter,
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

            {/* Natural Ground-Contact Shadow (Pure SVG Ellipse — ZERO rectangular box under bosses!) */}
            <div className="relative flex h-full items-end justify-center">
              <svg
                viewBox="0 0 180 44"
                className="pointer-events-none absolute bottom-[-5px] left-1/2 -translate-x-1/2"
                style={{
                  width: `${enemy.combat.shadowWidthPx + (isBoss ? 22 : 6)}px`,
                  height: isBoss ? '26px' : '10px',
                  transform: `translateX(-50%) scale(${shadowScale})`,
                }}
              >
                <defs>
                  <radialGradient id={`ground-shadow-${enemy.uid}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#000000" stopOpacity={isBoss ? '0.78' : '0.68'} />
                    <stop offset="65%" stopColor={isBoss ? '#3b0764' : '#000000'} stopOpacity={isBoss ? '0.32' : '0.25'} />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <ellipse cx="90" cy="22" rx="84" ry="18" fill={`url(#ground-shadow-${enemy.uid})`} />
              </svg>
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
                {/* Demigod Aeon's Signature Temporal Crescent Slash VFX when striking the Bastion Gate! */}
                {isAttacking && enemy.spec.id === 'aeon_paradox' && (
                  <img
                    src={LABYRINTH_ASSETS.aeonTemporalSlash}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-[46%] top-[18%] z-30 h-[62%] w-auto mix-blend-screen"
                    style={{
                      filter: 'drop-shadow(0 0 12px rgba(103,232,249,0.95))',
                    }}
                  />
                )}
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
      {/* ── ADVANCED TIER WAVE 5 FULL 22.5s MOVIE-QUALITY AEON PARADOX SEQUENCE ── */}
      {isAeonEvent && (
        <div className="absolute inset-0 z-[980] overflow-hidden">
          {/* STAGE 1 (0.0s .. 3.6s): EMBEDDED BEACON SUMMON BEAM SHOOTING TO THE TOP OF THE SCREEN + TIMED DOOM CAPTION */}
          {aeonT < 3.6 && (() => {
            const beamReveal = easeSmooth(Math.min(1, aeonT / 0.65));
            const captionOp =
              aeonT < 0.45
                ? 0
                : aeonT < 0.9
                  ? (aeonT - 0.45) / 0.45
                  : aeonT > 3.15
                    ? Math.max(0, (3.6 - aeonT) / 0.45)
                    : 1;
            return (
              <>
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
                    }}
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    boxShadow: 'inset 0 0 90px 28px rgba(220,38,38,0.72)',
                    opacity: 0.45 + Math.abs(Math.sin(aeonT * 3.8)) * 0.4,
                  }}
                />
                <div
                  className="pointer-events-none absolute left-[32%] top-[22%] -translate-x-1/2 rounded-sm border-2 border-rose-500 bg-rose-950/92 px-5 py-2 text-center shadow-[0_0_40px_rgba(244,63,94,0.85)]"
                  style={{ opacity: captionOp }}
                >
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

          {/* STAGE 2A (3.6s .. 5.8s): THRILLING COSMIC TEASER INTRODUCTION BEFORE REVEALING AEON'S FULL BODY! */}
          {aeonT >= 3.6 && aeonT < 5.8 && (() => {
            const introT = (aeonT - 3.6) / 2.2; // 0..1
            const riftReveal = easeSmooth(Math.min(1, introT / 0.65));
            const fadeOut = introT > 0.82 ? Math.max(0, (1 - introT) / 0.18) : 1;
            return (
              <div className="absolute inset-0 overflow-hidden bg-[#04020a]">
                {/* Deep cosmic starfield aura */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 48%, rgba(88,28,135,0.42) 0%, rgba(15,23,42,0.75) 52%, #030108 100%)',
                  }}
                />
                {/* Feathered Sky Rift tearing open smoothly from center outward (embedded cleanly, zero box edge!) */}
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  style={{
                    opacity: riftReveal * fadeOut,
                    transform: `scale(${0.55 + riftReveal * 0.52})`,
                  }}
                >
                  <img
                    src={LABYRINTH_ASSETS.skyRiftTear}
                    alt="Heavens Tearing Open"
                    className="h-[88%] w-auto mix-blend-screen"
                    style={{
                      WebkitMaskImage:
                        'radial-gradient(ellipse 68% 72% at 50% 50%, black 46%, transparent 100%)',
                      maskImage:
                        'radial-gradient(ellipse 68% 72% at 50% 50%, black 46%, transparent 100%)',
                      filter: 'contrast(1.15) saturate(1.2)',
                    }}
                  />
                </div>
                {/* Dramatic Movie Title Teaser */}
                <div
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
                  style={{ opacity: Math.sin(introT * Math.PI) }}
                >
                  <span className="text-[10px] font-black uppercase tracking-[0.38em] text-cyan-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.9)]">
                    BEYOND THE INFINITE LOOP...
                  </span>
                  <h3 className="mt-2 font-mono text-lg sm:text-2xl font-black uppercase tracking-[0.18em] text-amber-100 drop-shadow-[0_4px_24px_rgba(168,85,247,0.95)]">
                    SOMETHING ANCIENT HAS HEARD THE BEACON
                  </h3>
                </div>
              </div>
            );
          })()}

          {/* STAGE 2B (5.8s .. 10.4s): MOVIE-QUALITY AEON FULL BODY REVEAL -> SMOOTH EYE IGNITION -> COSMIC WARP! */}
          {aeonT >= 5.8 && aeonT < 10.4 && (() => {
            const localT = aeonT - 5.8; // 0.0 .. 4.6s
            const revealOp = easeSmooth(Math.min(1, localT / 0.85));
            const eyeGlowIntensity =
              localT < 1.35
                ? 0
                : localT < 2.25
                  ? (localT - 1.35) / 0.9
                  : localT < 3.25
                    ? 1
                    : Math.max(0, 1 - (localT - 3.25) / 0.45);
            const warpT = localT < 3.1 ? 0 : Math.min(1, (localT - 3.1) / 0.85);
            const easedWarp = easeSmooth(warpT);
            const aeonVisibleOpacity = revealOp * Math.max(0, 1 - easedWarp);
            const pillarT = localT >= 3.25 && localT < 4.1 ? (localT - 3.25) / 0.85 : -1;
            const isHeIsHere = localT >= 3.85;
            const subtleZoom = 1 + Math.min(1, localT / 3.1) * 0.06;

            return (
              <div className="absolute inset-0 overflow-hidden bg-[#04020a]">
                <img
                  src={LABYRINTH_ASSETS.aeonDescent}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-xl"
                  style={{
                    objectPosition: '50% 18%',
                    opacity: 0.48 * aeonVisibleOpacity,
                    filter: 'brightness(0.45) saturate(1.3)',
                  }}
                />

                {aeonVisibleOpacity > 0.01 && (
                  <div
                    className="absolute inset-y-0 left-1/2 w-[56%] min-w-[300px] max-w-[540px] -translate-x-1/2 overflow-hidden"
                    style={{
                      opacity: aeonVisibleOpacity,
                      WebkitMaskImage:
                        'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%)',
                      maskImage:
                        'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%)',
                    }}
                  >
                    <div
                      className="relative w-full origin-top"
                      style={{
                        transform: `translateY(${-easedWarp * 10}%) scale(${subtleZoom + easedWarp * 0.06})`,
                        filter:
                          easedWarp > 0.1
                            ? `brightness(${1 + easedWarp * 1.25})`
                            : undefined,
                      }}
                    >
                      <img
                        src={LABYRINTH_ASSETS.aeonDescent}
                        alt="Aeon Paradox Descending from the Galaxies"
                        className="block h-auto w-full"
                        style={{ filter: 'contrast(1.1) saturate(1.16)' }}
                      />
                      {eyeGlowIntensity > 0.01 && (
                        <img
                          src={LABYRINTH_ASSETS.aeonDescentEyesLit}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 block h-auto w-full"
                          style={{
                            opacity: easeSmooth(eyeGlowIntensity),
                            filter: 'contrast(1.1) saturate(1.18)',
                          }}
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Feathered, Elastic Squash-and-Stretch Cosmic Teleport Pillar collapsing Aeon out of the heavens */}
                {pillarT >= 0 && (() => {
                  const pSin = Math.sin(pillarT * Math.PI);
                  return (
                    <img
                      src={LABYRINTH_ASSETS.cosmicTeleportFlash}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 h-[108%] w-auto -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                      style={{
                        opacity: pSin * 0.95,
                        transform: `translate(-50%, -50%) scale(${0.35 + pSin * 0.85}, ${0.85 + pSin * 0.22})`,
                        WebkitMaskImage:
                          'radial-gradient(ellipse 66% 78% at 50% 50%, black 42%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 66% 78% at 50% 50%, black 42%, transparent 100%)',
                      }}
                    />
                  );
                })()}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07040e]/85 via-transparent to-[#07040e]/45" />
                <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center text-center">
                  <span className="rounded-sm border border-purple-400/80 bg-purple-950/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.28em] text-purple-200">
                    {localT < 1.35
                      ? 'CELESTIAL ENTITY · AEON PARADOX'
                      : localT < 3.1
                        ? 'GAZE OF THE ETERNAL PARADOX'
                        : isHeIsHere
                          ? 'SPACE-TIME FRACTURE IMMINENT'
                          : 'WARPING TOWARD THE BLIGHT RING'}
                  </span>
                  <h3 className="mt-1 font-mono text-xl sm:text-3xl font-black uppercase tracking-wider text-amber-100 drop-shadow-[0_0_24px_rgba(168,85,247,0.95)]">
                    {isHeIsHere ? 'HE IS HERE.' : 'AEON PARADOX DESCENDS'}
                  </h3>
                </div>
              </div>
            );
          })()}

          {/* STAGE 3 (10.4s .. 16.8s): COLOSSAL AEON ARRIVES -> EXPANDING INVERTED TIME STOP -> EXTENDED 4.1s SHIELDED CHRONO STANDOFF! */}
          {aeonT >= 10.4 && aeonT < 16.8 && (
            <>
              {aeonT < 10.95 && (
                <div
                  className="pointer-events-none absolute inset-0 bg-white mix-blend-screen"
                  style={{ opacity: Math.max(0, 1 - (aeonT - 10.4) / 0.55) * 0.7 }}
                />
              )}
              {aeonT >= 11.2 && aeonT < 12.65 && (() => {
                const swT = (aeonT - 11.2) / 1.45;
                return (
                  <img
                    src={LABYRINTH_ASSETS.timestopShockwave}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[52%] top-[28%] h-72 w-auto -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                    style={{
                      opacity: Math.sin(swT * Math.PI) * 0.92,
                      transform: `translate(-50%, -50%) scale(${0.25 + easeSmooth(swT) * 3.4}) rotate(${swT * 42}deg)`,
                      WebkitMaskImage:
                        'radial-gradient(circle at center, black 55%, transparent 100%)',
                      maskImage:
                        'radial-gradient(circle at center, black 55%, transparent 100%)',
                    }}
                  />
                );
              })()}
              {aeonT >= 11.8 && (
                <img
                  src={LABYRINTH_ASSETS.timestopGroundClock}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[58%] top-[68%] h-40 sm:h-48 w-auto -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                  style={{
                    opacity: Math.min(0.48, ((aeonT - 11.8) / 0.65) * 0.48),
                    WebkitMaskImage:
                      'radial-gradient(ellipse 68% 64% at 50% 50%, black 46%, transparent 100%)',
                    maskImage:
                      'radial-gradient(ellipse 68% 64% at 50% 50%, black 46%, transparent 100%)',
                  }}
                />
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-3.5 flex justify-center">
                <div className="rounded-sm border-2 border-cyan-400/90 bg-[#061826]/90 px-5 py-2 text-center shadow-[0_0_32px_rgba(56,189,248,0.75)]">
                  <div className="text-[10px] font-black uppercase tracking-[0.26em] text-cyan-300">
                    {aeonT < 11.2
                      ? 'COLOSSAL AEON PARADOX · ARRIVAL'
                      : aeonT < 12.7
                        ? 'TEMPORAL STASIS · TIME STOPPED!'
                        : aeonT < 14.9
                          ? 'PROFESSOR CHRONO · BARRIER RESISTING TIME STOP!'
                          : 'PROFESSOR CHRONO · SHATTERING TEMPORAL STASIS...'}
                  </div>
                  <div className="mt-0.5 font-mono text-sm sm:text-base font-black text-white">
                    {aeonT < 12.7
                      ? '“TIME ITSELF BOWS TO MY INFINITE LOOP!”'
                      : aeonT < 14.9
                        ? '“My Chrono Barrier holds—I won’t let you freeze our Champion!”'
                        : '“Break the stasis! Return time to the Blight Ring!”'}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* STAGE 4 (16.8s .. 20.4s): BARRIER RELEASE -> CHRONO PURGE -> HERO STEPS BACK -> GOD-KILLING CANNON FORGE -> HERO RE-ARMS */}
          {aeonT >= 16.8 && aeonT < 20.4 && (
            <>
              {showChronoEnemyWipe && (
                <>
                  {sim.enemies
                    .filter((e) => !e.spec.isBoss && e.state !== 'dead')
                    .map((enemy) => {
                      const purgeT = Math.max(0, Math.min(1, (aeonT - 16.9) / 1.25));
                      const op = Math.sin(purgeT * Math.PI);
                      return (
                        <React.Fragment key={`chrono-purge-${enemy.uid}`}>
                          <img
                            src={LABYRINTH_ASSETS.chronoPurgeSigil}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute h-14 sm:h-16 w-auto -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                            style={{
                              left: `${enemy.pos.x}%`,
                              top: `${enemy.pos.y}%`,
                              opacity: op * 0.92,
                              transform: `translate(-50%, -50%) scale(${0.7 + purgeT * 0.4})`,
                            }}
                          />
                          <img
                            src={LABYRINTH_ASSETS.chronoPurgePillar}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute w-auto -translate-x-1/2 mix-blend-screen"
                            style={{
                              left: `${enemy.pos.x}%`,
                              bottom: `${100 - enemy.pos.y - 2}%`,
                              height: `${Math.min(100, enemy.pos.y + 8)}%`,
                              opacity: op,
                              transform: `translateX(-50%) scaleX(${0.65 + op * 0.4})`,
                            }}
                          />
                        </React.Fragment>
                      );
                    })}
                </>
              )}

              {showUpgradeOrb && (() => {
                const uT = Math.min(1, (aeonT - 18.2) / 1.45);
                const orbScale =
                  uT < 0.72
                    ? 0.45 + (uT / 0.72) * 0.65
                    : 1.1 - ((uT - 0.72) / 0.28) * 0.5;
                const orbOpacity =
                  uT < 0.15
                    ? uT / 0.15
                    : uT > 0.82
                      ? Math.max(0, (1 - uT) / 0.18)
                      : 1;
                const forgeFlash =
                  aeonT >= 19.1 && aeonT < 19.65
                    ? Math.sin(((aeonT - 19.1) / 0.55) * Math.PI)
                    : 0;
                return (
                  <>
                    <svg
                      viewBox="0 0 120 40"
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                      style={{
                        left: `${activeCannonX}%`,
                        top: `${anchors.cannonPos.y - 1}%`,
                        width: '88px',
                        opacity: orbOpacity * 0.8,
                      }}
                    >
                      <ellipse
                        cx="60"
                        cy="20"
                        rx="46"
                        ry="10"
                        fill="rgba(253,224,71,0.28)"
                        stroke="#fef08a"
                        strokeWidth="1.5"
                      />
                    </svg>
                    <div
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      style={{
                        left: `${activeCannonX}%`,
                        top: `${anchors.cannonPos.y - 8}%`,
                        opacity: orbOpacity,
                        transform: `translate(-50%, -50%) scale(${orbScale})`,
                      }}
                    >
                      <img
                        src={LABYRINTH_ASSETS.godCannonUpgrade}
                        alt="God-Killing Cannon Upgrade"
                        className="h-24 sm:h-28 w-auto"
                        style={{
                          transform: `rotate(${uT * 220}deg)`,
                          filter:
                            'contrast(1.18) saturate(1.16) drop-shadow(0 0 14px rgba(250,204,21,0.95))',
                        }}
                      />
                    </div>
                    {forgeFlash > 0 && (
                      <div
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen blur-md"
                        style={{
                          left: `${activeCannonX}%`,
                          top: `${anchors.cannonPos.y - 7}%`,
                          width: '120px',
                          height: '120px',
                          opacity: forgeFlash * 0.92,
                          background:
                            'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(253,224,71,0.9) 42%, transparent 78%)',
                        }}
                      />
                    )}
                  </>
                );
              })()}

              <div className="pointer-events-none absolute left-1/2 top-[15%] -translate-x-1/2 rounded-sm border-2 border-amber-400 bg-[#1a1204]/92 px-5 py-2 text-center shadow-[0_0_34px_rgba(251,191,36,0.8)]">
                <div className="text-[10px] font-black uppercase tracking-[0.26em] text-amber-300">
                  {aeonT < 18.2
                    ? 'PROFESSOR CHRONO · HORDE PURGED!'
                    : aeonT < 19.65
                      ? 'PROFESSOR CHRONO · FORGING DIVINE ARTILLERY'
                      : 'CHAMPION RE-ARMING GOD-KILLING CANNON!'}
                </div>
                <div className="mt-0.5 font-mono text-sm sm:text-base font-black text-amber-100">
                  {aeonT < 18.2
                    ? 'TIME UNLOCKED — REMAINING MONSTERS WIPED!'
                    : 'GOD-KILLING CHRONO-CANNON & BULLETS UNLOCKED!'}
                </div>
              </div>
            </>
          )}

          {/* STAGE 5 (20.2s .. 24.5s): SMOOTH CROSSFADED SHRINK-IN-PLACE -> TELEPORT -> SHATTER PORTAL -> DEMIGOD LANDS! */}
          {aeonT >= 20.2 && (() => {
            const shrinkLocal = aeonT - 20.2;
            const showShrinkInPlace = aeonT >= 20.2 && aeonT < 22.15;
            const w0 = Math.max(0, 1 - Math.abs(shrinkLocal - 0.25) / 0.42);
            const w1 = Math.max(0, 1 - Math.abs(shrinkLocal - 0.72) / 0.44);
            const w2 = Math.max(0, 1 - Math.abs(shrinkLocal - 1.2) / 0.44);
            const w3 = Math.max(0, Math.min(1, (shrinkLocal - 1.35) / 0.35)) * (shrinkLocal > 1.78 ? Math.max(0, (2.05 - shrinkLocal) / 0.27) : 1);
            const shrinkScale = 1.0 - easeSmooth(Math.min(1, shrinkLocal / 1.85)) * 0.76;

            const departFlashT = aeonT >= 21.85 && aeonT < 22.55 ? (aeonT - 21.85) / 0.7 : -1;
            const impactT = aeonT >= 22.3 ? Math.min(1, (aeonT - 22.3) / 1.05) : -1;
            const manifestT = showDemigodManifest ? Math.min(1, (aeonT - 22.4) / 0.85) : 0;
            const manifestEase = easeSmooth(manifestT);
            const landBounce =
              manifestT > 0 && manifestT < 1
                ? Math.sin(manifestT * Math.PI) * 0.12
                : 0;

            return (
              <>
                {showShrinkInPlace && (
                  <div
                    className="pointer-events-none absolute left-[52%] top-[28%] h-56 sm:h-68 w-64 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                    style={{
                      transform: `translate(-50%, -50%) scale(${Math.max(0.2, shrinkScale)})`,
                    }}
                  >
                    {[
                      { src: LABYRINTH_ASSETS.aeonShrinkFrames[0], op: w0, screen: false },
                      { src: LABYRINTH_ASSETS.aeonShrinkFrames[1], op: w1, screen: false },
                      { src: LABYRINTH_ASSETS.aeonShrinkFrames[2], op: w2, screen: true },
                      { src: LABYRINTH_ASSETS.aeonCompressionOrb, op: w3, screen: true },
                    ].map((layer, idx) =>
                      layer.op > 0.02 ? (
                        <img
                          key={`shrink-layer-${idx}`}
                          src={layer.src}
                          alt=""
                          aria-hidden="true"
                          className={`absolute h-full w-auto object-contain ${layer.screen ? 'mix-blend-screen' : ''}`}
                          style={{
                            opacity: layer.op,
                            transform: idx === 3 ? `rotate(${shrinkLocal * 220}deg)` : undefined,
                            filter: 'contrast(1.1) drop-shadow(0 0 18px rgba(168,85,247,0.85))',
                          }}
                        />
                      ) : null
                    )}
                  </div>
                )}

                {departFlashT >= 0 && (() => {
                  const s = Math.sin(departFlashT * Math.PI);
                  return (
                    <img
                      src={LABYRINTH_ASSETS.cosmicTeleportFlash}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute left-[52%] top-[28%] h-64 sm:h-72 w-auto -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                      style={{
                        opacity: s,
                        transform: `translate(-50%, -50%) scale(${0.45 + s * 0.75}, ${0.85 + s * 0.2})`,
                        WebkitMaskImage:
                          'radial-gradient(ellipse 68% 76% at 50% 50%, black 42%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 68% 76% at 50% 50%, black 42%, transparent 100%)',
                      }}
                    />
                  );
                })()}

                {impactT >= 0 && (
                  <>
                    <img
                      src={LABYRINTH_ASSETS.cosmicTeleportFlash}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -translate-x-1/2 mix-blend-screen"
                      style={{
                        left: `${anchors.portalPos.x - 2}%`,
                        bottom: `${100 - anchors.portalPos.y - 2}%`,
                        height: '78%',
                        opacity: Math.max(0, 1 - impactT * 1.2),
                        WebkitMaskImage:
                          'radial-gradient(ellipse 68% 78% at 50% 50%, black 44%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 68% 78% at 50% 50%, black 44%, transparent 100%)',
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.portalShatterExplosion}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                      style={{
                        left: `${anchors.portalPos.x}%`,
                        top: `${anchors.portalPos.y - 10}%`,
                        height: '46%',
                        opacity: Math.max(0, 1 - impactT),
                        transform: `translate(-50%, -50%) scale(${0.6 + easeSmooth(impactT) * 0.85})`,
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.groundImpactShockwave}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                      style={{
                        left: `${anchors.portalPos.x - 2}%`,
                        top: `${anchors.portalPos.y + 1}%`,
                        height: '26%',
                        opacity: Math.max(0, 1 - impactT * 0.88),
                        transform: `translate(-50%, -50%) scale(${0.7 + easeSmooth(impactT) * 0.65})`,
                      }}
                    />
                  </>
                )}

                {showDemigodManifest && (
                  <div
                    className="pointer-events-none absolute flex flex-col items-center"
                    style={{
                      left: `${anchors.portalPos.x - 2.5}%`,
                      top: `${anchors.portalPos.y + 0.5}%`,
                      height: '44%',
                      transform: 'translate(-50%, -100%)',
                      opacity: manifestEase,
                    }}
                  >
                    <div className="relative flex h-full items-end justify-center">
                      <svg
                        viewBox="0 0 180 44"
                        className="pointer-events-none absolute bottom-[-5px] left-1/2 h-[26px] w-[140px] -translate-x-1/2"
                        style={{ opacity: manifestEase }}
                      >
                        <defs>
                          <radialGradient id="aeon-manifest-shadow" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#000000" stopOpacity="0.8" />
                            <stop offset="65%" stopColor="#3b0764" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                          </radialGradient>
                        </defs>
                        <ellipse cx="90" cy="22" rx="84" ry="18" fill="url(#aeon-manifest-shadow)" />
                      </svg>
                      <img
                        src={tierCfg.boss.sprite}
                        alt="Aeon Paradox Demigod Form"
                        className="relative z-10 h-full w-auto origin-bottom object-contain"
                        style={{
                          transform: `scale(${0.55 + manifestEase * 0.45 - landBounce * 0.45}, ${
                            0.55 + manifestEase * 0.45 + landBounce
                          })`,
                          filter:
                            'contrast(1.08) drop-shadow(0 0 18px rgba(244,63,94,0.85)) drop-shadow(0 6px 10px rgba(0,0,0,0.88))',
                        }}
                      />
                    </div>
                  </div>
                )}

                {aeonT >= 20.4 && (
                  <div className="pointer-events-none absolute left-1/2 top-[15%] -translate-x-1/2 rounded-sm border-2 border-purple-400 bg-[#140720]/92 px-5 py-2 text-center shadow-[0_0_30px_rgba(168,85,247,0.8)]">
                    <div className="text-[10px] font-black uppercase tracking-[0.24em] text-purple-300">
                      {aeonT < 22.3
                        ? 'AEON PARADOX · CONDENSING INTO DEMIGOD FORM...'
                        : 'DEMIGOD FORM MANIFESTED · RIFT PORTAL SHATTERED!'}
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-black text-amber-100">
                      {aeonT < 22.3
                        ? 'ASCENDING TO EARTH AS A DEMIGOD!'
                        : 'AEON PARADOX ENTERS THE LABYRINTH!'}
                    </div>
                  </div>
                )}
              </>
            );
          })()}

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
    </div>
  );
}
