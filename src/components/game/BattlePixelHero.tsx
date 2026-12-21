'use client';

import React, { useEffect, useRef } from 'react';
import type {
  CharacterConfig,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/components/character/PixelCharacter';

export type BattleHeroPose =
  | 'idle'
  | 'casual'
  | 'run'
  | 'swing'
  | 'jump_attack'
  | 'quick_slice'
  | 'hurt'
  | 'shocked'
  | 'cheer';

const SKIN: Record<SkinTone, { base: string; shadow: string; highlight: string }> = {
  light:        { base: '#FDDBB4', shadow: '#DCA87A', highlight: '#FEE9CC' },
  medium_light: { base: '#F1C27D', shadow: '#C4895A', highlight: '#F7D49A' },
  medium:       { base: '#C68642', shadow: '#9A5E2A', highlight: '#D8A060' },
  tan:          { base: '#A0522D', shadow: '#7A3818', highlight: '#BC6C40' },
  dark:         { base: '#6B3A2A', shadow: '#4A2212', highlight: '#824A36' },
};

const HAIR: Record<HairColor, { base: string; shadow: string; highlight: string }> = {
  black:      { base: '#2A2118', shadow: '#1A1208', highlight: '#3E3228' },
  brown:      { base: '#7A4A2A', shadow: '#4E2C0E', highlight: '#9A6040' },
  dark_brown: { base: '#3D2010', shadow: '#261408', highlight: '#542C18' },
  auburn:     { base: '#922B0C', shadow: '#6B1A06', highlight: '#BA3C14' },
  blonde:     { base: '#D4A820', shadow: '#A07818', highlight: '#ECC840' },
  gray:       { base: '#888880', shadow: '#555548', highlight: '#AAAAAA' },
};

const EYES: Record<EyeColor, { iris: string; shine: string }> = {
  dark:    { iris: '#1A1208', shine: '#FFFFFF' },
  brown:   { iris: '#7A4A2A', shine: '#FDF6E2' },
  blue:    { iris: '#2575FC', shine: '#E1F5FE' },
  emerald: { iris: '#2E8B57', shine: '#E8F5E9' },
  amber:   { iris: '#D48806', shine: '#FFFBE6' },
  violet:  { iris: '#8A2BE2', shine: '#F9F0FF' },
};

const CW = 58;
const CH = 50;

class PixelBuffer {
  grid: (string | null)[][];
  constructor(public w: number, public h: number) {
    this.grid = Array.from({ length: h }, () => Array<string | null>(w).fill(null));
  }
  set(x: number, y: number, color: string) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < this.w && iy >= 0 && iy < this.h) {
      this.grid[iy][ix] = color;
    }
  }
  rect(x: number, y: number, w: number, h: number, color: string) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, color);
      }
    }
  }
  /** Draws a clean pixel line (for diagonal anime limbs, hair spikes, and sleek sword blades) */
  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1) {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    while (true) {
      this.rect(cx, cy, thickness, thickness, color);
      if (cx === ex && cy === ey) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }
  /** Renders the pixel buffer with an automatic crisp 1-pixel dark anime outline */
  renderTo(ctx: CanvasRenderingContext2D, outlineColor = '#0E0A14') {
    // 1) Crisp 1px 4-neighbor outline pass
    ctx.fillStyle = outlineColor;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.grid[y][x] !== null) continue;
        const touches =
          (y > 0 && this.grid[y - 1][x] !== null) ||
          (y < this.h - 1 && this.grid[y + 1][x] !== null) ||
          (x > 0 && this.grid[y][x - 1] !== null) ||
          (x < this.w - 1 && this.grid[y][x + 1] !== null);
        if (touches) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    // 2) Colored pixel clusters on top
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

function drawSleekAnimeSword(
  buf: PixelBuffer,
  hx: number,
  hy: number,
  angle: 'ready' | 'up' | 'forward' | 'down' | 'back'
) {
  const hilt = '#78350F';
  const guard = '#FBBF24';
  const guardHi = '#FEF08A';
  const steelHi = '#F8FAFC';
  const steelMid = '#CBD5E1';
  const steelShade = '#64748B';
  const runeCyan = '#38BDF8';

  if (angle === 'ready') {
    // Sleek anime katana/longsword held diagonally forward-up from right fist
    buf.line(hx - 2, hy + 2, hx, hy, hilt, 1);
    buf.line(hx - 1, hy - 2, hx + 2, hy + 1, guard, 1);
    buf.set(hx, hy - 1, guardHi);
    // Razor-sharp gleaming 2px blade with cyan edge glow
    buf.line(hx + 2, hy - 1, hx + 16, hy - 15, steelShade, 1);
    buf.line(hx + 1, hy - 2, hx + 15, hy - 16, steelHi, 1);
    buf.line(hx + 2, hy - 2, hx + 14, hy - 14, steelMid, 1);
    // Arcane cyan rune gleam along blade spine
    buf.set(hx + 5, hy - 5, runeCyan);
    buf.set(hx + 9, hy - 9, runeCyan);
    buf.set(hx + 13, hy - 13, runeCyan);
    buf.set(hx + 16, hy - 16, '#FFFFFF');
  } else if (angle === 'up') {
    // Raised high overhead for Heavy Swing / Jump Attack
    buf.line(hx, hy + 2, hx, hy, hilt, 1);
    buf.line(hx - 2, hy - 1, hx + 2, hy - 1, guard, 1);
    buf.line(hx, hy - 2, hx - 5, hy - 18, steelShade, 1);
    buf.line(hx - 1, hy - 2, hx - 6, hy - 18, steelHi, 1);
    buf.set(hx - 2, hy - 7, runeCyan);
    buf.set(hx - 4, hy - 13, runeCyan);
  } else if (angle === 'forward') {
    // Horizontal high-speed Quick Slice thrust
    buf.line(hx - 3, hy, hx - 1, hy, hilt, 1);
    buf.line(hx, hy - 2, hx, hy + 2, guard, 1);
    buf.line(hx + 1, hy, hx + 18, hy, steelHi, 1);
    buf.line(hx + 1, hy + 1, hx + 17, hy + 1, runeCyan, 1);
    buf.set(hx + 18, hy, '#FFFFFF');
  } else if (angle === 'down') {
    // Cleaving downward arc follow-through
    buf.line(hx - 2, hy - 2, hx, hy, hilt, 1);
    buf.line(hx + 1, hy - 2, hx - 2, hy + 1, guard, 1);
    buf.line(hx + 1, hy + 1, hx + 15, hy + 13, steelHi, 1);
    buf.line(hx, hy + 2, hx + 14, hy + 14, runeCyan, 1);
  } else {
    // Trailing behind while sprinting
    buf.line(hx + 1, hy + 1, hx - 1, hy, hilt, 1);
    buf.line(hx - 2, hy - 1, hx - 1, hy + 2, guard, 1);
    buf.line(hx - 3, hy - 1, hx - 15, hy - 8, steelHi, 1);
    buf.line(hx - 3, hy, hx - 14, hy - 7, runeCyan, 1);
  }
}

function drawAnimeCombatHero(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  pose: BattleHeroPose,
  frame: number,
  hasSword: boolean,
  damageLevel: 0 | 1 | 2 | 3 = 0
) {
  ctx.clearRect(0, 0, CW, CH);

  const sk = SKIN[config.skinTone] || SKIN.light;
  const hr = HAIR[config.hairColor] || HAIR.blonde;
  const eye = EYES[config.eyeColor || 'blue'] || EYES.blue;
  const isFemale = config.gender === 'female';

  // Official PLMun uniform colors with crisp 3-tone anime shading
  const shirtHi = '#FFFFFF';
  const shirtMid = '#E8ECF2';
  const shirtShade = '#BCC4D0';
  const oliveHi = '#9DA152';
  const oliveMid = '#777B38';
  const oliveShade = '#4D5022';
  const lanyardGreen = '#16A34A';
  const idGold = '#FACC15';
  const beltDark = '#2E2616';
  const shoeMain = '#1C1B22';
  const shoeHi = '#484654';

  // Smooth breathing bob
  const bob = pose === 'idle' || pose === 'casual' ? (frame % 2 === 0 ? 0 : 1) : 0;
  const leanX = pose === 'run' || pose === 'quick_slice' ? 2 : pose === 'hurt' ? -2 : 0;
  const cx = 21 + leanX; // center torso X
  const cy = 22 + bob;   // shoulder Y

  // Ground shadow directly beneath feet
  if (pose !== 'jump_attack') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    if (pose === 'casual') {
      ctx.fillRect(14, 45, 16, 3);
      ctx.fillRect(16, 44, 12, 1);
    } else {
      ctx.fillRect(10, 45, 25, 3);
      ctx.fillRect(12, 44, 21, 1);
    }
  }

  const buf = new PixelBuffer(CW, CH);

  // ── 1. BACK HAIR LAYER (Faithfully synced to the student's chosen hairstyle!) ──
  const sway = frame % 2 === 0 ? 0 : 1;
  const style = config.hairStyle;
  if (style === 'long') {
    // Full flowing long hair cascading down past the back & shoulders
    buf.line(cx - 4, cy - 10, cx - 10 - sway, cy + 8, hr.shadow, 4);
    buf.line(cx - 3, cy - 9, cx - 8 - sway, cy + 7, hr.base, 3);
    buf.line(cx - 4, cy - 6, cx - 7 - sway, cy + 4, hr.highlight, 1);
  } else if (style === 'ponytail') {
    // High tied ponytail swinging behind head with hairband
    buf.rect(cx - 6, cy - 9, 2, 3, '#DC2626');
    buf.line(cx - 7, cy - 8, cx - 13 - sway, cy + 3, hr.shadow, 3);
    buf.line(cx - 7, cy - 9, cx - 12 - sway, cy + 1, hr.base, 2);
    buf.line(cx - 8, cy - 8, cx - 11 - sway, cy - 2, hr.highlight, 1);
  } else if (style === 'braids') {
    // Segmented braided tail draping neatly down the back with crimson tie
    buf.rect(cx - 7, cy - 6, 3, 3, hr.shadow);
    buf.rect(cx - 8, cy - 3, 3, 3, hr.base);
    buf.rect(cx - 7, cy, 3, 3, hr.shadow);
    buf.rect(cx - 8, cy + 3, 3, 3, hr.base);
    buf.rect(cx - 7, cy + 6, 2, 2, '#DC2626');
    buf.rect(cx - 7, cy + 8, 2, 2, hr.highlight);
  } else if (style === 'wavy') {
    // Soft flowing wavy locks past the neck
    buf.line(cx - 5, cy - 8, cx - 9 - sway, cy + 2, hr.shadow, 3);
    buf.line(cx - 4, cy - 7, cx - 8 - sway, cy + 1, hr.base, 2);
  } else if (style === 'bob') {
    // Smooth chin-length bob curve behind ear
    buf.rect(cx - 7, cy - 8, 4, 8, hr.shadow);
    buf.rect(cx - 6, cy - 7, 3, 6, hr.base);
  }

  // ── 2. WIDE DIAGONAL ANIME FIGHTER LEGS (A-Stance just like the reference!) ─
  if (pose === 'run') {
    const stride = frame % 2 === 0 ? 5 : -5;
    // Back leg
    buf.line(cx - 2, cy + 11, cx - 6 - stride, cy + 20, oliveShade, 3);
    buf.rect(cx - 7 - stride, cy + 21, 5, 2, shoeMain);
    // Front leg
    buf.line(cx + 2, cy + 11, cx + 6 + stride, cy + 20, oliveMid, 3);
    buf.rect(cx + 6 + stride, cy + 21, 5, 2, shoeMain);
  } else if (pose === 'jump_attack') {
    // Mid-air tucked anime jump knees
    buf.line(cx - 2, cy + 10, cx - 6, cy + 17, oliveShade, 3);
    buf.rect(cx - 7, cy + 17, 4, 2, shoeMain);
    buf.line(cx + 3, cy + 10, cx + 8, cy + 15, oliveMid, 3);
    buf.rect(cx + 8, cy + 15, 5, 2, shoeMain);
  } else if (pose === 'casual') {
    // Relaxed, non-intimidating upright standing posture (for friendly NPC encounters)
    buf.rect(cx - 3, cy + 12, 3, 9, isFemale ? sk.shadow : oliveShade);
    buf.rect(cx - 2, cy + 12, 1, 9, isFemale ? sk.base : oliveMid);
    buf.rect(cx - 3, cy + 21, 5, 2, shoeMain);
    buf.rect(cx - 2, cy + 21, 2, 1, shoeHi);

    buf.rect(cx + 2, cy + 12, 3, 9, isFemale ? sk.base : oliveMid);
    buf.rect(cx + 4, cy + 12, 1, 9, isFemale ? sk.highlight : oliveHi);
    buf.rect(cx + 2, cy + 21, 5, 2, shoeMain);
    buf.rect(cx + 4, cy + 21, 2, 1, shoeHi);
  } else {
    // Wide athletic diagonal fighter stance!
    // Back-left planted leg (angled cleanly back-left)
    buf.line(cx - 2, cy + 11, cx - 8, cy + 20, isFemale ? sk.shadow : oliveShade, 3);
    buf.line(cx - 1, cy + 11, cx - 6, cy + 19, isFemale ? sk.base : oliveMid, 1);
    buf.rect(cx - 10, cy + 21, 6, 2, shoeMain);
    buf.rect(cx - 9, cy + 21, 2, 1, shoeHi);

    // Front-right bent knee leg (angled forward-right)
    buf.line(cx + 2, cy + 11, cx + 7, cy + 16, isFemale ? sk.base : oliveMid, 3);
    buf.line(cx + 7, cy + 16, cx + 9, cy + 21, isFemale ? sk.base : oliveMid, 3);
    buf.line(cx + 3, cy + 11, cx + 8, cy + 16, isFemale ? sk.highlight : oliveHi, 1);
    buf.rect(cx + 9, cy + 21, 6, 2, shoeMain);
    buf.rect(cx + 11, cy + 21, 2, 1, shoeHi);
  }

  // ── 3. BACK ARM (Left arm in guard/balance or relaxed casual pose) ─────────
  if (pose === 'casual') {
    buf.rect(cx - 6, cy + 2, 2, 8, shirtShade);
    buf.rect(cx - 6, cy + 10, 2, 2, sk.shadow);
  } else if (pose === 'idle' || pose === 'cheer') {
    buf.line(cx - 4, cy + 2, cx - 7, cy + 8, shirtShade, 2);
    buf.rect(cx - 8, cy + 8, 2, 2, sk.shadow);
  }

  // ── 4. SLIM ATHLETIC ANIME TORSO (PLMun White Uniform + Lanyard + Skirt/Belt)
  // Tailored white shirt with clean 3-tone shading & progressive battle damage!
  const isTorn = damageLevel >= 2;
  const isCriticalDamage = damageLevel >= 3;
  const effectiveShirtHi = isCriticalDamage ? '#D4CEC8' : isTorn ? '#E5E3DF' : shirtHi;
  const effectiveShirtMid = isCriticalDamage ? '#B4ABA4' : isTorn ? '#CFD3DA' : shirtMid;
  const effectiveShirtShade = isCriticalDamage ? '#7E726D' : shirtShade;

  buf.rect(cx - 4, cy, 10, 11, effectiveShirtMid);
  buf.rect(cx - 4, cy, 3, 11, effectiveShirtShade);
  buf.rect(cx + 1, cy + 1, 4, 9, effectiveShirtHi);
  // Crisp collar + V-neck + PLMun Official Ribbon (female) / Lanyard & ID (male)
  buf.rect(cx - 1, cy - 1, 5, 2, effectiveShirtHi);
  buf.set(cx + 2, cy, sk.shadow);
  if (isFemale) {
    // Official PLMun green chest bow ribbon
    buf.rect(cx, cy + 1, 4, 2, '#2D5A3C');
    buf.rect(cx + 1, cy + 1, 2, 1, '#3E8050');
    buf.rect(cx + 1, cy + 3, 2, 3, '#1A3828');
    buf.rect(cx + 1, cy + 6, 3, 3, idGold);
  } else {
    // PLMun Green Lanyard & Golden ID
    buf.line(cx, cy + 1, cx + 2, cy + 6, lanyardGreen, 1);
    buf.rect(cx + 1, cy + 6, 3, 3, idGold);
  }

  // Damage Level 2 (1 shield left): Visually torn clothes & dark battle scuffs!
  if (isTorn) {
    // Jagged torn rips in uniform exposing skin/dark shadows
    buf.set(cx - 3, cy + 3, '#3F3530');
    buf.set(cx - 2, cy + 4, sk.shadow);
    buf.set(cx + 3, cy + 2, '#4A3F3A');
    buf.set(cx + 4, cy + 8, '#3F3530');
    buf.set(cx - 3, cy + 8, '#4A3F3A');
  }

  // Damage Level 3 (FINAL LIFE — Shields Broken!): Heavily torn uniform + pixel blood stains & body scars!
  if (isCriticalDamage) {
    // Ripped shoulder/chest cloth exposing scratched skin + crimson blood streaks
    buf.rect(cx - 3, cy + 2, 2, 3, sk.shadow);
    buf.set(cx - 2, cy + 3, '#DC2626'); // blood on torn shoulder
    buf.rect(cx + 2, cy + 3, 3, 2, '#991B1B'); // crimson blood stain on shirt
    buf.set(cx + 3, cy + 4, '#EF4444');
    buf.set(cx + 1, cy + 8, '#B91C1C'); // blood streak near belt
    buf.set(cx + 4, cy + 7, '#DC2626');
    // Tattered jagged hem notches
    buf.set(cx - 4, cy + 9, '#1C1917');
    buf.set(cx + 5, cy + 9, '#1C1917');
  }

  // Belt + Buckle
  buf.rect(cx - 4, cy + 10, 10, 2, beltDark);
  buf.rect(cx + 2, cy + 10, 2, 2, idGold);
  // Pleated Olive Skirt (female) or Waist Flare (male)
  if (isFemale) {
    buf.rect(cx - 5, cy + 12, 12, 4, oliveMid);
    buf.rect(cx - 5, cy + 12, 4, 4, oliveShade);
    buf.rect(cx + 2, cy + 12, 4, 3, oliveHi);
    if (isTorn) {
      buf.set(cx - 4, cy + 15, '#1C1917');
      buf.set(cx + 4, cy + 15, '#1C1917');
    }
  } else {
    buf.rect(cx - 4, cy + 12, 10, 2, oliveMid);
    buf.rect(cx - 4, cy + 12, 3, 2, oliveShade);
  }
  // Leg/knee scrape & blood on critical damage
  if (isCriticalDamage) {
    buf.set(cx + 5, cy + 16, '#DC2626');
    buf.set(cx - 5, cy + 17, '#991B1B');
  }

  // ── 5. ANIME 3/4 SIDE-PROFILE HEAD (Sculpted Jaw, Chin, Sharp Eye!) ────────
  const hx = cx - 4;
  const hy = cy - 13;
  // Neck
  buf.rect(cx - 1, cy - 2, 4, 3, sk.shadow);
  // Sculpted 3/4 anime face (tapered chin on the right!)
  buf.rect(hx + 1, hy + 3, 10, 8, sk.base);
  buf.rect(hx + 2, hy + 11, 8, 2, sk.base); // jaw taper
  buf.rect(hx + 5, hy + 12, 4, 1, sk.highlight); // pointed anime chin
  buf.rect(hx + 1, hy + 4, 3, 8, sk.shadow); // back-left face shadow
  buf.rect(hx + 8, hy + 5, 3, 6, sk.highlight); // bright anime cheek/nose highlight
  // Ear
  buf.rect(hx, hy + 7, 2, 3, sk.shadow);
  buf.set(hx + 1, hy + 8, sk.base);

  // Fierce Anime 3/4 Profile Eye synced with student's chosen EyeColor & Expression!
  const expr = config.expression || 'classic';
  if (pose === 'shocked') {
    // Wide startled white anime eyes + tiny pinprick pupil + gasping mouth!
    buf.rect(hx + 7, hy + 5, 4, 4, '#FFFFFF');
    buf.set(hx + 9, hy + 7, '#0E0A14'); // tiny startled pupil
    buf.rect(hx + 7, hy + 4, 4, 1, '#110D14'); // raised shocked brow
    buf.rect(hx + 8, hy + 10, 3, 2, '#991B1B'); // open gasping mouth
    buf.set(hx + 9, hy + 11, '#FCA5A5');
  } else if (expr === 'cool') {
    // Sleek dark sunglasses + cool smirk matching Character Customization 'cool'
    buf.rect(hx + 6, hy + 6, 6, 3, '#111827');
    buf.set(hx + 7, hy + 6, '#38BDF8'); // lens shine
    buf.set(hx + 10, hy + 6, '#E2E8F0');
    buf.rect(hx + 8, hy + 11, 2, 1, '#8A4A30');
  } else {
    buf.rect(hx + 7, hy + 6, 4, 1, '#110D14'); // upper brow/lash
    if (expr === 'focused') {
      buf.set(hx + 7, hy + 5, '#110D14'); // sharp angled focused brow
    }
    buf.rect(hx + 8, hy + 7, 3, 2, '#FFFFFF'); // sclera
    buf.rect(hx + 9, hy + 7, 2, 2, eye.iris);  // chosen eyeColor iris!
    buf.set(hx + 9, hy + 7, eye.shine);        // bright anime eye glint
    if (expr === 'cheerful') {
      buf.set(hx + 7, hy + 9, '#FDA4AF'); // cheerful cheek blush
    }
    if (pose === 'swing' || pose === 'jump_attack' || pose === 'quick_slice') {
      buf.rect(hx + 8, hy + 11, 2, 1, '#991B1B');
    } else if (isCriticalDamage) {
      // Strained, weary expression on Final Survival Life
      buf.rect(hx + 8, hy + 11, 2, 1, '#7F1D1D');
    } else if (expr === 'cheerful') {
      buf.rect(hx + 8, hy + 11, 3, 1, '#9A3412');
    } else {
      buf.set(hx + 9, hy + 11, '#8A4A30');
    }
  }

  // Facial battle scars & blood on Damage Level 2 & 3!
  if (isTorn) {
    // Cheek scratch mark
    buf.set(hx + 5, hy + 9, '#9A3412');
    buf.set(hx + 6, hy + 10, '#7C2D12');
  }
  if (isCriticalDamage) {
    // Visible diagonal scar across cheek + crimson blood trickle from forehead & cheek!
    buf.set(hx + 5, hy + 8, '#7F1D1D');
    buf.set(hx + 6, hy + 9, '#DC2626');
    buf.set(hx + 7, hy + 10, '#991B1B');
    buf.set(hx + 8, hy + 4, '#DC2626'); // forehead cut
    buf.set(hx + 8, hy + 5, '#EF4444'); // blood droplet
  }

  // ── 6. CUSTOMIZED HAIR STYLE (All 10 PLMun customization styles faithfully rendered!) ──
  // Base crown volume
  buf.rect(hx, hy + 1, 11, 4, hr.base);
  buf.rect(hx + 2, hy, 8, 2, hr.highlight);

  if (style === 'spiky') {
    // Energetic spiky anime silhouette
    buf.line(hx + 1, hy + 1, hx - 5 - sway, hy - 1, hr.highlight, 2);
    buf.line(hx, hy + 3, hx - 6 - sway, hy + 3, hr.base, 2);
    buf.line(hx, hy + 6, hx - 4 - sway, hy + 7, hr.shadow, 2);
    buf.line(hx + 5, hy, hx + 9, hy - 3, hr.highlight, 2);
    buf.line(hx + 8, hy + 1, hx + 12, hy + 3, hr.base, 2);
    buf.line(hx + 3, hy + 4, hx + 2, hy + 10, hr.base, 2);
  } else if (style === 'curly') {
    // Rounded fluffy curly tufts on crown, back, and forehead
    buf.rect(hx - 2, hy, 4, 4, hr.base);
    buf.rect(hx + 1, hy - 2, 5, 3, hr.highlight);
    buf.rect(hx + 6, hy - 1, 5, 3, hr.base);
    buf.rect(hx - 3, hy + 3, 4, 5, hr.shadow);
    buf.rect(hx - 2, hy + 7, 3, 3, hr.base);
    buf.rect(hx + 8, hy + 2, 4, 3, hr.highlight);
  } else if (style === 'swept') {
    // Sleek side-swept fringe with tapered back
    buf.rect(hx - 2, hy + 2, 3, 6, hr.shadow);
    buf.line(hx + 3, hy, hx + 12, hy + 3, hr.highlight, 2);
    buf.line(hx + 5, hy + 2, hx + 12, hy + 5, hr.base, 2);
    buf.line(hx + 2, hy + 4, hx + 2, hy + 9, hr.base, 2);
  } else if (style === 'wavy') {
    // Soft wavy fringe & flowing side locks
    buf.rect(hx - 2, hy + 2, 3, 8, hr.base);
    buf.line(hx + 4, hy + 1, hx + 11, hy + 4, hr.highlight, 2);
    buf.line(hx + 2, hy + 4, hx + 1, hy + 11, hr.base, 2);
    buf.set(hx + 1, hy + 8, hr.highlight);
  } else if (style === 'bob') {
    // Neat smooth chin-length bob framing face
    buf.rect(hx - 2, hy + 2, 4, 10, hr.base);
    buf.rect(hx - 1, hy + 11, 4, 2, hr.shadow);
    buf.rect(hx + 3, hy + 3, 8, 2, hr.base);
    buf.rect(hx + 5, hy + 2, 5, 2, hr.highlight);
  } else if (style === 'long' || style === 'ponytail' || style === 'braids') {
    // Smooth feminine crown with soft sweeping bangs & side framing strand
    buf.rect(hx - 1, hy + 2, 3, 8, hr.base);
    buf.line(hx + 4, hy + 1, hx + 11, hy + 4, hr.base, 2);
    buf.line(hx + 5, hy + 2, hx + 10, hy + 4, hr.highlight, 1);
    buf.line(hx + 3, hy + 4, hx + 2, hy + 12, hr.base, 2);
  } else if (style === 'pixie') {
    // Short feathery pixie cut with soft wispy bangs
    buf.rect(hx - 1, hy + 2, 3, 5, hr.shadow);
    buf.line(hx + 5, hy + 1, hx + 11, hy + 4, hr.highlight, 2);
    buf.rect(hx + 2, hy + 4, 2, 4, hr.base);
  } else {
    // 'short' — Clean, classic neat short student haircut (no wild spikes!)
    buf.rect(hx - 1, hy + 2, 3, 6, hr.shadow);
    buf.rect(hx + 1, hy + 1, 9, 3, hr.base);
    buf.rect(hx + 3, hy + 3, 7, 2, hr.base);
    buf.rect(hx + 2, hy + 4, 2, 4, hr.shadow);
  }

  // ── 7. FRONT ARM (+ SLEEK ANIME BLADE WHEN EQUIPPED) ───────────────────────
  if (!hasSword) {
    // Unarmed poses: friendly casual stance for NPCs, waving/helping cheer, running, or cutscene reach
    if (pose === 'run') {
      const armSwing = frame % 2 === 0 ? 4 : -2;
      buf.line(cx + 2, cy + 3, cx + 6 + armSwing, cy + 7, shirtHi, 2);
      buf.rect(cx + 6 + armSwing, cy + 7, 2, 2, sk.base);
    } else if (pose === 'casual') {
      // Relaxed arm resting naturally at side — friendly & non-intimidating
      buf.rect(cx + 5, cy + 2, 2, 8, shirtHi);
      buf.rect(cx + 5, cy + 10, 2, 2, sk.base);
    } else if (pose === 'cheer') {
      // Friendly raised helping hand!
      const waveY = frame % 2 === 0 ? cy - 2 : cy - 1;
      buf.line(cx + 4, cy + 3, cx + 8, waveY, shirtHi, 2);
      buf.rect(cx + 8, waveY - 1, 2, 2, sk.base);
    } else if (pose === 'hurt') {
      // Sheepish recoil when unable to help villager
      buf.line(cx + 3, cy + 3, cx + 6, cy + 6, shirtMid, 2);
      buf.rect(cx + 6, cy + 6, 2, 2, sk.base);
    } else {
      // Reaching forward toward the glowing blade in the stone (Cutscene Scene 2)
      buf.line(cx + 2, cy + 3, cx + 10, cy + 4, shirtHi, 2);
      buf.rect(cx + 10, cy + 4, 2, 2, sk.base);
    }
  } else if (pose === 'swing') {
    const swingAngle = frame % 2 === 0 ? 'up' : 'down';
    const handX = swingAngle === 'up' ? cx + 6 : cx + 9;
    const handY = swingAngle === 'up' ? cy - 2 : cy + 7;
    buf.line(cx + 3, cy + 2, handX, handY, shirtHi, 2);
    buf.rect(handX, handY, 2, 2, sk.base);
    drawSleekAnimeSword(buf, handX + 1, handY, swingAngle);
  } else if (pose === 'jump_attack') {
    const handX = cx + 6;
    const handY = cy - 3;
    buf.line(cx + 3, cy + 2, handX, handY, shirtHi, 2);
    buf.rect(handX, handY, 2, 2, sk.base);
    drawSleekAnimeSword(buf, handX + 1, handY, 'up');
  } else if (pose === 'quick_slice') {
    const handX = cx + 10;
    const handY = cy + 4;
    buf.line(cx + 3, cy + 3, handX, handY, shirtHi, 2);
    buf.rect(handX, handY, 2, 2, sk.base);
    drawSleekAnimeSword(buf, handX + 1, handY, 'forward');
  } else if (pose === 'run') {
    const handX = cx - 4;
    const handY = cy + 6;
    buf.line(cx + 1, cy + 3, handX, handY, shirtMid, 2);
    buf.rect(handX, handY, 2, 2, sk.base);
    drawSleekAnimeSword(buf, handX, handY, 'back');
  } else {
    // Combat-Ready Idle Stance: front arm bent at elbow, fist raised forward holding gleaming sword!
    const elbowX = cx + 5;
    const elbowY = cy + 7;
    const handX = cx + 9;
    const handY = cy + 5 + (frame % 2 === 0 ? 0 : 1);
    buf.line(cx + 2, cy + 3, elbowX, elbowY, shirtMid, 2);
    buf.line(elbowX, elbowY, handX, handY, shirtHi, 2);
    buf.rect(handX, handY, 2, 2, sk.base);
    drawSleekAnimeSword(buf, handX + 1, handY, 'ready');
  }

  // Render pixel-art hero with razor-sharp 1px dark outline
  buf.renderTo(ctx, '#0E0A14');

  // Weary sweat drop on Final Survival Life (makes player feel sympathetic & careful!)
  if (isCriticalDamage && pose !== 'shocked') {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(hx, hy + 3 + (frame % 2), 2, 3);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(hx, hy + 3 + (frame % 2), 1, 1);
  }

  // Shocked anime "!" alert & sweat drop above head when jumpscared by Mist-Wraith!
  if (pose === 'shocked') {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx + 10, hy - 5, 2, 5);
    ctx.fillRect(cx + 10, hy + 1, 2, 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(hx - 1, hy + 2, 2, 3);
    ctx.fillRect(hx, hy + 1, 1, 1);
  }

  // Subtle floating anime combat aura sparkles (when armed & ready)
  if (hasSword && (pose === 'idle' || pose === 'swing' || pose === 'jump_attack' || pose === 'quick_slice')) {
    const sp = frame % 2 === 0 ? 0 : -2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 12, cy - 6 + sp, 1, 3);
    ctx.fillRect(cx - 13, cy - 5 + sp, 3, 1);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(cx + 14, cy - 10 - sp, 1, 3);
    ctx.fillRect(cx + 13, cy - 9 - sp, 3, 1);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 10, cy + 12 - sp, 2, 2);
  }
}

export function BattlePixelHero({
  config,
  pose = 'idle',
  hasSword = true,
  damageLevel = 0,
  scale = 2.5,
  className = '',
}: {
  config: CharacterConfig;
  pose?: BattleHeroPose;
  hasSword?: boolean;
  damageLevel?: 0 | 1 | 2 | 3;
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
      drawAnimeCombatHero(ctx, config, pose, frame, hasSword, damageLevel);
    };

    draw();
    const speedMs = pose === 'run' ? 150 : pose === 'swing' ? 180 : 440;
    const timer = window.setInterval(() => {
      frame = (frame + 1) % 2;
      draw();
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [config, pose, hasSword, damageLevel]);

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
