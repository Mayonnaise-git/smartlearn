import type {
  CharacterConfig,
  Expression,
  EyeColor,
  Gender,
  HairColor,
  SkinTone,
} from '@/components/character/PixelCharacter';

export type CharacterSpritePose =
  | 'idle'
  | 'cheerful'
  | 'focused'
  | 'cool'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'walk4'
  | 'walk5'
  | 'walk6'
  | 'walk7'
  | 'walk8'
  | 'run1'
  | 'run2'
  | 'run3'
  | 'run4'
  | 'run5'
  | 'run6'
  | 'run7'
  | 'run8'
  | 'jump1'
  | 'jump2'
  | 'jump3'
  | 'jump4'
  | 'jump5'
  | 'jump6'
  | 'jump7'
  | 'jump8'
  | 'inspect_pickup'
  | 'combat_prep'
  | 'sword_idle'
  | 'sword_atk1'
  | 'sword_atk2'
  | 'sword_atk3'
  | 'staff_hold'
  | 'chant'
  | 'dance1'
  | 'dance2'
  | 'cannon_reload'
  | 'cannon_whack'
  | 'push'
  | 'pull_lever'
  | 'slash_high'
  | 'slash_low'
  | 'cannon_fire'
  | 'kneel'
  | 'sheepish'
  | 'action'
  | 'hurt'
  | 'cheer';

// Razor-sharp 2x integer-scaled 16-bit lossless WebP canvas size
export const CHARACTER_SPRITE_SIZE = 160;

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

function rgbToHex(rgb: RGB): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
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

// Exact crown-measured anchors on the 160x160 lossless 16-bit sprites
const BODY_ANCHORS: Record<Gender, Record<CharacterSpritePose, BodyAnchor>> = {
  male: {
    idle: { headCx: 80, headTopY: 28 },
    cheerful: { headCx: 80, headTopY: 28 },
    focused: { headCx: 80, headTopY: 28 },
    cool: { headCx: 80, headTopY: 28 },
    walk1: { headCx: 80, headTopY: 28 },
    walk2: { headCx: 80, headTopY: 29 },
    walk3: { headCx: 80, headTopY: 27 },
    walk4: { headCx: 80, headTopY: 27 },
    walk5: { headCx: 80, headTopY: 28 },
    walk6: { headCx: 80, headTopY: 29 },
    walk7: { headCx: 80, headTopY: 28 },
    walk8: { headCx: 80, headTopY: 27 },
    run1: { headCx: 80, headTopY: 34 },
    run2: { headCx: 80, headTopY: 34 },
    run3: { headCx: 80, headTopY: 33 },
    run4: { headCx: 80, headTopY: 31 },
    run5: { headCx: 80, headTopY: 34 },
    run6: { headCx: 80, headTopY: 33 },
    run7: { headCx: 80, headTopY: 34 },
    run8: { headCx: 80, headTopY: 31 },
    jump1: { headCx: 80, headTopY: 43 },
    jump2: { headCx: 80, headTopY: 18 },
    jump3: { headCx: 80, headTopY: 20 },
    jump4: { headCx: 80, headTopY: 31 },
    jump5: { headCx: 80, headTopY: 33 },
    jump6: { headCx: 80, headTopY: 26 },
    jump7: { headCx: 80, headTopY: 41 },
    jump8: { headCx: 80, headTopY: 28 },
    inspect_pickup: { headCx: 84, headTopY: 34 },
    combat_prep: { headCx: 82, headTopY: 34 },
    sword_idle: { headCx: 68, headTopY: 28 },
    sword_atk1: { headCx: 100, headTopY: 30 },
    sword_atk2: { headCx: 52, headTopY: 34 },
    sword_atk3: { headCx: 82, headTopY: 32 },
    staff_hold: { headCx: 64, headTopY: 36 },
    chant: { headCx: 70, headTopY: 32 },
    dance1: { headCx: 76, headTopY: 32 },
    dance2: { headCx: 80, headTopY: 30 },
    cannon_reload: { headCx: 78, headTopY: 32 },
    cannon_whack: { headCx: 79, headTopY: 32 },
    push: { headCx: 80, headTopY: 32 },
    pull_lever: { headCx: 80, headTopY: 28 },
    slash_high: { headCx: 84, headTopY: 32 },
    slash_low: { headCx: 82, headTopY: 38 },
    cannon_fire: { headCx: 70, headTopY: 30 },
    kneel: { headCx: 78, headTopY: 40 },
    sheepish: { headCx: 76, headTopY: 28 },
    action: { headCx: 74, headTopY: 34 },
    hurt: { headCx: 64, headTopY: 32 },
    cheer: { headCx: 80, headTopY: 30 },
  },
  female: {
    idle: { headCx: 80, headTopY: 28 },
    cheerful: { headCx: 80, headTopY: 28 },
    focused: { headCx: 80, headTopY: 28 },
    cool: { headCx: 80, headTopY: 28 },
    walk1: { headCx: 80, headTopY: 28 },
    walk2: { headCx: 80, headTopY: 33 },
    walk3: { headCx: 80, headTopY: 28 },
    walk4: { headCx: 80, headTopY: 26 },
    walk5: { headCx: 80, headTopY: 28 },
    walk6: { headCx: 80, headTopY: 33 },
    walk7: { headCx: 80, headTopY: 28 },
    walk8: { headCx: 80, headTopY: 26 },
    run1: { headCx: 80, headTopY: 35 },
    run2: { headCx: 80, headTopY: 35 },
    run3: { headCx: 80, headTopY: 33 },
    run4: { headCx: 80, headTopY: 33 },
    run5: { headCx: 80, headTopY: 35 },
    run6: { headCx: 80, headTopY: 33 },
    run7: { headCx: 80, headTopY: 32 },
    run8: { headCx: 80, headTopY: 35 },
    jump1: { headCx: 80, headTopY: 45 },
    jump2: { headCx: 80, headTopY: 23 },
    jump3: { headCx: 80, headTopY: 23 },
    jump4: { headCx: 80, headTopY: 38 },
    jump5: { headCx: 80, headTopY: 35 },
    jump6: { headCx: 80, headTopY: 27 },
    jump7: { headCx: 80, headTopY: 42 },
    jump8: { headCx: 80, headTopY: 28 },
    inspect_pickup: { headCx: 84, headTopY: 32 },
    combat_prep: { headCx: 84, headTopY: 32 },
    sword_idle: { headCx: 66, headTopY: 28 },
    sword_atk1: { headCx: 100, headTopY: 30 },
    sword_atk2: { headCx: 54, headTopY: 34 },
    sword_atk3: { headCx: 84, headTopY: 32 },
    staff_hold: { headCx: 64, headTopY: 36 },
    chant: { headCx: 72, headTopY: 32 },
    dance1: { headCx: 74, headTopY: 32 },
    dance2: { headCx: 80, headTopY: 30 },
    cannon_reload: { headCx: 78, headTopY: 30 },
    cannon_whack: { headCx: 80, headTopY: 32 },
    push: { headCx: 82, headTopY: 34 },
    pull_lever: { headCx: 82, headTopY: 28 },
    slash_high: { headCx: 84, headTopY: 32 },
    slash_low: { headCx: 80, headTopY: 36 },
    cannon_fire: { headCx: 68, headTopY: 30 },
    kneel: { headCx: 76, headTopY: 40 },
    sheepish: { headCx: 76, headTopY: 28 },
    action: { headCx: 74, headTopY: 34 },
    hurt: { headCx: 64, headTopY: 32 },
    cheer: { headCx: 80, headTopY: 30 },
  },
};

const HAIR_ANCHORS: Record<Gender, Record<string, HairAnchor>> = {
  male: {
    short: { anchorCx: 80, anchorTopY: 14, offsetX: 0, offsetY: -4 },
    swept: { anchorCx: 80, anchorTopY: 14, offsetX: 0, offsetY: -4 },
    spiky: { anchorCx: 80, anchorTopY: 14, offsetX: 0, offsetY: -10 },
    curly: { anchorCx: 80, anchorTopY: 14, offsetX: -1, offsetY: -8 },
    wavy: { anchorCx: 80, anchorTopY: 14, offsetX: -1, offsetY: -4 },
  },
  female: {
    bob: { anchorCx: 80, anchorTopY: 14, offsetX: -1, offsetY: -4 },
    long: { anchorCx: 82, anchorTopY: 14, offsetX: 0, offsetY: -4, hasBackLayer: true },
    ponytail: { anchorCx: 80, anchorTopY: 14, offsetX: -4, offsetY: -8 },
    braids: { anchorCx: 80, anchorTopY: 14, offsetX: 0, offsetY: -4 },
    pixie: { anchorCx: 80, anchorTopY: 14, offsetX: 0, offsetY: -4 },
  },
};

const ALL_POSES: CharacterSpritePose[] = [
  'idle',
  'cheerful',
  'focused',
  'cool',
  'walk1',
  'walk2',
  'walk3',
  'walk4',
  'walk5',
  'walk6',
  'walk7',
  'walk8',
  'run1',
  'run2',
  'run3',
  'run4',
  'run5',
  'run6',
  'run7',
  'run8',
  'jump1',
  'jump2',
  'jump3',
  'jump4',
  'jump5',
  'jump6',
  'jump7',
  'jump8',
  'inspect_pickup',
  'combat_prep',
  'sword_idle',
  'sword_atk1',
  'sword_atk2',
  'sword_atk3',
  'staff_hold',
  'chant',
  'dance1',
  'dance2',
  'cannon_reload',
  'cannon_whack',
  'push',
  'pull_lever',
  'slash_high',
  'slash_low',
  'cannon_fire',
  'kneel',
  'sheepish',
  'action',
  'hurt',
  'cheer',
];

// Cache-busting version string so browsers immediately pick up crisp 160x160 lossless 8-frame WebPs
const ASSET_V = 'v10';

const imageCache = new Map<string, HTMLImageElement>();
const imageRetryCounts = new Map<string, number>();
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
    img.onload = () => {
      imageRetryCounts.delete(src);
      notifyListeners();
    };
    img.onerror = () => {
      const retries = imageRetryCounts.get(src) ?? 0;
      if (retries < 2) {
        imageRetryCounts.set(src, retries + 1);
        imageCache.delete(src);
        window.setTimeout(() => notifyListeners(), 350 * (retries + 1));
      }
    };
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
    loadImg(`/images/character/${gender}/${pose}.webp?${ASSET_V}`);
  }
  loadImg(`/images/character/hair/${gender}/${hairStyle}.webp?${ASSET_V}`);
  if (HAIR_ANCHORS[gender][hairStyle]?.hasBackLayer) {
    loadImg(`/images/character/hair/${gender}/${hairStyle}-back.webp?${ASSET_V}`);
  }
}

/** Preloads both genders' idle/expression poses and all 10 hair overlays for instant 0ms Wardrobe switching (zero flicker). */
export function preloadAllWardrobeSprites(): void {
  if (typeof window === 'undefined') return;
  for (const gender of ['male', 'female'] as const) {
    for (const pose of ['idle', 'cheerful', 'focused', 'cool'] as const) {
      loadImg(`/images/character/${gender}/${pose}.webp?${ASSET_V}`);
    }
    for (const [style, anchor] of Object.entries(HAIR_ANCHORS[gender])) {
      loadImg(`/images/character/hair/${gender}/${style}.webp?${ASSET_V}`);
      if (anchor.hasBackLayer) {
        loadImg(`/images/character/hair/${gender}/${style}-back.webp?${ASSET_V}`);
      }
    }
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
  hairColor: HairColor,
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
  const browColor = (HAIR_RAMPS[hairColor] ?? HAIR_RAMPS.black).shadow;
  const iris = EYE_COLORS[eyeColor] ?? EYE_COLORS.dark;
  const tintEyes =
    eyeColor !== 'dark' &&
    (pose === 'idle' || pose === 'focused' || pose === 'walk1' || pose === 'walk2');
  const tintBrows = pose === 'idle' || pose === 'focused' || pose === 'walk1' || pose === 'walk2';

  // Exact pixel-mapped face regions on 160x160 sprites:
  // Eyebrows: dy = 18..21  |  Top Eyelash: dy = 24..25  |  Iris/Pupil: dy = 26..31
  const browY0 = headTopY + 17;
  const browY1 = headTopY + 21;
  const eyeY0 = headTopY + 26;
  const eyeY1 = headTopY + 31;
  const leftEyeX0 = headCx - 4;
  const leftEyeX1 = headCx + 5;
  const rightEyeX0 = headCx + 9;
  const rightEyeX1 = headCx + 16;

  for (let y = 0; y < CHARACTER_SPRITE_SIZE; y++) {
    const row = y * CHARACTER_SPRITE_SIZE;
    for (let x = 0; x < CHARACTER_SPRITE_SIZE; x++) {
      const idx = (row + x) * 4;
      const a = data[idx + 3];
      if (a < 24) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // 1. Sync eyebrows subtly with hair color (never eye color!)
      if (
        tintBrows &&
        y >= browY0 &&
        y <= browY1 &&
        x >= headCx - 6 &&
        x <= headCx + 17 &&
        lum < 125
      ) {
        data[idx] = Math.round(r * 0.25 + browColor.r * 0.75);
        data[idx + 1] = Math.round(g * 0.25 + browColor.g * 0.75);
        data[idx + 2] = Math.round(b * 0.25 + browColor.b * 0.75);
        continue;
      }

      // 2. Surgical eye-iris tinting strictly inside the iris band (dy=26..31, never eyebrows or upper lid!)
      const inEyeX =
        (x >= leftEyeX0 && x <= leftEyeX1) || (x >= rightEyeX0 && x <= rightEyeX1);
      if (tintEyes && inEyeX && y >= eyeY0 && y <= eyeY1) {
        // Skip eye-white pixels (bright) and warm skin pixels
        const isEyeWhite = r > 205 && g > 205 && b > 205;
        const isSkinPixel = r > 175 && g > 120 && r - b > 35;
        if (!isEyeWhite && !isSkinPixel && lum < 125) {
          // Keep lower/mid iris rich in chosen eye color while keeping dark depth
          const blend = y >= headTopY + 28 ? 0.85 : 0.65;
          data[idx] = Math.round(r * (1 - blend) + iris.r * blend);
          data[idx + 1] = Math.round(g * (1 - blend) + iris.g * blend);
          data[idx + 2] = Math.round(b * (1 - blend) + iris.b * blend);
          continue;
        }
      }

      // 3. Skin pixel detection: strictly warm peach (R > G >= B), excludes white shirt (low S),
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

/**
 * Renders crisp 16-bit facial expression overlays directly on the character's face
 * (aligned to the exact 2x logical pixel grid of the 160x160 sprite).
 */
function applyFacialExpression(
  ctx: CanvasRenderingContext2D,
  expression: Expression,
  skinTone: SkinTone,
  hairColor: HairColor,
  headCx: number,
  headTopY: number
): void {
  if (expression === 'classic') return;

  const skin = SKIN_RAMPS[skinTone] ?? SKIN_RAMPS.medium_light;
  const brow = (HAIR_RAMPS[hairColor] ?? HAIR_RAMPS.black).deepShadow;
  const skinBaseHex = rgbToHex(skin.base);
  const skinShadowHex = rgbToHex(skin.shadow);
  const browHex = rgbToHex(brow);

  if (expression === 'cheerful') {
    // Warm rosy cheek pixel blushes
    ctx.fillStyle = 'rgba(244, 114, 182, 0.36)';
    ctx.fillRect(headCx - 6, headTopY + 32, 4, 2);
    ctx.fillRect(headCx + 12, headTopY + 32, 4, 2);

    // Bright happy 16-bit open smile (replaces neutral straight mouth at dy=36..39)
    ctx.fillStyle = skinBaseHex;
    ctx.fillRect(headCx + 1, headTopY + 36, 10, 4);
    ctx.fillStyle = '#3B1D14';
    ctx.fillRect(headCx + 1, headTopY + 36, 10, 2);
    ctx.fillRect(headCx + 2, headTopY + 38, 8, 2);
    ctx.fillStyle = '#FFF7ED';
    ctx.fillRect(headCx + 2, headTopY + 36, 8, 2);
    ctx.fillStyle = '#F87171';
    ctx.fillRect(headCx + 4, headTopY + 38, 4, 2);
    return;
  }

  if (expression === 'focused') {
    // Clear neutral brows cleanly with skin tone, then draw sharp determined angled brows
    ctx.fillStyle = skinBaseHex;
    ctx.fillRect(headCx - 6, headTopY + 18, 10, 4);
    ctx.fillRect(headCx + 10, headTopY + 18, 8, 4);

    ctx.fillStyle = browHex;
    // Left angled brow (sloping down toward bridge of nose)
    ctx.fillRect(headCx - 4, headTopY + 18, 6, 2);
    ctx.fillRect(headCx + 0, headTopY + 20, 6, 2);
    // Right angled brow (sloping down toward bridge of nose)
    ctx.fillRect(headCx + 10, headTopY + 20, 6, 2);
    ctx.fillRect(headCx + 12, headTopY + 18, 6, 2);

    // Determined confident half-smirk
    ctx.fillStyle = skinBaseHex;
    ctx.fillRect(headCx + 2, headTopY + 36, 8, 4);
    ctx.fillStyle = skinShadowHex;
    ctx.fillRect(headCx + 2, headTopY + 38, 6, 2);
    ctx.fillStyle = '#3B1D14';
    ctx.fillRect(headCx + 6, headTopY + 36, 4, 2);
    return;
  }

  if (expression === 'cool') {
    // Crisp 16-bit retro sunglasses aligned cleanly over both eyes (dy=24..31)
    const sx = headCx - 6;
    const sy = headTopY + 24;
    // Dark rim & bridge
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(sx, sy, 24, 2);          // top frame bar
    ctx.fillRect(sx + 1, sy + 2, 10, 6);  // left lens
    ctx.fillRect(sx + 13, sy + 2, 10, 6); // right lens
    ctx.fillRect(sx + 11, sy + 2, 2, 2);  // nose bridge
    // Deep slate lens interior
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(sx + 2, sy + 2, 8, 4);
    ctx.fillRect(sx + 14, sy + 2, 8, 4);
    // Crisp cyan diagonal pixel lens glints
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(sx + 3, sy + 2, 4, 2);
    ctx.fillRect(sx + 5, sy + 4, 2, 2);
    ctx.fillRect(sx + 15, sy + 2, 4, 2);
    ctx.fillRect(sx + 17, sy + 4, 2, 2);
    // Cool subtle smirk
    ctx.fillStyle = skinBaseHex;
    ctx.fillRect(headCx + 2, headTopY + 36, 8, 4);
    ctx.fillStyle = '#3B1D14';
    ctx.fillRect(headCx + 3, headTopY + 38, 6, 2);
    ctx.fillRect(headCx + 9, headTopY + 36, 2, 2);
  }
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

export interface LeftHandWeaponAnchor {
  /** Exact X pixel coordinate of the closed left fist center on the 160x160 sprite */
  x: number;
  /** Exact Y pixel coordinate of the closed left fist center on the 160x160 sprite */
  y: number;
  /** Natural wrist rotation in radians (CW positive, matching Canvas2D rotate) */
  angleRad: number;
}

/**
 * Pixel-verified per-frame LEFT-HAND grip anchors on 160x160 motion sprites
 * so the Arcane Blade handle passes strictly THROUGH the closed left fist (zero floating/drifting!).
 */
const LEFT_HAND_ANCHORS: Record<Gender, Partial<Record<CharacterSpritePose, LeftHandWeaponAnchor>>> = {
  male: {
    walk1: { x: 112, y: 104, angleRad: (24 * Math.PI) / 180 },
    walk2: { x: 100, y: 103, angleRad: (24 * Math.PI) / 180 },
    walk3: { x: 97, y: 98, angleRad: (24 * Math.PI) / 180 },
    walk4: { x: 98, y: 95, angleRad: (24 * Math.PI) / 180 },
    walk5: { x: 110, y: 106, angleRad: (24 * Math.PI) / 180 },
    walk6: { x: 96, y: 87, angleRad: (24 * Math.PI) / 180 },
    walk7: { x: 96, y: 93, angleRad: (24 * Math.PI) / 180 },
    walk8: { x: 113, y: 102, angleRad: (24 * Math.PI) / 180 },
    run1: { x: 109, y: 85, angleRad: (10 * Math.PI) / 180 },
    run2: { x: 95, y: 89, angleRad: (10 * Math.PI) / 180 },
    run3: { x: 94, y: 83, angleRad: (10 * Math.PI) / 180 },
    run4: { x: 108, y: 78, angleRad: (10 * Math.PI) / 180 },
    run5: { x: 105, y: 90, angleRad: (10 * Math.PI) / 180 },
    run6: { x: 97, y: 94, angleRad: (10 * Math.PI) / 180 },
    run7: { x: 95, y: 82, angleRad: (10 * Math.PI) / 180 },
    run8: { x: 107, y: 82, angleRad: (10 * Math.PI) / 180 },
    jump1: { x: 95, y: 74, angleRad: (18 * Math.PI) / 180 },
    jump2: { x: 112, y: 49, angleRad: (-12 * Math.PI) / 180 },
    jump3: { x: 114, y: 47, angleRad: (-10 * Math.PI) / 180 },
    jump4: { x: 104, y: 103, angleRad: (14 * Math.PI) / 180 },
    jump5: { x: 109, y: 105, angleRad: (14 * Math.PI) / 180 },
    jump6: { x: 107, y: 97, angleRad: (16 * Math.PI) / 180 },
    jump7: { x: 104, y: 109, angleRad: (20 * Math.PI) / 180 },
    jump8: { x: 97, y: 100, angleRad: (22 * Math.PI) / 180 },
  },
  female: {
    walk1: { x: 106, y: 102, angleRad: (24 * Math.PI) / 180 },
    walk2: { x: 101, y: 107, angleRad: (24 * Math.PI) / 180 },
    walk3: { x: 98, y: 98, angleRad: (24 * Math.PI) / 180 },
    walk4: { x: 105, y: 100, angleRad: (24 * Math.PI) / 180 },
    walk5: { x: 106, y: 103, angleRad: (24 * Math.PI) / 180 },
    walk6: { x: 101, y: 107, angleRad: (24 * Math.PI) / 180 },
    walk7: { x: 98, y: 100, angleRad: (24 * Math.PI) / 180 },
    walk8: { x: 105, y: 100, angleRad: (24 * Math.PI) / 180 },
    run1: { x: 104, y: 87, angleRad: (10 * Math.PI) / 180 },
    run2: { x: 94, y: 87, angleRad: (10 * Math.PI) / 180 },
    run3: { x: 99, y: 90, angleRad: (10 * Math.PI) / 180 },
    run4: { x: 105, y: 82, angleRad: (10 * Math.PI) / 180 },
    run5: { x: 103, y: 90, angleRad: (10 * Math.PI) / 180 },
    run6: { x: 95, y: 90, angleRad: (10 * Math.PI) / 180 },
    run7: { x: 100, y: 89, angleRad: (10 * Math.PI) / 180 },
    run8: { x: 105, y: 86, angleRad: (10 * Math.PI) / 180 },
    jump1: { x: 94, y: 84, angleRad: (18 * Math.PI) / 180 },
    jump2: { x: 100, y: 85, angleRad: (8 * Math.PI) / 180 },
    jump3: { x: 103, y: 93, angleRad: (10 * Math.PI) / 180 },
    jump4: { x: 107, y: 106, angleRad: (14 * Math.PI) / 180 },
    jump5: { x: 108, y: 101, angleRad: (14 * Math.PI) / 180 },
    jump6: { x: 104, y: 96, angleRad: (16 * Math.PI) / 180 },
    jump7: { x: 101, y: 109, angleRad: (20 * Math.PI) / 180 },
    jump8: { x: 98, y: 99, angleRad: (22 * Math.PI) / 180 },
  },
};

export function getLeftHandWeaponAnchor(
  gender: Gender,
  pose: CharacterSpritePose
): LeftHandWeaponAnchor | null {
  return LEFT_HAND_ANCHORS[gender === 'female' ? 'female' : 'male'][pose] ?? null;
}

export function getSkinToneHexRamp(skinTone: SkinTone): {
  base: string;
  highlight: string;
  shadow: string;
} {
  const ramp = SKIN_RAMPS[skinTone] ?? SKIN_RAMPS.medium_light;
  return {
    base: rgbToHex(ramp.base),
    highlight: rgbToHex(ramp.highlight),
    shadow: rgbToHex(ramp.shadow),
  };
}

/**
 * Returns a cached 160x160 composited 16-bit character canvas for the given
 * customization config & pose, or `null` while sprites are still loading.
 */
export function getCompositeCharacterCanvas(
  config: CharacterConfig,
  pose: CharacterSpritePose,
  useExpressionPose = true
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const gender: Gender = config.gender === 'female' ? 'female' : 'male';
  const skinTone: SkinTone = config.skinTone || 'medium_light';
  const hairStyle = resolveValidHairStyle(gender, config.hairStyle);
  const hairColor: HairColor = config.hairColor || 'black';
  const eyeColor: EyeColor = config.eyeColor || 'dark';
  const expression: Expression = config.expression || 'classic';

  // Resolve dedicated expression pose sprite when standing idle in Wardrobe/HUD (not in combat!)
  const resolvedPose: CharacterSpritePose =
    useExpressionPose &&
    pose === 'idle' &&
    (expression === 'cheerful' || expression === 'focused' || expression === 'cool')
      ? expression
      : pose;

  const key = `${gender}|${resolvedPose}|${skinTone}|${hairStyle}|${hairColor}|${eyeColor}|${expression}`;
  const cached = compositeCache.get(key);
  if (cached) return cached;

  const bodyImg = loadImg(`/images/character/${gender}/${resolvedPose}.webp?${ASSET_V}`);
  const hairImg = loadImg(`/images/character/hair/${gender}/${hairStyle}.webp?${ASSET_V}`);
  const hairAnchor = HAIR_ANCHORS[gender][hairStyle];
  const backHairImg = hairAnchor?.hasBackLayer
    ? loadImg(`/images/character/hair/${gender}/${hairStyle}-back.webp?${ASSET_V}`)
    : null;

  if (!bodyImg || !hairImg || (hairAnchor?.hasBackLayer && !backHairImg)) {
    return null;
  }

  const bodyAnchor = BODY_ANCHORS[gender][resolvedPose];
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

  // 2. Skin-tinted, brow-synced & iris-tinted body pose (includes authentic cheerful/focused/cool poses!)
  const tintedBody = tintBodyCanvas(
    bodyImg,
    skinTone,
    eyeColor,
    hairColor,
    resolvedPose,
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
