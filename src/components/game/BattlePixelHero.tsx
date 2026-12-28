'use client';

import React, { useEffect, useRef } from 'react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import type { HeroAnimState } from '@/lib/game-engine/syntax-valley-physics';
import {
  CHARACTER_SPRITE_SIZE,
  getCompositeCharacterCanvas,
  preloadCharacterSprites,
  subscribeCharacterSpritesLoaded,
  type CharacterSpritePose,
} from '@/lib/game-engine/character-sprite-engine';

export type BattleHeroPose =
  | 'idle'
  | 'casual'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'swing'
  | 'jump_attack'
  | 'quick_slice'
  | 'combat_prep'
  | 'inspect_pickup'
  | 'hurt'
  | 'shocked'
  | 'cheer'
  | 'dance'
  | 'kneel_weep'
  | 'help_npc'
  | 'push'
  | 'pull_lever'
  | 'cannon_fire'
  | 'sheepish';

type InternalHeroAnimState =
  | HeroAnimState
  | 'COMBAT_PREP'
  | 'INSPECT_PICKUP'
  | 'KNEEL_WEEP'
  | 'HELP_NPC'
  | 'PUSH'
  | 'PULL_LEVER'
  | 'CANNON_FIRE'
  | 'SHEEPISH';

// Preserved CSS display base dimensions so Realms 1, 2, 3, and 5 keep exact ground & hitbox alignment
const DISPLAY_BASE_W = 66;
const DISPLAY_BASE_H = 60;

// High-density crisp 16-bit internal canvas matching exact 66:60 aspect ratio (accommodates 160x160 sprites + weapon arc)
const CW = 176;
const CH = 160;

const propImageCache = new Map<string, HTMLImageElement>();
function getPropImage(src: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = propImageCache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = src;
    propImageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function mapPoseToAnimState(pose: BattleHeroPose): InternalHeroAnimState {
  switch (pose) {
    case 'casual':
      return 'CASUAL';
    case 'walk':
      return 'WALK';
    case 'run':
      return 'RUN';
    case 'jump':
      return 'JUMP';
    case 'fall':
      return 'FALL';
    case 'land':
      return 'LAND';
    case 'swing':
      return 'SWING';
    case 'jump_attack':
      return 'JUMP_ATTACK';
    case 'quick_slice':
      return 'QUICK_SLICE';
    case 'combat_prep':
      return 'COMBAT_PREP';
    case 'inspect_pickup':
      return 'INSPECT_PICKUP';
    case 'hurt':
      return 'HURT';
    case 'shocked':
      return 'SHOCKED';
    case 'cheer':
      return 'CHEER';
    case 'dance':
      return 'DANCE';
    case 'kneel_weep':
      return 'KNEEL_WEEP';
    case 'help_npc':
      return 'HELP_NPC';
    case 'push':
      return 'PUSH';
    case 'pull_lever':
      return 'PULL_LEVER';
    case 'cannon_fire':
      return 'CANNON_FIRE';
    case 'sheepish':
      return 'SHEEPISH';
    default:
      return 'IDLE';
  }
}

// True 4-frame alternating sprint cycle (Right Contact -> Passing A -> Left Contact -> Passing B)
const RUN_CYCLE: CharacterSpritePose[] = ['run1', 'run_pass1', 'run2', 'run_pass2'];

function resolveSpritePose(state: InternalHeroAnimState, frame: number): CharacterSpritePose {
  switch (state) {
    case 'WALK':
      return frame % 2 === 0 ? 'walk1' : 'walk2';
    case 'RUN':
      return RUN_CYCLE[frame % RUN_CYCLE.length];
    case 'JUMP':
    case 'FALL':
      return 'jump';
    case 'INSPECT_PICKUP':
      return 'inspect_pickup';
    case 'COMBAT_PREP':
      return 'combat_prep';
    case 'PICKUP':
      return frame === 0 ? 'inspect_pickup' : frame === 1 ? 'pull_lever' : 'slash_high';
    case 'SWING': {
      const f = frame % 5;
      if (f === 0) return 'slash_high';
      if (f === 1 || f === 2) return 'slash_low';
      return 'action';
    }
    case 'QUICK_SLICE': {
      const f = frame % 5;
      if (f === 0) return 'combat_prep';
      if (f === 1 || f === 2) return 'slash_low';
      return 'slash_high';
    }
    case 'JUMP_ATTACK': {
      const f = frame % 5;
      if (f === 0) return 'jump';
      if (f === 1) return 'slash_high';
      return 'slash_low';
    }
    case 'HURT':
    case 'SHOCKED':
      return 'hurt';
    case 'KNEEL_WEEP':
    case 'HELP_NPC':
      return 'kneel';
    case 'PUSH':
      return 'push';
    case 'PULL_LEVER':
      return 'pull_lever';
    case 'CANNON_FIRE':
      return 'cannon_fire';
    case 'CHEER':
    case 'DANCE':
      return 'cheer';
    case 'SHEEPISH':
      return 'sheepish';
    default:
      return 'idle';
  }
}

/**
 * Draws the character at 100% locked 1:1 native integer pixels (ZERO fractional ctx.scale or ctx.rotate!)
 * so pixel outlines and features NEVER flicker, shimmer, or morph.
 */
function drawHeroStaticFrame(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  state: InternalHeroAnimState,
  frame: number,
  hasSword: boolean,
  damageLevel: 0 | 1 | 2 | 3,
  hasStaff: boolean
) {
  const spritePose = resolveSpritePose(state, frame);
  // In active combat / realms, keep alert combat-ready idle (never stuck in Wardrobe crossed-arms Focused pose!)
  const sprite = getCompositeCharacterCanvas(config, spritePose, state === 'CASUAL');
  // Never clear canvas to blank while a pose sprite is still loading!
  if (!sprite) return;

  ctx.clearRect(0, 0, CW, CH);
  ctx.imageSmoothingEnabled = false;

  // Soft grounded shadow under feet
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 22, 0.34)';
  ctx.beginPath();
  ctx.ellipse(CW / 2, CH - 4, 28, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw the razor-sharp 160x160 16-bit composited character at exact integer pixel coordinates!
  const drawX = Math.round((CW - CHARACTER_SPRITE_SIZE) / 2);
  const drawY = CH - 158;
  ctx.drawImage(sprite, drawX, drawY, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);

  // Weapon / Staff overlay locked tightly to the actual hand grip (NEVER floating in thin air!)
  const isAttacking =
    state === 'SWING' || state === 'QUICK_SLICE' || state === 'JUMP_ATTACK';
  const showWeapon =
    (hasSword || hasStaff) &&
    state !== 'CASUAL' &&
    state !== 'SHEEPISH' &&
    state !== 'INSPECT_PICKUP' &&
    state !== 'PICKUP' &&
    state !== 'SHOCKED' &&
    state !== 'HURT' &&
    state !== 'KNEEL_WEEP' &&
    state !== 'HELP_NPC' &&
    state !== 'PUSH' &&
    state !== 'PULL_LEVER' &&
    state !== 'CANNON_FIRE' &&
    state !== 'CHEER' &&
    state !== 'DANCE';

  if (showWeapon) {
    const weaponImg = hasStaff
      ? getPropImage('/images/logic-gate-keep/prop-arcane-staff.webp')
      : getPropImage('/images/syntax-valley/prop-arcane-blade.png');

    if (weaponImg) {
      ctx.save();
      ctx.translate(CW / 2, CH - 4);
      if (spritePose === 'slash_high') {
        // Locked directly into the raised fist (x=-34, y=-98)
        ctx.translate(-34, -98);
        ctx.rotate(-0.55);
        const wSz = hasStaff ? 64 : 56;
        ctx.drawImage(weaponImg, -10, -wSz + 14, wSz, wSz);
      } else if (spritePose === 'slash_low') {
        // Locked directly into the forward-thrusting fist (x=32, y=-68)
        ctx.translate(32, -68);
        ctx.rotate(1.18);
        const wSz = hasStaff ? 64 : 58;
        ctx.drawImage(weaponImg, -8, -wSz + 12, wSz, wSz);
      } else if (spritePose === 'combat_prep') {
        // Locked directly into both poised hands at waist/chest ready to cleave!
        ctx.translate(6, -54);
        ctx.rotate(0.42);
        const wSz = hasStaff ? 60 : 52;
        ctx.drawImage(weaponImg, -8, -wSz + 12, wSz, wSz);
      } else if (isAttacking) {
        const f = frame % 5;
        const swingAngle = f === 0 ? -1.0 : f === 1 ? -0.1 : f === 2 ? 0.85 : 0.45;
        ctx.translate(22, -68);
        ctx.rotate(swingAngle);
        const wSz = hasStaff ? 62 : 54;
        ctx.drawImage(weaponImg, -8, -wSz + 12, wSz, wSz);
      } else {
        // Locked snugly inside the right hanging fist (x=14, y=-48) — zero floating gap!
        ctx.translate(14, -48);
        ctx.rotate(hasStaff ? 0.14 : 0.32);
        const wSz = hasStaff ? 54 : 42;
        ctx.drawImage(weaponImg, -6, -wSz + 10, wSz, wSz);
      }
      ctx.restore();
    }
  }

  // Luminous crescent slash arc VFX during combat attacks
  if (isAttacking && (frame % 5 === 1 || frame % 5 === 2)) {
    ctx.save();
    ctx.translate(CW / 2, CH - 4);
    ctx.strokeStyle = frame % 5 === 1 ? '#E0F2FE' : '#38BDF8';
    ctx.lineWidth = frame % 5 === 1 ? 7 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(30, -76, 42, -Math.PI * 0.48, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle red battle-damage flash tint when hurt
  if (state === 'HURT' && frame % 2 === 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.30)';
    ctx.fillRect(0, 0, CW, CH);
    ctx.restore();
  }

  // Damage scrape marks when hearts are low
  if (damageLevel >= 2 && state !== 'CHEER' && state !== 'DANCE') {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.fillRect(CW / 2 + 8, 56, 6, 2);
    if (damageLevel >= 3) {
      ctx.fillRect(CW / 2 - 14, 76, 5, 2);
    }
  }

  // Sheepish confession pale-blue sweat drop (Realm 5 Defeat!)
  if (state === 'SHEEPISH') {
    const dropY = 32 + (frame % 2) * 3;
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(CW / 2 + 22, dropY, 4, 8);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(CW / 2 + 23, dropY + 1, 2, 6);
  }

  // Celebratory sparkles & music notes for Cheer / Dance
  if (state === 'CHEER' || state === 'DANCE') {
    const sp = frame % 2 === 0 ? 0 : -4;
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(CW / 2 - 42, 24 + sp, 6, 2);
    ctx.fillRect(CW / 2 - 40, 22 + sp, 2, 6);
    ctx.fillRect(CW / 2 + 38, 18 - sp, 6, 2);
    ctx.fillRect(CW / 2 + 40, 16 - sp, 2, 6);
    if (state === 'DANCE') {
      const ny = 14 + (frame % 4 < 2 ? 0 : -4);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(CW / 2 + 32, ny, 3, 10);
      ctx.fillRect(CW / 2 + 32, ny, 9, 2);
      ctx.fillRect(CW / 2 + 28, ny + 8, 6, 4);
    }
  }
}

export function BattlePixelHero({
  config,
  pose = 'idle',
  animState,
  animFrame,
  facing = 1,
  hasSword = true,
  hasStaff = false,
  damageLevel = 0,
  scale = 2.15,
  className = '',
}: {
  config: CharacterConfig;
  pose?: BattleHeroPose;
  /** Optional physics-driven state (overrides `pose` when provided) */
  animState?: HeroAnimState;
  /** Optional physics-driven frame index (disables internal pose cycling when provided) */
  animFrame?: number;
  facing?: 1 | -1;
  hasSword?: boolean;
  hasStaff?: boolean;
  damageLevel?: 0 | 1 | 2 | 3;
  scale?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef<number>(0);
  const lastDrawnKeyRef = useRef<string>('');
  const resolvedState = animState ?? mapPoseToAnimState(pose);

  useEffect(() => {
    preloadCharacterSprites(config);
  }, [config]);

  // Smooth 60 FPS GPU CSS transform jelly squash-and-stretch + integer-locked canvas redraws only when frame/pose changes!
  useEffect(() => {
    startRef.current = performance.now();
    lastDrawnKeyRef.current = '';
    let rafId = 0;

    const maxFrames =
      resolvedState === 'WALK' || resolvedState === 'RUN'
        ? 6
        : resolvedState === 'SWING' ||
            resolvedState === 'QUICK_SLICE' ||
            resolvedState === 'JUMP_ATTACK'
          ? 5
          : 4;
    const speedSec =
      resolvedState === 'RUN'
        ? 0.095
        : resolvedState === 'WALK'
          ? 0.145
          : resolvedState === 'DANCE'
            ? 0.21
            : resolvedState === 'SWING' || resolvedState === 'QUICK_SLICE'
              ? 0.11
              : 0.36;

    const redrawIfNeeded = (activeFrame: number, force = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const drawKey = `${resolvedState}|${activeFrame}|${hasSword}|${hasStaff}|${damageLevel}`;
      if (force || drawKey !== lastDrawnKeyRef.current) {
        drawHeroStaticFrame(ctx, config, resolvedState, activeFrame, hasSword, damageLevel, hasStaff);
        lastDrawnKeyRef.current = drawKey;
      }
    };

    const render = (now: number) => {
      const el = canvasRef.current;
      if (el) {
        const tSec = (now - startRef.current) / 1000;
        const activeFrame =
          animFrame !== undefined ? animFrame : Math.floor(tSec / speedSec) % maxFrames;

        redrawIfNeeded(activeFrame);

        // GPU-composited smooth jelly squash-and-stretch (ZERO pixel flickering or morphing!)
        let tx = 0;
        let ty = 0;
        let sx = 1;
        let sy = 1;
        let rotDeg = 0;

        if (resolvedState === 'IDLE' || resolvedState === 'CASUAL') {
          const breath = Math.sin(tSec * 1.55);
          sy = 1 + breath * 0.008;
          sx = 1 - breath * 0.006;
        } else if (resolvedState === 'SHEEPISH') {
          const breath = Math.sin(tSec * 3.0);
          sy = 1 + breath * 0.018;
          sx = 1 - breath * 0.015;
          rotDeg = Math.sin(tSec * 2.1) * 0.9;
        } else if (resolvedState === 'WALK') {
          const stride = Math.sin(tSec * 10);
          ty = -Math.abs(stride) * 1.2;
          rotDeg = stride * 1.1;
        } else if (resolvedState === 'RUN') {
          // Grounded forward sprint — smooth horizontal stride lean, ZERO vertical hopping!
          const stride = Math.sin(tSec * 14);
          ty = -Math.abs(stride) * 1.4;
          sx = 1.02 + Math.abs(stride) * 0.02;
          sy = 0.985;
          rotDeg = 2.5 + stride * 1.4;
        } else if (resolvedState === 'PUSH') {
          const strain = Math.sin(tSec * 10);
          tx = 2 + strain * 1.5;
          sx = 1.02;
          sy = 0.985;
        } else if (resolvedState === 'PULL_LEVER') {
          const yank = Math.sin(tSec * 9);
          tx = -1.5 + yank * 1.5;
          sy = 0.98 + yank * 0.015;
          sx = 1.015;
        } else if (resolvedState === 'HELP_NPC') {
          const breath = Math.sin(tSec * 2.0);
          sy = 1 + breath * 0.01;
          sx = 1 - breath * 0.008;
        } else if (resolvedState === 'JUMP') {
          ty = -5;
          sy = 1.06;
          sx = 0.94;
        } else if (resolvedState === 'FALL') {
          ty = -2;
          sy = 1.03;
          sx = 0.97;
          rotDeg = 2.0;
        } else if (resolvedState === 'LAND') {
          sx = 1.11;
          sy = 0.90;
        } else if (
          resolvedState === 'SWING' ||
          resolvedState === 'QUICK_SLICE' ||
          resolvedState === 'JUMP_ATTACK'
        ) {
          const f = activeFrame % 5;
          if (f === 0) {
            tx = -3;
            sx = 1.05;
            sy = 0.95;
            rotDeg = -2.2;
          } else if (f === 1 || f === 2) {
            tx = 7;
            sx = 1.06;
            sy = 0.95;
            rotDeg = f === 1 ? 3.5 : 1.5;
          } else {
            tx = 2;
            sx = 0.98;
            sy = 1.02;
          }
          if (resolvedState === 'JUMP_ATTACK') ty = -4;
        } else if (resolvedState === 'HURT' || resolvedState === 'SHOCKED') {
          tx = -3 + Math.sin(tSec * 28) * 1.8;
          sx = 1.06;
          sy = 0.94;
          rotDeg = -3.0;
        } else if (resolvedState === 'KNEEL_WEEP') {
          const sob = Math.sin(tSec * 6.5);
          ty = 5;
          sy = 0.92 + sob * 0.02;
          sx = 1.05 - sob * 0.016;
        } else if (resolvedState === 'CHEER') {
          const hop = Math.max(0, Math.sin(tSec * 7.2));
          ty = -hop * 5.5;
          sy = 1 + (hop - 0.35) * 0.075;
          sx = 1 - (hop - 0.35) * 0.06;
        } else if (resolvedState === 'DANCE') {
          const groove = Math.sin(tSec * 8.2);
          const hop = Math.abs(groove);
          ty = -hop * 4.0;
          sy = 1 + (hop - 0.4) * 0.075;
          sx = 1 - (hop - 0.4) * 0.06;
          rotDeg = groove * 3.0;
        }

        const dirX = facing === -1 ? -1 : 1;
        el.style.transform = `translate3d(${(tx * dirX).toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${(dirX * sx).toFixed(4)}, ${sy.toFixed(4)}) rotate(${rotDeg.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(render);
    };

    const unsub = subscribeCharacterSpritesLoaded(() => {
      const tSec = (performance.now() - startRef.current) / 1000;
      const activeFrame =
        animFrame !== undefined ? animFrame : Math.floor(tSec / speedSec) % maxFrames;
      redrawIfNeeded(activeFrame, true);
    });

    rafId = requestAnimationFrame(render);

    return () => {
      unsub();
      cancelAnimationFrame(rafId);
    };
  }, [config, resolvedState, animFrame, facing, hasSword, hasStaff, damageLevel]);

  return (
    <canvas
      ref={canvasRef}
      width={CW}
      height={CH}
      className={className}
      style={{
        width: `${Math.round(DISPLAY_BASE_W * scale)}px`,
        height: `${Math.round(DISPLAY_BASE_H * scale)}px`,
        imageRendering: 'pixelated',
        transformOrigin: '50% 100%',
        willChange: 'transform',
      }}
      aria-label="Student combat avatar"
    />
  );
}
