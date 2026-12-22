'use client';

import React from 'react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { BattlePixelHero, type BattleHeroPose } from '@/components/game/BattlePixelHero';
import { RealmStageHudOverlay } from '@/components/game/RealmUiStandard';
import {
  LABYRINTH_ASSETS,
  type GeneratedLabyrinthWave,
  type LabyrinthTierConfig,
  type Waypoint,
} from '@/lib/game-engine/looping-labyrinth-bank';

export type CannonCombatVisual =
  | 'marching'
  | 'firing'
  | 'impact'
  | 'breaching'
  | 'purified';

interface LoopingLabyrinthStageProps {
  tierCfg: LabyrinthTierConfig;
  wave: GeneratedLabyrinthWave;
  characterConfig: CharacterConfig;
  enemyPos: Waypoint;
  enemyAlive: boolean;
  enemyHpPct: number;
  visualState: CannonCombatVisual;
  boltProgress: number; // 0..1 while firing
  isPurified: boolean;
  screenShake: boolean;
  speaker: string;
  dialogue: string;
  cloLabel: string;
}

export function LoopingLabyrinthStage({
  tierCfg,
  wave,
  characterConfig,
  enemyPos,
  enemyAlive,
  enemyHpPct,
  visualState,
  boltProgress,
  isPurified,
  screenShake,
  speaker,
  dialogue,
  cloLabel,
}: LoopingLabyrinthStageProps) {
  const heroPose: BattleHeroPose =
    visualState === 'firing'
      ? 'swing'
      : visualState === 'breaching'
        ? 'hurt'
        : isPurified
          ? 'cheer'
          : 'idle';

  // Compute live projectile position from Chrono-Cannon muzzle -> enemy position
  const boltX = tierCfg.muzzlePos.x + (enemyPos.x - tierCfg.muzzlePos.x) * boltProgress;
  const boltY = tierCfg.muzzlePos.y + (enemyPos.y - tierCfg.muzzlePos.y) * boltProgress;
  const boltAngleDeg =
    (Math.atan2(enemyPos.y - tierCfg.muzzlePos.y, enemyPos.x - tierCfg.muzzlePos.x) * 180) /
    Math.PI;

  const spriteHeightPct = wave.isBoss ? 31 : 22;

  return (
    <div
      className={`relative aspect-[1820/560] w-full overflow-hidden bg-[#0a101d] select-none transition-transform duration-150 ${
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

      {/* In-Stage Unified Dialogue & CLO Badge Overlay */}
      <RealmStageHudOverlay
        speaker={speaker}
        speakerClass={wave.isBoss ? 'text-rose-300' : 'text-amber-300'}
        dialogue={dialogue}
        cloLabel={cloLabel}
      />

      {/* Right Circular Portal Pedestal: Spinning Chrono-Rift Portal (vanishes when purified) */}
      {!isPurified && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${tierCfg.portalPos.x}%`, top: `${tierCfg.portalPos.y}%` }}
        >
          <img
            src={LABYRINTH_ASSETS.portal}
            alt="Chrono-Rift Portal"
            className="h-24 sm:h-32 w-auto animate-pulse drop-shadow-[0_0_22px_rgba(168,85,247,0.85)]"
          />
          {visualState === 'marching' && (
            <img
              src={LABYRINTH_ASSETS.vfxPortalSurge}
              alt=""
              className="absolute inset-0 m-auto h-20 w-auto opacity-45"
            />
          )}
        </div>
      )}

      {/* Purified Relic on Portal Pedestal */}
      {isPurified && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${tierCfg.portalPos.x}%`, top: `${tierCfg.portalPos.y}%` }}
        >
          <img
            src={LABYRINTH_ASSETS.relic}
            alt="Chrono Relic"
            className="h-20 sm:h-24 w-auto animate-bounce drop-shadow-[0_0_24px_rgba(250,204,21,0.95)]"
          />
          <img
            src={LABYRINTH_ASSETS.vfxPurify}
            alt=""
            className="absolute -inset-4 m-auto h-28 w-auto animate-pulse"
          />
        </div>
      )}

      {/* Left Watchtower Rooftop: Hero + Chrono-Cannon */}
      <div
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 scale-[0.65] sm:scale-[0.82]"
        style={{ left: `${tierCfg.heroPos.x}%`, top: `${tierCfg.heroPos.y}%` }}
      >
        <BattlePixelHero config={characterConfig} pose={heroPose} facing={1} />
      </div>

      <div
        className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 ${
          visualState === 'firing' ? '-translate-x-[58%] scale-105' : ''
        }`}
        style={{ left: `${tierCfg.cannonPos.x}%`, top: `${tierCfg.cannonPos.y}%` }}
      >
        <img
          src={
            visualState === 'firing'
              ? LABYRINTH_ASSETS.cannonFire
              : LABYRINTH_ASSETS.cannonIdle
          }
          alt="Chrono-Cannon"
          className="h-14 sm:h-20 w-auto drop-shadow-[0_6px_10px_rgba(0,0,0,0.85)]"
        />
      </div>

      {/* Active Wave Monster / Final Boss marching along the cobblestone waypoints */}
      {enemyAlive && (
        <div
          className="pointer-events-none absolute z-20 flex flex-col items-center transition-all duration-150 ease-linear"
          style={{
            left: `${enemyPos.x}%`,
            top: `${enemyPos.y}%`,
            transform: 'translate(-50%, -82%)',
            height: `${spriteHeightPct}%`,
          }}
        >
          {/* Floating Name & HP Bar */}
          <div className="mb-1 flex flex-col items-center whitespace-nowrap">
            <span
              className={`rounded-sm border px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider shadow ${
                wave.isBoss
                  ? 'border-rose-400 bg-rose-950/95 text-rose-100'
                  : 'border-slate-600 bg-[#080e1a]/90 text-amber-200'
              }`}
            >
              {wave.isBoss ? `BOSS · ${wave.enemy.name}` : wave.enemy.name}
            </span>
            <div className="mt-0.5 h-1.5 w-16 overflow-hidden rounded-full border border-black/80 bg-slate-900">
              <div
                className={`h-full transition-all duration-300 ${
                  wave.isBoss ? 'bg-rose-500' : 'bg-amber-400'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, enemyHpPct))}%` }}
              />
            </div>
          </div>

          <img
            src={wave.enemy.sprite}
            alt={wave.enemy.name}
            className={`h-full w-auto object-contain transition-transform ${
              visualState === 'impact'
                ? 'scale-110 brightness-150'
                : 'animate-bounce'
            }`}
            style={{
              animationDuration: wave.isBoss ? '1.6s' : '1.15s',
              filter: wave.isBoss
                ? 'drop-shadow(0 0 18px rgba(244,63,94,0.85))'
                : 'drop-shadow(0 6px 10px rgba(0,0,0,0.85))',
            }}
          />
        </div>
      )}

      {/* Flying Chrono-Bolt Projectile */}
      {visualState === 'firing' && (
        <img
          src={LABYRINTH_ASSETS.vfxBolt}
          alt=""
          className="pointer-events-none absolute z-30 h-10 sm:h-12 w-auto drop-shadow-[0_0_16px_rgba(56,189,248,0.95)]"
          style={{
            left: `${boltX}%`,
            top: `${boltY}%`,
            transform: `translate(-50%, -50%) rotate(${boltAngleDeg}deg)`,
          }}
        />
      )}

      {/* Impact Explosion + Shockwave Ring on Enemy Hit */}
      {visualState === 'impact' && (
        <div
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${enemyPos.x}%`, top: `${enemyPos.y - 6}%` }}
        >
          <img
            src={LABYRINTH_ASSETS.vfxShockwave}
            alt=""
            className="h-24 sm:h-28 w-auto animate-ping opacity-85"
          />
          <img
            src={LABYRINTH_ASSETS.vfxImpact}
            alt=""
            className="absolute inset-0 m-auto h-24 sm:h-28 w-auto drop-shadow-[0_0_24px_rgba(250,204,21,0.95)]"
          />
        </div>
      )}

      {/* Watchtower Gate Breach VFX on Wrong Answer */}
      {visualState === 'breaching' && (
        <div
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${tierCfg.gatePos.x}%`, top: `${tierCfg.gatePos.y}%` }}
        >
          <img
            src={LABYRINTH_ASSETS.vfxRiftStrike}
            alt=""
            className="h-28 sm:h-36 w-auto animate-pulse drop-shadow-[0_0_24px_rgba(244,63,94,0.95)]"
          />
          <img
            src={LABYRINTH_ASSETS.vfxTimeCrack}
            alt=""
            className="absolute inset-0 m-auto h-24 w-auto opacity-85"
          />
        </div>
      )}
    </div>
  );
}
