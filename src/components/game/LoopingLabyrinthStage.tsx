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
}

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
}: LoopingLabyrinthStageProps) {
  const anchors = LABYRINTH_SCENE_ANCHORS[sim.tier];
  const bastionHpPct = Math.max(0, Math.min(100, (sim.bastionHp / sim.bastionMaxHp) * 100));
  const activeBoss = sim.enemies.find((e) => e.spec.isBoss && e.state !== 'dead');

  // Preload all multi-frame animation PNGs for this tier so sprites animate cleanly on frame 1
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
    urls.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [tierCfg]);

  // Depth-sort all enemies by ground Y coordinate (smaller Y = further back, larger Y = in front)
  const depthSortedEnemies = [...sim.enemies].sort((a, b) => a.pos.y - b.pos.y);

  const isCannonFiring = sim.cannonRecoilTimerSec > 0;
  const isAerialAim = sim.cannonMode === 'aerial' && (isCannonFiring || sim.queuedShots.length > 0);
  const screenShake = sim.screenShakeTimerSec > 0;

  return (
    <div
      className={`relative aspect-[1820/560] w-full overflow-hidden bg-[#0a101d] select-none transition-transform duration-75 ${
        screenShake ? 'translate-x-1 -translate-y-0.5' : ''
      }`}
    >
      {/* Active Labyrinth Backdrop (Dusk / Dread / Blight) */}
      <img
        src={tierCfg.bgActive}
        alt={tierCfg.realmLabel}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Sunlit Eden Backdrop cross-fades in when purified */}
      <img
        src={tierCfg.bgEden}
        alt={`${tierCfg.realmLabel} (Purified Eden)`}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          isPurified ? 'opacity-100' : 'opacity-0'
        }`}
      />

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

      {/* Right Circular Portal Pedestal: Grounded Chrono-Rift Portal */}
      {!isPurified ? (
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
      ) : (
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
          <img
            src={
              isCannonFiring
                ? LABYRINTH_ASSETS.cannonFire
                : LABYRINTH_ASSETS.cannonIdle
            }
            alt="Chrono-Cannon"
            className="h-14 sm:h-[72px] w-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)]"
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
              src={LABYRINTH_ASSETS.vfxBolt}
              alt=""
              className={
                proj.mode === 'aerial'
                  ? 'h-9 sm:h-11 w-auto mix-blend-screen drop-shadow-[0_0_14px_rgba(34,211,238,0.95)]'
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
                src={LABYRINTH_ASSETS.vfxImpact}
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
    </div>
  );
}
