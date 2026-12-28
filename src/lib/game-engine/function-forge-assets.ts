// Auto-generated Function Forge sprite & stroke-path manifest
// Generated from the 8 chunky retro RPG sprite sheets.

export type ForgeWeaponType = 'sword' | 'bow' | 'staff' | 'dagger' | 'axe';
export type ForgeVisualTier = 'dusk' | 'dread' | 'blight' | 'eden_cursed' | 'eden_cleansed';
export type ForgeStoneRealm = 'dusk' | 'dread' | 'blight' | 'eden';
export type ForgeElement = 'ice' | 'fire' | 'nature' | 'wind' | 'black';

export interface ForgeElementMeta {
  id: ForgeElement;
  label: string;
  colorLabel: string;
  core: string;
  glow: string;
  groove: string;
  weaponTint: string;
  vfxSrc: string;
  badgeClass: string;
  particleColors: [string, string, string];
}

export interface StoneGeometry {
  id: number;
  cx: number;
  cy: number;
  r: number;
}

export interface GlyphAsset {
  id: string;
  symbol: string;
  label: string;
  src: string;
  strokePath: [number, number][];
}

export interface WeaponAsset {
  src: string;
  width: number;
  height: number;
  socketX: number;
  socketY: number;
  socketR: number;
}

export const FORGE_STATIC_ASSETS = {
  workbenchBg: '/images/function-forge/workbench-bg.webp',
  workbenchBgChestOpen: '/images/function-forge/workbench-bg-chest-open.webp',
  chestBaseOpen: '/images/function-forge/chest-base-open.webp',
  chestLidOpen: '/images/function-forge/chest-lid-open.png',
  chestLidClosed: '/images/function-forge/chest-lid-closed.png',
  handLeftSteady: '/images/function-forge/hands/left-steady.png',
  handLeftGrip: '/images/function-forge/hands/left-grip.webp',
  handRightChisel: '/images/function-forge/hands/right-chisel.png',
  handRightCarve: '/images/function-forge/hands/right-carve.png',
  handRightEmbed: '/images/function-forge/hands/right-embed.png',
  handLeftSteadyFemale: '/images/function-forge/hands/left-steady-female.webp',
  handLeftGripFemale: '/images/function-forge/hands/left-grip-female.webp',
  handRightChiselFemale: '/images/function-forge/hands/right-chisel-female.webp',
  handRightEmbedFemale: '/images/function-forge/hands/right-embed-female.webp',
  handSmith: '/images/function-forge/hands/smith-left-open.webp',
  handSmithRelease: '/images/function-forge/hands/smith-left-release.webp',
  handSmithGrip: '/images/function-forge/hands/smith-left-grip.webp',
  handSmithThumbsUp: '/images/function-forge/hands/smith-left-thumbs-up.webp',
  handSmithThumbsDown: '/images/function-forge/hands/smith-left-thumbs-down.webp',
  handSmithForearm: '/images/function-forge/hands/smith-forearm.webp',
  handSmithGrip1: '/images/function-forge/hands/smith-grip-1.png',
  handSmithGrip2: '/images/function-forge/hands/smith-grip-2.png',
  handSmithGrip3: '/images/function-forge/hands/smith-grip-3.png',
  crowFlyIn: '/images/function-forge/crow/fly-in.png',
  crowPerchCaw: '/images/function-forge/crow/perch-caw.png',
  crowTakeoffCaw: '/images/function-forge/crow/takeoff-caw.png',
  crowFlyOut: '/images/function-forge/crow/fly-out.png',
  vfxChiselSparks: '/images/function-forge/vfx/chisel-sparks.png',
  vfxSocketIgnition: '/images/function-forge/vfx/socket-ignition.webp',
  vfxRuneCrack: '/images/function-forge/vfx/rune-crack.png',
  vfxEdenPurify: '/images/function-forge/vfx/eden-purify.webp',
  vfxElemIce: '/images/function-forge/vfx/elem-ice.png',
  vfxElemFire: '/images/function-forge/vfx/elem-fire.png',
  vfxElemNature: '/images/function-forge/vfx/elem-nature.png',
  vfxElemWind: '/images/function-forge/vfx/elem-wind.png',
  vfxElemBlack: '/images/function-forge/vfx/elem-black.png',
  professorIcon: '/images/prof-smith-icon.png',
  professorCard: '/images/prof-smith-card.png',
  realmCursedThumb: '/images/realms/function-forge-easy-cursed.png',
  realmPurifiedThumb: '/images/realms/function-forge-easy-purified.png',
  endingSmithUndecided: '/images/function-forge/endings/smith-undecided.webp',
  endingSmithThumbsUp: '/images/function-forge/endings/smith-thumbs-up.webp',
  endingSmithHandshake: '/images/function-forge/endings/smith-handshake.webp',
  endingSmithHandshakeClasp: '/images/function-forge/endings/smith-handshake-clasp.webp',
  endingAdventurerHandshake: '/images/function-forge/endings/adventurer-handshake.webp',
  endingAdventurerHandshakeFemale: '/images/function-forge/endings/adventurer-handshake-female.webp',
  endingSmithPissed: '/images/function-forge/endings/smith-pissed.webp',
  endingSmithThumbsDown: '/images/function-forge/endings/smith-thumbs-down.webp',
  endingSmithBonk: '/images/function-forge/endings/smith-bonk.webp',
  endingAdventurerHeadPain: '/images/function-forge/endings/adventurer-head-pain.webp',
  endingAdventurerHeadPainFemale: '/images/function-forge/endings/adventurer-head-pain-female.webp',
} as const;

export const FORGE_ENDING_SPRITE_URLS = {
  smithUndecided: FORGE_STATIC_ASSETS.endingSmithUndecided,
  smithThumbsUp: FORGE_STATIC_ASSETS.endingSmithThumbsUp,
  smithHandshake: FORGE_STATIC_ASSETS.endingSmithHandshake,
  smithHandshakeClasp: FORGE_STATIC_ASSETS.endingSmithHandshakeClasp,
  adventurerHandshake: FORGE_STATIC_ASSETS.endingAdventurerHandshake,
  adventurerHandshakeFemale: FORGE_STATIC_ASSETS.endingAdventurerHandshakeFemale,
  smithPissed: FORGE_STATIC_ASSETS.endingSmithPissed,
  smithThumbsDown: FORGE_STATIC_ASSETS.endingSmithThumbsDown,
  smithBonk: FORGE_STATIC_ASSETS.endingSmithBonk,
  adventurerHeadPain: FORGE_STATIC_ASSETS.endingAdventurerHeadPain,
  adventurerHeadPainFemale: FORGE_STATIC_ASSETS.endingAdventurerHeadPainFemale,
} as const;

export type ForgeEndingSpriteKey = keyof typeof FORGE_ENDING_SPRITE_URLS;

let endingSpritesPreloaded = false;
const endingSpriteCache = new Map<ForgeEndingSpriteKey, HTMLImageElement>();
const endingSpriteBitmapCache = new Map<ForgeEndingSpriteKey, ImageBitmap>();

/** Preloads & GPU-decodes all 9 HD ending sprites into ImageBitmaps for zero-stutter 60 FPS blits */
export function preloadForgeEndingSprites(): Map<ForgeEndingSpriteKey, HTMLImageElement> {
  if (typeof window === 'undefined') return endingSpriteCache;
  if (!endingSpritesPreloaded) {
    endingSpritesPreloaded = true;
    (Object.entries(FORGE_ENDING_SPRITE_URLS) as [ForgeEndingSpriteKey, string][]).forEach(
      ([key, src]) => {
        if (!endingSpriteCache.has(key)) {
          const img = new Image();
          img.decoding = 'async';
          const promoteToBitmap = () => {
            if (typeof createImageBitmap === 'function' && !endingSpriteBitmapCache.has(key)) {
              createImageBitmap(img)
                .then((bmp) => endingSpriteBitmapCache.set(key, bmp))
                .catch(() => {});
            }
          };
          img.onload = promoteToBitmap;
          img.src = src;
          if (img.complete && img.naturalWidth > 0) {
            promoteToBitmap();
          }
          endingSpriteCache.set(key, img);
        }
      }
    );
  }
  return endingSpriteCache;
}

/** Returns a GPU-decoded ImageBitmap when ready, or the loaded HTMLImageElement fallback */
export function getForgeEndingDrawable(
  key: ForgeEndingSpriteKey
): ImageBitmap | HTMLImageElement | null {
  const bmp = endingSpriteBitmapCache.get(key);
  if (bmp) return bmp;
  const img = endingSpriteCache.get(key);
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

export type WorkshopCameraPhase = 'pov' | 'pullback' | 'reveal' | 'establishing';

export interface WorkshopCameraFrameAsset {
  id: string;
  index: number;
  src: string;
  width: number;
  height: number;
  phase: WorkshopCameraPhase;
  label: string;
}

/**
 * Ordered 30-frame 16:9 (1280x720 de-dithered HD WebP) continuous 90-degree
 * Runesmith workshop camera pan from the exact first-person workbench POV (00)
 * turning right past the tools & hearth (01-28) into the native HD workshop
 * establishing shot (29), framed cleanly without any foreground table edge.
 */
export const FORGE_WORKSHOP_CAMERA_FRAMES: readonly WorkshopCameraFrameAsset[] = Array.from(
  { length: 30 },
  (_, index): WorkshopCameraFrameAsset => ({
    id: `workshop_cam_${String(index).padStart(2, '0')}`,
    index,
    src: `/images/function-forge/cinematic-gif/cam-${String(index).padStart(2, '0')}.webp`,
    width: 1280,
    height: 720,
    phase:
      index < 4
        ? 'pov'
        : index < 24
          ? 'pullback'
          : index < 29
            ? 'reveal'
            : 'establishing',
    label: `Workshop camera frame ${index + 1}/30`,
  })
);

let workshopFramesPreloaded = false;
const workshopImageCache = new Map<string, HTMLImageElement>();
const workshopBitmapCache = new Map<string, ImageBitmap>();

/** Preloads & GPU-decodes active workshop camera frames (29 down to 5) into ImageBitmaps for zero-stutter 60 FPS panning */
export function preloadWorkshopCameraFrames(): Map<string, HTMLImageElement> {
  if (typeof window === 'undefined') return workshopImageCache;
  if (!workshopFramesPreloaded) {
    workshopFramesPreloaded = true;
    // Load frame 29 first (Intro hero frame), then 28..5 in reverse order so Intro pan is 100% GPU-ready immediately!
    for (let i = FORGE_WORKSHOP_CAMERA_FRAMES.length - 1; i >= 5; i--) {
      const frame = FORGE_WORKSHOP_CAMERA_FRAMES[i];
      if (!workshopImageCache.has(frame.src)) {
        const img = new Image();
        img.decoding = 'async';
        const src = frame.src;
        const promoteToBitmap = () => {
          if (typeof createImageBitmap === 'function' && !workshopBitmapCache.has(src)) {
            createImageBitmap(img)
              .then((bmp) => workshopBitmapCache.set(src, bmp))
              .catch(() => {});
          }
        };
        img.onload = promoteToBitmap;
        img.src = src;
        if (img.complete && img.naturalWidth > 0) {
          promoteToBitmap();
        }
        workshopImageCache.set(src, img);
      }
    }
  }
  return workshopImageCache;
}

/** Returns a GPU-decoded ImageBitmap for a workshop frame when ready, or HTMLImageElement fallback */
export function getWorkshopFrameDrawable(
  src: string
): ImageBitmap | HTMLImageElement | null {
  const bmp = workshopBitmapCache.get(src);
  if (bmp) return bmp;
  const img = workshopImageCache.get(src);
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

export const FORGE_ELEMENTS: Record<ForgeElement, ForgeElementMeta> = {
  ice: {
    id: 'ice',
    label: 'ICE',
    colorLabel: 'BLUE',
    core: '#f0f9ff',
    glow: '#38bdf8',
    groove: '#082f49',
    weaponTint: 'rgba(56, 189, 248, 0.36)',
    vfxSrc: FORGE_STATIC_ASSETS.vfxElemIce,
    badgeClass: 'border-sky-400/80 bg-sky-950/85 text-sky-200',
    particleColors: ['#e0f2fe', '#38bdf8', '#7dd3fc'],
  },
  fire: {
    id: 'fire',
    label: 'FIRE',
    colorLabel: 'RED',
    core: '#fff7ed',
    glow: '#f97316',
    groove: '#450a0a',
    weaponTint: 'rgba(239, 68, 68, 0.36)',
    vfxSrc: FORGE_STATIC_ASSETS.vfxElemFire,
    badgeClass: 'border-red-500/80 bg-red-950/85 text-red-200',
    particleColors: ['#fef08a', '#f97316', '#ef4444'],
  },
  nature: {
    id: 'nature',
    label: 'NATURE',
    colorLabel: 'GREEN',
    core: '#ecfdf5',
    glow: '#22c55e',
    groove: '#052e16',
    weaponTint: 'rgba(34, 197, 94, 0.34)',
    vfxSrc: FORGE_STATIC_ASSETS.vfxElemNature,
    badgeClass: 'border-emerald-400/80 bg-emerald-950/85 text-emerald-200',
    particleColors: ['#d9f99d', '#4ade80', '#10b981'],
  },
  wind: {
    id: 'wind',
    label: 'WIND',
    colorLabel: 'WHITE',
    core: '#ffffff',
    glow: '#e2e8f0',
    groove: '#1e293b',
    weaponTint: 'rgba(226, 232, 240, 0.32)',
    vfxSrc: FORGE_STATIC_ASSETS.vfxElemWind,
    badgeClass: 'border-slate-300/80 bg-slate-900/85 text-white',
    particleColors: ['#ffffff', '#e2e8f0', '#cbd5e1'],
  },
  black: {
    id: 'black',
    label: 'VOID',
    colorLabel: 'RARE BLACK',
    core: '#f5f3ff',
    glow: '#a855f7',
    groove: '#09040f',
    weaponTint: 'rgba(88, 28, 135, 0.44)',
    vfxSrc: FORGE_STATIC_ASSETS.vfxElemBlack,
    badgeClass: 'border-purple-400 bg-[#0d0618]/95 text-purple-200',
    particleColors: ['#1e1b2e', '#a855f7', '#e9d5ff'],
  },
};

export function getForgeElementStoneSrc(element: ForgeElement, stoneId: number): string {
  return `/images/function-forge/stones/${element}/stone-${String(stoneId).padStart(2, '0')}.png`;
}

export const FORGE_STONES: StoneGeometry[] = [
  {
    "id": 1,
    "cx": 0.51,
    "cy": 0.478,
    "r": 0.313
  },
  {
    "id": 2,
    "cx": 0.506,
    "cy": 0.569,
    "r": 0.334
  },
  {
    "id": 3,
    "cx": 0.494,
    "cy": 0.507,
    "r": 0.343
  },
  {
    "id": 4,
    "cx": 0.416,
    "cy": 0.479,
    "r": 0.316
  },
  {
    "id": 5,
    "cx": 0.487,
    "cy": 0.471,
    "r": 0.312
  },
  {
    "id": 6,
    "cx": 0.501,
    "cy": 0.497,
    "r": 0.344
  },
  {
    "id": 7,
    "cx": 0.506,
    "cy": 0.505,
    "r": 0.336
  },
  {
    "id": 8,
    "cx": 0.487,
    "cy": 0.572,
    "r": 0.252
  },
  {
    "id": 9,
    "cx": 0.491,
    "cy": 0.494,
    "r": 0.328
  },
  {
    "id": 10,
    "cx": 0.357,
    "cy": 0.498,
    "r": 0.238
  },
  {
    "id": 11,
    "cx": 0.516,
    "cy": 0.565,
    "r": 0.33
  },
  {
    "id": 12,
    "cx": 0.536,
    "cy": 0.568,
    "r": 0.316
  },
  {
    "id": 13,
    "cx": 0.497,
    "cy": 0.597,
    "r": 0.339
  },
  {
    "id": 14,
    "cx": 0.511,
    "cy": 0.426,
    "r": 0.324
  },
  {
    "id": 15,
    "cx": 0.497,
    "cy": 0.497,
    "r": 0.343
  },
  {
    "id": 16,
    "cx": 0.498,
    "cy": 0.511,
    "r": 0.284
  },
  {
    "id": 17,
    "cx": 0.471,
    "cy": 0.375,
    "r": 0.292
  },
  {
    "id": 18,
    "cx": 0.497,
    "cy": 0.536,
    "r": 0.265
  },
  {
    "id": 19,
    "cx": 0.519,
    "cy": 0.407,
    "r": 0.324
  },
  {
    "id": 20,
    "cx": 0.495,
    "cy": 0.435,
    "r": 0.313
  },
  {
    "id": 21,
    "cx": 0.49,
    "cy": 0.349,
    "r": 0.303
  },
  {
    "id": 22,
    "cx": 0.496,
    "cy": 0.529,
    "r": 0.342
  },
  {
    "id": 23,
    "cx": 0.486,
    "cy": 0.556,
    "r": 0.243
  },
  {
    "id": 24,
    "cx": 0.493,
    "cy": 0.419,
    "r": 0.31
  },
  {
    "id": 25,
    "cx": 0.483,
    "cy": 0.462,
    "r": 0.313
  },
  {
    "id": 26,
    "cx": 0.496,
    "cy": 0.496,
    "r": 0.289
  },
  {
    "id": 27,
    "cx": 0.493,
    "cy": 0.605,
    "r": 0.339
  },
  {
    "id": 28,
    "cx": 0.542,
    "cy": 0.448,
    "r": 0.265
  },
  {
    "id": 29,
    "cx": 0.5,
    "cy": 0.47,
    "r": 0.287
  },
  {
    "id": 30,
    "cx": 0.498,
    "cy": 0.447,
    "r": 0.327
  }
];

export function getForgeStoneSrc(realm: ForgeStoneRealm, stoneId: number): string {
  const padded = String(Math.max(1, Math.min(30, stoneId))).padStart(2, '0');
  return `/images/function-forge/stones/${realm}/stone-${padded}.png`;
}

export const FORGE_GLYPHS: GlyphAsset[] = [
  {
    "id": "parens",
    "symbol": "()",
    "label": "Function call / parameter list",
    "src": "/images/function-forge/glyphs/parens.png",
    "strokePath": [
      [
        0.396,
        0.188
      ],
      [
        0.354,
        0.271
      ],
      [
        0.396,
        0.312
      ],
      [
        0.438,
        0.188
      ],
      [
        0.271,
        0.354
      ],
      [
        0.312,
        0.438
      ],
      [
        0.271,
        0.562
      ],
      [
        0.312,
        0.646
      ],
      [
        0.312,
        0.604
      ],
      [
        0.396,
        0.646
      ],
      [
        0.354,
        0.729
      ],
      [
        0.354,
        0.688
      ],
      [
        0.438,
        0.771
      ],
      [
        0.646,
        0.188
      ],
      [
        0.646,
        0.229
      ],
      [
        0.729,
        0.229
      ],
      [
        0.729,
        0.312
      ],
      [
        0.771,
        0.396
      ],
      [
        0.729,
        0.479
      ],
      [
        0.771,
        0.562
      ],
      [
        0.688,
        0.646
      ],
      [
        0.646,
        0.729
      ],
      [
        0.688,
        0.812
      ],
      [
        0.729,
        0.729
      ],
      [
        0.771,
        0.604
      ],
      [
        0.771,
        0.354
      ]
    ]
  },
  {
    "id": "braces",
    "symbol": "{}",
    "label": "Function body / scope block",
    "src": "/images/function-forge/glyphs/braces.png",
    "strokePath": [
      [
        0.104,
        0.396
      ],
      [
        0.104,
        0.521
      ],
      [
        0.521,
        0.229
      ],
      [
        0.521,
        0.271
      ],
      [
        0.438,
        0.312
      ],
      [
        0.438,
        0.354
      ],
      [
        0.479,
        0.438
      ],
      [
        0.438,
        0.479
      ],
      [
        0.438,
        0.521
      ],
      [
        0.479,
        0.604
      ],
      [
        0.479,
        0.646
      ],
      [
        0.438,
        0.688
      ],
      [
        0.521,
        0.729
      ],
      [
        0.521,
        0.771
      ],
      [
        0.729,
        0.271
      ],
      [
        0.729,
        0.312
      ],
      [
        0.771,
        0.354
      ],
      [
        0.771,
        0.396
      ],
      [
        0.771,
        0.479
      ],
      [
        0.854,
        0.479
      ],
      [
        0.771,
        0.521
      ],
      [
        0.729,
        0.604
      ],
      [
        0.771,
        0.688
      ],
      [
        0.729,
        0.729
      ],
      [
        0.688,
        0.771
      ],
      [
        0.812,
        0.438
      ]
    ]
  },
  {
    "id": "semicolon",
    "symbol": ";",
    "label": "Statement / prototype terminator",
    "src": "/images/function-forge/glyphs/semicolon.png",
    "strokePath": [
      [
        0.438,
        0.188
      ],
      [
        0.438,
        0.271
      ],
      [
        0.438,
        0.312
      ],
      [
        0.521,
        0.312
      ],
      [
        0.562,
        0.312
      ],
      [
        0.521,
        0.271
      ],
      [
        0.479,
        0.229
      ],
      [
        0.521,
        0.229
      ],
      [
        0.562,
        0.188
      ],
      [
        0.562,
        0.229
      ],
      [
        0.438,
        0.521
      ],
      [
        0.438,
        0.604
      ],
      [
        0.479,
        0.604
      ],
      [
        0.521,
        0.562
      ],
      [
        0.521,
        0.521
      ],
      [
        0.562,
        0.521
      ],
      [
        0.562,
        0.604
      ],
      [
        0.521,
        0.604
      ],
      [
        0.521,
        0.688
      ],
      [
        0.479,
        0.688
      ],
      [
        0.521,
        0.729
      ],
      [
        0.562,
        0.688
      ],
      [
        0.562,
        0.646
      ],
      [
        0.438,
        0.646
      ],
      [
        0.479,
        0.771
      ],
      [
        0.438,
        0.812
      ]
    ]
  },
  {
    "id": "comma",
    "symbol": ",",
    "label": "Parameter separator",
    "src": "/images/function-forge/glyphs/comma.png",
    "strokePath": [
      [
        0.354,
        0.229
      ],
      [
        0.438,
        0.271
      ],
      [
        0.479,
        0.271
      ],
      [
        0.604,
        0.229
      ],
      [
        0.646,
        0.312
      ],
      [
        0.562,
        0.354
      ],
      [
        0.521,
        0.271
      ],
      [
        0.646,
        0.354
      ],
      [
        0.562,
        0.438
      ],
      [
        0.479,
        0.396
      ],
      [
        0.396,
        0.354
      ],
      [
        0.354,
        0.271
      ],
      [
        0.354,
        0.396
      ],
      [
        0.438,
        0.479
      ],
      [
        0.479,
        0.479
      ],
      [
        0.521,
        0.479
      ],
      [
        0.604,
        0.521
      ],
      [
        0.646,
        0.521
      ],
      [
        0.521,
        0.354
      ],
      [
        0.354,
        0.479
      ],
      [
        0.479,
        0.604
      ],
      [
        0.521,
        0.521
      ],
      [
        0.604,
        0.604
      ],
      [
        0.521,
        0.688
      ],
      [
        0.354,
        0.729
      ],
      [
        0.438,
        0.771
      ]
    ]
  },
  {
    "id": "scope",
    "symbol": "::",
    "label": "Scope resolution operator",
    "src": "/images/function-forge/glyphs/scope.png",
    "strokePath": [
      [
        0.188,
        0.312
      ],
      [
        0.229,
        0.354
      ],
      [
        0.271,
        0.396
      ],
      [
        0.188,
        0.396
      ],
      [
        0.229,
        0.438
      ],
      [
        0.146,
        0.354
      ],
      [
        0.188,
        0.562
      ],
      [
        0.229,
        0.646
      ],
      [
        0.271,
        0.604
      ],
      [
        0.146,
        0.604
      ],
      [
        0.188,
        0.646
      ],
      [
        0.229,
        0.688
      ],
      [
        0.438,
        0.312
      ],
      [
        0.479,
        0.354
      ],
      [
        0.396,
        0.354
      ],
      [
        0.396,
        0.438
      ],
      [
        0.479,
        0.438
      ],
      [
        0.438,
        0.396
      ],
      [
        0.438,
        0.562
      ],
      [
        0.396,
        0.646
      ],
      [
        0.438,
        0.688
      ],
      [
        0.479,
        0.646
      ],
      [
        0.479,
        0.562
      ],
      [
        0.854,
        0.396
      ],
      [
        0.854,
        0.479
      ],
      [
        0.896,
        0.479
      ]
    ]
  },
  {
    "id": "arrow",
    "symbol": "->",
    "label": "Trailing return / member arrow",
    "src": "/images/function-forge/glyphs/arrow.png",
    "strokePath": [
      [
        0.396,
        0.396
      ],
      [
        0.354,
        0.521
      ],
      [
        0.271,
        0.479
      ],
      [
        0.146,
        0.438
      ],
      [
        0.188,
        0.479
      ],
      [
        0.312,
        0.562
      ],
      [
        0.438,
        0.562
      ],
      [
        0.479,
        0.521
      ],
      [
        0.312,
        0.438
      ],
      [
        0.521,
        0.188
      ],
      [
        0.604,
        0.271
      ],
      [
        0.521,
        0.312
      ],
      [
        0.604,
        0.354
      ],
      [
        0.688,
        0.354
      ],
      [
        0.688,
        0.438
      ],
      [
        0.604,
        0.396
      ],
      [
        0.688,
        0.521
      ],
      [
        0.646,
        0.646
      ],
      [
        0.562,
        0.688
      ],
      [
        0.562,
        0.771
      ],
      [
        0.646,
        0.688
      ],
      [
        0.729,
        0.604
      ],
      [
        0.812,
        0.521
      ],
      [
        0.771,
        0.396
      ],
      [
        0.771,
        0.604
      ],
      [
        0.521,
        0.812
      ]
    ]
  },
  {
    "id": "ref",
    "symbol": "&",
    "label": "Pass-by-reference modifier",
    "src": "/images/function-forge/glyphs/ref.png",
    "strokePath": [
      [
        0.396,
        0.146
      ],
      [
        0.521,
        0.229
      ],
      [
        0.354,
        0.271
      ],
      [
        0.312,
        0.396
      ],
      [
        0.438,
        0.396
      ],
      [
        0.604,
        0.354
      ],
      [
        0.521,
        0.271
      ],
      [
        0.521,
        0.438
      ],
      [
        0.396,
        0.521
      ],
      [
        0.271,
        0.604
      ],
      [
        0.312,
        0.688
      ],
      [
        0.354,
        0.771
      ],
      [
        0.438,
        0.854
      ],
      [
        0.562,
        0.729
      ],
      [
        0.646,
        0.604
      ],
      [
        0.771,
        0.521
      ],
      [
        0.729,
        0.562
      ],
      [
        0.646,
        0.688
      ],
      [
        0.771,
        0.729
      ],
      [
        0.729,
        0.771
      ],
      [
        0.521,
        0.562
      ],
      [
        0.521,
        0.604
      ],
      [
        0.438,
        0.771
      ],
      [
        0.229,
        0.729
      ],
      [
        0.354,
        0.438
      ],
      [
        0.479,
        0.146
      ]
    ]
  },
  {
    "id": "assign",
    "symbol": "=",
    "label": "Assignment / default parameter",
    "src": "/images/function-forge/glyphs/assign.png",
    "strokePath": [
      [
        0.104,
        0.438
      ],
      [
        0.479,
        0.312
      ],
      [
        0.562,
        0.312
      ],
      [
        0.688,
        0.312
      ],
      [
        0.771,
        0.312
      ],
      [
        0.854,
        0.354
      ],
      [
        0.812,
        0.396
      ],
      [
        0.729,
        0.354
      ],
      [
        0.646,
        0.354
      ],
      [
        0.521,
        0.354
      ],
      [
        0.479,
        0.396
      ],
      [
        0.604,
        0.396
      ],
      [
        0.688,
        0.396
      ],
      [
        0.604,
        0.479
      ],
      [
        0.521,
        0.479
      ],
      [
        0.479,
        0.521
      ],
      [
        0.521,
        0.562
      ],
      [
        0.562,
        0.562
      ],
      [
        0.604,
        0.521
      ],
      [
        0.646,
        0.562
      ],
      [
        0.688,
        0.521
      ],
      [
        0.771,
        0.479
      ],
      [
        0.812,
        0.521
      ],
      [
        0.729,
        0.562
      ],
      [
        0.854,
        0.562
      ],
      [
        0.771,
        0.354
      ]
    ]
  },
  {
    "id": "add_assign",
    "symbol": "+=",
    "label": "Compound addition mutation",
    "src": "/images/function-forge/glyphs/add_assign.png",
    "strokePath": [
      [
        0.271,
        0.354
      ],
      [
        0.354,
        0.396
      ],
      [
        0.312,
        0.438
      ],
      [
        0.271,
        0.521
      ],
      [
        0.188,
        0.479
      ],
      [
        0.271,
        0.562
      ],
      [
        0.312,
        0.646
      ],
      [
        0.354,
        0.562
      ],
      [
        0.396,
        0.479
      ],
      [
        0.396,
        0.521
      ],
      [
        0.312,
        0.521
      ],
      [
        0.312,
        0.604
      ],
      [
        0.646,
        0.354
      ],
      [
        0.604,
        0.438
      ],
      [
        0.646,
        0.438
      ],
      [
        0.729,
        0.396
      ],
      [
        0.771,
        0.354
      ],
      [
        0.771,
        0.396
      ],
      [
        0.812,
        0.438
      ],
      [
        0.646,
        0.562
      ],
      [
        0.604,
        0.646
      ],
      [
        0.604,
        0.604
      ],
      [
        0.729,
        0.562
      ],
      [
        0.812,
        0.604
      ],
      [
        0.729,
        0.646
      ],
      [
        0.688,
        0.646
      ]
    ]
  },
  {
    "id": "sub_assign",
    "symbol": "-=",
    "label": "Compound subtraction mutation",
    "src": "/images/function-forge/glyphs/sub_assign.png",
    "strokePath": [
      [
        0.188,
        0.479
      ],
      [
        0.271,
        0.479
      ],
      [
        0.312,
        0.521
      ],
      [
        0.396,
        0.479
      ],
      [
        0.438,
        0.521
      ],
      [
        0.312,
        0.479
      ],
      [
        0.188,
        0.521
      ],
      [
        0.604,
        0.354
      ],
      [
        0.604,
        0.396
      ],
      [
        0.562,
        0.438
      ],
      [
        0.646,
        0.438
      ],
      [
        0.688,
        0.396
      ],
      [
        0.729,
        0.354
      ],
      [
        0.812,
        0.354
      ],
      [
        0.771,
        0.396
      ],
      [
        0.729,
        0.438
      ],
      [
        0.562,
        0.562
      ],
      [
        0.646,
        0.562
      ],
      [
        0.604,
        0.646
      ],
      [
        0.562,
        0.604
      ],
      [
        0.688,
        0.604
      ],
      [
        0.729,
        0.562
      ],
      [
        0.812,
        0.562
      ],
      [
        0.771,
        0.646
      ],
      [
        0.729,
        0.604
      ],
      [
        0.688,
        0.646
      ]
    ]
  },
  {
    "id": "mul_assign",
    "symbol": "*=",
    "label": "Compound multiply mutation",
    "src": "/images/function-forge/glyphs/mul_assign.png",
    "strokePath": [
      [
        0.271,
        0.396
      ],
      [
        0.229,
        0.438
      ],
      [
        0.146,
        0.438
      ],
      [
        0.188,
        0.479
      ],
      [
        0.271,
        0.479
      ],
      [
        0.229,
        0.521
      ],
      [
        0.271,
        0.562
      ],
      [
        0.271,
        0.646
      ],
      [
        0.188,
        0.604
      ],
      [
        0.188,
        0.562
      ],
      [
        0.312,
        0.521
      ],
      [
        0.312,
        0.438
      ],
      [
        0.354,
        0.479
      ],
      [
        0.354,
        0.604
      ],
      [
        0.438,
        0.438
      ],
      [
        0.521,
        0.438
      ],
      [
        0.604,
        0.438
      ],
      [
        0.604,
        0.479
      ],
      [
        0.521,
        0.479
      ],
      [
        0.438,
        0.562
      ],
      [
        0.479,
        0.604
      ],
      [
        0.521,
        0.562
      ],
      [
        0.562,
        0.604
      ],
      [
        0.646,
        0.604
      ],
      [
        0.604,
        0.562
      ],
      [
        0.896,
        0.396
      ]
    ]
  },
  {
    "id": "ternary",
    "symbol": "?:",
    "label": "Inline conditional return",
    "src": "/images/function-forge/glyphs/ternary.png",
    "strokePath": [
      [
        0.271,
        0.146
      ],
      [
        0.271,
        0.229
      ],
      [
        0.188,
        0.229
      ],
      [
        0.229,
        0.354
      ],
      [
        0.354,
        0.479
      ],
      [
        0.354,
        0.562
      ],
      [
        0.396,
        0.438
      ],
      [
        0.479,
        0.354
      ],
      [
        0.521,
        0.271
      ],
      [
        0.396,
        0.229
      ],
      [
        0.312,
        0.146
      ],
      [
        0.396,
        0.146
      ],
      [
        0.438,
        0.312
      ],
      [
        0.521,
        0.438
      ],
      [
        0.438,
        0.521
      ],
      [
        0.312,
        0.604
      ],
      [
        0.312,
        0.854
      ],
      [
        0.646,
        0.312
      ],
      [
        0.771,
        0.312
      ],
      [
        0.729,
        0.438
      ],
      [
        0.729,
        0.354
      ],
      [
        0.646,
        0.438
      ],
      [
        0.729,
        0.688
      ],
      [
        0.771,
        0.688
      ],
      [
        0.771,
        0.604
      ],
      [
        0.688,
        0.729
      ]
    ]
  },
  {
    "id": "plus",
    "symbol": "+",
    "label": "Addition operator",
    "src": "/images/function-forge/glyphs/plus.png",
    "strokePath": [
      [
        0.479,
        0.146
      ],
      [
        0.479,
        0.229
      ],
      [
        0.562,
        0.312
      ],
      [
        0.604,
        0.271
      ],
      [
        0.646,
        0.188
      ],
      [
        0.521,
        0.354
      ],
      [
        0.562,
        0.438
      ],
      [
        0.646,
        0.479
      ],
      [
        0.604,
        0.562
      ],
      [
        0.604,
        0.729
      ],
      [
        0.521,
        0.688
      ],
      [
        0.521,
        0.521
      ],
      [
        0.521,
        0.479
      ],
      [
        0.438,
        0.521
      ],
      [
        0.354,
        0.479
      ],
      [
        0.229,
        0.438
      ],
      [
        0.312,
        0.521
      ],
      [
        0.271,
        0.562
      ],
      [
        0.479,
        0.521
      ],
      [
        0.521,
        0.729
      ],
      [
        0.562,
        0.812
      ],
      [
        0.646,
        0.812
      ],
      [
        0.479,
        0.812
      ],
      [
        0.729,
        0.521
      ],
      [
        0.812,
        0.479
      ],
      [
        0.646,
        0.146
      ]
    ]
  },
  {
    "id": "minus",
    "symbol": "-",
    "label": "Subtraction operator",
    "src": "/images/function-forge/glyphs/minus.png",
    "strokePath": [
      [
        0.146,
        0.438
      ],
      [
        0.104,
        0.479
      ],
      [
        0.104,
        0.521
      ],
      [
        0.146,
        0.562
      ],
      [
        0.396,
        0.438
      ],
      [
        0.438,
        0.438
      ],
      [
        0.438,
        0.479
      ],
      [
        0.396,
        0.521
      ],
      [
        0.438,
        0.562
      ],
      [
        0.479,
        0.521
      ],
      [
        0.479,
        0.479
      ],
      [
        0.562,
        0.479
      ],
      [
        0.604,
        0.479
      ],
      [
        0.646,
        0.479
      ],
      [
        0.646,
        0.521
      ],
      [
        0.562,
        0.521
      ],
      [
        0.521,
        0.521
      ],
      [
        0.688,
        0.521
      ],
      [
        0.729,
        0.521
      ],
      [
        0.771,
        0.479
      ],
      [
        0.812,
        0.479
      ],
      [
        0.812,
        0.521
      ],
      [
        0.771,
        0.521
      ],
      [
        0.854,
        0.562
      ],
      [
        0.854,
        0.438
      ],
      [
        0.688,
        0.479
      ]
    ]
  },
  {
    "id": "mul",
    "symbol": "*",
    "label": "Multiplication operator",
    "src": "/images/function-forge/glyphs/mul.png",
    "strokePath": [
      [
        0.438,
        0.146
      ],
      [
        0.562,
        0.229
      ],
      [
        0.479,
        0.312
      ],
      [
        0.438,
        0.396
      ],
      [
        0.354,
        0.312
      ],
      [
        0.312,
        0.354
      ],
      [
        0.312,
        0.479
      ],
      [
        0.438,
        0.479
      ],
      [
        0.229,
        0.521
      ],
      [
        0.188,
        0.396
      ],
      [
        0.271,
        0.729
      ],
      [
        0.438,
        0.604
      ],
      [
        0.562,
        0.521
      ],
      [
        0.604,
        0.646
      ],
      [
        0.688,
        0.729
      ],
      [
        0.479,
        0.688
      ],
      [
        0.562,
        0.562
      ],
      [
        0.604,
        0.354
      ],
      [
        0.646,
        0.396
      ],
      [
        0.688,
        0.521
      ],
      [
        0.812,
        0.438
      ],
      [
        0.688,
        0.479
      ],
      [
        0.479,
        0.479
      ],
      [
        0.396,
        0.479
      ],
      [
        0.438,
        0.854
      ],
      [
        0.562,
        0.812
      ]
    ]
  },
  {
    "id": "div",
    "symbol": "/",
    "label": "Division operator",
    "src": "/images/function-forge/glyphs/div.png",
    "strokePath": [
      [
        0.604,
        0.146
      ],
      [
        0.688,
        0.188
      ],
      [
        0.729,
        0.146
      ],
      [
        0.729,
        0.229
      ],
      [
        0.646,
        0.229
      ],
      [
        0.604,
        0.312
      ],
      [
        0.604,
        0.354
      ],
      [
        0.562,
        0.396
      ],
      [
        0.562,
        0.438
      ],
      [
        0.604,
        0.396
      ],
      [
        0.479,
        0.479
      ],
      [
        0.438,
        0.562
      ],
      [
        0.396,
        0.604
      ],
      [
        0.354,
        0.688
      ],
      [
        0.396,
        0.729
      ],
      [
        0.312,
        0.771
      ],
      [
        0.229,
        0.812
      ],
      [
        0.312,
        0.854
      ],
      [
        0.354,
        0.771
      ],
      [
        0.438,
        0.771
      ],
      [
        0.479,
        0.688
      ],
      [
        0.479,
        0.562
      ],
      [
        0.521,
        0.521
      ],
      [
        0.438,
        0.646
      ],
      [
        0.396,
        0.812
      ],
      [
        0.646,
        0.146
      ]
    ]
  },
  {
    "id": "mod",
    "symbol": "%",
    "label": "Modulo remainder operator",
    "src": "/images/function-forge/glyphs/mod.png",
    "strokePath": [
      [
        0.188,
        0.271
      ],
      [
        0.271,
        0.312
      ],
      [
        0.312,
        0.354
      ],
      [
        0.188,
        0.396
      ],
      [
        0.188,
        0.312
      ],
      [
        0.479,
        0.229
      ],
      [
        0.521,
        0.312
      ],
      [
        0.438,
        0.354
      ],
      [
        0.396,
        0.396
      ],
      [
        0.354,
        0.479
      ],
      [
        0.312,
        0.562
      ],
      [
        0.354,
        0.604
      ],
      [
        0.271,
        0.646
      ],
      [
        0.271,
        0.688
      ],
      [
        0.271,
        0.729
      ],
      [
        0.229,
        0.771
      ],
      [
        0.188,
        0.688
      ],
      [
        0.438,
        0.438
      ],
      [
        0.479,
        0.271
      ],
      [
        0.479,
        0.646
      ],
      [
        0.479,
        0.688
      ],
      [
        0.521,
        0.729
      ],
      [
        0.479,
        0.771
      ],
      [
        0.521,
        0.646
      ],
      [
        0.854,
        0.479
      ],
      [
        0.896,
        0.479
      ]
    ]
  },
  {
    "id": "inc",
    "symbol": "++",
    "label": "Increment operator",
    "src": "/images/function-forge/glyphs/inc.png",
    "strokePath": [
      [
        0.146,
        0.354
      ],
      [
        0.188,
        0.354
      ],
      [
        0.271,
        0.438
      ],
      [
        0.229,
        0.521
      ],
      [
        0.146,
        0.604
      ],
      [
        0.146,
        0.646
      ],
      [
        0.271,
        0.562
      ],
      [
        0.354,
        0.521
      ],
      [
        0.312,
        0.479
      ],
      [
        0.146,
        0.479
      ],
      [
        0.104,
        0.521
      ],
      [
        0.604,
        0.354
      ],
      [
        0.604,
        0.438
      ],
      [
        0.521,
        0.479
      ],
      [
        0.646,
        0.438
      ],
      [
        0.729,
        0.396
      ],
      [
        0.771,
        0.438
      ],
      [
        0.854,
        0.479
      ],
      [
        0.729,
        0.521
      ],
      [
        0.771,
        0.562
      ],
      [
        0.604,
        0.562
      ],
      [
        0.688,
        0.521
      ],
      [
        0.604,
        0.604
      ],
      [
        0.688,
        0.646
      ],
      [
        0.562,
        0.562
      ],
      [
        0.562,
        0.521
      ]
    ]
  },
  {
    "id": "dec",
    "symbol": "--",
    "label": "Decrement operator",
    "src": "/images/function-forge/glyphs/dec.png",
    "strokePath": [
      [
        0.188,
        0.438
      ],
      [
        0.271,
        0.438
      ],
      [
        0.229,
        0.521
      ],
      [
        0.188,
        0.479
      ],
      [
        0.229,
        0.562
      ],
      [
        0.312,
        0.521
      ],
      [
        0.354,
        0.479
      ],
      [
        0.354,
        0.438
      ],
      [
        0.312,
        0.479
      ],
      [
        0.438,
        0.521
      ],
      [
        0.479,
        0.438
      ],
      [
        0.521,
        0.479
      ],
      [
        0.479,
        0.521
      ],
      [
        0.396,
        0.562
      ],
      [
        0.188,
        0.562
      ],
      [
        0.646,
        0.479
      ],
      [
        0.688,
        0.562
      ],
      [
        0.729,
        0.521
      ],
      [
        0.729,
        0.438
      ],
      [
        0.771,
        0.479
      ],
      [
        0.812,
        0.438
      ],
      [
        0.812,
        0.479
      ],
      [
        0.771,
        0.521
      ],
      [
        0.729,
        0.562
      ],
      [
        0.854,
        0.521
      ],
      [
        0.896,
        0.479
      ]
    ]
  },
  {
    "id": "stream",
    "symbol": "<<",
    "label": "Stream insertion output",
    "src": "/images/function-forge/glyphs/stream.png",
    "strokePath": [
      [
        0.104,
        0.479
      ],
      [
        0.146,
        0.521
      ],
      [
        0.604,
        0.312
      ],
      [
        0.562,
        0.354
      ],
      [
        0.521,
        0.438
      ],
      [
        0.479,
        0.479
      ],
      [
        0.396,
        0.479
      ],
      [
        0.438,
        0.562
      ],
      [
        0.521,
        0.562
      ],
      [
        0.479,
        0.604
      ],
      [
        0.562,
        0.604
      ],
      [
        0.604,
        0.688
      ],
      [
        0.479,
        0.521
      ],
      [
        0.479,
        0.396
      ],
      [
        0.604,
        0.354
      ],
      [
        0.854,
        0.312
      ],
      [
        0.771,
        0.354
      ],
      [
        0.729,
        0.396
      ],
      [
        0.688,
        0.438
      ],
      [
        0.646,
        0.479
      ],
      [
        0.688,
        0.521
      ],
      [
        0.729,
        0.562
      ],
      [
        0.771,
        0.604
      ],
      [
        0.812,
        0.646
      ],
      [
        0.812,
        0.688
      ],
      [
        0.854,
        0.646
      ]
    ]
  },
  {
    "id": "and",
    "symbol": "&&",
    "label": "Logical AND guard",
    "src": "/images/function-forge/glyphs/and.png",
    "strokePath": [
      [
        0.271,
        0.271
      ],
      [
        0.188,
        0.396
      ],
      [
        0.229,
        0.479
      ],
      [
        0.312,
        0.396
      ],
      [
        0.312,
        0.271
      ],
      [
        0.271,
        0.521
      ],
      [
        0.146,
        0.604
      ],
      [
        0.229,
        0.688
      ],
      [
        0.229,
        0.729
      ],
      [
        0.354,
        0.562
      ],
      [
        0.438,
        0.521
      ],
      [
        0.562,
        0.604
      ],
      [
        0.604,
        0.479
      ],
      [
        0.604,
        0.354
      ],
      [
        0.688,
        0.312
      ],
      [
        0.688,
        0.396
      ],
      [
        0.646,
        0.479
      ],
      [
        0.729,
        0.604
      ],
      [
        0.854,
        0.521
      ],
      [
        0.771,
        0.688
      ],
      [
        0.604,
        0.646
      ],
      [
        0.688,
        0.729
      ],
      [
        0.604,
        0.396
      ],
      [
        0.479,
        0.688
      ],
      [
        0.396,
        0.646
      ],
      [
        0.812,
        0.729
      ]
    ]
  },
  {
    "id": "or",
    "symbol": "||",
    "label": "Logical OR guard",
    "src": "/images/function-forge/glyphs/or.png",
    "strokePath": [
      [
        0.312,
        0.146
      ],
      [
        0.354,
        0.229
      ],
      [
        0.438,
        0.146
      ],
      [
        0.521,
        0.188
      ],
      [
        0.604,
        0.188
      ],
      [
        0.604,
        0.271
      ],
      [
        0.604,
        0.354
      ],
      [
        0.646,
        0.438
      ],
      [
        0.646,
        0.479
      ],
      [
        0.646,
        0.562
      ],
      [
        0.604,
        0.688
      ],
      [
        0.604,
        0.729
      ],
      [
        0.604,
        0.812
      ],
      [
        0.604,
        0.854
      ],
      [
        0.688,
        0.771
      ],
      [
        0.354,
        0.771
      ],
      [
        0.354,
        0.688
      ],
      [
        0.396,
        0.562
      ],
      [
        0.354,
        0.479
      ],
      [
        0.396,
        0.354
      ],
      [
        0.396,
        0.271
      ],
      [
        0.396,
        0.438
      ],
      [
        0.396,
        0.771
      ],
      [
        0.312,
        0.854
      ],
      [
        0.688,
        0.229
      ],
      [
        0.729,
        0.188
      ]
    ]
  },
  {
    "id": "not",
    "symbol": "!",
    "label": "Logical NOT negation",
    "src": "/images/function-forge/glyphs/not.png",
    "strokePath": [
      [
        0.146,
        0.188
      ],
      [
        0.188,
        0.229
      ],
      [
        0.229,
        0.312
      ],
      [
        0.312,
        0.312
      ],
      [
        0.271,
        0.271
      ],
      [
        0.229,
        0.188
      ],
      [
        0.229,
        0.229
      ],
      [
        0.312,
        0.354
      ],
      [
        0.229,
        0.354
      ],
      [
        0.188,
        0.396
      ],
      [
        0.188,
        0.438
      ],
      [
        0.229,
        0.396
      ],
      [
        0.312,
        0.396
      ],
      [
        0.271,
        0.479
      ],
      [
        0.229,
        0.521
      ],
      [
        0.271,
        0.562
      ],
      [
        0.229,
        0.479
      ],
      [
        0.146,
        0.312
      ],
      [
        0.188,
        0.312
      ],
      [
        0.271,
        0.812
      ],
      [
        0.896,
        0.229
      ],
      [
        0.896,
        0.354
      ],
      [
        0.896,
        0.438
      ],
      [
        0.896,
        0.521
      ],
      [
        0.896,
        0.646
      ],
      [
        0.896,
        0.729
      ]
    ]
  },
  {
    "id": "index",
    "symbol": "[]",
    "label": "Array / subscript parameter",
    "src": "/images/function-forge/glyphs/index.png",
    "strokePath": [
      [
        0.229,
        0.146
      ],
      [
        0.312,
        0.146
      ],
      [
        0.396,
        0.188
      ],
      [
        0.188,
        0.229
      ],
      [
        0.188,
        0.354
      ],
      [
        0.188,
        0.438
      ],
      [
        0.188,
        0.562
      ],
      [
        0.229,
        0.688
      ],
      [
        0.271,
        0.771
      ],
      [
        0.271,
        0.812
      ],
      [
        0.354,
        0.812
      ],
      [
        0.229,
        0.854
      ],
      [
        0.271,
        0.146
      ],
      [
        0.521,
        0.188
      ],
      [
        0.646,
        0.229
      ],
      [
        0.729,
        0.188
      ],
      [
        0.688,
        0.312
      ],
      [
        0.688,
        0.396
      ],
      [
        0.688,
        0.521
      ],
      [
        0.729,
        0.646
      ],
      [
        0.729,
        0.771
      ],
      [
        0.646,
        0.854
      ],
      [
        0.521,
        0.771
      ],
      [
        0.604,
        0.854
      ],
      [
        0.688,
        0.604
      ],
      [
        0.688,
        0.229
      ]
    ]
  },
  {
    "id": "eq",
    "symbol": "==",
    "label": "Equality comparison",
    "src": "/images/function-forge/glyphs/eq.png",
    "strokePath": [
      [
        0.188,
        0.354
      ],
      [
        0.271,
        0.438
      ],
      [
        0.354,
        0.354
      ],
      [
        0.396,
        0.396
      ],
      [
        0.479,
        0.438
      ],
      [
        0.271,
        0.354
      ],
      [
        0.188,
        0.562
      ],
      [
        0.271,
        0.646
      ],
      [
        0.229,
        0.604
      ],
      [
        0.312,
        0.646
      ],
      [
        0.396,
        0.562
      ],
      [
        0.479,
        0.562
      ],
      [
        0.396,
        0.688
      ],
      [
        0.312,
        0.562
      ],
      [
        0.646,
        0.396
      ],
      [
        0.688,
        0.354
      ],
      [
        0.771,
        0.438
      ],
      [
        0.854,
        0.354
      ],
      [
        0.854,
        0.438
      ],
      [
        0.688,
        0.562
      ],
      [
        0.729,
        0.604
      ],
      [
        0.646,
        0.688
      ],
      [
        0.771,
        0.646
      ],
      [
        0.854,
        0.562
      ],
      [
        0.854,
        0.646
      ],
      [
        0.729,
        0.688
      ]
    ]
  },
  {
    "id": "neq",
    "symbol": "!=",
    "label": "Inequality comparison",
    "src": "/images/function-forge/glyphs/neq.png",
    "strokePath": [
      [
        0.146,
        0.396
      ],
      [
        0.104,
        0.562
      ],
      [
        0.146,
        0.604
      ],
      [
        0.438,
        0.271
      ],
      [
        0.396,
        0.354
      ],
      [
        0.438,
        0.396
      ],
      [
        0.438,
        0.438
      ],
      [
        0.438,
        0.521
      ],
      [
        0.479,
        0.604
      ],
      [
        0.479,
        0.479
      ],
      [
        0.521,
        0.438
      ],
      [
        0.521,
        0.312
      ],
      [
        0.479,
        0.229
      ],
      [
        0.479,
        0.312
      ],
      [
        0.521,
        0.479
      ],
      [
        0.479,
        0.729
      ],
      [
        0.438,
        0.729
      ],
      [
        0.688,
        0.438
      ],
      [
        0.812,
        0.438
      ],
      [
        0.854,
        0.396
      ],
      [
        0.729,
        0.396
      ],
      [
        0.646,
        0.562
      ],
      [
        0.688,
        0.562
      ],
      [
        0.812,
        0.562
      ],
      [
        0.854,
        0.604
      ],
      [
        0.729,
        0.604
      ]
    ]
  },
  {
    "id": "lt",
    "symbol": "<",
    "label": "Less-than comparison",
    "src": "/images/function-forge/glyphs/lt.png",
    "strokePath": [
      [
        0.604,
        0.146
      ],
      [
        0.562,
        0.229
      ],
      [
        0.521,
        0.312
      ],
      [
        0.438,
        0.354
      ],
      [
        0.354,
        0.396
      ],
      [
        0.312,
        0.479
      ],
      [
        0.312,
        0.521
      ],
      [
        0.396,
        0.479
      ],
      [
        0.438,
        0.396
      ],
      [
        0.562,
        0.312
      ],
      [
        0.604,
        0.229
      ],
      [
        0.688,
        0.188
      ],
      [
        0.729,
        0.188
      ],
      [
        0.479,
        0.271
      ],
      [
        0.396,
        0.562
      ],
      [
        0.354,
        0.562
      ],
      [
        0.438,
        0.646
      ],
      [
        0.479,
        0.646
      ],
      [
        0.479,
        0.688
      ],
      [
        0.562,
        0.729
      ],
      [
        0.604,
        0.771
      ],
      [
        0.562,
        0.771
      ],
      [
        0.646,
        0.854
      ],
      [
        0.729,
        0.812
      ],
      [
        0.646,
        0.771
      ],
      [
        0.438,
        0.562
      ]
    ]
  },
  {
    "id": "gt",
    "symbol": ">",
    "label": "Greater-than comparison",
    "src": "/images/function-forge/glyphs/gt.png",
    "strokePath": [
      [
        0.312,
        0.146
      ],
      [
        0.271,
        0.229
      ],
      [
        0.354,
        0.188
      ],
      [
        0.396,
        0.188
      ],
      [
        0.438,
        0.271
      ],
      [
        0.479,
        0.271
      ],
      [
        0.521,
        0.312
      ],
      [
        0.604,
        0.354
      ],
      [
        0.646,
        0.438
      ],
      [
        0.562,
        0.396
      ],
      [
        0.479,
        0.354
      ],
      [
        0.646,
        0.479
      ],
      [
        0.604,
        0.562
      ],
      [
        0.604,
        0.646
      ],
      [
        0.521,
        0.604
      ],
      [
        0.479,
        0.688
      ],
      [
        0.396,
        0.729
      ],
      [
        0.312,
        0.771
      ],
      [
        0.312,
        0.812
      ],
      [
        0.438,
        0.812
      ],
      [
        0.479,
        0.729
      ],
      [
        0.562,
        0.688
      ],
      [
        0.688,
        0.521
      ],
      [
        0.688,
        0.479
      ],
      [
        0.438,
        0.188
      ],
      [
        0.312,
        0.854
      ]
    ]
  },
  {
    "id": "lte",
    "symbol": "<=",
    "label": "Less-or-equal comparison",
    "src": "/images/function-forge/glyphs/lte.png",
    "strokePath": [
      [
        0.562,
        0.146
      ],
      [
        0.562,
        0.188
      ],
      [
        0.604,
        0.229
      ],
      [
        0.688,
        0.188
      ],
      [
        0.521,
        0.312
      ],
      [
        0.438,
        0.354
      ],
      [
        0.354,
        0.312
      ],
      [
        0.312,
        0.438
      ],
      [
        0.396,
        0.479
      ],
      [
        0.438,
        0.438
      ],
      [
        0.479,
        0.521
      ],
      [
        0.438,
        0.562
      ],
      [
        0.562,
        0.521
      ],
      [
        0.646,
        0.562
      ],
      [
        0.521,
        0.604
      ],
      [
        0.646,
        0.646
      ],
      [
        0.438,
        0.312
      ],
      [
        0.354,
        0.771
      ],
      [
        0.312,
        0.854
      ],
      [
        0.396,
        0.771
      ],
      [
        0.479,
        0.812
      ],
      [
        0.562,
        0.771
      ],
      [
        0.562,
        0.854
      ],
      [
        0.438,
        0.854
      ],
      [
        0.646,
        0.812
      ],
      [
        0.646,
        0.771
      ]
    ]
  },
  {
    "id": "gte",
    "symbol": ">=",
    "label": "Greater-or-equal comparison",
    "src": "/images/function-forge/glyphs/gte.png",
    "strokePath": [
      [
        0.312,
        0.146
      ],
      [
        0.312,
        0.188
      ],
      [
        0.396,
        0.146
      ],
      [
        0.438,
        0.271
      ],
      [
        0.521,
        0.312
      ],
      [
        0.479,
        0.229
      ],
      [
        0.646,
        0.354
      ],
      [
        0.521,
        0.354
      ],
      [
        0.604,
        0.438
      ],
      [
        0.521,
        0.479
      ],
      [
        0.438,
        0.521
      ],
      [
        0.354,
        0.604
      ],
      [
        0.312,
        0.604
      ],
      [
        0.479,
        0.562
      ],
      [
        0.562,
        0.521
      ],
      [
        0.646,
        0.438
      ],
      [
        0.646,
        0.396
      ],
      [
        0.312,
        0.771
      ],
      [
        0.312,
        0.854
      ],
      [
        0.396,
        0.812
      ],
      [
        0.479,
        0.812
      ],
      [
        0.562,
        0.771
      ],
      [
        0.562,
        0.854
      ],
      [
        0.438,
        0.854
      ],
      [
        0.646,
        0.812
      ],
      [
        0.646,
        0.771
      ]
    ]
  }
];

export const FORGE_GLYPH_BY_ID: Record<string, GlyphAsset> = Object.fromEntries(
  FORGE_GLYPHS.map((g) => [g.id, g])
);

export const FORGE_WEAPONS: Record<ForgeVisualTier, Record<ForgeWeaponType, WeaponAsset>> = {
  "dusk": {
    "sword": {
      "src": "/images/function-forge/weapons/dusk-sword.png",
      "width": 232,
      "height": 91,
      "socketX": 0.322,
      "socketY": 0.493,
      "socketR": 0.115
    },
    "bow": {
      "src": "/images/function-forge/weapons/dusk-bow.png",
      "width": 234,
      "height": 69,
      "socketX": 0.495,
      "socketY": 0.295,
      "socketR": 0.145
    },
    "staff": {
      "src": "/images/function-forge/weapons/dusk-staff.png",
      "width": 233,
      "height": 86,
      "socketX": 0.849,
      "socketY": 0.484,
      "socketR": 0.14
    },
    "dagger": {
      "src": "/images/function-forge/weapons/dusk-dagger.png",
      "width": 205,
      "height": 83,
      "socketX": 0.365,
      "socketY": 0.495,
      "socketR": 0.125
    },
    "axe": {
      "src": "/images/function-forge/weapons/dusk-axe.png",
      "width": 220,
      "height": 121,
      "socketX": 0.835,
      "socketY": 0.417,
      "socketR": 0.095
    }
  },
  "dread": {
    "sword": {
      "src": "/images/function-forge/weapons/dread-sword.png",
      "width": 235,
      "height": 90,
      "socketX": 0.334,
      "socketY": 0.497,
      "socketR": 0.12
    },
    "bow": {
      "src": "/images/function-forge/weapons/dread-bow.png",
      "width": 265,
      "height": 85,
      "socketX": 0.543,
      "socketY": 0.401,
      "socketR": 0.13
    },
    "staff": {
      "src": "/images/function-forge/weapons/dread-staff.png",
      "width": 243,
      "height": 103,
      "socketX": 0.83,
      "socketY": 0.494,
      "socketR": 0.125
    },
    "dagger": {
      "src": "/images/function-forge/weapons/dread-dagger.png",
      "width": 259,
      "height": 89,
      "socketX": 0.333,
      "socketY": 0.497,
      "socketR": 0.125
    },
    "axe": {
      "src": "/images/function-forge/weapons/dread-axe.png",
      "width": 232,
      "height": 133,
      "socketX": 0.787,
      "socketY": 0.495,
      "socketR": 0.09
    }
  },
  "blight": {
    "sword": {
      "src": "/images/function-forge/weapons/blight-sword.png",
      "width": 323,
      "height": 134,
      "socketX": 0.331,
      "socketY": 0.49,
      "socketR": 0.105
    },
    "bow": {
      "src": "/images/function-forge/weapons/blight-bow.png",
      "width": 239,
      "height": 124,
      "socketX": 0.496,
      "socketY": 0.326,
      "socketR": 0.115
    },
    "staff": {
      "src": "/images/function-forge/weapons/blight-staff.png",
      "width": 322,
      "height": 115,
      "socketX": 0.762,
      "socketY": 0.498,
      "socketR": 0.135
    },
    "dagger": {
      "src": "/images/function-forge/weapons/blight-dagger.png",
      "width": 288,
      "height": 106,
      "socketX": 0.347,
      "socketY": 0.486,
      "socketR": 0.12
    },
    "axe": {
      "src": "/images/function-forge/weapons/blight-axe.png",
      "width": 287,
      "height": 159,
      "socketX": 0.753,
      "socketY": 0.488,
      "socketR": 0.088
    }
  },
  "eden_cursed": {
    "sword": {
      "src": "/images/function-forge/weapons/eden_cursed-sword.png",
      "width": 332,
      "height": 109,
      "socketX": 0.322,
      "socketY": 0.495,
      "socketR": 0.105
    },
    "bow": {
      "src": "/images/function-forge/weapons/eden_cursed-bow.png",
      "width": 237,
      "height": 140,
      "socketX": 0.498,
      "socketY": 0.322,
      "socketR": 0.11
    },
    "staff": {
      "src": "/images/function-forge/weapons/eden_cursed-staff.png",
      "width": 313,
      "height": 115,
      "socketX": 0.768,
      "socketY": 0.468,
      "socketR": 0.145
    },
    "dagger": {
      "src": "/images/function-forge/weapons/eden_cursed-dagger.png",
      "width": 278,
      "height": 110,
      "socketX": 0.322,
      "socketY": 0.445,
      "socketR": 0.115
    },
    "axe": {
      "src": "/images/function-forge/weapons/eden_cursed-axe.png",
      "width": 290,
      "height": 186,
      "socketX": 0.72,
      "socketY": 0.495,
      "socketR": 0.09
    }
  },
  "eden_cleansed": {
    "sword": {
      "src": "/images/function-forge/weapons/eden_cleansed-sword.png",
      "width": 277,
      "height": 116,
      "socketX": 0.323,
      "socketY": 0.494,
      "socketR": 0.105
    },
    "bow": {
      "src": "/images/function-forge/weapons/eden_cleansed-bow.png",
      "width": 282,
      "height": 106,
      "socketX": 0.499,
      "socketY": 0.198,
      "socketR": 0.115
    },
    "staff": {
      "src": "/images/function-forge/weapons/eden_cleansed-staff.png",
      "width": 281,
      "height": 121,
      "socketX": 0.744,
      "socketY": 0.501,
      "socketR": 0.11
    },
    "dagger": {
      "src": "/images/function-forge/weapons/eden_cleansed-dagger.png",
      "width": 248,
      "height": 107,
      "socketX": 0.371,
      "socketY": 0.491,
      "socketR": 0.115
    },
    "axe": {
      "src": "/images/function-forge/weapons/eden_cleansed-axe.png",
      "width": 271,
      "height": 144,
      "socketX": 0.739,
      "socketY": 0.497,
      "socketR": 0.095
    }
  }
};

export const FORGE_WEAPON_TYPES: ForgeWeaponType[] = ['sword', 'bow', 'staff', 'dagger', 'axe'];
