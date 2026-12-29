'use client';

import React, { useEffect, useRef } from 'react';
import {
  CHARACTER_SPRITE_SIZE,
  getCompositeCharacterCanvas,
  preloadAllWardrobeSprites,
  preloadCharacterSprites,
  subscribeCharacterSpritesLoaded,
} from '@/lib/game-engine/character-sprite-engine';

// ─── Types ────────────────────────────────────────────────────────────────────
export type SkinTone = 'light' | 'medium_light' | 'medium' | 'tan' | 'dark';
export type HairColor = 'black' | 'brown' | 'dark_brown' | 'auburn' | 'blonde' | 'gray';
export type MaleHairStyle = 'short' | 'swept' | 'spiky' | 'curly' | 'wavy';
export type FemaleHairStyle = 'bob' | 'long' | 'ponytail' | 'braids' | 'pixie';
export type EyeColor = 'dark' | 'brown' | 'blue' | 'emerald' | 'amber' | 'violet';
export type Expression = 'classic' | 'cheerful' | 'focused' | 'cool';
export type Gender = 'male' | 'female';
export type CharacterFraming = 'full' | 'portrait' | 'bust';

export interface CharacterConfig {
  gender: Gender;
  skinTone: SkinTone;
  hairColor: HairColor;
  hairStyle: MaleHairStyle | FemaleHairStyle;
  eyeColor?: EyeColor;
  expression?: Expression;
}

// Preserved display scaling constants for 'full' mode so Wardrobe, Register & World stay sized cleanly
const BASE_W = 32;
const BASE_H = 58;
export const DISPLAY_SCALE = 8; // 1 logical unit = 8 CSS px (default size=1 -> 256x464px)

// Crisp 1:1 native integer-pixel canvas dimensions per framing variant (zero fractional scaling!)
const VARIANT_SPECS: Record<
  CharacterFraming,
  {
    canvasW: number;
    canvasH: number;
    srcX: number;
    srcY: number;
    srcW: number;
    srcH: number;
  }
> = {
  // Full body grounded flush at bottom, exact 1:1 integer pixels (srcY=2 preserves tall spiky/curly/ponytail hair!)
  full: {
    canvasW: 115,
    canvasH: 156,
    srcX: 22,
    srcY: 2,
    srcW: 115,
    srcH: 156,
  },
  // Compact HUD portrait: centered head, full tall hair, eyes, collar & ID lanyard
  portrait: {
    canvasW: 96,
    canvasH: 76,
    srcX: 32,
    srcY: 2,
    srcW: 96,
    srcH: 76,
  },
  // RPG Adventurer Card bust: full tall hair + head + shoulders + PLMUN polo/blouse & ID card
  bust: {
    canvasW: 96,
    canvasH: 108,
    srcX: 32,
    srcY: 2,
    srcW: 96,
    srcH: 108,
  },
};

// ─── React Component ──────────────────────────────────────────────────────────
interface PixelCharacterProps {
  config: CharacterConfig;
  size?: number; // display size multiplier (for 'full' mode; ignored when variant fills container)
  variant?: CharacterFraming;
  className?: string;
  animate?: boolean; // GPU-composited grounded jelly squash-and-stretch (ZERO pixel flickering or upward sway!)
}

export function PixelCharacter({
  config,
  size = 1,
  variant = 'full',
  className,
  animate = false,
}: PixelCharacterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  // Playful damped jelly-pop impulse whenever the student swaps hair/skin/gender/expression
  const popStartRef = useRef<number>(0);
  const prevKeyRef = useRef<string>('');

  const spec = VARIANT_SPECS[variant];
  const configKey = `${config.gender}|${config.skinTone}|${config.hairStyle}|${config.hairColor}|${config.eyeColor}|${config.expression}`;

  useEffect(() => {
    preloadCharacterSprites(config);
    if (variant === 'full') {
      preloadAllWardrobeSprites();
    }
  }, [config, variant]);

  useEffect(() => {
    if (prevKeyRef.current && prevKeyRef.current !== configKey) {
      popStartRef.current = performance.now();
    }
    prevKeyRef.current = configKey;
  }, [configKey]);

  // 1. Draw the crisp 1:1 integer-pixel sprite ONCE per config change (ZERO per-frame canvas re-rasterization!)
  useEffect(() => {
    const drawStatic = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sprite = getCompositeCharacterCanvas(config, 'idle');
      // Never clear the canvas to blank while a new sprite is loading (prevents blank-frame flicker!)
      if (!sprite) return;

      ctx.clearRect(0, 0, spec.canvasW, spec.canvasH);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        sprite,
        spec.srcX,
        spec.srcY,
        Math.min(spec.srcW, CHARACTER_SPRITE_SIZE - spec.srcX),
        Math.min(spec.srcH, CHARACTER_SPRITE_SIZE - spec.srcY),
        0,
        0,
        spec.canvasW,
        spec.canvasH
      );
    };

    drawStatic();
    return subscribeCharacterSpritesLoaded(drawStatic);
  }, [config, spec]);

  // 2. Smooth 60 FPS GPU CSS transform jelly squash-and-stretch (zero pixel popping, morphing, or upward sway!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!animate) {
      canvas.style.transform = '';
      return;
    }

    startRef.current = performance.now();
    const tick = (now: number) => {
      const el = canvasRef.current;
      if (!el) return;
      const t = (now - startRef.current) / 1000;

      // Calm, barely-there natural RPG breathing (no wriggling worm!)
      const breath = Math.sin(t * 1.55);
      const amp = variant === 'full' ? 0.007 : 0.005;
      let scaleY = 1 + breath * amp;
      let scaleX = 1 - breath * amp * 0.65;

      // Soft elastic jelly pop when customization options change
      if (popStartRef.current > 0) {
        const dtPop = (now - popStartRef.current) / 1000;
        if (dtPop >= 0 && dtPop < 0.38) {
          const decay = Math.exp(-dtPop * 8.5);
          const wave = Math.sin(dtPop * 22) * 0.055 * decay;
          scaleY += wave;
          scaleX -= wave * 0.8;
        }
      }

      el.style.transform = `scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (canvasRef.current) canvasRef.current.style.transform = '';
    };
  }, [animate, variant]);

  // For 'portrait' and 'bust', fill the parent frame cleanly; for 'full', preserve exact size scaling
  if (variant === 'portrait' || variant === 'bust') {
    return (
      <canvas
        ref={canvasRef}
        width={spec.canvasW}
        height={spec.canvasH}
        style={{
          imageRendering: 'pixelated',
          transformOrigin: '50% 100%',
          willChange: animate ? 'transform' : undefined,
        }}
        className={`w-full h-full object-contain block ${className ?? ''}`}
      />
    );
  }

  // Exact square-pixel display width/height for 'full' mode (no distortion!)
  const displayH = Math.round(BASE_H * DISPLAY_SCALE * size);
  const displayW = Math.round((displayH * spec.canvasW) / spec.canvasH);

  return (
    <canvas
      ref={canvasRef}
      width={spec.canvasW}
      height={spec.canvasH}
      style={{
        width: displayW,
        height: displayH,
        imageRendering: 'pixelated',
        transformOrigin: '50% 100%',
        willChange: animate ? 'transform' : undefined,
      }}
      className={className}
    />
  );
}

// ─── Exports ──────────────────────────────────────────────────────────────────
export const DEFAULT_CHARACTER: CharacterConfig = {
  gender: 'male',
  skinTone: 'medium_light',
  hairColor: 'black',
  hairStyle: 'short',
  eyeColor: 'dark',
  expression: 'classic',
};

export const SKIN_TONE_OPTIONS: { id: SkinTone; color: string; label: string }[] = [
  { id: 'light',        color: '#FDDBB4', label: 'Fair Light' },
  { id: 'medium_light', color: '#F1C27D', label: 'Warm Peach' },
  { id: 'medium',       color: '#C68642', label: 'Honey Gold' },
  { id: 'tan',          color: '#A0522D', label: 'Warm Tan' },
  { id: 'dark',         color: '#6B3A2A', label: 'Deep Bronze' },
];

export const HAIR_COLOR_OPTIONS: { id: HairColor; color: string; label: string }[] = [
  { id: 'black',      color: '#2A2118', label: 'Raven Black' },
  { id: 'brown',      color: '#7A4A2A', label: 'Chestnut' },
  { id: 'dark_brown', color: '#3D2010', label: 'Espresso' },
  { id: 'auburn',     color: '#922B0C', label: 'Auburn' },
  { id: 'blonde',     color: '#D4A820', label: 'Golden' },
  { id: 'gray',       color: '#888880', label: 'Silver' },
];

export const EYE_COLOR_OPTIONS: { id: EyeColor; color: string; label: string }[] = [
  { id: 'dark',    color: '#1A1208', label: 'Dark Obsidian' },
  { id: 'brown',   color: '#7A4A2A', label: 'Hazel Brown' },
  { id: 'blue',    color: '#2575FC', label: 'Mana Blue' },
  { id: 'emerald', color: '#2E8B57', label: 'Emerald' },
  { id: 'amber',   color: '#D48806', label: 'Amber Gold' },
  { id: 'violet',  color: '#8A2BE2', label: 'Arcane Violet' },
];

export const EXPRESSION_OPTIONS: { id: Expression; label: string; icon: string }[] = [
  { id: 'classic',  label: 'Classic',  icon: '🙂' },
  { id: 'cheerful', label: 'Cheerful', icon: '😄' },
  { id: 'focused',  label: 'Focused',  icon: '😠' },
  { id: 'cool',     label: 'Cool',     icon: '😎' },
];

export const MALE_HAIR_STYLES: { id: MaleHairStyle; label: string; icon: string }[] = [
  { id: 'short',  label: 'Short',  icon: '▪' },
  { id: 'swept',  label: 'Swept',  icon: '↗' },
  { id: 'spiky',  label: 'Spiky',  icon: '▲' },
  { id: 'curly',  label: 'Curly',  icon: '☁' },
  { id: 'wavy',   label: 'Wavy',   icon: '〰' },
];

export const FEMALE_HAIR_STYLES: { id: FemaleHairStyle; label: string; icon: string }[] = [
  { id: 'bob',      label: 'Bob',      icon: '◆' },
  { id: 'long',     label: 'Long',     icon: '▼' },
  { id: 'ponytail', label: 'Ponytail', icon: '◉' },
  { id: 'braids',   label: 'Braids',   icon: '⧉' },
  { id: 'pixie',    label: 'Pixie',    icon: '✦' },
];
