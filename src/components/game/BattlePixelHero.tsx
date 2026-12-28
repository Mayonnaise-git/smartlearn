'use client';

import React, { useEffect, useRef } from 'react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import type { HeroAnimState } from '@/lib/game-engine/syntax-valley-physics';
import {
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

// High-density 16-bit internal canvas matching exact 66:60 aspect ratio
const CW = 140;
const CH = 128;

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
  hasSword: boolean,
  damageLevel: 0 | 1 | 2 | 3,
  hasStaff: boolean
) {
  ctx.clearRect(0, 0, CW, CH);
  ctx.imageSmoothingEnabled = false;

  const spritePose = resolveSpritePose(state, frame);
  const sprite = getCompositeCharacterCanvas(config, spritePose);
  if (!sprite) return;

  // Dynamic per-state micro-motion (grounded flush at y = CH)
  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotRad = 0;

  if (state === 'IDLE' || state === 'CASUAL') {
    offsetY = frame % 4 < 2 ? 0 : 1.5;
  } else if (state === 'WALK') {
    offsetY = frame % 2 === 0 ? -2 : 0;
  } else if (state === 'RUN') {
    offsetY = frame % 2 === 0 ? -4 : 0;
    rotRad = 0.05;
  } else if (state === 'JUMP') {
    offsetY = -5;
    scaleY = 1.04;
    scaleX = 0.96;
  } else if (state === 'FALL') {
    offsetY = -2;
    rotRad = 0.04;
  } else if (state === 'LAND') {
    scaleX = 1.08;
    scaleY = 0.92;
  } else if (state === 'SWING' || state === 'QUICK_SLICE' || state === 'JUMP_ATTACK') {
    const f = frame % 5;
    offsetX = f === 1 || f === 2 ? 6 : f === 3 ? 3 : 0;
    offsetY = state === 'JUMP_ATTACK' ? -4 : 0;
    rotRad = f === 1 ? 0.06 : f === 2 ? 0.03 : 0;
  } else if (state === 'HURT' || state === 'SHOCKED') {
    offsetX = frame % 2 === 0 ? -3 : -1;
    rotRad = -0.05;
  } else if (state === 'KNEEL_WEEP') {
    offsetY = 6;
    scaleY = 0.92;
  } else if (state === 'CHEER') {
    offsetY = frame % 2 === 0 ? -5 : 0;
  } else if (state === 'DANCE') {
    offsetY = frame % 2 === 0 ? -4 : 0;
    rotRad = frame % 4 < 2 ? -0.05 : 0.05;
  }

  // Soft grounded shadow under feet
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 22, 0.34)';
  ctx.beginPath();
  ctx.ellipse(CW / 2 + offsetX * 0.4, CH - 3, 24 * scaleX, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw the 16-bit composited character grounded at bottom center
  ctx.save();
  ctx.translate(CW / 2 + offsetX, CH - 2 + offsetY);
  if (rotRad !== 0) ctx.rotate(rotRad);
  ctx.scale(scaleX, scaleY);
  ctx.drawImage(sprite, -64, -124, 128, 128);

  // Subtle pixel shades for 'cool' expression on neutral/walk poses
  if (
    config.expression === 'cool' &&
    (spritePose === 'idle' || spritePose === 'walk1' || spritePose === 'walk2')
  ) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-3, -90, 19, 5);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-1, -89, 5, 2);
    ctx.fillRect(9, -89, 5, 2);
  }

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
        ctx.translate(22, -60);
        ctx.rotate(swingAngle);
        const wSz = hasStaff ? 54 : 46;
        ctx.drawImage(weaponImg, -6, -wSz + 10, wSz, wSz);
      } else {
        // Ready-stance weapon held naturally at right hand
        ctx.translate(16, -54);
        ctx.rotate(hasStaff ? 0.12 : 0.28);
        const wSz = hasStaff ? 48 : 36;
        ctx.drawImage(weaponImg, -4, -wSz + 10, wSz, wSz);
      }
      ctx.restore();
    }
  }

  // Luminous crescent slash arc VFX during combat attacks
  if (isAttacking && (frame % 5 === 1 || frame % 5 === 2)) {
    ctx.save();
    ctx.strokeStyle = frame % 5 === 1 ? '#E0F2FE' : '#38BDF8';
    ctx.lineWidth = frame % 5 === 1 ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(24, -62, 34, -Math.PI * 0.48, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Subtle red battle-damage flash tint when hurt
  if (state === 'HURT' && frame % 2 === 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.fillRect(0, 0, CW, CH);
    ctx.restore();
  }

  // Damage scrape marks when hearts are low
  if (damageLevel >= 2 && state !== 'CHEER' && state !== 'DANCE') {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.fillRect(CW / 2 + 6, 46, 5, 2);
    if (damageLevel >= 3) {
      ctx.fillRect(CW / 2 - 12, 62, 4, 2);
    }
  }

  // Sheepish confession pale-blue sweat drop (Realm 5 Defeat!)
  if (state === 'SHEEPISH') {
    const dropY = 26 + (frame % 2) * 3;
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(CW / 2 + 17, dropY, 4, 7);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(CW / 2 + 18, dropY + 1, 2, 5);
  }

  // Celebratory sparkles & music notes for Cheer / Dance
  if (state === 'CHEER' || state === 'DANCE') {
    const sp = frame % 2 === 0 ? 0 : -4;
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(CW / 2 - 34, 20 + sp, 6, 2);
    ctx.fillRect(CW / 2 - 32, 18 + sp, 2, 6);
    ctx.fillRect(CW / 2 + 30, 14 - sp, 6, 2);
    ctx.fillRect(CW / 2 + 32, 12 - sp, 2, 6);
    if (state === 'DANCE') {
      const ny = 10 + (frame % 4 < 2 ? 0 : -4);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(CW / 2 + 26, ny, 3, 9);
      ctx.fillRect(CW / 2 + 26, ny, 8, 2);
      ctx.fillRect(CW / 2 + 22, ny + 7, 6, 4);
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
  /** Optional physics-driven frame index (disables internal interval timer when provided) */
  animFrame?: number;
  facing?: 1 | -1;
  hasSword?: boolean;
  hasStaff?: boolean;
  damageLevel?: 0 | 1 | 2 | 3;
  scale?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resolvedState = animState ?? mapPoseToAnimState(pose);

  useEffect(() => {
    preloadCharacterSprites(config);
  }, [config]);

  // Physics-driven immediate draw when animFrame is supplied
  useEffect(() => {
    if (animFrame === undefined) return;
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawHeroFrame(ctx, config, resolvedState, animFrame, hasSword, damageLevel, hasStaff);
    };
    draw();
    return subscribeCharacterSpritesLoaded(draw);
  }, [config, resolvedState, animFrame, hasSword, hasStaff, damageLevel]);

  // Self-timed fallback loop (used in intro/victory/defeat cutscenes)
  useEffect(() => {
    if (animFrame !== undefined) return;
    let localFrame = 0;
    const maxFrames =
      resolvedState === 'WALK' || resolvedState === 'RUN'
        ? 6
        : resolvedState === 'SWING' ||
            resolvedState === 'QUICK_SLICE' ||
            resolvedState === 'JUMP_ATTACK'
          ? 5
          : 4;
    const speedMs =
      resolvedState === 'RUN'
        ? 95
        : resolvedState === 'WALK'
          ? 145
          : resolvedState === 'DANCE'
            ? 210
            : resolvedState === 'SWING' || resolvedState === 'QUICK_SLICE'
              ? 110
              : 400;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawHeroFrame(ctx, config, resolvedState, localFrame, hasSword, damageLevel, hasStaff);
    };

    draw();
    const unsub = subscribeCharacterSpritesLoaded(draw);
    const timer = window.setInterval(() => {
      localFrame = (localFrame + 1) % maxFrames;
      draw();
    }, speedMs);

    return () => {
      unsub();
      window.clearInterval(timer);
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
