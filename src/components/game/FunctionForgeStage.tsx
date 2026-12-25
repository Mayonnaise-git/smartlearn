'use client';

import React, { useEffect, useRef } from 'react';
import {
  FORGE_STATIC_ASSETS,
  FORGE_STONES,
  FORGE_WEAPONS,
  getForgeStoneSrc,
} from '@/lib/game-engine/function-forge-assets';
import {
  FORGE_TIERS,
  type GeneratedForgeOrder,
} from '@/lib/game-engine/function-forge-bank';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import { RealmStageHudOverlay } from '@/components/game/RealmUiStandard';

export type ForgeStageAnimState =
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

// Workbench mat zones (calibrated to panoramic 1493x640 workbench-bg.png cover-fit at 1820/560 ratio)
const WEAPON_CENTER_X = 682;
const WEAPON_CENTER_Y = 264;
const WEAPON_MAX_W = 370;
const WEAPON_MAX_H = 84;

const STONE_MAT_X = 682;
const STONE_MAT_Y = 356;
const STONE_SIZE = 76;

// Chisel tip anchor on right-chisel.png (normalized 0..1)
const CHISEL_TIP_ANCHOR_X = 0.11;
const CHISEL_TIP_ANCHOR_Y = 0.77;

const REALM_GLOW_COLORS: Record<string, { core: string; glow: string; groove: string }> = {
  dusk: { core: '#fffbeb', glow: '#f59e0b', groove: '#3b1806' },
  dread: { core: '#fff1f2', glow: '#f43f5e', groove: '#3b0712' },
  blight: { core: '#fdf4ff', glow: '#d946ef', groove: '#2e064a' },
  eden: { core: '#ecfdf5', glow: '#34d399', groove: '#064e3b' },
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

export function FunctionForgeStage({
  order,
  animState,
  hoverIntensity,
  smithDialogue,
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

  // Offscreen canvases for recessed glyph compositing & progressive stroke reveal
  const glyphBufferRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const callbacksRef = useRef({
    onCarveComplete,
    onEmbedComplete,
    onPurifyComplete,
    onCrackComplete,
  });
  callbacksRef.current = {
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

    if (animState === 'idle' || animState === 'carving') {
      if (!maskCanvasRef.current) {
        const mc = document.createElement('canvas');
        mc.width = 96;
        mc.height = 96;
        maskCanvasRef.current = mc;
      }
      const mctx = maskCanvasRef.current.getContext('2d');
      mctx?.clearRect(0, 0, 96, 96);
    }

    if (animState === 'cracked') {
      pixelSfx.playRuneCrack();
      // Burst dark smoke + red fracture sparks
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
      const tierCfg = FORGE_TIERS[order.question.tier];

      // Screen shake on crack, socket lock-in, or Eden purification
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
      } else if (animState === 'embedding' && elapsedMs > 560 && elapsedMs < 720) {
        const mag = (1 - (elapsedMs - 560) / 160) * 4;
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.translate(shakeX, shakeY);

      // 1. Workbench POV Background (panoramic cover-fit anchored to workbench mat with zero distortion)
      const bgImg = getImage(FORGE_STATIC_ASSETS.workbenchBg);
      if (bgImg) {
        const scale = Math.max(CANVAS_W / bgImg.naturalWidth, CANVAS_H / bgImg.naturalHeight);
        const drawW = bgImg.naturalWidth * scale;
        const drawH = bgImg.naturalHeight * scale;
        const dx = (CANVAS_W - drawW) / 2;
        // Anchor near bottom (~90%) so the entire cutting mat + tools + lamp + window stay cleanly framed
        const dy = Math.min(0, (CANVAS_H - drawH) * 0.9);
        ctx.drawImage(bgImg, dx, dy, drawW, drawH);
      } else {
        ctx.fillStyle = '#141923';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Subtle atmospheric realm tint wash on the workbench (warm lamp stays natural!)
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

      // 2. Active Weapon Resting Physically on Upper Cutting Mat
      const showCleansed =
        order.isEdenCursedFinale &&
        (animState === 'socketed' || (animState === 'purifying' && elapsedMs > 460));
      const activeWeaponTier = showCleansed ? 'eden_cleansed' : order.weaponTier;
      const weaponMeta = FORGE_WEAPONS[activeWeaponTier][order.weaponType];
      const weaponImg = getImage(weaponMeta.src);

      let wDrawW = WEAPON_MAX_W;
      let wDrawH = WEAPON_MAX_H;
      if (weaponImg) {
        const scale = Math.min(WEAPON_MAX_W / weaponImg.naturalWidth, WEAPON_MAX_H / weaponImg.naturalHeight);
        wDrawW = Math.round(weaponImg.naturalWidth * scale);
        wDrawH = Math.round(weaponImg.naturalHeight * scale);
      }
      const wX = Math.round(WEAPON_CENTER_X - wDrawW / 2);
      const wY = Math.round(WEAPON_CENTER_Y - wDrawH / 2);

      // Exact socket center on canvas
      const socketCanvasX = wX + wDrawW * weaponMeta.socketX;
      const socketCanvasY = wY + wDrawH * weaponMeta.socketY;
      const socketPixelSize = Math.max(24, Math.min(40, Math.round(wDrawH * weaponMeta.socketR * 3.1)));

      // Grounded contact shadow under the weapon (offset down-right away from upper-left lamp!)
      ctx.save();
      ctx.fillStyle = 'rgba(6, 4, 8, 0.56)';
      ctx.beginPath();
      ctx.ellipse(
        WEAPON_CENTER_X + 7,
        WEAPON_CENTER_Y + wDrawH * 0.28 + 6,
        wDrawW * 0.45,
        Math.max(12, wDrawH * 0.18),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      // Subtle cursed shadow aura if Eden Cursed weapon not yet purified
      if (order.isEdenCursedFinale && !showCleansed) {
        const pulse = 0.55 + 0.45 * Math.sin(now * 0.006);
        const aura = ctx.createRadialGradient(
          WEAPON_CENTER_X,
          WEAPON_CENTER_Y,
          14,
          WEAPON_CENTER_X,
          WEAPON_CENTER_Y,
          wDrawW * 0.48
        );
        aura.addColorStop(0, `rgba(220, 38, 38, ${0.22 * pulse})`);
        aura.addColorStop(0.6, `rgba(126, 34, 206, ${0.14 * pulse})`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.fillRect(wX - 40, wY - 40, wDrawW + 80, wDrawH + 80);
      }

      if (weaponImg) {
        ctx.save();
        if (showCleansed) {
          ctx.shadowColor = 'rgba(110, 231, 183, 0.55)';
          ctx.shadowBlur = 16;
        }
        ctx.drawImage(weaponImg, wX, wY, wDrawW, wDrawH);
        ctx.restore();
      }

      // Empty socket pulsing guide ring (when waiting for rune)
      if (animState === 'idle' || animState === 'carving' || animState === 'cracked') {
        const pulse = 0.45 + 0.55 * Math.sin(now * 0.005);
        ctx.save();
        ctx.strokeStyle = order.isEdenCursedFinale
          ? `rgba(52, 211, 153, ${0.35 + 0.45 * pulse})`
          : `${palette.glow}`;
        ctx.globalAlpha = 0.35 + 0.35 * pulse;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Helper to render the Rune Stone + Recessed Chiseled Glyph at any (x, y, size)
      const stoneImg = getImage(getForgeStoneSrc(order.stoneRealm, order.stoneId));
      const glyphImg = getImage(order.glyph.src);

      const drawCompositeRuneStone = (
        cx: number,
        cy: number,
        size: number,
        revealMode: 'none' | 'guide' | 'masked' | 'full',
        shadowLift = 0
      ) => {
        // Grounded contact shadow on mat (shifts down-right when lifted!)
        ctx.save();
        ctx.fillStyle = `rgba(6, 4, 8, ${Math.max(0.18, 0.54 - shadowLift * 0.006)})`;
        ctx.beginPath();
        ctx.ellipse(
          cx + 5 + shadowLift * 0.35,
          cy + size * 0.38 + 4 + shadowLift * 0.55,
          size * (0.42 - shadowLift * 0.002),
          size * 0.16,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();

        // Draw stone sprite
        if (stoneImg) {
          const aspect = stoneImg.naturalWidth / Math.max(1, stoneImg.naturalHeight);
          const sw = aspect >= 1 ? size : size * aspect;
          const sh = aspect >= 1 ? size / aspect : size;
          ctx.drawImage(stoneImg, cx - sw / 2, cy - sh / 2, sw, sh);

          // Recessed glyph placement strictly inside stone's flat face geometry
          const gCenterX = cx - sw / 2 + sw * stoneGeom.cx;
          const gCenterY = cy - sh / 2 + sh * stoneGeom.cy;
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
                // Faint blueprint chalk etch guide while coding
                gctx.save();
                gctx.globalAlpha = 0.16 + hoverIntensity * 0.22;
                gctx.drawImage(glyphImg, 0, 0, 96, 96);
                gctx.globalCompositeOperation = 'source-in';
                gctx.fillStyle = palette.glow;
                gctx.fillRect(0, 0, 96, 96);
                gctx.restore();
                ctx.drawImage(gbuf, gCenterX - gSize / 2, gCenterY - gSize / 2, gSize, gSize);
              } else {
                // 1) Dark 1px recessed chiseled groove underneath (gives real carved depth!)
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
                ctx.drawImage(gbuf, gCenterX - gSize / 2 + 1.5, gCenterY - gSize / 2 + 2, gSize, gSize);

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
                ctx.drawImage(
                  glyphImg,
                  gCenterX - gSize * 0.46,
                  gCenterY - gSize * 0.46,
                  gSize * 0.92,
                  gSize * 0.92
                );
                // Re-clip inner core if masked
                if (revealMode === 'masked' && maskCanvasRef.current) {
                  // Draw masked white core via buffer instead
                  gctx.clearRect(0, 0, 96, 96);
                  gctx.drawImage(glyphImg, 0, 0, 96, 96);
                  gctx.globalCompositeOperation = 'destination-in';
                  gctx.drawImage(maskCanvasRef.current, 0, 0, 96, 96);
                  gctx.globalCompositeOperation = 'source-over';
                  ctx.drawImage(gbuf, gCenterX - gSize / 2, gCenterY - gSize / 2, gSize, gSize);
                }
                ctx.restore();
              }
            }
          }
        }
      };

      // 3. Stone + Hands + Carving / Embedding / Socketed State Machine
      const leftHandImg = getImage(FORGE_STATIC_ASSETS.handLeftSteady);
      const chiselHandImg = getImage(FORGE_STATIC_ASSETS.handRightChisel);
      const embedHandImg = getImage(FORGE_STATIC_ASSETS.handRightEmbed);
      const sparksImg = getImage(FORGE_STATIC_ASSETS.vfxChiselSparks);
      const ignitionImg = getImage(FORGE_STATIC_ASSETS.vfxSocketIgnition);
      const crackImg = getImage(FORGE_STATIC_ASSETS.vfxRuneCrack);
      const purifyImg = getImage(FORGE_STATIC_ASSETS.vfxEdenPurify);

      // Compute stone glyph bounding box on mat for exact chisel-tip stroke tracking
      const glyphBoxSize = STONE_SIZE * stoneGeom.r * 1.95;
      const glyphOriginX = STONE_MAT_X - STONE_SIZE / 2 + STONE_SIZE * stoneGeom.cx - glyphBoxSize / 2;
      const glyphOriginY = STONE_MAT_Y - STONE_SIZE / 2 + STONE_SIZE * stoneGeom.cy - glyphBoxSize / 2;

      if (animState === 'idle') {
        drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'guide', 0);

        // Subtle breathing motion for POV hands (sleeves anchored flush to bottom edge!)
        const breathe = Math.sin(now * 0.0028) * 2.5;
        if (leftHandImg) {
          ctx.drawImage(leftHandImg, 402, 266 + breathe, 244, 168);
        }
        if (chiselHandImg) {
          const hw = 304;
          const hh = 254;
          const tipTargetX = STONE_MAT_X + 26;
          const tipTargetY = STONE_MAT_Y + 2 + breathe;
          ctx.drawImage(
            chiselHandImg,
            tipTargetX - hw * CHISEL_TIP_ANCHOR_X,
            tipTargetY - hh * CHISEL_TIP_ANCHOR_Y,
            hw,
            hh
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

        // Paint reveal mask along all waypoints reached so far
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

        // Exact world canvas coordinates of the chisel tip on the glyph!
        const tipX = glyphOriginX + normX * glyphBoxSize;
        const tipY = glyphOriginY + normY * glyphBoxSize;

        // Play crisp chisel clinks & emit stone sparks as we hit stroke segments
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

        // Render stone with progressively carved glyph
        drawCompositeRuneStone(STONE_MAT_X, STONE_MAT_Y, STONE_SIZE, 'masked', 0);

        // Chisel spark VFX right at the chisel tip!
        if (sparksImg && progress < 0.96) {
          const sparkPulse = 0.65 + 0.35 * Math.sin(now * 0.045);
          const sSize = 68 * sparkPulse;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.85;
          ctx.drawImage(sparksImg, tipX - sSize / 2, tipY - sSize / 2, sSize, sSize);
          ctx.restore();
        }

        // Left steadying hand holding stone firmly (sleeve flush to bottom edge)
        if (leftHandImg) {
          ctx.drawImage(leftHandImg, 414, 268, 244, 168);
        }

        // Right chisel hand tracking exact stroke tip with micro-vibration (sleeve flush to bottom edge)
        if (chiselHandImg) {
          const hw = 304;
          const hh = 254;
          const vibX = Math.sin(now * 0.09) * 1.8;
          const vibY = Math.cos(now * 0.11) * 1.8;
          ctx.drawImage(
            chiselHandImg,
            tipX - hw * CHISEL_TIP_ANCHOR_X + vibX,
            tipY - hh * CHISEL_TIP_ANCHOR_Y + vibY,
            hw,
            hh
          );
        }

        if (progress >= 1 && !phaseFiredRef.current) {
          phaseFiredRef.current = true;
          callbacksRef.current.onCarveComplete?.();
        }
      } else if (animState === 'embedding') {
        const EMBED_DURATION = 780;
        const progress = Math.min(1, elapsedMs / EMBED_DURATION);
        const moveT = easeInOutQuad(Math.min(1, progress / 0.72));

        // Arc stone smoothly from mat into the weapon's exact socket!
        const arcLift = Math.sin(moveT * Math.PI) * 34;
        const curX = STONE_MAT_X + (socketCanvasX - STONE_MAT_X) * moveT;
        const curY = STONE_MAT_Y + (socketCanvasY - STONE_MAT_Y) * moveT - arcLift;
        const curSize = STONE_SIZE + (socketPixelSize - STONE_SIZE) * moveT;

        // Draw recessed socket bezel shadow right as stone seats in
        if (moveT > 0.85) {
          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
          ctx.beginPath();
          ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.52, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        drawCompositeRuneStone(curX, curY, curSize, 'full', arcLift);

        // Embedding hand carrying stone then pulling back slightly
        if (embedHandImg) {
          const pullback = progress > 0.72 ? easeOutCubic((progress - 0.72) / 0.28) * 90 : 0;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - pullback / 95);
          ctx.drawImage(embedHandImg, curX - 42 + pullback, curY - 46 + pullback * 0.6, 215, 195);
          ctx.restore();
        }

        // Socket lock-in ignition shockwave at t >= 0.72!
        if (progress >= 0.72) {
          if (lastClinkIdxRef.current < 99) {
            lastClinkIdxRef.current = 99;
            pixelSfx.playSocketLockIn();
          }
          const burstT = (progress - 0.72) / 0.28;
          if (ignitionImg) {
            const bSize = 60 + easeOutCubic(burstT) * 140;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.max(0, 1 - burstT * 0.7);
            ctx.drawImage(ignitionImg, socketCanvasX - bSize / 2, socketCanvasY - bSize / 2, bSize, bSize);
            ctx.restore();
          }
        }

        if (progress >= 1 && !phaseFiredRef.current) {
          phaseFiredRef.current = true;
          callbacksRef.current.onEmbedComplete?.();
        }
      } else if (animState === 'purifying') {
        const PURIFY_DURATION = 1150;
        const progress = Math.min(1, elapsedMs / PURIFY_DURATION);

        // Stone seated inside socket
        drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0);

        // Massive Eden chain-shattering celestial burst!
        if (purifyImg) {
          const burstScale = 120 + easeOutCubic(progress) * 260;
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

        // Brief blinding celestial flash at the transformation peak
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
        // Seated glowing rune stone physically embedded inside weapon's socket rim!
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.arc(socketCanvasX, socketCanvasY, socketPixelSize * 0.53, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawCompositeRuneStone(socketCanvasX, socketCanvasY, socketPixelSize, 'full', 0);

        // Gentle magical resonance ring around socketed rune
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

        // Jagged crimson fracture lightning + dark smoke over the rune stone
        if (crackImg) {
          const cSize = 115 + easeOutCubic(progress) * 45;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - progress * 0.55);
          ctx.drawImage(crackImg, STONE_MAT_X - cSize / 2, STONE_MAT_Y - cSize / 2, cSize, cSize);
          ctx.restore();
        }

        // Recoiling chisel hand
        if (chiselHandImg) {
          const recoil = easeOutCubic(progress) * 28;
          ctx.drawImage(chiselHandImg, STONE_MAT_X + 20 + recoil, 178 - recoil * 0.35, 304, 254);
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
          {animState === 'carving'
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
