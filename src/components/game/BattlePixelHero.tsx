'use client';

import React, { useEffect, useRef } from 'react';
import type {
  CharacterConfig,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/components/character/PixelCharacter';

export type BattleHeroPose = 'idle' | 'run' | 'swing' | 'jump_attack' | 'quick_slice' | 'hurt' | 'cheer';

const SKIN: Record<SkinTone, { base: string; shadow: string; highlight: string }> = {
  light:        { base: '#FDDBB4', shadow: '#DCA87A', highlight: '#FEE9CC' },
  medium_light: { base: '#F1C27D', shadow: '#C4895A', highlight: '#F7D49A' },
  medium:       { base: '#C68642', shadow: '#9A5E2A', highlight: '#D8A060' },
  tan:          { base: '#A0522D', shadow: '#7A3818', highlight: '#BC6C40' },
  dark:         { base: '#6B3A2A', shadow: '#4A2212', highlight: '#824A36' },
};

const HAIR: Record<HairColor, { base: string; shadow: string; highlight: string }> = {
  black:      { base: '#241C24', shadow: '#120D14', highlight: '#423646' },
  brown:      { base: '#7A4A2A', shadow: '#4E2C0E', highlight: '#A86842' },
  dark_brown: { base: '#3D2010', shadow: '#241208', highlight: '#5C321C' },
  auburn:     { base: '#9A2E10', shadow: '#6B1A06', highlight: '#C84418' },
  blonde:     { base: '#E2B426', shadow: '#A87C14', highlight: '#F9DC60' },
  gray:       { base: '#9498A0', shadow: '#5C6068', highlight: '#C2C6CE' },
};

const EYES: Record<EyeColor, { iris: string; shine: string }> = {
  dark:    { iris: '#16121A', shine: '#FFFFFF' },
  brown:   { iris: '#7A4A2A', shine: '#FDF6E2' },
  blue:    { iris: '#2575FC', shine: '#E1F5FE' },
  emerald: { iris: '#22C55E', shine: '#DCFCE7' },
  amber:   { iris: '#F59E0B', shine: '#FEF9C3' },
  violet:  { iris: '#A855F7', shine: '#F3E8FF' },
};

const U = {
  outline:      '#110D14',
  white_shirt:  '#F4F4F6',
  shirt_shadow: '#C8CCD4',
  olive:        '#7B7E3A',
  olive_hi:     '#9EA24E',
  olive_shade:  '#525424',
  belt:         '#3A3218',
  buckle:       '#EAB308',
  shoe:         '#18181B',
  shoe_hi:      '#3F3F46',
  lanyard:      '#16A34A',
  id_card:      '#FDE047',
  blade_dark:   '#0F172A',
  blade_mid:    '#CBD5E1',
  blade_hi:     '#F8FAFC',
  blade_rune:   '#38BDF8',
  hilt:         '#78350F',
  guard:        '#FBBF24',
};

const CW = 56;
const CH = 52;

type Ctx = CanvasRenderingContext2D;
function F(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawSwordInHand(
  ctx: Ctx,
  hx: number,
  hy: number,
  angle: 'ready' | 'up' | 'forward' | 'down' | 'back'
) {
  // Hand gripping hilt
  if (angle === 'ready') {
    // Diagonal battle-ready blade held up-right from right hand
    F(ctx, hx - 2, hy + 1, 2, 2, U.hilt);
    F(ctx, hx - 1, hy - 1, 4, 2, U.guard);
    for (let i = 0; i < 14; i++) {
      const bx = hx + 2 + i;
      const by = hy - 2 - i;
      F(ctx, bx - 1, by - 1, 4, 4, U.blade_dark);
      F(ctx, bx, by, 2, 2, i % 3 === 0 ? U.blade_rune : U.blade_hi);
      F(ctx, bx + 1, by + 1, 1, 1, U.blade_mid);
    }
  } else if (angle === 'up') {
    // Raised overhead for heavy swing / jump attack
    F(ctx, hx, hy + 1, 2, 3, U.hilt);
    F(ctx, hx - 2, hy - 1, 6, 2, U.guard);
    for (let i = 0; i < 15; i++) {
      const bx = hx - 1 - Math.floor(i * 0.35);
      const by = hy - 3 - i;
      F(ctx, bx - 1, by - 1, 5, 3, U.blade_dark);
      F(ctx, bx, by, 3, 2, i % 2 === 0 ? U.blade_hi : U.blade_rune);
    }
  } else if (angle === 'forward') {
    // Horizontal lunging quick-slice thrust
    F(ctx, hx - 3, hy, 3, 2, U.hilt);
    F(ctx, hx, hy - 2, 2, 6, U.guard);
    for (let i = 0; i < 16; i++) {
      const bx = hx + 2 + i;
      const by = hy - 1;
      F(ctx, bx, by - 1, 2, 5, U.blade_dark);
      F(ctx, bx, by, 2, 2, U.blade_hi);
      F(ctx, bx, by + 2, 2, 1, U.blade_rune);
    }
  } else if (angle === 'down') {
    // Cleaving downward follow-through
    F(ctx, hx - 2, hy - 2, 2, 2, U.hilt);
    F(ctx, hx - 1, hy, 4, 2, U.guard);
    for (let i = 0; i < 14; i++) {
      const bx = hx + 2 + i;
      const by = hy + 1 + Math.floor(i * 0.7);
      F(ctx, bx - 1, by - 1, 4, 4, U.blade_dark);
      F(ctx, bx, by, 2, 2, i % 2 === 0 ? U.blade_rune : U.blade_hi);
    }
  } else {
    // Trailing behind while sprinting
    F(ctx, hx, hy, 2, 2, U.hilt);
    F(ctx, hx - 2, hy - 1, 3, 3, U.guard);
    for (let i = 0; i < 12; i++) {
      const bx = hx - 3 - i;
      const by = hy - 1 - Math.floor(i * 0.45);
      F(ctx, bx - 1, by - 1, 3, 3, U.blade_dark);
      F(ctx, bx, by, 2, 2, i % 3 === 0 ? U.blade_rune : U.blade_mid);
    }
  }
}

function drawCombatHero(
  ctx: Ctx,
  config: CharacterConfig,
  pose: BattleHeroPose,
  frame: number
) {
  ctx.clearRect(0, 0, CW, CH);
  const sk = SKIN[config.skinTone] || SKIN.light;
  const hr = HAIR[config.hairColor] || HAIR.black;
  const eye = EYES[config.eyeColor || 'dark'] || EYES.dark;
  const isFemale = config.gender === 'female';

  // Subtle combat breathing bob (1px on frame 1)
  const bob = pose === 'idle' ? (frame % 2 === 0 ? 0 : 1) : pose === 'run' ? (frame % 2 === 0 ? -1 : 1) : 0;
  const leanX = pose === 'run' || pose === 'quick_slice' ? 3 : pose === 'hurt' ? -3 : pose === 'swing' ? 2 : 0;
  const ox = 15 + leanX; // torso origin x (facing right!)
  const oy = 16 + bob;   // torso origin y

  // ── GROUND SHADOW ──────────────────────────────────────────────────────────
  if (pose !== 'jump_attack') {
    F(ctx, 10, 48, 22, 3, 'rgba(0,0,0,0.45)');
  }

  // ── FLOWING BACK HAIR (for long/ponytail/braids/wavy styles) ───────────────
  const hairWave = frame % 2 === 0 ? 0 : 1;
  if (config.hairStyle === 'long' || config.hairStyle === 'ponytail' || config.hairStyle === 'braids' || config.hairStyle === 'wavy') {
    F(ctx, ox - 7 - hairWave, oy - 6, 7, 16, U.outline);
    F(ctx, ox - 6 - hairWave, oy - 5, 5, 14, hr.shadow);
    F(ctx, ox - 5 - hairWave, oy - 4, 3, 10, hr.base);
  }

  // ── BACK ARM (Left Guard Arm, facing forward-right) ────────────────────────
  const backArmY = pose === 'swing' || pose === 'jump_attack' ? oy + 3 : oy + 6;
  F(ctx, ox + 7, backArmY, 7, 5, U.outline);
  F(ctx, ox + 8, backArmY + 1, 5, 3, U.shirt_shadow);
  F(ctx, ox + 12, backArmY + 1, 3, 3, sk.shadow); // clenched guard fist

  // ── LEGS IN DYNAMIC SIDE-VIEW COMBAT STANCE (Knees bent, wide fighter base) ─
  if (pose === 'run') {
    const stride = frame % 2 === 0 ? 4 : -4;
    // Back leg
    F(ctx, ox - 2 - stride, oy + 18, 6, 11, U.outline);
    F(ctx, ox - 1 - stride, oy + 19, 4, 8, U.olive_shade);
    F(ctx, ox - 1 - stride, oy + 26, 6, 3, U.shoe);
    // Front leg
    F(ctx, ox + 5 + stride, oy + 18, 6, 11, U.outline);
    F(ctx, ox + 6 + stride, oy + 19, 4, 8, U.olive);
    F(ctx, ox + 6 + stride, oy + 26, 6, 3, U.shoe);
  } else if (pose === 'jump_attack') {
    // Mid-air tucked combat knees
    F(ctx, ox - 1, oy + 17, 6, 9, U.outline);
    F(ctx, ox, oy + 18, 4, 6, U.olive_shade);
    F(ctx, ox, oy + 23, 5, 3, U.shoe);
    F(ctx, ox + 6, oy + 15, 6, 9, U.outline);
    F(ctx, ox + 7, oy + 16, 4, 6, U.olive);
    F(ctx, ox + 8, oy + 21, 5, 3, U.shoe);
  } else {
    // Wide athletic combat stance (back leg planted left, front knee bent forward-right)
    // Back leg
    F(ctx, ox - 3, oy + 18, 6, 13, U.outline);
    F(ctx, ox - 2, oy + 19, 4, 9, isFemale ? sk.shadow : U.olive_shade);
    F(ctx, ox - 2, oy + 28, 7, 3, U.shoe);
    F(ctx, ox - 1, oy + 28, 3, 1, U.shoe_hi);
    // Front bent leg
    F(ctx, ox + 6, oy + 18, 7, 13, U.outline);
    F(ctx, ox + 7, oy + 19, 5, 9, isFemale ? sk.base : U.olive);
    F(ctx, ox + 7, oy + 19, 2, 7, isFemale ? sk.highlight : U.olive_hi);
    F(ctx, ox + 7, oy + 28, 8, 3, U.shoe);
    F(ctx, ox + 9, oy + 28, 3, 1, U.shoe_hi);
  }

  // ── TORSO (PLMun White Collared Uniform + Olive Skirt/Pants + Green Lanyard) ─
  F(ctx, ox - 2, oy + 3, 14, 17, U.outline);
  // White PLMun shirt with 3-tone shading
  F(ctx, ox - 1, oy + 4, 12, 11, U.white_shirt);
  F(ctx, ox - 1, oy + 4, 4, 11, U.shirt_shadow);
  // Green PLMun ID lanyard + golden badge
  F(ctx, ox + 4, oy + 5, 2, 6, U.lanyard);
  F(ctx, ox + 4, oy + 11, 3, 3, U.id_card);
  // Belt + Waist / Skirt
  F(ctx, ox - 1, oy + 15, 12, 2, U.belt);
  F(ctx, ox + 5, oy + 15, 3, 2, U.buckle);
  if (isFemale) {
    F(ctx, ox - 3, oy + 17, 16, 6, U.outline);
    F(ctx, ox - 2, oy + 17, 14, 5, U.olive);
    F(ctx, ox - 2, oy + 17, 4, 5, U.olive_shade);
    F(ctx, ox + 6, oy + 17, 4, 4, U.olive_hi);
  } else {
    F(ctx, ox - 1, oy + 17, 12, 4, U.olive);
    F(ctx, ox - 1, oy + 17, 4, 4, U.olive_shade);
  }

  // ── HEAD (Anime 3/4 Side-Facing Profile with Sharp Expressive Eyes) ────────
  const hx = ox - 1;
  const hy = oy - 12;
  // Dark pixel outline around head
  F(ctx, hx - 1, hy - 1, 15, 16, U.outline);
  // Face base & directional highlight/shadow
  F(ctx, hx, hy + 2, 13, 12, sk.base);
  F(ctx, hx, hy + 2, 3, 12, sk.shadow);
  F(ctx, hx + 9, hy + 4, 3, 7, sk.highlight);

  // Expressive side-facing anime eyes (looking right at enemy!)
  // Back eye (left)
  F(ctx, hx + 4, hy + 6, 3, 4, U.outline);
  F(ctx, hx + 5, hy + 7, 2, 3, eye.iris);
  F(ctx, hx + 5, hy + 7, 1, 1, eye.shine);
  // Front eye (right)
  F(ctx, hx + 9, hy + 6, 3, 4, U.outline);
  F(ctx, hx + 10, hy + 7, 2, 3, eye.iris);
  F(ctx, hx + 10, hy + 7, 1, 1, eye.shine);

  // Determined anime brow & mouth
  F(ctx, hx + 4, hy + 5, 3, 1, hr.shadow);
  F(ctx, hx + 9, hy + 5, 3, 1, hr.shadow);
  if (pose === 'swing' || pose === 'jump_attack' || pose === 'quick_slice') {
    F(ctx, hx + 8, hy + 11, 3, 2, '#991b1b'); // battle shout!
  } else if (pose === 'hurt') {
    F(ctx, hx + 8, hy + 11, 3, 1, '#991b1b');
  } else {
    F(ctx, hx + 8, hy + 11, 3, 1, '#7c2d12'); // determined smirk
  }

  // ── HAIR CROWN & ANIME BANGS (Preserves Student's Hair Color & Style) ──────
  F(ctx, hx - 2, hy - 3, 16, 6, U.outline);
  F(ctx, hx - 1, hy - 2, 14, 5, hr.base);
  F(ctx, hx - 1, hy - 2, 5, 5, hr.shadow);
  F(ctx, hx + 5, hy - 2, 5, 2, hr.highlight);
  // Spiky/swept anime front bangs framing eyes
  if (config.hairStyle === 'spiky' || config.hairStyle === 'curly') {
    F(ctx, hx + 1, hy - 5, 3, 3, hr.base);
    F(ctx, hx + 5, hy - 6, 4, 4, hr.highlight);
    F(ctx, hx + 10, hy - 4, 3, 3, hr.base);
  } else {
    F(ctx, hx + 2, hy + 2, 3, 3, hr.base);
    F(ctx, hx + 7, hy + 2, 4, 2, hr.highlight);
  }
  // Sideburn / temple strand
  F(ctx, hx - 1, hy + 3, 3, 8, hr.shadow);
  F(ctx, hx, hy + 3, 2, 6, hr.base);

  // ── FRONT SWORD ARM + LITERALLY GRIPPING THE ARCANE SYNTAX BLADE ───────────
  if (pose === 'swing') {
    const swingAngle = frame % 2 === 0 ? 'up' : 'down';
    const armX = ox + 4;
    const armY = swingAngle === 'up' ? oy + 1 : oy + 7;
    F(ctx, armX - 1, armY - 1, 7, 6, U.outline);
    F(ctx, armX, armY, 5, 4, U.white_shirt);
    F(ctx, armX + 4, armY, 3, 3, sk.base); // sword hand
    drawSwordInHand(ctx, armX + 5, armY, swingAngle);
  } else if (pose === 'jump_attack') {
    const armX = ox + 5;
    const armY = oy + 1;
    F(ctx, armX - 1, armY - 1, 7, 5, U.outline);
    F(ctx, armX, armY, 5, 3, U.white_shirt);
    F(ctx, armX + 4, armY, 3, 3, sk.base);
    drawSwordInHand(ctx, armX + 5, armY, 'up');
  } else if (pose === 'quick_slice') {
    const armX = ox + 6;
    const armY = oy + 6;
    F(ctx, armX - 1, armY - 1, 8, 5, U.outline);
    F(ctx, armX, armY, 6, 3, U.white_shirt);
    F(ctx, armX + 5, armY, 3, 3, sk.base);
    drawSwordInHand(ctx, armX + 7, armY, 'forward');
  } else if (pose === 'run') {
    const armX = ox - 2;
    const armY = oy + 7;
    F(ctx, armX - 1, armY - 1, 6, 5, U.outline);
    F(ctx, armX, armY, 4, 3, U.white_shirt);
    F(ctx, armX - 1, armY + 1, 3, 3, sk.base);
    drawSwordInHand(ctx, armX - 1, armY + 1, 'back');
  } else {
    // Combat Ready Idle: right arm bent forward-right, gripping Syntax Blade at ready angle!
    const armX = ox + 2;
    const armY = oy + 7 + (frame % 2 === 0 ? 0 : 1);
    F(ctx, armX - 1, armY - 1, 8, 6, U.outline);
    F(ctx, armX, armY, 6, 4, U.white_shirt);
    F(ctx, armX, armY + 2, 5, 2, U.shirt_shadow);
    F(ctx, armX + 5, armY, 3, 3, sk.base); // right hand wrapped on hilt
    drawSwordInHand(ctx, armX + 6, armY, 'ready');
  }
}

export function BattlePixelHero({
  config,
  pose = 'idle',
  scale = 2.6,
  className = '',
}: {
  config: CharacterConfig;
  pose?: BattleHeroPose;
  scale?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      drawCombatHero(ctx, config, pose, frame);
    };

    draw();
    const speedMs = pose === 'run' ? 160 : pose === 'swing' ? 190 : 480;
    const timer = window.setInterval(() => {
      frame = (frame + 1) % 2;
      draw();
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [config, pose]);

  return (
    <canvas
      ref={canvasRef}
      width={CW}
      height={CH}
      className={className}
      style={{
        width: `${Math.round(CW * scale)}px`,
        height: `${Math.round(CH * scale)}px`,
        imageRendering: 'pixelated',
      }}
      aria-label="Student combat avatar"
    />
  );
}
