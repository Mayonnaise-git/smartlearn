'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import {
  FORGE_WORKSHOP_CAMERA_FRAMES,
  preloadWorkshopCameraFrames,
} from '@/lib/game-engine/function-forge-assets';
import {
  cancelWorkshopCamera,
  clampCameraViewport,
  createWorkshopCamera,
  DEFAULT_CAMERA_DURATION_MS,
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
  /** Result card / HUD rendered strictly over the 16:9 cinematic viewport */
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

// Exact 3x integer multiple of 336x189 (16:9) for razor-sharp pixel art with zero stretching
const CANVAS_W = 1008;
const CANVAS_H = 567;

// Fireplace hearth center in workshop-cam-15.png (normalized 16:9 coords)
const HEARTH_X = CANVAS_W * 0.365;
const HEARTH_Y = CANVAS_H * 0.515;

function createDepthMotes(): DepthDustMote[] {
  const depths = [0.35, 0.7, 1.2];
  return Array.from({ length: 28 }, (_, i) => {
    const depth = depths[i % depths.length];
    return {
      x: ((i * 137.5) % 100) / 100 * CANVAS_W,
      y: ((i * 73.1) % 100) / 100 * CANVAS_H,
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
  const settledFiredRef = useRef(false);
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  const [isSettled, setIsSettled] = useState(false);

  const handleSkip = () => {
    const cam = cameraRef.current;
    if (cam.settled) return;
    skipWorkshopCameraToEnd(cam);
    if (!settledFiredRef.current) {
      settledFiredRef.current = true;
      setIsSettled(true);
      onSettledRef.current?.();
    }
  };

  useEffect(() => {
    const images = preloadWorkshopCameraFrames();
    const cam = createWorkshopCamera(outcome, durationMs);
    startWorkshopCameraTransition(cam);
    cameraRef.current = cam;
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

    const render = (now: number) => {
      const dtMs = now - lastNow;
      lastNow = now;

      const justSettled = stepWorkshopCamera(cam, dtMs);
      if (justSettled && !settledFiredRef.current) {
        settledFiredRef.current = true;
        setIsSettled(true);
        onSettledRef.current?.();
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const imgA = getLoadedFrame(cam.frameIndexA);
        const imgB = getLoadedFrame(cam.frameIndexB);
        const rect = clampCameraViewport(
          cam.zoom,
          cam.panNormX,
          cam.panNormY,
          CANVAS_W,
          CANVAS_H
        );

        if (imgA) {
          ctx.drawImage(imgA, rect.drawX, rect.drawY, rect.drawW, rect.drawH);
        }

        if (imgB && cam.frameIndexB !== cam.frameIndexA && cam.frameBlend > 0.01) {
          ctx.save();
          ctx.globalAlpha = cam.frameBlend;
          ctx.drawImage(imgB, rect.drawX, rect.drawY, rect.drawW, rect.drawH);
          ctx.restore();
        }

        // Subtle atmospheric fireplace hearth glow once the wide workshop is revealed
        const revealStrength = Math.max(0, Math.min(1, (cam.progress - 0.45) / 0.55));
        if (revealStrength > 0.02) {
          const flicker = 0.86 + 0.14 * Math.sin(cam.ambientMs * 0.0065) * Math.cos(cam.ambientMs * 0.0029);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hearthR = outcome === 'victory' ? 250 : 175;
          const hearthGrad = ctx.createRadialGradient(
            HEARTH_X,
            HEARTH_Y,
            10,
            HEARTH_X,
            HEARTH_Y,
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

        // 3-layer parallax forge embers / ambient workshop dust motes
        // Foreground motes drift faster than distant background motes during camera pan
        const parallaxShift = cam.velocityX * 14;
        ctx.save();
        for (const m of motes) {
          m.x -= parallaxShift * m.depth;
          m.y += m.vy * (Math.min(50, Math.max(0, dtMs)) / 16.67);
          if (m.x < -8) m.x += CANVAS_W + 16;
          if (m.x > CANVAS_W + 8) m.x -= CANVAS_W + 16;
          if (m.y < -8) m.y += CANVAS_H + 16;

          const sway = Math.sin(cam.ambientMs * 0.0018 + m.phase) * 4 * m.depth;
          const twinkle = 0.55 + 0.45 * Math.sin(cam.ambientMs * 0.0032 + m.phase * 1.7);
          ctx.globalAlpha = m.alpha * twinkle;
          ctx.fillStyle = outcome === 'victory' ? '#fde68a' : '#fca5a5';
          const px = Math.round(m.x + sway);
          const py = Math.round(m.y);
          const sz = Math.max(1, Math.round(m.size));
          ctx.fillRect(px, py, sz, sz);
        }
        ctx.restore();

        // Outcome lighting mood (never distorts or replaces the workshop artwork)
        if (outcome === 'defeat') {
          const gloom = 0.18 + 0.22 * cam.progress;
          ctx.fillStyle = `rgba(10, 6, 14, ${gloom})`;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        // Subtle cinematic letterbox vignette
        const vig = ctx.createRadialGradient(
          CANVAS_W * 0.5,
          CANVAS_H * 0.5,
          CANVAS_W * 0.28,
          CANVAS_W * 0.5,
          CANVAS_H * 0.5,
          CANVAS_W * 0.65
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, outcome === 'victory' ? 'rgba(5, 8, 15, 0.42)' : 'rgba(12, 4, 8, 0.62)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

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
      {/* Strict 16:9 aspect-video container preserving original workshop proportions */}
      <div className="relative aspect-video w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block h-full w-full"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Subtle Skip button while camera pullback is in progress */}
        {!isSettled && (
          <button
            type="button"
            onClick={handleSkip}
            className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-sm border border-amber-400/70 bg-[#080d18]/85 px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-lg backdrop-blur-xs hover:bg-amber-950/90 transition"
          >
            Skip Camera <FastForward size={12} />
          </button>
        )}

        {/* Ending presentation appears cleanly ONLY after the camera settles */}
        <div
          className={`absolute inset-0 z-10 flex items-center justify-center p-3 sm:p-6 transition-all duration-500 ${
            isSettled
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
