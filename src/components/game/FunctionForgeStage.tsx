'use client';

import React, { useEffect, useRef } from 'react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { getSkinTintedHandDrawable } from '@/lib/game-engine/hand-skin-tint';
import {
  FORGE_ELEMENTS,
  FORGE_STATIC_ASSETS,
  FORGE_STONES,
  FORGE_WEAPONS,
  type ForgeWeaponType,
  getForgeElementStoneSrc,
  getForgeStoneSrc,
} from '@/lib/game-engine/function-forge-assets';
import {
  FORGE_TIERS,
  type GeneratedForgeOrder,
} from '@/lib/game-engine/function-forge-bank';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import {
  RealmAspectStageShell,
  RealmStageHudOverlay,
} from '@/components/game/RealmUiStandard';

export type ForgeStageAnimState =
  | 'entering'
  | 'idle'
  | 'carving'
  | 'embedding'
  | 'purifying'
  | 'socketed'
  | 'cracked';

interface FunctionForgeStageProps {
  order: GeneratedForgeOrder;
  animState: ForgeStageAnimState;
  hoverIntensity: number; // 0..1 subtle glow while hovering options
  isFatalCrack?: boolean; // true ONLY when last life is lost (triggers full explosion)
  smithDialogue: string;
  characterConfig?: CharacterConfig;
  onEnterComplete?: () => void;
  onCarveComplete?: () => void;
  onEmbedComplete?: () => void;
  onPurifyComplete?: () => void;
  onCrackComplete?: () => void;
}

interface SparkParticle {
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape?: 'pixel' | 'neon_spark' | 'neon_mote' | 'neon_glint';
  gravity?: number;
  drag?: number;
  swayPhase?: number;
  swayAmp?: number;
}

const CANVAS_W = 1365;
const CANVAS_H = 420;

// Cutting mat zones calibrated to panoramic 1493x640 workbench-bg.png cover-fit at 1820/560 ratio
const WEAPON_CENTER_X = 682;
const WEAPON_CENTER_Y = 258;

// Twilight castle window & flat empty stone windowsill (right of potted plant)
const WINDOW_ENTRY_X = 646;
const WINDOW_ENTRY_Y = -58; // Starts cleanly outside/above the window arch (no fade-in needed!)
const WINDOW_SILL_X = 656;
const WINDOW_SILL_Y = 170;

// Uniform heroic real-world weapon scaling across Easy, Intermediate, Advanced, and Eden Realms
const WEAPON_PHYSICAL_BOUNDS: Record<ForgeWeaponType, { maxW: number; maxH: number }> = {
  staff: { maxW: 535, maxH: 232 },
  sword: { maxW: 515, maxH: 224 },
  bow: { maxW: 515, maxH: 260 },
  axe: { maxW: 435, maxH: 264 },
  dagger: { maxW: 375, maxH: 160 },
};

const STONE_MAT_X = 682;
const STONE_MAT_Y = 358;
const STONE_SIZE = 74;

// Two glowing crystal compartments ONLY in the left wooden rune box (never the screws/bolts compartments)
const RUNE_BOX_CRYSTAL_COMPARTMENTS = [
  { x: 66, y: 288 }, // Top-left cyan crystals compartment
  { x: 142, y: 272 }, // Top-middle blue/amber crystals compartment
] as const;

// Exact flipped middle-of-handle grip coordinates per weapon type so Master Runesmith's closed fist wraps cleanly around the grip!
const WEAPON_HANDLE_GRIP: Record<ForgeWeaponType, { x: number; y: number }> = {
  sword: { x: 0.85, y: 0.50 },
  dagger: { x: 0.84, y: 0.50 },
  axe: { x: 0.72, y: 0.48 },
  staff: { x: 0.70, y: 0.50 },
  bow: { x: 0.64, y: 0.44 },
};

// Normalized anchor points on the extended-sleeve hand sprites
const CHISEL_TIP_ANCHOR_X = 0.010;
const CHISEL_TIP_ANCHOR_Y = 0.485;
const CHISEL_DRAW_W = 356;
const CHISEL_DRAW_H = 364;

const PINCH_ANCHOR_X = 0.095;
const PINCH_ANCHOR_Y = 0.148;
const PINCH_DRAW_W = 342;
const PINCH_DRAW_H = 360;

const LEFT_STEADY_DRAW_W = 316;
const LEFT_STEADY_DRAW_H = 331;
const LEFT_STEADY_IDLE_X = 334;
const LEFT_STEADY_IDLE_Y = 266;

// Adventurer's left hand gripping finished weapon (931x921 -> natural 340x336)
const LEFT_GRIP_DRAW_W = 340;
const LEFT_GRIP_DRAW_H = 336;
const LEFT_GRIP_AX = 0.84;
const LEFT_GRIP_AY = 0.20;

// Exact interior opening of the embedded left chest on workbench-bg-chest-open.png (1365x420 cover-fit)
const CHEST_OPENING_X = 188;
const CHEST_OPENING_Y = 176;
const CHEST_FRONT_RIM_Y = 206;

// Master Runesmith's pixel-locked 3-frame diagonal LEFT ARM (1256x717 at 0.61x natural unstretched scale):
// smith-left-grip.png -> smith-left-release.png -> smith-left-open.png share the exact same crop box (0px forearm/bracer shift!).
const SMITH_LEFT_W = 766;
const SMITH_LEFT_H = 437;
const SMITH_LEFT_AX = 0.205; // Dead-center of the overhand curled fingers/palm enclosing the weapon handle
const SMITH_LEFT_AY = 0.687;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function smootherstep(t: number): number {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

export function FunctionForgeStage({
  order,
  animState,
  hoverIntensity,
  isFatalCrack = false,
  smithDialogue,
  characterConfig,
  onEnterComplete,
  onCarveComplete,
  onEmbedComplete,
  onPurifyComplete,
  onCrackComplete,
}: FunctionForgeStageProps) {
  const isFemale = characterConfig?.gender === 'female';
  const skinTone = characterConfig?.skinTone ?? 'medium_light';
  const handProfileRef = useRef({ isFemale, skinTone });
  handProfileRef.current = { isFemale, skinTone };
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const glowSpriteCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const phaseStartRef = useRef<number>(performance.now());
  const phaseFiredRef = useRef<boolean>(false);
  const lastClinkIdxRef = useRef<number>(-1);
  const lastIdleDustRef = useRef<number>(0);
  const lastElemPartRef = useRef<number>(0);
  const soundFlagsRef = useRef({
    weaponThud: false,
    crowCaw1: false,
    crowDrop: false,
    crowCaw2: false,
  });
  const particlesRef = useRef<SparkParticle[]>([]);

  // Offscreen buffers for recessed glyph compositing, progressive stroke mask & shadows
  const glyphBufferRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const shadowBufferRef = useRef<HTMLCanvasElement | null>(null);

  const callbacksRef = useRef({
    onEnterComplete,
    onCarveComplete,
    onEmbedComplete,
    onPurifyComplete,
    onCrackComplete,
  });
  callbacksRef.current = {
    onEnterComplete,
    onCarveComplete,
    onEmbedComplete,
    onPurifyComplete,
    onCrackComplete,
  };

  const getImage = (src: string): HTMLImageElement | null => {
    const cache = imgCacheRef.current;
    const existing = cache.get(src);
    if (existing) {
      return existing.complete && existing.naturalWidth > 0 ? existing : null;
    }
    const img = new Image();
    img.onerror = () => cache.delete(src);
    img.src = src;
    cache.set(src, img);
    return null;
  };

  // Cached luminous neon radial glow sprite (hot white core -> vivid neon halo -> smooth zero edge)
  const getNeonGlowSprite = (color: string): HTMLCanvasElement => {
    const cached = glowSpriteCacheRef.current.get(color);
    if (cached) return cached;
    const off = document.createElement('canvas');
    off.width = 32;
    off.height = 32;
    const octx = off.getContext('2d');
    if (octx) {
      const grad = octx.createRadialGradient(16, 16, 0.5, 16, 16, 16);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.22, color);
      grad.addColorStop(0.55, `${color}66`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, 32, 32);
    }
    glowSpriteCacheRef.current.set(color, off);
    return off;
  };

  // Resolve rune stone sprite: Eden Realm uses Eden Purity stones; Easy (non-Eden) uses random elemental colors; Intermediate/Advanced use Dread/Blight
  const resolveStoneSrc = () =>
    order.isEdenCursedFinale
      ? getForgeStoneSrc('eden', order.stoneId)
      : order.question.tier === 'easy'
        ? getForgeElementStoneSrc(order.element, order.stoneId)
        : getForgeStoneSrc(order.stoneRealm, order.stoneId);

  // Preload current order's assets + static workbench assets
  useEffect(() => {
    const stoneSrc = resolveStoneSrc();
    const weaponSrc = FORGE_WEAPONS[order.weaponTier][order.weaponType].src;
    const urls = [
      FORGE_STATIC_ASSETS.workbenchBg,
      FORGE_STATIC_ASSETS.workbenchBgChestOpen,
      FORGE_STATIC_ASSETS.chestBaseOpen,
      FORGE_STATIC_ASSETS.chestLidOpen,
      FORGE_STATIC_ASSETS.chestLidClosed,
      FORGE_STATIC_ASSETS.handLeftSteady,
      FORGE_STATIC_ASSETS.handLeftGrip,
      FORGE_STATIC_ASSETS.handRightChisel,
      FORGE_STATIC_ASSETS.handRightEmbed,
      FORGE_STATIC_ASSETS.handLeftSteadyFemale,
      FORGE_STATIC_ASSETS.handLeftGripFemale,
      FORGE_STATIC_ASSETS.handRightChiselFemale,
      FORGE_STATIC_ASSETS.handRightEmbedFemale,
      FORGE_STATIC_ASSETS.handSmith,
      FORGE_STATIC_ASSETS.handSmithRelease,
      FORGE_STATIC_ASSETS.handSmithGrip,
      FORGE_STATIC_ASSETS.handSmithThumbsUp,
      FORGE_STATIC_ASSETS.handSmithThumbsDown,
      FORGE_STATIC_ASSETS.crowFlyIn,
      FORGE_STATIC_ASSETS.crowPerchCaw,
      FORGE_STATIC_ASSETS.crowTakeoffCaw,
      FORGE_STATIC_ASSETS.crowFlyOut,
      FORGE_STATIC_ASSETS.vfxChiselSparks,
      FORGE_STATIC_ASSETS.vfxSocketIgnition,
      FORGE_STATIC_ASSETS.vfxRuneCrack,
      FORGE_STATIC_ASSETS.vfxEdenPurify,
      stoneSrc,
      weaponSrc,
      order.glyph.src,
    ];
    if (order.isEdenCursedFinale) {
      urls.push(FORGE_WEAPONS.eden_cleansed[order.weaponType].src);
    }
    urls.forEach((u) => {
      if (!imgCacheRef.current.has(u)) {
        const img = new Image();
        img.onerror = () => imgCacheRef.current.delete(u);
        img.src = u;
        imgCacheRef.current.set(u, img);
      }
    });
  }, [order]);

  // Reset phase timer, sound flags, and reveal mask when animState or order changes
  useEffect(() => {
    phaseStartRef.current = performance.now();
    phaseFiredRef.current = false;
    lastClinkIdxRef.current = -1;
    soundFlagsRef.current = {
      weaponThud: false,
      crowCaw1: false,
      crowDrop: false,
      crowCaw2: false,
    };

    if (animState === 'entering') {
      if (!maskCanvasRef.current) {
        const mc = document.createElement('canvas');
        mc.width = 96;
        mc.height = 96;
        maskCanvasRef.current = mc;
      }
      const mctx = maskCanvasRef.current.getContext('2d');
      mctx?.clearRect(0, 0, 96, 96);
      if (!order.isRareBlackRune) {
        pixelSfx.playStoneScrape();
      }
    } else if (animState === 'idle') {
      if (!maskCanvasRef.current) {
        const mc = document.createElement('canvas');
        mc.width = 96;
        mc.height = 96;
        maskCanvasRef.current = mc;
      }
    } else if (animState === 'cracked') {
      pixelSfx.playRuneCrack();
      if (isFatalCrack) {
        for (let i = 0; i < 34; i += 1) {
          const ang = (Math.PI * 2 * i) / 34 + Math.random() * 0.25;
          const spd = 2.2 + Math.random() * 5.2;
          particlesRef.current.push({
            x: STONE_MAT_X,
            y: STONE_MAT_Y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 1.6,
            life: 0,
            maxLife: 30 + Math.random() * 22,
            size: 3.5 + Math.random() * 5,
            color: i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#1e1b2e' : '#f97316',
          });
        }
      } else {
        for (let i = 0; i < 12; i += 1) {
          const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
          const spd = 0.8 + Math.random() * 2.1;
          particlesRef.current.push({
            x: STONE_MAT_X + (Math.random() - 0.5) * 14,
            y: STONE_MAT_Y + (Math.random() - 0.5) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.5,
            life: 0,
            maxLife: 22 + Math.random() * 14,
            size: 2.5 + Math.random() * 3,
            color: i % 2 === 0 ? '#94a3b8' : '#475569',
          });
        }
      }
    } else if (animState === 'purifying') {
      pixelSfx.playEdenPurify();
      for (let i = 0; i < 34; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.0 + Math.random() * 5.2;
        particlesRef.current.push({
          x: WEAPON_CENTER_X,
          y: WEAPON_CENTER_Y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          life: 0,
          maxLife: 36 + Math.random() * 24,
          size: 3 + Math.random() * 5,
          color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#34d399' : '#e0f2fe',
        });
      }
    }
  }, [animState, order.orderNumber, order.isRareBlackRune, isFatalCrack]);

  useEffect(() => {
    let rafId = 0;

    const drawSilhouetteContactShadow = (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      x: number,
      y: number,
      w: number,
      h: number,
      flipped: boolean,
      liftPx: number,
      rotRad = 0
    ) => {
      if (!shadowBufferRef.current) {
        shadowBufferRef.current = document.createElement('canvas');
      }
      const sb = shadowBufferRef.current;
      const bw = Math.max(2, Math.ceil(w));
      const bh = Math.max(2, Math.ceil(h));
      if (sb.width !== bw || sb.height !== bh) {
        sb.width = bw;
        sb.height = bh;
      }
      const sctx = sb.getContext('2d');
      if (!sctx) return;

      sctx.clearRect(0, 0, bw, bh);
      sctx.save();
      sctx.imageSmoothingEnabled = false;
      if (flipped) {
        sctx.translate(bw, 0);
        sctx.scale(-1, 1);
      }
      sctx.drawImage(img, 0, 0, bw, bh);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = '#06040a';
      sctx.fillRect(0, 0, bw, bh);
      sctx.restore();

      const drawAt = (ox: number, oy: number, alpha: number, blurPx: number) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        if (blurPx > 0) ctx.filter = `blur(${blurPx}px)`;
        ctx.translate(x + w / 2 + ox, y + h / 2 + oy);
        if (rotRad !== 0) ctx.rotate(rotRad);
        ctx.drawImage(sb, -w / 2, -h / 2, w, h);
        ctx.restore();
      };

      if (liftPx < 10) {
        drawAt(2, 3, Math.max(0, 0.46 * (1 - liftPx / 10)), 0);
      }
      drawAt(
        5 + liftPx * 0.35,
        6 + liftPx * 0.55,
        Math.max(0.14, 0.36 - liftPx * 0.004),
        Math.round(2 + liftPx * 0.14)
      );
    };

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      try {
        const elapsedMs = Math.max(0, now - phaseStartRef.current);
        const stoneGeom = FORGE_STONES[order.stoneId - 1] || { id: 1, cx: 0.5, cy: 0.5, r: 0.32 };
        const runTierCfg = FORGE_TIERS[order.question.tier];
        const isEasyRandom = order.question.tier === 'easy' && !order.isEdenCursedFinale;
        const easyElem = FORGE_ELEMENTS[order.element];
        // Active rune glow & crisp spark palette (Easy: random stone color; Intermediate/Advanced: designated tier color)
        const elemMeta = isEasyRandom
          ? easyElem
          : order.isEdenCursedFinale
            ? {
                core: '#ecfdf5',
                glow: '#34d399',
                groove: '#064e3b',
                particleColors: ['#ffffff', '#fde047', '#34d399'] as [string, string, string],
              }
            : {
                core: '#ffffff',
                glow: runTierCfg.glowHex,
                groove: runTierCfg.grooveHex,
                particleColors: ['#ffffff', '#fde047', runTierCfg.glowHex] as [string, string, string],
              };

        // Screen shake on crack/explosion, socket lock-in press, or Eden purification
        let shakeX = 0;
        let shakeY = 0;
        if (animState === 'cracked' && elapsedMs < (isFatalCrack ? 560 : 240)) {
          const dur = isFatalCrack ? 560 : 240;
          const mag = (1 - elapsedMs / dur) * (isFatalCrack ? 11 : 4.5);
          shakeX = (Math.random() - 0.5) * mag * 2;
          shakeY = (Math.random() - 0.5) * mag * 2;
        } else if (animState === 'purifying' && elapsedMs < 500) {
          const mag = (1 - elapsedMs / 500) * 8;
          shakeX = (Math.random() - 0.5) * mag * 2;
          shakeY = (Math.random() - 0.5) * mag * 2;
        } else if (animState === 'embedding' && elapsedMs > 820 && elapsedMs < 960) {
          const mag = (1 - (elapsedMs - 820) / 140) * 4;
          shakeX = (Math.random() - 0.5) * mag * 2;
          shakeY = (Math.random() - 0.5) * mag * 2;
        }

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.translate(shakeX, shakeY);

        // 1. Workbench POV Background (100% pixel-locked scenery — NEVER darkens or shifts background color!)
        // During socketed stowage, ONLY the hinged chest lid animates with a smooth elastic jelly squash-and-stretch!
        const bgClosedImg = getImage(FORGE_STATIC_ASSETS.workbenchBg);
        const bgOpenImg = getImage(FORGE_STATIC_ASSETS.workbenchBgChestOpen);
        const chestBaseOpenImg = getImage(FORGE_STATIC_ASSETS.chestBaseOpen);
        const chestLidOpenImg = getImage(FORGE_STATIC_ASSETS.chestLidOpen);
        const chestLidClosedImg = getImage(FORGE_STATIC_ASSETS.chestLidClosed);

        let bgDrawX = 0;
        let bgDrawY = 0;
        let bgDrawW = CANVAS_W;
        let bgDrawH = CANVAS_H;
        let bgScale = 1;
        if (bgClosedImg) {
          bgScale = Math.max(CANVAS_W / bgClosedImg.naturalWidth, CANVAS_H / bgClosedImg.naturalHeight);
          bgDrawW = bgClosedImg.naturalWidth * bgScale;
          bgDrawH = bgClosedImg.naturalHeight * bgScale;
          bgDrawX = (CANVAS_W - bgDrawW) / 2;
          bgDrawY = Math.min(0, (CANVAS_H - bgDrawH) * 0.9);
          ctx.drawImage(bgClosedImg, bgDrawX, bgDrawY, bgDrawW, bgDrawH);

          // Smooth elastic jelly chest open & close (0% background darkening, 0% scenery color wash!)
          if (animState === 'socketed' && elapsedMs >= 140 && elapsedMs < 1960 && chestBaseOpenImg) {
            // Chest cutout origin in workbench-bg.png is (0, 140), size (440, 340)
            const patchX = bgDrawX;
            const patchY = bgDrawY + 140 * bgScale;
            const patchW = 440 * bgScale;
            const patchH = 340 * bgScale;

            // Back hinge pivot in workbench coords: (185, 326) -> local (185, 186) inside 440x340 patch
            const hingeCanvasX = bgDrawX + 185 * bgScale;
            const hingeCanvasY = bgDrawY + 326 * bgScale;
            // Closed lid rim pivot in workbench coords: (235, 376)
            const closedPivotX = bgDrawX + 235 * bgScale;
            const closedPivotY = bgDrawY + 376 * bgScale;

            // Draw pixel-identical open chest base (same wall, same table, same base — reveals dark hollow interior)
            ctx.drawImage(chestBaseOpenImg, patchX, patchY, patchW, patchH);

            if (elapsedMs < 220 && chestLidClosedImg) {
              // Phase 1: Soft anticipation jelly dip before popping open
              const u = clamp01((elapsedMs - 140) / 80);
              const dip = Math.sin(u * Math.PI * 0.5);
              const sx = 1 + 0.035 * dip;
              const sy = 1 - 0.11 * dip;
              ctx.save();
              ctx.translate(closedPivotX, closedPivotY);
              ctx.scale(sx, sy);
              ctx.drawImage(
                chestLidClosedImg,
                patchX - closedPivotX,
                patchY - closedPivotY,
                patchW,
                patchH
              );
              ctx.restore();
            } else if (elapsedMs < 500 && chestLidOpenImg) {
              // Phase 2: Juicy damped elastic jelly spring opening from the back hinge!
              const u = clamp01((elapsedMs - 220) / 280);
              const spring = 1 - Math.exp(-6.2 * u) * Math.cos(u * Math.PI * 2.5);
              const sy = Math.max(0.08, 0.12 + 0.88 * spring);
              const overshoot = sy - 1;
              const sx = 1 - overshoot * 0.42;
              ctx.save();
              ctx.translate(hingeCanvasX, hingeCanvasY);
              ctx.scale(sx, sy);
              ctx.drawImage(
                chestLidOpenImg,
                patchX - hingeCanvasX,
                patchY - hingeCanvasY,
                patchW,
                patchH
              );
              ctx.restore();
            } else if (elapsedMs < 1600 && chestLidOpenImg) {
              // Phase 3: Cleanly open at rest while weapon tucks inside
              ctx.drawImage(chestLidOpenImg, patchX, patchY, patchW, patchH);
            } else if (elapsedMs < 1760 && chestLidOpenImg) {
              // Phase 4: Smooth gravity-eased jelly swing shut into the back hinge
              const u = clamp01((elapsedMs - 1600) / 160);
              const sy = Math.max(0.02, 1 - u * u * u + Math.sin(u * Math.PI) * 0.06);
              const sx = 1 + (1 - sy) * 0.04;
              ctx.save();
              ctx.translate(hingeCanvasX, hingeCanvasY);
              ctx.scale(sx, sy);
              ctx.drawImage(
                chestLidOpenImg,
                patchX - hingeCanvasX,
                patchY - hingeCanvasY,
                patchW,
                patchH
              );
              ctx.restore();
            } else if (chestLidClosedImg) {
              // Phase 5: Soft elastic jelly squash-and-settle as the lid latches shut!
              const u = clamp01((elapsedMs - 1760) / 200);
              const bounce = Math.exp(-5.5 * u) * Math.sin(u * Math.PI * 2.5);
              const sy = 1 - 0.12 * Math.exp(-6 * u) * Math.cos(u * Math.PI * 2.5) + 0.03 * bounce;
              const sx = 1 + (1 - sy) * 0.48;
              ctx.save();
              ctx.translate(closedPivotX, closedPivotY);
              ctx.scale(sx, sy);
              ctx.drawImage(
                chestLidClosedImg,
                patchX - closedPivotX,
                patchY - closedPivotY,
                patchW,
                patchH
              );
              ctx.restore();
            }
          }
        } else {
          ctx.fillStyle = '#141923';
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        // Consistent subtle warm-lamp workbench shading (never changes color for Crow!)
        const washGrad = ctx.createRadialGradient(340, 80, 40, 682, 260, 720);
        if (order.isEdenCursedFinale && animState !== 'socketed') {
          washGrad.addColorStop(0, 'rgba(255, 220, 140, 0.08)');
          washGrad.addColorStop(0.55, 'rgba(88, 28, 135, 0.12)');
          washGrad.addColorStop(1, 'rgba(15, 5, 24, 0.36)');
        } else if (order.isEdenCursedFinale && animState === 'socketed') {
          washGrad.addColorStop(0, 'rgba(110, 231, 183, 0.14)');
          washGrad.addColorStop(0.6, 'rgba(253, 224, 71, 0.08)');
          washGrad.addColorStop(1, 'rgba(6, 30, 26, 0.22)');
        } else {
          washGrad.addColorStop(0, 'rgba(255, 225, 160, 0.07)');
          washGrad.addColorStop(1, 'rgba(6, 10, 18, 0.20)');
        }
        ctx.fillStyle = washGrad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // 2. Active Weapon Setup
        const showCleansed =
          order.isEdenCursedFinale &&
          (animState === 'socketed' || (animState === 'purifying' && elapsedMs > 460));
        const activeWeaponTier = showCleansed ? 'eden_cleansed' : order.weaponTier;
        const weaponMeta = FORGE_WEAPONS[activeWeaponTier][order.weaponType];
        const weaponImg = getImage(weaponMeta.src);
        const physBounds = WEAPON_PHYSICAL_BOUNDS[order.weaponType];

        let wDrawW = physBounds.maxW;
        let wDrawH = physBounds.maxH;
        if (weaponImg) {
          const scale = Math.min(
            physBounds.maxW / weaponImg.naturalWidth,
            physBounds.maxH / weaponImg.naturalHeight
          );
          wDrawW = Math.round(weaponImg.naturalWidth * scale);
          wDrawH = Math.round(weaponImg.naturalHeight * scale);
        }

        // Order #1: weapon is already resting flat on the mat;
        // Order #2+: Clean, 100%-opaque 3-frame diagonal LEFT ARM weapon placement (zero ghosting/alpha flicker!):
        //   0..980ms:    Continuous smooth diagonal carry & lower onto the mat (smith-left-grip.png -> grounded thud!)
        //   980..1120ms: Grounded weight-transfer pause (weapon 100% stationary on mat)
        //   1120..1280ms: Crisp pixel-locked switch to curved release hand (smith-left-release.png) lifting slightly off handle
        //   1280..1920ms: Crisp pixel-locked switch to open hand (smith-left-open.png) gliding smoothly off-screen upper-right
        const smithDeliversWeapon = order.orderNumber > 1;
        const handleNorm = WEAPON_HANDLE_GRIP[order.weaponType];

        const restWeaponX = WEAPON_CENTER_X - wDrawW / 2;
        const restWeaponY = WEAPON_CENTER_Y - wDrawH / 2;
        const restHandleX = restWeaponX + wDrawW * handleNorm.x;
        const restHandleY = restWeaponY + wDrawH * handleNorm.y;

        let gripX = restHandleX;
        let gripY = restHandleY;
        let gripAngle = 0;
        let weaponLift = 0;
        let weaponTilt = 0;
        let handShadowLift = 12;
        let smithImg: HTMLImageElement | null = null;

        let wCenterX = WEAPON_CENTER_X;
        let wCenterY = WEAPON_CENTER_Y;

        const smithGripImg = getImage(FORGE_STATIC_ASSETS.handSmithGrip);
        const smithReleaseImg = getImage(FORGE_STATIC_ASSETS.handSmithRelease);
        const smithOpenImg = getImage(FORGE_STATIC_ASSETS.handSmith);
        const smithThumbsUpImg = getImage(FORGE_STATIC_ASSETS.handSmithThumbsUp);
        const smithThumbsDownImg = getImage(FORGE_STATIC_ASSETS.handSmithThumbsDown);
        const leftGripSrc = handProfileRef.current.isFemale
          ? FORGE_STATIC_ASSETS.handLeftGripFemale
          : FORGE_STATIC_ASSETS.handLeftGrip;
        const leftGripImg = getSkinTintedHandDrawable(
          leftGripSrc,
          getImage(leftGripSrc),
          handProfileRef.current.skinTone
        );

        // Chest stowage state when a weapon is successfully socketed (adventurer's left hand tucks it inside the embedded left chest!)
        let weaponScale = 1;
        let weaponAlpha = 1;
        let weaponHidden = false;
        let stowHandVisible = false;
        let stowHandX = 0;
        let stowHandY = 0;
        let stowHandAngle = 0;
        let tuckIntoChest = false;

        if (animState === 'socketed') {
          const stowGripX = WEAPON_CENTER_X - wDrawW * 0.14;
          const stowGripY = WEAPON_CENTER_Y + 4;
          const handOffX = 110;
          const handOffY = CANVAS_H + 110;

          if (elapsedMs < 380) {
            // Smooth hinge-open sparkle puff as the brass latch releases
            if (elapsedMs >= 200 && lastClinkIdxRef.current < 130) {
              lastClinkIdxRef.current = 130;
              for (let i = 0; i < 10; i += 1) {
                const px = CHEST_OPENING_X + (Math.random() - 0.5) * 110;
                const py = CHEST_FRONT_RIM_Y - 4;
                particlesRef.current.push({
                  x: px,
                  y: py,
                  prevX: px,
                  prevY: py,
                  vx: (Math.random() - 0.5) * 0.9,
                  vy: -0.8 - Math.random() * 1.4,
                  life: 0,
                  maxLife: 24 + Math.random() * 14,
                  size: 7 + Math.random() * 6,
                  color: i % 2 === 0 ? '#fde047' : '#fbbf24',
                  shape: 'neon_mote',
                  gravity: -0.015,
                  drag: 0.97,
                  swayPhase: Math.random() * Math.PI * 2,
                  swayAmp: 0.2,
                });
              }
            }
          } else if (elapsedMs < 720) {
            // Adventurer's left gripping hand reaches smoothly onto the finished weapon
            stowHandVisible = true;
            const t = smootherstep((elapsedMs - 380) / 340);
            stowHandX = quadBezier(handOffX, 340, stowGripX, t);
            stowHandY = quadBezier(handOffY, 370, stowGripY, t);
            stowHandAngle = -0.18 * (1 - t);
          } else if (elapsedMs < 1360) {
            // Adventurer's left hand lifts the finished weapon + locked rune stone and carries it up-left to the open chest!
            stowHandVisible = true;
            const t = smootherstep((elapsedMs - 720) / 640);
            const ctrlX = (WEAPON_CENTER_X + CHEST_OPENING_X) * 0.5 - 30;
            const ctrlY = Math.min(WEAPON_CENTER_Y, CHEST_OPENING_Y) - 62;
            wCenterX = quadBezier(WEAPON_CENTER_X, ctrlX, CHEST_OPENING_X, t);
            wCenterY = quadBezier(WEAPON_CENTER_Y, ctrlY, CHEST_OPENING_Y - 12, t);
            weaponScale = 1 - t * 0.66;
            weaponTilt = -0.26 * t;
            weaponLift = Math.sin(t * Math.PI) * 32;
            stowHandX = wCenterX - wDrawW * 0.14 * weaponScale;
            stowHandY = wCenterY + 4 * weaponScale;
            stowHandAngle = weaponTilt * 0.65;
          } else if (elapsedMs < 1620) {
            // Weapon slides smoothly DOWN inside the embedded chest interior behind the isometric front brass rim; hand retracts
            tuckIntoChest = true;
            stowHandVisible = true;
            const t = smootherstep((elapsedMs - 1360) / 260);
            wCenterX = CHEST_OPENING_X - t * 8;
            wCenterY = CHEST_OPENING_Y - 12 + t * 52;
            weaponScale = 0.34 * (1 - t * 0.38);
            weaponTilt = -0.26 - t * 0.12;
            weaponAlpha = Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.55));
            stowHandX = CHEST_OPENING_X - 18 - t * 110;
            stowHandY = CHEST_OPENING_Y - 6 + t * 230;
            stowHandAngle = -0.22 - t * 0.18;
          } else {
            // Embedded chest lid swings smoothly shut and latches with a grounded thud + luminous golden seal puff!
            weaponHidden = true;
            if (elapsedMs >= 1830 && lastClinkIdxRef.current < 150) {
              lastClinkIdxRef.current = 150;
              pixelSfx.playWeaponSetDown();
              const neonPalette = order.isEdenCursedFinale
                ? ['#6ee7b7', '#34d399', '#fde047']
                : ['#fde047', '#fbbf24', '#38bdf8', elemMeta.glow];
              for (let i = 0; i < 22; i += 1) {
                const px = CHEST_OPENING_X + (Math.random() - 0.5) * 145;
                const py = CHEST_FRONT_RIM_Y + (Math.random() - 0.5) * 10;
                particlesRef.current.push({
                  x: px,
                  y: py,
                  prevX: px,
                  prevY: py,
                  vx: (px - CHEST_OPENING_X) * 0.025 + (Math.random() - 0.5) * 1.1,
                  vy: -0.7 - Math.random() * 1.5,
                  life: 0,
                  maxLife: 28 + Math.random() * 18,
                  size: 8 + Math.random() * 8,
                  color: neonPalette[i % neonPalette.length],
                  shape: i % 3 === 0 ? 'neon_glint' : 'neon_mote',
                  gravity: -0.012,
                  drag: 0.955,
                  swayPhase: Math.random() * Math.PI * 2,
                  swayAmp: 0.25,
                });
              }
            }
          }
        }

        if (animState === 'entering' && smithDeliversWeapon && elapsedMs < 1940) {
          const startTravelX = CANVAS_W - WEAPON_CENTER_X + wDrawW * 0.46;

          if (elapsedMs < 980) {
            // Smooth continuous diagonal carry & lower arc (single fluid curve, zero corners)
            const horizU = Math.min(1, elapsedMs / 820);
            const horizEase = 1 - Math.pow(1 - horizU, 3);
            const dx = startTravelX * (1 - horizEase);

            const vertU = Math.min(1, elapsedMs / 980);
            const liftFrac = 1 - smootherstep(Math.max(0, (vertU - 0.12) / 0.88));
            weaponLift = 42 * liftFrac;
            weaponTilt = -0.045 * (1 - horizEase) - 0.012 * liftFrac;

            gripX = restHandleX + dx;
            gripY = restHandleY - weaponLift - dx * 0.12;
            gripAngle = weaponTilt;
            handShadowLift = 10 + weaponLift;

            // Rigid-body lockstep: weapon follows the gripping hand continuously
            const relX = WEAPON_CENTER_X - restHandleX;
            const relY = WEAPON_CENTER_Y - restHandleY;
            const cosA = Math.cos(weaponTilt);
            const sinA = Math.sin(weaponTilt);
            wCenterX = gripX + relX * cosA - relY * sinA;
            wCenterY = gripY + relX * sinA + relY * cosA;

            smithImg = smithGripImg;

            if (vertU > 0.95 && !soundFlagsRef.current.weaponThud) {
              soundFlagsRef.current.weaponThud = true;
              pixelSfx.playWeaponSetDown();
            }
          } else if (elapsedMs < 1120) {
            // Grounded weight-transfer pause: weapon is 100% stationary on the mat before hand lifts
            weaponLift = 0;
            weaponTilt = 0;
            wCenterX = WEAPON_CENTER_X;
            wCenterY = WEAPON_CENTER_Y;
            gripX = restHandleX;
            gripY = restHandleY;
            gripAngle = 0;
            handShadowLift = 8;
            smithImg = smithGripImg;
          } else if (elapsedMs < 1280) {
            // Crisp 100%-opaque curved release frame lifting gently off the stationary handle
            const relT = smootherstep((elapsedMs - 1120) / 160);
            weaponLift = 0;
            weaponTilt = 0;
            wCenterX = WEAPON_CENTER_X;
            wCenterY = WEAPON_CENTER_Y;
            gripX = restHandleX + relT * 16;
            gripY = restHandleY - relT * 14;
            gripAngle = relT * 0.022;
            handShadowLift = 8 + relT * 12;
            smithImg = smithReleaseImg || smithOpenImg;
          } else {
            // Crisp 100%-opaque open hand gliding smoothly off-screen upper-right
            const rt = smootherstep((elapsedMs - 1280) / 640);
            const retractX = rt * (CANVAS_W - restHandleX + 280);
            weaponLift = 0;
            weaponTilt = 0;
            wCenterX = WEAPON_CENTER_X;
            wCenterY = WEAPON_CENTER_Y;
            gripX = restHandleX + 16 + retractX;
            gripY = restHandleY - 14 - retractX * 0.36;
            gripAngle = 0.022 + rt * 0.02;
            handShadowLift = 20 + rt * 16;
            smithImg = smithOpenImg;
          }
        }

        const scaledW = Math.round(wDrawW * weaponScale);
        const scaledH = Math.round(wDrawH * weaponScale);
        const wX = Math.round(wCenterX - scaledW / 2);
        const wY = Math.round(wCenterY - scaledH / 2);

        const flippedSocketX = 1 - weaponMeta.socketX;
        const relSockX = (flippedSocketX - 0.5) * scaledW;
        const relSockY = (weaponMeta.socketY - 0.5) * scaledH;
        const sockCos = Math.cos(weaponTilt);
        const sockSin = Math.sin(weaponTilt);
        const socketCanvasX = wCenterX + relSockX * sockCos - relSockY * sockSin;
        const socketCanvasY = wCenterY + relSockX * sockSin + relSockY * sockCos;
        const socketPixelSize = Math.max(
          10,
          Math.min(44, Math.round(scaledH * weaponMeta.socketR * 2.05))
        );

        // Subtle cursed shadow aura if Eden Cursed weapon not yet purified
        if (order.isEdenCursedFinale && !showCleansed && !weaponHidden) {
          const pulse = 0.55 + 0.45 * Math.sin(now * 0.006);
          const aura = ctx.createRadialGradient(
            wCenterX,
            wCenterY,
            16,
            wCenterX,
            wCenterY,
            scaledW * 0.48
          );
          aura.addColorStop(0, `rgba(220, 38, 38, ${0.22 * pulse})`);
          aura.addColorStop(0.6, `rgba(126, 34, 206, ${0.14 * pulse})`);
          aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aura;
          ctx.fillRect(wX - 40, wY - 40, scaledW + 80, scaledH + 80);
        }

        // Draw Weapon (authentic forged steel — zero elemental recoloring!)
        if (weaponImg && !weaponHidden && weaponAlpha > 0.01) {
          if (!tuckIntoChest) {
            drawSilhouetteContactShadow(
              ctx,
              weaponImg,
              wX,
              wY,
              scaledW,
              scaledH,
              true,
              weaponLift,
              weaponTilt
            );
          }

          ctx.save();
          ctx.globalAlpha = weaponAlpha;
          if (showCleansed) {
            ctx.shadowColor = 'rgba(110, 231, 183, 0.55)';
            ctx.shadowBlur = 14;
          }
          ctx.translate(wCenterX, wCenterY);
          if (weaponTilt !== 0) ctx.rotate(weaponTilt);
          ctx.scale(-1, 1);
          ctx.drawImage(weaponImg, -scaledW / 2, -scaledH / 2, scaledW, scaledH);
          ctx.restore();
        }

        // OVERHAND DIAGONAL LEFT ARM LAYER: 100% solid opaque pixel-locked frame (zero ghosting/flicker)
        if (smithImg) {
          const hx = gripX - SMITH_LEFT_W * SMITH_LEFT_AX;
          const hy = gripY - SMITH_LEFT_H * SMITH_LEFT_AY;
          drawSilhouetteContactShadow(
            ctx,
            smithImg,
            hx,
            hy,
            SMITH_LEFT_W,
            SMITH_LEFT_H,
            false,
            handShadowLift,
            gripAngle
          );
          ctx.save();
          ctx.translate(gripX, gripY);
          if (gripAngle !== 0) ctx.rotate(gripAngle);
          ctx.drawImage(
            smithImg,
            -SMITH_LEFT_W * SMITH_LEFT_AX,
            -SMITH_LEFT_H * SMITH_LEFT_AY,
            SMITH_LEFT_W,
            SMITH_LEFT_H
          );
          ctx.restore();
        }

        // Empty socket subtle pulsing guide ring
        if (animState === 'idle' || animState === 'carving' || animState === 'cracked') {
          const pulse = 0.45 + 0.55 * Math.sin(now * 0.005);
          ctx.save();
          ctx.strokeStyle = elemMeta.glow;
          ctx.globalAlpha = 0.34 + 0.34 * pulse;
          ctx.lineWidth = 1.75;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.56, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Helper to render the Rune Stone + Recessed Chiseled Glyph
        const stoneImg = getImage(resolveStoneSrc());
        const glyphImg = getImage(order.glyph.src);

        const drawCompositeRuneStone = (
          cx: number,
          cy: number,
          size: number,
          revealMode: 'none' | 'guide' | 'masked' | 'full',
          shadowLift = 0,
          embeddedInSocket = false
        ) => {
          if (!stoneImg) return;
          const aspect = stoneImg.naturalWidth / Math.max(1, stoneImg.naturalHeight);
          const sw = aspect >= 1 ? size : size * aspect;
          const sh = aspect >= 1 ? size / aspect : size;
          const sx = cx - sw / 2;
          const sy = cy - sh / 2;

          if (embeddedInSocket) {
            ctx.save();
            ctx.fillStyle = 'rgba(5, 3, 9, 0.72)';
            ctx.beginPath();
            ctx.arc(cx, cy, size * 0.52, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(stoneImg, sx, sy, sw, sh);
          } else {
            drawSilhouetteContactShadow(ctx, stoneImg, sx, sy, sw, sh, false, shadowLift);
            ctx.drawImage(stoneImg, sx, sy, sw, sh);
          }

          const gCenterX = sx + sw * stoneGeom.cx;
          const gCenterY = sy + sh * stoneGeom.cy;
          const gSize = Math.min(sw, sh) * stoneGeom.r * 1.95;

          if (glyphImg && revealMode !== 'none') {
            if (!glyphBufferRef.current) {
              const gb = document.createElement('canvas');
              gb.width = 96;
              gb.height = 96;
              glyphBufferRef.current = gb;
            }
            const gbuf = glyphBufferRef.current;
            const gctx = gbuf.getContext('2d');
            if (gctx) {
              gctx.clearRect(0, 0, 96, 96);
              if (revealMode === 'guide') {
                gctx.save();
                gctx.globalAlpha = 0.18 + hoverIntensity * 0.24;
                gctx.drawImage(glyphImg, 0, 0, 96, 96);
                gctx.globalCompositeOperation = 'source-in';
                gctx.fillStyle = elemMeta.glow;
                gctx.fillRect(0, 0, 96, 96);
                gctx.restore();
                ctx.drawImage(gbuf, gCenterX - gSize / 2, gCenterY - gSize / 2, gSize, gSize);
              } else {
                gctx.save();
                gctx.drawImage(glyphImg, 0, 0, 96, 96);
                if (revealMode === 'masked' && maskCanvasRef.current) {
                  gctx.globalCompositeOperation = 'destination-in';
                  gctx.drawImage(maskCanvasRef.current, 0, 0, 96, 96);
                }
                gctx.globalCompositeOperation = 'source-in';
                gctx.fillStyle = elemMeta.groove;
                gctx.fillRect(0, 0, 96, 96);
                gctx.restore();
                ctx.drawImage(
                  gbuf,
                  gCenterX - gSize / 2 + 1.5,
                  gCenterY - gSize / 2 + 2,
                  gSize,
                  gSize
                );

                gctx.clearRect(0, 0, 96, 96);
                gctx.save();
                gctx.drawImage(glyphImg, 0, 0, 96, 96);
                if (revealMode === 'masked' && maskCanvasRef.current) {
                  gctx.globalCompositeOperation = 'destination-in';
                  gctx.drawImage(maskCanvasRef.current, 0, 0, 96, 96);
                }
                gctx.globalCompositeOperation = 'source-in';
                gctx.fillStyle = elemMeta.glow;
                gctx.fillRect(0, 0, 96, 96);
                gctx.restore();

                ctx.save();
                ctx.shadowColor = elemMeta.glow;
                ctx.shadowBlur = revealMode === 'full' ? 9 : 13;
                ctx.drawImage(gbuf, gCenterX - gSize / 2, gCenterY - gSize / 2, gSize, gSize);

                ctx.globalAlpha = 0.78;
                ctx.shadowBlur = 0;
                if (revealMode === 'masked' && maskCanvasRef.current) {
                  gctx.clearRect(0, 0, 96, 96);
                  gctx.drawImage(glyphImg, 0, 0, 96, 96);
                  gctx.globalCompositeOperation = 'destination-in';
                  gctx.drawImage(maskCanvasRef.current, 0, 0, 96, 96);
                  gctx.globalCompositeOperation = 'source-over';
                  ctx.drawImage(gbuf, gCenterX - gSize / 2, gCenterY - gSize / 2, gSize, gSize);
                } else {
                  ctx.drawImage(
                    glyphImg,
                    gCenterX - gSize * 0.46,
                    gCenterY - gSize * 0.46,
                    gSize * 0.92,
                    gSize * 0.92
                  );
                }
                ctx.restore();
              }
            }
          }

          if (embeddedInSocket) {
            const rimGrad = ctx.createRadialGradient(
              cx,
              cy,
              size * 0.34,
              cx,
              cy,
              size * 0.51
            );
            rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
            rimGrad.addColorStop(0.75, 'rgba(8,6,14,0.28)');
            rimGrad.addColorStop(1, 'rgba(0,0,0,0.72)');
            ctx.fillStyle = rimGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, size * 0.51, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = elemMeta.glow;
            ctx.globalAlpha = 0.52;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        };

        const drawSplitRuneStone = (cx: number, cy: number, size: number, splitT: number) => {
          if (!stoneImg) return;
          const sep = easeOutCubic(splitT) * 14;
          const tilt = easeOutCubic(splitT) * 0.16;

          ctx.save();
          ctx.translate(cx - sep, cy + sep * 0.15);
          ctx.rotate(-tilt);
          ctx.beginPath();
          ctx.moveTo(-size, -size);
          ctx.lineTo(2, -size);
          ctx.lineTo(-4, -size * 0.18);
          ctx.lineTo(5, size * 0.08);
          ctx.lineTo(-3, size * 0.32);
          ctx.lineTo(1, size);
          ctx.lineTo(-size, size);
          ctx.closePath();
          ctx.clip();
          drawCompositeRuneStone(0, 0, size, 'masked', 0, false);
          ctx.restore();

          ctx.save();
          ctx.translate(cx + sep, cy + sep * 0.25);
          ctx.rotate(tilt * 1.1);
          ctx.beginPath();
          ctx.moveTo(2, -size);
          ctx.lineTo(size, -size);
          ctx.lineTo(size, size);
          ctx.lineTo(1, size);
          ctx.lineTo(-3, size * 0.32);
          ctx.lineTo(5, size * 0.08);
          ctx.lineTo(-4, -size * 0.18);
          ctx.closePath();
          ctx.clip();
          drawCompositeRuneStone(0, 0, size, 'masked', 0, false);
          ctx.restore();
        };

        // 3. Hands, Crow & Stage State Machine
        const leftSteadySrc = handProfileRef.current.isFemale
          ? FORGE_STATIC_ASSETS.handLeftSteadyFemale
          : FORGE_STATIC_ASSETS.handLeftSteady;
        const rightChiselSrc = handProfileRef.current.isFemale
          ? FORGE_STATIC_ASSETS.handRightChiselFemale
          : FORGE_STATIC_ASSETS.handRightChisel;
        const rightEmbedSrc = handProfileRef.current.isFemale
          ? FORGE_STATIC_ASSETS.handRightEmbedFemale
          : FORGE_STATIC_ASSETS.handRightEmbed;
        const leftHandImg = getSkinTintedHandDrawable(
          leftSteadySrc,
          getImage(leftSteadySrc),
          handProfileRef.current.skinTone
        );
        const chiselHandImg = getSkinTintedHandDrawable(
          rightChiselSrc,
          getImage(rightChiselSrc),
          handProfileRef.current.skinTone
        );
        const embedHandImg = getSkinTintedHandDrawable(
          rightEmbedSrc,
          getImage(rightEmbedSrc),
          handProfileRef.current.skinTone
        );
        const crowFlyInImg = getImage(FORGE_STATIC_ASSETS.crowFlyIn);
        const crowPerchImg = getImage(FORGE_STATIC_ASSETS.crowPerchCaw);
        const crowTakeoffImg = getImage(FORGE_STATIC_ASSETS.crowTakeoffCaw);
        const crowFlyOutImg = getImage(FORGE_STATIC_ASSETS.crowFlyOut);
        const sparksImg = getImage(FORGE_STATIC_ASSETS.vfxChiselSparks);
        const ignitionImg = getImage(FORGE_STATIC_ASSETS.vfxSocketIgnition);
        const crackImg = getImage(FORGE_STATIC_ASSETS.vfxRuneCrack);
        const purifyImg = getImage(FORGE_STATIC_ASSETS.vfxEdenPurify);

        const drawRightPinchHand = (pinchX: number, pinchY: number, rotRad = 0, alpha = 1) => {
          if (!embedHandImg || alpha <= 0.01) return;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(pinchX, pinchY);
          if (rotRad !== 0) ctx.rotate(rotRad);
          ctx.drawImage(
            embedHandImg,
            -PINCH_DRAW_W * PINCH_ANCHOR_X,
            -PINCH_DRAW_H * PINCH_ANCHOR_Y,
            PINCH_DRAW_W,
            PINCH_DRAW_H
          );
          ctx.restore();
        };

        const drawLeftPinchHand = (pinchX: number, pinchY: number, rotRad = 0, alpha = 1) => {
          if (!embedHandImg || alpha <= 0.01) return;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(pinchX, pinchY);
          if (rotRad !== 0) ctx.rotate(rotRad);
          ctx.scale(-1, 1);
          ctx.drawImage(
            embedHandImg,
            -PINCH_DRAW_W * PINCH_ANCHOR_X,
            -PINCH_DRAW_H * PINCH_ANCHOR_Y,
            PINCH_DRAW_W,
            PINCH_DRAW_H
          );
          ctx.restore();
        };

        const drawCrowCawBubble = (x: number, y: number, alpha: number) => {
          if (alpha <= 0.02) return;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = '900 15px monospace';
          const text = 'KAW!!';
          const tw = ctx.measureText(text).width + 18;
          const bx = Math.round(x - tw / 2);
          const by = Math.round(y - 26);
          ctx.fillStyle = '#0c0618';
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.fillRect(bx, by, tw, 24);
          ctx.strokeRect(bx, by, tw, 24);
          ctx.fillStyle = '#f3e8ff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, x, by + 12);
          ctx.restore();
        };

        const glyphBoxSize = STONE_SIZE * stoneGeom.r * 1.95;
        const glyphOriginX =
          STONE_MAT_X - STONE_SIZE / 2 + STONE_SIZE * stoneGeom.cx - glyphBoxSize / 2;
        const glyphOriginY =
          STONE_MAT_Y - STONE_SIZE / 2 + STONE_SIZE * stoneGeom.cy - glyphBoxSize / 2;
        const safePath = order.glyph.strokePath.length > 0 ? order.glyph.strokePath : [[0.5, 0.5]];

        const sampleStroke = (tNorm: number): { x: number; y: number; idx0: number } => {
          const clamped = clamp01(tNorm);
          const exactIdx = clamped * (safePath.length - 1);
          const idx0 = Math.max(0, Math.min(safePath.length - 1, Math.floor(exactIdx)));
          const idx1 = Math.max(0, Math.min(safePath.length - 1, idx0 + 1));
          const frac = exactIdx - idx0;
          const p0 = safePath[idx0];
          const p1 = safePath[idx1];
          return {
            x: p0[0] + (p1[0] - p0[0]) * frac,
            y: p0[1] + (p1[1] - p0[1]) * frac,
            idx0,
          };
        };

        if (animState === 'entering') {
          if (order.isRareBlackRune) {
            // =========================================================================
            // RARE BLACK RUNE STONE — SMOOTH SOLID CROW WINDOW FLIGHT (ZERO FADE!)
            // =========================================================================
            const crowDelay = smithDeliversWeapon ? 750 : 100;
            const ce = elapsedMs - crowDelay;
            const ENTER_DURATION = crowDelay + 3450;

            if (ce >= 0 && ce < 820) {
              // 1) Swooping smoothly IN from outside the top of the castle window (100% solid, zero fade!)
              const t = smootherstep(ce / 820);
              const cx = quadBezier(WINDOW_ENTRY_X, 678, WINDOW_SILL_X, t);
              const cy = quadBezier(WINDOW_ENTRY_Y, 92, WINDOW_SILL_Y - 34, t);
              const sc = 0.32 + t * 0.24;
              const bank = (1 - t) * -0.14 + Math.sin(ce * 0.022) * 0.03;
              drawCompositeRuneStone(cx, cy + 44 * sc, 42 * (0.72 + 0.28 * t), 'none', 28);
              if (crowFlyInImg) {
                const cw = crowFlyInImg.naturalWidth * sc;
                const ch = crowFlyInImg.naturalHeight * sc;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(bank);
                ctx.drawImage(crowFlyInImg, -cw / 2, -ch / 2, cw, ch);
                ctx.restore();
              }
            } else if (ce >= 820 && ce < 1620) {
              // 2) Perched solidly on the flat stone windowsill, head craned CAWING!
              if (ce >= 900 && !soundFlagsRef.current.crowCaw1) {
                soundFlagsRef.current.crowCaw1 = true;
                pixelSfx.playCrowCaw();
              }
              const sc = 0.56;
              const bob = Math.sin((ce - 820) * 0.012) * 1.2;
              drawCompositeRuneStone(WINDOW_SILL_X - 24, WINDOW_SILL_Y - 6, 42, 'none', 2);
              if (crowPerchImg) {
                const cw = crowPerchImg.naturalWidth * sc;
                const ch = crowPerchImg.naturalHeight * sc;
                ctx.save();
                ctx.fillStyle = 'rgba(5, 4, 12, 0.55)';
                ctx.beginPath();
                ctx.ellipse(WINDOW_SILL_X - 8, WINDOW_SILL_Y + 4, 38, 7, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                ctx.drawImage(
                  crowPerchImg,
                  WINDOW_SILL_X - cw * 0.48,
                  WINDOW_SILL_Y - ch + 8 + bob,
                  cw,
                  ch
                );
              }
              if (ce >= 900 && ce < 1520) {
                const cawAlpha = Math.sin(clamp01((ce - 900) / 620) * Math.PI);
                drawCrowCawBubble(WINDOW_SILL_X - 88, WINDOW_SILL_Y - 120, cawAlpha);
              }
            } else if (ce >= 1620 && ce < 2420) {
              // 3) Smooth takeoff arc forward over the cutting mat & dropping the Black Rune Stone
              const t = smootherstep((ce - 1620) / 800);
              const dropMoment = 0.48;
              const crowX = quadBezier(WINDOW_SILL_X, 696, 675, t);
              const crowY = quadBezier(WINDOW_SILL_Y - 40, 178, 222, t);
              const sc = 0.56 + Math.sin(t * Math.PI) * 0.06;
              const flap = Math.sin((ce - 1620) * 0.025) * 0.05;

              if (t < dropMoment) {
                drawCompositeRuneStone(
                  crowX - 10,
                  crowY + 62,
                  52 + (t / dropMoment) * 16,
                  'none',
                  26
                );
              } else {
                const dt = smootherstep((t - dropMoment) / (1 - dropMoment));
                const startY = crowY + 62;
                const stoneY = startY + (STONE_MAT_Y - startY) * dt;
                const stoneSize = 68 + (STONE_SIZE - 68) * dt;
                const lift = (1 - dt) * 26;
                drawCompositeRuneStone(
                  STONE_MAT_X,
                  stoneY,
                  stoneSize,
                  dt > 0.85 ? 'guide' : 'none',
                  lift
                );
                if (dt > 0.92 && !soundFlagsRef.current.crowDrop) {
                  soundFlagsRef.current.crowDrop = true;
                  pixelSfx.playStoneScrape();
                  for (let i = 0; i < 12; i += 1) {
                    const ang = Math.random() * Math.PI * 2;
                    particlesRef.current.push({
                      x: STONE_MAT_X,
                      y: STONE_MAT_Y + 12,
                      vx: Math.cos(ang) * (1.2 + Math.random() * 2),
                      vy: -0.6 - Math.random() * 1.4,
                      life: 0,
                      maxLife: 20 + Math.random() * 12,
                      size: 2.5 + Math.random() * 2,
                      color: i % 2 === 0 ? '#a855f7' : '#1e1b2e',
                    });
                  }
                }
              }

              if (crowTakeoffImg) {
                const cw = crowTakeoffImg.naturalWidth * sc;
                const ch = crowTakeoffImg.naturalHeight * sc;
                drawSilhouetteContactShadow(
                  ctx,
                  crowTakeoffImg,
                  crowX - cw / 2,
                  crowY - ch / 2,
                  cw,
                  ch,
                  false,
                  34
                );
                ctx.save();
                ctx.translate(crowX, crowY);
                ctx.rotate(flap);
                ctx.drawImage(crowTakeoffImg, -cw / 2, -ch / 2, cw, ch);
                ctx.restore();
              }
            } else if (ce >= 2420) {
              // 4) Black Rune Stone sits on mat; Crow CAWS & flies cleanly UP & OUT past the top of the window (100% solid, zero fade!)
              drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);

              if (!soundFlagsRef.current.crowCaw2) {
                soundFlagsRef.current.crowCaw2 = true;
                pixelSfx.playCrowCaw();
              }

              const flyT = smootherstep((ce - 2420) / 860);
              if (flyT < 0.99 && crowFlyOutImg) {
                const cx = quadBezier(675, 646, WINDOW_ENTRY_X - 18, flyT);
                const cy = quadBezier(222, 95, WINDOW_ENTRY_Y - 24, flyT);
                const sc = 0.56 * (1 - flyT * 0.55);
                const cw = crowFlyOutImg.naturalWidth * sc;
                const ch = crowFlyOutImg.naturalHeight * sc;
                const bank = Math.sin((ce - 2420) * 0.025) * 0.05 - flyT * 0.12;
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(bank);
                ctx.drawImage(crowFlyOutImg, -cw / 2, -ch / 2, cw, ch);
                ctx.restore();
              }
              if (ce < 2940) {
                const cawAlpha = Math.sin(clamp01((ce - 2420) / 520) * Math.PI);
                drawCrowCawBubble(715, 145 - flyT * 50, cawAlpha);
              }

              const handT = smootherstep((ce - 2620) / 760);
              if (handT > 0.01) {
                if (leftHandImg) {
                  ctx.drawImage(
                    leftHandImg,
                    LEFT_STEADY_IDLE_X - (1 - handT) * 140,
                    LEFT_STEADY_IDLE_Y + (1 - handT) * 160,
                    LEFT_STEADY_DRAW_W,
                    LEFT_STEADY_DRAW_H
                  );
                }
                if (chiselHandImg) {
                  const firstPt = sampleStroke(0.04);
                  const readyTipX = glyphOriginX + firstPt.x * glyphBoxSize;
                  const readyTipY = glyphOriginY + firstPt.y * glyphBoxSize;
                  const tipX = readyTipX + (1 - handT) * 170;
                  const tipY = readyTipY + (1 - handT) * 160;
                  ctx.drawImage(
                    chiselHandImg,
                    tipX - CHISEL_DRAW_W * CHISEL_TIP_ANCHOR_X,
                    tipY - CHISEL_DRAW_H * CHISEL_TIP_ANCHOR_Y,
                    CHISEL_DRAW_W,
                    CHISEL_DRAW_H
                  );
                }
              }
            }

            if (elapsedMs >= ENTER_DURATION && !phaseFiredRef.current) {
              phaseFiredRef.current = true;
              callbacksRef.current.onEnterComplete?.();
            }
          } else {
            // =========================================================================
            // STANDARD ELEMENTAL RUNE (BLUE ICE / RED FIRE / GREEN NATURE / WHITE WIND)
            // The actual elemental rune stone is ALREADY visibly resting inside the
            // crystal compartment from frame 0 so it NEVER changes color in mid-air!
            // =========================================================================
            const ENTER_DURATION = smithDeliversWeapon ? 2650 : 1850;
            const pickDelay = smithDeliversWeapon ? 480 : 80;
            const boxTarget =
              RUNE_BOX_CRYSTAL_COMPARTMENTS[order.stoneId % RUNE_BOX_CRYSTAL_COMPARTMENTS.length];

            const steadyMeetPinchX = LEFT_STEADY_IDLE_X + 278;
            const steadyMeetPinchY = LEFT_STEADY_IDLE_Y + 62;
            const restStartX = 240;
            const restStartY = 425;
            const pe = elapsedMs - pickDelay;

            if (pe < 0) {
              // Empty hand waiting off-mat — nothing spawns on top of the gem box beforehand!
              drawLeftPinchHand(restStartX, restStartY, -0.04, 1);
            } else if (pe < 480) {
              // Empty hand reaches smoothly into the wooden gem box compartment
              const t = smootherstep(pe / 480);
              const px = quadBezier(restStartX, 140, boxTarget.x, t);
              const py = quadBezier(restStartY, 340, boxTarget.y + 4, t);
              drawLeftPinchHand(px, py, -0.04 - 0.06 * t, 1);
            } else if (pe < 660) {
              // Hand dips into the gem box and pulls the rune stone out between its fingers
              const grabT = smootherstep((pe - 480) / 180);
              const dipY = Math.sin(grabT * Math.PI) * 5;
              if (grabT > 0.35) {
                const emergeT = smootherstep((grabT - 0.35) / 0.65);
                const emergeSize = 26 + 20 * emergeT;
                drawCompositeRuneStone(
                  boxTarget.x + 2,
                  boxTarget.y + 4 + dipY - emergeT * 4,
                  emergeSize,
                  'none',
                  emergeT * 4
                );
              }
              drawLeftPinchHand(boxTarget.x, boxTarget.y + 4 + dipY, -0.1, 1);
            } else if (pe < 1360) {
              // Carries that exact elemental stone smoothly onto the cutting mat
              const t = smootherstep((pe - 660) / 700);
              const ctrlX = (boxTarget.x + STONE_MAT_X) * 0.5;
              const ctrlY = Math.min(boxTarget.y, STONE_MAT_Y) - 42;
              const curX = quadBezier(boxTarget.x + 2, ctrlX, STONE_MAT_X, t);
              const curY = quadBezier(boxTarget.y + 2, ctrlY, STONE_MAT_Y, t);
              const lift = Math.sin(t * Math.PI) * 28;
              const curSize = 46 + (STONE_SIZE - 46) * t;
              drawCompositeRuneStone(curX, curY, curSize, 'none', lift);
              drawLeftPinchHand(curX - 6, curY - 4, -0.1 * (1 - t), 1);
            } else if (pe < 1470) {
              drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);
              drawLeftPinchHand(STONE_MAT_X - 6, STONE_MAT_Y - 4, 0, 1);
            } else if (pe < 1660) {
              const t = smootherstep((pe - 1470) / 190);
              drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);
              const curPinchX = STONE_MAT_X - 6 + (steadyMeetPinchX - (STONE_MAT_X - 6)) * t;
              const curPinchY = STONE_MAT_Y - 4 + (steadyMeetPinchY - (STONE_MAT_Y - 4)) * t;
              drawLeftPinchHand(curPinchX, curPinchY, 0, 1);
            } else {
              const t = smootherstep((pe - 1660) / 220);
              drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);
              if (leftHandImg) {
                const lx = LEFT_STEADY_IDLE_X + (1 - t) * 10;
                const ly = LEFT_STEADY_IDLE_Y + (1 - t) * 4;
                ctx.drawImage(leftHandImg, lx, ly, LEFT_STEADY_DRAW_W, LEFT_STEADY_DRAW_H);
              }
            }

            if (chiselHandImg) {
              // Wait politely lower-right until Master Runesmith's arm retracts clear of the mat so arms NEVER overlap!
              const readyStart = smithDeliversWeapon ? 1760 : pickDelay + 760;
              const readyT = smootherstep((elapsedMs - readyStart) / 920);
              const firstPt = sampleStroke(0.04);
              const readyTipX = glyphOriginX + firstPt.x * glyphBoxSize;
              const readyTipY = glyphOriginY + firstPt.y * glyphBoxSize;
              const startTipX = STONE_MAT_X + 260;
              const startTipY = STONE_MAT_Y + 125;
              const tipX = startTipX + (readyTipX - startTipX) * readyT;
              const tipY = startTipY + (readyTipY - startTipY) * readyT;
              ctx.drawImage(
                chiselHandImg,
                tipX - CHISEL_DRAW_W * CHISEL_TIP_ANCHOR_X,
                tipY - CHISEL_DRAW_H * CHISEL_TIP_ANCHOR_Y,
                CHISEL_DRAW_W,
                CHISEL_DRAW_H
              );
            }

            if (elapsedMs >= ENTER_DURATION && !phaseFiredRef.current) {
              phaseFiredRef.current = true;
              callbacksRef.current.onEnterComplete?.();
            }
          }
        } else if (animState === 'idle') {
          const wave = 0.5 - 0.5 * Math.cos((now * Math.PI * 2) / 3800);
          const previewProgress = 0.04 + wave * 0.26;
          const pt = sampleStroke(previewProgress);

          if (maskCanvasRef.current) {
            const mctx = maskCanvasRef.current.getContext('2d');
            if (mctx) {
              mctx.fillStyle = '#ffffff';
              mctx.beginPath();
              mctx.arc(pt.x * 96, pt.y * 96, 10, 0, Math.PI * 2);
              mctx.fill();
            }
          }

          const tipX = glyphOriginX + pt.x * glyphBoxSize;
          const tipY = glyphOriginY + pt.y * glyphBoxSize;

          if (now - lastIdleDustRef.current > 240) {
            lastIdleDustRef.current = now;
            particlesRef.current.push({
              x: tipX,
              y: tipY,
              prevX: tipX,
              prevY: tipY,
              vx: (Math.random() - 0.5) * 0.75,
              vy: -0.45 - Math.random() * 0.75,
              life: 0,
              maxLife: 22 + Math.random() * 12,
              size: 6 + Math.random() * 5,
              color: Math.random() > 0.4 ? elemMeta.glow : '#fde047',
              shape: 'neon_mote',
              gravity: -0.01,
              drag: 0.97,
              swayPhase: Math.random() * Math.PI * 2,
              swayAmp: 0.16,
            });
          }

          drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);
          drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'masked', 0);

          const breathe = Math.sin(now * 0.0022) * 1.4;
          if (leftHandImg) {
            ctx.drawImage(
              leftHandImg,
              LEFT_STEADY_IDLE_X,
              LEFT_STEADY_IDLE_Y + breathe,
              LEFT_STEADY_DRAW_W,
              LEFT_STEADY_DRAW_H
            );
          }
          if (chiselHandImg) {
            ctx.save();
            ctx.fillStyle = 'rgba(6, 4, 10, 0.34)';
            ctx.beginPath();
            ctx.ellipse(tipX + 6, tipY + 4, 9, 4, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            const tapLift = Math.max(0, Math.sin(now * 0.012)) * 2.5;
            ctx.drawImage(
              chiselHandImg,
              tipX + tapLift - CHISEL_DRAW_W * CHISEL_TIP_ANCHOR_X,
              tipY - tapLift - CHISEL_DRAW_H * CHISEL_TIP_ANCHOR_Y,
              CHISEL_DRAW_W,
              CHISEL_DRAW_H
            );
          }
        } else if (animState === 'carving') {
          const CARVE_DURATION = 1150;
          const progress = clamp01(elapsedMs / CARVE_DURATION);
          const pt = sampleStroke(progress);

          if (maskCanvasRef.current) {
            const mctx = maskCanvasRef.current.getContext('2d');
            if (mctx) {
              mctx.fillStyle = '#ffffff';
              for (let k = 0; k <= pt.idx0; k += 1) {
                const wp = safePath[k];
                mctx.beginPath();
                mctx.arc(wp[0] * 96, wp[1] * 96, 13, 0, Math.PI * 2);
                mctx.fill();
              }
              mctx.beginPath();
              mctx.arc(pt.x * 96, pt.y * 96, 13, 0, Math.PI * 2);
              mctx.fill();
            }
          }

          const tipX = glyphOriginX + pt.x * glyphBoxSize;
          const tipY = glyphOriginY + pt.y * glyphBoxSize;

          const clinkBucket = Math.floor(progress * 6);
          if (clinkBucket > lastClinkIdxRef.current && progress < 0.98) {
            lastClinkIdxRef.current = clinkBucket;
            pixelSfx.playChiselStrike(clinkBucket % 3);
            for (let i = 0; i < 8; i += 1) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 1.6 + Math.random() * 3.4;
              particlesRef.current.push({
                x: tipX,
                y: tipY,
                prevX: tipX,
                prevY: tipY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.4,
                life: 0,
                maxLife: 18 + Math.random() * 14,
                size: 5 + Math.random() * 5,
                color: i % 2 === 0 ? '#fde047' : elemMeta.glow,
                shape: 'neon_spark',
                gravity: 0.08,
                drag: 0.93,
              });
            }
          }

          drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'masked', 0);

          if (sparksImg && progress < 0.96) {
            const sparkPulse = 0.65 + 0.35 * Math.sin(now * 0.045);
            const sSize = 68 * sparkPulse;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.85;
            ctx.drawImage(sparksImg, tipX - sSize / 2, tipY - sSize / 2, sSize, sSize);
            ctx.restore();
          }

          if (leftHandImg) {
            ctx.drawImage(
              leftHandImg,
              LEFT_STEADY_IDLE_X + 8,
              LEFT_STEADY_IDLE_Y + 2,
              LEFT_STEADY_DRAW_W,
              LEFT_STEADY_DRAW_H
            );
          }

          if (chiselHandImg) {
            ctx.save();
            ctx.fillStyle = 'rgba(6, 4, 10, 0.36)';
            ctx.beginPath();
            ctx.ellipse(tipX + 6, tipY + 4, 9, 4, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            const strikeLift = Math.max(0, Math.sin(now * 0.055)) * 3.5;
            ctx.drawImage(
              chiselHandImg,
              tipX + strikeLift - CHISEL_DRAW_W * CHISEL_TIP_ANCHOR_X,
              tipY - strikeLift - CHISEL_DRAW_H * CHISEL_TIP_ANCHOR_Y,
              CHISEL_DRAW_W,
              CHISEL_DRAW_H
            );
          }

          if (progress >= 1 && !phaseFiredRef.current) {
            phaseFiredRef.current = true;
            callbacksRef.current.onCarveComplete?.();
          }
        } else if (animState === 'embedding') {
          const EMBED_DURATION = 1180;
          const progress = clamp01(elapsedMs / EMBED_DURATION);

          if (leftHandImg) {
            const relaxT = easeOutCubic(Math.min(1, elapsedMs / 450));
            ctx.drawImage(
              leftHandImg,
              LEFT_STEADY_IDLE_X - relaxT * 36,
              LEFT_STEADY_IDLE_Y + relaxT * 28,
              LEFT_STEADY_DRAW_W,
              LEFT_STEADY_DRAW_H
            );
          }

          if (elapsedMs < 240) {
            const grabT = smootherstep(elapsedMs / 240);
            drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'full', 0);
            const px = STONE_MAT_X + 10 + (1 - grabT) * 140;
            const py = STONE_MAT_Y + (1 - grabT) * 95;
            drawRightPinchHand(px, py, 0.05 * (1 - grabT));
          } else if (elapsedMs < 720) {
            const moveT = smootherstep((elapsedMs - 240) / 480);
            const hoverSocketY = socketCanvasY - 16;
            const ctrlX = (STONE_MAT_X + socketCanvasX) * 0.5 + 18;
            const ctrlY = Math.min(STONE_MAT_Y, hoverSocketY) - 24;
            const curX = quadBezier(STONE_MAT_X, ctrlX, socketCanvasX, moveT);
            const curY = quadBezier(STONE_MAT_Y, ctrlY, hoverSocketY, moveT);
            const arcLift = Math.sin(moveT * Math.PI) * 26 + moveT * 14;
            const curSize = STONE_SIZE + (socketPixelSize - STONE_SIZE) * moveT;

            drawCompositeRuneStone(curX, curY, curSize, 'full', arcLift, false);
            drawRightPinchHand(curX + 4, curY - 2, -0.12 * moveT);
          } else if (elapsedMs < 880) {
            const pressT = smootherstep((elapsedMs - 720) / 160);
            const curY = socketCanvasY - 16 * (1 - pressT);
            const lift = 14 * (1 - pressT);

            drawCompositeRuneStone(
              socketCanvasX,
              curY,
              socketPixelSize,
              'full',
              lift,
              pressT > 0.72
            );
            drawRightPinchHand(socketCanvasX + 4, curY - 2, -0.12 + 0.05 * pressT);
          } else {
            if (lastClinkIdxRef.current < 99) {
              lastClinkIdxRef.current = 99;
              pixelSfx.playSocketLockIn();
              // 56 silky luminous neon forge sparks, glowing motes & tapered star-glints bursting from the locked socket!
              const neonPalette = order.isEdenCursedFinale
                ? ['#6ee7b7', '#34d399', '#fde047', '#a7f3d0']
                : ['#fde047', '#38bdf8', '#facc15', elemMeta.glow];
              for (let i = 0; i < 56; i += 1) {
                const ang = (Math.PI * 2 * i) / 56 + (Math.random() - 0.5) * 0.24;
                const mode = i % 7;
                const isGlint = mode === 0;
                const isMote = mode === 1 || mode === 2;
                const spd = isGlint
                  ? 1.1 + Math.random() * 2.2
                  : isMote
                    ? 1.4 + Math.random() * 2.8
                    : 2.8 + Math.random() * 5.2;
                particlesRef.current.push({
                  x: socketCanvasX,
                  y: socketCanvasY,
                  prevX: socketCanvasX,
                  prevY: socketCanvasY,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd - (isMote ? 1.1 : 0.4),
                  life: 0,
                  maxLife: isMote ? 44 + Math.random() * 24 : isGlint ? 34 + Math.random() * 18 : 26 + Math.random() * 18,
                  size: isGlint ? 12 + Math.random() * 8 : isMote ? 10 + Math.random() * 10 : 6 + Math.random() * 6,
                  color: neonPalette[i % neonPalette.length],
                  shape: isGlint ? 'neon_glint' : isMote ? 'neon_mote' : 'neon_spark',
                  gravity: isMote ? -0.025 : isGlint ? -0.01 : 0.055,
                  drag: isMote ? 0.955 : 0.935,
                  swayPhase: Math.random() * Math.PI * 2,
                  swayAmp: isMote ? 0.32 + Math.random() * 0.28 : 0,
                });
              }
            }
            const outT = smootherstep((elapsedMs - 880) / 300);

            drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0, true);

            // Luminous neon radial ignition bloom illuminating the socket & weapon (zero crude geometric rings!)
            const bloomR = socketPixelSize * 1.4 + easeOutCubic(outT) * 96;
            const bloomAlpha = Math.max(0, (1 - outT * 0.72) * 0.85);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = bloomAlpha;
            const bloomGrad = ctx.createRadialGradient(
              socketCanvasX,
              socketCanvasY,
              2,
              socketCanvasX,
              socketCanvasY,
              bloomR
            );
            bloomGrad.addColorStop(0, '#ffffff');
            bloomGrad.addColorStop(0.24, order.isEdenCursedFinale ? '#6ee7b7' : '#fde047');
            bloomGrad.addColorStop(0.58, `${elemMeta.glow}66`);
            bloomGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = bloomGrad;
            ctx.fillRect(
              socketCanvasX - bloomR,
              socketCanvasY - bloomR,
              bloomR * 2,
              bloomR * 2
            );
            ctx.restore();

            if (ignitionImg) {
              const bSize = 54 + easeOutCubic((elapsedMs - 880) / 300) * 116;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = Math.max(0, 1 - outT * 0.82);
              ctx.drawImage(
                ignitionImg,
                Math.round(socketCanvasX - bSize / 2),
                Math.round(socketCanvasY - bSize / 2),
                Math.round(bSize),
                Math.round(bSize)
              );
              ctx.restore();
            }

            const wx = socketCanvasX + 4 + outT * 270;
            const wy = socketCanvasY - 2 + outT * 230;
            drawRightPinchHand(wx, wy, -0.07 + outT * 0.1);
          }

          if (progress >= 1 && !phaseFiredRef.current) {
            phaseFiredRef.current = true;
            callbacksRef.current.onEmbedComplete?.();
          }
        } else if (animState === 'purifying') {
          const PURIFY_DURATION = 1150;
          const progress = clamp01(elapsedMs / PURIFY_DURATION);

          drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0, true);

          if (purifyImg) {
            const burstScale = 140 + easeOutCubic(progress) * 280;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.sin(progress * Math.PI);
            ctx.drawImage(
              purifyImg,
              WEAPON_CENTER_X - burstScale / 2,
              WEAPON_CENTER_Y - burstScale / 2,
              burstScale,
              burstScale
            );
            ctx.restore();
          }

          if (progress > 0.32 && progress < 0.58) {
            const flashAlpha = Math.sin(((progress - 0.32) / 0.26) * Math.PI) * 0.55;
            ctx.fillStyle = `rgba(236, 253, 245, ${flashAlpha})`;
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          }

          if (progress >= 1 && !phaseFiredRef.current) {
            phaseFiredRef.current = true;
            callbacksRef.current.onPurifyComplete?.();
          }
        } else if (animState === 'socketed') {
          if (!weaponHidden && weaponAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = weaponAlpha;
            drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0, true);
            ctx.restore();

            // Soft ambient neon bloom breathing naturally from the locked rune socket onto the weapon
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.0055);
            const ambR = socketPixelSize * (1.8 + 0.35 * pulse);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (0.42 + 0.22 * pulse) * weaponAlpha;
            const ambGrad = ctx.createRadialGradient(
              socketCanvasX,
              socketCanvasY,
              2,
              socketCanvasX,
              socketCanvasY,
              ambR
            );
            ambGrad.addColorStop(0, '#ffffff');
            ambGrad.addColorStop(0.28, order.isEdenCursedFinale ? '#34d399' : '#fde047');
            ambGrad.addColorStop(0.62, `${elemMeta.glow}55`);
            ambGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = ambGrad;
            ctx.fillRect(socketCanvasX - ambR, socketCanvasY - ambR, ambR * 2, ambR * 2);
            ctx.restore();

            // Continuous silky rising neon fireflies & luminous star-glints drifting upward from the socket!
            if (now - lastElemPartRef.current > 62) {
              lastElemPartRef.current = now;
              const spread = socketPixelSize * 1.3;
              const isGlint = Math.random() < 0.28;
              const neonPalette = order.isEdenCursedFinale
                ? ['#6ee7b7', '#34d399', '#fde047']
                : ['#fde047', '#38bdf8', '#facc15', elemMeta.glow];
              const px = socketCanvasX + (Math.random() - 0.5) * spread * 2;
              const py = socketCanvasY + (Math.random() - 0.5) * spread * 0.7;
              particlesRef.current.push({
                x: px,
                y: py,
                prevX: px,
                prevY: py,
                vx: (Math.random() - 0.5) * 0.45,
                vy: -0.65 - Math.random() * 1.15,
                life: 0,
                maxLife: isGlint ? 32 + Math.random() * 16 : 44 + Math.random() * 24,
                size: isGlint ? 11 + Math.random() * 7 : 8 + Math.random() * 10,
                color: neonPalette[Math.floor(Math.random() * neonPalette.length)],
                shape: isGlint ? 'neon_glint' : 'neon_mote',
                gravity: -0.012,
                drag: 0.98,
                swayPhase: Math.random() * Math.PI * 2,
                swayAmp: isGlint ? 0.12 : 0.35 + Math.random() * 0.25,
              });
            }
          }

          // Exact isometric front brass rim & gem box polygon from the embedded workbench drawn OVER the tucking weapon
          // so it slides cleanly INSIDE the real chest with zero flat horizontal slice!
          if (tuckIntoChest && bgOpenImg) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(0, 192);
            ctx.lineTo(148, 224);
            ctx.lineTo(395, 186);
            ctx.lineTo(420, 196);
            ctx.lineTo(420, CANVAS_H);
            ctx.lineTo(0, CANVAS_H);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(bgOpenImg, bgDrawX, bgDrawY, bgDrawW, bgDrawH);
            ctx.restore();
          }

          // Adventurer's left gripping hand carrying & tucking the finished weapon into the chest!
          if (stowHandVisible && leftGripImg) {
            ctx.save();
            ctx.translate(stowHandX, stowHandY);
            if (stowHandAngle !== 0) ctx.rotate(stowHandAngle);
            ctx.drawImage(
              leftGripImg,
              -LEFT_GRIP_DRAW_W * LEFT_GRIP_AX,
              -LEFT_GRIP_DRAW_H * LEFT_GRIP_AY,
              LEFT_GRIP_DRAW_W,
              LEFT_GRIP_DRAW_H
            );
            ctx.restore();
          }

          // Master Runesmith's hearty THUMBS UP from upper-right!
          if (smithThumbsUpImg && elapsedMs < 1920) {
            let tuX = 960;
            let tuY = 236;
            let tuAngle = 0;
            if (elapsedMs < 320) {
              const t = smootherstep(elapsedMs / 320);
              const d = (1 - t) * 420;
              tuX += d;
              tuY -= d * 0.36;
            } else if (elapsedMs < 1460) {
              // Subtle proud double-nod bob
              const bob = Math.sin(((elapsedMs - 320) / 1140) * Math.PI * 3) * 6;
              tuY += bob;
              tuAngle = Math.sin(((elapsedMs - 320) / 1140) * Math.PI * 3) * 0.025;
            } else {
              const rt = smootherstep((elapsedMs - 1460) / 460);
              const d = rt * 460;
              tuX += d;
              tuY -= d * 0.36;
            }
            const hx = tuX - SMITH_LEFT_W * SMITH_LEFT_AX;
            const hy = tuY - SMITH_LEFT_H * SMITH_LEFT_AY;
            drawSilhouetteContactShadow(
              ctx,
              smithThumbsUpImg,
              hx,
              hy,
              SMITH_LEFT_W,
              SMITH_LEFT_H,
              false,
              18,
              tuAngle
            );
            ctx.save();
            ctx.translate(tuX, tuY);
            if (tuAngle !== 0) ctx.rotate(tuAngle);
            ctx.drawImage(
              smithThumbsUpImg,
              -SMITH_LEFT_W * SMITH_LEFT_AX,
              -SMITH_LEFT_H * SMITH_LEFT_AY,
              SMITH_LEFT_W,
              SMITH_LEFT_H
            );
            ctx.restore();
          }
        } else if (animState === 'cracked') {
          const CRACK_DURATION = isFatalCrack ? 1050 : 880;
          const progress = clamp01(elapsedMs / CRACK_DURATION);

          // Tactile rune-crack stone chips & crimson ember burst on impact
          if (lastClinkIdxRef.current < 190) {
            lastClinkIdxRef.current = 190;
            const count = isFatalCrack ? 34 : 18;
            for (let i = 0; i < count; i += 1) {
              const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
              const spd = 1.8 + Math.random() * (isFatalCrack ? 5.2 : 3.4);
              const isChip = i % 3 === 0;
              particlesRef.current.push({
                x: STONE_MAT_X,
                y: STONE_MAT_Y,
                prevX: STONE_MAT_X,
                prevY: STONE_MAT_Y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.6,
                life: 0,
                maxLife: 20 + Math.random() * 16,
                size: isChip ? 3 + Math.random() * 2 : 6 + Math.random() * 5,
                color: isChip ? '#94a3b8' : i % 2 === 0 ? '#fb7185' : '#f97316',
                shape: isChip ? 'pixel' : 'neon_spark',
                gravity: isChip ? 0.14 : 0.08,
                drag: 0.94,
              });
            }
          }

          if (isFatalCrack) {
            if (progress < 0.35) {
              drawSplitRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, progress / 0.35);
            }
            if (crackImg) {
              const cSize = 135 + easeOutCubic(progress) * 95;
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - progress * 0.55);
              ctx.drawImage(crackImg, STONE_MAT_X - cSize / 2, STONE_MAT_Y - cSize / 2, cSize, cSize);
              ctx.restore();
            }
          } else {
            drawSplitRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, Math.min(1, progress * 1.8));
          }

          const recoil = easeOutCubic(Math.min(1, progress * 1.4)) * (isFatalCrack ? 52 : 28);
          if (leftHandImg) {
            ctx.drawImage(
              leftHandImg,
              LEFT_STEADY_IDLE_X - recoil * 0.7,
              LEFT_STEADY_IDLE_Y + recoil * 0.45,
              LEFT_STEADY_DRAW_W,
              LEFT_STEADY_DRAW_H
            );
          }
          if (chiselHandImg) {
            const tipX = STONE_MAT_X + 28 + recoil;
            const tipY = STONE_MAT_Y + 4 + recoil * 0.35;
            ctx.drawImage(
              chiselHandImg,
              tipX - CHISEL_DRAW_W * CHISEL_TIP_ANCHOR_X,
              tipY - CHISEL_DRAW_H * CHISEL_TIP_ANCHOR_Y,
              CHISEL_DRAW_W,
              CHISEL_DRAW_H
            );
          }

          // Master Runesmith's disappointed THUMBS DOWN from upper-right!
          if (smithThumbsDownImg) {
            let tdX = 960;
            let tdY = 236;
            let tdAngle = 0;
            if (elapsedMs < 280) {
              const t = smootherstep(elapsedMs / 280);
              const d = (1 - t) * 420;
              tdX += d;
              tdY -= d * 0.36;
            } else {
              // Subtle disappointed downward shake
              const shakeT = Math.min(1, (elapsedMs - 280) / 420);
              const shake = Math.sin(shakeT * Math.PI * 3) * (1 - shakeT * 0.5) * 7;
              tdY += Math.abs(shake) * 0.6;
              tdAngle = shake * 0.005;
            }
            const hx = tdX - SMITH_LEFT_W * SMITH_LEFT_AX;
            const hy = tdY - SMITH_LEFT_H * SMITH_LEFT_AY;
            drawSilhouetteContactShadow(
              ctx,
              smithThumbsDownImg,
              hx,
              hy,
              SMITH_LEFT_W,
              SMITH_LEFT_H,
              false,
              18,
              tdAngle
            );
            ctx.save();
            ctx.translate(tdX, tdY);
            if (tdAngle !== 0) ctx.rotate(tdAngle);
            ctx.drawImage(
              smithThumbsDownImg,
              -SMITH_LEFT_W * SMITH_LEFT_AX,
              -SMITH_LEFT_H * SMITH_LEFT_AY,
              SMITH_LEFT_W,
              SMITH_LEFT_H
            );
            ctx.restore();
          }

          if (progress >= 1 && !phaseFiredRef.current) {
            phaseFiredRef.current = true;
            callbacksRef.current.onCrackComplete?.();
          }
        }

        // 4. Update & Render Luminous Neon Forge Particles, Velocity-Trailed Sparks & Glowing Motes
        const particles = particlesRef.current;
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.prevX = p.x;
          p.prevY = p.y;
          const sway = p.swayAmp ? Math.sin(p.life * 0.14 + (p.swayPhase ?? 0)) * p.swayAmp : 0;
          p.x += p.vx + sway;
          p.y += p.vy;
          if (p.drag) {
            p.vx *= p.drag;
            p.vy *= p.drag;
          }
          p.vy += p.gravity ?? 0.08;
          p.life += 1;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          const t = p.life / p.maxLife;
          ctx.save();
          if (p.shape === 'neon_spark') {
            const alpha = Math.pow(1 - t, 1.35);
            const glowSprite = getNeonGlowSprite(p.color);
            ctx.globalCompositeOperation = 'lighter';
            // Silky velocity-aligned glowing spark trail
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(1.5, p.size * 0.28);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.prevX - p.vx * 1.6, p.prevY - p.vy * 1.6);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            // Hot white core streak
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(p.prevX - p.vx * 0.8, p.prevY - p.vy * 0.8);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            // Glowing ember head
            const gSize = p.size * (1.2 - t * 0.5);
            ctx.drawImage(glowSprite, p.x - gSize / 2, p.y - gSize / 2, gSize, gSize);
          } else if (p.shape === 'neon_mote') {
            // Smooth fade-in and fade-out luminous firefly orb
            const alpha = Math.sin(t * Math.PI) * 0.92;
            const glowSprite = getNeonGlowSprite(p.color);
            const gSize = p.size * (0.75 + 0.35 * Math.sin(p.life * 0.25 + (p.swayPhase ?? 0)));
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = alpha;
            ctx.drawImage(glowSprite, p.x - gSize / 2, p.y - gSize / 2, gSize, gSize);
          } else if (p.shape === 'neon_glint') {
            // Luminous tapered 4-point lens-flare twinkle (soft halo + delicate tapered white core)
            const twinkle = Math.sin(t * Math.PI);
            const glowSprite = getNeonGlowSprite(p.color);
            const gSize = p.size * (0.85 + 0.35 * twinkle);
            const arm = gSize * 0.72 * twinkle;
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = twinkle * 0.9;
            ctx.drawImage(glowSprite, p.x - gSize / 2, p.y - gSize / 2, gSize, gSize);
            // Tapered diamond-flare arms (smooth, never boxy!)
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = twinkle * 0.95;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - arm);
            ctx.lineTo(p.x + 1.4, p.y);
            ctx.lineTo(p.x, p.y + arm);
            ctx.lineTo(p.x - 1.4, p.y);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(p.x - arm, p.y);
            ctx.lineTo(p.x, p.y + 1.4);
            ctx.lineTo(p.x + arm, p.y);
            ctx.lineTo(p.x, p.y - 1.4);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.globalAlpha = 1 - t;
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
          }
          ctx.restore();
        }

        ctx.restore();
      } catch {
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [order, animState, hoverIntensity, isFatalCrack]);

  const tierCfg = FORGE_TIERS[order.question.tier];
  const isEasyRandom = order.question.tier === 'easy' && !order.isEdenCursedFinale;
  const elemMeta = FORGE_ELEMENTS[order.element];
  const weaponTitle =
    order.isEdenCursedFinale && animState === 'socketed'
      ? order.cleansedWeaponName || order.weaponName
      : order.weaponName;
  const runeBadgeClass = isEasyRandom
    ? elemMeta.badgeClass
    : order.isEdenCursedFinale
      ? 'border-emerald-400/80 bg-emerald-950/85 text-emerald-200'
      : tierCfg.badgeClass;
  const runeBadgeLabel = isEasyRandom
    ? `${elemMeta.colorLabel} RUNE`
    : order.isEdenCursedFinale
      ? 'EDEN PURITY RUNE'
      : order.stoneRealm === 'dread'
        ? 'DREAD RUNE'
        : 'BLIGHT RUNE';

  return (
    <RealmAspectStageShell
      ambientBgSrc="/images/function-forge/workbench-bg.webp"
      bgClass="bg-[#080d18]"
      borderClass=""
    >
      <div className="relative aspect-[1820/560] w-full overflow-hidden bg-[#0b1220] select-none">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="h-full w-full block"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Unified Top-Left Master Runesmith Dialogue & Top-Right CLO Badge */}
      <RealmStageHudOverlay
        speaker="Master Runesmith"
        speakerClass={
          order.isRareBlackRune
            ? 'text-purple-300'
            : order.isEdenCursedFinale
              ? 'text-emerald-300'
              : 'text-amber-300'
        }
        dialogue={smithDialogue}
        cloLabel={order.question.cloFocus}
      />

      {/* Bottom-Left Weapon, Rune & Active Glyph Plaque */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 z-20 flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-md backdrop-blur-[2px] ${
            order.isEdenCursedFinale
              ? animState === 'socketed'
                ? 'border-emerald-400 bg-emerald-950/85 text-emerald-200'
                : 'border-rose-500 bg-rose-950/90 text-rose-200'
              : tierCfg.badgeClass
          }`}
        >
          {order.isEdenCursedFinale && animState !== 'socketed' ? 'CURSED: ' : ''}
          {weaponTitle}
        </span>

        <span
          className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-md backdrop-blur-[2px] ${runeBadgeClass}`}
        >
          {runeBadgeLabel}
        </span>

        <span className="rounded-sm border border-slate-600/80 bg-[#070d18]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-200 shadow-md backdrop-blur-[2px]">
          #{String(order.stoneId).padStart(2, '0')} · GLYPH{' '}
          <span className="font-black text-amber-300">{order.glyph.symbol}</span>
        </span>
      </div>

      {/* Bottom-Right Live Forge State Pill */}
      <div className="pointer-events-none absolute bottom-2 right-2.5 z-20">
        <span className="rounded-sm border border-slate-600/80 bg-[#070d18]/85 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-sky-200 shadow-md backdrop-blur-[2px]">
          {animState === 'entering'
            ? order.isRareBlackRune
              ? 'RARE CROW OMEN...'
              : 'SETTING WORKBENCH...'
            : animState === 'carving'
              ? `CHISELING ${order.glyph.symbol}...`
              : animState === 'embedding'
                ? 'SOCKETING RUNE...'
                : animState === 'purifying'
                  ? 'EDEN PURIFICATION!'
                  : animState === 'socketed'
                    ? order.isEdenCursedFinale
                      ? '★ EDEN CLEANSED!'
                      : '✓ RUNE SOCKETED!'
                    : animState === 'cracked'
                      ? isFatalCrack
                        ? 'RUNE SHATTERED!'
                        : 'RUNE SPLIT IN HALF'
                      : `CARVING ${order.glyph.symbol}...`}
        </span>
      </div>
      </div>
    </RealmAspectStageShell>
  );
}
