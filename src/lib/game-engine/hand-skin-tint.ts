import type { SkinTone } from '@/components/character/PixelCharacter';

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface SkinRamp {
  deepShadow: RGB;
  shadow: RGB;
  base: RGB;
  highlight: RGB;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function darken(rgb: RGB, factor: number): RGB {
  return {
    r: Math.round(rgb.r * factor),
    g: Math.round(rgb.g * factor),
    b: Math.round(rgb.b * factor),
  };
}

/**
 * Exact skin tone ramps synced 1:1 with PixelCharacter.tsx's SKIN palette
 * (`light`, `medium_light`, `medium`, `tan`, `dark`).
 */
const SKIN_RAMPS: Record<SkinTone, SkinRamp> = {
  light: {
    deepShadow: darken(hexToRgb('#DCA87A'), 0.78),
    shadow: hexToRgb('#DCA87A'),
    base: hexToRgb('#FDDBB4'),
    highlight: hexToRgb('#FEE9CC'),
  },
  medium_light: {
    deepShadow: darken(hexToRgb('#C4895A'), 0.78),
    shadow: hexToRgb('#C4895A'),
    base: hexToRgb('#F1C27D'),
    highlight: hexToRgb('#F7D49A'),
  },
  medium: {
    deepShadow: darken(hexToRgb('#9A5E2A'), 0.76),
    shadow: hexToRgb('#9A5E2A'),
    base: hexToRgb('#C68642'),
    highlight: hexToRgb('#D8A060'),
  },
  tan: {
    deepShadow: darken(hexToRgb('#7A3818'), 0.75),
    shadow: hexToRgb('#7A3818'),
    base: hexToRgb('#A0522D'),
    highlight: hexToRgb('#BC6C40'),
  },
  dark: {
    deepShadow: darken(hexToRgb('#4A2212'), 0.74),
    shadow: hexToRgb('#4A2212'),
    base: hexToRgb('#6B3A2A'),
    highlight: hexToRgb('#824A36'),
  },
};

export interface SkinTintRegion {
  /** Normalized 0..1 bounds to restrict recoloring (e.g. adventurer's clasped hand only) */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function sampleSkinRamp(ramp: SkinRamp, v: number): RGB {
  // Reference warm-peach hand sprites span V ~ 0.54 (deep crease) -> 0.68 (shadow) -> 0.82 (base) -> 0.95 (highlight)
  if (v <= 0.67) {
    const t = clamp01((v - 0.52) / (0.67 - 0.52));
    return lerpRgb(ramp.deepShadow, ramp.shadow, t);
  }
  if (v <= 0.83) {
    const t = clamp01((v - 0.67) / (0.83 - 0.67));
    return lerpRgb(ramp.shadow, ramp.base, t);
  }
  const t = clamp01((v - 0.83) / (0.96 - 0.83));
  return lerpRgb(ramp.base, ramp.highlight, t);
}

/**
 * Cache key -> tinted offscreen HTMLCanvasElement.
 * Runs at most ONCE per (spriteKey, skinTone), so 60 FPS canvas blits have zero overhead.
 */
const tintedCanvasCache = new Map<string, HTMLCanvasElement>();

function getDrawableSize(src: HTMLImageElement | ImageBitmap): { w: number; h: number } {
  if ('naturalWidth' in src) {
    return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height };
  }
  return { w: src.width, h: src.height };
}

/**
 * Returns a cached offscreen canvas of `source` with ONLY warm-peach skin pixels
 * remapped to the adventurer's chosen `skinTone`.
 * Leaves dark navy sleeves, cream cuffs, brown leather straps, gold buckles,
 * wooden chisel handles, steel blades, and dark outlines untouched.
 */
export function getSkinTintedHandDrawable(
  cacheId: string,
  source: HTMLImageElement | ImageBitmap | null,
  skinTone: SkinTone,
  region?: SkinTintRegion
): HTMLCanvasElement | HTMLImageElement | ImageBitmap | null {
  if (!source) return null;
  if (typeof document === 'undefined') return source;

  const { w, h } = getDrawableSize(source);
  if (w <= 0 || h <= 0) return source;

  const regionKey = region
    ? `${region.x0.toFixed(2)},${region.y0.toFixed(2)},${region.x1.toFixed(2)},${region.y1.toFixed(2)}`
    : 'full';
  const key = `${cacheId}|${skinTone}|${regionKey}`;
  const cached = tintedCanvasCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;

  ctx.drawImage(source, 0, 0, w, h);

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    return source;
  }

  const data = imgData.data;
  const ramp = SKIN_RAMPS[skinTone] ?? SKIN_RAMPS.medium_light;

  const minX = region ? Math.max(0, Math.floor(region.x0 * w)) : 0;
  const maxX = region ? Math.min(w, Math.ceil(region.x1 * w)) : w;
  const minY = region ? Math.max(0, Math.floor(region.y0 * h)) : 0;
  const maxY = region ? Math.min(h, Math.ceil(region.y1 * h)) : h;

  for (let y = minY; y < maxY; y++) {
    const rowOffset = y * w;
    for (let x = minX; x < maxX; x++) {
      const idx = (rowOffset + x) * 4;
      const a = data[idx + 3];
      if (a < 20) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Fast reject: skin pixels are strictly warm (R > G >= B)
      if (r <= g || g < b) continue;

      const rf = r / 255;
      const gf = g / 255;
      const bf = b / 255;
      const max = rf; // r is strictly greatest
      const min = bf;
      const delta = max - min;
      if (delta < 0.04) continue;

      const s = delta / max;
      const v = max;
      // Since R is max and G >= B, hue is in [0, 60] degrees
      const hDeg = 60 * ((gf - bf) / delta);

      // Precise skin window: excludes dark brown leather/wood (V < 0.52),
      // yellow-gold brass buckle (H > 37), and low-sat cream cuff (S < 0.16)
      if (hDeg < 4 || hDeg > 38 || s < 0.15 || s > 0.65 || v < 0.51) continue;

      const wHue =
        smoothstep(4, 10, hDeg) * (1 - smoothstep(32, 38, hDeg));
      const wSat =
        smoothstep(0.15, 0.23, s) * (1 - smoothstep(0.56, 0.65, s));
      const wVal = smoothstep(0.51, 0.58, v);
      const weight = wHue * wSat * wVal;

      if (weight <= 0.01) continue;

      const target = sampleSkinRamp(ramp, v);
      data[idx] = Math.round(r + (target.r - r) * weight);
      data[idx + 1] = Math.round(g + (target.g - g) * weight);
      data[idx + 2] = Math.round(b + (target.b - b) * weight);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  tintedCanvasCache.set(key, canvas);
  return canvas;
}
