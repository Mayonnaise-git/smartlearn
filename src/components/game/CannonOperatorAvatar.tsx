'use client';

import React, { useEffect, useRef } from 'react';
import type {
  CharacterConfig,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/components/character/PixelCharacter';
import type { OperatorAnimState } from '@/lib/game-engine/labyrinth-engine';

const SKIN: Record<SkinTone, { base: string; shadow: string; highlight: string }> = {
  light: { base: '#FDDBB4', shadow: '#D8A074', highlight: '#FFF0D8' },
  medium_light: { base: '#F1C27D', shadow: '#C08552', highlight: '#F9DAA6' },
  medium: { base: '#C68642', shadow: '#945724', highlight: '#DEA868' },
  tan: { base: '#A0522D', shadow: '#743416', highlight: '#BE6E44' },
  dark: { base: '#6B3A2A', shadow: '#461F10', highlight: '#854D3A' },
};

const HAIR: Record<HairColor, { base: string; shadow: string; highlight: string }> = {
  black: { base: '#2A2118', shadow: '#16100A', highlight: '#463A30' },
  brown: { base: '#7A4A2A', shadow: '#4A280E', highlight: '#A26844' },
  dark_brown: { base: '#3D2010', shadow: '#221006', highlight: '#5E341C' },
  auburn: { base: '#922B0C', shadow: '#641806', highlight: '#C2441A' },
  blonde: { base: '#D4A820', shadow: '#9B7214', highlight: '#F2D04E' },
  gray: { base: '#8A8A82', shadow: '#54544A', highlight: '#B2B2AA' },
};

const EYES: Record<EyeColor, { iris: string; shine: string }> = {
  dark: { iris: '#1A1208', shine: '#FFFFFF' },
  brown: { iris: '#7A4A2A', shine: '#FDF6E2' },
  blue: { iris: '#2575FC', shine: '#E1F5FE' },
  emerald: { iris: '#2E8B57', shine: '#E8F5E9' },
  amber: { iris: '#D48806', shine: '#FFFBE6' },
  violet: { iris: '#8A2BE2', shine: '#F9F0FF' },
};

const CW = 44;
const CH = 48;

interface CannonOperatorAvatarProps {
  config: CharacterConfig;
  state: OperatorAnimState;
  cannonMode?: 'direct' | 'aerial';
  /** When true (e.g., Aeon Time Stop), freezes the operator sprite dead still on a single frame */
  frozen?: boolean;
  className?: string;
}

/**
 * Dedicated Swordless Pixel-Art Cannon Operator Avatar.
 * Preserves the student's custom hair, skin, eyes, and PLMun uniform while
 * visibly operating, cranking, firing, and reloading the Chrono-Cannon.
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

      const skin = SKIN[config.skinTone] || SKIN.medium_light;
      const hair = HAIR[config.hairColor] || HAIR.dark_brown;
      const eye = EYES[config.eyeColor || 'dark'] || EYES.dark;

      const px = (x: number, y: number, w: number, h: number, color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      };

      // State-specific body posture offsets (strictly grounded at feet y=45)
      const crankCycle = t * (cannonMode === 'aerial' ? 12 : 8.5);
      const isWinding = state === 'operating' || state === 'preparing';
      const breathY = state === 'idle' ? (Math.sin(t * 3.2) > 0.4 ? 1 : 0) : 0;
      const windBobY = isWinding ? Math.round(Math.sin(crankCycle) * 1.4) : 0;
      const leanX = isWinding
        ? 3 + Math.round(Math.cos(crankCycle) * 1.2)
        : state === 'firing'
          ? -3
          : state === 'hit'
            ? -3
            : 1;
      const crouchY = state === 'firing' || state === 'hit' ? 2 : isWinding ? 1 : 0;

      const bx = 12 + leanX;
      const by = 10 + breathY + crouchY + windBobY;

      // 1. Grounded Contact Shadow directly beneath boots
      px(10, 44, 22, 3, 'rgba(0,0,0,0.42)');

      // 2. Boots & Legs (planted firmly at y=44)
      px(13, 35 + crouchY, 5, 8 - crouchY, '#404220'); // back leg
      px(19, 35 + crouchY, 5, 8 - crouchY, '#5A5C28'); // front leg
      px(12, 42, 7, 3, '#1C1C1A'); // back boot
      px(19, 42, 7, 3, '#1C1C1A'); // front boot
      px(20, 42, 4, 1, '#3C3C38'); // boot highlight

      // 3. Torso (PLMun uniform + brass artillery harness strap, ZERO sword)
      px(bx, by + 13, 13, 12, '#1A1208'); // torso outline
      px(bx + 1, by + 14, 11, 10, '#F2F0EE'); // white uniform shirt
      px(bx + 1, by + 20, 11, 4, '#6E6E34'); // olive belt/waist
      px(bx + 5, by + 20, 3, 2, '#D4A820'); // brass buckle
      // Diagonal brass artillery bandolier
      px(bx + 2, by + 14, 2, 2, '#9B7214');
      px(bx + 4, by + 16, 2, 2, '#D4A820');
      px(bx + 6, by + 18, 2, 2, '#9B7214');

      // 4. Head & Hair (facing RIGHT toward the Chrono-Cannon)
      px(bx + 1, by, 12, 13, '#1A1208'); // head outline
      px(bx + 2, by + 1, 10, 11, skin.base);
      px(bx + 2, by + 1, 3, 10, skin.shadow);
      // Hair cap
      px(bx + 1, by - 1, 12, 5, hair.base);
      px(bx + 2, by - 2, 9, 2, hair.highlight);
      px(bx, by + 2, 4, 8, hair.shadow); // back hair
      if (config.gender === 'female') {
        px(bx - 2, by + 5, 4, 9, hair.base); // ponytail / long hair flow
        px(bx - 1, by + 6, 2, 6, hair.highlight);
      }

      // Eye (facing right)
      px(bx + 8, by + 5, 2, 3, '#FFFFFF');
      px(bx + 9, by + 6, 2, 2, eye.iris);
      px(bx + 9, by + 5, 1, 1, eye.shine);
      if (state === 'hit') {
        // Wincing expression on bastion hit
        px(bx + 8, by + 6, 3, 1, '#1A1208');
      }

      // 5. Cannon-Operating Arms & Interactive Props (reaching right onto the cannon breech/crank)
      if (state === 'idle') {
        // Both hands resting ready on the cannon's brass crank handle
        px(bx + 11, by + 15, 9, 3, '#F2F0EE');
        px(bx + 19, by + 15, 3, 3, skin.base);
        // Brass control lever grip
        px(bx + 21, by + 13, 2, 7, '#D4A820');
      } else if (state === 'preparing') {
        // Reaching forward to prime the breech & turn the elevation crank
        const primeDy = Math.round(Math.sin(crankCycle) * 2);
        px(bx + 11, by + 14, 10, 3, '#F2F0EE');
        px(bx + 20, by + 14 + primeDy, 3, 3, skin.base);
        px(bx + 22, by + 11 + primeDy, 3, 6, '#38BDF8'); // priming temporal spark
      } else if (state === 'operating') {
        // Actively WINDING the brass crank wheel in a full circular motion!
        const handDy = Math.round(Math.sin(crankCycle) * 3.5);
        const handDx = Math.round(Math.cos(crankCycle) * 3.0);
        // Back arm reaching for the crank
        px(bx + 10, by + 14, 9 + Math.round(handDx * 0.5), 2, '#D8D6D2');
        // Front arm pumping in circular crank motion
        px(bx + 11, by + 15 + Math.round(handDy * 0.4), 9 + handDx, 3, '#F2F0EE');
        px(bx + 19 + handDx, by + 15 + handDy, 3, 3, skin.base);
        // Spinning brass gear wheel + glowing cyan charge hub
        px(bx + 21, by + 13, 5, 7, '#9B7214');
        px(bx + 22, by + 14, 3, 5, '#D4A820');
        px(bx + 22 + Math.round(handDx * 0.4), by + 15 + Math.round(handDy * 0.4), 2, 2, '#7DD3FC');
      } else if (state === 'firing') {
        // Bracing against recoil while yanking the glowing firing lanyard!
        px(bx + 10, by + 14, 8, 3, '#F2F0EE');
        px(bx + 17, by + 13, 3, 3, skin.base);
        // Glowing trigger lanyard pulled taut into cannon breech
        px(bx + 19, by + 14, 8, 1, '#FACC15');
        px(bx + 24, by + 12, 3, 4, '#38BDF8');
      } else if (state === 'reloading') {
        // Ramming a glowing cyan Chrono-Shell straight into the breech!
        const pushX = Math.round(Math.sin(t * 11) * 2.5);
        px(bx + 11, by + 15, 8 + pushX, 3, '#F2F0EE');
        px(bx + 18 + pushX, by + 15, 3, 3, skin.base);
        // Glowing Chrono-Shell held in hands
        px(bx + 20 + pushX, by + 14, 6, 4, '#0284C7');
        px(bx + 21 + pushX, by + 15, 4, 2, '#7DD3FC');
      } else if (state === 'hit') {
        // Bracing defensively with arm raised against shockwave
        px(bx + 10, by + 11, 5, 3, '#F2F0EE');
        px(bx + 14, by + 9, 3, 3, skin.base);
        // Red impact flash outline
        px(bx + 1, by, 12, 1, '#F43F5E');
      }

      if (!frozen) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw(start);
    return () => cancelAnimationFrame(rafId);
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
