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
  staff: { maxW: 595, maxH: 132 }, // Longest weapon across the mat
  axe: { maxW: 535, maxH: 158 }, // Massive war axe (true heavy battle axe, not a hatchet)
  sword: { maxW: 515, maxH: 130 }, // Full knight's broadsword / greatsword
  bow: { maxW: 480, maxH: 136 }, // Full recurve warbow
  dagger: { maxW: 295, maxH: 94 }, // Compact real-world dagger
};

const STONE_MAT_X = 682;
const STONE_MAT_Y = 358;
const STONE_SIZE = 74;

// Two glowing crystal compartments ONLY in the left wooden rune box (never the screws/bolts compartments)
const RUNE_BOX_CRYSTAL_COMPARTMENTS = [
  { x: 66, y: 288 }, // Top-left cyan crystals compartment
  { x: 142, y: 272 }, // Top-middle blue/amber crystals compartment
] as const;

// Normalized anchor points on the new extended-sleeve hand sprites
const CHISEL_TIP_ANCHOR_X = 0.036;
const CHISEL_TIP_ANCHOR_Y = 0.502;
const CHISEL_DRAW_W = 356;
const CHISEL_DRAW_H = 364;

const PINCH_ANCHOR_X = 0.095;
const PINCH_ANCHOR_Y = 0.148;
const PINCH_DRAW_W = 342;
const PINCH_DRAW_H = 360;

const LEFT_STEADY_DRAW_W = 316;
const LEFT_STEADY_DRAW_H = 331;

const SMITH_GRIP_ANCHOR_X = 0.21;
const SMITH_GRIP_ANCHOR_Y = 0.48;
const SMITH_DRAW_W = 346;
const SMITH_DRAW_H = 126;

const REALM_GLOW_COLORS: Record<string, { core: string; glow: string; groove: string }> = {
  dusk: { core: '#fffbeb', glow: '#f59e0b', groove: '#3b1806' },
  dread: { core: '#fff1f2', glow: '#f43f5e', groove: '#3b0712' },
  blight: { core: '#fdf4ff', glow: '#d946ef', groove: '#2e064a' },
  eden: { core: '#ecfdf5', glow: '#34d399', groove: '#064e3b' },
};

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function easeInQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c;
}

export function FunctionForgeStage({
  order,
  animState,
  hoverIntensity,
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

    if (animState === 'entering' || animState === 'idle' || animState === 'carving') {
      if (!maskCanvasRef.current) {
        const mc = document.createElement('canvas');
        mc.width = 96;
        mc.height = 96;
        maskCanvasRef.current = mc;
      }
      const mctx = maskCanvasRef.current.getContext('2d');
      mctx?.clearRect(0, 0, 96, 96);
    }

    if (animState === 'entering') {
      pixelSfx.playStoneScrape();
    } else if (animState === 'cracked') {
      pixelSfx.playRuneCrack();
      for (let i = 0; i < 18; i += 1) {
        const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
        const spd = 1.4 + Math.random() * 3.2;
        particlesRef.current.push({
          x: STONE_MAT_X,
          y: STONE_MAT_Y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          life: 0,
          maxLife: 26 + Math.random() * 18,
          size: 3 + Math.random() * 4,
          color: i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#1e1b2e' : '#f97316',
        });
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
  }, [animState, order.orderNumber]);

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

      // Pass 1: Tight contact ambient-occlusion crease directly under the resting edges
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
      if (!ctx) return;

      const elapsedMs = now - phaseStartRef.current;
      const stoneGeom = FORGE_STONES[order.stoneId - 1] || { id: 1, cx: 0.5, cy: 0.5, r: 0.32 };
      const palette = REALM_GLOW_COLORS[order.stoneRealm] || REALM_GLOW_COLORS.dusk;

      // Screen shake on crack, socket press-in, or Eden purification
      let shakeX = 0;
      let shakeY = 0;
      if (animState === 'cracked' && elapsedMs < 420) {
        const mag = (1 - elapsedMs / 420) * 7;
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      } else if (animState === 'purifying' && elapsedMs < 500) {
        const mag = (1 - elapsedMs / 500) * 8;
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      } else if (animState === 'embedding' && elapsedMs > 720 && elapsedMs < 860) {
        const mag = (1 - (elapsedMs - 720) / 140) * 4.5;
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

      // Compute weapon entrance offset when Master Runesmith slides it in from the right edge
      let weaponOffsetX = 0;
      let weaponLift = 0;
      if (animState === 'entering') {
        const slideT = easeOutCubic(Math.min(1, elapsedMs / 560));
        const startOffset = CANVAS_W - WEAPON_CENTER_X + wDrawW * 0.58;
        weaponOffsetX = startOffset * (1 - slideT);
        weaponLift = Math.sin(Math.min(1, elapsedMs / 560) * Math.PI) * 5;
      }

      const wCenterX = WEAPON_CENTER_X + weaponOffsetX;
      const wCenterY = WEAPON_CENTER_Y - weaponLift;
      const wX = Math.round(wCenterX - wDrawW / 2);
      const wY = Math.round(wCenterY - wDrawH / 2);

      // Exact mirrored socket coordinates on the horizontally-flipped weapon
      const flippedSocketX = 1 - weaponMeta.socketX;
      const socketCanvasX = wX + wDrawW * flippedSocketX;
      const socketCanvasY = wY + wDrawH * weaponMeta.socketY;
      const socketPixelSize = Math.max(
        28,
        Math.min(48, Math.round(wDrawH * weaponMeta.socketR * 3.2))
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
        ctx.translate(wX + wDrawW, wY);
        ctx.scale(-1, 1);
        ctx.drawImage(weaponImg, 0, 0, wDrawW, wDrawH);
        ctx.restore();
      }

      // Empty socket pulsing guide ring (when weapon is resting on mat waiting for rune)
      if (animState === 'idle' || animState === 'carving' || animState === 'cracked') {
        const pulse = 0.45 + 0.55 * Math.sin(now * 0.005);
        ctx.save();
        ctx.strokeStyle = order.isEdenCursedFinale
          ? `rgba(52, 211, 153, ${0.35 + 0.45 * pulse})`
          : palette.glow;
        ctx.globalAlpha = 0.35 + 0.35 * pulse;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Helper to render the Rune Stone + Recessed Chiseled Glyph with flat silhouette contact shadow
      const stoneImg = getImage(getForgeStoneSrc(order.stoneRealm, order.stoneId));
      const glyphImg = getImage(order.glyph.src);

      const drawCompositeRuneStone = (
        cx: number,
        cy: number,
        size: number,
        revealMode: 'none' | 'guide' | 'masked' | 'full',
        shadowLift = 0
      ) => {
        if (!stoneImg) return;
        const aspect = stoneImg.naturalWidth / Math.max(1, stoneImg.naturalHeight);
        const sw = aspect >= 1 ? size : size * aspect;
        const sh = aspect >= 1 ? size / aspect : size;
        const sx = cx - sw / 2;
        const sy = cy - sh / 2;

        // Grounded silhouette contact shadow under stone (tight when flat on mat, softer when lifted)
        drawSilhouetteContactShadow(ctx, stoneImg, sx, sy, sw, sh, false, shadowLift);

        // Draw stone sprite
        ctx.drawImage(stoneImg, sx, sy, sw, sh);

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
              ctx.shadowBlur = revealMode === 'full' ? 10 : 14;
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

      // Helper to draw right-side pinching hand anchored at its exact thumb-index pinch point
      const drawRightPinchHand = (pinchX: number, pinchY: number, rotRad = 0) => {
        if (!embedHandImg) return;
        ctx.save();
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

      // Helper to draw mirrored left-side pinching hand (for reaching into the left crystal rune box!)
      const drawLeftPinchHand = (pinchX: number, pinchY: number, rotRad = 0) => {
        if (!embedHandImg) return;
        ctx.save();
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

      if (animState === 'entering') {
        const ENTER_DURATION = 1180;
        const boxTarget =
          RUNE_BOX_CRYSTAL_COMPARTMENTS[order.stoneId % RUNE_BOX_CRYSTAL_COMPARTMENTS.length];

        // A) Master Runesmith's gloved hand sliding the weapon in from the right edge (0..860ms)
        if (smithHandImg && elapsedMs < 900) {
          const gripTargetX = wX + wDrawW * 0.78;
          const gripTargetY = wCenterY + 4;
          let withdrawOffset = 0;
          if (elapsedMs > 560) {
            const wt = easeInOutQuad((elapsedMs - 560) / 340);
            withdrawOffset = wt * (CANVAS_W - gripTargetX + 160);
          }
          const hx = gripTargetX + withdrawOffset - SMITH_DRAW_W * SMITH_GRIP_ANCHOR_X;
          const hy = gripTargetY - SMITH_DRAW_H * SMITH_GRIP_ANCHOR_Y;
          ctx.drawImage(smithHandImg, hx, hy, SMITH_DRAW_W, SMITH_DRAW_H);
        }

        // B) Adventurer's LEFT pinching hand picking a raw rune stone strictly from the crystal compartments
        if (elapsedMs >= 160) {
          const pickElapsed = elapsedMs - 160;
          if (pickElapsed < 280) {
            // Reach from bottom-left into the glowing crystal compartment
            const t = easeOutCubic(pickElapsed / 280);
            const startX = -40;
            const startY = CANVAS_H + 30;
            const px = startX + (boxTarget.x - startX) * t;
            const py = startY + (boxTarget.y - startY) * t;
            // Subtle crystal sparkle at the compartment as fingers approach
            ctx.save();
            ctx.strokeStyle = palette.glow;
            ctx.globalAlpha = 0.5 * t;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(boxTarget.x, boxTarget.y, 16 + (1 - t) * 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            drawLeftPinchHand(px, py, -0.12 * (1 - t));
          } else if (pickElapsed < 780) {
            // Carry blank rune stone in a smooth arc from crystal compartment to center cutting mat!
            const t = easeInOutQuad((pickElapsed - 280) / 500);
            const arcLift = Math.sin(t * Math.PI) * 48;
            const curX = boxTarget.x + (STONE_MAT_X - boxTarget.x) * t;
            const curY = boxTarget.y + (STONE_MAT_Y - boxTarget.y) * t - arcLift;
            const curSize = 44 + (STONE_SIZE - 44) * t;
            drawCompositeRuneStone(curX, curY, curSize, 'none', arcLift);
            drawLeftPinchHand(curX - 6, curY - 4, 0.08 * Math.sin(t * Math.PI));
          } else {
            // Stone rests on mat; pinching hand withdraws cleanly down-left as idle hands glide in
            const t = easeOutCubic(Math.min(1, (pickElapsed - 780) / 240));
            drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);
            const px = STONE_MAT_X - 6 - t * 240;
            const py = STONE_MAT_Y - 4 + t * 180;
            if (t < 0.95) {
              drawLeftPinchHand(px, py, 0);
            }
            // Right chisel hand glides smoothly into ready position from bottom-right
            if (chiselHandImg) {
              const tipX = STONE_MAT_X + 26 + (1 - t) * 150;
              const tipY = STONE_MAT_Y + 4 + (1 - t) * 120;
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
      } else if (animState === 'idle') {
        drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);

        // Long-sleeved POV hands anchored naturally from the bottom edge of the screen
        const breathe = Math.sin(now * 0.0028) * 2.5;
        if (leftHandImg) {
          ctx.drawImage(leftHandImg, 326, 266 + breathe, LEFT_STEADY_DRAW_W, LEFT_STEADY_DRAW_H);
        }
        if (chiselHandImg) {
          const tipTargetX = STONE_MAT_X + 26;
          const tipTargetY = STONE_MAT_Y + 4 + breathe;
          ctx.drawImage(
            chiselHandImg,
            tipTargetX - CHISEL_DRAW_W * CHISEL_TIP_ANCHOR_X,
            tipTargetY - CHISEL_DRAW_H * CHISEL_TIP_ANCHOR_Y,
            CHISEL_DRAW_W,
            CHISEL_DRAW_H
          );
        }
      } else if (animState === 'carving') {
        const CARVE_DURATION = 1050;
        const progress = Math.min(1, elapsedMs / CARVE_DURATION);
        const path = order.glyph.strokePath.length > 0 ? order.glyph.strokePath : [[0.5, 0.5]];
        const exactIdx = progress * (path.length - 1);
        const idx0 = Math.floor(exactIdx);
        const idx1 = Math.min(path.length - 1, idx0 + 1);
        const frac = exactIdx - idx0;

        const p0 = path[idx0];
        const p1 = path[idx1];
        const normX = p0[0] + (p1[0] - p0[0]) * frac;
        const normY = p0[1] + (p1[1] - p0[1]) * frac;

        if (maskCanvasRef.current) {
          const mctx = maskCanvasRef.current.getContext('2d');
          if (mctx) {
            mctx.fillStyle = '#ffffff';
            for (let k = 0; k <= idx0; k += 1) {
              const wp = path[k];
              mctx.beginPath();
              mctx.arc(wp[0] * 96, wp[1] * 96, 13, 0, Math.PI * 2);
              mctx.fill();
            }
            mctx.beginPath();
            mctx.arc(normX * 96, normY * 96, 13, 0, Math.PI * 2);
            mctx.fill();
          }
        }

        const tipX = glyphOriginX + normX * glyphBoxSize;
        const tipY = glyphOriginY + normY * glyphBoxSize;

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

        // Left steadying hand holding stone firmly
        if (leftHandImg) {
          ctx.drawImage(leftHandImg, 340, 268, LEFT_STEADY_DRAW_W, LEFT_STEADY_DRAW_H);
        }

        // Right chisel hand tracking exact stroke tip with micro-vibration
        if (chiselHandImg) {
          const vibX = Math.sin(now * 0.09) * 1.8;
          const vibY = Math.cos(now * 0.11) * 1.8;
          ctx.drawImage(
            chiselHandImg,
            tipX - CHISEL_DRAW_W * CHISEL_TIP_ANCHOR_X + vibX,
            tipY - CHISEL_DRAW_H * CHISEL_TIP_ANCHOR_Y + vibY,
            CHISEL_DRAW_W,
            CHISEL_DRAW_H
          );
        }

        if (progress >= 1 && !phaseFiredRef.current) {
          phaseFiredRef.current = true;
          callbacksRef.current.onCarveComplete?.();
        }
      } else if (animState === 'embedding') {
        // Multi-stage tactile socket placement:
        // 0..180ms: Pinch hand grabs carved stone on mat
        // 180..620ms: Lift in arc & orient fingers directly above exact weapon socket
        // 620..760ms: Press firmly DOWN into the socket slot with lock-in ignition!
        // 760..980ms: Release stone seated inside socket and withdraw hand cleanly off bottom-right
        const EMBED_DURATION = 980;
        const progress = Math.min(1, elapsedMs / EMBED_DURATION);

        if (elapsedMs < 180) {
          const grabT = easeOutCubic(elapsedMs / 180);
          drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'full', 0);
          const px = STONE_MAT_X + 12 + (1 - grabT) * 150;
          const py = STONE_MAT_Y + (1 - grabT) * 110;
          drawRightPinchHand(px, py, 0.06 * (1 - grabT));
        } else if (elapsedMs < 620) {
          const moveT = easeInOutQuad((elapsedMs - 180) / 440);
          const hoverSocketY = socketCanvasY - 16;
          const arcLift = Math.sin(moveT * Math.PI) * 38 + moveT * 16;
          const curX = STONE_MAT_X + (socketCanvasX - STONE_MAT_X) * moveT;
          const curY = STONE_MAT_Y + (hoverSocketY - STONE_MAT_Y) * moveT - Math.sin(moveT * Math.PI) * 32;
          const curSize = STONE_SIZE + (socketPixelSize - STONE_SIZE) * moveT;

          drawCompositeRuneStone(curX, curY, curSize, 'full', arcLift);
          // Rotate wrist slightly downward as hand aligns over the socket
          drawRightPinchHand(curX + 6, curY - 2, -0.14 * moveT);
        } else if (elapsedMs < 760) {
          // Firm downward press into the exact socket slot!
          const pressT = easeInQuad((elapsedMs - 620) / 140);
          const curY = socketCanvasY - 16 * (1 - pressT);
          const lift = 16 * (1 - pressT);

          // Dark recessed socket bezel shadow
          ctx.save();
          ctx.fillStyle = `rgba(0, 0, 0, ${0.55 * pressT})`;
          ctx.beginPath();
          ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.53, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawCompositeRuneStone(socketCanvasX, curY, socketPixelSize, 'full', lift);
          drawRightPinchHand(socketCanvasX + 6, curY - 2, -0.14 + 0.06 * pressT);
        } else {
          // Locked in! Trigger ignition shockwave & withdraw hand smoothly off bottom-right
          if (lastClinkIdxRef.current < 99) {
            lastClinkIdxRef.current = 99;
            pixelSfx.playSocketLockIn();
          }
          const outT = easeOutCubic((elapsedMs - 760) / 220);

          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
          ctx.beginPath();
          ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.53, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0);

          // Ignition shockwave ring bursting from socket
          if (ignitionImg) {
            const bSize = 68 + outT * 155;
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

          // Hand withdraws cleanly down-right (sleeve stays connected to edge!)
          const wx = socketCanvasX + 6 + outT * 260;
          const wy = socketCanvasY - 2 + outT * 220;
          drawRightPinchHand(wx, wy, -0.08 + outT * 0.12);
        }

        if (progress >= 1 && !phaseFiredRef.current) {
          phaseFiredRef.current = true;
          callbacksRef.current.onEmbedComplete?.();
        }
      } else if (animState === 'purifying') {
        const PURIFY_DURATION = 1150;
        const progress = Math.min(1, elapsedMs / PURIFY_DURATION);

        drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0);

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
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        ctx.beginPath();
        ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.53, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0);

        const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
        ctx.save();
        ctx.strokeStyle = palette.glow;
        ctx.globalAlpha = 0.3 + 0.35 * pulse;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * (0.58 + 0.08 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (animState === 'cracked') {
        const CRACK_DURATION = 860;
        const progress = Math.min(1, elapsedMs / CRACK_DURATION);

        drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);

        if (crackImg) {
          const cSize = 115 + easeOutCubic(progress) * 45;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - progress * 0.55);
          ctx.drawImage(crackImg, STONE_MAT_X - cSize / 2, STONE_MAT_Y - cSize / 2, cSize, cSize);
          ctx.restore();
        }

        if (chiselHandImg) {
          const recoil = easeOutCubic(progress) * 32;
          const tipX = STONE_MAT_X + 32 + recoil;
          const tipY = STONE_MAT_Y + 2 - recoil * 0.3;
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
  }, [order, animState, hoverIntensity]);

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

      {/* Bottom-Left Weapon & Active Rune Tag (subtle physical workbench plaque) */}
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
                      ? 'RUNE CRACKED!'
                      : 'AWAITING CODE'}
        </span>
      </div>
    </div>
  );
}
