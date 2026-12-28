'use client';

import React, { useEffect, useRef } from 'react';
import {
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

export interface CharacterConfig {
  gender: Gender;
  skinTone: SkinTone;
  hairColor: HairColor;
  hairStyle: MaleHairStyle | FemaleHairStyle;
  eyeColor?: EyeColor;
  expression?: Expression;
}

// Preserved display scaling constants so Wardrobe, Dashboard, Navbar & HUD keep exact sizes
const BASE_W = 32;
const BASE_H = 58;
export const DISPLAY_SCALE = 8; // 1 logical unit = 8 CSS px (default size=1 -> 256x464px)

// High-density 16-bit internal canvas matching exact 32:58 aspect ratio
const CANVAS_W = 76;
const CANVAS_H = 138;

// ─── React Component ──────────────────────────────────────────────────────────
interface PixelCharacterProps {
  config: CharacterConfig;
  size?: number; // display size multiplier (default 1 = 256×464px display)
  className?: string;
  animate?: boolean; // idle breathing bob animation
}

export function PixelCharacter({
  config,
  size = 1,
  className,
  animate = false,
}: PixelCharacterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const tickRef = useRef(0);

  useEffect(() => {
    preloadCharacterSprites(config);
  }, [config]);

  useEffect(() => {
    const draw = (bobY = 0) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.imageSmoothingEnabled = false;

      const pose = config.expression === 'cheerful' ? 'cheer' : 'idle';
      const sprite = getCompositeCharacterCanvas(config, pose);
      if (!sprite) return;

      // Center the 128x128 16-bit sprite cleanly inside the 76x138 portrait/full-body box
      const drawW = 134;
      const drawH = 134;
      const dx = Math.round((CANVAS_W - drawW) / 2);
      const dy = Math.round(CANVAS_H - drawH - 2 + bobY);

      ctx.drawImage(sprite, dx, dy, drawW, drawH);

      // Subtle expression overlays for 'cool' (pixel shades) & 'focused' (determined brow glint)
      if (config.expression === 'cool') {
        const sx = dx + 60;
        const sy = dy + 35;
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(sx, sy, 20, 6);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(sx + 2, sy + 1, 5, 2);
        ctx.fillRect(sx + 12, sy + 1, 5, 2);
      }
    };

    draw(0);
    const unsub = subscribeCharacterSpritesLoaded(() => draw(0));

    if (!animate) {
      return () => unsub();
    }

    const tick = () => {
      tickRef.current += 0.05;
      const bob = Math.round(Math.sin(tickRef.current) * 1.8);
      draw(bob);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);

    return () => {
      unsub();
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [animate, config]);

  const displayW = BASE_W * DISPLAY_SCALE * size;
  const displayH = BASE_H * DISPLAY_SCALE * size;

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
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
