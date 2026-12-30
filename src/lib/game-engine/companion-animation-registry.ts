import {
  BOSS_COMPANIONS,
  type BossCompanion,
  type BossWeaponClass,
} from '@/lib/game-engine/boss-fight-data';

/**
 * Five required animation categories for every companion in the global system.
 */
export type CompanionAnimCategory =
  | 'walk'
  | 'run'
  | 'jump'
  | 'attack'
  | 'wielding_idle';

export const REQUIRED_ANIM_CATEGORIES: readonly CompanionAnimCategory[] = [
  'walk',
  'run',
  'jump',
  'attack',
  'wielding_idle',
] as const;

/**
 * Centralized animation state machine states.
 */
export type CompanionAnimState =
  | 'WIELDING_IDLE'
  | 'WALKING'
  | 'RUNNING'
  | 'JUMPING'
  | 'ATTACKING';

export interface SpriteSheetTrack {
  /** Public URL to the sprite sheet image */
  src: string;
  /** 0-indexed row inside the sprite sheet */
  row: number;
  /** Total columns in the sprite sheet (8 for standard 8-frame animations) */
  cols: number;
  /** Total rows in the sprite sheet (5 for combined 5x8, 4 for 4x8 action, 1 for 1x8 idle) */
  totalRows: number;
  /** Source frame width in pixels */
  frameWidth: number;
  /** Source frame height in pixels */
  frameHeight: number;
  /** Ordered column indices played for this category */
  frames: number[];
  /** Per-frame durations in milliseconds */
  durationsMs: number[];
  /** Whether this animation loops continuously */
  loop: boolean;
  /** Visible character height ratio inside the cell (for perspective height normalization) */
  visibleHeightRatio: number;
  /** Bottom padding percentage from feet to cell bottom edge (for exact ground contact) */
  bottomPadPct: number;
  /** True when the character's weapon is drawn natively in the sprite frames (prevents duplicate weapon overlays) */
  weaponEmbedded: boolean;
}

export interface ChoreoStep {
  category: CompanionAnimCategory;
  frameCol: number;
  durationMs: number;
  /** World-space horizontal offset in px (positive = toward boss on right) */
  dx: number;
  /** World-space vertical offset in px (negative = upward jump arc) */
  dy: number;
}

export interface WeaponClassBehaviorProfile {
  weaponClass: BossWeaponClass;
  columnIndex: 1 | 2 | 3 | 4 | 5;
  personalityLabel: string;
  dualWield: boolean;
  bodyBuild: { heightMult: number; widthMult: number };
  walkFrames: number[];
  walkDurationsMs: number[];
  runFrames: number[];
  runDurationsMs: number[];
  jumpFrames: number[];
  jumpDurationsMs: number[];
  attackFrames: number[];
  attackDurationsMs: number[];
  wieldingIdleFrames: number[];
  wieldingIdleDurationsMs: number[];
  /** Exact millisecond into battle attack choreography when impact lands */
  impactMs: number;
  /** Total duration of the full battle attack choreography (approach + strike + recovery/return) */
  totalChoreoMs: number;
  /** Multi-phase battle attack sequence reflecting this class's unique physical identity */
  choreography: ChoreoStep[];
}

export interface WeaponAttachmentConfig {
  /** True when all active animation sheets natively draw the weapon in the companion's hands */
  weaponEmbeddedInSheets: boolean;
  /** Character-specific static weapon overlay (used ONLY when rendering static fallback sprites) */
  staticWeaponSprite: string;
  weaponClass: BossWeaponClass;
  dualWield: boolean;
}

export interface CompanionAnimationConfig {
  characterId: number;
  slug: string;
  name: string;
  title: string;
  weaponClass: BossWeaponClass;
  columnIndex: 1 | 2 | 3 | 4 | 5;
  staticSprites: {
    idle: string;
    attack: string;
    weapon: string;
  };
  /** Registered animation tracks keyed by category (only populated with real character-specific assets) */
  animations: Partial<Record<CompanionAnimCategory, SpriteSheetTrack>>;
  weaponAttachment: WeaponAttachmentConfig;
  classProfile: WeaponClassBehaviorProfile;
}

export interface CompanionValidationIssue {
  characterId: number;
  name: string;
  weaponClass: BossWeaponClass;
  category: CompanionAnimCategory | 'config';
  message: string;
  expectedAsset?: string;
}

export interface CompanionValidationResult {
  characterId: number;
  slug: string;
  name: string;
  weaponClass: BossWeaponClass;
  columnIndex: 1 | 2 | 3 | 4 | 5;
  isFullyAnimated: boolean;
  availableCategories: CompanionAnimCategory[];
  missingCategories: CompanionAnimCategory[];
  expectedAssets: string[];
  issues: CompanionValidationIssue[];
}

/**
 * Asset descriptor for registering a companion's generated animation sheets.
 * Supports BOTH:
 *  - Combined 5-row x 8-col (160x160) sheet: { combinedSheet5x8: '/images/.../c-XX-5x8.webp' }
 *  - Split 4-row x 8-col action sheet (176x176) + 1-row x 8-col wielding idle sheet (160x160)
 */
export interface CompanionSheetAssetSpec {
  combinedSheet5x8?: {
    src: string;
    frameWidth?: number;
    frameHeight?: number;
    visibleHeightRatio?: number;
    bottomPadPct?: number;
  };
  actionSheet4x8?: {
    src: string;
    frameWidth?: number;
    frameHeight?: number;
    visibleHeightRatio?: number;
    bottomPadPct?: number;
  };
  idleSheet1x8?: {
    src: string;
    frameWidth?: number;
    frameHeight?: number;
    visibleHeightRatio?: number;
    bottomPadPct?: number;
  };
}

// Calibration constants matching our verified 176x176 action sheets and 160x160 idle sheets
export const ACTION_SHEET_VISIBLE_HEIGHT_RATIO = 142 / 176;
export const ACTION_SHEET_BOTTOM_PAD_PCT = (8 / 176) * 100;
export const IDLE_SHEET_VISIBLE_HEIGHT_RATIO = 138 / 160;
export const IDLE_SHEET_BOTTOM_PAD_PCT = (4 / 160) * 100;

function buildApproachSteps(
  category: CompanionAnimCategory,
  frames: number[],
  durationsMs: number[],
  startDx: number,
  endDx: number,
  arcPeakDy = 0
): ChoreoStep[] {
  const n = frames.length;
  return frames.map((frameCol, idx) => {
    const t = n <= 1 ? 1 : (idx + 1) / n;
    const dx = Math.round(startDx + (endDx - startDx) * t);
    const arcT = n <= 1 ? 0 : Math.sin(Math.PI * ((idx + 0.5) / n));
    const dy = arcPeakDy !== 0 ? Math.round(arcPeakDy * arcT) : 0;
    return {
      category,
      frameCol,
      durationMs: durationsMs[idx] ?? durationsMs[durationsMs.length - 1],
      dx,
      dy,
    };
  });
}

function buildAttackSteps(
  frames: number[],
  durationsMs: number[],
  dxPerFrame: number[],
  dyPerFrame?: number[]
): ChoreoStep[] {
  return frames.map((frameCol, idx) => ({
    category: 'attack' as CompanionAnimCategory,
    frameCol,
    durationMs: durationsMs[idx] ?? 80,
    dx: dxPerFrame[idx] ?? dxPerFrame[dxPerFrame.length - 1],
    dy: dyPerFrame ? (dyPerFrame[idx] ?? 0) : 0,
  }));
}

/**
 * Extensible registry of Weapon Class Animation Behavior Profiles.
 * New weapon classes can be registered via registerWeaponClassProfile() without changing the engine.
 */
const weaponClassProfiles = new Map<string, WeaponClassBehaviorProfile>();

export function registerWeaponClassProfile(profile: WeaponClassBehaviorProfile): void {
  weaponClassProfiles.set(profile.weaponClass, profile);
}

export function getWeaponClassProfile(weaponClass: BossWeaponClass): WeaponClassBehaviorProfile {
  const found = weaponClassProfiles.get(weaponClass);
  if (!found) {
    throw new Error(`No animation behavior profile registered for weapon class "${weaponClass}".`);
  }
  return found;
}

// ── COLUMN 1: SWORDSMEN — Disciplined, Balanced, Combat-Trained ─────────────
registerWeaponClassProfile(
  (() => {
    const approach = buildApproachSteps('run', [0, 1, 2, 3, 4], [64, 58, 60, 62, 60], 0, 185);
    const strike = buildAttackSteps(
      [0, 1, 2, 3, 4, 5, 6, 7],
      [65, 115, 55, 95, 72, 80, 95, 75],
      [185, 180, 194, 210, 214, 206, 195, 185]
    );
    const retreat = buildApproachSteps('walk', [0, 1, 2, 3, 4], [74, 70, 72, 70, 74], 185, 0);
    const choreography = [...approach, ...strike, ...retreat];
    return {
      weaponClass: 'sword',
      columnIndex: 1,
      personalityLabel: 'Disciplined & Balanced',
      dualWield: false,
      bodyBuild: { heightMult: 1.0, widthMult: 1.0 },
      walkFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      walkDurationsMs: [115, 110, 115, 110, 115, 110, 115, 110],
      runFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      runDurationsMs: [65, 60, 62, 65, 65, 60, 62, 65],
      jumpFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      jumpDurationsMs: [95, 75, 70, 80, 80, 75, 95, 85],
      attackFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      attackDurationsMs: [70, 120, 58, 95, 75, 82, 95, 80],
      wieldingIdleFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      wieldingIdleDurationsMs: [175, 175, 175, 180, 175, 175, 175, 180],
      impactMs: approach.reduce((s, x) => s + x.durationMs, 0) + 65 + 115 + 55,
      totalChoreoMs: choreography.reduce((s, x) => s + x.durationMs, 0),
      choreography,
    };
  })()
);

// ── COLUMN 2: STAFF USERS — Graceful, Fluid, Deliberate Spellcaster ─────────
registerWeaponClassProfile(
  (() => {
    const approach = buildApproachSteps('walk', [0, 1, 2, 3], [84, 80, 82, 80], 0, 36);
    const strike = buildAttackSteps(
      [0, 1, 2, 3, 4, 5, 6, 7],
      [80, 110, 160, 105, 100, 90, 85, 80],
      [36, 34, 34, 44, 46, 40, 38, 36]
    );
    const retreat = buildApproachSteps('walk', [4, 5, 6, 7], [85, 82, 82, 85], 36, 0);
    const choreography = [...approach, ...strike, ...retreat];
    return {
      weaponClass: 'staff',
      columnIndex: 2,
      personalityLabel: 'Graceful & Fluid',
      dualWield: false,
      bodyBuild: { heightMult: 1.0, widthMult: 1.0 },
      walkFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      walkDurationsMs: [135, 128, 130, 128, 135, 128, 130, 128],
      runFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      runDurationsMs: [84, 80, 78, 82, 84, 80, 78, 82],
      jumpFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      jumpDurationsMs: [100, 88, 85, 95, 95, 88, 95, 90],
      attackFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      attackDurationsMs: [85, 115, 165, 110, 105, 95, 90, 85],
      wieldingIdleFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      wieldingIdleDurationsMs: [195, 195, 200, 205, 195, 195, 200, 205],
      impactMs: approach.reduce((s, x) => s + x.durationMs, 0) + 80 + 110 + 160,
      totalChoreoMs: choreography.reduce((s, x) => s + x.durationMs, 0),
      choreography,
    };
  })()
);

// ── COLUMN 3: BOW USERS — Light, Alert, Agile Precision Archer ──────────────
registerWeaponClassProfile(
  (() => {
    const approach = buildApproachSteps('jump', [0, 1, 2, 6, 7], [52, 50, 50, 54, 50], 0, 46, -18);
    const strike = buildAttackSteps(
      [0, 1, 2, 3, 4, 5, 6, 7],
      [60, 88, 68, 82, 115, 140, 90, 75],
      [46, 46, 46, 44, 42, 42, 36, 42]
    );
    const retreat = buildApproachSteps('run', [0, 1, 2, 3], [58, 54, 56, 56], 42, 0);
    const choreography = [...approach, ...strike, ...retreat];
    return {
      weaponClass: 'bow',
      columnIndex: 3,
      personalityLabel: 'Light & Agile',
      dualWield: false,
      bodyBuild: { heightMult: 1.0, widthMult: 1.0 },
      walkFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      walkDurationsMs: [100, 96, 98, 96, 100, 96, 98, 96],
      runFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      runDurationsMs: [58, 54, 56, 54, 58, 54, 56, 54],
      jumpFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      jumpDurationsMs: [75, 62, 58, 65, 65, 62, 72, 65],
      attackFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      attackDurationsMs: [65, 92, 72, 85, 118, 145, 92, 80],
      wieldingIdleFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      wieldingIdleDurationsMs: [155, 155, 160, 160, 155, 155, 160, 160],
      impactMs: approach.reduce((s, x) => s + x.durationMs, 0) + 60 + 88 + 68 + 82 + 115 + 140,
      totalChoreoMs: choreography.reduce((s, x) => s + x.durationMs, 0),
      choreography,
    };
  })()
);

// ── COLUMN 4: DAGGER WIELDERS — Nimble, Fast, Unpredictable Dual-Wielder ────
registerWeaponClassProfile(
  (() => {
    const approach = buildApproachSteps('run', [0, 1, 2, 3, 4, 5], [44, 42, 42, 44, 42, 44], 0, 245);
    const strike = buildAttackSteps(
      [0, 1, 2, 3, 4, 5, 6, 7],
      [42, 60, 48, 48, 84, 68, 56, 50],
      [245, 240, 255, 260, 268, 264, 248, 240]
    );
    const retreat = buildApproachSteps('jump', [1, 2, 3, 4, 6, 7], [54, 50, 52, 52, 56, 52], 240, 0, -34);
    const choreography = [...approach, ...strike, ...retreat];
    return {
      weaponClass: 'dagger',
      columnIndex: 4,
      personalityLabel: 'Nimble & Unpredictable',
      dualWield: true,
      bodyBuild: { heightMult: 1.0, widthMult: 1.0 },
      walkFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      walkDurationsMs: [92, 86, 88, 86, 92, 86, 88, 86],
      runFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      runDurationsMs: [48, 44, 46, 44, 48, 44, 46, 44],
      jumpFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      jumpDurationsMs: [62, 50, 48, 52, 52, 50, 58, 52],
      attackFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      attackDurationsMs: [45, 62, 50, 50, 85, 68, 58, 52],
      wieldingIdleFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      wieldingIdleDurationsMs: [140, 138, 142, 140, 140, 138, 142, 140],
      impactMs: approach.reduce((s, x) => s + x.durationMs, 0) + 42 + 60 + 48 + 48,
      totalChoreoMs: choreography.reduce((s, x) => s + x.durationMs, 0),
      choreography,
    };
  })()
);

// ── COLUMN 5: WARAXE WIELDERS — Heavy, Powerful, Grounded, High-Inertia ─────
registerWeaponClassProfile(
  (() => {
    // Skip col 2 in run cycle so the waraxe remains gripped firmly in both hands continuously
    const approach = buildApproachSteps('run', [0, 1, 3, 4, 5], [84, 78, 80, 78, 82], 0, 172);
    const strike = buildAttackSteps(
      [0, 1, 2, 3, 4, 5, 6, 7],
      [80, 125, 175, 66, 125, 120, 110, 90],
      [172, 166, 162, 182, 198, 200, 188, 176]
    );
    const retreat = buildApproachSteps('walk', [0, 1, 2, 3], [96, 92, 94, 96], 176, 0);
    const choreography = [...approach, ...strike, ...retreat];
    return {
      weaponClass: 'axe',
      columnIndex: 5,
      personalityLabel: 'Heavy & Powerful',
      dualWield: false,
      bodyBuild: { heightMult: 1.12, widthMult: 1.16 },
      walkFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      walkDurationsMs: [148, 140, 145, 140, 148, 140, 145, 140],
      runFrames: [0, 1, 3, 4, 5, 6, 7],
      runDurationsMs: [92, 86, 88, 86, 90, 86, 92],
      jumpFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      jumpDurationsMs: [135, 95, 88, 92, 92, 95, 135, 115],
      attackFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      attackDurationsMs: [85, 130, 180, 68, 125, 125, 115, 95],
      wieldingIdleFrames: [0, 1, 2, 3, 4, 5, 6, 7],
      wieldingIdleDurationsMs: [210, 210, 215, 220, 210, 210, 215, 220],
      impactMs: approach.reduce((s, x) => s + x.durationMs, 0) + 80 + 125 + 175 + 66,
      totalChoreoMs: choreography.reduce((s, x) => s + x.durationMs, 0),
      choreography,
    };
  })()
);

/**
 * Character-specific animation sheet asset manifest.
 * ONLY companions with actual character-specific generated sheets are listed here.
 * Never substitute another companion's sprite sheet for a missing character!
 *
 * To activate Dread (c-05..c-09), Blight (c-10..c-14), Eden (c-15..c-19), or future companions:
 * simply add their entry here (either combinedSheet5x8 or actionSheet4x8 + idleSheet1x8).
 */
const COMPANION_SHEET_MANIFEST: Record<number, CompanionSheetAssetSpec> = {
  0: {
    actionSheet4x8: { src: '/images/boss-fight/companions/sheets/c-00-sheet.webp', frameWidth: 176, frameHeight: 176 },
    idleSheet1x8: { src: '/images/boss-fight/companions/sheets/c-00-idle-sheet.webp', frameWidth: 160, frameHeight: 160 },
  },
  1: {
    actionSheet4x8: { src: '/images/boss-fight/companions/sheets/c-01-sheet.webp', frameWidth: 176, frameHeight: 176 },
    idleSheet1x8: { src: '/images/boss-fight/companions/sheets/c-01-idle-sheet.webp', frameWidth: 160, frameHeight: 160 },
  },
  2: {
    actionSheet4x8: { src: '/images/boss-fight/companions/sheets/c-02-sheet.webp', frameWidth: 176, frameHeight: 176 },
    idleSheet1x8: { src: '/images/boss-fight/companions/sheets/c-02-idle-sheet.webp', frameWidth: 160, frameHeight: 160 },
  },
  3: {
    actionSheet4x8: { src: '/images/boss-fight/companions/sheets/c-03-sheet.webp', frameWidth: 176, frameHeight: 176 },
    idleSheet1x8: { src: '/images/boss-fight/companions/sheets/c-03-idle-sheet.webp', frameWidth: 160, frameHeight: 160 },
  },
  4: {
    actionSheet4x8: { src: '/images/boss-fight/companions/sheets/c-04-sheet.webp', frameWidth: 176, frameHeight: 176 },
    idleSheet1x8: { src: '/images/boss-fight/companions/sheets/c-04-idle-sheet.webp', frameWidth: 160, frameHeight: 160 },
  },
};

function buildTracksFromAssetSpec(
  spec: CompanionSheetAssetSpec | undefined,
  profile: WeaponClassBehaviorProfile
): Partial<Record<CompanionAnimCategory, SpriteSheetTrack>> {
  const tracks: Partial<Record<CompanionAnimCategory, SpriteSheetTrack>> = {};
  if (!spec) return tracks;

  if (spec.combinedSheet5x8) {
    const {
      src,
      frameWidth = 160,
      frameHeight = 160,
      visibleHeightRatio = IDLE_SHEET_VISIBLE_HEIGHT_RATIO,
      bottomPadPct = IDLE_SHEET_BOTTOM_PAD_PCT,
    } = spec.combinedSheet5x8;
    const base = {
      src,
      cols: 8,
      totalRows: 5,
      frameWidth,
      frameHeight,
      visibleHeightRatio,
      bottomPadPct,
      weaponEmbedded: true,
    };
    tracks.walk = { ...base, row: 0, frames: profile.walkFrames, durationsMs: profile.walkDurationsMs, loop: true };
    tracks.run = { ...base, row: 1, frames: profile.runFrames, durationsMs: profile.runDurationsMs, loop: true };
    tracks.jump = { ...base, row: 2, frames: profile.jumpFrames, durationsMs: profile.jumpDurationsMs, loop: false };
    tracks.attack = { ...base, row: 3, frames: profile.attackFrames, durationsMs: profile.attackDurationsMs, loop: false };
    tracks.wielding_idle = { ...base, row: 4, frames: profile.wieldingIdleFrames, durationsMs: profile.wieldingIdleDurationsMs, loop: true };
    return tracks;
  }

  if (spec.actionSheet4x8) {
    const {
      src,
      frameWidth = 176,
      frameHeight = 176,
      visibleHeightRatio = ACTION_SHEET_VISIBLE_HEIGHT_RATIO,
      bottomPadPct = ACTION_SHEET_BOTTOM_PAD_PCT,
    } = spec.actionSheet4x8;
    const base = {
      src,
      cols: 8,
      totalRows: 4,
      frameWidth,
      frameHeight,
      visibleHeightRatio,
      bottomPadPct,
      weaponEmbedded: true,
    };
    tracks.walk = { ...base, row: 0, frames: profile.walkFrames, durationsMs: profile.walkDurationsMs, loop: true };
    tracks.run = { ...base, row: 1, frames: profile.runFrames, durationsMs: profile.runDurationsMs, loop: true };
    tracks.jump = { ...base, row: 2, frames: profile.jumpFrames, durationsMs: profile.jumpDurationsMs, loop: false };
    tracks.attack = { ...base, row: 3, frames: profile.attackFrames, durationsMs: profile.attackDurationsMs, loop: false };
  }

  if (spec.idleSheet1x8) {
    const {
      src,
      frameWidth = 160,
      frameHeight = 160,
      visibleHeightRatio = IDLE_SHEET_VISIBLE_HEIGHT_RATIO,
      bottomPadPct = IDLE_SHEET_BOTTOM_PAD_PCT,
    } = spec.idleSheet1x8;
    tracks.wielding_idle = {
      src,
      row: 0,
      cols: 8,
      totalRows: 1,
      frameWidth,
      frameHeight,
      frames: profile.wieldingIdleFrames,
      durationsMs: profile.wieldingIdleDurationsMs,
      loop: true,
      visibleHeightRatio,
      bottomPadPct,
      weaponEmbedded: true,
    };
  }

  return tracks;
}

/**
 * Centralized Data-Driven Companion Animation Registry.
 */
const companionRegistry = new Map<number, CompanionAnimationConfig>();

export function registerCompanionAnimation(
  companion: Pick<
    BossCompanion,
    'id' | 'name' | 'title' | 'weaponClass' | 'idleSprite' | 'attackSprite' | 'weaponSprite'
  >,
  sheetSpec?: CompanionSheetAssetSpec
): CompanionAnimationConfig {
  const slug = `c-${String(companion.id).padStart(2, '0')}`;
  const profile = getWeaponClassProfile(companion.weaponClass);
  const animations = buildTracksFromAssetSpec(sheetSpec, profile);
  const hasAllFive = REQUIRED_ANIM_CATEGORIES.every((cat) => Boolean(animations[cat]));

  const config: CompanionAnimationConfig = {
    characterId: companion.id,
    slug,
    name: companion.name,
    title: companion.title,
    weaponClass: companion.weaponClass,
    columnIndex: profile.columnIndex,
    staticSprites: {
      idle: companion.idleSprite,
      attack: companion.attackSprite,
      weapon: companion.weaponSprite,
    },
    animations,
    weaponAttachment: {
      weaponEmbeddedInSheets: hasAllFive,
      staticWeaponSprite: companion.weaponSprite,
      weaponClass: companion.weaponClass,
      dualWield: profile.dualWield,
    },
    classProfile: profile,
  };

  companionRegistry.set(companion.id, config);
  return config;
}

// Auto-initialize all 20 companions from BOSS_COMPANIONS data
for (const comp of BOSS_COMPANIONS) {
  registerCompanionAnimation(comp, COMPANION_SHEET_MANIFEST[comp.id]);
}

export function getCompanionAnimationConfig(characterId: number): CompanionAnimationConfig | undefined {
  return companionRegistry.get(characterId);
}

export function getAllCompanionAnimationConfigs(): CompanionAnimationConfig[] {
  return Array.from(companionRegistry.values()).sort((a, b) => a.characterId - b.characterId);
}

/**
 * Validate a registered companion's animation configuration and report exact missing categories/assets.
 */
export function validateCompanionAnimationConfig(
  config: CompanionAnimationConfig
): CompanionValidationResult {
  const availableCategories: CompanionAnimCategory[] = [];
  const missingCategories: CompanionAnimCategory[] = [];
  const expectedAssets: string[] = [];
  const issues: CompanionValidationIssue[] = [];

  for (const cat of REQUIRED_ANIM_CATEGORIES) {
    const track = config.animations[cat];
    if (!track) {
      missingCategories.push(cat);
      const expectedPath =
        cat === 'wielding_idle'
          ? `/images/boss-fight/companions/sheets/${config.slug}-idle-sheet.webp`
          : `/images/boss-fight/companions/sheets/${config.slug}-sheet.webp`;
      if (!expectedAssets.includes(expectedPath)) {
        expectedAssets.push(expectedPath);
      }
      issues.push({
        characterId: config.characterId,
        name: config.name,
        weaponClass: config.weaponClass,
        category: cat,
        message: `Missing "${cat}" animation sheet for ${config.name} (${config.slug}, ${config.weaponClass}). Falling back to character-specific static sprite.`,
        expectedAsset: expectedPath,
      });
      continue;
    }

    // Validate track metadata & frame bounds
    if (track.frameWidth <= 0 || track.frameHeight <= 0) {
      issues.push({
        characterId: config.characterId,
        name: config.name,
        weaponClass: config.weaponClass,
        category: cat,
        message: `Invalid frame dimensions ${track.frameWidth}x${track.frameHeight} on "${cat}".`,
        expectedAsset: track.src,
      });
    } else if (track.row < 0 || track.row >= track.totalRows) {
      issues.push({
        characterId: config.characterId,
        name: config.name,
        weaponClass: config.weaponClass,
        category: cat,
        message: `Row index ${track.row} out of range (totalRows=${track.totalRows}) on "${cat}".`,
        expectedAsset: track.src,
      });
    } else if (track.frames.some((col) => col < 0 || col >= track.cols)) {
      issues.push({
        characterId: config.characterId,
        name: config.name,
        weaponClass: config.weaponClass,
        category: cat,
        message: `Frame column index out of range (cols=${track.cols}) on "${cat}".`,
        expectedAsset: track.src,
      });
    } else {
      availableCategories.push(cat);
    }
  }

  return {
    characterId: config.characterId,
    slug: config.slug,
    name: config.name,
    weaponClass: config.weaponClass,
    columnIndex: config.columnIndex,
    isFullyAnimated: missingCategories.length === 0 && issues.length === 0,
    availableCategories,
    missingCategories,
    expectedAssets,
    issues,
  };
}

export function validateAllCompanionAnimations(): CompanionValidationResult[] {
  return getAllCompanionAnimationConfigs().map(validateCompanionAnimationConfig);
}
