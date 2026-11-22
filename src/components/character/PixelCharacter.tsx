'use client';

import React, { useEffect, useRef } from 'react';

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

// ─── Color Palettes ───────────────────────────────────────────────────────────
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

// Uniform palette — constant (PLMUN official)
const U = {
  outline:      '#1A1208',
  white_shirt:  '#F2F0EE',
  shirt_mid:    '#D8D6D4',
  shirt_shadow: '#BEBCBA',
  collar:       '#E8E6E2',
  collar_shade: '#CECCC8',
  olive:        '#7B7C3A',
  olive_hi:     '#9C9E4E',
  olive_shade:  '#5A5C28',
  olive_dark:   '#404220',
  belt:         '#3A3C18',
  belt_buckle:  '#888850',
  shoe_black:   '#1C1C1A',
  shoe_hi:      '#3C3C38',
  shoe_sole:    '#0E0E0C',
  lace_cord:    '#2D7A50',
  lace_dark:    '#1E5438',
  id_card:      '#D4C47C',
  id_design:    '#4A6A28',
  id_text:      '#2A4010',
  ribbon:       '#2D5A3C',
  ribbon_hi:    '#3E8050',
  ribbon_dark:  '#1A3828',
  skin_sock:    '#E0C8A0', // female flat shoe sock
  flat_shoe:    '#1C1C1A',
  skirt_olive:  '#6E6E34',
  skirt_shade:  '#505020',
  skirt_hi:     '#8E8E4A',
  skirt_dark:   '#3C3C18',
  eye_white:    '#FFFFFF',
  eye_dark:     '#1A1208',
  eye_shine:    '#FFFFFF',
  mouth_dark:   '#8A3020',
  cheek_blush:  '#FFCCCC', // light pink blush
};

// ─── Canvas Dimensions ────────────────────────────────────────────────────────
const CW = 32;  // canvas logical width
const CH = 58;  // canvas logical height
export const DISPLAY_SCALE = 8; // CSS display scale (1 logical px = 8 CSS px)

// ─── Drawing Helpers ──────────────────────────────────────────────────────────
type Ctx = CanvasRenderingContext2D;
function F(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}
function P(ctx: Ctx, x: number, y: number, c: string) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, 1, 1);
}

// ─── MALE Sprite Draw ─────────────────────────────────────────────────────────
function drawMale(
  ctx: Ctx,
  sk: typeof SKIN[SkinTone],
  hr: typeof HAIR[HairColor],
  style: MaleHairStyle,
  eyeCol: EyeColor = 'dark',
  expr: Expression = 'classic'
) {
  ctx.clearRect(0, 0, CW, CH);
  const eyePalette = EYES[eyeCol] || EYES.dark;

  // ── HAIR ────────────────────────────────────────────────────────────────────
  if (style === 'short') {
    F(ctx, 10, 0, 12,  2, hr.base);
    F(ctx,  8, 1, 16,  5, hr.base);
    F(ctx,  7, 4,  3,  7, hr.base);   // left side sideburn
    F(ctx, 22, 4,  3,  7, hr.base);   // right side sideburn
    F(ctx, 19, 1,  5,  5, hr.shadow); // back-right shadow
    F(ctx, 10, 0,  4,  2, hr.shadow); // top shadow
    F(ctx,  7, 5,  2,  5, hr.shadow); // left sideburn shadow
  } else if (style === 'swept') {
    F(ctx,  9, 0, 14,  2, hr.base);
    F(ctx,  7, 1, 18,  6, hr.base);
    F(ctx,  7, 5,  3,  7, hr.base);
    F(ctx, 22, 5,  3,  7, hr.base);
    // swept part going left-to-right
    F(ctx, 10, 3,  9,  3, hr.shadow);
    F(ctx, 20, 1,  5,  5, hr.shadow);
    F(ctx,  9, 1,  3,  2, hr.highlight);
  } else if (style === 'spiky') {
    P(ctx, 13, 0, hr.base); P(ctx, 14, 0, hr.base);
    P(ctx, 16, 0, hr.base); P(ctx, 17, 0, hr.base);
    P(ctx, 12, 1, hr.base); P(ctx, 19, 1, hr.base);
    F(ctx,  8, 2, 16,  5, hr.base);
    F(ctx,  7, 5,  3,  7, hr.base);
    F(ctx, 22, 5,  3,  7, hr.base);
    F(ctx, 19, 2,  5,  5, hr.shadow);
    F(ctx, 14, 0,  3,  2, hr.shadow);
  } else if (style === 'curly') {
    // Rounded curl clusters across the crown, with fuller textured sides.
    F(ctx, 10, 1, 12, 5, hr.base);
    F(ctx, 8, 3, 16, 4, hr.base);
    F(ctx, 7, 6, 3, 6, hr.base); F(ctx, 22, 6, 3, 6, hr.base);
    F(ctx, 9, 1, 4, 3, hr.highlight);
    F(ctx, 14, 0, 4, 3, hr.shadow);
    F(ctx, 19, 2, 4, 3, hr.highlight);
    P(ctx, 8, 2, hr.base); P(ctx, 11, 0, hr.base);
    P(ctx, 15, 0, hr.base); P(ctx, 20, 0, hr.base);
    P(ctx, 23, 3, hr.base);
  } else { // wavy
    F(ctx, 9, 1, 14, 5, hr.base);
    F(ctx, 7, 3, 18, 4, hr.base);
    F(ctx, 7, 6, 3, 7, hr.base); F(ctx, 22, 5, 3, 8, hr.base);
    F(ctx, 10, 2, 5, 2, hr.highlight);
    F(ctx, 15, 4, 5, 2, hr.shadow);
    F(ctx, 20, 2, 4, 2, hr.highlight);
    F(ctx, 8, 9, 2, 3, hr.shadow);
    F(ctx, 23, 9, 2, 3, hr.shadow);
  }

  // ── FACE (background) ───────────────────────────────────────────────────────
  F(ctx,  9,  5, 14, 13, sk.base);   // full face block
  // Hairline overlay
  F(ctx,  9,  5, 14,  2, hr.base);
  // Ears
  F(ctx,  7,  9,  2,  5, sk.base);
  F(ctx, 23,  9,  2,  5, sk.base);
  F(ctx,  7,  9,  1,  5, sk.shadow); // ear inner shadow
  F(ctx, 24,  9,  1,  5, sk.shadow);

  // ── EYES ────────────────────────────────────────────────────────────────────
  // Left eye
  F(ctx, 10,  9,  5,  3, U.eye_white);
  F(ctx, 11,  9,  2,  2, eyePalette.iris);
  F(ctx, 10,  9,  5,  1, U.outline);   // eyebrow/top lid
  F(ctx, 10, 11,  5,  1, U.outline);   // lower lid
  P(ctx, 12,  9, eyePalette.shine);
  // Right eye
  F(ctx, 17,  9,  5,  3, U.eye_white);
  F(ctx, 18,  9,  2,  2, eyePalette.iris);
  F(ctx, 17,  9,  5,  1, U.outline);
  F(ctx, 17, 11,  5,  1, U.outline);
  P(ctx, 19,  9, eyePalette.shine);

  // ── NOSE ────────────────────────────────────────────────────────────────────
  F(ctx, 15, 13,  2,  2, sk.shadow);
  F(ctx, 14, 14,  1,  1, sk.shadow);
  F(ctx, 17, 14,  1,  1, sk.shadow);

  // ── MOUTH & EXPRESSIONS ─────────────────────────────────────────────────────
  if (expr === 'cheerful') {
    F(ctx, 13, 16,  6,  1, U.mouth_dark);
    P(ctx, 14, 17, U.mouth_dark); P(ctx, 17, 17, U.mouth_dark);
    F(ctx, 11, 12,  2,  1, U.cheek_blush); F(ctx, 19, 12, 2, 1, U.cheek_blush);
  } else if (expr === 'focused') {
    F(ctx, 13, 16,  6,  1, U.outline);
    F(ctx, 10,  8,  4,  1, U.outline); P(ctx, 14, 9, U.outline);
    P(ctx, 17, 9, U.outline); F(ctx, 18, 8, 4, 1, U.outline); // angled focused brows
  } else if (expr === 'cool') {
    F(ctx, 13, 16,  5,  1, U.outline);
    P(ctx, 17, 15, U.outline);
    F(ctx,  9,  9,  6,  2, '#111827'); F(ctx, 16, 9, 6, 2, '#111827'); // cool dark shades
  } else { // classic
    F(ctx, 13, 16,  6,  1, U.outline);
    F(ctx, 14, 16,  4,  1, sk.shadow);
  }

  // ── JAW / CHIN ──────────────────────────────────────────────────────────────
  F(ctx,  9, 16, 14,  2, sk.base);
  F(ctx, 10, 17, 12,  1, sk.shadow);

  // ── NECK ────────────────────────────────────────────────────────────────────
  F(ctx, 13, 18,  6,  3, sk.base);
  F(ctx, 14, 20,  4,  1, sk.shadow);

  // ── COLLAR (polo collar) ────────────────────────────────────────────────────
  F(ctx, 10, 21, 12,  4, U.collar);
  F(ctx, 10, 21,  2,  4, U.collar_shade);  // left fold
  F(ctx, 14, 21,  1,  4, U.collar_shade);  // center gap left
  F(ctx, 17, 21,  1,  4, U.collar_shade);  // center gap right

  // ── SHIRT BODY (white polo) ──────────────────────────────────────────────────
  F(ctx,  6, 24, 20, 13, U.white_shirt);
  // Sleeves
  F(ctx,  4, 24,  2, 10, U.white_shirt);
  F(ctx, 26, 24,  2, 10, U.white_shirt);
  // Shirt shadow
  F(ctx,  6, 24,  2, 13, U.shirt_mid);
  F(ctx, 24, 24,  2, 13, U.shirt_mid);
  F(ctx,  4, 24,  1, 10, U.shirt_shadow); // sleeve left shadow
  F(ctx, 27, 24,  1, 10, U.shirt_shadow); // sleeve right shadow
  // Button-line / shirt crease
  F(ctx, 15, 24,  2, 13, U.shirt_mid);

  // ── ID LACE ─────────────────────────────────────────────────────────────────
  F(ctx, 15, 22,  2,  5, U.lace_cord);
  F(ctx, 16, 22,  1,  5, U.lace_dark);
  // ID card
  F(ctx, 13, 27,  6,  7, U.id_card);
  F(ctx, 14, 28,  4,  5, U.id_design);
  F(ctx, 15, 29,  2,  3, U.id_text);

  // ── BELT ────────────────────────────────────────────────────────────────────
  F(ctx,  6, 37, 20,  2, U.belt);
  F(ctx, 14, 37,  4,  2, U.belt_buckle); // buckle

  // ── PANTS ───────────────────────────────────────────────────────────────────
  // Left leg
  F(ctx,  6, 39,  9, 13, U.olive);
  F(ctx,  6, 39,  2, 13, U.olive_shade);
  F(ctx,  9, 39,  3,  6, U.olive_hi);
  // Right leg
  F(ctx, 17, 39,  9, 13, U.olive);
  F(ctx, 24, 39,  2, 13, U.olive_shade);
  F(ctx, 19, 39,  3,  6, U.olive_hi);
  // Crotch seam
  F(ctx, 15, 39,  2,  5, U.olive_shade);
  // Knee creases
  F(ctx,  7, 46,  5,  1, U.olive_shade);
  F(ctx, 19, 46,  5,  1, U.olive_shade);

  // ── SHOES (black leather) ───────────────────────────────────────────────────
  // Left shoe
  F(ctx,  5, 52, 10,  3, U.shoe_black);
  F(ctx,  5, 55, 10,  2, U.shoe_sole);
  F(ctx,  5, 52,  2,  3, U.shoe_hi);
  F(ctx,  6, 52,  2,  2, U.shoe_hi);
  // Right shoe
  F(ctx, 17, 52, 10,  3, U.shoe_black);
  F(ctx, 17, 55, 10,  2, U.shoe_sole);
  F(ctx, 17, 52,  2,  3, U.shoe_hi);
  F(ctx, 18, 52,  2,  2, U.shoe_hi);

  // ── OUTLINES ────────────────────────────────────────────────────────────────
  // Head outline
  F(ctx,  9,  5,  1, 13, U.outline); // left face
  F(ctx, 22,  5,  1, 13, U.outline); // right face
  F(ctx,  9,  5, 14,  1, U.outline); // top (under hair)
  F(ctx,  9, 18, 14,  1, U.outline); // jaw bottom
  // Ear outlines
  F(ctx,  7,  9,  1,  5, U.outline);
  F(ctx, 25,  9,  1,  5, U.outline);
  // Neck outlines
  F(ctx, 13, 18,  1,  3, U.outline);
  F(ctx, 18, 18,  1,  3, U.outline);
  // Shirt edges
  F(ctx,  4, 24,  1, 10, U.outline);
  F(ctx, 28, 24,  1, 10, U.outline);
  F(ctx,  6, 24,  1, 13, U.outline);
  F(ctx, 25, 24,  1, 13, U.outline);
  F(ctx,  6, 37, 20,  1, U.outline);
  // Pants edges
  F(ctx,  6, 39,  1, 13, U.outline);
  F(ctx, 25, 39,  1, 13, U.outline);
  F(ctx,  6, 52, 20,  1, U.outline);
  // Shoe edges
  F(ctx,  4, 52,  1,  5, U.outline);
  F(ctx, 15, 52,  1,  5, U.outline);
  F(ctx, 16, 52,  1,  5, U.outline);
  F(ctx, 27, 52,  1,  5, U.outline);
  F(ctx,  5, 57, 10,  1, U.outline);
  F(ctx, 17, 57, 10,  1, U.outline);

  // Hair outline
  drawHairOutlineMale(ctx, style);
}

function drawHairOutlineMale(ctx: Ctx, style: MaleHairStyle) {
  if (style === 'short') {
    F(ctx, 10,  0, 12,  1, U.outline); // top
    F(ctx,  8,  1,  2,  1, U.outline);
    F(ctx, 22,  1,  2,  1, U.outline);
    F(ctx,  7,  4,  1,  8, U.outline); // left side
    F(ctx, 24,  4,  1,  8, U.outline); // right side
  } else if (style === 'swept') {
    F(ctx,  9,  0, 14,  1, U.outline);
    F(ctx,  7,  1,  2,  1, U.outline);
    F(ctx, 23,  1,  2,  1, U.outline);
    F(ctx,  7,  5,  1,  7, U.outline);
    F(ctx, 24,  5,  1,  7, U.outline);
  } else if (style === 'spiky') {
    F(ctx, 8, 2, 1, 1, U.outline); F(ctx, 23, 2, 1, 1, U.outline);
    F(ctx, 7, 5, 1, 7, U.outline); F(ctx, 24, 5, 1, 7, U.outline);
    F(ctx, 12, 0, 2, 1, U.outline); F(ctx, 15, 0, 2, 1, U.outline); F(ctx, 18, 0, 2, 1, U.outline);
  } else {
    F(ctx, 7, 5, 1, 7, U.outline); F(ctx, 24, 5, 1, 7, U.outline);
    F(ctx, 9, 1, 1, 2, U.outline); F(ctx, 22, 1, 1, 2, U.outline);
    F(ctx, 11, 0, 2, 1, U.outline); F(ctx, 19, 0, 2, 1, U.outline);
  }
}

// ─── FEMALE Sprite Draw ───────────────────────────────────────────────────────
function drawFemale(
  ctx: Ctx,
  sk: typeof SKIN[SkinTone],
  hr: typeof HAIR[HairColor],
  style: FemaleHairStyle,
  eyeCol: EyeColor = 'dark',
  expr: Expression = 'classic'
) {
  ctx.clearRect(0, 0, CW, CH);
  const eyePalette = EYES[eyeCol] || EYES.dark;

  // ── HAIR (longer, more elaborate) ────────────────────────────────────────────
  if (style === 'bob') {
    // Bob cut: chin-length, neat
    F(ctx,  9,  0, 14,  2, hr.base);
    F(ctx,  7,  1, 18,  5, hr.base);
    F(ctx,  6,  4,  3, 12, hr.base);   // left side bob
    F(ctx, 23,  4,  3, 12, hr.base);   // right side bob
    F(ctx,  6, 16,  6,  2, hr.base);   // bob edge left
    F(ctx, 20, 16,  6,  2, hr.base);   // bob edge right
    F(ctx, 19,  1,  5,  6, hr.shadow);
    F(ctx,  6,  5,  2,  8, hr.shadow);
    F(ctx, 23,  5,  2,  8, hr.shadow);
  } else if (style === 'long') {
    // Long straight hair
    F(ctx,  9,  0, 14,  2, hr.base);
    F(ctx,  7,  1, 18,  5, hr.base);
    F(ctx,  6,  4,  3, 22, hr.base);   // long sides
    F(ctx, 23,  4,  3, 22, hr.base);
    F(ctx,  6, 22,  4,  8, hr.base);   // tapers
    F(ctx, 22, 22,  4,  8, hr.base);
    F(ctx, 19,  1,  5,  6, hr.shadow);
    F(ctx,  6,  5,  2, 18, hr.shadow);
    F(ctx, 24,  5,  2, 18, hr.shadow);
  } else if (style === 'ponytail') {
    F(ctx, 9, 0, 14, 2, hr.base);
    F(ctx, 7, 1, 18, 5, hr.base);
    F(ctx, 7, 4, 3, 8, hr.base); F(ctx, 22, 4, 3, 8, hr.base);
    F(ctx, 24, 6, 4, 18, hr.base);
    F(ctx, 24, 6, 1, 18, hr.shadow); F(ctx, 26, 6, 2, 16, hr.shadow);
    F(ctx, 23, 8, 3, 3, U.ribbon);
    F(ctx, 19, 1, 5, 6, hr.shadow);
  } else if (style === 'braids') {
    // Two distinct hanging braids with alternating woven highlights.
    F(ctx, 9, 0, 14, 2, hr.base);
    F(ctx, 7, 1, 18, 5, hr.base);
    F(ctx, 7, 4, 3, 8, hr.base); F(ctx, 22, 4, 3, 8, hr.base);
    F(ctx, 6, 11, 3, 15, hr.base); F(ctx, 23, 11, 3, 15, hr.base);
    for (let y = 12; y < 26; y += 4) {
      F(ctx, 6, y, 2, 2, hr.highlight); F(ctx, 23, y + 2, 2, 2, hr.highlight);
      F(ctx, 7, y + 2, 1, 2, hr.shadow); F(ctx, 24, y, 1, 2, hr.shadow);
    }
    F(ctx, 19, 1, 5, 6, hr.shadow);
  } else { // pixie
    // Short tapered pixie cut, clearly shorter than bob.
    F(ctx, 10, 0, 12, 2, hr.base);
    F(ctx, 8, 1, 16, 5, hr.base);
    F(ctx, 7, 4, 3, 5, hr.base); F(ctx, 22, 4, 3, 5, hr.base);
    F(ctx, 10, 1, 5, 2, hr.highlight);
    F(ctx, 17, 1, 5, 3, hr.shadow);
    F(ctx, 8, 6, 2, 2, hr.shadow); F(ctx, 22, 6, 2, 2, hr.shadow);
  }

  // ── FACE ─────────────────────────────────────────────────────────────────────
  F(ctx,  9,  5, 14, 13, sk.base);
  F(ctx,  9,  5, 14,  2, hr.base); // hairline
  // Ears
  F(ctx,  7,  9,  2,  5, sk.base);
  F(ctx, 23,  9,  2,  5, sk.base);
  F(ctx,  7,  9,  1,  5, sk.shadow);
  F(ctx, 24,  9,  1,  5, sk.shadow);
  // Cheeks blush (feminine touch)
  F(ctx, 10, 12,  2,  1, U.cheek_blush);
  F(ctx, 20, 12,  2,  1, U.cheek_blush);

  // ── EYES (larger, more feminine) ─────────────────────────────────────────────
  // Left eye
  F(ctx, 10,  9,  5,  3, U.eye_white);
  F(ctx, 11,  9,  2,  2, eyePalette.iris);
  F(ctx, 10,  9,  5,  1, U.outline);
  F(ctx, 10, 11,  5,  1, U.outline);
  // Eyelashes left
  P(ctx,  9,  9, U.outline);
  P(ctx,  9, 10, U.outline);
  P(ctx, 15, 11, U.outline);
  P(ctx, 12,  9, eyePalette.shine);
  // Right eye
  F(ctx, 17,  9,  5,  3, U.eye_white);
  F(ctx, 18,  9,  2,  2, eyePalette.iris);
  F(ctx, 17,  9,  5,  1, U.outline);
  F(ctx, 17, 11,  5,  1, U.outline);
  P(ctx, 16,  9, U.outline);
  P(ctx, 16, 10, U.outline);
  P(ctx, 22, 11, U.outline);
  P(ctx, 19,  9, eyePalette.shine);

  // ── NOSE ─────────────────────────────────────────────────────────────────────
  F(ctx, 15, 13,  2,  2, sk.shadow);
  F(ctx, 14, 14,  1,  1, sk.shadow);
  F(ctx, 17, 14,  1,  1, sk.shadow);

  // ── MOUTH & EXPRESSIONS ──────────────────────────────────────────────────────
  if (expr === 'cheerful') {
    F(ctx, 14, 16, 4, 1, U.mouth_dark);
    P(ctx, 15, 17, U.mouth_dark); P(ctx, 16, 17, U.mouth_dark);
  } else if (expr === 'focused') {
    F(ctx, 14, 16, 4, 1, U.outline);
    F(ctx, 10, 8, 4, 1, U.outline); P(ctx, 14, 9, U.outline);
    P(ctx, 17, 9, U.outline); F(ctx, 18, 8, 4, 1, U.outline);
  } else if (expr === 'cool') {
    F(ctx, 14, 16, 4, 1, U.outline);
    P(ctx, 17, 15, U.outline);
    F(ctx,  9,  9,  6,  2, '#111827'); F(ctx, 16, 9, 6, 2, '#111827'); // cool dark shades
  } else {
    F(ctx, 14, 16,  4,  1, U.mouth_dark);
    F(ctx, 14, 16,  4,  1, sk.shadow);
    P(ctx, 14, 16, U.mouth_dark);
    P(ctx, 17, 16, U.mouth_dark);
  }

  // ── CHIN ─────────────────────────────────────────────────────────────────────
  F(ctx,  9, 16, 14,  2, sk.base);
  F(ctx, 10, 17, 12,  1, sk.shadow);

  // ── NECK ─────────────────────────────────────────────────────────────────────
  F(ctx, 13, 18,  6,  3, sk.base);

  // ── COLLAR + RIBBON (blouse collar with bow) ──────────────────────────────────
  F(ctx, 10, 21, 12,  3, U.collar);
  F(ctx, 13, 21,  6,  1, U.collar_shade);
  // Ribbon bow-tie (PLMUN green ribbon)
  // Left bow
  F(ctx, 12, 22,  3,  3, U.ribbon);
  F(ctx, 12, 22,  1,  3, U.ribbon_dark);
  F(ctx, 14, 22,  1,  3, U.ribbon_hi);
  // Right bow
  F(ctx, 17, 22,  3,  3, U.ribbon);
  F(ctx, 17, 22,  1,  3, U.ribbon_dark);
  F(ctx, 19, 22,  1,  3, U.ribbon_hi);
  // Center knot
  F(ctx, 15, 22,  2,  3, U.ribbon);
  F(ctx, 15, 23,  2,  1, U.ribbon_hi);
  // Ribbon tails
  F(ctx, 13, 25,  2,  4, U.ribbon);
  F(ctx, 17, 25,  2,  4, U.ribbon);

  // ── BLOUSE (white) ────────────────────────────────────────────────────────────
  F(ctx,  6, 24, 20, 13, U.white_shirt);
  // Puff sleeves
  F(ctx,  3, 23,  4, 10, U.white_shirt);
  F(ctx, 25, 23,  4, 10, U.white_shirt);
  F(ctx,  3, 23,  1, 10, U.shirt_shadow);
  F(ctx, 28, 23,  1, 10, U.shirt_shadow);
  // Shadow
  F(ctx,  6, 24,  2, 13, U.shirt_mid);
  F(ctx, 24, 24,  2, 13, U.shirt_mid);
  // Button line
  F(ctx, 15, 24,  2, 13, U.shirt_mid);

  // ── SKIRT (olive, wider than pants) ──────────────────────────────────────────
  // Waistband
  F(ctx,  6, 37, 20,  2, U.olive_dark);
  // Skirt body — gets wider as it goes down (A-line)
  F(ctx,  7, 39, 18,  4, U.skirt_olive);
  F(ctx,  6, 43, 20,  4, U.skirt_olive);
  F(ctx,  5, 47, 22,  4, U.skirt_olive);
  F(ctx,  4, 51,  5,  1, U.skirt_olive); // left hem detail
  F(ctx, 23, 51,  5,  1, U.skirt_olive);
  // Skirt shading & folds
  F(ctx,  7, 39,  2,  4, U.skirt_shade);
  F(ctx, 11, 39,  2,  6, U.skirt_shade);
  F(ctx, 18, 39,  2,  6, U.skirt_shade);
  F(ctx, 23, 39,  2,  4, U.skirt_shade);
  F(ctx,  6, 43,  2,  4, U.skirt_shade);
  F(ctx, 24, 43,  2,  4, U.skirt_shade);
  // Skirt highlights (light hits top)
  F(ctx,  9, 39,  2,  3, U.skirt_hi);
  F(ctx, 14, 39,  4,  3, U.skirt_hi);
  F(ctx, 20, 39,  2,  3, U.skirt_hi);

  // ── LEGS (visible below skirt hem) ───────────────────────────────────────────
  F(ctx, 10, 52,  5,  3, sk.base);   // left leg
  F(ctx, 17, 52,  5,  3, sk.base);   // right leg
  F(ctx, 10, 52,  1,  3, sk.shadow);
  F(ctx, 21, 52,  1,  3, sk.shadow);

  // ── FLAT SHOES ───────────────────────────────────────────────────────────────
  F(ctx,  8, 55,  9,  2, U.flat_shoe);
  F(ctx,  8, 55,  2,  2, U.shoe_hi);
  F(ctx,  8, 57,  9,  1, U.shoe_sole);
  F(ctx, 15, 55,  9,  2, U.flat_shoe);
  F(ctx, 15, 55,  2,  2, U.shoe_hi);
  F(ctx, 15, 57,  9,  1, U.shoe_sole);

  // ── OUTLINES ─────────────────────────────────────────────────────────────────
  F(ctx,  9,  5,  1, 13, U.outline);
  F(ctx, 22,  5,  1, 13, U.outline);
  F(ctx,  9,  5, 14,  1, U.outline);
  F(ctx,  9, 18, 14,  1, U.outline);
  F(ctx,  7,  9,  1,  5, U.outline);
  F(ctx, 25,  9,  1,  5, U.outline);
  F(ctx, 13, 18,  1,  3, U.outline);
  F(ctx, 18, 18,  1,  3, U.outline);
  // Blouse edges
  F(ctx,  3, 23,  1, 10, U.outline);
  F(ctx, 29, 23,  1, 10, U.outline);
  F(ctx,  6, 24,  1, 13, U.outline);
  F(ctx, 25, 24,  1, 13, U.outline);
  F(ctx,  6, 37, 20,  1, U.outline);
  // Skirt edges
  F(ctx,  7, 37,  1, 14, U.outline);
  F(ctx, 24, 37,  1, 14, U.outline);
  F(ctx,  5, 51, 22,  1, U.outline);
  // Shoes
  F(ctx,  7, 55,  1,  3, U.outline);
  F(ctx, 17, 55,  1,  3, U.outline);
  F(ctx, 14, 55,  1,  3, U.outline);
  F(ctx, 24, 55,  1,  3, U.outline);
  F(ctx,  8, 58, 10,  1, U.outline);
  F(ctx, 15, 58, 10,  1, U.outline);

  // Hair outline
  drawHairOutlineFemale(ctx, style);
}

function drawHairOutlineFemale(ctx: Ctx, style: FemaleHairStyle) {
  F(ctx,  9,  0, 14,  1, U.outline);
  if (style === 'bob') {
    F(ctx,  7,  1,  2,  1, U.outline);
    F(ctx, 23,  1,  2,  1, U.outline);
    F(ctx,  6,  4,  1, 14, U.outline);
    F(ctx, 25,  4,  1, 14, U.outline);
    F(ctx,  6, 18,  6,  1, U.outline);
    F(ctx, 20, 18,  6,  1, U.outline);
  } else if (style === 'long') {
    F(ctx,  7,  1,  2,  1, U.outline);
    F(ctx, 23,  1,  2,  1, U.outline);
    F(ctx,  6,  4,  1, 26, U.outline);
    F(ctx, 25,  4,  1, 26, U.outline);
    F(ctx,  6, 30,  4,  1, U.outline);
    F(ctx, 22, 30,  4,  1, U.outline);
  } else if (style === 'ponytail') {
    F(ctx, 7, 1, 2, 1, U.outline); F(ctx, 23, 1, 2, 1, U.outline);
    F(ctx, 7, 4, 1, 10, U.outline); F(ctx, 24, 4, 1, 10, U.outline);
    F(ctx, 24, 5, 1, 20, U.outline); F(ctx, 28, 5, 1, 20, U.outline);
    F(ctx, 25, 25, 3, 1, U.outline);
  } else if (style === 'braids') {
    F(ctx, 7, 1, 2, 1, U.outline); F(ctx, 23, 1, 2, 1, U.outline);
    F(ctx, 6, 10, 1, 17, U.outline); F(ctx, 8, 11, 1, 15, U.outline);
    F(ctx, 23, 11, 1, 15, U.outline); F(ctx, 25, 10, 1, 17, U.outline);
    F(ctx, 6, 26, 3, 1, U.outline); F(ctx, 23, 26, 3, 1, U.outline);
  } else { // pixie
    F(ctx, 8, 1, 2, 1, U.outline); F(ctx, 22, 1, 2, 1, U.outline);
    F(ctx, 7, 4, 1, 6, U.outline); F(ctx, 24, 4, 1, 6, U.outline);
  }
}

// ─── React Component ──────────────────────────────────────────────────────────
interface PixelCharacterProps {
  config: CharacterConfig;
  size?: number; // display size multiplier (default 1 = 256×464px display)
  className?: string;
  animate?: boolean; // idle bob animation
}

export function PixelCharacter({ config, size = 1, className, animate = false }: PixelCharacterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const tickRef = useRef(0);

  const render = (bobOffset = 0) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const sk = SKIN[config.skinTone] || SKIN.medium_light;
    const hr = HAIR[config.hairColor] || HAIR.black;
    const eyeCol = config.eyeColor || 'dark';
    const expr = config.expression || 'classic';

    ctx.clearRect(0, 0, CW, CH);

    // Apply idle bob offset by translating context
    ctx.save();
    ctx.translate(0, bobOffset);

    if (config.gender === 'male') {
      drawMale(ctx, sk, hr, config.hairStyle as MaleHairStyle, eyeCol, expr);
    } else {
      drawFemale(ctx, sk, hr, config.hairStyle as FemaleHairStyle, eyeCol, expr);
    }

    ctx.restore();
  };

  useEffect(() => {
    render();
  }, [config, config.eyeColor, config.expression]);

  useEffect(() => {
    if (!animate) return;
    const tick = () => {
      tickRef.current += 0.05;
      const bob = Math.round(Math.sin(tickRef.current) * 1.5);
      render(bob);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [animate, config]);

  const displayW = CW * DISPLAY_SCALE * size;
  const displayH = CH * DISPLAY_SCALE * size;

  return (
    <canvas
      ref={canvasRef}
      width={CW}
      height={CH}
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
