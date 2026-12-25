'use client';

import React, { useEffect, useRef } from 'react';
import {
  FORGE_ELEMENTS,
  FORGE_STATIC_ASSETS,
  FORGE_STONES,
  FORGE_WEAPONS,
  type ForgeElement,
  type ForgeWeaponType,
  getForgeElementStoneSrc,
} from '@/lib/game-engine/function-forge-assets';
import {
  FORGE_TIERS,
  type GeneratedForgeOrder,
} from '@/lib/game-engine/function-forge-bank';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import { RealmStageHudOverlay } from '@/components/game/RealmUiStandard';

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
  onEnterComplete?: () => void;
  onCarveComplete?: () => void;
  onEmbedComplete?: () => void;
  onPurifyComplete?: () => void;
  onCrackComplete?: () => void;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const CANVAS_W = 1365;
const CANVAS_H = 420;

// Cutting mat zones calibrated to panoramic 1493x640 workbench-bg.png cover-fit at 1820/560 ratio
const WEAPON_CENTER_X = 682;
const WEAPON_CENTER_Y = 272;

// Twilight castle window & flat empty stone windowsill (right of potted plant)
const WINDOW_ENTRY_X = 646;
const WINDOW_ENTRY_Y = -58; // Starts cleanly outside/above the window arch (no fade-in needed!)
const WINDOW_SILL_X = 656;
const WINDOW_SILL_Y = 170;

// Real-world physical weapon scaling (max size inside cutting mat without obstructing background props)
const WEAPON_PHYSICAL_BOUNDS: Record<ForgeWeaponType, { maxW: number; maxH: number }> = {
  staff: { maxW: 595, maxH: 132 },
  axe: { maxW: 535, maxH: 158 },
  sword: { maxW: 515, maxH: 130 },
  bow: { maxW: 480, maxH: 136 },
  dagger: { maxW: 295, maxH: 94 },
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

// Master Runesmith exact unstretched bracer + muscular forearm + chainmail (803x561 -> 530x370)
// Paired with a 2-layer articulated pixel-art leather gauntlet (Back Palm+Thumb behind handle, 4 Curled Fingers in front of handle!)
const SMITH_FOREARM_W = 530;
const SMITH_FOREARM_H = 370;
const SMITH_FOREARM_WRIST_Y = 0.56;

// 5-stop retro RPG elemental steel palettes for TRUE pixel-level weapon transformation
// Stops: [dark outline, deep shadow, mid metallic body, bright blade edge, specular highlight]
const WEAPON_ELEM_PALETTES: Record<ForgeElement, [number, number, number][]> = {
  ice: [
    [10, 20, 42],
    [24, 68, 128],
    [56, 152, 226],
    [140, 224, 255],
    [240, 252, 255],
  ],
  fire: [
    [34, 10, 14],
    [122, 26, 22],
    [216, 66, 28],
    [252, 156, 48],
    [255, 242, 186],
  ],
  nature: [
    [10, 26, 16],
    [22, 86, 48],
    [48, 166, 86],
    [126, 232, 142],
    [232, 255, 224],
  ],
  wind: [
    [26, 34, 48],
    [98, 114, 138],
    [174, 192, 212],
    [232, 240, 250],
    [255, 255, 255],
  ],
  black: [
    [6, 4, 12],
    [20, 12, 34],
    [46, 28, 76],
    [118, 72, 188],
    [224, 196, 255],
  ],
};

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

function samplePaletteColor(
  stops: [number, number, number][],
  lum01: number
): [number, number, number] {
  const t = clamp01(lum01) * (stops.length - 1);
  const i0 = Math.min(stops.length - 2, Math.floor(t));
  const f = t - i0;
  const c0 = stops[i0];
  const c1 = stops[i0 + 1];
  return [
    Math.round(c0[0] + (c1[0] - c0[0]) * f),
    Math.round(c0[1] + (c1[1] - c0[1]) * f),
    Math.round(c0[2] + (c1[2] - c0[2]) * f),
  ];
}

export function FunctionForgeStage({
  order,
  animState,
  hoverIntensity,
  isFatalCrack = false,
  smithDialogue,
  onEnterComplete,
  onCarveComplete,
  onEmbedComplete,
  onPurifyComplete,
  onCrackComplete,
}: FunctionForgeStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const transformedWeaponCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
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
    img.src = src;
    cache.set(src, img);
    return null;
  };

  // Build & cache a truly palette-transformed elemental weapon sprite with the elemental VFX embedded INSIDE the weapon silhouette!
  const getTransformedWeaponCanvas = (
    weaponSrc: string,
    weaponImg: HTMLImageElement,
    element: ForgeElement,
    elemVfxImg: HTMLImageElement | null
  ): HTMLCanvasElement => {
    const key = `${weaponSrc}|${element}|${elemVfxImg ? 'vfx' : 'base'}`;
    const cached = transformedWeaponCacheRef.current.get(key);
    if (cached) return cached;

    const w = weaponImg.naturalWidth;
    const h = weaponImg.naturalHeight;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return off;

    octx.imageSmoothingEnabled = false;
    octx.drawImage(weaponImg, 0, 0, w, h);

    // 1) Pixel-level elemental steel transformation (preserves dark 1px pixel outlines & bevel shading!)
    try {
      const imgData = octx.getImageData(0, 0, w, h);
      const data = imgData.data;
      const stops = WEAPON_ELEM_PALETTES[element];
      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 20) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        // Keep dark ink outlines crisp; transform metallic/wood/crystal surfaces cleanly into elemental palette
        const mapped = samplePaletteColor(stops, clamp01((lum - 0.06) / 0.88));
        // Blend 82% elemental palette + 18% original weapon detail so blade geometry & craftsmanship shine through
        const blend = lum < 0.14 ? 0.45 : 0.84;
        data[i] = Math.round(r * (1 - blend) + mapped[0] * blend);
        data[i + 1] = Math.round(g * (1 - blend) + mapped[1] * blend);
        data[i + 2] = Math.round(b * (1 - blend) + mapped[2] * blend);
      }
      octx.putImageData(imgData, 0, 0);
    } catch {
      // Fallback if tainted canvas
    }

    // 2) Embed the elemental VFX texture DIRECTLY INSIDE the weapon silhouette (source-atop!)
    if (elemVfxImg) {
      octx.save();
      octx.globalCompositeOperation = 'source-atop';
      octx.globalAlpha = element === 'black' ? 0.62 : 0.52;
      octx.drawImage(elemVfxImg, -w * 0.06, -h * 0.1, w * 1.12, h * 1.2);
      octx.restore();
    }

    transformedWeaponCacheRef.current.set(key, off);
    return off;
  };

  // Preload current order's assets + static workbench assets
  useEffect(() => {
    const stoneSrc = getForgeElementStoneSrc(order.element, order.stoneId);
    const weaponSrc = FORGE_WEAPONS[order.weaponTier][order.weaponType].src;
    const elemMeta = FORGE_ELEMENTS[order.element];
    const urls = [
      FORGE_STATIC_ASSETS.workbenchBg,
      FORGE_STATIC_ASSETS.handLeftSteady,
      FORGE_STATIC_ASSETS.handRightChisel,
      FORGE_STATIC_ASSETS.handRightEmbed,
      FORGE_STATIC_ASSETS.handSmithForearm,
      FORGE_STATIC_ASSETS.crowFlyIn,
      FORGE_STATIC_ASSETS.crowPerchCaw,
      FORGE_STATIC_ASSETS.crowTakeoffCaw,
      FORGE_STATIC_ASSETS.crowFlyOut,
      FORGE_STATIC_ASSETS.vfxChiselSparks,
      FORGE_STATIC_ASSETS.vfxSocketIgnition,
      FORGE_STATIC_ASSETS.vfxRuneCrack,
      FORGE_STATIC_ASSETS.vfxEdenPurify,
      elemMeta.vfxSrc,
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
        const elemMeta = FORGE_ELEMENTS[order.element];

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

        // 1. Workbench POV Background (ALWAYS keeps its true natural warm-lamp colors — never altered by Crow!)
        const bgImg = getImage(FORGE_STATIC_ASSETS.workbenchBg);
        if (bgImg) {
          const scale = Math.max(CANVAS_W / bgImg.naturalWidth, CANVAS_H / bgImg.naturalHeight);
          const drawW = bgImg.naturalWidth * scale;
          const drawH = bgImg.naturalHeight * scale;
          const dx = (CANVAS_W - drawW) / 2;
          const dy = Math.min(0, (CANVAS_H - drawH) * 0.9);
          ctx.drawImage(bgImg, dx, dy, drawW, drawH);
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
        const elemVfxImg = getImage(elemMeta.vfxSrc);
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
        // Order #2+: 7-Keyframe Rigid-Body Hand-to-Weapon Placement:
        //   KEYFRAME A (0..120ms): Secure grip off-screen right
        //   KEYFRAME B-C (120..780ms): Lift & transport toward center mat as one rigid body
        //   KEYFRAME D (780..1120ms): Controlled vertical descent to physical contact with mat (lift -> 0)
        //   KEYFRAME E (1120..1280ms): Weight transfer to workbench (weapon 100% stationary, wrist relaxes)
        //   KEYFRAME F (1280..1620ms): Individual finger uncurl (Index->Middle->Ring->Pinky) -> thumb release -> palm separates
        //   KEYFRAME G (1620..2120ms): Smooth retraction off-screen right
        const smithDeliversWeapon = order.orderNumber > 1;
        const handleNorm = WEAPON_HANDLE_GRIP[order.weaponType];

        // Compute resting handle position on the cutting mat
        const restWeaponX = WEAPON_CENTER_X - wDrawW / 2;
        const restWeaponY = WEAPON_CENTER_Y - wDrawH / 2;
        const restHandleX = restWeaponX + wDrawW * handleNorm.x;
        const restHandleY = restWeaponY + wDrawH * handleNorm.y;

        // Rigid-body hand/grip state
        let gripX = restHandleX;
        let gripY = restHandleY;
        let gripAngle = 0;
        let weaponLift = 0;
        let weaponTilt = 0;
        let fingerCurls: [number, number, number, number] = [1, 1, 1, 1];
        let thumbCurl = 1;
        let smithVisible = false;

        // Weapon center derived directly from grip while held (rigid-body lockstep!), stationary once placed!
        let wCenterX = WEAPON_CENTER_X;
        let wCenterY = WEAPON_CENTER_Y;

        if (animState === 'entering' && smithDeliversWeapon && elapsedMs < 2140) {
          smithVisible = true;
          const startTravelX = CANVAS_W - WEAPON_CENTER_X + wDrawW * 0.56;

          if (elapsedMs < 780) {
            // KEYFRAMES A-C: Firm grip, lifted carry & smooth transport toward center mat
            const t = smootherstep(elapsedMs / 780);
            const dx = startTravelX * (1 - t);
            weaponLift = 36 - t * 14; // 36px -> 22px above mat
            weaponTilt = -0.048 * (1 - t) - 0.014 * t;
            gripX = restHandleX + dx;
            gripY = restHandleY - weaponLift;
            gripAngle = weaponTilt;
            // Rigid-body weapon transform anchored to the exact grip point inside the palm!
            const relX = WEAPON_CENTER_X - restHandleX;
            const relY = WEAPON_CENTER_Y - restHandleY;
            const cosA = Math.cos(weaponTilt);
            const sinA = Math.sin(weaponTilt);
            wCenterX = gripX + relX * cosA - relY * sinA;
            wCenterY = gripY + relX * sinA + relY * cosA;
          } else if (elapsedMs < 1120) {
            // KEYFRAME D: Controlled vertical descent to physical mat contact (zero horizontal sliding!)
            const t = smootherstep((elapsedMs - 780) / 340);
            weaponLift = 22 * (1 - t);
            weaponTilt = -0.014 * (1 - t);
            gripX = restHandleX;
            gripY = restHandleY - weaponLift;
            gripAngle = weaponTilt;
            const relX = WEAPON_CENTER_X - restHandleX;
            const relY = WEAPON_CENTER_Y - restHandleY;
            const cosA = Math.cos(weaponTilt);
            const sinA = Math.sin(weaponTilt);
            wCenterX = gripX + relX * cosA - relY * sinA;
            wCenterY = gripY + relX * sinA + relY * cosA;
            if (t > 0.94 && !soundFlagsRef.current.weaponThud) {
              soundFlagsRef.current.weaponThud = true;
              pixelSfx.playWeaponSetDown();
            }
          } else if (elapsedMs < 1280) {
            // KEYFRAME E: Weight transfer — weapon is 100% stationary on mat, wrist eases pressure
            const t = smootherstep((elapsedMs - 1120) / 160);
            weaponLift = 0;
            weaponTilt = 0;
            wCenterX = WEAPON_CENTER_X;
            wCenterY = WEAPON_CENTER_Y;
            gripX = restHandleX;
            gripY = restHandleY - t * 2;
            gripAngle = t * 0.025;
            fingerCurls = [1 - t * 0.12, 1 - t * 0.08, 1 - t * 0.05, 1];
            thumbCurl = 1 - t * 0.1;
          } else if (elapsedMs < 1620) {
            // KEYFRAME F: Staggered individual finger release (Index -> Middle -> Ring -> Pinky) -> Thumb -> Palm separation!
            const fe = elapsedMs - 1280;
            weaponLift = 0;
            weaponTilt = 0;
            wCenterX = WEAPON_CENTER_X;
            wCenterY = WEAPON_CENTER_Y;
            fingerCurls = [
              1 - smootherstep(fe / 180) * 0.88 - 0.12,
              1 - smootherstep((fe - 40) / 180) * 0.92 - 0.08,
              1 - smootherstep((fe - 80) / 180) * 0.95 - 0.05,
              1 - smootherstep((fe - 120) / 180),
            ];
            thumbCurl = 1 - smootherstep((fe - 110) / 190) * 0.9 - 0.1;
            const sepT = smootherstep((fe - 140) / 200);
            gripX = restHandleX + sepT * 20;
            gripY = restHandleY - 2 - sepT * 24;
            gripAngle = 0.025 + sepT * 0.04;
          } else {
            // KEYFRAME G: Smooth open-hand retraction off-screen right (weapon stays 100% stationary!)
            const rt = smootherstep((elapsedMs - 1620) / 500);
            weaponLift = 0;
            weaponTilt = 0;
            wCenterX = WEAPON_CENTER_X;
            wCenterY = WEAPON_CENTER_Y;
            fingerCurls = [0, 0, 0, 0];
            thumbCurl = 0;
            gripX = restHandleX + 20 + rt * (CANVAS_W - restHandleX + 240);
            gripY = restHandleY - 26 - rt * 14;
            gripAngle = 0.065;
          }
        }

        const wX = Math.round(wCenterX - wDrawW / 2);
        const wY = Math.round(wCenterY - wDrawH / 2);

        const flippedSocketX = 1 - weaponMeta.socketX;
        const socketCanvasX = wX + wDrawW * flippedSocketX;
        const socketCanvasY = wY + wDrawH * weaponMeta.socketY;
        const socketPixelSize = Math.max(
          20,
          Math.min(36, Math.round(wDrawH * weaponMeta.socketR * 2.05))
        );

        let elemTransformWave = 0;
        if (animState === 'socketed' || animState === 'purifying') {
          elemTransformWave = 1;
        } else if (animState === 'embedding' && elapsedMs >= 840) {
          elemTransformWave = smootherstep((elapsedMs - 840) / 340);
        }

        const smithForearmImg = getImage(FORGE_STATIC_ASSETS.handSmithForearm);

        // =========================================================================
        // LAYER 1 (BEHIND WEAPON): Master Runesmith Forearm + Riveted Bracer + Leather Palm + Opposing Thumb
        // The weapon handle literally sits INSIDE this palm and against the opposing thumb!
        // =========================================================================
        if (smithVisible) {
          const armLift = Math.max(8, weaponLift + (restHandleY - gripY) * 0.5);
          ctx.save();
          ctx.translate(gripX, gripY);
          if (gripAngle !== 0) ctx.rotate(gripAngle);

          // 1a) Exact original riveted leather bracer + muscular forearm + chainmail sleeve (zero stretching!)
          if (smithForearmImg) {
            const fx = 28;
            const fy = -SMITH_FOREARM_H * SMITH_FOREARM_WRIST_Y;
            drawSilhouetteContactShadow(
              ctx,
              smithForearmImg,
              fx,
              fy,
              SMITH_FOREARM_W,
              SMITH_FOREARM_H,
              false,
              armLift
            );
            ctx.drawImage(smithForearmImg, fx, fy, SMITH_FOREARM_W, SMITH_FOREARM_H);
          }

          // 1b) Leather gauntlet palm cup supporting the weapon handle from underneath/behind
          ctx.save();
          // Grounded palm shadow on mat
          ctx.fillStyle = `rgba(6, 4, 10, ${Math.max(0.16, 0.38 - armLift * 0.005)})`;
          ctx.beginPath();
          ctx.ellipse(2 + armLift * 0.3, 14 + armLift * 0.5, 42, 22, 0, 0, Math.PI * 2);
          ctx.fill();

          // Dark-brown leather palm body matching smith-forearm bracer palette
          ctx.fillStyle = '#5e3820';
          ctx.strokeStyle = '#1e120d';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-36, -24, 72, 48, 16);
          ctx.fill();
          ctx.stroke();

          // Deep palm hollow crease where the weapon handle seats
          ctx.fillStyle = '#3b2112';
          ctx.beginPath();
          ctx.roundRect(-30, -10, 58, 20, 8);
          ctx.fill();

          // Opposing leather thumb braced along the upper-back side of the handle (pivots open during release!)
          const thumbOpenY = (1 - thumbCurl) * -14;
          const thumbRot = -0.18 - (1 - thumbCurl) * 0.42;
          ctx.save();
          ctx.translate(16, -16 + thumbOpenY * 0.4);
          ctx.rotate(thumbRot);
          ctx.fillStyle = '#7b4d2d';
          ctx.strokeStyle = '#1e120d';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-34, -10, 40, 18, 9);
          ctx.fill();
          ctx.stroke();
          // Warm highlight along thumb ridge
          ctx.fillStyle = '#9e6840';
          ctx.fillRect(-26, -6, 22, 5);
          ctx.restore();

          ctx.restore();
          ctx.restore();
        }

        // Subtle cursed shadow aura if Eden Cursed weapon not yet purified
        if (order.isEdenCursedFinale && !showCleansed) {
          const pulse = 0.55 + 0.45 * Math.sin(now * 0.006);
          const aura = ctx.createRadialGradient(
            wCenterX,
            wCenterY,
            16,
            wCenterX,
            wCenterY,
            wDrawW * 0.48
          );
          aura.addColorStop(0, `rgba(220, 38, 38, ${0.22 * pulse})`);
          aura.addColorStop(0.6, `rgba(126, 34, 206, ${0.14 * pulse})`);
          aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aura;
          ctx.fillRect(wX - 40, wY - 40, wDrawW + 80, wDrawH + 80);
        }

        // Draw Weapon (normal steel -> TRUE pixel-level elemental weapon transformation expanding from the socket!)
        if (weaponImg) {
          drawSilhouetteContactShadow(
            ctx,
            weaponImg,
            wX,
            wY,
            wDrawW,
            wDrawH,
            true,
            weaponLift,
            weaponTilt
          );

          // Base weapon (drawn while not yet 100% transformed)
          if (elemTransformWave < 0.99) {
            ctx.save();
            if (showCleansed) {
              ctx.shadowColor = 'rgba(110, 231, 183, 0.55)';
              ctx.shadowBlur = 16;
            }
            ctx.translate(wCenterX, wCenterY);
            if (weaponTilt !== 0) ctx.rotate(weaponTilt);
            ctx.scale(-1, 1);
            ctx.drawImage(weaponImg, -wDrawW / 2, -wDrawH / 2, wDrawW, wDrawH);
            ctx.restore();
          }

          // Transformed Elemental Weapon (true palette-remapped steel + VFX embedded INSIDE the weapon silhouette!)
          if (elemTransformWave > 0.01) {
            const transformedCanvas = getTransformedWeaponCanvas(
              weaponMeta.src,
              weaponImg,
              order.element,
              elemVfxImg
            );
            ctx.save();
            // Radial transformation wave expanding outward from the socketed rune!
            if (elemTransformWave < 0.99) {
              const waveRadius = elemTransformWave * wDrawW * 1.05;
              ctx.beginPath();
              ctx.arc(socketCanvasX, socketCanvasY, waveRadius, 0, Math.PI * 2);
              ctx.clip();
            }
            ctx.shadowColor = showCleansed ? 'rgba(110, 231, 183, 0.7)' : elemMeta.glow;
            ctx.shadowBlur = 14 + elemTransformWave * 8;
            ctx.translate(wCenterX, wCenterY);
            if (weaponTilt !== 0) ctx.rotate(weaponTilt);
            ctx.scale(-1, 1);
            ctx.drawImage(transformedCanvas, -wDrawW / 2, -wDrawH / 2, wDrawW, wDrawH);
            ctx.restore();

            // Glowing elemental shock-ring along the expanding transformation wave front
            if (elemTransformWave > 0.04 && elemTransformWave < 0.96) {
              const waveRadius = elemTransformWave * wDrawW * 0.95;
              ctx.save();
              ctx.strokeStyle = elemMeta.core;
              ctx.shadowColor = elemMeta.glow;
              ctx.shadowBlur = 14;
              ctx.globalAlpha = (1 - elemTransformWave) * 0.85;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(socketCanvasX, socketCanvasY, waveRadius, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Tight hugging elemental rim-glow around the transformed weapon (keeps the weapon 100% crisp & readable!)
            if (elemVfxImg) {
              const pulse = 0.96 + 0.04 * Math.sin(now * 0.0055);
              const auraW = wDrawW * 1.04 * pulse;
              const auraH = Math.max(wDrawH * 1.08, 92) * pulse;
              ctx.save();
              ctx.globalAlpha = elemTransformWave * (order.element === 'black' ? 0.48 : 0.42);
              ctx.globalCompositeOperation = order.element === 'black' ? 'source-over' : 'lighter';
              ctx.drawImage(
                elemVfxImg,
                wCenterX - auraW / 2,
                wCenterY - auraH / 2,
                auraW,
                auraH
              );
              ctx.restore();
            }

            // Ambient elemental particles drifting off the transformed weapon
            if (animState === 'socketed' && now - lastElemPartRef.current > 95) {
              lastElemPartRef.current = now;
              const px = wX + Math.random() * wDrawW;
              const py = wY + Math.random() * wDrawH;
              const cols = elemMeta.particleColors;
              const col = cols[Math.floor(Math.random() * cols.length)];
              particlesRef.current.push({
                x: px,
                y: py,
                vx: order.element === 'wind' ? -2.4 - Math.random() * 1.6 : (Math.random() - 0.5) * 1.4,
                vy:
                  order.element === 'ice'
                    ? 0.4 + Math.random() * 0.8
                    : order.element === 'wind'
                      ? (Math.random() - 0.5) * 0.6
                      : -0.9 - Math.random() * 1.3,
                life: 0,
                maxLife: 22 + Math.random() * 18,
                size: 2.5 + Math.random() * 2.5,
                color: col,
              });
            }
          }
        }

        // =========================================================================
        // LAYER 3 (IN FRONT OF WEAPON): 4 Individual Articulated Leather Fingers Wrapping OVER & AROUND the Handle!
        // Index -> Middle -> Ring -> Pinky curl tightly around the handle during carry/descent,
        // then individually uncurl one-by-one during Keyframe F after the weapon touches the mat!
        // =========================================================================
        if (smithVisible) {
          ctx.save();
          ctx.translate(gripX, gripY);
          if (gripAngle !== 0) ctx.rotate(gripAngle);

          // Subtle contact shadow cast by the curled fingers directly onto the weapon handle
          const avgCurl =
            (fingerCurls[0] + fingerCurls[1] + fingerCurls[2] + fingerCurls[3]) * 0.25;
          if (avgCurl > 0.15) {
            ctx.fillStyle = `rgba(12, 6, 4, ${0.42 * avgCurl})`;
            ctx.fillRect(-30, -8, 62, 20);
          }

          // 4 individual leather fingers aligned horizontally across the handle
          const fingerXs = [-24, -8, 8, 23];
          const fingerWidths = [14, 15, 14, 13];
          const fingerMaxLens = [34, 38, 36, 31];

          for (let fi = 0; fi < 4; fi += 1) {
            const c = clamp01(fingerCurls[fi]);
            const fx = fingerXs[fi];
            const fw = fingerWidths[fi];
            const fullLen = fingerMaxLens[fi];

            // As curl goes 1 -> 0: finger uncurls from wrapping down OVER/UNDER the handle (-14..+22)
            // to opening upward/outward away from the handle!
            const startY = -18 - (1 - c) * 8;
            const len = fullLen * (0.62 + 0.38 * c);
            const tipSplayX = (fi - 1.5) * (1 - c) * 4;

            ctx.save();
            ctx.translate(fx, startY);
            ctx.rotate((1 - c) * (fi - 1.5) * 0.1);

            // Leather finger segment wrapping over the weapon handle
            ctx.fillStyle = '#764a2b';
            ctx.strokeStyle = '#1e120d';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.roundRect(-fw / 2 + tipSplayX * 0.3, 0, fw, len, 6);
            ctx.fill();
            ctx.stroke();

            // Stepped retro pixel knuckle highlight (upper ridge catching warm lamp)
            ctx.fillStyle = '#a36d42';
            ctx.fillRect(Math.round(-fw / 2 + 3), 3, fw - 6, 6);

            // Mid-joint leather crease line (gives real curled finger anatomy!)
            ctx.fillStyle = '#4a2b18';
            ctx.fillRect(Math.round(-fw / 2 + 2), Math.round(len * 0.48), fw - 4, 3);

            // Lower wrapped fingertip shadow tucking under the handle when curled
            if (c > 0.3) {
              ctx.fillStyle = '#3d2213';
              ctx.fillRect(Math.round(-fw / 2 + 2), Math.round(len - 7), fw - 4, 5);
            }

            ctx.restore();
          }

          // Leather wrist-cuff bridge seamlessly joining the gauntlet hand into smith-forearm.png's riveted bracer
          ctx.fillStyle = '#6c4225';
          ctx.strokeStyle = '#1e120d';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.roundRect(22, -22, 18, 44, 6);
          ctx.fill();
          ctx.stroke();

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

        // Helper to render the Elemental Rune Stone + Recessed Chiseled Glyph
        const stoneImg = getImage(getForgeElementStoneSrc(order.element, order.stoneId));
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
        const leftHandImg = getImage(FORGE_STATIC_ASSETS.handLeftSteady);
        const chiselHandImg = getImage(FORGE_STATIC_ASSETS.handRightChisel);
        const embedHandImg = getImage(FORGE_STATIC_ASSETS.handRightEmbed);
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
              // Rune stone is ALREADY visibly waiting in its true elemental color inside the crystal tray!
              drawCompositeRuneStone(boxTarget.x + 2, boxTarget.y + 2, 46, 'none', 1);
              drawLeftPinchHand(restStartX, restStartY, -0.04, 1);
            } else if (pe < 520) {
              // Stone sits visibly in the tray while left hand reaches right onto it
              drawCompositeRuneStone(boxTarget.x + 2, boxTarget.y + 2, 46, 'none', 1);
              const t = smootherstep(pe / 520);
              const px = quadBezier(restStartX, 140, boxTarget.x, t);
              const py = quadBezier(restStartY, 340, boxTarget.y, t);
              drawLeftPinchHand(px, py, -0.04 - 0.06 * t, 1);
            } else if (pe < 660) {
              // Hand pinches that exact elemental stone inside the tray
              drawCompositeRuneStone(boxTarget.x + 2, boxTarget.y + 2, 46, 'none', 2);
              drawLeftPinchHand(boxTarget.x, boxTarget.y, -0.1, 1);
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

          if (now - lastIdleDustRef.current > 280) {
            lastIdleDustRef.current = now;
            particlesRef.current.push({
              x: tipX,
              y: tipY,
              vx: (Math.random() - 0.5) * 1.2,
              vy: -0.5 - Math.random() * 0.9,
              life: 0,
              maxLife: 16 + Math.random() * 10,
              size: 2 + Math.random() * 1.5,
              color: Math.random() > 0.4 ? elemMeta.core : elemMeta.glow,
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
            for (let i = 0; i < 6; i += 1) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 1.2 + Math.random() * 2.8;
              particlesRef.current.push({
                x: tipX,
                y: tipY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 1.4,
                life: 0,
                maxLife: 16 + Math.random() * 14,
                size: 2.5 + Math.random() * 2.5,
                color: i % 2 === 0 ? elemMeta.core : elemMeta.glow,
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
              for (let i = 0; i < 24; i += 1) {
                const ang = (Math.PI * 2 * i) / 24 + Math.random() * 0.2;
                const spd = 1.6 + Math.random() * 3.8;
                const cols = elemMeta.particleColors;
                particlesRef.current.push({
                  x: socketCanvasX,
                  y: socketCanvasY,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd - 0.6,
                  life: 0,
                  maxLife: 24 + Math.random() * 16,
                  size: 3 + Math.random() * 3.5,
                  color: cols[i % cols.length],
                });
              }
            }
            const outT = smootherstep((elapsedMs - 880) / 300);

            drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0, true);

            if (ignitionImg) {
              const bSize = 62 + easeOutCubic((elapsedMs - 880) / 300) * 145;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = Math.max(0, 1 - outT * 0.72);
              ctx.drawImage(
                ignitionImg,
                socketCanvasX - bSize / 2,
                socketCanvasY - bSize / 2,
                bSize,
                bSize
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
          drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0, true);

          const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
          ctx.save();
          ctx.strokeStyle = elemMeta.glow;
          ctx.globalAlpha = 0.34 + 0.34 * pulse;
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * (0.54 + 0.06 * pulse), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (animState === 'cracked') {
          const CRACK_DURATION = isFatalCrack ? 1050 : 880;
          const progress = clamp01(elapsedMs / CRACK_DURATION);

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

          if (progress >= 1 && !phaseFiredRef.current) {
            phaseFiredRef.current = true;
            callbacksRef.current.onCrackComplete?.();
          }
        }

        // 4. Update & Render Pixel Sparks / Elemental Particles
        const particles = particlesRef.current;
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.08;
          p.life += 1;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          const alpha = 1 - p.life / p.maxLife;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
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
  const elemMeta = FORGE_ELEMENTS[order.element];
  const weaponTitle =
    order.isEdenCursedFinale && animState === 'socketed'
      ? order.cleansedWeaponName || order.weaponName
      : order.weaponName;

  return (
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

      {/* Bottom-Left Weapon, Elemental Rune & Active Glyph Plaque */}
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
          {animState === 'socketed' ? `${elemMeta.label} ` : ''}
          {weaponTitle}
        </span>

        <span
          className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-md backdrop-blur-[2px] ${elemMeta.badgeClass}`}
        >
          {elemMeta.colorLabel} · {elemMeta.label} RUNE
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
                ? `INFUSING ${elemMeta.label}...`
                : animState === 'purifying'
                  ? 'EDEN PURIFICATION!'
                  : animState === 'socketed'
                    ? `${elemMeta.label} AWAKENED!`
                    : animState === 'cracked'
                      ? isFatalCrack
                        ? 'RUNE SHATTERED!'
                        : 'RUNE SPLIT IN HALF'
                      : `CARVING ${order.glyph.symbol}...`}
        </span>
      </div>
    </div>
  );
}
