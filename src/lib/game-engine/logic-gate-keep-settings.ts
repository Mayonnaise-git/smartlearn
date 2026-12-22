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
  /** Per-setting water splash tint/contrast for natural moat blending */
  splashFilter: string;
  /** Per-setting impact starburst contrast */
  impactFilter: string;
  /** Dark interior tunnel color behind the animated iron portcullis */
  archTunnelBg: string;
  archInnerGlow: string;
  /** Ambient vignette overlay tuned per setting */
  vignetteCss: string;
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
    splashFilter: 'drop-shadow(0 0 8px rgba(45,212,191,0.55))',
    impactFilter: 'drop-shadow(0 0 12px rgba(251,146,60,0.8))',
    archTunnelBg: 'linear-gradient(180deg, #060912 0%, #0c1424 70%, #162134 100%)',
    archInnerGlow: 'inset 0 0 18px rgba(52,211,153,0.45)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 58%, rgba(6,10,22,0.42) 100%)',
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
      'drop-shadow(0 5px 7px rgba(4,4,14,0.92)) drop-shadow(0 0 3px rgba(196,181,253,0.35))',
    splashFilter: 'hue-rotate(15deg) saturate(1.1) drop-shadow(0 0 10px rgba(139,92,246,0.55))',
    impactFilter: 'drop-shadow(0 0 14px rgba(192,132,252,0.85))',
    archTunnelBg: 'linear-gradient(180deg, #070512 0%, #120d26 70%, #1d1538 100%)',
    archInnerGlow: 'inset 0 0 18px rgba(167,139,250,0.5)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 52%, rgba(10,6,24,0.52) 100%)',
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
      'drop-shadow(0 5px 8px rgba(0,0,0,0.95)) drop-shadow(0 0 4px rgba(254,202,202,0.42))',
    splashFilter: 'hue-rotate(-14deg) brightness(0.95) drop-shadow(0 0 10px rgba(248,113,113,0.45))',
    impactFilter: 'drop-shadow(0 0 14px rgba(239,68,68,0.9))',
    archTunnelBg: 'linear-gradient(180deg, #0d0305 0%, #1c070b 70%, #2a0d12 100%)',
    archInnerGlow: 'inset 0 0 18px rgba(251,146,60,0.5)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 50%, rgba(22,4,8,0.55) 100%)',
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
    spriteFilter: 'drop-shadow(0 4px 5px rgba(15,23,42,0.65)) contrast(1.04)',
    splashFilter: 'saturate(1.15) contrast(1.08) drop-shadow(0 2px 5px rgba(14,116,144,0.45))',
    impactFilter: 'contrast(1.1) drop-shadow(0 2px 8px rgba(180,83,9,0.55))',
    archTunnelBg: 'linear-gradient(180deg, #0f172a 0%, #1e293b 70%, #334155 100%)',
    archInnerGlow: 'inset 0 0 18px rgba(251,191,36,0.55)',
    vignetteCss: 'radial-gradient(circle at 50% 45%, transparent 65%, rgba(12,30,45,0.18) 100%)',
  },
};

export function settingIdForTier(tier: GameDifficultyTier): LogicGateSettingId {
  if (tier === 'easy') return 'dusk';
  if (tier === 'intermediate') return 'dread';
  return 'blight';
}

/**
 * Pixel-exact shared percentage coordinates for the aligned 1344x756 (16:9) Gatehouse artwork.
 * Verified across Dusk, Dread, Blight, and Eden.
 */
export const GATEHOUSE_ANCHORS = {
  /** Exact clip-path inset covering ONLY the stone balustrade railing in front of the balcony floor */
  railingClipInset: 'inset(34.5% 16.0% 55.0% 40.2%)',
  /** Balcony floor y-anchor (bottom %) behind the stone balustrade */
  balconyFloorBottomPct: 60.5,
  /** Balcony hero X positions */
  balconyCenterX: 60.5,
  balconyGoldenLeverX: 52.8,
  balconyRedLeverX: 70.5,
  /** Portcullis arched doorway box */
  portcullis: {
    leftPct: 58.2,
    bottomPct: 20.6,
    widthPct: 10.9,
    heightPct: 25.4,
  },
  /** Double-leaf wooden trapdoor on the stone bridge */
  trapdoor: {
    leftPct: 39.8,
    bottomPct: 8.6,
    widthPct: 25.0,
    heightPct: 6.4,
  },
  /** Stone bridge ground line & traveler stop position (centered over trapdoor) */
  bridgeGroundBottomPct: 13.0,
  travelerStopXPct: 51.0,
  bossStopXPct: 33.5,
  /** River moat arch splash zone directly underneath the trapdoor */
  moatSplashXPct: 51.0,
  moatSplashBottomPct: 0.0,
} as const;
