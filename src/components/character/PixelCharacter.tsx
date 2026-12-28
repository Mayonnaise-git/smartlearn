'use client';

import React, { useEffect, useRef } from 'react';
import {
  CHARACTER_SPRITE_SIZE,
  getCompositeCharacterCanvas,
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

// Crisp internal canvas dimensions per framing variant (zero non-square stretching!)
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
  // Full body grounded flush at bottom, 1:1 square pixel ratio
  full: {
    canvasW: 112,
    canvasH: 152,
    srcX: 24,
    srcY: 6,
    srcW: 112,
    srcH: 152,
  },
  // Compact HUD portrait: centered head, hair, eyes, collar & ID lanyard
  portrait: {
    canvasW: 96,
    canvasH: 76,
    srcX: 32,
    srcY: 10,
    srcW: 96,
    srcH: 76,
  },
  // RPG Adventurer Card bust: head + shoulders + PLMUN polo/blouse & ID card
  bust: {
    canvasW: 96,
    canvasH: 108,
    srcX: 32,
    srcY: 10,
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
  animate?: boolean; // grounded smooth jelly squash-and-stretch breathing (no upward swaying!)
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
  }, [config]);

  useEffect(() => {
    if (prevKeyRef.current && prevKeyRef.current !== configKey) {
      popStartRef.current = performance.now();
    }
    prevKeyRef.current = configKey;
  }, [configKey]);

  useEffect(() => {
    startRef.current = performance.now();

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, spec.canvasW, spec.canvasH);
      ctx.imageSmoothingEnabled = false;

      // Always keep the crisp neutral standing pose in UI/Wardrobe/HUD;
      // all 4 expressions (classic/cheerful/focused/cool) are rendered directly on the face!
      const sprite = getCompositeCharacterCanvas(config, 'idle');
      if (!sprite) return;

      const t = (now - startRef.current) / 1000;

      // Grounded volume-preserving "jelly" breathing — feet stay 100% planted (ZERO upward sway!)
      let scaleX = 1;
      let scaleY = 1;
      if (animate) {
        const breath = Math.sin(t * 2.4);
        const amp = variant === 'full' ? 0.022 : 0.015;
        scaleY = 1 + breath * amp;
        scaleX = 1 - breath * amp * 0.82;
      }

      // Soft elastic jelly pop when customization options change
      if (popStartRef.current > 0) {
        const dtPop = (now - popStartRef.current) / 1000;
        if (dtPop >= 0 && dtPop < 0.45) {
          const decay = Math.exp(-dtPop * 7.5);
          const wave = Math.sin(dtPop * 26) * 0.085 * decay;
          scaleY += wave;
          scaleX -= wave * 0.85;
        }
      }

      // Anchor strictly at bottom-center so the feet/shoulders NEVER float upward!
      const anchorX = spec.canvasW / 2;
      const anchorY = spec.canvasH;

      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(
        sprite,
        spec.srcX,
        spec.srcY,
        Math.min(spec.srcW, CHARACTER_SPRITE_SIZE - spec.srcX),
        Math.min(spec.srcH, CHARACTER_SPRITE_SIZE - spec.srcY),
        -spec.canvasW / 2,
        -spec.canvasH,
        spec.canvasW,
        spec.canvasH
      );
      ctx.restore();
    };

    draw(performance.now());
    const unsub = subscribeCharacterSpritesLoaded(() => draw(performance.now()));

    if (!animate) {
      return () => unsub();
    }

    const tick = (now: number) => {
      draw(now);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);

    return () => {
      unsub();
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [animate, config, spec, variant]);

  // For 'portrait' and 'bust', fill the parent frame cleanly; for 'full', preserve exact size scaling
  if (variant === 'portrait' || variant === 'bust') {
    return (
      <canvas
        ref={canvasRef}
        width={spec.canvasW}
        height={spec.canvasH}
        style={{
          imageRendering: 'pixelated',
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
