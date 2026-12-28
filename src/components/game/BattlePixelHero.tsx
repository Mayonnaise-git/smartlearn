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
  | 'hurt'
  | 'shocked'
  | 'cheer'
  | 'dance'
  | 'kneel_weep'
  | 'sheepish';

type InternalHeroAnimState = HeroAnimState | 'KNEEL_WEEP' | 'SHEEPISH';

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
    case 'sheepish':
      return 'SHEEPISH';
    default:
      return 'IDLE';
  }
}

function resolveSpritePose(state: InternalHeroAnimState, frame: number): CharacterSpritePose {
  switch (state) {
    case 'WALK':
    case 'RUN':
      return frame % 2 === 0 ? 'walk1' : 'walk2';
    case 'JUMP':
    case 'FALL':
      return 'jump';
    case 'SWING':
    case 'QUICK_SLICE':
    case 'JUMP_ATTACK':
      return 'action';
    case 'HURT':
    case 'SHOCKED':
    case 'KNEEL_WEEP':
      return 'hurt';
    case 'CHEER':
    case 'DANCE':
      return 'cheer';
    case 'SHEEPISH':
      return 'sheepish';
    default:
      return 'idle';
  }
}

function drawHeroFrame(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  state: InternalHeroAnimState,
  frame: number,
  tSec: number,
  hasSword: boolean,
  damageLevel: 0 | 1 | 2 | 3,
  hasStaff: boolean
) {
  ctx.clearRect(0, 0, CW, CH);
  ctx.imageSmoothingEnabled = false;

  const spritePose = resolveSpritePose(state, frame);
  const sprite = getCompositeCharacterCanvas(config, spritePose);
  if (!sprite) return;

  // Smooth 60 FPS volume-preserving "jelly" squash-and-stretch (feet grounded flush at CH - 4)
  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotRad = 0;

  if (state === 'IDLE' || state === 'CASUAL') {
    // Grounded jelly breathing — feet stay 100% planted (ZERO upward sway!)
    const breath = Math.sin(tSec * 2.6);
    scaleY = 1 + breath * 0.024;
    scaleX = 1 - breath * 0.02;
  } else if (state === 'SHEEPISH') {
    const breath = Math.sin(tSec * 3.1);
    scaleY = 1 + breath * 0.02;
    scaleX = 1 - breath * 0.016;
    rotRad = Math.sin(tSec * 2.2) * 0.015;
  } else if (state === 'WALK') {
    const stride = Math.sin(tSec * 12);
    const bounce = Math.abs(stride);
    offsetY = -bounce * 3.2;
    scaleY = 1 + (bounce - 0.5) * 0.06;
    scaleX = 1 - (bounce - 0.5) * 0.05;
    rotRad = stride * 0.025;
  } else if (state === 'RUN') {
    const stride = Math.sin(tSec * 17);
    const bounce = Math.abs(stride);
    offsetY = -bounce * 5.0;
    scaleY = 1 + (bounce - 0.5) * 0.09;
    scaleX = 1 - (bounce - 0.5) * 0.075;
    rotRad = 0.055 + stride * 0.03;
  } else if (state === 'JUMP') {
    offsetY = -6;
    scaleY = 1.07;
    scaleX = 0.93;
  } else if (state === 'FALL') {
    offsetY = -2;
    scaleY = 1.04;
    scaleX = 0.96;
    rotRad = 0.035;
  } else if (state === 'LAND') {
    scaleX = 1.13;
    scaleY = 0.88;
  } else if (state === 'SWING' || state === 'QUICK_SLICE' || state === 'JUMP_ATTACK') {
    const f = frame % 5;
    if (f === 0) {
      // Anticipation squash back
      offsetX = -3;
      scaleX = 1.06;
      scaleY = 0.94;
      rotRad = -0.04;
    } else if (f === 1 || f === 2) {
      // Snappy forward strike stretch
      offsetX = 8;
      scaleX = 1.07;
      scaleY = 0.95;
      rotRad = f === 1 ? 0.065 : 0.03;
    } else {
      // Elastic settle
      offsetX = 3;
      scaleX = 0.98;
      scaleY = 1.02;
    }
    if (state === 'JUMP_ATTACK') offsetY = -5;
  } else if (state === 'HURT' || state === 'SHOCKED') {
    const shake = Math.sin(tSec * 28);
    offsetX = -3 + shake * 2;
    scaleX = 1.07;
    scaleY = 0.93;
    rotRad = -0.055;
  } else if (state === 'KNEEL_WEEP') {
    const sob = Math.sin(tSec * 7);
    offsetY = 6;
    scaleY = 0.91 + sob * 0.025;
    scaleX = 1.06 - sob * 0.02;
  } else if (state === 'CHEER') {
    const hop = Math.max(0, Math.sin(tSec * 7.5));
    offsetY = -hop * 6.5;
    scaleY = 1 + (hop - 0.35) * 0.08;
    scaleX = 1 - (hop - 0.35) * 0.065;
  } else if (state === 'DANCE') {
    const groove = Math.sin(tSec * 8.5);
    const hop = Math.abs(groove);
    offsetY = -hop * 4.5;
    scaleY = 1 + (hop - 0.4) * 0.08;
    scaleX = 1 - (hop - 0.4) * 0.065;
    rotRad = groove * 0.055;
  }

  // Soft grounded shadow under feet
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 22, 0.34)';
  ctx.beginPath();
  const shadowScale = Math.max(0.75, 1 + offsetY * 0.025);
  ctx.ellipse(CW / 2 + offsetX * 0.4, CH - 4, 28 * scaleX * shadowScale, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw the razor-sharp 160x160 16-bit composited character grounded at bottom center
  ctx.save();
  ctx.translate(CW / 2 + offsetX, CH - 4 + offsetY);
  if (rotRad !== 0) ctx.rotate(rotRad);
  ctx.scale(scaleX, scaleY);
  // Feet in the 160x160 sprite sit at y = 154 -> draw at -154 so feet touch (0, 0) flush!
  ctx.drawImage(sprite, -CHARACTER_SPRITE_SIZE / 2, -154, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);

  // Weapon / Staff overlay in hand (Realm 1 Arcane Blade & Realm 2 Arcane Staff)
  const isAttacking =
    state === 'SWING' || state === 'QUICK_SLICE' || state === 'JUMP_ATTACK';
  const showWeapon =
    (hasSword || hasStaff) &&
    state !== 'CASUAL' &&
    state !== 'SHEEPISH' &&
    state !== 'KNEEL_WEEP' &&
    state !== 'CHEER' &&
    state !== 'DANCE';

  if (showWeapon) {
    const weaponImg = hasStaff
      ? getPropImage('/images/logic-gate-keep/prop-arcane-staff.webp')
      : getPropImage('/images/syntax-valley/prop-arcane-blade.png');

    if (weaponImg) {
      ctx.save();
      if (isAttacking) {
        const f = frame % 5;
        const swingAngle = f === 0 ? -1.1 : f === 1 ? -0.15 : f === 2 ? 0.85 : 0.45;
        ctx.translate(28, -74);
        ctx.rotate(swingAngle);
        const wSz = hasStaff ? 66 : 56;
        ctx.drawImage(weaponImg, -8, -wSz + 12, wSz, wSz);
      } else {
        // Ready-stance weapon held naturally at right hand
        ctx.translate(20, -66);
        ctx.rotate(hasStaff ? 0.12 : 0.28);
        const wSz = hasStaff ? 58 : 44;
        ctx.drawImage(weaponImg, -5, -wSz + 12, wSz, wSz);
      }
      ctx.restore();
    }
  }

  // Luminous crescent slash arc VFX during combat attacks
  if (isAttacking && (frame % 5 === 1 || frame % 5 === 2)) {
    ctx.save();
    ctx.strokeStyle = frame % 5 === 1 ? '#E0F2FE' : '#38BDF8';
    ctx.lineWidth = frame % 5 === 1 ? 7 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(30, -76, 42, -Math.PI * 0.48, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Subtle red battle-damage flash tint when hurt
  if (state === 'HURT' && Math.floor(tSec * 12) % 2 === 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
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
    const dropY = 32 + Math.round((Math.sin(tSec * 5) * 0.5 + 0.5) * 4);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(CW / 2 + 22, dropY, 4, 8);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(CW / 2 + 23, dropY + 1, 2, 6);
  }

  // Celebratory sparkles & music notes for Cheer / Dance
  if (state === 'CHEER' || state === 'DANCE') {
    const sp = Math.round(Math.sin(tSec * 6) * 4);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(CW / 2 - 42, 24 + sp, 6, 2);
    ctx.fillRect(CW / 2 - 40, 22 + sp, 2, 6);
    ctx.fillRect(CW / 2 + 38, 18 - sp, 6, 2);
    ctx.fillRect(CW / 2 + 40, 16 - sp, 2, 6);
    if (state === 'DANCE') {
      const ny = 14 + Math.round(Math.sin(tSec * 5) * 4);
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
  const resolvedState = animState ?? mapPoseToAnimState(pose);

  useEffect(() => {
    preloadCharacterSprites(config);
  }, [config]);

  // Smooth 60 FPS requestAnimationFrame loop for fluid jelly squash-and-stretch
  // (respects physics-driven `animFrame` when supplied, or cycles poses automatically in cutscenes)
  useEffect(() => {
    startRef.current = performance.now();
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

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const tSec = (now - startRef.current) / 1000;
          const activeFrame =
            animFrame !== undefined ? animFrame : Math.floor(tSec / speedSec) % maxFrames;
          drawHeroFrame(
            ctx,
            config,
            resolvedState,
            activeFrame,
            tSec,
            hasSword,
            damageLevel,
            hasStaff
          );
        }
      }
      rafId = requestAnimationFrame(render);
    };

    const unsub = subscribeCharacterSpritesLoaded(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        const tSec = (performance.now() - startRef.current) / 1000;
        const activeFrame =
          animFrame !== undefined ? animFrame : Math.floor(tSec / speedSec) % maxFrames;
        drawHeroFrame(ctx, config, resolvedState, activeFrame, tSec, hasSword, damageLevel, hasStaff);
      }
    });

    rafId = requestAnimationFrame(render);

    return () => {
      unsub();
      cancelAnimationFrame(rafId);
    };
  }, [config, resolvedState, animFrame, hasSword, hasStaff, damageLevel]);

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
        transform: facing === -1 ? 'scaleX(-1)' : undefined,
      }}
      aria-label="Student combat avatar"
    />
  );
}
