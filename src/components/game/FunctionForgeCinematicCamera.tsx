'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { getSkinTintedHandDrawable } from '@/lib/game-engine/hand-skin-tint';
import {
  FORGE_WORKSHOP_CAMERA_FRAMES,
  getForgeEndingDrawable,
  getWorkshopFrameDrawable,
  preloadForgeEndingSprites,
  preloadWorkshopCameraFrames,
  type ForgeEndingSpriteKey,
} from '@/lib/game-engine/function-forge-assets';
import {
  cancelWorkshopCamera,
  clampCameraViewport,
  createWorkshopCamera,
  DEFAULT_CAMERA_DURATION_MS,
  drawClampedCameraSlice,
  getWorkshopRemainingPanNorm,
  skipWorkshopCameraToEnd,
  startWorkshopCameraTransition,
  stepWorkshopCamera,
  type ForgeCinematicOutcome,
  type WorkshopCameraState,
} from '@/lib/game-engine/function-forge-camera';

interface FunctionForgeCinematicCameraProps {
  outcome: ForgeCinematicOutcome;
  characterConfig?: CharacterConfig;
  durationMs?: number;
  onSettled?: () => void;
  /** Result card / HUD rendered strictly over the panoramic stage viewport */
  children?: React.ReactNode;
}

interface DepthDustMote {
  x: number;
  y: number;
  depth: number; // 0.35 (background), 0.7 (midground), 1.2 (foreground)
  size: number;
  vy: number;
  phase: number;
  alpha: number;
}

// Matches FunctionForgeStage's EXACT panoramic 1820/560 ratio (1365x420) — zero screen/ratio jump!
const CANVAS_W = 1365;
const CANVAS_H = 420;

// Total cinematic time before the SUCCESS / FAILED info panel slides in alongside Master Runesmith
const ENDING_REVEAL_MS = 5350;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c = clamp01(t);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function createDepthMotes(): DepthDustMote[] {
  const depths = [0.35, 0.7, 1.2];
  return Array.from({ length: 30 }, (_, i) => {
    const depth = depths[i % depths.length];
    return {
      x: (((i * 137.5) % 100) / 100) * CANVAS_W,
      y: (((i * 73.1) % 100) / 100) * CANVAS_H,
      depth,
      size: depth > 1 ? 3 : depth > 0.5 ? 2 : 1.5,
      vy: -(0.14 + depth * 0.16),
      phase: i * 0.9,
      alpha: 0.22 + depth * 0.26,
    };
  });
}

export function FunctionForgeCinematicCamera({
  outcome,
  characterConfig,
  durationMs = DEFAULT_CAMERA_DURATION_MS,
  onSettled,
  children,
}: FunctionForgeCinematicCameraProps) {
  const isFemale = characterConfig?.gender === 'female';
  const skinTone = characterConfig?.skinTone ?? 'medium_light';
  const charRef = useRef({ isFemale, skinTone });
  charRef.current = { isFemale, skinTone };
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<WorkshopCameraState>(
    createWorkshopCamera(outcome, durationMs)
  );
  const sceneElapsedRef = useRef(0);
  const settledFiredRef = useRef(false);
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  const [isSettled, setIsSettled] = useState(false);

  const handleSkip = () => {
    const cam = cameraRef.current;
    skipWorkshopCameraToEnd(cam);
    sceneElapsedRef.current = ENDING_REVEAL_MS + 650;
    if (!settledFiredRef.current) {
      settledFiredRef.current = true;
      setIsSettled(true);
      onSettledRef.current?.();
    }
  };

  useEffect(() => {
    preloadWorkshopCameraFrames();
    preloadForgeEndingSprites();
    const cam = createWorkshopCamera(outcome, durationMs);
    startWorkshopCameraTransition(cam);
    cameraRef.current = cam;
    sceneElapsedRef.current = 0;
    settledFiredRef.current = false;
    setIsSettled(false);

    // Pre-bake static cinematic vignette ONCE onto an offscreen canvas (zero per-frame gradient allocation!)
    const vignetteCanvas = document.createElement('canvas');
    vignetteCanvas.width = CANVAS_W;
    vignetteCanvas.height = CANVAS_H;
    const vigCtx = vignetteCanvas.getContext('2d');
    if (vigCtx) {
      const vig = vigCtx.createRadialGradient(
        CANVAS_W * 0.5,
        CANVAS_H * 0.5,
        CANVAS_W * 0.30,
        CANVAS_W * 0.5,
        CANVAS_H * 0.5,
        CANVAS_W * 0.68
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, outcome === 'victory' ? 'rgba(5, 8, 15, 0.36)' : 'rgba(12, 4, 8, 0.54)');
      vigCtx.fillStyle = vig;
      vigCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    const motes = createDepthMotes();
    let rafId = 0;
    let lastNow = performance.now();

    const getLoadedFrame = (idx: number): ImageBitmap | HTMLImageElement | null => {
      const meta = FORGE_WORKSHOP_CAMERA_FRAMES[idx];
      if (!meta) return null;
      return getWorkshopFrameDrawable(meta.src);
    };

    const getDrawableDims = (d: ImageBitmap | HTMLImageElement | null): [number, number] => {
      if (!d) return [1280, 720];
      if ('naturalWidth' in d) return [d.naturalWidth || 1280, d.naturalHeight || 720];
      return [d.width || 1280, d.height || 720];
    };

    const canvasEl = canvasRef.current;
    // Opaque 2D context skips DOM alpha compositing every frame for locked 60 FPS
    const ctx = canvasEl?.getContext('2d', { alpha: false }) ?? null;

    const render = (now: number) => {
      const rawDt = now - lastNow;
      lastNow = now;
      const dtMs = Math.max(0, Math.min(50, rawDt));

      stepWorkshopCamera(cam, dtMs);
      sceneElapsedRef.current += dtMs;
      const tMs = sceneElapsedRef.current;

      if (tMs >= ENDING_REVEAL_MS && !settledFiredRef.current) {
        settledFiredRef.current = true;
        setIsSettled(true);
        onSettledRef.current?.();
      }

      if (ctx) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // First-person comic head-bonk impact physics (defeat @ t=3730ms):
        // Head gets physically slammed downward + rolled on impact, then heavily rebounds upward!
        let shakeX = 0;
        let shakeY = 0;
        let bonkHeadDropY = 0;
        let bonkHeadRoll = 0;
        let bonkFlash = 0;
        if (outcome === 'defeat' && tMs >= 3730 && tMs < 4450) {
          const dtImpact = tMs - 3730;
          const st = dtImpact / 720;
          const decay = Math.pow(1 - clamp01(st), 2.1);
          shakeX = Math.sin(st * 48) * 16 * decay;
          shakeY = Math.cos(st * 40) * 11 * decay;
          // Sharp downward head-smash (0..90ms) -> heavy dizzy rebound upward (90..620ms)
          if (dtImpact < 90) {
            const smashP = easeOutCubic(dtImpact / 90);
            bonkHeadDropY = smashP * 54;
            bonkHeadRoll = -smashP * 0.048;
          } else {
            const recP = easeInOutCubic((dtImpact - 90) / 540);
            bonkHeadDropY = 54 * (1 - recP);
            bonkHeadRoll = -0.048 * (1 - recP);
          }
          bonkFlash = Math.max(0, 1 - dtImpact / 230);
        } else if (outcome === 'defeat' && tMs >= 3960 && tMs < 5400) {
          // Subtle sympathetic head tilt while adventurer presses & rubs the sore spot on his head
          const rubEnv =
            clamp01((tMs - 3960) / 220) * (1 - clamp01((tMs - 5100) / 300));
          bonkHeadDropY = 6 * rubEnv;
          bonkHeadRoll = (-0.016 + Math.sin((tMs - 3960) * 0.008) * 0.006) * rubEnv;
        }

        // Apply head-smash roll & drop around viewport center (scale slightly up so edges never expose gaps!)
        if (Math.abs(bonkHeadDropY) > 0.1 || Math.abs(bonkHeadRoll) > 0.0002 || Math.abs(shakeX) > 0.1) {
          const impactZoom = 1 + Math.abs(bonkHeadRoll) * 1.6 + Math.abs(bonkHeadDropY) * 0.0014;
          ctx.translate(CANVAS_W * 0.5 + shakeX, CANVAS_H * 0.5 + shakeY + bonkHeadDropY * 0.65);
          ctx.rotate(bonkHeadRoll);
          ctx.scale(impactZoom, impactZoom);
          ctx.translate(-CANVAS_W * 0.5, -CANVAS_H * 0.5);
        }

        const imgA = getLoadedFrame(cam.frameIndexA);
        const imgB = getLoadedFrame(cam.frameIndexB);
        const [srcW, srcH] = getDrawableDims(imgA);

        // Motion-compensated optical pan rects: imgA glides smoothly out while imgB glides in lockstep!
        const rectA = clampCameraViewport(
          srcW,
          srcH,
          cam.zoom,
          cam.shiftNormA,
          cam.alignY,
          CANVAS_W,
          CANVAS_H
        );
        const rectB = clampCameraViewport(
          srcW,
          srcH,
          cam.zoom,
          cam.shiftNormB,
          cam.alignY,
          CANVAS_W,
          CANVAS_H
        );

        if (imgA && (cam.frameIndexB === cam.frameIndexA || cam.frameBlend < 0.985)) {
          drawClampedCameraSlice(ctx, imgA, srcW, srcH, rectA, CANVAS_W, CANVAS_H);
        }

        if (imgB && cam.frameIndexB !== cam.frameIndexA && cam.frameBlend > 0.015) {
          ctx.save();
          ctx.globalAlpha = cam.frameBlend;
          drawClampedCameraSlice(ctx, imgB, srcW, srcH, rectB, CANVAS_W, CANVAS_H);
          ctx.restore();
        }

        // Subtle atmospheric fireplace hearth glow tracked to the fireplace inside the cover-fit rect
        const revealStrength = clamp01((cam.progress - 0.45) / 0.55);
        const activeRect = cam.frameBlend > 0.5 ? rectB : rectA;
        const hearthX = activeRect.drawX + activeRect.drawW * 0.365;
        const hearthY = activeRect.drawY + activeRect.drawH * 0.515;
        const flicker =
          0.86 +
          0.14 * Math.sin(cam.ambientMs * 0.0065) * Math.cos(cam.ambientMs * 0.0029);

        if (revealStrength > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hearthR = outcome === 'victory' ? 250 : 170;
          const hearthGrad = ctx.createRadialGradient(
            hearthX,
            hearthY,
            10,
            hearthX,
            hearthY,
            hearthR
          );
          if (outcome === 'victory') {
            hearthGrad.addColorStop(0, `rgba(254, 215, 110, ${0.24 * revealStrength * flicker})`);
            hearthGrad.addColorStop(0.5, `rgba(245, 158, 11, ${0.11 * revealStrength * flicker})`);
            hearthGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          } else {
            hearthGrad.addColorStop(0, `rgba(248, 113, 113, ${0.14 * revealStrength * flicker})`);
            hearthGrad.addColorStop(0.5, `rgba(127, 29, 29, ${0.07 * revealStrength * flicker})`);
            hearthGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          }
          ctx.fillStyle = hearthGrad;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          ctx.restore();
        }

        // Background dust motes (batched in a single save/restore for zero state-stack overhead)
        const parallaxShiftX = cam.velocityX * 16;
        const parallaxShiftY = cam.velocityY * 260;
        const stepScale = dtMs / 16.67;
        ctx.save();
        ctx.fillStyle = outcome === 'victory' ? '#fde68a' : '#fca5a5';
        for (const m of motes) {
          m.x -= parallaxShiftX * m.depth;
          m.y += m.vy * stepScale - parallaxShiftY * m.depth;
          if (m.x < -8) m.x += CANVAS_W + 16;
          if (m.x > CANVAS_W + 8) m.x -= CANVAS_W + 16;
          if (m.y < -8) m.y += CANVAS_H + 16;
          if (m.y > CANVAS_H + 8) m.y -= CANVAS_H + 16;

          if (m.depth < 0.8) {
            const sway = Math.sin(cam.ambientMs * 0.0018 + m.phase) * 4 * m.depth;
            const twinkle = 0.55 + 0.45 * Math.sin(cam.ambientMs * 0.0032 + m.phase * 1.7);
            ctx.globalAlpha = m.alpha * twinkle;
            const sz = Math.max(1, Math.round(m.size));
            ctx.fillRect(Math.round(m.x + sway), Math.round(m.y), sz, sz);
          }
        }
        ctx.restore();

        // =====================================================================
        // EMBEDDED MASTER RUNESMITH + FIRST-PERSON ADVENTURER ANIMATION LAYER
        // Master Runesmith is physically anchored in the workshop from frame 0:
        // as the adventurer turns their head right, the camera naturally sweeps
        // onto him standing completely still and waiting (zero teleport, zero sway).
        // =====================================================================
        const remainingPanNorm = getWorkshopRemainingPanNorm(cam);
        const worldLockedX = CANVAS_W * 0.50 + remainingPanNorm * activeRect.drawW;
        const camZoomRatio = cam.zoom / 1.015;
        // Clamped vertical coupling to camera tilt (prevents waist-crop from ever lifting off the bottom edge)
        const camTiltOffsetY = Math.min(4, (0.34 - cam.alignY) * 42);

        const settleSlideP = easeInOutCubic((tMs - (ENDING_REVEAL_MS - 300)) / 750);

        let poseA: ForgeEndingSpriteKey = outcome === 'victory' ? 'smithUndecided' : 'smithPissed';
        let poseB: ForgeEndingSpriteKey = poseA;
        let poseBlend = 0;

        let smithCenterX = worldLockedX;
        let smithOffsetY = camTiltOffsetY;
        let smithScale = camZoomRatio;
        let smithRot = 0;
        let bonkStrikeMotion = 0; // [0..1] for downward hammer speed streaks
        let handshakePumpY = 0;

        if (outcome === 'victory') {
          // 0.00s -> 2.15s: Already standing still in the workshop with crossed arms (undecided)
          // 2.15s -> 3.25s: Proud grin + Thumbs Up (crisp, grounded stance)
          // 3.25s -> 3.92s: Warm smile + Extends open right hand (adventurer reaches out to meet him)
          // 3.92s -> 4.98s: REAL Interlocked Clasped Handshake (smithHandshakeClasp) with 2 firm shakes!
          // 4.98s -> forever: Releases cleanly to warm handshake/proud stance & glides left for SUCCESS card
          if (tMs < 2150) {
            poseA = 'smithUndecided';
            poseB = 'smithUndecided';
          } else if (tMs < 3250) {
            poseA = 'smithUndecided';
            poseB = 'smithThumbsUp';
            poseBlend = easeInOutCubic((tMs - 2150) / 200);
            const lift = Math.sin(clamp01((tMs - 2150) / 340) * Math.PI);
            smithOffsetY -= lift * 3.5;
          } else if (tMs < 3920) {
            poseA = 'smithThumbsUp';
            poseB = 'smithHandshake';
            poseBlend = easeInOutCubic((tMs - 3250) / 210);
          } else if (tMs < 4980) {
            poseA = 'smithHandshake';
            poseB = 'smithHandshakeClasp';
            poseBlend = easeInOutCubic((tMs - 3920) / 110);

            if (tMs >= 4040 && tMs <= 4940) {
              // 2 firm, weighted real-world handshake pumps (down-stroke heavier than up-stroke)
              const pumpP = (tMs - 4040) / 900;
              const pumpEnv = Math.sin(clamp01(pumpP) * Math.PI);
              const wave = Math.sin(pumpP * Math.PI * 4);
              handshakePumpY = (wave * 10 + Math.max(0, wave) * 3.5) * pumpEnv;
              smithOffsetY += handshakePumpY;
            }
          } else {
            poseA = 'smithHandshakeClasp';
            poseB = 'smithThumbsUp';
            poseBlend = easeInOutCubic((tMs - 4980) / 220);
          }

          // Smoothly glide Master Runesmith to the left third so SUCCESS info card sits beside him
          const settledLeftX = CANVAS_W * 0.225 + remainingPanNorm * activeRect.drawW;
          smithCenterX = smithCenterX * (1 - settleSlideP) + settledLeftX * settleSlideP;
          smithScale = smithScale * (1 - settleSlideP * 0.04);
        } else {
          // DEFEAT / FAILED CHOREOGRAPHY:
          // 0.00s -> 2.15s: Already standing still in the workshop with crossed arms (pissed)
          // 2.15s -> 3.15s: Stern angry Thumbs Down (grounded, zero swaying)
          // 3.15s -> 4.25s: REAL Downward Hammer Head-Bonk (wind-up -> explosive downward slam onto head -> hit-stop -> pullback!)
          // 4.25s -> forever: Back to still glaring crossed arms while adventurer tends his sore head
          if (tMs < 2150) {
            poseA = 'smithPissed';
            poseB = 'smithPissed';
          } else if (tMs < 3150) {
            poseA = 'smithPissed';
            poseB = 'smithThumbsDown';
            poseBlend = easeInOutCubic((tMs - 2150) / 190);
            const drop = Math.sin(clamp01((tMs - 2150) / 320) * Math.PI);
            smithOffsetY += drop * 4;
          } else if (tMs < 4280) {
            poseA = 'smithThumbsDown';
            poseB = 'smithBonk';
            poseBlend = easeInOutCubic((tMs - 3150) / 150);

            if (tMs < 3550) {
              // Phase 1: Wind-up anticipation (3.15s -> 3.55s) — cocks fist high up & steps in!
              const wind = easeOutCubic((tMs - 3150) / 400);
              smithCenterX += wind * 55;
              smithOffsetY -= wind * 18;
              smithScale *= 1 + wind * 0.10;
              smithRot = -wind * 0.045;
            } else if (tMs < 3740) {
              // Phase 2: EXPLOSIVE DOWNWARD HAMMER SLAM (3.55s -> 3.74s) — fist drives straight onto top of player's head!
              const rawS = clamp01((tMs - 3550) / 190);
              const accel = rawS * rawS; // Quadratic acceleration like a real heavy hammer swing!
              bonkStrikeMotion = Math.sin(rawS * Math.PI);
              smithCenterX += 55 + accel * 115; // Aligns raised fist (31% X) dead-center over player's head!
              smithOffsetY += -18 + accel * 158; // Slams fist straight down through the top of the camera!
              smithScale *= 1.10 + accel * 0.44; // Looms huge into first-person space on impact!
              smithRot = -0.045 + accel * 0.21; // Full downward hammer-arc wrist/arm follow-through!
            } else if (tMs < 3810) {
              // Phase 3: 70ms Heavy Impact Hit-Stop (makes the bonk feel weighty & real!)
              smithCenterX += 170;
              smithOffsetY += 140;
              smithScale *= 1.54;
              smithRot = 0.165;
            } else {
              // Phase 4: Recoil & step back to standing stance (3.81s -> 4.28s)
              const rec = easeInOutCubic((tMs - 3810) / 470);
              smithCenterX += 170 * (1 - rec);
              smithOffsetY += 140 * (1 - rec);
              smithScale *= 1 + 0.54 * (1 - rec);
              smithRot = 0.165 * (1 - rec);
            }
          } else {
            poseA = 'smithBonk';
            poseB = 'smithPissed';
            poseBlend = easeInOutCubic((tMs - 4220) / 240);
          }

          // Smoothly glide Master Runesmith to the left third so FAILED info card sits beside him
          const settledLeftX = CANVAS_W * 0.225 + remainingPanNorm * activeRect.drawW;
          smithCenterX = smithCenterX * (1 - settleSlideP) + settledLeftX * settleSlideP;
          smithScale = smithScale * (1 - settleSlideP * 0.04);
        }

        // Base draw dimensions for pixel-locked 1344x756 Runesmith sprites
        const baseSmithH = 446 * smithScale;
        const baseSmithW = baseSmithH * (1344 / 756);
        const smithX = smithCenterX - baseSmithW * 0.5;
        const smithY = CANVAS_H - baseSmithH + 16 + smithOffsetY;

        // Only draw Master Runesmith once his bounds intersect the viewport
        const smithVisible = smithX < CANVAS_W + 40 && smithX + baseSmithW > -40;
        if (smithVisible) {
          // 1) Soft grounded ambient shadow behind Master Runesmith so he sits physically in the room
          ctx.save();
          ctx.globalAlpha = 0.58;
          const shadowGrad = ctx.createRadialGradient(
            smithCenterX,
            CANVAS_H * 0.64,
            24,
            smithCenterX,
            CANVAS_H * 0.64,
            baseSmithW * 0.34
          );
          shadowGrad.addColorStop(0, 'rgba(4, 6, 12, 0.85)');
          shadowGrad.addColorStop(0.6, 'rgba(6, 9, 18, 0.36)');
          shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = shadowGrad;
          ctx.fillRect(smithX, 0, baseSmithW, CANVAS_H);
          ctx.restore();

          // 2) Draw pixel-locked Master Runesmith (zero expensive shadowBlur — grounded ambient shadow handles depth at 60 FPS!)
          const drawSmithImg = (key: ForgeEndingSpriteKey, alpha: number) => {
            const rawImg = getForgeEndingDrawable(key);
            const img =
              key === 'smithHandshakeClasp'
                ? getSkinTintedHandDrawable(
                    'ending-smith-clasp-hand',
                    rawImg,
                    charRef.current.skinTone,
                    { x0: 0.37, y0: 0.74, x1: 0.51, y1: 0.92 }
                  )
                : rawImg;
            if (!img || alpha <= 0.005) return;
            ctx.save();
            ctx.globalAlpha = alpha;
            if (Math.abs(smithRot) > 0.0005) {
              ctx.translate(smithCenterX, CANVAS_H);
              ctx.rotate(smithRot);
              ctx.drawImage(img, -baseSmithW * 0.5, smithY - CANVAS_H, baseSmithW, baseSmithH);
            } else {
              ctx.drawImage(img, smithX, smithY, baseSmithW, baseSmithH);
            }
            ctx.restore();
          };

          if (poseA === poseB || poseBlend <= 0.01) {
            drawSmithImg(poseA, 1);
          } else if (poseBlend >= 0.99) {
            drawSmithImg(poseB, 1);
          } else {
            drawSmithImg(poseA, 1 - poseBlend);
            drawSmithImg(poseB, poseBlend);
          }

          // 3) Subtle warm hearth rim-light kiss on Master Runesmith's forge-facing shoulder
          if (revealStrength > 0.1) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const rimGrad = ctx.createRadialGradient(
              smithCenterX - baseSmithW * 0.12,
              CANVAS_H * 0.52,
              12,
              smithCenterX - baseSmithW * 0.06,
              CANVAS_H * 0.52,
              baseSmithW * 0.28
            );
            if (outcome === 'victory') {
              rimGrad.addColorStop(0, `rgba(254, 215, 110, ${0.14 * flicker})`);
              rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            } else {
              rimGrad.addColorStop(0, `rgba(248, 113, 113, ${0.11 * flicker})`);
              rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            }
            ctx.fillStyle = rimGrad;
            ctx.fillRect(smithX, 0, baseSmithW, CANVAS_H);
            ctx.restore();
          }

          // 4) Victory Thumbs-Up golden approval glint!
          if (outcome === 'victory' && tMs >= 2260 && tMs <= 3150) {
            const gP = (tMs - 2260) / 890;
            const gEnv = Math.sin(clamp01(gP) * Math.PI);
            const gx = smithCenterX - baseSmithW * 0.21;
            const gy = smithY + baseSmithH * 0.44;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glGrad = ctx.createRadialGradient(gx, gy, 2, gx, gy, 72 * (0.6 + 0.4 * gEnv));
            glGrad.addColorStop(0, `rgba(254, 249, 195, ${0.75 * gEnv})`);
            glGrad.addColorStop(0.45, `rgba(251, 191, 36, ${0.32 * gEnv})`);
            glGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = glGrad;
            ctx.fillRect(gx - 85, gy - 85, 170, 170);
            ctx.restore();
          }

          // 5) Failed downward hammer-strike motion streaks behind the slamming fist!
          if (outcome === 'defeat' && bonkStrikeMotion > 0.05) {
            ctx.save();
            ctx.globalAlpha = bonkStrikeMotion * 0.65;
            ctx.strokeStyle = '#fef3c7';
            ctx.lineCap = 'round';
            const fx = CANVAS_W * 0.50;
            for (let i = -2; i <= 2; i++) {
              ctx.lineWidth = i === 0 ? 4 : 2.5;
              ctx.beginPath();
              ctx.moveTo(fx + i * 38, -20);
              ctx.lineTo(fx + i * 26, 95 + Math.abs(i) * 14);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // ===================================================================
        // FIRST-PERSON ADVENTURER HAND OVERLAY
        // Victory: smooth reach-in (3.52s->4.00s) seamlessly handing off into the
        //          pixel-locked `smithHandshakeClasp` sprite, then clean withdraw (4.98s->5.48s)!
        // Defeat:  reflexive head-grab & tender rubbing right after the bonk!
        // ===================================================================
        if (outcome === 'victory') {
          const handshakeKey: ForgeEndingSpriteKey = charRef.current.isFemale
            ? 'adventurerHandshakeFemale'
            : 'adventurerHandshake';
          const handImg = getSkinTintedHandDrawable(
            handshakeKey,
            getForgeEndingDrawable(handshakeKey),
            charRef.current.skinTone
          );
          // 1) Warm subtle approval shimmer right over the real interlocked clasp (4.00s -> 4.98s)
          if (tMs >= 3980 && tMs <= 5000) {
            const cEnv = Math.sin(clamp01((tMs - 3980) / 1020) * Math.PI);
            if (cEnv > 0.02) {
              const cx = smithX + baseSmithW * 0.445;
              const cy = smithY + baseSmithH * 0.835;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const claspGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78);
              claspGrad.addColorStop(0, `rgba(254, 240, 138, ${0.42 * cEnv})`);
              claspGrad.addColorStop(0.55, `rgba(52, 211, 153, ${0.15 * cEnv})`);
              claspGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = claspGrad;
              ctx.fillRect(cx - 85, cy - 85, 170, 170);
              ctx.restore();
            }
          }

          // 2) Brief open-hand reach-in from bottom-right right before the clasp engages (3.50s -> 4.03s)
          if (handImg && tMs >= 3500 && tMs <= 4040) {
            const reachP = easeOutCubic((tMs - 3500) / 420);
            const handoffOut = easeInOutCubic((tMs - 3920) / 110);
            const vis = clamp01((tMs - 3500) / 110) * (1 - handoffOut);

            if (vis > 0.01) {
              const handW = 900;
              const handH = handW * (756 / 1344);
              // Aim directly toward the clasp point (0.445, 0.835) on Master Runesmith's sprite
              const targetX = smithX + baseSmithW * 0.445 - handW * 0.48;
              const targetY = smithY + baseSmithH * 0.835 - handH * 0.46;
              const drawX = targetX + (1 - reachP) * 280;
              const drawY = targetY + (1 - reachP) * 165;

              ctx.save();
              ctx.globalAlpha = vis;
              ctx.drawImage(handImg, drawX, drawY, handW, handH);
              ctx.restore();
            }
          }
        } else if (outcome === 'defeat' && tMs >= 3880 && tMs <= 5850) {
          const painKey: ForgeEndingSpriteKey = charRef.current.isFemale
            ? 'adventurerHeadPainFemale'
            : 'adventurerHeadPain';
          const painImg = getSkinTintedHandDrawable(
            painKey,
            getForgeEndingDrawable(painKey),
            charRef.current.skinTone
          );
          if (painImg) {
            // Fast reflexive wince-grab straight UP to the top of the head right after impact!
            const grabP = easeOutCubic((tMs - 3880) / 300);
            const lowerP = easeInOutCubic((tMs - 5200) / 600);
            const vis = clamp01((tMs - 3880) / 90) * (1 - lowerP);

            // Tender circular rubbing of the bonked spot on top of the adventurer's head!
            const rubT = Math.max(0, tMs - 4120) * 0.0085;
            const rubEnv = clamp01((tMs - 4120) / 240) * (1 - lowerP);
            const rubX = Math.cos(rubT) * 11 * rubEnv;
            const rubY = Math.sin(rubT * 1.5) * 8 * rubEnv;
            const rubRot = Math.sin(rubT * 1.1) * 0.022 * rubEnv;

            // Positioned HIGH so the curled fingers physically clutch the very top of the viewport (own head/forehead)!
            const handW = 1180;
            const handH = handW * (756 / 1344);
            const targetX = 245;
            const targetY = -155;
            const drawX = targetX + (1 - grabP) * 190 + lowerP * 240 + rubX;
            const drawY = targetY + (1 - grabP) * 340 + lowerP * 360 + rubY;

            // Subtle throbbing sore-bump pulse right where his hand clutches the top of his head
            if (rubEnv > 0.1) {
              const pulse = 0.5 + 0.5 * Math.sin(rubT * 2.2);
              const px = 940 + rubX * 0.5;
              const py = 18;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const painGrad = ctx.createRadialGradient(px, py, 6, px, py, 95);
              painGrad.addColorStop(0, `rgba(251, 113, 133, ${0.32 * pulse * rubEnv})`);
              painGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = painGrad;
              ctx.fillRect(px - 100, -20, 200, 120);
              ctx.restore();
            }

            ctx.save();
            ctx.globalAlpha = vis;
            ctx.translate(CANVAS_W, CANVAS_H);
            ctx.rotate((1 - grabP) * 0.16 + lowerP * 0.18 + rubRot);
            ctx.drawImage(painImg, drawX - CANVAS_W, drawY - CANVAS_H, handW, handH);
            ctx.restore();
          }
        }

        // Comic head-bonk impact radial burst + impact star rays at top-center of viewport!
        if (bonkFlash > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const burstGrad = ctx.createRadialGradient(
            CANVAS_W * 0.5,
            18,
            10,
            CANVAS_W * 0.5,
            18,
            460
          );
          burstGrad.addColorStop(0, `rgba(255, 252, 230, ${0.95 * bonkFlash})`);
          burstGrad.addColorStop(0.32, `rgba(251, 146, 60, ${0.52 * bonkFlash})`);
          burstGrad.addColorStop(0.68, `rgba(244, 63, 94, ${0.28 * bonkFlash})`);
          burstGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = burstGrad;
          ctx.fillRect(-40, -40, CANVAS_W + 80, CANVAS_H + 80);

          // Crisp comic impact shock-rays radiating downward from the bonk point
          ctx.strokeStyle = `rgba(255, 250, 215, ${0.85 * bonkFlash})`;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          const rayCount = 9;
          for (let i = 0; i < rayCount; i++) {
            const ang = (Math.PI * 0.12) + (i / (rayCount - 1)) * (Math.PI * 0.76);
            const r1 = 42 + (1 - bonkFlash) * 70;
            const r2 = r1 + 85 + (i % 2) * 35;
            ctx.beginPath();
            ctx.moveTo(CANVAS_W * 0.5 + Math.cos(ang) * r1, 14 + Math.sin(ang) * r1);
            ctx.lineTo(CANVAS_W * 0.5 + Math.cos(ang) * r2, 14 + Math.sin(ang) * r2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Foreground embers / dust motes (drawn IN FRONT of Master Runesmith & hands for true 3D embedding!)
        ctx.save();
        for (const m of motes) {
          if (m.depth >= 0.8) {
            const sway = Math.sin(cam.ambientMs * 0.0018 + m.phase) * 4 * m.depth;
            const twinkle = 0.55 + 0.45 * Math.sin(cam.ambientMs * 0.0032 + m.phase * 1.7);
            ctx.globalAlpha = m.alpha * twinkle;
            ctx.fillStyle = outcome === 'victory' ? '#fde68a' : '#fca5a5';
            const px = Math.round(m.x + sway);
            const py = Math.round(m.y);
            const sz = Math.max(1, Math.round(m.size));
            ctx.fillRect(px, py, sz, sz);
          }
        }
        ctx.restore();

        // Outcome lighting mood (subtle, never obscures the workshop or Master Runesmith)
        if (outcome === 'defeat') {
          const gloom = 0.10 + 0.14 * cam.progress;
          ctx.fillStyle = `rgba(12, 5, 10, ${gloom})`;
          ctx.fillRect(-30, -30, CANVAS_W + 60, CANVAS_H + 60);
        }

        // Pre-baked cinematic vignette (1 fast GPU blit, zero per-frame gradient allocation!)
        ctx.drawImage(vignetteCanvas, 0, 0);

        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      cancelWorkshopCamera(cam);
    };
  }, [outcome, durationMs]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-sm border-2 bg-[#090d16] shadow-[0_8px_0_#04070d] ${
        outcome === 'victory' ? 'border-emerald-400/85' : 'border-rose-500/85'
      }`}
    >
      {/* Inline aspectRatio strictly guarantees the EXACT panoramic 1820/560 gameplay stage scale & ratio */}
      <div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: '1820 / 560' }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block h-full w-full"
        />

        {/* Subtle Skip button while camera pan & Runesmith animation are playing */}
        {!isSettled && (
          <button
            type="button"
            onClick={handleSkip}
            className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-sm border border-amber-400/70 bg-[#080d18]/90 px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-lg hover:bg-amber-950/95 transition"
          >
            Skip Scene <FastForward size={12} />
          </button>
        )}

        {/* Ending info overlay: sits cleanly BELOW canvas on mobile so Master Runesmith is never blocked, slides onto the right on md+ */}
        <div
          className={`hidden md:flex absolute inset-0 z-10 items-center justify-end pr-5 pl-4 transition-all duration-700 ${
            isSettled
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-x-4 pointer-events-none'
          }`}
        >
          {children}
        </div>
      </div>

      {/* Mobile ending card below the panoramic canvas (zero overlap with Master Runesmith!) */}
      {isSettled && (
        <div className="md:hidden border-t border-slate-700/80 bg-[#080d18] p-3">
          {children}
        </div>
      )}
    </div>
  );
}

interface FunctionForgeIntroCameraProps {
  /** When flipped true, Master Runesmith gives a quick thumbs-up and the camera pans 90° left onto the workbench POV */
  launching: boolean;
  /** Called the instant the reverse 90° camera pan lands on the workbench POV */
  onPanComplete: () => void;
  /** Briefing card rendered cleanly on the right side beside Master Runesmith */
  children?: React.ReactNode;
}

/**
 * First-Person Cinematic Intro Camera for Realm 04: Function Forge.
 * Opens facing Master Runesmith standing in his living workshop (exact 1820/560 panoramic ratio).
 * On launch, he gives a crisp Thumbs Up and the camera executes a silky 60 FPS reverse 90° pan
 * straight onto the workbench POV, seamlessly handing off to Order #1's weapon & runestone delivery!
 */
export function FunctionForgeIntroCamera({
  launching,
  onPanComplete,
  children,
}: FunctionForgeIntroCameraProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<WorkshopCameraState>(
    createWorkshopCamera('victory', 1680, 'reverse')
  );
  const launchingRef = useRef(launching);
  const launchElapsedRef = useRef(0);
  const panStartedRef = useRef(false);
  const settleHoldRef = useRef(0);
  const completedRef = useRef(false);
  const onPanCompleteRef = useRef(onPanComplete);
  onPanCompleteRef.current = onPanComplete;

  useEffect(() => {
    launchingRef.current = launching;
  }, [launching]);

  const handleSkipIntro = () => {
    if (!completedRef.current) {
      completedRef.current = true;
      skipWorkshopCameraToEnd(cameraRef.current);
      onPanCompleteRef.current();
    }
  };

  useEffect(() => {
    preloadWorkshopCameraFrames();
    preloadForgeEndingSprites();

    const cam = createWorkshopCamera('victory', 1680, 'reverse');
    cameraRef.current = cam;
    launchElapsedRef.current = 0;
    panStartedRef.current = false;
    settleHoldRef.current = 0;
    completedRef.current = false;

    const vignetteCanvas = document.createElement('canvas');
    vignetteCanvas.width = CANVAS_W;
    vignetteCanvas.height = CANVAS_H;
    const vigCtx = vignetteCanvas.getContext('2d');
    if (vigCtx) {
      const vig = vigCtx.createRadialGradient(
        CANVAS_W * 0.5,
        CANVAS_H * 0.5,
        CANVAS_W * 0.30,
        CANVAS_W * 0.5,
        CANVAS_H * 0.5,
        CANVAS_W * 0.68
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(5, 8, 15, 0.38)');
      vigCtx.fillStyle = vig;
      vigCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    const motes = createDepthMotes();
    let rafId = 0;
    let lastNow = performance.now();

    const getLoadedFrame = (idx: number): ImageBitmap | HTMLImageElement | null => {
      const meta = FORGE_WORKSHOP_CAMERA_FRAMES[idx];
      if (!meta) return null;
      return getWorkshopFrameDrawable(meta.src);
    };

    const getDrawableDims = (d: ImageBitmap | HTMLImageElement | null): [number, number] => {
      if (!d) return [1280, 720];
      if ('naturalWidth' in d) return [d.naturalWidth || 1280, d.naturalHeight || 720];
      return [d.width || 1280, d.height || 720];
    };

    const canvasEl = canvasRef.current;
    const ctx = canvasEl?.getContext('2d', { alpha: false }) ?? null;

    const render = (now: number) => {
      const rawDt = now - lastNow;
      lastNow = now;
      const dtMs = Math.max(0, Math.min(50, rawDt));

      if (launchingRef.current) {
        launchElapsedRef.current += dtMs;
        // Relaxed 620ms proud thumbs-up beat from Master Runesmith before turning left to the workbench
        if (launchElapsedRef.current >= 620 && !panStartedRef.current) {
          panStartedRef.current = true;
          startWorkshopCameraTransition(cam);
        }
      }

      stepWorkshopCamera(cam, dtMs);
      if (panStartedRef.current && cam.settled && !completedRef.current) {
        settleHoldRef.current += dtMs;
        if (settleHoldRef.current >= 180) {
          completedRef.current = true;
          onPanCompleteRef.current();
        }
      }

      if (ctx) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const imgA = getLoadedFrame(cam.frameIndexA);
        const imgB = getLoadedFrame(cam.frameIndexB);
        const [srcW, srcH] = getDrawableDims(imgA);

        const rectA = clampCameraViewport(
          srcW,
          srcH,
          cam.zoom,
          cam.shiftNormA,
          cam.alignY,
          CANVAS_W,
          CANVAS_H
        );
        const rectB = clampCameraViewport(
          srcW,
          srcH,
          cam.zoom,
          cam.shiftNormB,
          cam.alignY,
          CANVAS_W,
          CANVAS_H
        );

        if (imgA && (cam.frameIndexB === cam.frameIndexA || cam.frameBlend < 0.985)) {
          drawClampedCameraSlice(ctx, imgA, srcW, srcH, rectA, CANVAS_W, CANVAS_H);
        }
        if (imgB && cam.frameIndexB !== cam.frameIndexA && cam.frameBlend > 0.015) {
          ctx.save();
          ctx.globalAlpha = cam.frameBlend;
          drawClampedCameraSlice(ctx, imgB, srcW, srcH, rectB, CANVAS_W, CANVAS_H);
          ctx.restore();
        }

        // Warm fireplace hearth glow (fades naturally as camera turns left away from the hearth toward the workbench)
        const workshopVis = panStartedRef.current ? clamp01(1 - cam.progress * 1.45) : 1;
        const activeRect = cam.frameBlend > 0.5 ? rectB : rectA;
        const flicker =
          0.86 +
          0.14 * Math.sin(cam.ambientMs * 0.0065) * Math.cos(cam.ambientMs * 0.0029);

        if (workshopVis > 0.02) {
          const hearthX = activeRect.drawX + activeRect.drawW * 0.365;
          const hearthY = activeRect.drawY + activeRect.drawH * 0.515;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hearthGrad = ctx.createRadialGradient(hearthX, hearthY, 10, hearthX, hearthY, 240);
          hearthGrad.addColorStop(0, `rgba(254, 215, 110, ${0.22 * workshopVis * flicker})`);
          hearthGrad.addColorStop(0.5, `rgba(245, 158, 11, ${0.10 * workshopVis * flicker})`);
          hearthGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = hearthGrad;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          ctx.restore();
        }

        // Background dust motes (batched)
        const parallaxShiftX = cam.velocityX * 16;
        const parallaxShiftY = cam.velocityY * 260;
        const stepScale = dtMs / 16.67;
        ctx.save();
        ctx.fillStyle = '#fde68a';
        for (const m of motes) {
          m.x -= parallaxShiftX * m.depth;
          m.y += m.vy * stepScale - parallaxShiftY * m.depth;
          if (m.x < -8) m.x += CANVAS_W + 16;
          if (m.x > CANVAS_W + 8) m.x -= CANVAS_W + 16;
          if (m.y < -8) m.y += CANVAS_H + 16;
          if (m.y > CANVAS_H + 8) m.y -= CANVAS_H + 16;

          if (m.depth < 0.8) {
            const sway = Math.sin(cam.ambientMs * 0.0018 + m.phase) * 4 * m.depth;
            const twinkle = 0.55 + 0.45 * Math.sin(cam.ambientMs * 0.0032 + m.phase * 1.7);
            ctx.globalAlpha = m.alpha * twinkle;
            const sz = Math.max(1, Math.round(m.size));
            ctx.fillRect(Math.round(m.x + sway), Math.round(m.y), sz, sz);
          }
        }
        ctx.restore();

        // World-anchored Master Runesmith standing proudly in center-stage during briefing (100% unobstructed!),
        // giving a crisp Thumbs Up on launch and naturally sweeping off to the right as you turn left to the workbench!
        const remainingPanNorm = getWorkshopRemainingPanNorm(cam);
        const camZoomRatio = cam.zoom / 1.015;
        const camTiltOffsetY = Math.min(4, (0.34 - cam.alignY) * 42);
        const smithCenterX = CANVAS_W * 0.50 + remainingPanNorm * activeRect.drawW;
        const baseSmithH = 446 * 0.96 * camZoomRatio;
        const baseSmithW = baseSmithH * (1344 / 756);
        const smithX = smithCenterX - baseSmithW * 0.5;
        const smithY = CANVAS_H - baseSmithH + 16 + camTiltOffsetY;

        if (smithX < CANVAS_W + 40 && smithX + baseSmithW > -40) {
          // Grounded ambient shadow
          ctx.save();
          ctx.globalAlpha = 0.55;
          const shadowGrad = ctx.createRadialGradient(
            smithCenterX,
            CANVAS_H * 0.64,
            24,
            smithCenterX,
            CANVAS_H * 0.64,
            baseSmithW * 0.34
          );
          shadowGrad.addColorStop(0, 'rgba(4, 6, 12, 0.82)');
          shadowGrad.addColorStop(0.6, 'rgba(6, 9, 18, 0.34)');
          shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = shadowGrad;
          ctx.fillRect(smithX, 0, baseSmithW, CANVAS_H);
          ctx.restore();

          const thumbBlend = launchingRef.current
            ? easeInOutCubic(launchElapsedRef.current / 180)
            : 0;
          const imgIdle = getForgeEndingDrawable('smithUndecided');
          const imgThumb = getForgeEndingDrawable('smithThumbsUp');

          if (thumbBlend <= 0.01 && imgIdle) {
            ctx.drawImage(imgIdle, smithX, smithY, baseSmithW, baseSmithH);
          } else if (thumbBlend >= 0.99 && imgThumb) {
            ctx.drawImage(imgThumb, smithX, smithY, baseSmithW, baseSmithH);
          } else {
            if (imgIdle) {
              ctx.save();
              ctx.globalAlpha = 1 - thumbBlend;
              ctx.drawImage(imgIdle, smithX, smithY, baseSmithW, baseSmithH);
              ctx.restore();
            }
            if (imgThumb) {
              ctx.save();
              ctx.globalAlpha = thumbBlend;
              ctx.drawImage(imgThumb, smithX, smithY, baseSmithW, baseSmithH);
              ctx.restore();
            }
          }

          // Warm golden glint on his thumbs-up right before you turn to the workbench
          if (launchingRef.current && launchElapsedRef.current >= 120 && launchElapsedRef.current <= 880) {
            const gEnv = Math.sin(clamp01((launchElapsedRef.current - 120) / 760) * Math.PI);
            const gx = smithCenterX - baseSmithW * 0.21;
            const gy = smithY + baseSmithH * 0.44;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glGrad = ctx.createRadialGradient(gx, gy, 2, gx, gy, 68 * (0.6 + 0.4 * gEnv));
            glGrad.addColorStop(0, `rgba(254, 249, 195, ${0.72 * gEnv})`);
            glGrad.addColorStop(0.45, `rgba(251, 191, 36, ${0.30 * gEnv})`);
            glGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = glGrad;
            ctx.fillRect(gx - 80, gy - 80, 160, 160);
            ctx.restore();
          }
        }

        // Foreground embers
        ctx.save();
        ctx.fillStyle = '#fde68a';
        for (const m of motes) {
          if (m.depth >= 0.8) {
            const sway = Math.sin(cam.ambientMs * 0.0018 + m.phase) * 4 * m.depth;
            const twinkle = 0.55 + 0.45 * Math.sin(cam.ambientMs * 0.0032 + m.phase * 1.7);
            ctx.globalAlpha = m.alpha * twinkle;
            const sz = Math.max(1, Math.round(m.size));
            ctx.fillRect(Math.round(m.x + sway), Math.round(m.y), sz, sz);
          }
        }
        ctx.restore();

        // Pre-baked cinematic vignette
        ctx.drawImage(vignetteCanvas, 0, 0);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      cancelWorkshopCamera(cam);
    };
  }, []);

  return (
    <div className="relative w-full overflow-hidden rounded-sm border-2 border-amber-500/85 bg-[#090d16] shadow-[0_8px_0_#04070d]">
      {/* Exact panoramic 1820/560 gameplay stage ratio — zero screen/ratio jump into gameplay! */}
      <div
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: '1820 / 560' }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block h-full w-full"
        />

        {launching && (
          <button
            type="button"
            onClick={handleSkipIntro}
            className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-sm border border-amber-400/70 bg-[#080d18]/90 px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-lg hover:bg-amber-950/95 transition"
          >
            Skip <FastForward size={12} />
          </button>
        )}
      </div>

      {/* Briefing panel sits cleanly BELOW the panoramic workshop so Master Runesmith is 100% unobstructed on every screen size! */}
      <div
        className={`border-t-2 border-amber-500/70 bg-[#080d19] px-3.5 py-3 sm:px-5 sm:py-3.5 transition-opacity duration-300 ${
          launching ? 'opacity-40 pointer-events-none' : 'opacity-100'
        }`}
      >
        {children}
      </div>
    </div>
  );
}
