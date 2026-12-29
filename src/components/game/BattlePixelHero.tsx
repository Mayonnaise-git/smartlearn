'use client';

import React, { useEffect, useRef } from 'react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import type { HeroAnimState } from '@/lib/game-engine/syntax-valley-physics';
import {
  CHARACTER_SPRITE_SIZE,
  getCompositeCharacterCanvas,
  getLeftHandWeaponAnchor,
  getSkinToneHexRamp,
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
  | 'chant'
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
  | 'CHANT'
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
const propLoadListeners = new Set<() => void>();
function subscribePropImagesLoaded(cb: () => void): () => void {
  propLoadListeners.add(cb);
  return () => {
    propLoadListeners.delete(cb);
  };
}
function getPropImage(src: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = propImageCache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => propLoadListeners.forEach((cb) => cb());
    img.onerror = () => propImageCache.delete(src);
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
    case 'chant':
      return 'CHANT';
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

// True 8-frame biomechanical walk & run cycles + full 8-frame physics jump arc
const WALK_CYCLE: CharacterSpritePose[] = [
  'walk1',
  'walk2',
  'walk3',
  'walk4',
  'walk5',
  'walk6',
  'walk7',
  'walk8',
];
const RUN_CYCLE: CharacterSpritePose[] = [
  'run1',
  'run2',
  'run3',
  'run4',
  'run5',
  'run6',
  'run7',
  'run8',
];
const JUMP_ASCENT_FRAMES: CharacterSpritePose[] = ['jump2', 'jump3', 'jump4', 'jump5'];

function resolveSpritePose(
  state: InternalHeroAnimState,
  frame: number,
  hasSword: boolean,
  hasStaff: boolean
): CharacterSpritePose {
  switch (state) {
    case 'WALK':
      return WALK_CYCLE[Math.abs(frame) % WALK_CYCLE.length];
    case 'RUN':
      return RUN_CYCLE[Math.abs(frame) % RUN_CYCLE.length];
    case 'JUMP_PREPARATION':
    case 'JUMP_ANTICIPATION':
      return 'jump1';
    case 'JUMP':
      return JUMP_ASCENT_FRAMES[Math.min(JUMP_ASCENT_FRAMES.length - 1, Math.max(0, frame))];
    case 'FALL':
      return 'jump6';
    case 'LAND':
      return 'jump7';
    case 'RECOVERY':
      return 'jump8';
    case 'INSPECT_PICKUP':
      return 'inspect_pickup';
    case 'COMBAT_PREP':
      return hasSword ? 'sword_idle' : 'combat_prep';
    case 'PICKUP':
      return frame === 0 ? 'inspect_pickup' : frame === 1 ? 'pull_lever' : 'sword_idle';
    case 'SWING': {
      // Attack 1: Powerful Overhead Cleave -> Low Sweeping Slash
      const f = frame % 5;
      if (f === 0) return hasSword ? 'sword_atk1' : 'slash_high';
      if (f === 1 || f === 2) return hasSword ? 'sword_atk3' : 'slash_low';
      return hasSword ? 'sword_idle' : 'action';
    }
    case 'QUICK_SLICE': {
      // Attack 2: Snappy Forward Lunge Thrust
      const f = frame % 5;
      if (f === 0) return hasSword ? 'sword_idle' : 'combat_prep';
      if (f === 1 || f === 2) return hasSword ? 'sword_atk2' : 'slash_low';
      return hasSword ? 'sword_atk3' : 'slash_high';
    }
    case 'JUMP_ATTACK': {
      // Attack 3: Aerial Overhead Cleave -> Sweeping Slash
      const f = frame % 5;
      if (f === 0) return 'jump3';
      if (f === 1) return hasSword ? 'sword_atk1' : 'slash_high';
      return hasSword ? 'sword_atk3' : 'slash_low';
    }
    case 'CHANT':
      return 'chant';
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
      return hasStaff ? 'staff_hold' : frame % 2 === 0 ? 'cheer' : 'jump3';
    case 'DANCE':
      return frame % 2 === 0 ? 'dance1' : 'dance2';
    case 'SHEEPISH':
      return 'sheepish';
    default:
      if (hasStaff) return 'staff_hold';
      if (hasSword && state !== 'CASUAL') return 'sword_idle';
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
  const spritePose = resolveSpritePose(state, frame, hasSword, hasStaff);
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
  // Full-size Arcane Blade & Arcane Logic Staff are baked directly into sword_idle/atk1-3 & staff_hold (ZERO floating overlays!)
  const drawX = Math.round((CW - CHARACTER_SPRITE_SIZE) / 2);
  const drawY = CH - CHARACTER_SPRITE_SIZE;
  ctx.drawImage(sprite, drawX, drawY, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);

  // Per-frame LEFT-HAND weapon attachment system (walk, run, jump, fall):
  // 1) Attach sword hilt strictly to the measured left-hand joint (hx, hy) at its natural wrist angle
  // 2) Draw live skin-tinted wrapped pixel-art fingers OVER the handle so the handle passes THROUGH the closed fist!
  if (
    hasSword &&
    (state === 'RUN' ||
      state === 'WALK' ||
      state === 'JUMP_PREPARATION' ||
      state === 'JUMP_ANTICIPATION' ||
      state === 'JUMP' ||
      state === 'FALL' ||
      state === 'LAND' ||
      state === 'RECOVERY')
  ) {
    const anchor = getLeftHandWeaponAnchor(config.gender, spritePose);
    const bladeImg = getPropImage('/images/syntax-valley/prop-arcane-blade.png');
    if (anchor && bladeImg) {
      const hx = drawX + anchor.x;
      const hy = drawY + anchor.y;
      const skin = getSkinToneHexRamp(config.skinTone || 'medium_light');

      // Layer 2: Sword anchored at its exact brown leather grip center (13, 43 inside 56x56 sprite)
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(anchor.angleRad);
      ctx.drawImage(bladeImg, -13, -43, 56, 56);
      ctx.restore();

      // Layer 3: Wrapped 2x pixel-art gripping fingers & knuckle outline OVER the handle (live skin-synced!)
      ctx.fillStyle = '#221814';
      ctx.fillRect(hx - 4, hy - 2, 10, 8);
      ctx.fillStyle = skin.base;
      ctx.fillRect(hx - 2, hy - 2, 6, 6);
      ctx.fillStyle = skin.highlight;
      ctx.fillRect(hx - 2, hy - 2, 4, 4);
      ctx.fillStyle = skin.shadow;
      ctx.fillRect(hx + 2, hy + 2, 2, 2);
    }
  }

  // Luminous crescent slash arc VFX during combat attacks
  const isAttacking =
    state === 'SWING' || state === 'QUICK_SLICE' || state === 'JUMP_ATTACK';
  if (isAttacking && (frame % 5 === 1 || frame % 5 === 2)) {
    ctx.save();
    ctx.translate(CW / 2, CH - 4);
    ctx.strokeStyle = frame % 5 === 1 ? '#E0F2FE' : '#38BDF8';
    ctx.lineWidth = frame % 5 === 1 ? 7 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(36, -74, 44, -Math.PI * 0.48, Math.PI * 0.42);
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
  frameSpeedMultiplier = 1,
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
  /** Optional multiplier (>1 slows down sprite frame cycling for calm library walks) */
  frameSpeedMultiplier?: number;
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
        ? 8
        : resolvedState === 'SWING' ||
            resolvedState === 'QUICK_SLICE' ||
            resolvedState === 'JUMP_ATTACK'
          ? 5
          : 4;
    const baseSpeedSec =
      resolvedState === 'RUN'
        ? 0.08
        : resolvedState === 'WALK'
          ? 0.11
          : resolvedState === 'DANCE'
            ? 0.28
            : resolvedState === 'SWING' || resolvedState === 'QUICK_SLICE'
              ? 0.115
              : 0.36;
    const speedSec = baseSpeedSec * frameSpeedMultiplier;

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
        } else if (resolvedState === 'CHANT') {
          // Grounded mystical spell-chanting pulse — feet planted, zero floating!
          const pulse = Math.sin(tSec * 3.8);
          sy = 1 + pulse * 0.014;
          sx = 1 - pulse * 0.01;
        } else if (resolvedState === 'CHEER') {
          // Crisp celebratory jump arc synced to jump/cheer frames!
          const hop = Math.max(0, Math.sin(tSec * 6.5));
          ty = -hop * 7;
          sy = 1 + (hop - 0.3) * 0.045;
          sx = 1 - (hop - 0.3) * 0.035;
        } else if (resolvedState === 'DANCE') {
          // Grounded rhythmic 2-beat dance — feet stay planted!
          const groove = Math.sin(tSec * 5.2);
          sy = 1 + Math.abs(groove) * 0.018;
          sx = 1 - Math.abs(groove) * 0.014;
          rotDeg = groove * 1.4;
        }

        const dirX = facing === -1 ? -1 : 1;
        el.style.transform = `translate3d(${(tx * dirX).toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${(dirX * sx).toFixed(4)}, ${sy.toFixed(4)}) rotate(${rotDeg.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(render);
    };

    const handleAssetLoaded = () => {
      const tSec = (performance.now() - startRef.current) / 1000;
      const activeFrame =
        animFrame !== undefined ? animFrame : Math.floor(tSec / speedSec) % maxFrames;
      redrawIfNeeded(activeFrame, true);
    };
    const unsub = subscribeCharacterSpritesLoaded(handleAssetLoaded);
    const unsubProps = subscribePropImagesLoaded(handleAssetLoaded);

    rafId = requestAnimationFrame(render);

    return () => {
      unsub();
      unsubProps();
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
