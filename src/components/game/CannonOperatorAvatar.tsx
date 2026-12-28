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
 * Draws the character at locked 1:1 integer pixels and applies smooth 60 FPS GPU CSS
 * jelly squash-and-stretch (ZERO pixel flickering, morphing, or upward idle drift).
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

  // 1. Draw the crisp 1:1 integer-pixel sprite & state prop cleanly (ZERO fractional ctx.scale!)
  useEffect(() => {
    const drawStatic = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pose: CharacterSpritePose =
        state === 'operating' || state === 'preparing'
          ? 'pull_lever'
          : state === 'reloading'
            ? 'push'
            : state === 'firing'
              ? 'cannon_fire'
              : state === 'hit'
                ? 'hurt'
                : 'idle';

      const sprite = getCompositeCharacterCanvas(config, pose, false);
      if (!sprite) return;

      ctx.clearRect(0, 0, CW, CH);
      ctx.imageSmoothingEnabled = false;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(CW / 2, CH - 4, 28, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Exact integer 1:1 sprite placement
      const drawX = Math.round((CW - CHARACTER_SPRITE_SIZE) / 2);
      const drawY = CH - 158;
      ctx.drawImage(sprite, drawX, drawY, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);

      // Interactive Chrono-Cannon prop feedback
      if (state === 'operating' || state === 'preparing') {
        ctx.fillStyle = '#D4A820';
        ctx.fillRect(CW / 2 + 34, CH - 78, 7, 12);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(CW / 2 + 35, CH - 76, 5, 5);
      } else if (state === 'firing') {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(CW / 2 + 20, CH - 82, 32, 4);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(CW / 2 + 46, CH - 86, 10, 12);
      } else if (state === 'reloading') {
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(CW / 2 + 32, CH - 82, 20, 12);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(CW / 2 + 36, CH - 80, 12, 8);
      } else if (state === 'hit') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(244, 63, 94, 0.30)';
        ctx.fillRect(0, 0, CW, CH);
        ctx.restore();
      }
    };

    drawStatic();
    return subscribeCharacterSpritesLoaded(drawStatic);
  }, [config, state]);

  // 2. Smooth 60 FPS GPU CSS transform jelly motion (zero pixel flickering!)
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    if (frozen) {
      el.style.transform = '';
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const node = canvasRef.current;
      if (!node) return;
      const t = (now - start) / 1000;
      const crankCycle = t * (cannonMode === 'aerial' ? 12 : 8.5);
      const isWinding = state === 'operating' || state === 'preparing';

      let tx = 0;
      let sx = 1;
      let sy = 1;

      if (state === 'idle') {
        const breath = Math.sin(t * 1.55);
        sy = 1 + breath * 0.008;
        sx = 1 - breath * 0.006;
      } else if (isWinding) {
        const crankWave = Math.sin(crankCycle);
        tx = 3 + Math.cos(crankCycle) * 2.2;
        sy = 1 + crankWave * 0.035;
        sx = 1 - crankWave * 0.028;
      } else if (state === 'reloading') {
        const push = Math.sin(t * 11);
        tx = 3 + push * 3.5;
        sx = 1 + push * 0.04;
        sy = 1 - push * 0.032;
      } else if (state === 'firing' || state === 'hit') {
        tx = -4;
        sx = 1.06;
        sy = 0.94;
      }

      node.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (canvasRef.current) canvasRef.current.style.transform = '';
    };
  }, [state, cannonMode, frozen]);

  return (
    <canvas
      ref={canvasRef}
      width={CW}
      height={CH}
      className={className}
      style={{
        imageRendering: 'pixelated',
        transformOrigin: '50% 100%',
        willChange: frozen ? undefined : 'transform',
      }}
      aria-label={`Cannon Operator (${state})`}
    />
  );
}
