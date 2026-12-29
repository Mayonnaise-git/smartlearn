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
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';

// Full-width 168x160 crisp 16-bit canvas so 160x160 operator sprites + extended hands/mallet/shell NEVER clip!
// CH remains 160 so display height (`h-15 sm:h-[66px] w-auto`) preserves exact original visual scale.
const CW = 168;
const CH = 160;

interface CannonOperatorAvatarProps {
  config: CharacterConfig;
  state: OperatorAnimState;
  /** True during the 2.5s jammed-cannon lockout — plays dedicated whacking/fixing animation! */
  isJammed?: boolean;
  cannonMode?: 'direct' | 'aerial';
  /** When true (e.g., Aeon Time Stop), freezes the operator sprite dead still on a single frame */
  frozen?: boolean;
  className?: string;
}

/**
 * 16-Bit Illustrated Chrono-Cannon Operator Avatar.
 * - Manning/Waiting Ready: Braced serious stance with hands holding the cannon controls (zero random animations!)
 * - Firing: Serious braced firing recoil (never shocked!)
 * - Reloading: Dedicated `cannon_reload` pose sliding a glowing chrono-shell into the breech
 * - Jammed (2.5s): Dedicated `cannon_whack` banging/fixing the jammed cannon with metallic sparks!
 */
export function CannonOperatorAvatar({
  config,
  state,
  isJammed = false,
  cannonMode = 'direct',
  frozen = false,
  className = '',
}: CannonOperatorAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    preloadCharacterSprites(config);
  }, [config]);

  // 1. Draw crisp 1:1 integer-pixel sprite & state feedback (ZERO fractional ctx.scale!)
  useEffect(() => {
    let whackTimer = 0;
    let whackPhase = 0;

    const drawStatic = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pose: CharacterSpritePose = isJammed
        ? whackPhase % 2 === 0
          ? 'cannon_whack'
          : 'push'
        : state === 'reloading'
          ? 'cannon_reload'
          : state === 'hit'
            ? 'hurt'
            : state === 'operating' || state === 'preparing'
              ? 'pull_lever'
              : 'cannon_fire'; // Serious ready/manning & firing stance!

      const sprite = getCompositeCharacterCanvas(config, pose, false);
      if (!sprite) return;

      ctx.clearRect(0, 0, CW, CH);
      ctx.imageSmoothingEnabled = false;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(CW / 2, CH - 4, 28, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Exact integer 1:1 sprite placement centered cleanly inside 168x160 (zero right-edge or bottom clipping!)
      const drawX = Math.round((CW - CHARACTER_SPRITE_SIZE) / 2);
      const drawY = CH - CHARACTER_SPRITE_SIZE;
      ctx.drawImage(sprite, drawX, drawY, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);

      // State-specific crisp pixel props
      if (isJammed && whackPhase % 2 === 1) {
        // Metallic whack sparks right on the jammed cannon breech!
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(CW - 18, CH - 84, 8, 3);
        ctx.fillRect(CW - 14, CH - 90, 3, 8);
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(CW - 22, CH - 76, 6, 3);
        ctx.fillRect(CW - 10, CH - 78, 5, 5);
      } else if (state === 'reloading') {
        // Glowing blue cylindrical Chrono-Shell held right in cupped hands!
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(CW - 32, CH - 78, 18, 9);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillRect(CW - 29, CH - 76, 12, 5);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(CW - 27, CH - 75, 6, 2);
      } else if (state === 'hit') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(244, 63, 94, 0.30)';
        ctx.fillRect(0, 0, CW, CH);
        ctx.restore();
      }
    };

    drawStatic();
    const unsub = subscribeCharacterSpritesLoaded(drawStatic);

    if (isJammed && !frozen) {
      whackTimer = window.setInterval(() => {
        whackPhase = (whackPhase + 1) % 2;
        if (whackPhase === 1) pixelSfx.playCannonWhack();
        drawStatic();
      }, 240);
    }

    return () => {
      unsub();
      if (whackTimer) window.clearInterval(whackTimer);
    };
  }, [config, state, isJammed, frozen]);

  // 2. Smooth 60 FPS GPU CSS transform (grounded & steady when waiting; punchy on whack/reload/fire)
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
      const crankCycle = t * (cannonMode === 'aerial' ? 11 : 8);

      let tx = 0;
      let sx = 1;
      let sy = 1;

      if (isJammed) {
        const bang = Math.sin(t * 13);
        tx = 3 + Math.max(0, bang) * 4;
        sy = 1 - Math.max(0, bang) * 0.04;
        sx = 1 + Math.max(0, bang) * 0.035;
      } else if (state === 'reloading') {
        const push = Math.sin(t * 8);
        tx = 2 + push * 3;
        sx = 1 + push * 0.025;
        sy = 1 - push * 0.02;
      } else if (state === 'firing') {
        tx = -4;
        sx = 1.04;
        sy = 0.96;
      } else if (state === 'operating' || state === 'preparing') {
        tx = 2 + Math.cos(crankCycle) * 1.5;
        sy = 1 + Math.sin(crankCycle) * 0.015;
      } else if (state === 'hit') {
        tx = -5;
        sx = 1.05;
        sy = 0.95;
      } else {
        // Calm, alert ready stance manning the cannon — zero random animations!
        const breath = Math.sin(t * 1.55);
        sy = 1 + breath * 0.007;
        sx = 1 - breath * 0.005;
      }

      node.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (canvasRef.current) canvasRef.current.style.transform = '';
    };
  }, [state, isJammed, cannonMode, frozen]);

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
      aria-label={`Cannon Operator (${isJammed ? 'jammed' : state})`}
    />
  );
}
