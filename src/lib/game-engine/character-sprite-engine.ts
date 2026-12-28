import type {
  CharacterConfig,
  EyeColor,
  Gender,
  HairColor,
  SkinTone,
} from '@/components/character/PixelCharacter';

export type CharacterSpritePose =
  | 'idle'
  | 'walk1'
  | 'walk2'
  | 'sheepish'
  | 'action'
  | 'jump'
  | 'hurt'
  | 'cheer';

export const CHARACTER_SPRITE_SIZE = 128;

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface ToneRamp {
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

const SKIN_RAMPS: Record<SkinTone, ToneRamp> = {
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

const HAIR_RAMPS: Record<HairColor, ToneRamp> = {
  black: {
    deepShadow: hexToRgb('#140F0B'),
    shadow: hexToRgb('#1E1712'),
    base: hexToRgb('#2E251E'),
    highlight: hexToRgb('#4F4238'),
  },
  brown: {
    deepShadow: hexToRgb('#3D200B'),
    shadow: hexToRgb('#543014'),
    base: hexToRgb('#7D4C2B'),
    highlight: hexToRgb('#A86E48'),
  },
  dark_brown: {
    deepShadow: hexToRgb('#1D0E06'),
    shadow: hexToRgb('#2C160A'),
    base: hexToRgb('#432413'),
    highlight: hexToRgb('#653A22'),
  },
  auburn: {
    deepShadow: hexToRgb('#4E1204'),
    shadow: hexToRgb('#711D08'),
    base: hexToRgb('#9B3010'),
    highlight: hexToRgb('#C94E24'),
  },
  blonde: {
    deepShadow: hexToRgb('#7A560E'),
    shadow: hexToRgb('#A67C18'),
    base: hexToRgb('#D8AD2A'),
    highlight: hexToRgb('#F4D562'),
  },
  gray: {
    deepShadow: hexToRgb('#43433E'),
    shadow: hexToRgb('#64645E'),
    base: hexToRgb('#94948D'),
    highlight: hexToRgb('#C4C4BC'),
  },
};

const EYE_COLORS: Record<EyeColor, RGB> = {
  dark: hexToRgb('#1A1208'),
  brown: hexToRgb('#7A4A2A'),
  blue: hexToRgb('#2575FC'),
  emerald: hexToRgb('#2E8B57'),
  amber: hexToRgb('#D48806'),
  violet: hexToRgb('#8A2BE2'),
};

interface BodyAnchor {
  headCx: number;
  headTopY: number;
}

interface HairAnchor {
  anchorCx: number;
  anchorTopY: number;
  offsetX: number;
  offsetY: number;
  hasBackLayer?: boolean;
}

const BODY_ANCHORS: Record<Gender, Record<CharacterSpritePose, BodyAnchor>> = {
  male: {
    idle: { headCx: 64, headTopY: 20 },
    walk1: { headCx: 64, headTopY: 20 },
    walk2: { headCx: 63, headTopY: 20 },
    sheepish: { headCx: 60, headTopY: 20 },
    action: { headCx: 59, headTopY: 25 },
    jump: { headCx: 69, headTopY: 21 },
    hurt: { headCx: 50, headTopY: 24 },
    cheer: { headCx: 64, headTopY: 22 },
  },
  female: {
    idle: { headCx: 64, headTopY: 20 },
    walk1: { headCx: 64, headTopY: 20 },
    walk2: { headCx: 63, headTopY: 20 },
    sheepish: { headCx: 60, headTopY: 20 },
    action: { headCx: 59, headTopY: 25 },
    jump: { headCx: 69, headTopY: 21 },
    hurt: { headCx: 50, headTopY: 24 },
    cheer: { headCx: 63, headTopY: 22 },
  },
};

const HAIR_ANCHORS: Record<Gender, Record<string, HairAnchor>> = {
  male: {
    short: { anchorCx: 64, anchorTopY: 12, offsetX: 0, offsetY: -2 },
    swept: { anchorCx: 63, anchorTopY: 12, offsetX: 0, offsetY: -2 },
    spiky: { anchorCx: 65, anchorTopY: 12, offsetX: 0, offsetY: -6 },
    curly: { anchorCx: 58, anchorTopY: 12, offsetX: -1, offsetY: -5 },
    wavy: { anchorCx: 64, anchorTopY: 12, offsetX: 0, offsetY: -2 },
  },
  female: {
    bob: { anchorCx: 64, anchorTopY: 12, offsetX: 0, offsetY: -2 },
    long: { anchorCx: 66, anchorTopY: 12, offsetX: 1, offsetY: -2, hasBackLayer: true },
    ponytail: { anchorCx: 64, anchorTopY: 12, offsetX: -3, offsetY: -5 },
    braids: { anchorCx: 64, anchorTopY: 12, offsetX: 0, offsetY: -2 },
    pixie: { anchorCx: 63, anchorTopY: 12, offsetX: 0, offsetY: -2 },
  },
};

const ALL_POSES: CharacterSpritePose[] = [
  'idle',
  'walk1',
  'walk2',
  'sheepish',
  'action',
  'jump',
  'hurt',
  'cheer',
];

const imageCache = new Map<string, HTMLImageElement>();
const compositeCache = new Map<string, HTMLCanvasElement>();
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

export function subscribeCharacterSpritesLoaded(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function loadImg(src: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => notifyListeners();
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function resolveValidHairStyle(gender: Gender, hairStyle: string): string {
  const map = HAIR_ANCHORS[gender];
  if (map[hairStyle]) return hairStyle;
  return gender === 'male' ? 'short' : 'bob';
}

export function preloadCharacterSprites(config: CharacterConfig): void {
  if (typeof window === 'undefined') return;
  const gender: Gender = config.gender === 'female' ? 'female' : 'male';
  const hairStyle = resolveValidHairStyle(gender, config.hairStyle);
  for (const pose of ALL_POSES) {
    loadImg(`/images/character/${gender}/${pose}.webp`);
  }
  loadImg(`/images/character/hair/${gender}/${hairStyle}.webp`);
  if (HAIR_ANCHORS[gender][hairStyle]?.hasBackLayer) {
    loadImg(`/images/character/hair/${gender}/${hairStyle}-back.webp`);
  }
}

function sampleRamp(ramp: ToneRamp, tNorm: number): RGB {
  if (tNorm <= 0.35) {
    return lerpRgb(ramp.deepShadow, ramp.shadow, clamp01(tNorm / 0.35));
  }
  if (tNorm <= 0.72) {
    return lerpRgb(ramp.shadow, ramp.base, clamp01((tNorm - 0.35) / 0.37));
  }
  return lerpRgb(ramp.base, ramp.highlight, clamp01((tNorm - 0.72) / 0.28));
}

function tintBodyCanvas(
  bodyImg: HTMLImageElement,
  skinTone: SkinTone,
  eyeColor: EyeColor,
  pose: CharacterSpritePose,
  headCx: number,
  headTopY: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CHARACTER_SPRITE_SIZE;
  canvas.height = CHARACTER_SPRITE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bodyImg, 0, 0, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);

  const imgData = ctx.getImageData(0, 0, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);
  const data = imgData.data;
  const ramp = SKIN_RAMPS[skinTone] ?? SKIN_RAMPS.medium_light;
  const iris = EYE_COLORS[eyeColor] ?? EYE_COLORS.dark;
  const tintEyes = eyeColor !== 'dark' && (pose === 'idle' || pose === 'walk1' || pose === 'walk2');

  // Eye bounding window relative to head anchor
  const eyeX0 = headCx - 8;
  const eyeX1 = headCx + 15;
  const eyeY0 = headTopY + 13;
  const eyeY1 = headTopY + 23;

  for (let y = 0; y < CHARACTER_SPRITE_SIZE; y++) {
    const row = y * CHARACTER_SPRITE_SIZE;
    for (let x = 0; x < CHARACTER_SPRITE_SIZE; x++) {
      const idx = (row + x) * 4;
      const a = data[idx + 3];
      if (a < 24) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Optional subtle eye-iris tinting on dark pupil pixels inside eye region
      if (tintEyes && x >= eyeX0 && x <= eyeX1 && y >= eyeY0 && y <= eyeY1) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum < 72 && r >= b - 8) {
          // Tint lower/mid iris while keeping dark top eyelash contrast
          data[idx] = Math.round(r * 0.25 + iris.r * 0.75);
          data[idx + 1] = Math.round(g * 0.25 + iris.g * 0.75);
          data[idx + 2] = Math.round(b * 0.25 + iris.b * 0.75);
          continue;
        }
      }

      // Skin pixel detection: strictly warm peach (R > G >= B), excludes white shirt (low S),
      // olive green pants/skirt/bow (G >= R), black shoes & dark outlines (low V).
      if (r <= g || g < b) continue;
      const rf = r / 255;
      const gf = g / 255;
      const bf = b / 255;
      const delta = rf - bf;
      if (delta < 0.05) continue;

      const s = delta / rf;
      const v = rf;
      const hDeg = 60 * ((gf - bf) / delta);

      if (hDeg < 6 || hDeg > 42 || s < 0.17 || s > 0.72 || v < 0.44) continue;

      const wHue = smoothstep(6, 12, hDeg) * (1 - smoothstep(35, 42, hDeg));
      const wSat = smoothstep(0.17, 0.25, s);
      const wVal = smoothstep(0.44, 0.54, v);
      const weight = wHue * wSat * wVal;
      if (weight <= 0.01) continue;

      const tNorm = clamp01((v - 0.48) / (0.96 - 0.48));
      const target = sampleRamp(ramp, tNorm);
      data[idx] = Math.round(r + (target.r - r) * weight);
      data[idx + 1] = Math.round(g + (target.g - g) * weight);
      data[idx + 2] = Math.round(b + (target.b - b) * weight);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function tintHairCanvas(
  hairImg: HTMLImageElement,
  hairColor: HairColor
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CHARACTER_SPRITE_SIZE;
  canvas.height = CHARACTER_SPRITE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(hairImg, 0, 0, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);

  const imgData = ctx.getImageData(0, 0, CHARACTER_SPRITE_SIZE, CHARACTER_SPRITE_SIZE);
  const data = imgData.data;
  const ramp = HAIR_RAMPS[hairColor] ?? HAIR_RAMPS.black;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 24) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

    // Keep bold dark #1A1208 pixel-art outlines crisp & dark!
    if (lum < 0.21) continue;

    const weight = smoothstep(0.21, 0.30, lum);
    const tNorm = clamp01((lum - 0.25) / (0.82 - 0.25));
    const target = sampleRamp(ramp, tNorm);
    data[i] = Math.round(r + (target.r - r) * weight);
    data[i + 1] = Math.round(g + (target.g - g) * weight);
    data[i + 2] = Math.round(b + (target.b - b) * weight);
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Returns a cached 128x128 composited 16-bit character canvas for the given
 * customization config & pose, or `null` while sprites are still loading.
 */
export function getCompositeCharacterCanvas(
  config: CharacterConfig,
  pose: CharacterSpritePose
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const gender: Gender = config.gender === 'female' ? 'female' : 'male';
  const skinTone: SkinTone = config.skinTone || 'medium_light';
  const hairStyle = resolveValidHairStyle(gender, config.hairStyle);
  const hairColor: HairColor = config.hairColor || 'black';
  const eyeColor: EyeColor = config.eyeColor || 'dark';

  const key = `${gender}|${pose}|${skinTone}|${hairStyle}|${hairColor}|${eyeColor}`;
  const cached = compositeCache.get(key);
  if (cached) return cached;

  const bodyImg = loadImg(`/images/character/${gender}/${pose}.webp`);
  const hairImg = loadImg(`/images/character/hair/${gender}/${hairStyle}.webp`);
  const hairAnchor = HAIR_ANCHORS[gender][hairStyle];
  const backHairImg = hairAnchor?.hasBackLayer
    ? loadImg(`/images/character/hair/${gender}/${hairStyle}-back.webp`)
    : null;

  if (!bodyImg || !hairImg || (hairAnchor?.hasBackLayer && !backHairImg)) {
    return null;
  }

  const bodyAnchor = BODY_ANCHORS[gender][pose];
  const hairDx = bodyAnchor.headCx - hairAnchor.anchorCx + hairAnchor.offsetX;
  const hairDy = bodyAnchor.headTopY - hairAnchor.anchorTopY + hairAnchor.offsetY;

  const canvas = document.createElement('canvas');
  canvas.width = CHARACTER_SPRITE_SIZE;
  canvas.height = CHARACTER_SPRITE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  // 1. Optional back-hair layer (e.g. female long hair behind neck & green bow)
  if (backHairImg) {
    const tintedBack = tintHairCanvas(backHairImg, hairColor);
    ctx.drawImage(tintedBack, hairDx, hairDy);
  }

  // 2. Skin-tinted & eye-tinted body pose
  const tintedBody = tintBodyCanvas(
    bodyImg,
    skinTone,
    eyeColor,
    pose,
    bodyAnchor.headCx,
    bodyAnchor.headTopY
  );
  ctx.drawImage(tintedBody, 0, 0);

  // 3. Hair-tinted front hairpiece locked to head anchor
  const tintedHair = tintHairCanvas(hairImg, hairColor);
  ctx.drawImage(tintedHair, hairDx, hairDy);

  // Cap cache size cleanly so memory never grows unbounded during wardrobe browsing
  if (compositeCache.size > 240) {
    compositeCache.clear();
  }
  compositeCache.set(key, canvas);
  return canvas;
}
