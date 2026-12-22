/**
 * Logic Gate Keep — 4-Setting Visual Identity & Shared Architecture Config
 * Preserves the unique atmosphere, palette, lighting, and VFX compatibility of:
 *   1. Dusk   (Easy — Twilight Dusk Gatehouse)
 *   2. Dread  (Intermediate — Storm-Mist Siege Keep)
 *   3. Blight (Advanced — Blood-Moon Obsidian Keep)
 *   4. Eden   (Purified — Golden Dawn Royal Keep)
 */

import type { GameDifficultyTier } from './types';

export type LogicGateSettingId = 'dusk' | 'dread' | 'blight' | 'eden';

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
}

export const LOGIC_GATE_SETTINGS: Record<LogicGateSettingId, LogicGateSettingConfig> = {
  dusk: {
    id: 'dusk',
    name: 'Dusk',
    subtitle: 'Twilight Dusk Gatehouse',
    bgPath: '/images/logic-gate-keep/bg-keep-easy.png',
    ambientEffect: 'fireflies',
    stageBorderClass: 'border-amber-500/80 shadow-[0_6px_0_#070b14]',
    hudBorderClass: 'border-amber-600/70',
    hudBgClass: 'bg-[#0d1424]',
    spriteFilter: 'drop-shadow(0 5px 6px rgba(4,8,18,0.85))',
    splashFilter: 'brightness(0.96) saturate(1.05) drop-shadow(0 0 6px rgba(45,212,191,0.45))',
    splashOpacity: 0.92,
    impactFilter: 'drop-shadow(0 0 12px rgba(251,146,60,0.8))',
    archTunnelBg: 'linear-gradient(180deg, #050810 0%, #0b1120 68%, #131c2e 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 60%, rgba(6,10,22,0.38) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #6b4426 0%, #4e301a 100%)',
  },
  dread: {
    id: 'dread',
    name: 'Dread',
    subtitle: 'Storm-Mist Siege Keep',
    bgPath: '/images/logic-gate-keep/bg-keep-intermediate.png',
    ambientEffect: 'storm_rain',
    stageBorderClass: 'border-violet-500/80 shadow-[0_6px_0_#090616]',
    hudBorderClass: 'border-violet-600/70',
    hudBgClass: 'bg-[#120e24]',
    spriteFilter:
      'drop-shadow(0 5px 7px rgba(4,4,14,0.92)) drop-shadow(0 0 3px rgba(196,181,253,0.38))',
    splashFilter: 'hue-rotate(16deg) brightness(0.84) saturate(0.95) drop-shadow(0 0 8px rgba(139,92,246,0.45))',
    splashOpacity: 0.85,
    impactFilter: 'drop-shadow(0 0 14px rgba(192,132,252,0.85))',
    archTunnelBg: 'linear-gradient(180deg, #060410 0%, #100b22 68%, #1a1233 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 55%, rgba(10,6,24,0.48) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #523b34 0%, #372521 100%)',
  },
  blight: {
    id: 'blight',
    name: 'Blight',
    subtitle: 'Blood-Moon Obsidian Keep',
    bgPath: '/images/logic-gate-keep/bg-keep-advanced.png',
    ambientEffect: 'blood_embers',
    stageBorderClass: 'border-red-600/85 shadow-[0_6px_0_#1a0407]',
    hudBorderClass: 'border-red-700/75',
    hudBgClass: 'bg-[#1a0a0e]',
    // Rim highlight ensures dark cloaked spies & paladins stay 100% readable against obsidian stone
    spriteFilter:
      'drop-shadow(0 5px 8px rgba(0,0,0,0.95)) drop-shadow(0 0 4px rgba(254,202,202,0.45))',
    // Subtle crimson-muted tint so splash blends naturally into Blood-Moon dark moat water
    splashFilter: 'hue-rotate(-145deg) brightness(0.72) saturate(0.85) drop-shadow(0 0 7px rgba(220,38,38,0.4))',
    splashOpacity: 0.82,
    impactFilter: 'drop-shadow(0 0 14px rgba(239,68,68,0.9))',
    archTunnelBg: 'linear-gradient(180deg, #0c0204 0%, #19060a 68%, #260b10 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 52%, rgba(22,4,8,0.52) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #5c3322 0%, #3b1e14 100%)',
  },
  eden: {
    id: 'eden',
    name: 'Eden',
    subtitle: 'Golden Dawn Royal Keep',
    bgPath: '/images/logic-gate-keep/bg-keep-purified.png',
    ambientEffect: 'golden_motes',
    stageBorderClass: 'border-amber-400 shadow-[0_6px_0_#0b1d28]',
    hudBorderClass: 'border-amber-400/80',
    hudBgClass: 'bg-[#0b1f2a]',
    // Crisp dark contact shadow prevents bright sprites/VFX from washing out in sunlight
    spriteFilter: 'drop-shadow(0 4px 5px rgba(15,23,42,0.68)) contrast(1.04)',
    splashFilter: 'saturate(1.1) contrast(1.06) drop-shadow(0 2px 5px rgba(14,116,144,0.4))',
    splashOpacity: 0.94,
    impactFilter: 'contrast(1.1) drop-shadow(0 2px 8px rgba(180,83,9,0.55))',
    archTunnelBg: 'linear-gradient(180deg, #0f172a 0%, #1e293b 68%, #2c3e55 100%)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 66%, rgba(12,30,45,0.16) 100%)',
    trapdoorLeafBg: 'linear-gradient(180deg, #875830 0%, #633d1e 100%)',
  },
};

export function settingIdForTier(tier: GameDifficultyTier): LogicGateSettingId {
  if (tier === 'easy') return 'dusk';
  if (tier === 'intermediate') return 'dread';
  return 'blight';
}

/**
 * Pixel-exact shared percentage coordinates measured directly on the aligned 1344x756 (16:9)
 * Gatehouse artwork across Dusk, Dread, Blight, and Eden.
 */
export const GATEHOUSE_ANCHORS = {
  /** Exact clip-path inset covering ONLY the stone balustrade railing (y=250..308 / 756) */
  railingClipInset: 'inset(33.0% 16.0% 58.2% 40.2%)',
  /** Balcony floor y-anchor (bottom %) behind the stone balustrade so torso & head stand proudly above railing */
  balconyFloorBottomPct: 62.6,
  /** Balcony hero X positions aligned cleanly with the center & both mechanical levers */
  balconyCenterX: 61.5,
  balconyGoldenLeverX: 53.6,
  balconyRedLeverX: 70.6,
  /** Exact arched doorway box measured on bg-keep-easy (x=783..933, y=388..604 of 1344x756) */
  portcullis: {
    leftPct: 58.26,
    bottomPct: 20.11,
    widthPct: 11.24,
    heightPct: 28.7,
  },
  /**
   * Exact perspective polygon of the embedded double-leaf wooden trapdoor inside its stone/iron frame.
   * Sheared to match the bridge's 3/4 perspective so ZERO exposed rectangular corners ever appear!
   */
  trapdoorClipPolygon: 'polygon(46.2% 83.3%, 65.8% 83.3%, 59.5% 91.1%, 39.2% 91.1%)',
  /** Bounding box covering the perspective trapdoor pit for the anchored splash & hinged doors */
  trapdoorPitBox: {
    leftPct: 39.2,
    topPct: 83.3,
    widthPct: 26.6,
    heightPct: 7.8,
  },
  /** Stone bridge ground line & traveler stop position (centered right over the trapdoor!) */
  bridgeGroundBottomPct: 12.2,
  travelerStopXPct: 52.0,
  bossStopXPct: 34.0,
  /** Center of the open castle archway where entering characters walk into and vanish */
  gatewayEnterXPct: 63.8,
  gatewayEnterBottomPct: 20.5,
} as const;
