'use client';

import React, { useEffect, useRef } from 'react';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import type { OperatorAnimState } from '@/lib/game-engine/labyrinth-engine';
import {
  CHARACTER_SPRITE_SIZE,
  getCompositeCharacterCanvas,
  preloadCharacterSprites,
  subscribeCharacterSpritesLoaded,
  type CharacterSpritePose,
} from '@/lib/game-engine/character-sprite-engine';

// Matches original 44:48 aspect ratio at crisp 16-bit resolution (accommodates 160x160 sprites)
const CW = 148;
const CH = 160;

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
 * with smooth grounded jelly squash-and-stretch while operating the Chrono-Cannon in Realm 3.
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

      // Grounded volume-preserving jelly squash-and-stretch (ZERO upward float on idle!)
      let scaleX = 1;
      let scaleY = 1;
      let shiftX = 0;

      if (state === 'idle') {
        const breath = Math.sin(t * 2.6);
        scaleY = 1 + breath * 0.022;
        scaleX = 1 - breath * 0.018;
      } else if (isWinding) {
        const crankWave = Math.sin(crankCycle);
        shiftX = 5 + Math.cos(crankCycle) * 3;
        scaleY = 1 + crankWave * 0.04;
        scaleX = 1 - crankWave * 0.032;
      } else if (state === 'reloading') {
        const push = Math.sin(t * 11);
        shiftX = 5 + push * 5;
        scaleX = 1 + push * 0.045;
        scaleY = 1 - push * 0.035;
      } else if (state === 'firing' || state === 'hit') {
        shiftX = -6;
        scaleX = 1.07;
        scaleY = 0.93;
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(CW / 2 + shiftX * 0.4, CH - 4, 28 * scaleX, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw crisp 160x160 16-bit composited operator sprite grounded cleanly at feet (y=154)
      ctx.save();
      ctx.translate(CW / 2 + shiftX, CH - 4);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(
        sprite,
        -CHARACTER_SPRITE_SIZE / 2,
        -154,
        CHARACTER_SPRITE_SIZE,
        CHARACTER_SPRITE_SIZE
      );
      ctx.restore();

      // Interactive Chrono-Cannon prop feedback
      if (isWinding) {
        const hx = CW / 2 + shiftX + 32 + Math.cos(crankCycle) * 5;
        const hy = CH - 78 + Math.sin(crankCycle) * 5;
        ctx.fillStyle = '#D4A820';
        ctx.fillRect(Math.round(hx), Math.round(hy), 7, 12);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(Math.round(hx + 1), Math.round(hy + 2), 5, 5);
      } else if (state === 'firing') {
        // Glowing trigger lanyard pulled taut into cannon breech
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(CW / 2 + 20, CH - 82, 32, 4);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(CW / 2 + 46, CH - 86, 10, 12);
      } else if (state === 'reloading') {
        const pushX = Math.round(Math.sin(t * 11) * 5);
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(CW / 2 + 30 + pushX, CH - 82, 20, 12);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(CW / 2 + 34 + pushX, CH - 80, 12, 8);
      } else if (state === 'hit') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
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
