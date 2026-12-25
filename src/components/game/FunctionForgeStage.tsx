'use client';

import React, { useEffect, useRef } from 'react';
import {
  FORGE_STATIC_ASSETS,
  FORGE_STONES,
  FORGE_WEAPONS,
  type ForgeWeaponType,
  getForgeStoneSrc,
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

// Exact flipped handle grip coordinates per weapon type so Master Runesmith holds each weapon carefully by its handle!
const WEAPON_HANDLE_GRIP: Record<ForgeWeaponType, { x: number; y: number }> = {
  sword: { x: 0.86, y: 0.50 }, // Leather-wrapped sword hilt on the right
  dagger: { x: 0.83, y: 0.50 }, // Dagger grip on the right
  axe: { x: 0.78, y: 0.48 }, // Wooden war axe shaft on the right
  staff: { x: 0.75, y: 0.50 }, // Runecaster staff shaft on the right
  bow: { x: 0.66, y: 0.42 }, // Recurve bow limb/riser grip
};

// Normalized anchor points on the extended-sleeve hand sprites
// Exact sharpened steel edge of right-chisel.png (measured at x=0.0084, y=0.4847)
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

const SMITH_GRIP_ANCHOR_X = 0.145;
const SMITH_GRIP_ANCHOR_Y = 0.55;
// Scaled to exact camera distance of the workbench so ONLY gauntlet + bracer + muscular forearm enter from off-screen right (torso stays naturally off-screen!)
const SMITH_DRAW_W = 900;
const SMITH_DRAW_H = 412;

const REALM_GLOW_COLORS: Record<string, { core: string; glow: string; groove: string }> = {
  dusk: { core: '#fffbeb', glow: '#f59e0b', groove: '#3b1806' },
  dread: { core: '#fff1f2', glow: '#f43f5e', groove: '#3b0712' },
  blight: { core: '#fdf4ff', glow: '#d946ef', groove: '#2e064a' },
  eden: { core: '#ecfdf5', glow: '#34d399', groove: '#064e3b' },
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function easeInQuad(t: number): number {
  const c = clamp01(t);
  return c * c;
}

// Quintic smootherstep: zero velocity & zero acceleration at both ends (eliminates abrupt starts/stops & bouncing)
function smootherstep(t: number): number {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

// Quadratic Bezier interpolation for natural curved hand paths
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
  onEnterComplete,
  onCarveComplete,
  onEmbedComplete,
  onPurifyComplete,
  onCrackComplete,
}: FunctionForgeStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const phaseStartRef = useRef<number>(performance.now());
  const phaseFiredRef = useRef<boolean>(false);
  const lastClinkIdxRef = useRef<number>(-1);
  const lastIdleDustRef = useRef<number>(0);
  const particlesRef = useRef<SparkParticle[]>([]);

  // Offscreen buffers for recessed glyph compositing, progressive stroke mask & flat contact shadows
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

  // Preload current order's assets + static workbench assets
  useEffect(() => {
    const stoneSrc = getForgeStoneSrc(order.stoneRealm, order.stoneId);
    const weaponSrc = FORGE_WEAPONS[order.weaponTier][order.weaponType].src;
    const urls = [
      FORGE_STATIC_ASSETS.workbenchBg,
      FORGE_STATIC_ASSETS.handLeftSteady,
      FORGE_STATIC_ASSETS.handRightChisel,
      FORGE_STATIC_ASSETS.handRightEmbed,
      FORGE_STATIC_ASSETS.handSmith,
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
        img.src = u;
        imgCacheRef.current.set(u, img);
      }
    });
  }, [order]);

  // Reset phase timer and reveal mask when animState or order changes
  useEffect(() => {
    phaseStartRef.current = performance.now();
    phaseFiredRef.current = false;
    lastClinkIdxRef.current = -1;

    if (animState === 'entering') {
      if (!maskCanvasRef.current) {
        const mc = document.createElement('canvas');
        mc.width = 96;
        mc.height = 96;
        maskCanvasRef.current = mc;
      }
      const mctx = maskCanvasRef.current.getContext('2d');
      mctx?.clearRect(0, 0, 96, 96);
      pixelSfx.playStoneScrape();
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
        // Full catastrophic rune explosion ONLY on last life lost!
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
        // Non-fatal: crisp stone chips falling from the clean split-in-half fracture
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
  }, [animState, order.orderNumber, isFatalCrack]);

  useEffect(() => {
    let rafId = 0;

    // Draw a crisp silhouette contact shadow directly underneath a sprite so it sits physically ON the mat
    const drawSilhouetteContactShadow = (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      x: number,
      y: number,
      w: number,
      h: number,
      flipped: boolean,
      liftPx: number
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

      // Pass 1: Tight contact ambient-occlusion crease directly under resting edges
      if (liftPx < 10) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 0.46 * (1 - liftPx / 10));
        ctx.drawImage(sb, x + 2, y + 3, w, h);
        ctx.restore();
      }

      // Pass 2: Soft directional shadow cast down-right away from the upper-left desk lamp
      ctx.save();
      ctx.globalAlpha = Math.max(0.14, 0.36 - liftPx * 0.004);
      ctx.filter = `blur(${Math.round(2 + liftPx * 0.14)}px)`;
      ctx.drawImage(sb, x + 5 + liftPx * 0.35, y + 6 + liftPx * 0.55, w, h);
      ctx.restore();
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

      // Clamp elapsedMs >= 0 so rAF frame-start timestamps earlier than performance.now() NEVER produce negative indices!
      const elapsedMs = Math.max(0, now - phaseStartRef.current);
      const stoneGeom = FORGE_STONES[order.stoneId - 1] || { id: 1, cx: 0.5, cy: 0.5, r: 0.32 };
      const palette = REALM_GLOW_COLORS[order.stoneRealm] || REALM_GLOW_COLORS.dusk;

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

      // 1. Workbench POV Background (panoramic cover-fit anchored cleanly to cutting mat)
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

      // Subtle atmospheric realm tint wash on the workbench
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
        washGrad.addColorStop(1, 'rgba(6, 10, 18, 0.22)');
      }
      ctx.fillStyle = washGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // 2. Active Weapon (horizontally flipped, real-world physical sizing, flat on mat)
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

      // First weapon (order #1) is ALREADY resting on the mat so Master Runesmith's hand isn't predictable;
      // On subsequent orders (#2+), Master Runesmith carefully carries the weapon by its handle and sets it down flat on the mat!
      const smithDeliversWeapon = order.orderNumber > 1;
      let weaponOffsetX = 0;
      let weaponLift = 0;
      let weaponTilt = 0;
      if (animState === 'entering' && smithDeliversWeapon) {
        if (elapsedMs < 820) {
          // Smooth carry from off-screen right toward center mat
          const carryT = smootherstep(elapsedMs / 820);
          const startOffset = CANVAS_W - WEAPON_CENTER_X + wDrawW * 0.58;
          weaponOffsetX = startOffset * (1 - carryT);
          weaponLift = 14 - carryT * 10; // Gently descends from 14px to 4px above mat
          weaponTilt = -0.035 * (1 - carryT); // Subtle natural carry angle leveling out
        } else if (elapsedMs < 1020) {
          // Careful final set-down flat onto the cutting mat (4px -> 0px)
          const setT = smootherstep((elapsedMs - 820) / 200);
          weaponOffsetX = 0;
          weaponLift = 4 * (1 - setT);
          weaponTilt = 0;
        }
      }

      const wCenterX = WEAPON_CENTER_X + weaponOffsetX;
      const wCenterY = WEAPON_CENTER_Y - weaponLift;
      const wX = Math.round(wCenterX - wDrawW / 2);
      const wY = Math.round(wCenterY - wDrawH / 2);

      // Exact mirrored socket coordinates on the horizontally-flipped weapon
      const flippedSocketX = 1 - weaponMeta.socketX;
      const socketCanvasX = wX + wDrawW * flippedSocketX;
      const socketCanvasY = wY + wDrawH * weaponMeta.socketY;
      // Snug physical fit inside the weapon's socket rim (~1.0x exact socket diameter!)
      const socketPixelSize = Math.max(
        20,
        Math.min(36, Math.round(wDrawH * weaponMeta.socketR * 2.05))
      );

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

      // Draw weapon flat on mat with realistic silhouette contact shadow (flipped horizontally!)
      if (weaponImg) {
        drawSilhouetteContactShadow(ctx, weaponImg, wX, wY, wDrawW, wDrawH, true, weaponLift);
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

      // Empty socket subtle pulsing guide ring (when weapon is resting on mat waiting for rune)
      if (animState === 'idle' || animState === 'carving' || animState === 'cracked') {
        const pulse = 0.45 + 0.55 * Math.sin(now * 0.005);
        ctx.save();
        ctx.strokeStyle = order.isEdenCursedFinale
          ? `rgba(52, 211, 153, ${0.35 + 0.45 * pulse})`
          : palette.glow;
        ctx.globalAlpha = 0.32 + 0.32 * pulse;
        ctx.lineWidth = 1.75;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Helper to render the Rune Stone + Recessed Chiseled Glyph
      const stoneImg = getImage(getForgeStoneSrc(order.stoneRealm, order.stoneId));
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
          // Physically recessed inside the weapon's circular socket rim!
          ctx.save();
          // Dark recessed well
          ctx.fillStyle = 'rgba(5, 3, 9, 0.72)';
          ctx.beginPath();
          ctx.arc(cx, cy, size * 0.52, 0, Math.PI * 2);
          ctx.fill();

          // Clip rune stone cleanly inside the socket well so it looks genuinely inlaid!
          ctx.beginPath();
          ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(stoneImg, sx, sy, sw, sh);
        } else {
          // Grounded silhouette contact shadow under stone resting on mat
          drawSilhouetteContactShadow(ctx, stoneImg, sx, sy, sw, sh, false, shadowLift);
          ctx.drawImage(stoneImg, sx, sy, sw, sh);
        }

        // Recessed glyph placement strictly inside stone's flat face geometry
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
              gctx.globalAlpha = 0.16 + hoverIntensity * 0.22;
              gctx.drawImage(glyphImg, 0, 0, 96, 96);
              gctx.globalCompositeOperation = 'source-in';
              gctx.fillStyle = palette.glow;
              gctx.fillRect(0, 0, 96, 96);
              gctx.restore();
              ctx.drawImage(gbuf, gCenterX - gSize / 2, gCenterY - gSize / 2, gSize, gSize);
            } else {
              // 1) Dark recessed chiseled groove underneath
              gctx.save();
              gctx.drawImage(glyphImg, 0, 0, 96, 96);
              if (revealMode === 'masked' && maskCanvasRef.current) {
                gctx.globalCompositeOperation = 'destination-in';
                gctx.drawImage(maskCanvasRef.current, 0, 0, 96, 96);
              }
              gctx.globalCompositeOperation = 'source-in';
              gctx.fillStyle = palette.groove;
              gctx.fillRect(0, 0, 96, 96);
              gctx.restore();
              ctx.drawImage(
                gbuf,
                gCenterX - gSize / 2 + 1.5,
                gCenterY - gSize / 2 + 2,
                gSize,
                gSize
              );

              // 2) Glowing realm-tinted arcane rune fill inside the groove
              gctx.clearRect(0, 0, 96, 96);
              gctx.save();
              gctx.drawImage(glyphImg, 0, 0, 96, 96);
              if (revealMode === 'masked' && maskCanvasRef.current) {
                gctx.globalCompositeOperation = 'destination-in';
                gctx.drawImage(maskCanvasRef.current, 0, 0, 96, 96);
              }
              gctx.globalCompositeOperation = 'source-in';
              gctx.fillStyle = palette.glow;
              gctx.fillRect(0, 0, 96, 96);
              gctx.restore();

              ctx.save();
              ctx.shadowColor = palette.glow;
              ctx.shadowBlur = revealMode === 'full' ? 8 : 12;
              ctx.drawImage(gbuf, gCenterX - gSize / 2, gCenterY - gSize / 2, gSize, gSize);

              // 3) Crisp bright white-hot inner core
              ctx.globalAlpha = 0.72;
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
          // Inner metallic rim shadow around the socket edge so the stone looks genuinely seated INSIDE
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

          // Subtle luminous rim highlight catching the desk lamp
          ctx.save();
          ctx.strokeStyle = palette.glow;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      };

      // Helper to render the Rune Stone SPLIT CLEANLY IN HALF on a non-fatal wrong answer!
      const drawSplitRuneStone = (cx: number, cy: number, size: number, splitT: number) => {
        if (!stoneImg) return;
        const sep = easeOutCubic(splitT) * 14;
        const tilt = easeOutCubic(splitT) * 0.16;

        // Left half of the broken stone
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

        // Right half of the broken stone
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

      // 3. Hands & Stage State Machine
      const leftHandImg = getImage(FORGE_STATIC_ASSETS.handLeftSteady);
      const chiselHandImg = getImage(FORGE_STATIC_ASSETS.handRightChisel);
      const embedHandImg = getImage(FORGE_STATIC_ASSETS.handRightEmbed);
      const smithHandImg = getImage(FORGE_STATIC_ASSETS.handSmith);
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

      // Compute stone glyph bounding box on mat for exact chisel-tip stroke tracking
      const glyphBoxSize = STONE_SIZE * stoneGeom.r * 1.95;
      const glyphOriginX =
        STONE_MAT_X - STONE_SIZE / 2 + STONE_SIZE * stoneGeom.cx - glyphBoxSize / 2;
      const glyphOriginY =
        STONE_MAT_Y - STONE_SIZE / 2 + STONE_SIZE * stoneGeom.cy - glyphBoxSize / 2;
      const safePath = order.glyph.strokePath.length > 0 ? order.glyph.strokePath : [[0.5, 0.5]];

      // Helper to sample a normalized point along safePath for t in [0, 1]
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
        // Smooth, natural entrance without bouncing or abrupt snaps.
        // Order #1: weapon is already on the mat -> crisp rune-pickup sequence (1850ms).
        // Order #2+: Master Runesmith carefully carries the next weapon by its handle & sets it down (2420ms).
        const ENTER_DURATION = smithDeliversWeapon ? 2420 : 1850;
        const pickDelay = smithDeliversWeapon ? 380 : 80;
        const boxTarget =
          RUNE_BOX_CRYSTAL_COMPARTMENTS[order.stoneId % RUNE_BOX_CRYSTAL_COMPARTMENTS.length];

        // A) Master Runesmith holding the weapon CAREFULLY BY ITS HANDLE (1:1 locked to handle coordinates!)
        if (smithDeliversWeapon && smithHandImg && elapsedMs < 1720) {
          const handleNorm = WEAPON_HANDLE_GRIP[order.weaponType];
          // Exact world coordinates of the flipped weapon's handle
          const handleWorldX = wX + wDrawW * handleNorm.x;
          const handleWorldY = wY + wDrawH * handleNorm.y;

          let releaseDx = 0;
          let releaseDy = 0;
          let armLift = 12 + weaponLift;
          if (elapsedMs > 1020 && elapsedMs <= 1180) {
            // Gentle careful release: fingers lift slightly up-right off the handle after laying weapon flat
            const relT = smootherstep((elapsedMs - 1020) / 160);
            releaseDx = relT * 14;
            releaseDy = -relT * 10;
            armLift = 12 + relT * 8;
          } else if (elapsedMs > 1180) {
            // Smooth withdrawal back off-screen right
            const wt = smootherstep((elapsedMs - 1180) / 540);
            releaseDx = 14 + wt * (CANVAS_W - handleWorldX + 280);
            releaseDy = -10 - wt * 14;
            armLift = 20;
          }

          const hx = handleWorldX + releaseDx - SMITH_DRAW_W * SMITH_GRIP_ANCHOR_X;
          const hy = handleWorldY + releaseDy - SMITH_DRAW_H * SMITH_GRIP_ANCHOR_Y;
          drawSilhouetteContactShadow(ctx, smithHandImg, hx, hy, SMITH_DRAW_W, SMITH_DRAW_H, false, armLift);
          ctx.drawImage(smithHandImg, hx, hy, SMITH_DRAW_W, SMITH_DRAW_H);
        }

        // B) Left hand + Rune Stone drawn BEFORE the right chisel hand (strict z-order so chisel NEVER goes under the stone!)
        const steadyMeetPinchX = LEFT_STEADY_IDLE_X + 278;
        const steadyMeetPinchY = LEFT_STEADY_IDLE_Y + 62;
        const restStartX = 240;
        const restStartY = 425;
        const pe = elapsedMs - pickDelay;

        if (pe < 0) {
          drawLeftPinchHand(restStartX, restStartY, -0.04, 1);
        } else if (pe < 520) {
          const t = smootherstep(pe / 520);
          const px = quadBezier(restStartX, 140, boxTarget.x, t);
          const py = quadBezier(restStartY, 340, boxTarget.y, t);
          ctx.save();
          ctx.strokeStyle = palette.glow;
          ctx.globalAlpha = 0.4 * t;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(boxTarget.x, boxTarget.y, 13 + (1 - t) * 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          drawLeftPinchHand(px, py, -0.04 - 0.06 * t, 1);
        } else if (pe < 660) {
          drawCompositeRuneStone(boxTarget.x + 4, boxTarget.y + 2, 46, 'none', 3);
          drawLeftPinchHand(boxTarget.x, boxTarget.y, -0.1, 1);
        } else if (pe < 1360) {
          const t = smootherstep((pe - 660) / 700);
          const ctrlX = (boxTarget.x + STONE_MAT_X) * 0.5;
          const ctrlY = Math.min(boxTarget.y, STONE_MAT_Y) - 42;
          const curX = quadBezier(boxTarget.x, ctrlX, STONE_MAT_X, t);
          const curY = quadBezier(boxTarget.y, ctrlY, STONE_MAT_Y, t);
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

        // C) Right chisel hand ALWAYS drawn ON TOP of the rune stone (glides cleanly over the stone face!)
        if (chiselHandImg) {
          const readyStart = pickDelay + 760;
          const readyT = smootherstep((elapsedMs - readyStart) / 950);
          const firstPt = sampleStroke(0.04);
          const readyTipX = glyphOriginX + firstPt.x * glyphBoxSize;
          const readyTipY = glyphOriginY + firstPt.y * glyphBoxSize;
          const startTipX = STONE_MAT_X + 135;
          const startTipY = STONE_MAT_Y + 46;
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
      } else if (animState === 'idle') {
        // Smooth, continuous live sketching along the first ~28% of the glyph's strokes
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
            color: Math.random() > 0.4 ? '#fef08a' : palette.glow,
          });
        }

        // Strict z-order: Stone -> Contact shadow of chisel tip on stone -> Left Hand -> Right Chisel Hand ON TOP!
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
          // Subtle chisel-tip shadow right onto the stone surface so the blade visibly rests OVER the stone!
          ctx.save();
          ctx.fillStyle = 'rgba(6, 4, 10, 0.34)';
          ctx.beginPath();
          ctx.ellipse(tipX + 6, tipY + 4, 9, 4, -0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Gentle tapping lift along the chisel's diagonal axis (+x, -y) so it clearly carves ON TOP of the surface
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
        // Player answered correctly! Finish carving 100% of the exact glyph strokes!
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
              color: i % 2 === 0 ? '#fef08a' : palette.glow,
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

          // Crisp carving tap strictly along the diagonal chisel axis (+x, -y) so blade stays OVER the stone face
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
        // Tactile unhurried socket placement (1180ms) — left hand stays calmly anchored on the mat!
        const EMBED_DURATION = 1180;
        const progress = clamp01(elapsedMs / EMBED_DURATION);

        // Keep left steadying hand naturally relaxing back slightly on the left side (never disappears!)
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
          // Right hand transitions smoothly to pinch the finished rune stone
          const grabT = smootherstep(elapsedMs / 240);
          drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'full', 0);
          const px = STONE_MAT_X + 10 + (1 - grabT) * 140;
          const py = STONE_MAT_Y + (1 - grabT) * 95;
          drawRightPinchHand(px, py, 0.05 * (1 - grabT));
        } else if (elapsedMs < 720) {
          // Smooth Bezier lift & glide directly above the exact weapon socket (zero bounce!)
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
          // Firm smooth downward press directly INTO the exact socket well!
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
          // Physically inlaid inside the socket! Ignition shockwave + smooth hand withdrawal
          if (lastClinkIdxRef.current < 99) {
            lastClinkIdxRef.current = 99;
            pixelSfx.playSocketLockIn();
          }
          const outT = smootherstep((elapsedMs - 880) / 300);

          drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0, true);

          if (ignitionImg) {
            const bSize = 62 + easeOutCubic((elapsedMs - 880) / 300) * 140;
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
        // Seated glowing rune stone physically inlaid inside the weapon's socket well!
        drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0, true);

        const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
        ctx.save();
        ctx.strokeStyle = palette.glow;
        ctx.globalAlpha = 0.28 + 0.32 * pulse;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * (0.54 + 0.06 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (animState === 'cracked') {
        const CRACK_DURATION = isFatalCrack ? 1050 : 880;
        const progress = clamp01(elapsedMs / CRACK_DURATION);

        if (isFatalCrack) {
          // LAST LIFE LOST: Full dramatic rune explosion!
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
          // NON-FATAL WRONG ANSWER: Cleanly cracks & splits the carved rune stone in half on the mat!
          drawSplitRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, Math.min(1, progress * 1.8));
        }

        // Both hands recoil slightly without disappearing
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

      // 4. Update & Render Pixel Sparks / Stone Dust Particles
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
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
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [order, animState, hoverIntensity, isFatalCrack]);

  const tierCfg = FORGE_TIERS[order.question.tier];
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
          order.isEdenCursedFinale ? 'text-emerald-300' : 'text-amber-300'
        }
        dialogue={smithDialogue}
        cloLabel={order.question.cloFocus}
      />

      {/* Bottom-Left Weapon & Active Rune Tag */}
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

        <span className="rounded-sm border border-slate-600/80 bg-[#070d18]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-200 shadow-md backdrop-blur-[2px]">
          RUNE #{String(order.stoneId).padStart(2, '0')} · GLYPH{' '}
          <span className="font-black text-amber-300">{order.glyph.symbol}</span>
        </span>
      </div>

      {/* Bottom-Right Live Forge State Pill */}
      <div className="pointer-events-none absolute bottom-2 right-2.5 z-20">
        <span className="rounded-sm border border-slate-600/80 bg-[#070d18]/85 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-sky-200 shadow-md backdrop-blur-[2px]">
          {animState === 'entering'
            ? 'SETTING WORKBENCH...'
            : animState === 'carving'
              ? `CHISELING ${order.glyph.symbol}...`
              : animState === 'embedding'
                ? 'SOCKETING RUNE...'
                : animState === 'purifying'
                  ? 'EDEN PURIFICATION!'
                  : animState === 'socketed'
                    ? 'RUNE EMBEDDED'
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
