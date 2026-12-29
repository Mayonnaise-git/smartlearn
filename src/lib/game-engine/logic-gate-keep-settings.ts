/**
 * Logic Gate Keep — Hybrid Automatic Positioning & Per-Setting Normalized Scene Anchors
 *
 * All structural coordinates are expressed in normalized [0..1] scenery space
 * (x: 0 left -> 1 right, y: 0 top -> 1 bottom) so any scenery replacement or viewport resize
 * automatically adapts character placement, scaling, ground alignment, and animation paths.
 *
 * Preserves independent identities and anchor layouts across all 4 settings:
 *   1. Dusk   (Easy — Twilight Dusk Gatehouse)
 *   2. Dread  (Intermediate — Storm-Mist Siege Keep)
 *   3. Blight (Advanced — Blood-Moon Obsidian Keep)
 *   4. Eden   (Purified — Golden Dawn Royal Keep)
 */

import type { GameDifficultyTier } from './types';

export type LogicGateSettingId = 'dusk' | 'dread' | 'blight' | 'eden';

export interface ScenePoint {
  /** Normalized horizontal coordinate [0..1] from left edge of scenery */
  x: number;
  /** Normalized vertical coordinate [0..1] from top edge of scenery */
  y: number;
}

export interface SceneRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SceneChainAnchor {
  x: number;
  topY: number;
  height: number;
  linkedTo: 'portcullis' | 'trapdoor';
}

export interface SceneGearAnchor {
  /** Normalized center X [0..1] */
  x: number;
  /** Normalized center Y [0..1] */
  y: number;
  /** Circular diameter as a fraction of scenery height so it remains a true circle */
  diameterNormY: number;
  spritePath: string;
  /** 1 = clockwise, -1 = counter-clockwise when mechanism opens */
  direction: 1 | -1;
  linkedTo: 'portcullis' | 'trapdoor' | 'both';
}

export interface SceneAnchorsConfig {
  /** Fallback natural dimensions; automatically superseded at runtime by img.naturalWidth/Height */
  defaultNaturalWidth: number;
  defaultNaturalHeight: number;
  balcony: {
    /** Normalized Y of the walkable balcony floor behind the railing (ground-contact line) */
    floorY: number;
    /** Normalized X center standing position */
    centerX: number;
    /** Normalized X when reaching for the Golden (TRUE) left lever */
    goldenLeverX: number;
    /** Normalized X when reaching for the Red (FALSE) right lever */
    redLeverX: number;
    /** Target avatar height as a fraction of rendered scenery height (auto-scales BattlePixelHero!) */
    avatarHeightNorm: number;
  };
  /** Normalized inset [0..1] clipping ONLY the foreground balcony railing for natural leg occlusion */
  railingInset: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  goldenLever: {
    pivotX: number;
    pivotY: number;
    lengthNorm: number;
    mask: SceneRect;
  };
  redLever: {
    pivotX: number;
    pivotY: number;
    lengthNorm: number;
    mask: SceneRect;
  };
  portcullis: SceneRect;
  trapdoor: {
    /** 4 normalized corners [topLeft, topRight, bottomRight, bottomLeft] in bridge perspective */
    polygon: [ScenePoint, ScenePoint, ScenePoint, ScenePoint];
    pitBounds: SceneRect;
    splashX: number;
    /** Normalized Y of the water splash anchor inside the open pit */
    splashBottomY: number;
    splashWidthNorm: number;
  };
  bridge: {
    /** Normalized Y baseline where bridge characters' feet touch the stone road */
    groundY: number;
    /** Off-screen spawn X on the left side of the bridge */
    spawnLeftX: number;
    /** Stop X for friendly NPC inspection */
    npcInspectX: number;
    /** Stop X for spy/monster inspection (centered directly over the trapdoor) */
    enemyInspectX: number;
    /** Stop X for the towering Final Boss */
    bossInspectX: number;
    /** Target X & Y where characters enter the open castle gateway */
    gatewayEntryX: number;
    gatewayEntryY: number;
    /** Target Y where falling enemies vanish into the trapdoor pit */
    pitFallEndY: number;
    /** Proportional character heights as fractions of rendered scenery height */
    normalActorHeightNorm: number;
    bossActorHeightNorm: number;
    heroCutsceneHeightNorm: number;
    judgeHeightNorm: number;
    /** Cutscene anchors */
    heroCutsceneX: number;
    judgeCutsceneX: number;
    gemX: number;
    gemY: number;
  };
  /** Per-setting connected chains that move with the portcullis & trapdoor */
  chains: SceneChainAnchor[];
  /** Per-setting interlocking gears that spin when the portcullis or trapdoor operates */
  gears: SceneGearAnchor[];
}

export interface LogicGateSettingConfig {
  id: LogicGateSettingId;
  name: string;
  subtitle: string;
  bgPath: string;
  ambientEffect: 'fireflies' | 'storm_rain' | 'blood_embers' | 'golden_motes';
  stageBorderClass: string;
  hudBorderClass: string;
  hudBgClass: string;
  /** Per-setting sprite shadow/rim so characters stay readable in dark Blight/Dread AND bright Eden */
  spriteFilter: string;
  /** Per-setting water splash tint/opacity for natural blending into each setting's moat lighting */
  splashFilter: string;
  splashOpacity: number;
  /** Per-setting impact starburst contrast (for Boss Arcane Blast & Citadel Judge Verdict) */
  impactFilter: string;
  /** Dark interior tunnel gradient behind the sliding iron portcullis */
  archTunnelBg: string;
  /** Subtle ambient vignette overlay tuned per setting */
  vignetteCss: string;
  /** Per-setting wooden trapdoor leaf shading so open leaves match each setting's wood lighting */
  trapdoorLeafBg: string;
  /** Per-setting stone/wood wall tone used to cleanly mask the static lever handle when pivoting */
  leverBackdropColor: string;
  /** Independent normalized [0..1] structural anchors for this scenery */
  anchors: SceneAnchorsConfig;
}

/** Helper to build a normalized CSS clip-path inset string from [0..1] bounds */
export function toClipInsetCss(inset: {
  top: number;
  right: number;
  bottom: number;
  left: number;
}): string {
  return `inset(${(inset.top * 100).toFixed(2)}% ${(inset.right * 100).toFixed(2)}% ${(
    inset.bottom * 100
  ).toFixed(2)}% ${(inset.left * 100).toFixed(2)}%)`;
}

/** Helper to build a normalized CSS clip-path polygon string from 4 [0..1] points */
export function toClipPolygonCss(
  pts: [ScenePoint, ScenePoint, ScenePoint, ScenePoint]
): string {
  return `polygon(${pts
    .map((p) => `${(p.x * 100).toFixed(2)}% ${(p.y * 100).toFixed(2)}%`)
    .join(', ')})`;
}

/** Helper: convert normalized Y [0..1 from top] to CSS bottom percentage */
export function normYToBottomPct(y: number): number {
  return (1 - y) * 100;
}

/** Shared base anchor template for the 1820x512 symmetrical panoramic Gatehouse sceneries */
function createPanoramicAnchors(overrides?: {
  balconyFloorY?: number;
  railingTop?: number;
  railingBottom?: number;
  portcullis?: SceneRect;
  goldenPivotX?: number;
  goldenPivotY?: number;
  redPivotX?: number;
  redPivotY?: number;
  chains?: SceneChainAnchor[];
  gears?: SceneGearAnchor[];
}): SceneAnchorsConfig {
  const railingTop = overrides?.railingTop ?? 0.272;
  const railingBottom = overrides?.railingBottom ?? 0.658;
  const balconyFloorY = overrides?.balconyFloorY ?? 0.338;
  const goldenPivotX = overrides?.goldenPivotX ?? 0.456;
  const goldenPivotY = overrides?.goldenPivotY ?? 0.266;
  const redPivotX = overrides?.redPivotX ?? 0.543;
  const redPivotY = overrides?.redPivotY ?? 0.266;

  return {
    defaultNaturalWidth: 1820,
    defaultNaturalHeight: 512,
    balcony: {
      floorY: balconyFloorY,
      centerX: 0.5,
      goldenLeverX: goldenPivotX + 0.008,
      redLeverX: redPivotX - 0.008,
      avatarHeightNorm: 0.24,
    },
    railingInset: {
      top: railingTop,
      right: 0.428,
      bottom: railingBottom,
      left: 0.428,
    },
    goldenLever: {
      pivotX: goldenPivotX,
      pivotY: goldenPivotY,
      lengthNorm: 0.068,
      mask: { left: goldenPivotX - 0.015, top: goldenPivotY - 0.068, width: 0.022, height: 0.062 },
    },
    redLever: {
      pivotX: redPivotX,
      pivotY: redPivotY,
      lengthNorm: 0.068,
      mask: { left: redPivotX - 0.006, top: redPivotY - 0.068, width: 0.022, height: 0.062 },
    },
    portcullis: overrides?.portcullis ?? {
      left: 0.467,
      top: 0.422,
      width: 0.066,
      height: 0.262,
    },
    trapdoor: {
      polygon: [
        { x: 0.456, y: 0.722 },
        { x: 0.544, y: 0.722 },
        { x: 0.562, y: 0.804 },
        { x: 0.438, y: 0.804 },
      ],
      pitBounds: { left: 0.438, top: 0.722, width: 0.124, height: 0.082 },
      splashX: 0.5,
      splashBottomY: 0.804,
      splashWidthNorm: 0.065,
    },
    bridge: {
      groundY: 0.778,
      spawnLeftX: -0.05,
      npcInspectX: 0.5,
      enemyInspectX: 0.5,
      bossInspectX: 0.365,
      gatewayEntryX: 0.5,
      gatewayEntryY: 0.675,
      pitFallEndY: 1.06,
      normalActorHeightNorm: 0.28,
      bossActorHeightNorm: 0.54,
      heroCutsceneHeightNorm: 0.29,
      judgeHeightNorm: 0.38,
      heroCutsceneX: 0.41,
      judgeCutsceneX: 0.59,
      gemX: 0.545,
      gemY: 0.68,
    },
    chains: overrides?.chains ?? [
      { x: 0.395, topY: 0.31, height: 0.32, linkedTo: 'portcullis' },
      { x: 0.605, topY: 0.31, height: 0.32, linkedTo: 'portcullis' },
      { x: 0.458, topY: 0.46, height: 0.22, linkedTo: 'trapdoor' },
      { x: 0.542, topY: 0.46, height: 0.22, linkedTo: 'trapdoor' },
    ],
    gears: overrides?.gears ?? [],
  };
}

export const LOGIC_GATE_SETTINGS: Record<LogicGateSettingId, LogicGateSettingConfig> = {
  dusk: {
    id: 'dusk',
    name: 'Dusk',
    subtitle: 'Twilight Dusk Gatehouse',
    bgPath: '/images/logic-gate-keep/bg-keep-easy.webp',
    ambientEffect: 'fireflies',
    stageBorderClass: 'border-amber-500/80 shadow-[0_6px_0_#070b14]',
    hudBorderClass: 'border-amber-600/70',
    hudBgClass: 'bg-[#0d1424]',
    spriteFilter: 'drop-shadow(0 5px 6px rgba(4,8,18,0.85))',
    splashFilter: 'brightness(0.96) saturate(1.05) drop-shadow(0 0 6px rgba(45,212,191,0.45))',
    splashOpacity: 0.92,
    impactFilter: 'drop-shadow(0 0 12px rgba(251,146,60,0.8))',
    archTunnelBg: 'linear-gradient(180deg, #050810 0%, #0b1120 68%, #131c2e 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 64%, rgba(6,10,22,0.34) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #6b4426 0%, #4e301a 100%)',
    leverBackdropColor: '#484047',
    anchors: createPanoramicAnchors({
      balconyFloorY: 0.338,
      railingTop: 0.272,
      railingBottom: 0.658,
      goldenPivotX: 0.456,
      goldenPivotY: 0.266,
      redPivotX: 0.543,
      redPivotY: 0.266,
      portcullis: { left: 0.467, top: 0.422, width: 0.066, height: 0.262 },
      chains: [
        { x: 0.394, topY: 0.32, height: 0.31, linkedTo: 'portcullis' },
        { x: 0.606, topY: 0.32, height: 0.31, linkedTo: 'portcullis' },
      ],
      gears: [
        { x: 0.396, y: 0.203, diameterNormY: 0.098, spritePath: '/images/logic-gate-keep/gear-dusk.png', direction: 1, linkedTo: 'both' },
        { x: 0.409, y: 0.162, diameterNormY: 0.058, spritePath: '/images/logic-gate-keep/gear-dusk.png', direction: -1, linkedTo: 'both' },
        { x: 0.604, y: 0.203, diameterNormY: 0.098, spritePath: '/images/logic-gate-keep/gear-dusk.png', direction: -1, linkedTo: 'both' },
        { x: 0.591, y: 0.162, diameterNormY: 0.058, spritePath: '/images/logic-gate-keep/gear-dusk.png', direction: 1, linkedTo: 'both' },
      ],
    }),
  },
  dread: {
    id: 'dread',
    name: 'Dread',
    subtitle: 'Storm-Mist Siege Keep',
    bgPath: '/images/logic-gate-keep/bg-keep-intermediate.webp',
    ambientEffect: 'storm_rain',
    stageBorderClass: 'border-violet-500/80 shadow-[0_6px_0_#090616]',
    hudBorderClass: 'border-violet-600/70',
    hudBgClass: 'bg-[#120e24]',
    spriteFilter:
      'drop-shadow(0 5px 7px rgba(4,4,14,0.92)) drop-shadow(0 0 3px rgba(196,181,253,0.4))',
    splashFilter:
      'hue-rotate(16deg) brightness(0.84) saturate(0.95) drop-shadow(0 0 8px rgba(139,92,246,0.45))',
    splashOpacity: 0.86,
    impactFilter: 'drop-shadow(0 0 14px rgba(192,132,252,0.85))',
    archTunnelBg: 'linear-gradient(180deg, #060410 0%, #100b22 68%, #1a1233 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 58%, rgba(10,6,24,0.45) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #523b34 0%, #372521 100%)',
    leverBackdropColor: '#3f3d4d',
    anchors: createPanoramicAnchors({
      balconyFloorY: 0.332,
      railingTop: 0.264,
      railingBottom: 0.662,
      goldenPivotX: 0.456,
      goldenPivotY: 0.256,
      redPivotX: 0.544,
      redPivotY: 0.256,
      portcullis: { left: 0.466, top: 0.412, width: 0.068, height: 0.275 },
      chains: [
        { x: 0.455, topY: 0.45, height: 0.22, linkedTo: 'portcullis' },
        { x: 0.545, topY: 0.45, height: 0.22, linkedTo: 'portcullis' },
        { x: 0.352, topY: 0.38, height: 0.25, linkedTo: 'trapdoor' },
        { x: 0.648, topY: 0.38, height: 0.25, linkedTo: 'trapdoor' },
      ],
      gears: [
        { x: 0.394, y: 0.312, diameterNormY: 0.088, spritePath: '/images/logic-gate-keep/gear-dread.png', direction: 1, linkedTo: 'both' },
        { x: 0.348, y: 0.312, diameterNormY: 0.072, spritePath: '/images/logic-gate-keep/gear-dread.png', direction: -1, linkedTo: 'both' },
        { x: 0.606, y: 0.312, diameterNormY: 0.088, spritePath: '/images/logic-gate-keep/gear-dread.png', direction: -1, linkedTo: 'both' },
        { x: 0.652, y: 0.312, diameterNormY: 0.072, spritePath: '/images/logic-gate-keep/gear-dread.png', direction: 1, linkedTo: 'both' },
      ],
    }),
  },
  blight: {
    id: 'blight',
    name: 'Blight',
    subtitle: 'Blood-Moon Obsidian Keep',
    bgPath: '/images/logic-gate-keep/bg-keep-advanced.webp',
    ambientEffect: 'blood_embers',
    stageBorderClass: 'border-red-600/85 shadow-[0_6px_0_#1a0407]',
    hudBorderClass: 'border-red-700/75',
    hudBgClass: 'bg-[#1a0a0e]',
    spriteFilter:
      'drop-shadow(0 5px 8px rgba(0,0,0,0.95)) drop-shadow(0 0 4px rgba(254,202,202,0.45))',
    splashFilter:
      'hue-rotate(-145deg) brightness(0.72) saturate(0.85) drop-shadow(0 0 7px rgba(220,38,38,0.4))',
    splashOpacity: 0.82,
    impactFilter: 'drop-shadow(0 0 14px rgba(239,68,68,0.9))',
    archTunnelBg: 'linear-gradient(180deg, #0c0204 0%, #19060a 68%, #260b10 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 56%, rgba(22,4,8,0.48) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #5c3322 0%, #3b1e14 100%)',
    leverBackdropColor: '#40343a',
    anchors: createPanoramicAnchors({
      balconyFloorY: 0.336,
      railingTop: 0.271,
      railingBottom: 0.66,
      goldenPivotX: 0.458,
      goldenPivotY: 0.264,
      redPivotX: 0.542,
      redPivotY: 0.264,
      portcullis: { left: 0.466, top: 0.415, width: 0.068, height: 0.272 },
      chains: [
        { x: 0.445, topY: 0.47, height: 0.2, linkedTo: 'portcullis' },
        { x: 0.555, topY: 0.47, height: 0.2, linkedTo: 'portcullis' },
      ],
      gears: [
        { x: 0.409, y: 0.256, diameterNormY: 0.105, spritePath: '/images/logic-gate-keep/gear-blight.png', direction: 1, linkedTo: 'both' },
        { x: 0.398, y: 0.200, diameterNormY: 0.056, spritePath: '/images/logic-gate-keep/gear-blight.png', direction: -1, linkedTo: 'both' },
        { x: 0.591, y: 0.256, diameterNormY: 0.105, spritePath: '/images/logic-gate-keep/gear-blight.png', direction: -1, linkedTo: 'both' },
        { x: 0.602, y: 0.200, diameterNormY: 0.056, spritePath: '/images/logic-gate-keep/gear-blight.png', direction: 1, linkedTo: 'both' },
      ],
    }),
  },
  eden: {
    id: 'eden',
    name: 'Eden',
    subtitle: 'Golden Dawn Royal Keep',
    bgPath: '/images/logic-gate-keep/bg-keep-purified.webp',
    ambientEffect: 'golden_motes',
    stageBorderClass: 'border-amber-400 shadow-[0_6px_0_#0b1d28]',
    hudBorderClass: 'border-amber-400/80',
    hudBgClass: 'bg-[#0b1f2a]',
    spriteFilter: 'drop-shadow(0 4px 5px rgba(15,23,42,0.68)) contrast(1.04)',
    splashFilter: 'saturate(1.1) contrast(1.06) drop-shadow(0 2px 5px rgba(14,116,144,0.4))',
    splashOpacity: 0.94,
    impactFilter: 'contrast(1.1) drop-shadow(0 2px 8px rgba(180,83,9,0.55))',
    archTunnelBg: 'linear-gradient(180deg, #0f172a 0%, #1e293b 68%, #2c3e55 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 68%, rgba(12,30,45,0.14) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #875830 0%, #633d1e 100%)',
    leverBackdropColor: '#7a7265',
    anchors: createPanoramicAnchors({
      // Eden's balcony sits slightly lower & narrower in the 1820x512 sunlit composition
      balconyFloorY: 0.372,
      railingTop: 0.308,
      railingBottom: 0.624,
      goldenPivotX: 0.4626,
      goldenPivotY: 0.2969,
      redPivotX: 0.5374,
      redPivotY: 0.2969,
      portcullis: { left: 0.468, top: 0.445, width: 0.064, height: 0.232 },
      chains: [
        { x: 0.459, topY: 0.46, height: 0.21, linkedTo: 'portcullis' },
        { x: 0.541, topY: 0.46, height: 0.21, linkedTo: 'portcullis' },
      ],
      gears: [
        { x: 0.432, y: 0.431, diameterNormY: 0.082, spritePath: '/images/logic-gate-keep/gear-eden.png', direction: 1, linkedTo: 'both' },
        { x: 0.432, y: 0.282, diameterNormY: 0.072, spritePath: '/images/logic-gate-keep/gear-eden.png', direction: -1, linkedTo: 'both' },
        { x: 0.568, y: 0.431, diameterNormY: 0.082, spritePath: '/images/logic-gate-keep/gear-eden.png', direction: -1, linkedTo: 'both' },
        { x: 0.568, y: 0.282, diameterNormY: 0.072, spritePath: '/images/logic-gate-keep/gear-eden.png', direction: 1, linkedTo: 'both' },
      ],
    }),
  },
};

export function settingIdForTier(tier: GameDifficultyTier): LogicGateSettingId {
  if (tier === 'easy') return 'dusk';
  if (tier === 'intermediate') return 'dread';
  return 'blight';
}
