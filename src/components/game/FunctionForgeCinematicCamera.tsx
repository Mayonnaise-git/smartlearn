'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import {
  FORGE_WORKSHOP_CAMERA_FRAMES,
  preloadForgeEndingSprites,
  preloadWorkshopCameraFrames,
  type ForgeEndingSpriteKey,
} from '@/lib/game-engine/function-forge-assets';
import {
  cancelWorkshopCamera,
  clampCameraViewport,
  createWorkshopCamera,
  DEFAULT_CAMERA_DURATION_MS,
  getWorkshopRemainingPanNorm,
  skipWorkshopCameraToEnd,
  startWorkshopCameraTransition,
  stepWorkshopCamera,
  type ForgeCinematicOutcome,
  type WorkshopCameraState,
} from '@/lib/game-engine/function-forge-camera';

interface FunctionForgeCinematicCameraProps {
  outcome: ForgeCinematicOutcome;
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
  durationMs = DEFAULT_CAMERA_DURATION_MS,
  onSettled,
  children,
}: FunctionForgeCinematicCameraProps) {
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
    const images = preloadWorkshopCameraFrames();
    const endingSprites = preloadForgeEndingSprites();
    const cam = createWorkshopCamera(outcome, durationMs);
    startWorkshopCameraTransition(cam);
    cameraRef.current = cam;
    sceneElapsedRef.current = 0;
    settledFiredRef.current = false;
    setIsSettled(false);

    const motes = createDepthMotes();
    let rafId = 0;
    let lastNow = performance.now();

    const getLoadedFrame = (idx: number): HTMLImageElement | null => {
      const meta = FORGE_WORKSHOP_CAMERA_FRAMES[idx];
      if (!meta) return null;
      const img = images.get(meta.src);
      if (img && img.complete && img.naturalWidth > 0) return img;
      return null;
    };

    const getEndingSprite = (key: ForgeEndingSpriteKey): HTMLImageElement | null => {
      const img = endingSprites.get(key);
      if (img && img.complete && img.naturalWidth > 0) return img;
      return null;
    };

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

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // First-person comic head-bonk impact camera shake (defeat @ t=3780ms)
        let shakeX = 0;
        let shakeY = 0;
        let bonkFlash = 0;
        if (outcome === 'defeat' && tMs >= 3780 && tMs < 4400) {
          const st = (tMs - 3780) / 620;
          const decay = Math.pow(1 - clamp01(st), 2.2);
          shakeX = Math.sin(st * 44) * 14 * decay;
          shakeY = (Math.cos(st * 36) * 12 + 16 * Math.exp(-st * 7)) * decay;
          bonkFlash = Math.max(0, 1 - (tMs - 3780) / 240);
        }

        ctx.translate(shakeX, shakeY);

        const imgA = getLoadedFrame(cam.frameIndexA);
        const imgB = getLoadedFrame(cam.frameIndexB);
        const srcW = imgA?.naturalWidth || 1280;
        const srcH = imgA?.naturalHeight || 720;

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

        if (imgA) {
          ctx.drawImage(imgA, rectA.drawX, rectA.drawY, rectA.drawW, rectA.drawH);
        }

        if (imgB && cam.frameIndexB !== cam.frameIndexA && cam.frameBlend > 0.01) {
          ctx.save();
          ctx.globalAlpha = cam.frameBlend;
          ctx.drawImage(imgB, rectB.drawX, rectB.drawY, rectB.drawW, rectB.drawH);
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

        // Background dust motes (behind Master Runesmith for true 3D depth)
        const parallaxShiftX = cam.velocityX * 16;
        const parallaxShiftY = cam.velocityY * 260;
        const stepScale = dtMs / 16.67;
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
            ctx.save();
            ctx.globalAlpha = m.alpha * twinkle;
            ctx.fillStyle = outcome === 'victory' ? '#fde68a' : '#fca5a5';
            ctx.fillRect(Math.round(m.x + sway), Math.round(m.y), Math.max(1, Math.round(m.size)), Math.max(1, Math.round(m.size)));
            ctx.restore();
          }
        }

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

        if (outcome === 'victory') {
          // 0.00s -> 2.15s: Already standing still in the workshop with crossed arms (undecided)
          // 2.15s -> 3.35s: Proud grin + Thumbs Up (crisp, grounded stance)
          // 3.35s -> forever: Warm smile + Extended Handshake -> glides left when info panel opens
          if (tMs < 2150) {
            poseA = 'smithUndecided';
            poseB = 'smithUndecided';
          } else if (tMs < 3350) {
            poseA = 'smithUndecided';
            poseB = 'smithThumbsUp';
            poseBlend = easeInOutCubic((tMs - 2150) / 200);
            // Subtle, grounded chest-lift settle on approval (no swaying)
            const lift = Math.sin(clamp01((tMs - 2150) / 340) * Math.PI);
            smithOffsetY -= lift * 3.5;
          } else {
            poseA = 'smithThumbsUp';
            poseB = 'smithHandshake';
            poseBlend = easeInOutCubic((tMs - 3350) / 220);

            // Step/lean slightly forward to meet the adventurer's hand during handshake (3.35s..5.10s)
            const reachIn = easeOutCubic((tMs - 3350) / 420);
            const reachOut = easeInOutCubic((tMs - 5050) / 520);
            const handshakeFocus = clamp01(reachIn * (1 - reachOut));
            smithCenterX += CANVAS_W * 0.065 * handshakeFocus;
            smithScale *= 1 + 0.045 * handshakeFocus;

            // Two synchronized hearty handshake pumps (4.10s -> 5.00s)
            if (tMs >= 4100 && tMs <= 5050) {
              const pumpP = (tMs - 4100) / 950;
              const pumpEnv = Math.sin(clamp01(pumpP) * Math.PI);
              const pumpWave = Math.sin(pumpP * Math.PI * 4);
              smithOffsetY += pumpWave * 5.5 * pumpEnv;
            }
          }

          // Smoothly glide Master Runesmith to the left third so SUCCESS info card sits beside him
          const settledLeftX = CANVAS_W * 0.225 + remainingPanNorm * activeRect.drawW;
          smithCenterX = smithCenterX * (1 - settleSlideP) + settledLeftX * settleSlideP;
          smithScale = smithScale * (1 - settleSlideP * 0.04);
        } else {
          // DEFEAT / FAILED CHOREOGRAPHY:
          // 0.00s -> 2.15s: Already standing still in the workshop with crossed arms (pissed)
          // 2.15s -> 3.25s: Stern angry Thumbs Down (grounded, zero swaying)
          // 3.25s -> 4.15s: Comic Fist-Hammer Head-Bonk!
          // 4.15s -> forever: Back to still glaring crossed arms while adventurer nurses sore head
          if (tMs < 2150) {
            poseA = 'smithPissed';
            poseB = 'smithPissed';
          } else if (tMs < 3250) {
            poseA = 'smithPissed';
            poseB = 'smithThumbsDown';
            poseBlend = easeInOutCubic((tMs - 2150) / 190);
            const drop = Math.sin(clamp01((tMs - 2150) / 320) * Math.PI);
            smithOffsetY += drop * 4;
          } else if (tMs < 4150) {
            poseA = 'smithThumbsDown';
            poseB = 'smithBonk';
            poseBlend = easeInOutCubic((tMs - 3250) / 160);
            // Wind-up anticipation (3.25s -> 3.65s) -> WHAM lunge forward (3.65s -> 3.85s) -> recoil
            if (tMs < 3650) {
              const wind = easeOutCubic((tMs - 3250) / 400);
              smithOffsetY -= wind * 12;
              smithScale *= 1 + wind * 0.055;
              smithRot = -wind * 0.025;
            } else {
              const strike = clamp01((tMs - 3650) / 170);
              const lunge = easeOutCubic(strike);
              const recoil = easeInOutCubic((tMs - 3840) / 310);
              smithOffsetY += (-12 + lunge * 32) * (1 - recoil * 0.72);
              smithScale *= 1 + (0.055 + lunge * 0.13) * (1 - recoil * 0.82);
              smithRot = (-0.025 + lunge * 0.06) * (1 - recoil);
            }
          } else {
            poseA = 'smithBonk';
            poseB = 'smithPissed';
            poseBlend = easeInOutCubic((tMs - 4150) / 240);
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

          // 2) Draw pixel-locked Master Runesmith with smooth cross-dissolve between poses
          const drawSmithImg = (key: ForgeEndingSpriteKey, alpha: number) => {
            const img = getEndingSprite(key);
            if (!img || alpha <= 0.005) return;
            ctx.save();
            ctx.globalAlpha = alpha;
            // Subtle warm forge drop shadow for physical depth integration
            ctx.shadowColor =
              outcome === 'victory'
                ? 'rgba(18, 10, 4, 0.68)'
                : 'rgba(15, 4, 8, 0.78)';
            ctx.shadowBlur = 22;
            ctx.shadowOffsetX = -6;
            ctx.shadowOffsetY = 6;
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
        }

        // ===================================================================
        // FIRST-PERSON ADVENTURER HAND OVERLAY (Handshake / Holding Sore Head)
        // ===================================================================
        if (outcome === 'victory' && tMs >= 3600 && tMs <= 5800) {
          const handImg = getEndingSprite('adventurerHandshake');
          if (handImg) {
            const enterP = easeOutBack((tMs - 3600) / 520);
            const exitP = easeInOutCubic((tMs - 5080) / 620);
            const vis = clamp01((tMs - 3600) / 140) * (1 - exitP);

            // Synchronized double handshake pump (4.10s -> 5.05s)
            let pumpY = 0;
            let pumpRot = 0;
            if (tMs >= 4100 && tMs <= 5050) {
              const pumpP = (tMs - 4100) / 950;
              const pumpEnv = Math.sin(clamp01(pumpP) * Math.PI);
              const pumpWave = Math.sin(pumpP * Math.PI * 4);
              pumpY = pumpWave * 14 * pumpEnv;
              pumpRot = pumpWave * 0.032 * pumpEnv;
            }

            const handW = 1120;
            const handH = handW * (756 / 1344);
            const targetX = 270;
            const targetY = CANVAS_H - handH + 148;
            const drawX = targetX + (1 - enterP) * 290 + exitP * 320;
            const drawY = targetY + (1 - enterP) * 195 + exitP * 220 + pumpY;

            // Warm golden handshake clasp glow right where both hands meet
            if (tMs >= 4050 && tMs <= 5150) {
              const cEnv = Math.sin(clamp01((tMs - 4050) / 1100) * Math.PI);
              const cx = 635;
              const cy = 295 + pumpY * 0.6;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const claspGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 95);
              claspGrad.addColorStop(0, `rgba(254, 240, 138, ${0.55 * cEnv})`);
              claspGrad.addColorStop(0.5, `rgba(52, 211, 153, ${0.22 * cEnv})`);
              claspGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = claspGrad;
              ctx.fillRect(cx - 105, cy - 105, 210, 210);
              ctx.restore();
            }

            ctx.save();
            ctx.globalAlpha = vis;
            ctx.shadowColor = 'rgba(4, 8, 16, 0.72)';
            ctx.shadowBlur = 18;
            ctx.shadowOffsetX = -8;
            ctx.shadowOffsetY = 8;
            ctx.translate(CANVAS_W, CANVAS_H);
            ctx.rotate((1 - enterP) * 0.14 + exitP * 0.16 + pumpRot);
            ctx.drawImage(handImg, drawX - CANVAS_W, drawY - CANVAS_H, handW, handH);
            ctx.restore();
          }
        } else if (outcome === 'defeat' && tMs >= 3920 && tMs <= 5900) {
          const painImg = getEndingSprite('adventurerHeadPain');
          if (painImg) {
            const enterP = easeOutBack((tMs - 3920) / 420);
            const exitP = easeInOutCubic((tMs - 5180) / 650);
            const vis = clamp01((tMs - 3920) / 120) * (1 - exitP);

            // Comic sore-head rubbing & wincing tremble right after the head-bonk!
            const rubT = Math.max(0, tMs - 4120) * 0.011;
            const rubEnv = clamp01((tMs - 4120) / 260) * (1 - exitP);
            const rubX = Math.cos(rubT) * 9 * rubEnv;
            const rubY = Math.sin(rubT * 1.4) * 7 * rubEnv;
            const rubRot = Math.sin(rubT * 1.2) * 0.025 * rubEnv;

            const handW = 1020;
            const handH = handW * (756 / 1344);
            const targetX = CANVAS_W - handW + 46;
            const targetY = CANVAS_H - handH + 148;
            const drawX = targetX + (1 - enterP) * 210 + exitP * 260 + rubX;
            const drawY = targetY + (1 - enterP) * 240 + exitP * 260 + rubY;

            ctx.save();
            ctx.globalAlpha = vis;
            ctx.shadowColor = 'rgba(10, 4, 8, 0.76)';
            ctx.shadowBlur = 18;
            ctx.shadowOffsetX = -6;
            ctx.shadowOffsetY = 6;
            ctx.translate(CANVAS_W, CANVAS_H);
            ctx.rotate((1 - enterP) * 0.18 + exitP * 0.16 + rubRot);
            ctx.drawImage(painImg, drawX - CANVAS_W, drawY - CANVAS_H, handW, handH);
            ctx.restore();
          }
        }

        // Comic head-bonk impact radial burst at top-center of viewport!
        if (bonkFlash > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const burstGrad = ctx.createRadialGradient(
            CANVAS_W * 0.5,
            24,
            10,
            CANVAS_W * 0.5,
            24,
            420
          );
          burstGrad.addColorStop(0, `rgba(255, 250, 220, ${0.85 * bonkFlash})`);
          burstGrad.addColorStop(0.35, `rgba(251, 146, 60, ${0.42 * bonkFlash})`);
          burstGrad.addColorStop(0.7, `rgba(244, 63, 94, ${0.22 * bonkFlash})`);
          burstGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = burstGrad;
          ctx.fillRect(-30, -30, CANVAS_W + 60, CANVAS_H + 60);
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

        // Subtle cinematic vignette
        const vig = ctx.createRadialGradient(
          CANVAS_W * 0.5,
          CANVAS_H * 0.5,
          CANVAS_W * 0.30,
          CANVAS_W * 0.5,
          CANVAS_H * 0.5,
          CANVAS_W * 0.68
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, outcome === 'victory' ? 'rgba(5, 8, 15, 0.36)' : 'rgba(12, 4, 8, 0.54)');
        ctx.fillStyle = vig;
        ctx.fillRect(-30, -30, CANVAS_W + 60, CANVAS_H + 60);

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
            className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-sm border border-amber-400/70 bg-[#080d18]/85 px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-lg backdrop-blur-xs hover:bg-amber-950/90 transition"
          >
            Skip Scene <FastForward size={12} />
          </button>
        )}

        {/* Ending info overlay slides cleanly into the right side so Master Runesmith & the live workshop stay visible on the left! */}
        <div
          className={`absolute inset-0 z-10 flex items-center justify-center sm:justify-end p-2.5 sm:pr-5 sm:pl-4 transition-all duration-700 ${
            isSettled
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-x-4 pointer-events-none'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
