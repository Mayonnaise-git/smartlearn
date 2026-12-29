'use client';

import React from 'react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { BanditAgentSnapshot } from '@/lib/game-engine/syntax-valley-physics';
import {
  AnimatedAbominationCanvas,
  AnimatedBanditCanvas,
  AnimatedMonsterCanvas,
  AnimatedNpcCanvas,
} from './AnimatedPixelEntities';

/**
 * High-craft 16-bit fantasy pixel-art sprites, VFX bursts, props, and
 * living multi-layer battle stage backdrops for Syntax Valley.
 * All sprites use crisp nearest-neighbor pixel rendering (`imageRendering: 'pixelated'`).
 */

export type NpcMood = 'neutral' | 'happy' | 'mad' | 'disappointed' | 'sad' | 'scared';

const PIXEL_IMG_STYLE: React.CSSProperties = {
  imageRendering: 'pixelated',
  userSelect: 'none',
  pointerEvents: 'none',
};

/** Gleaming 16-bit Pixel-Art Arcane Syntax Blade */
export function PixelArcaneBlade({ className = '' }: { className?: string }) {
  return (
    <img
      src="/images/syntax-valley/prop-arcane-blade.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`object-contain drop-shadow-[0_0_10px_rgba(56,189,248,0.7)] ${className}`}
      style={PIXEL_IMG_STYLE}
    />
  );
}

/** Layered 16-bit Pixel-Art Combat & NPC Helper VFX */
export function PixelSlashVfx({
  variant = 'attack',
}: {
  variant?:
    | 'attack'
    | 'heal'
    | 'give_item'
    | 'pick_up'
    | 'hurt'
    | 'monster_claw'
    | 'monster_slam'
    | 'monster_blitz';
}) {
  if (variant === 'heal') {
    return (
      <img
        src="/images/syntax-valley/vfx-heal-sparkles.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pixel-slash-arc h-20 w-20 object-contain drop-shadow-[0_0_10px_rgba(74,222,128,0.85)]"
        style={PIXEL_IMG_STYLE}
      />
    );
  }

  if (variant === 'give_item') {
    return (
      <div className="pixel-slash-arc relative flex items-center justify-center">
        <img
          src="/images/syntax-valley/prop-potion.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="h-14 w-14 object-contain drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
          style={PIXEL_IMG_STYLE}
        />
      </div>
    );
  }

  if (variant === 'pick_up') {
    return (
      <img
        src="/images/syntax-valley/vfx-heal-sparkles.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pixel-slash-arc h-20 w-20 object-contain drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]"
        style={PIXEL_IMG_STYLE}
      />
    );
  }

  if (variant === 'monster_claw') {
    return (
      <img
        src="/images/syntax-valley/vfx-monster-claw.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pixel-slash-arc h-24 w-24 object-contain drop-shadow-[0_0_12px_rgba(244,63,94,0.9)]"
        style={PIXEL_IMG_STYLE}
      />
    );
  }

  if (variant === 'monster_slam') {
    return (
      <img
        src="/images/syntax-valley/vfx-monster-slam.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pixel-slash-arc h-24 w-24 object-contain drop-shadow-[0_0_14px_rgba(244,63,94,0.9)]"
        style={PIXEL_IMG_STYLE}
      />
    );
  }

  if (variant === 'monster_blitz' || variant === 'hurt') {
    return (
      <img
        src="/images/syntax-valley/vfx-monster-blitz.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pixel-slash-arc h-24 w-24 object-contain drop-shadow-[0_0_14px_rgba(192,132,252,0.95)]"
        style={PIXEL_IMG_STYLE}
      />
    );
  }

  return (
    <img
      src="/images/syntax-valley/vfx-hero-slash.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className="pixel-slash-arc h-24 w-24 object-contain drop-shadow-[0_0_14px_rgba(56,189,248,0.95)]"
      style={PIXEL_IMG_STYLE}
    />
  );
}

export function AnimePixelSprite({
  kind,
  tier,
  hitFlash,
  npcMood = 'neutral',
  scared = false,
  npcName,
  purified = false,
}: {
  kind: 'monster' | 'npc';
  tier: GameDifficultyTier;
  hitFlash: boolean;
  npcMood?: NpcMood;
  scared?: boolean;
  npcName?: string;
  purified?: boolean;
}) {
  if (kind === 'npc') {
    const effectiveMood: NpcMood = scared ? 'scared' : npcMood;

    return (
      <div className="relative flex flex-col items-center justify-end">
        {/* Crisp pixel mood reaction emote above NPC */}
        {effectiveMood === 'happy' && (
          <span
            className="pixel-float-text pointer-events-none absolute -top-4 text-[11px] font-black text-emerald-300 drop-shadow-[0_2px_0_#000]"
            aria-hidden="true"
          >
            ♥
          </span>
        )}
        {effectiveMood === 'mad' && (
          <span
            className="pointer-events-none absolute -top-3 right-0 text-[10px] font-black text-rose-400 drop-shadow-[0_2px_0_#000]"
            aria-hidden="true"
          >
            💢
          </span>
        )}
        {(effectiveMood === 'sad' || effectiveMood === 'disappointed') && (
          <span
            className="pointer-events-none absolute -top-3 right-1 text-[10px] font-black text-sky-300 drop-shadow-[0_2px_0_#000]"
            aria-hidden="true"
          >
            💧
          </span>
        )}
        {effectiveMood === 'scared' && (
          <span
            className="pointer-events-none absolute -top-4 text-[12px] font-black text-amber-300 drop-shadow-[0_2px_0_#000]"
            aria-hidden="true"
          >
            !!
          </span>
        )}

        <AnimatedNpcCanvas npcName={npcName} mood={effectiveMood} purified={purified} />
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col items-center justify-end ${hitFlash ? 'pixel-hit-anim' : ''}`}>
      {scared && (
        <span
          className="pointer-events-none absolute -top-4 text-[12px] font-black text-amber-300 drop-shadow-[0_2px_0_#000]"
          aria-hidden="true"
        >
          !!
        </span>
      )}
      <AnimatedMonsterCanvas tier={tier} hitFlash={hitFlash} scared={scared} />
    </div>
  );
}

/** Massive Crimson-Spined Giant Shadow Abomination (6-frame animated quadruped!) */
export function GiantAbominationSprite() {
  return (
    <div className="relative flex flex-col items-center justify-end drop-shadow-[0_6px_10px_rgba(159,18,57,0.55)]">
      <AnimatedAbominationCanvas />
    </div>
  );
}

/**
 * Living 16-Bit Fantasy Pixel-Art Battle Stage Backdrop
 * Renders the 4 custom Syntax Valley pixel-art environments with:
 * - Crisp nearest-neighbor pixel rendering & subtle camera parallax
 * - Mood-specific environmental animations (flickering lanterns, pulsing runes,
 *   drifting mist, storm rain & lightning, blood-eclipse embers, golden dawn sunbeams & petals)
 */
export function PixelForestStageBackdrop({
  tier,
  scrolling = false,
  purified = false,
  progressRatio = 0,
  cameraOffsetX = 0,
  worldScrollX = 0,
  scrollSpeed = 0,
}: {
  tier: GameDifficultyTier;
  scrolling?: boolean;
  purified?: boolean;
  progressRatio?: number;
  cameraOffsetX?: number;
  /** Cumulative camera world scroll in logical stage units (1000 = 1 full backdrop tile) */
  worldScrollX?: number;
  /** Instantaneous horizontal scroll speed in logical units/sec */
  scrollSpeed?: number;
}) {
  const bgSrc = purified
    ? '/images/syntax-valley/bg-purified-dawn.webp'
    : tier === 'advanced'
      ? '/images/syntax-valley/bg-advanced-cursed.webp'
      : tier === 'intermediate'
        ? '/images/syntax-valley/bg-intermediate-cursed.webp'
        : '/images/syntax-valley/bg-easy-cursed.webp';

  const deepProgress = Math.min(1, Math.max(0, progressRatio));

  // Velocity-driven seamless mirrored parallax at the artwork's EXACT 642:228 natural pixel ratio:
  // Each tile is `h-full aspect-[642/228]` (zero horizontal stretching, zero vertical cropping,
  // and bridge walkway stays mathematically locked at bottom 15.8% at every screen width!).
  // A 6-tile [normal, mirrored, ...] strip covers >5000px wide so even ultrawide monitors have zero void,
  // while scrolling modulo 2 tiles (33.333% of 6 tiles) loops seamlessly with zero seam!
  const wrap2000 = (val: number) => ((val % 2000) + 2000) % 2000;
  const worldTrackShiftPct = (wrap2000(worldScrollX) / 6000) * 100;
  const baseTilePct = (worldScrollX / 1000) * 50;
  const wrapHalf = (val: number) => ((val % 50) + 50) % 50;
  const skyCloudShiftPct = wrapHalf(baseTilePct * 0.22);
  const midMistShiftPct = wrapHalf(baseTilePct * 0.55);
  const fgShiftPct = wrapHalf(baseTilePct * 1.25);

  const showWindStreaks = scrolling && scrollSpeed > 180;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0a0d16]"
      aria-hidden="true"
    >
      {/* INTACT WORLD & STONE BRIDGE LAYER (Exact 642:228 natural ratio, mirrored seamless strip — zero stretch, exact 15.8% floor!) */}
      <div
        className="absolute inset-y-0 left-0 flex w-max"
        style={{
          transform: `translate3d(calc(${-worldTrackShiftPct.toFixed(3)}% - ${(cameraOffsetX * 0.65).toFixed(1)}px), 0, 0)`,
          willChange: 'transform',
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((tileIdx) => (
          <img
            key={tileIdx}
            src={bgSrc}
            alt=""
            draggable={false}
            className={`${tileIdx > 0 ? '-ml-px ' : ''}h-full aspect-[642/228] w-auto max-w-none shrink-0 object-fill`}
            style={
              tileIdx % 2 === 1
                ? { ...PIXEL_IMG_STYLE, transform: 'scaleX(-1.003)' }
                : PIXEL_IMG_STYLE
            }
          />
        ))}
      </div>

      {/* FAR SKY PARALLAX LAYER (0.22x — drifting pixel clouds / distant starlight) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[34%] overflow-hidden opacity-45"
      >
        <div
          className="flex h-full w-[200%]"
          style={{
            transform: `translate3d(${-skyCloudShiftPct.toFixed(3)}%, 0, 0)`,
            willChange: 'transform',
          }}
        >
          {[0, 1].map((tile) => (
            <div key={`sky-tile-${tile}`} className="relative h-full w-1/2 shrink-0">
              <div
                className="absolute left-[14%] top-[18%] h-3 w-16"
                style={{ backgroundColor: purified ? 'rgba(255,255,255,0.45)' : 'rgba(148,163,184,0.16)' }}
              />
              <div
                className="absolute left-[56%] top-[10%] h-2.5 w-20"
                style={{ backgroundColor: purified ? 'rgba(255,255,255,0.4)' : 'rgba(148,163,184,0.14)' }}
              />
              <div
                className="absolute left-[82%] top-[28%] h-2 w-12"
                style={{ backgroundColor: purified ? 'rgba(255,255,255,0.35)' : 'rgba(148,163,184,0.12)' }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* MID-GROUND ATMOSPHERIC PARALLAX LAYER (0.55x — soft depth haze gliding behind bridge) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[22%] h-14 overflow-hidden opacity-40"
      >
        <div
          className="flex h-full w-[200%]"
          style={{
            transform: `translate3d(${-midMistShiftPct.toFixed(3)}%, 0, 0)`,
            willChange: 'transform',
          }}
        >
          {[0, 1].map((tile) => (
            <div
              key={`mist-tile-${tile}`}
              className="h-full w-1/2 shrink-0"
              style={{
                background: purified
                  ? 'radial-gradient(ellipse 35% 60% at 30% 60%, rgba(254,249,195,0.22), transparent 70%), radial-gradient(ellipse 30% 55% at 75% 55%, rgba(167,243,208,0.18), transparent 70%)'
                  : 'radial-gradient(ellipse 35% 60% at 28% 60%, rgba(167,139,250,0.22), transparent 70%), radial-gradient(ellipse 32% 55% at 74% 55%, rgba(129,140,248,0.18), transparent 70%)',
              }}
            />
          ))}
        </div>
      </div>

      {/* FOREGROUND DEPTH RIM PARALLAX (1.25x — subtle fast-moving foreground tufts at very bottom edge) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3 overflow-hidden opacity-55"
      >
        <div
          className="flex h-full w-[200%]"
          style={{
            transform: `translate3d(${-fgShiftPct.toFixed(3)}%, 0, 0)`,
            willChange: 'transform',
          }}
        >
          {[0, 1].map((tile) => (
            <div key={`fg-tile-${tile}`} className="relative h-full w-1/2 shrink-0">
              {[8, 29, 51, 74, 92].map((lp) => (
                <span
                  key={`tuft-${tile}-${lp}`}
                  className="absolute bottom-0 h-2 w-4"
                  style={{
                    left: `${lp}%`,
                    backgroundColor: purified ? 'rgba(21,128,61,0.55)' : 'rgba(15,23,42,0.65)',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Subtle Motion Streaks ONLY during high-speed chases/sprinting */}
      {showWindStreaks && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-55">
          {[24, 48, 66].map((topPct, idx) => (
            <span
              key={`zip-${topPct}`}
              className="sv-speed-line absolute h-[2px] w-20 bg-gradient-to-r from-transparent via-white/60 to-transparent"
              style={{
                top: `${topPct}%`,
                left: `${idx * 22}%`,
                animationDelay: `${idx * 0.24}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Center Floating Crystal & Twin Obelisk Rune Pulse Overlay */}
      <div
        className="realm-crystal-pulse absolute left-1/2 top-[29%] h-14 w-14 rounded-full"
        style={{
          background: purified
            ? 'radial-gradient(circle, rgba(253,224,71,0.55) 0%, rgba(16,185,129,0.22) 55%, transparent 75%)'
            : tier === 'advanced'
              ? 'radial-gradient(circle, rgba(244,63,94,0.58) 0%, rgba(159,18,57,0.2) 55%, transparent 75%)'
              : 'radial-gradient(circle, rgba(192,132,252,0.55) 0%, rgba(139,92,246,0.2) 55%, transparent 75%)',
        }}
      />

      {/* Flickering Stone-Bridge Lantern / Brazier Halos — ONLY lit at night/cursed, NEVER in sunlit Dawn! */}
      {!purified &&
        [12, 42, 77].map((leftPct, idx) => (
          <div
            key={`lantern-${leftPct}`}
            className="realm-torch-flicker absolute top-[69%] h-10 w-10 rounded-full"
            style={{
              left: `${leftPct}%`,
              animationDelay: `${idx * 0.55}s`,
              background:
                tier === 'advanced'
                  ? 'radial-gradient(circle, rgba(251,113,133,0.45) 0%, rgba(245,158,11,0.2) 48%, transparent 75%)'
                  : 'radial-gradient(circle, rgba(253,224,71,0.42) 0%, rgba(245,158,11,0.16) 50%, transparent 75%)',
            }}
          />
        ))}

      {/* MOOD A: Easy — Moonlit Dusk Forest Mist & Twilight Fireflies */}
      {!purified && tier === 'easy' && (
        <>
          <div
            className="realm-mist-drift absolute inset-x-0 bottom-[22%] h-12"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(129,140,248,0.16) 55%, transparent 100%)',
            }}
          />
          {[14, 34, 62, 84].map((lp, idx) => (
            <span
              key={`ff-${lp}`}
              className="realm-mote-rise absolute h-1.5 w-1.5 bg-violet-300 shadow-[0_0_6px_#c4b5fd]"
              style={{
                left: `${lp}%`,
                bottom: `${28 + (idx % 3) * 14}%`,
                animationDelay: `${idx * 1.2}s`,
                opacity: 0.65 + deepProgress * 0.25,
              }}
            />
          ))}
        </>
      )}

      {/* MOOD B: Intermediate — Storm-Mist Ford Rain, Lightning Flash & Swirling Mist */}
      {!purified && tier === 'intermediate' && (
        <>
          <div className="sv-storm-rain absolute inset-0 opacity-45" />
          <div
            className="realm-lightning-flash absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 55% 22%, rgba(216,180,254,0.45) 0%, rgba(168,85,247,0.12) 48%, transparent 78%)',
            }}
          />
          <div
            className="realm-mist-drift absolute inset-x-0 bottom-[16%] h-16"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(192,132,252,0.22) 55%, transparent 100%)',
            }}
          />
        </>
      )}

      {/* MOOD C: Advanced — Blood-Eclipse Crimson Embers & Dread Haze */}
      {!purified && tier === 'advanced' && (
        <>
          <div
            className="realm-aura-pulse absolute right-[16%] top-[6%] h-20 w-20 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(244,63,94,0.45) 0%, rgba(159,18,57,0.14) 55%, transparent 75%)',
            }}
          />
          {[10, 26, 48, 66, 82, 91].map((lp, idx) => (
            <span
              key={`emb-${lp}`}
              className="realm-ember-rise absolute h-1.5 w-1.5 bg-rose-400 shadow-[0_0_6px_#fb7185]"
              style={{
                left: `${lp}%`,
                bottom: `${16 + (idx % 3) * 10}%`,
                animationDelay: `${idx * 0.7}s`,
              }}
            />
          ))}
          <div
            className="realm-mist-drift absolute inset-x-0 bottom-[18%] h-14"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(190,18,60,0.22) 60%, transparent 100%)',
            }}
          />
        </>
      )}

      {/* MOOD D: Dawn Bloom Eden — Golden Sunbeams, Drifting Clouds & Floating Petals */}
      {purified && (
        <>
          <div
            className="realm-sunbeam-breathe absolute right-[10%] top-0 h-44 w-44"
            style={{
              background:
                'radial-gradient(circle at 60% 22%, rgba(254,240,138,0.42) 0%, rgba(253,224,71,0.12) 48%, transparent 75%)',
            }}
          />
          <div className="realm-cloud-drift absolute inset-x-0 top-0 h-16 opacity-35" />
          {[12, 30, 54, 72, 88].map((lp, idx) => (
            <span
              key={`pet-${lp}`}
              className="realm-petal-drift absolute h-1.5 w-2"
              style={{
                left: `${lp}%`,
                top: `${16 + (idx % 3) * 12}%`,
                animationDelay: `${idx * 1.15}s`,
                backgroundColor: idx % 2 === 0 ? '#f9a8d4' : '#fde047',
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}

/** Floating Pixel-Art Need Icon Badge above NPCs */
export function PixelNeedBadge({
  scenario,
  fulfilled = false,
}: {
  scenario: 'crates' | 'supply' | 'bandits';
  fulfilled?: boolean;
}) {
  if (fulfilled) {
    return (
      <div className="mb-1 inline-flex items-center gap-1 border-2 border-emerald-400 bg-emerald-950/90 px-2 py-0.5 text-[8px] font-black uppercase text-emerald-200 shadow-[0_2px_0_#000]">
        <span>✓ HELPED!</span>
      </div>
    );
  }

  const badgeSrc =
    scenario === 'crates'
      ? '/images/syntax-valley/badge-crates.png'
      : scenario === 'supply'
        ? '/images/syntax-valley/badge-potion.png'
        : '/images/syntax-valley/badge-bandits.png';

  return (
    <div
      className={`mb-1 inline-flex items-center gap-1.5 border-2 px-2 py-0.5 text-[8px] font-black uppercase shadow-[0_2px_0_#000] ${
        scenario === 'bandits'
          ? 'animate-pulse border-rose-500 bg-rose-950/95 text-rose-200'
          : scenario === 'crates'
            ? 'border-amber-400 bg-amber-950/95 text-amber-200'
            : 'border-sky-400 bg-sky-950/95 text-sky-200'
      }`}
    >
      <img
        src={badgeSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="h-4 w-4 object-contain"
        style={PIXEL_IMG_STYLE}
      />
      <span>
        {scenario === 'crates'
          ? 'MOVE CRATES'
          : scenario === 'supply'
            ? 'NEEDS POTION'
            : 'AMBUSH! SAVE'}
      </span>
    </div>
  );
}

/** Detailed 16-Bit Wooden Merchant Carriage (Empty vs. Loaded with Crates) */
export function PixelCarriageAndCrates({ loaded }: { loaded: boolean }) {
  return (
    <div className="relative flex flex-col items-center justify-end shrink-0">
      <img
        src={
          loaded
            ? '/images/syntax-valley/prop-carriage-loaded.png'
            : '/images/syntax-valley/prop-carriage-empty.png'
        }
        alt={loaded ? 'Loaded merchant carriage' : 'Empty merchant carriage'}
        draggable={false}
        className="h-[74px] w-auto object-contain drop-shadow-[0_4px_2px_rgba(0,0,0,0.65)]"
        style={PIXEL_IMG_STYLE}
      />
      <div className="-mt-1.5 h-2 w-24 rounded-full bg-black/45" />
    </div>
  );
}

/** Individualized 16-Bit Animated Road Bandit (Driven by independent BanditAgentSnapshot AI & emotions!) */
export function PixelBanditSprite({
  banditIndex = 0,
  facing = 'left',
  slashed = false,
  scared = false,
  agent,
}: {
  banditIndex?: 0 | 1 | 2;
  facing?: 'left' | 'right';
  slashed?: boolean;
  scared?: boolean;
  agent?: BanditAgentSnapshot;
}) {
  const isSlashed = agent ? agent.slashed : slashed;
  const isScared = agent ? agent.scared : scared;
  const bark = agent ? agent.bark : null;
  const offsetX = agent ? agent.offsetX : 0;
  const jumpY = agent ? agent.y * 0.24 : 0;
  const opacity = agent ? agent.opacity : 1;
  const tiltDeg = agent ? agent.tiltDeg : 0;

  return (
    <div
      className="relative flex flex-col items-center justify-end"
      style={{
        transform: `translate3d(${offsetX.toFixed(1)}px, ${(-jumpY).toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(1)}deg)`,
        opacity,
      }}
    >
      {bark && (
        <span
          className={`pointer-events-none absolute -top-4 whitespace-nowrap border px-1.5 py-0.5 text-[7px] font-black uppercase shadow ${
            isSlashed
              ? 'border-amber-400 bg-black/90 text-amber-300'
              : agent?.emotion === 'ANGRY'
                ? 'border-orange-500 bg-orange-950/95 text-orange-200'
                : 'border-rose-500 bg-rose-950/95 text-rose-200'
          }`}
        >
          {bark}
        </span>
      )}
      <AnimatedBanditCanvas
        banditIndex={banditIndex}
        facing={facing}
        slashed={isSlashed}
        scared={isScared}
        agent={agent}
      />
    </div>
  );
}

/** Crimson Chomp Jaws + Pixelated Blood Splatter VFX */
export function PixelChompVfx({ withBlood = true }: { withBlood?: boolean }) {
  return (
    <img
      src="/images/syntax-valley/vfx-chomp.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`h-32 w-32 object-contain pixel-blood-anim ${
        withBlood ? 'drop-shadow-[0_0_14px_rgba(220,38,38,0.9)]' : ''
      }`}
      style={PIXEL_IMG_STYLE}
    />
  );
}

/** Reaching Shadow Claw that grabs the hero in the Defeat Cutscene */
export function PixelAbominationGrabClaw() {
  return (
    <img
      src="/images/syntax-valley/abomination-claw.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className="h-14 w-auto object-contain drop-shadow-[0_0_10px_rgba(244,63,94,0.65)]"
      style={PIXEL_IMG_STYLE}
    />
  );
}

/** Ornate Golden Jeweled Boss Crown */
export function PixelBossCrown() {
  return (
    <img
      src="/images/syntax-valley/boss-crown.png"
      alt="Boss Crown"
      draggable={false}
      className="mb-0.5 h-7 w-auto object-contain pixel-idle-float drop-shadow-[0_2px_6px_rgba(250,204,21,0.75)]"
      style={PIXEL_IMG_STYLE}
    />
  );
}

/** Radiant Emerald Syntax Valley Relic */
export function PixelSyntaxRelic() {
  return (
    <img
      src="/images/syntax-valley/prop-syntax-relic.png"
      alt="Syntax Valley Relic"
      draggable={false}
      className="h-16 w-auto object-contain pixel-idle-float drop-shadow-[0_0_18px_rgba(52,211,153,0.9)]"
      style={PIXEL_IMG_STYLE}
    />
  );
}
