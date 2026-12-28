'use client';

import React, { useEffect, useRef } from 'react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import type { OperatorAnimState } from '@/lib/game-engine/labyrinth-engine';
import {
  getCompositeCharacterCanvas,
  preloadCharacterSprites,
  subscribeCharacterSpritesLoaded,
  type CharacterSpritePose,
} from '@/lib/game-engine/character-sprite-engine';

// Matches original 44:48 aspect ratio at crisp 16-bit resolution
const CW = 116;
const CH = 128;

interface CannonOperatorAvatarProps {
  config: CharacterConfig;
  state: OperatorAnimState;
  cannonMode?: 'direct' | 'aerial';
  /** When true (e.g., Aeon Time Stop), freezes the operator sprite dead still on a single frame */
  frozen?: boolean;
  className?: string;
}

/**
 * 16-Bit Illustrated Swordless Chrono-Cannon Operator Avatar.
 * Syncs the student's custom gender, skin tone, hair style/color, eyes & PLMUN uniform
 * while operating, cranking, firing, and reloading the Chrono-Cannon in Realm 3.
 */
export function CannonOperatorAvatar({
  config,
  state,
  cannonMode = 'direct',
  frozen = false,
  className = '',
}: CannonOperatorAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    preloadCharacterSprites(config);
  }, [config]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = frozen ? 0 : (now - start) / 1000;
      ctx.clearRect(0, 0, CW, CH);
      ctx.imageSmoothingEnabled = false;

      const pose: CharacterSpritePose =
        state === 'operating' || state === 'preparing' || state === 'reloading'
          ? 'action'
          : state === 'firing' || state === 'hit'
            ? 'hurt'
            : 'idle';

      const sprite = getCompositeCharacterCanvas(config, pose);
      if (!sprite) {
        if (!frozen) rafId = requestAnimationFrame(draw);
        return;
      }

      const crankCycle = t * (cannonMode === 'aerial' ? 12 : 8.5);
      const isWinding = state === 'operating' || state === 'preparing';
      const bobY =
        state === 'idle'
          ? Math.sin(t * 3.2) * 1.5
          : isWinding
            ? Math.sin(crankCycle) * 2.4
            : 0;
      const shiftX = isWinding
        ? 4 + Math.cos(crankCycle) * 2.5
        : state === 'reloading'
          ? 4 + Math.sin(t * 11) * 4
          : state === 'firing' || state === 'hit'
            ? -5
            : 0;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(CW / 2 + shiftX * 0.4, CH - 3, 24, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw 16-bit composited operator sprite grounded cleanly
      ctx.drawImage(
        sprite,
        Math.round((CW - 128) / 2 + shiftX),
        Math.round(CH - 124 + bobY),
        128,
        128
      );

      // Interactive Chrono-Cannon prop feedback
      if (isWinding) {
        const hx = CW / 2 + shiftX + 26 + Math.cos(crankCycle) * 4;
        const hy = CH - 64 + bobY + Math.sin(crankCycle) * 4;
        ctx.fillStyle = '#D4A820';
        ctx.fillRect(Math.round(hx), Math.round(hy), 6, 10);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(Math.round(hx + 1), Math.round(hy + 2), 4, 4);
      } else if (state === 'firing') {
        // Glowing trigger lanyard pulled taut into cannon breech
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(CW / 2 + 16, CH - 66, 26, 3);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(CW / 2 + 38, CH - 70, 8, 10);
      } else if (state === 'reloading') {
        const pushX = Math.round(Math.sin(t * 11) * 4);
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(CW / 2 + 24 + pushX, CH - 66, 16, 10);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(CW / 2 + 27 + pushX, CH - 64, 10, 6);
      } else if (state === 'hit') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
        ctx.fillRect(0, 0, CW, CH);
        ctx.restore();
      }

      if (!frozen) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const unsub = subscribeCharacterSpritesLoaded(() => draw(performance.now()));
    draw(start);
    return () => {
      unsub();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [config, state, cannonMode, frozen]);

  return (
    <canvas
      ref={canvasRef}
      width={CW}
      height={CH}
      className={className}
      style={{ imageRendering: 'pixelated' }}
      aria-label={`Cannon Operator (${state})`}
    />
  );
}
