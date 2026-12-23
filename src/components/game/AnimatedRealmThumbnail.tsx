'use client';

import React, { useEffect, useRef, useState } from 'react';
import { GameDifficultyTier } from '@/lib/game-engine/types';

export type RealmThumbnailVisualState =
  | 'cursed'
  | 'purified'
  | 'sanctuary'
  | 'destroyed'
  | 'locked'
  | 'mystery';

export const REALM_MYSTERY_THUMBNAIL = '/images/realms/realm-mystery-void.png';

export const REALM_INCANTATION_SYMBOLS: Record<
  string,
  { sealTitle: string; glyphs: [string, string, string, string, string, string] }
> = {
  cp1_variables: {
    sealTitle: 'VAR · BINDING',
    glyphs: ['int', 'const', '=', ';', 'double', 'str'],
  },
  cp1_conditionals: {
    sealTitle: 'LOGIC · SEAL',
    glyphs: ['if', 'else', '&&', '||', '!=', '?:'],
  },
  cp1_loops: {
    sealTitle: 'LOOP · ETERNITY',
    glyphs: ['for', 'while', '++', 'break', 'do', '∞'],
  },
  cp1_functions: {
    sealTitle: 'FN · INVOCATION',
    glyphs: ['void', 'return', '()', 'fn', '{}', 'arg'],
  },
  cp1_arrays: {
    sealTitle: 'ARRAY · VAULT',
    glyphs: ['[0]', 'arr[]', '[i]', '*ptr', 'size', 'len'],
  },
};

interface MysteryWhisperItem {
  text: string;
  left: string;
  top: string;
  tone: 'whisper' | 'scream' | 'growl';
}

interface RealmMysteryProfile {
  phaseOffset: number;
  ringDur: number;
  coreDur: number;
  chainDurA: number;
  chainDurB: number;
  whisperCycle: number;
  whisperOffset: number;
  chainPrimary: string;
  chainSecondary: string;
  runeBorder: string;
  whispers: [
    MysteryWhisperItem,
    MysteryWhisperItem,
    MysteryWhisperItem,
    MysteryWhisperItem,
    MysteryWhisperItem,
  ];
}

const REALM_MYSTERY_PROFILES: Record<string, RealmMysteryProfile> = {
  cp1_variables: {
    phaseOffset: 0.7,
    ringDur: 7.4,
    coreDur: 5.9,
    chainDurA: 6.3,
    chainDurB: 7.7,
    whisperCycle: 16.3,
    whisperOffset: 1.4,
    chainPrimary: '#a855f7',
    chainSecondary: '#d8b4fe',
    runeBorder: '#c084fc',
    whispers: [
      { text: 'help me...', left: '48%', top: '44%', tone: 'whisper' },
      { text: '*low hollow growl*', left: '54%', top: '62%', tone: 'growl' },
      { text: 'who erased my name?', left: '44%', top: '31%', tone: 'whisper' },
      { text: "don't open it...", left: '52%', top: '53%', tone: 'whisper' },
      { text: 'LET ME OUT!', left: '46%', top: '39%', tone: 'scream' },
    ],
  },
  cp1_conditionals: {
    phaseOffset: 3.1,
    ringDur: 8.9,
    coreDur: 6.7,
    chainDurA: 7.1,
    chainDurB: 5.8,
    whisperCycle: 18.7,
    whisperOffset: 5.2,
    chainPrimary: '#818cf8',
    chainSecondary: '#c084fc',
    runeBorder: '#a5b4fc',
    whispers: [
      { text: 'IS ANYONE THERE?!', left: '50%', top: '40%', tone: 'scream' },
      { text: '*claws scraping iron*', left: '43%', top: '61%', tone: 'growl' },
      { text: 'false... always false...', left: '53%', top: '30%', tone: 'whisper' },
      { text: 'GRRRAAAH—', left: '48%', top: '52%', tone: 'growl' },
      { text: 'please... unlock it...', left: '46%', top: '46%', tone: 'whisper' },
    ],
  },
  cp1_loops: {
    phaseOffset: 5.8,
    ringDur: 6.6,
    coreDur: 7.3,
    chainDurA: 5.9,
    chainDurB: 8.4,
    whisperCycle: 17.1,
    whisperOffset: 9.6,
    chainPrimary: '#d946ef',
    chainSecondary: '#a855f7',
    runeBorder: '#e879f9',
    whispers: [
      { text: 'it never ends...', left: '49%', top: '43%', tone: 'whisper' },
      { text: "HELP! I'M TRAPPED!", left: '47%', top: '32%', tone: 'scream' },
      { text: '*echoing abyssal scream*', left: '53%', top: '58%', tone: 'growl' },
      { text: 'break... please break...', left: '45%', top: '51%', tone: 'whisper' },
      { text: 'again... again...', left: '52%', top: '38%', tone: 'whisper' },
    ],
  },
  cp1_functions: {
    phaseOffset: 8.4,
    ringDur: 8.1,
    coreDur: 5.3,
    chainDurA: 8.2,
    chainDurB: 6.4,
    whisperCycle: 19.9,
    whisperOffset: 13.1,
    chainPrimary: '#c084fc',
    chainSecondary: '#f472b6',
    runeBorder: '#f0abfc',
    whispers: [
      { text: 'IT BURNS!!', left: '51%', top: '38%', tone: 'scream' },
      { text: '*metallic snarl*', left: '46%', top: '60%', tone: 'growl' },
      { text: "don't call it back...", left: '49%', top: '48%', tone: 'whisper' },
      { text: 'save us...', left: '43%', top: '33%', tone: 'whisper' },
      { text: 'no return... ever...', left: '54%', top: '54%', tone: 'whisper' },
    ],
  },
  cp1_arrays: {
    phaseOffset: 11.2,
    ringDur: 9.3,
    coreDur: 6.1,
    chainDurA: 6.7,
    chainDurB: 8.9,
    whisperCycle: 15.7,
    whisperOffset: 3.8,
    chainPrimary: '#a855f7',
    chainSecondary: '#fb7185',
    runeBorder: '#fda4af',
    whispers: [
      { text: 'OUT OF BOUNDS!!', left: '49%', top: '36%', tone: 'scream' },
      { text: '*deep abyssal roar*', left: '51%', top: '59%', tone: 'growl' },
      { text: 'something is watching...', left: '46%', top: '47%', tone: 'whisper' },
      { text: 'pull me out...', left: '54%', top: '31%', tone: 'whisper' },
      { text: "it's behind the chains...", left: '47%', top: '54%', tone: 'whisper' },
    ],
  },
};

interface RealmThumbnailSet {
  cursed: Record<GameDifficultyTier, string>;
  purified: Record<GameDifficultyTier, string>;
}

/**
 * Registry of pixel-art realm thumbnails per topic, difficulty tier, and purification state.
 * New realms (Logic Gate Keep, Looping Labyrinth, Function Forge, Array Catacombs) plug right in here.
 */
export const REALM_THUMBNAIL_ASSETS: Partial<Record<string, RealmThumbnailSet>> = {
  cp1_variables: {
    cursed: {
      easy: '/images/realms/syntax-valley-easy-cursed.png',
      intermediate: '/images/realms/syntax-valley-intermediate-cursed.png',
      advanced: '/images/realms/syntax-valley-advanced-cursed.png',
    },
    purified: {
      easy: '/images/realms/syntax-valley-easy-purified.png',
      intermediate: '/images/realms/syntax-valley-intermediate-purified.png',
      advanced: '/images/realms/syntax-valley-advanced-purified.png',
    },
  },
  cp1_conditionals: {
    cursed: {
      easy: '/images/realms/logic-gate-easy-cursed.png',
      intermediate: '/images/realms/logic-gate-intermediate-cursed.png',
      advanced: '/images/realms/logic-gate-advanced-cursed.png',
    },
    purified: {
      easy: '/images/realms/logic-gate-easy-purified.png',
      intermediate: '/images/realms/logic-gate-intermediate-purified.png',
      advanced: '/images/realms/logic-gate-advanced-purified.png',
    },
  },
  cp1_loops: {
    cursed: {
      easy: '/images/realms/looping-labyrinth-easy-cursed.png',
      intermediate: '/images/realms/looping-labyrinth-intermediate-cursed.png',
      advanced: '/images/realms/looping-labyrinth-advanced-cursed.png',
    },
    purified: {
      easy: '/images/realms/looping-labyrinth-easy-purified.png',
      intermediate: '/images/realms/looping-labyrinth-intermediate-purified.png',
      advanced: '/images/realms/looping-labyrinth-advanced-purified.png',
    },
  },
  cp1_functions: {
    cursed: {
      easy: '/images/realms/function-forge-easy-cursed.png',
      intermediate: '/images/realms/function-forge-intermediate-cursed.png',
      advanced: '/images/realms/function-forge-advanced-cursed.png',
    },
    purified: {
      easy: '/images/realms/function-forge-easy-purified.png',
      intermediate: '/images/realms/function-forge-intermediate-purified.png',
      advanced: '/images/realms/function-forge-advanced-purified.png',
    },
  },
  cp1_arrays: {
    cursed: {
      easy: '/images/realms/array-catacombs-easy-cursed.png',
      intermediate: '/images/realms/array-catacombs-intermediate-cursed.png',
      advanced: '/images/realms/array-catacombs-advanced-cursed.png',
    },
    purified: {
      easy: '/images/realms/array-catacombs-easy-purified.png',
      intermediate: '/images/realms/array-catacombs-intermediate-purified.png',
      advanced: '/images/realms/array-catacombs-advanced-purified.png',
    },
  },
};

export function hasCustomRealmThumbnail(topicId: string): boolean {
  return Boolean(REALM_THUMBNAIL_ASSETS[topicId]);
}

interface AnimatedRealmThumbnailProps {
  topicId: string;
  tier: GameDifficultyTier;
  visualState: RealmThumbnailVisualState;
  alt: string;
}

/**
 * Brings each realm's pixel-art thumbnail to life while idling with
 * landmark-aligned ambient animations (glowing crystals, waterfalls, lightning,
 * drifting mist, sakura petals, sunbeams, stars, embers, and gentle parallax breathing).
 */
export function AnimatedRealmThumbnail({
  topicId,
  tier,
  visualState,
  alt,
}: AnimatedRealmThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setIsVisible(entries[0].isIntersecting);
        }
      },
      { rootMargin: '80px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const assetSet = REALM_THUMBNAIL_ASSETS[topicId];
  const isMystery = visualState === 'mystery';
  if (!assetSet && !isMystery) return null;

  const isPurified = visualState === 'purified' || visualState === 'sanctuary';
  const isSanctuary = visualState === 'sanctuary';
  const isLocked = visualState === 'locked';
  const isDestroyed = visualState === 'destroyed';
  const isActive = !isLocked && !isDestroyed && !isMystery;

  const src = isMystery
    ? REALM_MYSTERY_THUMBNAIL
    : isPurified
      ? assetSet!.purified[tier]
      : assetSet!.cursed[tier];

  // Image tone treatment for locked / closed / mystery states
  // Mystery is intentionally darkened to show the void is still sealed,
  // while staying visibly richer/brighter than closed/locked realms (0.42).
  const imgFilterClass = isMystery
    ? 'brightness-[0.65] contrast-[1.18] saturate-[0.92]'
    : isLocked
      ? 'grayscale-[68%] brightness-[0.42] contrast-[1.08]'
      : isDestroyed
        ? 'sepia-[25%] hue-rotate-[58deg] brightness-[0.42] contrast-[1.06]'
        : 'brightness-[1.02]';

  const incantation =
    REALM_INCANTATION_SYMBOLS[topicId] || REALM_INCANTATION_SYMBOLS.cp1_variables;
  const mysteryProfile =
    REALM_MYSTERY_PROFILES[topicId] || REALM_MYSTERY_PROFILES.cp1_variables;

  const isSyntaxValley = topicId === 'cp1_variables';
  const isLogicGate = topicId === 'cp1_conditionals';
  const isLoopingLabyrinth = topicId === 'cp1_loops';
  const isFunctionForge = topicId === 'cp1_functions';
  const isArrayCatacombs = topicId === 'cp1_arrays';

  return (
    <div
      ref={containerRef}
      data-realm-paused={isVisible ? 'false' : 'true'}
      className="relative h-full w-full overflow-hidden bg-[#0a0b12]"
    >
      {/* Base Pixel-Art Scene: Rock-Solid Static Architecture (No Idle Zoom/Pan) */}
      <img
        src={src}
        alt={alt}
        decoding="async"
        className={`h-full w-full object-cover object-center transition-transform duration-700 ${imgFilterClass} ${
          isActive ? 'scale-[1.01] group-hover:scale-[1.04]' : 'scale-[1.01]'
        }`}
        style={{ imageRendering: 'pixelated' }}
      />

      {/* ── SYNTAX VALLEY LIVING IDLE EFFECTS ── */}
      {isActive && isSyntaxValley && (
        /* Shared Layer 1: Slowly Drifting Valley Sky Clouds */
        <div
          className={`realm-cloud-drift pointer-events-none absolute inset-x-0 top-0 h-14 mix-blend-screen ${
            isPurified ? 'opacity-45' : 'opacity-25'
          }`}
        />
      )}
      {isActive && isSyntaxValley && isPurified && (
        /* Shared Layer 2: Gentle Valley River Surface Shimmer */
        <div
          className="realm-water-shimmer pointer-events-none absolute bottom-[2%] left-[38%] h-7 w-24 rounded-full mix-blend-screen"
          style={{
            background:
              'radial-gradient(ellipse 65% 45% at 50% 50%, rgba(224,242,254,0.34), transparent 72%)',
          }}
        />
      )}
      {isActive && isSyntaxValley && !isPurified && tier === 'easy' && (
        /* 1. DUSK REALM (Easy · Cursed): Stars, Violet-Cyan Crystal Pulses, Twilight Mist & Fireflies */
        <div className="pointer-events-none absolute inset-0">
          {/* Twinkling Night Stars */}
          {[
            { left: '37%', top: '7%', delay: '0s', size: 2.5 },
            { left: '49%', top: '12%', delay: '1.1s', size: 2.5 },
            { left: '61%', top: '14%', delay: '0.5s', size: 3 },
            { left: '66%', top: '11%', delay: '1.8s', size: 2 },
            { left: '28%', top: '15%', delay: '2.4s', size: 2 },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-star-twinkle absolute rounded-none bg-indigo-100 shadow-[0_0_4px_1px_rgba(199,210,254,0.85)]"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: s.delay,
              }}
            />
          ))}

          {/* Pulsing Crystal Auras (aligned to big cliff crystal, foreground right, ruins, arch portal) */}
          <div
            className="realm-crystal-pulse absolute h-20 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-400/35 blur-[4px] mix-blend-screen"
            style={{ left: '71%', top: '38%' }}
          />
          <div
            className="realm-crystal-pulse absolute h-12 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/35 blur-[4px] mix-blend-screen"
            style={{ left: '80%', top: '83%', animationDelay: '1.2s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-10 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-400/35 blur-sm mix-blend-screen"
            style={{ left: '34%', top: '76%', animationDelay: '0.7s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-8 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/30 blur-sm mix-blend-screen"
            style={{ left: '20%', top: '63%', animationDelay: '1.8s' }}
          />

          {/* Drifting Twilight Valley Mist */}
          <div
            className="realm-mist-drift absolute bottom-[12%] left-[-12%] h-12 w-[124%] opacity-45"
            style={{
              background:
                'radial-gradient(ellipse 35% 60% at 32% 60%, rgba(165,180,252,0.34), transparent 72%), radial-gradient(ellipse 40% 65% at 72% 55%, rgba(125,211,252,0.32), transparent 70%)',
            }}
          />

          {/* Floating Arcane Fireflies */}
          {[
            { left: '26%', top: '58%', delay: '0s', dur: '5.5s' },
            { left: '54%', top: '68%', delay: '1.6s', dur: '6.2s' },
            { left: '68%', top: '48%', delay: '0.8s', dur: '4.9s' },
            { left: '84%', top: '64%', delay: '2.5s', dur: '5.8s' },
          ].map((f, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-cyan-200 shadow-[0_0_6px_2px_rgba(125,211,252,0.9)]"
              style={{
                left: f.left,
                top: f.top,
                animationDelay: f.delay,
                animationDuration: f.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isSyntaxValley && !isPurified && tier === 'intermediate' && (
        /* 2. DREAD REALM (Intermediate · Cursed): Storm Lightning Flash, Magma Spire Pulse, Rising Embers */
        <div className="pointer-events-none absolute inset-0">
          {/* Periodic Storm Lightning Sky Flash */}
          <div
            className="realm-lightning-flash absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 48% 55% at 33% 20%, rgba(255,228,230,0.68), transparent 70%), radial-gradient(ellipse 42% 55% at 62% 18%, rgba(254,205,211,0.62), transparent 70%)',
            }}
          />

          {/* Pulsing Magma Core on Obsidian Spire & Ground Fissures */}
          <div
            className="realm-crystal-pulse absolute h-20 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/35 blur-[4px] mix-blend-screen"
            style={{ left: '72%', top: '44%', animationDuration: '2.6s' }}
          />
          <div
            className="realm-aura-pulse absolute bottom-0 left-0 right-0 h-12 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 35% 70% at 48% 92%, rgba(244,63,94,0.4), transparent 72%), radial-gradient(ellipse 28% 70% at 80% 88%, rgba(251,113,133,0.38), transparent 72%)',
              animationDuration: '3.2s',
            }}
          />

          {/* Rolling Crimson Ash Fog */}
          <div
            className="realm-mist-drift absolute bottom-[18%] left-[-15%] h-12 w-[130%] opacity-50"
            style={{
              background:
                'radial-gradient(ellipse 40% 60% at 40% 55%, rgba(254,205,211,0.22), transparent 72%), radial-gradient(ellipse 38% 60% at 75% 60%, rgba(244,63,94,0.22), transparent 72%)',
            }}
          />

          {/* Rising Glowing Embers */}
          {[
            { left: '18%', top: '84%', delay: '0s', dur: '3.8s' },
            { left: '38%', top: '90%', delay: '0.9s', dur: '4.4s' },
            { left: '56%', top: '86%', delay: '1.8s', dur: '3.6s' },
            { left: '74%', top: '76%', delay: '0.4s', dur: '4.1s' },
            { left: '86%', top: '88%', delay: '2.3s', dur: '3.9s' },
            { left: '46%', top: '72%', delay: '1.4s', dur: '4.6s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-ember-rise absolute h-1 w-1 rounded-none bg-orange-300 shadow-[0_0_5px_1.5px_rgba(244,63,94,0.95)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isSyntaxValley && !isPurified && tier === 'advanced' && (
        /* 3. BLIGHT REALM (Advanced · Cursed): Void Amethyst Monolith Pulse, Swirling Miasma, Arcane Spores */
        <div className="pointer-events-none absolute inset-0">
          {/* Brooding Magenta-Violet Sky Pulse */}
          <div
            className="realm-aura-pulse absolute inset-x-0 top-0 h-20 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 55% 85% at 52% 28%, rgba(192,38,211,0.28), transparent 72%)',
              animationDuration: '4.6s',
            }}
          />

          {/* Pulsing Amethyst Monolith & Foreground Void Crystal */}
          <div
            className="realm-crystal-pulse absolute h-24 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-500/38 blur-[4px] mix-blend-screen"
            style={{ left: '72%', top: '38%', animationDuration: '2.9s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-12 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-500/40 blur-[4px] mix-blend-screen"
            style={{ left: '80%', top: '82%', animationDelay: '1.1s', animationDuration: '3.1s' }}
          />

          {/* Swirling Purple Miasma Mist */}
          <div
            className="realm-mist-drift absolute bottom-[8%] left-[-15%] h-14 w-[130%] opacity-55"
            style={{
              background:
                'radial-gradient(ellipse 36% 62% at 30% 60%, rgba(168,85,247,0.34), transparent 72%), radial-gradient(ellipse 42% 65% at 68% 58%, rgba(217,70,239,0.3), transparent 72%)',
            }}
          />

          {/* Floating Void Spores */}
          {[
            { left: '22%', top: '72%', delay: '0.2s', dur: '5.2s' },
            { left: '44%', top: '78%', delay: '1.4s', dur: '6.0s' },
            { left: '66%', top: '54%', delay: '0.7s', dur: '4.6s' },
            { left: '76%', top: '42%', delay: '2.1s', dur: '5.4s' },
            { left: '88%', top: '70%', delay: '1.0s', dur: '4.9s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1.5 w-1.5 rounded-none bg-fuchsia-300 shadow-[0_0_6px_2px_rgba(192,38,211,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isSyntaxValley && isPurified && tier === 'easy' && (
        /* 4. DAWN REALM (Easy · Purified): Golden Sunrise Rays, Twin Waterfalls, Amber Crystal Glints */
        <div className="pointer-events-none absolute inset-0">
          {/* Warm Sunrise Glow Breathing Behind Mountains */}
          <div
            className="realm-crystal-pulse absolute left-1/2 top-[34%] h-36 w-52 rounded-full mix-blend-screen"
            style={{
              background:
                'radial-gradient(circle, rgba(254,240,138,0.52) 0%, rgba(251,191,36,0.22) 45%, transparent 72%)',
              animationDuration: '5.5s',
            }}
          />

          {/* Animated Right Cliff Waterfall Flow & Splash Mist */}
          <div
            className="realm-waterfall-flow absolute w-[20px] h-[54px] -translate-x-1/2 opacity-50 mix-blend-screen"
            style={{ left: '78.5%', top: '42%' }}
          />
          <div
            className="realm-crystal-pulse absolute h-4 w-10 -translate-x-1/2 rounded-full bg-white/40 blur-[3px] mix-blend-screen"
            style={{ left: '78%', top: '70%', animationDuration: '2.4s' }}
          />
          {/* Left Ruin Arch Waterfall Shimmer */}
          <div
            className="realm-waterfall-flow absolute w-[12px] h-[40px] -translate-x-1/2 opacity-42 mix-blend-screen"
            style={{ left: '19.5%', top: '36%' }}
          />

          {/* Warm Amber Crystal Glints */}
          <div
            className="realm-crystal-pulse absolute h-14 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300/40 blur-[4px] mix-blend-screen"
            style={{ left: '72%', top: '28%' }}
          />
          <div
            className="realm-crystal-pulse absolute h-12 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-yellow-300/40 blur-[4px] mix-blend-screen"
            style={{ left: '80%', top: '83%', animationDelay: '1.1s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-10 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300/35 blur-sm mix-blend-screen"
            style={{ left: '34%', top: '75%', animationDelay: '0.6s' }}
          />

          {/* Floating Golden Sun-Motes */}
          {[
            { left: '32%', top: '56%', delay: '0s', dur: '5.8s' },
            { left: '52%', top: '48%', delay: '1.3s', dur: '6.4s' },
            { left: '66%', top: '62%', delay: '2.2s', dur: '5.2s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-yellow-100 shadow-[0_0_6px_2px_rgba(253,224,71,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isSyntaxValley && isPurified && tier === 'intermediate' && (
        /* 5. BLOOM REALM (Intermediate · Purified): Floating Emerald Halo, Sakura Petals, Twin Waterfalls */
        <div className="pointer-events-none absolute inset-0">
          {/* Radiant Halo Behind Floating Center Emerald Crystal */}
          <div
            className="realm-crystal-pulse absolute h-16 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/45 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '21%', animationDuration: '2.6s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-12 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/35 blur-[4px] mix-blend-screen"
            style={{ left: '80%', top: '82%', animationDelay: '0.9s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-9 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/35 blur-sm mix-blend-screen"
            style={{ left: '34%', top: '76%', animationDelay: '1.5s' }}
          />

          {/* Animated Twin Waterfalls */}
          <div
            className="realm-waterfall-flow absolute w-[20px] h-[54px] -translate-x-1/2 opacity-50 mix-blend-screen"
            style={{ left: '78.5%', top: '42%' }}
          />
          <div
            className="realm-waterfall-flow absolute w-[12px] h-[40px] -translate-x-1/2 opacity-42 mix-blend-screen"
            style={{ left: '19.5%', top: '36%' }}
          />

          {/* Fluttering Cherry-Blossom (Sakura) Petals */}
          {[
            { left: '8%', top: '18%', delay: '0s', dur: '6.2s' },
            { left: '22%', top: '10%', delay: '1.8s', dur: '7.0s' },
            { left: '58%', top: '14%', delay: '0.9s', dur: '6.5s' },
            { left: '78%', top: '12%', delay: '2.6s', dur: '5.8s' },
            { left: '40%', top: '6%', delay: '3.4s', dur: '6.8s' },
            { left: '90%', top: '26%', delay: '1.2s', dur: '5.6s' },
          ].map((p, i) => (
            <span
              key={i}
              className="realm-petal-drift absolute h-1.5 w-2 rounded-none bg-pink-200/90 shadow-[0_0_4px_rgba(244,114,182,0.75)]"
              style={{
                left: p.left,
                top: p.top,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isSyntaxValley && isPurified && tier === 'advanced' && (
        /* 6. EDEN REALM (Advanced · Purified): Heavenly Sunbeams, Rainbow Shimmer, Diamond Spire & Stardust */
        <div className="pointer-events-none absolute inset-0">
          {/* Heavenly Golden-White Sunbeams from Top Center */}
          <div
            className="realm-sunbeam-breathe absolute inset-x-0 top-0 h-32 mix-blend-screen"
            style={{
              background:
                'conic-gradient(from 152deg at 50% -10%, transparent 0deg, rgba(254,249,195,0.34) 12deg, transparent 24deg, rgba(224,242,254,0.32) 34deg, transparent 48deg, rgba(254,249,195,0.28) 58deg, transparent 72deg)',
            }}
          />

          {/* Radiant Diamond Citadel Spire Pulse */}
          <div
            className="realm-crystal-pulse absolute h-24 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-200/42 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '34%', animationDuration: '3s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-12 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/40 blur-[4px] mix-blend-screen"
            style={{ left: '80%', top: '82%', animationDelay: '1.1s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-9 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-300/38 blur-sm mix-blend-screen"
            style={{ left: '34%', top: '76%', animationDelay: '0.6s' }}
          />

          {/* Animated Crystal Waterfalls */}
          <div
            className="realm-waterfall-flow absolute w-[20px] h-[54px] -translate-x-1/2 opacity-52 mix-blend-screen"
            style={{ left: '78.5%', top: '42%' }}
          />
          <div
            className="realm-waterfall-flow absolute w-[12px] h-[40px] -translate-x-1/2 opacity-42 mix-blend-screen"
            style={{ left: '19.5%', top: '36%' }}
          />

          {/* Rising Celestial Stardust */}
          {[
            { left: '28%', top: '42%', delay: '0s', dur: '5.2s' },
            { left: '46%', top: '52%', delay: '1.0s', dur: '5.8s' },
            { left: '54%', top: '38%', delay: '2.0s', dur: '4.8s' },
            { left: '68%', top: '44%', delay: '0.6s', dur: '5.5s' },
            { left: '74%', top: '66%', delay: '1.7s', dur: '6.0s' },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-white shadow-[0_0_6px_2px_rgba(186,230,253,0.95)]"
              style={{
                left: s.left,
                top: s.top,
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* ── LOGIC GATE KEEP LIVING IDLE EFFECTS ── */}
      {isActive && isLogicGate && (
        /* Shared Layer 1: Slowly Drifting Castle Sky Clouds */
        <div
          className={`realm-cloud-drift pointer-events-none absolute inset-x-0 top-0 h-14 mix-blend-screen ${
            isPurified ? 'opacity-45' : 'opacity-28'
          }`}
          style={{ animationDuration: '21s' }}
        />
      )}
      {isActive && isLogicGate && !isPurified && tier === 'easy' && (
        /* 1. DUSK KEEP (Easy · Cursed): 4 Flickering Braziers, Twinkling Stars, Creeping Moat Mist */
        <div className="pointer-events-none absolute inset-0">
          {/* Twinkling Dusk Stars */}
          {[
            { left: '31%', top: '7%', delay: '0s', size: 2.5 },
            { left: '66%', top: '8%', delay: '1.2s', size: 2 },
            { left: '77%', top: '5%', delay: '0.6s', size: 2.5 },
            { left: '82%', top: '10%', delay: '1.9s', size: 2 },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-star-twinkle absolute rounded-none bg-indigo-100 shadow-[0_0_4px_1px_rgba(199,210,254,0.85)]"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: s.delay,
              }}
            />
          ))}

          {/* 4 Flickering Castle Torches & Bridge Braziers */}
          {[
            { left: '38%', top: '63%', delay: '0s', size: 'h-9 w-9' },
            { left: '62%', top: '63%', delay: '0.45s', size: 'h-9 w-9' },
            { left: '33.5%', top: '82%', delay: '0.9s', size: 'h-11 w-11' },
            { left: '66.5%', top: '82%', delay: '0.25s', size: 'h-11 w-11' },
          ].map((t, i) => (
            <div
              key={i}
              className={`realm-torch-flicker absolute ${t.size} rounded-full bg-amber-400/45 blur-[4px] mix-blend-screen`}
              style={{ left: t.left, top: t.top, animationDelay: t.delay }}
            />
          ))}

          {/* Subtle Spire Ember Window Glow */}
          <div
            className="realm-crystal-pulse absolute h-10 w-8 rounded-full bg-orange-400/30 blur-sm mix-blend-screen"
            style={{ left: '50%', top: '41%', animationDuration: '3.4s' }}
          />

          {/* Drifting Moat Mist */}
          <div
            className="realm-mist-drift absolute bottom-[8%] left-[-14%] h-12 w-[128%] opacity-50"
            style={{
              background:
                'radial-gradient(ellipse 34% 62% at 24% 60%, rgba(165,180,252,0.34), transparent 72%), radial-gradient(ellipse 34% 62% at 78% 60%, rgba(148,163,184,0.34), transparent 72%)',
            }}
          />
        </div>
      )}

      {isActive && isLogicGate && !isPurified && tier === 'intermediate' && (
        /* 2. DREAD KEEP (Intermediate · Cursed): Twin Lightning Flashes, Lava Moat Pulse, Torches & Embers */
        <div className="pointer-events-none absolute inset-0">
          {/* Periodic Twin Lightning Flash */}
          <div
            className="realm-lightning-flash absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 38% 52% at 27% 18%, rgba(255,228,230,0.72), transparent 70%), radial-gradient(ellipse 38% 52% at 73% 16%, rgba(254,205,211,0.68), transparent 70%)',
            }}
          />

          {/* Fiery Portcullis & Citadel Heart Glow */}
          <div
            className="realm-crystal-pulse absolute h-16 w-16 rounded-full bg-orange-500/40 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '68%', animationDuration: '2.4s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-10 w-10 rounded-full bg-amber-500/40 blur-sm mix-blend-screen"
            style={{ left: '50%', top: '42%', animationDuration: '2.8s' }}
          />

          {/* Flickering Gate Torches */}
          <div
            className="realm-torch-flicker absolute h-9 w-9 rounded-full bg-amber-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '38%', top: '63%' }}
          />
          <div
            className="realm-torch-flicker absolute h-9 w-9 rounded-full bg-amber-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '62%', top: '63%', animationDelay: '0.55s' }}
          />

          {/* Pulsing Molten Lava Moat */}
          <div
            className="realm-aura-pulse absolute bottom-0 left-0 right-0 h-12 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 28% 72% at 22% 90%, rgba(249,115,22,0.45), transparent 72%), radial-gradient(ellipse 28% 72% at 78% 90%, rgba(244,63,94,0.45), transparent 72%)',
              animationDuration: '2.8s',
            }}
          />

          {/* Rising Fiery Embers */}
          {[
            { left: '16%', top: '86%', delay: '0s', dur: '3.7s' },
            { left: '32%', top: '82%', delay: '1.1s', dur: '4.2s' },
            { left: '50%', top: '76%', delay: '0.5s', dur: '3.9s' },
            { left: '68%', top: '84%', delay: '1.9s', dur: '3.5s' },
            { left: '84%', top: '88%', delay: '0.8s', dur: '4.4s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-ember-rise absolute h-1 w-1 rounded-none bg-amber-300 shadow-[0_0_5px_1.5px_rgba(249,115,22,0.95)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLogicGate && !isPurified && tier === 'advanced' && (
        /* 3. BLIGHT KEEP (Advanced · Cursed): Void Rift Arch, Amethyst Sconces, Violet Lightning & Miasma */
        <div className="pointer-events-none absolute inset-0">
          {/* Upper-Right Violet Storm Lightning Flash */}
          <div
            className="realm-lightning-flash absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 35% 45% at 73% 20%, rgba(232,121,249,0.6), transparent 70%)',
              animationDuration: '6.2s',
            }}
          />

          {/* Pulsing Void Keystone & Rift Archway */}
          <div
            className="realm-crystal-pulse absolute h-16 w-14 rounded-full bg-fuchsia-500/45 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '42%', animationDuration: '2.5s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-16 w-16 rounded-full bg-purple-500/35 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '67%', animationDelay: '0.8s', animationDuration: '3.2s' }}
          />

          {/* Flickering Amethyst Flame Sconces */}
          <div
            className="realm-torch-flicker absolute h-9 w-9 rounded-full bg-fuchsia-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '38.5%', top: '64%' }}
          />
          <div
            className="realm-torch-flicker absolute h-9 w-9 rounded-full bg-fuchsia-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '62.5%', top: '64%', animationDelay: '0.6s' }}
          />

          {/* Swirling Violet Blight Mist */}
          <div
            className="realm-mist-drift absolute bottom-[6%] left-[-15%] h-14 w-[130%] opacity-55"
            style={{
              background:
                'radial-gradient(ellipse 36% 62% at 25% 60%, rgba(168,85,247,0.36), transparent 72%), radial-gradient(ellipse 36% 62% at 76% 60%, rgba(192,38,211,0.34), transparent 72%)',
            }}
          />

          {/* Rising Void Spores */}
          {[
            { left: '24%', top: '76%', delay: '0.3s', dur: '5.0s' },
            { left: '48%', top: '62%', delay: '1.2s', dur: '4.6s' },
            { left: '54%', top: '74%', delay: '2.1s', dur: '5.4s' },
            { left: '78%', top: '70%', delay: '0.7s', dur: '4.8s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1.5 w-1.5 rounded-none bg-fuchsia-300 shadow-[0_0_6px_2px_rgba(192,38,211,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLogicGate && isPurified && tier === 'easy' && (
        /* 4. DAWN KEEP (Easy · Purified): Diagonal Morning Sunbeams, Warm Braziers & Sun-Motes */
        <div className="pointer-events-none absolute inset-0">
          {/* Diagonal Morning Sunbeams from Top-Left */}
          <div
            className="realm-sunbeam-breathe absolute inset-0 mix-blend-screen"
            style={{
              background:
                'linear-gradient(128deg, rgba(254,249,195,0.38) 0%, rgba(253,224,71,0.16) 28%, transparent 56%)',
            }}
          />

          {/* Warm Sunlit Gate Glow */}
          <div
            className="realm-crystal-pulse absolute h-14 w-16 rounded-full bg-amber-200/32 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '70%', animationDuration: '4.2s' }}
          />

          {/* 4 Warm Flickering Golden Braziers */}
          {[
            { left: '38%', top: '64%', delay: '0s', size: 'h-8 w-8' },
            { left: '62%', top: '64%', delay: '0.5s', size: 'h-8 w-8' },
            { left: '33%', top: '82%', delay: '0.9s', size: 'h-10 w-10' },
            { left: '67%', top: '82%', delay: '0.3s', size: 'h-10 w-10' },
          ].map((t, i) => (
            <div
              key={i}
              className={`realm-torch-flicker absolute ${t.size} rounded-full bg-amber-300/42 blur-[4px] mix-blend-screen`}
              style={{ left: t.left, top: t.top, animationDelay: t.delay }}
            />
          ))}

          {/* Floating Morning Sun-Motes */}
          {[
            { left: '24%', top: '42%', delay: '0s', dur: '5.8s' },
            { left: '46%', top: '54%', delay: '1.4s', dur: '6.2s' },
            { left: '68%', top: '48%', delay: '2.3s', dur: '5.4s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-yellow-100 shadow-[0_0_6px_2px_rgba(253,224,71,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLogicGate && isPurified && tier === 'intermediate' && (
        /* 5. BLOOM KEEP (Intermediate · Purified): 4 Moat Waterfalls, Sakura Petals, Emerald Spire & Lanterns */
        <div className="pointer-events-none absolute inset-0">
          {/* 4 Flowing Castle Moat Waterfalls */}
          {[
            { left: '7.5%', top: '62%', w: '12px', h: '38px' },
            { left: '17%', top: '61%', w: '18px', h: '44px' },
            { left: '83.5%', top: '61%', w: '18px', h: '44px' },
            { left: '93.5%', top: '62%', w: '12px', h: '38px' },
          ].map((wf, i) => (
            <div
              key={i}
              className="realm-waterfall-flow absolute -translate-x-1/2 opacity-50 mix-blend-screen"
              style={{ left: wf.left, top: wf.top, width: wf.w, height: wf.h }}
            />
          ))}

          {/* Emerald Spire Crest & Warm Gate Lanterns */}
          <div
            className="realm-crystal-pulse absolute h-12 w-12 rounded-full bg-emerald-300/38 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '39%', animationDuration: '3.2s' }}
          />
          <div
            className="realm-torch-flicker absolute h-8 w-8 rounded-full bg-amber-300/45 blur-[4px] mix-blend-screen"
            style={{ left: '38.5%', top: '64%' }}
          />
          <div
            className="realm-torch-flicker absolute h-8 w-8 rounded-full bg-amber-300/45 blur-[4px] mix-blend-screen"
            style={{ left: '62.5%', top: '64%', animationDelay: '0.5s' }}
          />

          {/* Fluttering Cherry-Blossom Petals */}
          {[
            { left: '6%', top: '26%', delay: '0s', dur: '6.0s' },
            { left: '18%', top: '18%', delay: '1.6s', dur: '6.8s' },
            { left: '72%', top: '20%', delay: '0.8s', dur: '6.2s' },
            { left: '86%', top: '28%', delay: '2.2s', dur: '5.6s' },
            { left: '42%', top: '14%', delay: '3.0s', dur: '6.6s' },
          ].map((p, i) => (
            <span
              key={i}
              className="realm-petal-drift absolute h-1.5 w-2 rounded-none bg-pink-200/90 shadow-[0_0_4px_rgba(244,114,182,0.75)]"
              style={{
                left: p.left,
                top: p.top,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLogicGate && isPurified && tier === 'advanced' && (
        /* 6. EDEN KEEP (Advanced · Purified): Heavenly Sunbeams, Celestial Portal Arch, Sky-Island Waterfalls */
        <div className="pointer-events-none absolute inset-0">
          {/* Heavenly Sunbeams from Top-Left */}
          <div
            className="realm-sunbeam-breathe absolute inset-0 mix-blend-screen"
            style={{
              background:
                'linear-gradient(128deg, rgba(254,249,195,0.42) 0%, rgba(224,242,254,0.22) 26%, transparent 55%)',
            }}
          />

          {/* Glowing Celestial Grand Portal & Side Crystal Arches */}
          <div
            className="realm-crystal-pulse absolute h-20 w-16 rounded-full bg-sky-200/48 blur-[4px] mix-blend-screen"
            style={{ left: '50%', top: '68%', animationDuration: '2.9s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-14 w-9 rounded-full bg-cyan-300/38 blur-[4px] mix-blend-screen"
            style={{ left: '32%', top: '69%', animationDelay: '0.8s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-14 w-9 rounded-full bg-cyan-300/38 blur-[4px] mix-blend-screen"
            style={{ left: '68%', top: '69%', animationDelay: '1.3s' }}
          />

          {/* Floating Sky-Island Waterfalls */}
          <div
            className="realm-waterfall-flow absolute w-[12px] h-[42px] -translate-x-1/2 opacity-48 mix-blend-screen"
            style={{ left: '17%', top: '36%' }}
          />
          <div
            className="realm-waterfall-flow absolute w-[14px] h-[48px] -translate-x-1/2 opacity-48 mix-blend-screen"
            style={{ left: '84.5%', top: '30%' }}
          />

          {/* Rising Celestial Stardust */}
          {[
            { left: '26%', top: '38%', delay: '0s', dur: '5.2s' },
            { left: '44%', top: '48%', delay: '1.1s', dur: '5.8s' },
            { left: '56%', top: '34%', delay: '2.0s', dur: '4.8s' },
            { left: '72%', top: '42%', delay: '0.6s', dur: '5.5s' },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-white shadow-[0_0_6px_2px_rgba(186,230,253,0.95)]"
              style={{
                left: s.left,
                top: s.top,
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* ── LOOPING LABYRINTH LIVING IDLE EFFECTS ── */}
      {isActive && isLoopingLabyrinth && (() => {
        const portalPalette = !isPurified
          ? tier === 'easy'
            ? { outer: '#c084fc', inner: '#f0abfc', core: '#e9d5ff' }
            : tier === 'intermediate'
              ? { outer: '#fb923c', inner: '#facc15', core: '#fef08a' }
              : { outer: '#d946ef', inner: '#a855f7', core: '#f5d0fe' }
          : tier === 'easy'
            ? { outer: '#fbbf24', inner: '#fef08a', core: '#fffbeb' }
            : tier === 'intermediate'
              ? { outer: '#34d399', inner: '#6ee7b7', core: '#d1fae5' }
              : { outer: '#38bdf8', inner: '#a5f3fc', core: '#f0f9ff' };

        const portals = [
          { left: '16.5%', top: '19.5%', width: '7.8%', height: '16.5%' },
          { left: '85.5%', top: '63.5%', width: '10.8%', height: '23.5%' },
        ];

        return (
          /* Living Dual-Layer Swirling Portal Vortexes (Clipped Cleanly Inside Both Archways) */
          <div className="pointer-events-none absolute inset-0">
            {portals.map((p, idx) => (
              <div
                key={idx}
                className="absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[50%] mix-blend-screen"
                style={{
                  left: p.left,
                  top: p.top,
                  width: p.width,
                  height: p.height,
                }}
              >
                <svg
                  viewBox="0 0 60 60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="h-full w-full"
                >
                  {/* Outer Clockwise Swirling Energy Arms */}
                  <g className="realm-portal-swirl-cw">
                    <path
                      d="M30 5 A25 25 0 0 1 54 26"
                      fill="none"
                      stroke={portalPalette.outer}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                    <path
                      d="M52 38 A24 24 0 0 1 20 52"
                      fill="none"
                      stroke={portalPalette.outer}
                      strokeWidth="3"
                      strokeLinecap="round"
                      opacity="0.8"
                    />
                    <path
                      d="M9 40 A23 23 0 0 1 22 9"
                      fill="none"
                      stroke={portalPalette.inner}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r="20"
                      fill="none"
                      stroke={portalPalette.outer}
                      strokeWidth="1.6"
                      strokeDasharray="10 11"
                      opacity="0.6"
                    />
                  </g>

                  {/* Inner Counter-Rotating Vortex Core */}
                  <g className="realm-portal-swirl-ccw">
                    <path
                      d="M30 14 A16 16 0 0 1 45 33"
                      fill="none"
                      stroke={portalPalette.inner}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      opacity="0.88"
                    />
                    <path
                      d="M30 46 A16 16 0 0 1 15 27"
                      fill="none"
                      stroke={portalPalette.core}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      opacity="0.82"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r="9.5"
                      fill="none"
                      stroke={portalPalette.core}
                      strokeWidth="2"
                      strokeDasharray="7 8"
                      opacity="0.75"
                    />
                  </g>

                  {/* Subtle Swirling Center Pinpoint */}
                  <circle cx="30" cy="30" r="3.5" fill={portalPalette.core} opacity="0.45" />
                </svg>
              </div>
            ))}
          </div>
        );
      })()}
      {isActive && isLoopingLabyrinth && !isPurified && tier === 'easy' && (
        /* 1. DUSK LABYRINTH (Easy · Cursed): Cosmic Spiral Vortex, Twin Violet Portals, Rune Gems & Stars */
        <div className="pointer-events-none absolute inset-0">
          {/* Twinkling Starfield */}
          {[
            { left: '30.5%', top: '8%', delay: '0s', size: 3 },
            { left: '48%', top: '18%', delay: '1.1s', size: 2 },
            { left: '24%', top: '11%', delay: '0.6s', size: 2 },
            { left: '61%', top: '10%', delay: '1.7s', size: 2.5 },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-star-twinkle absolute rounded-none bg-indigo-100 shadow-[0_0_4px_1px_rgba(199,210,254,0.9)]"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: s.delay,
              }}
            />
          ))}

          {/* Swirling Cosmic Galaxy Core */}
          <div
            className="realm-vortex-spin absolute h-16 w-28 rounded-full blur-sm mix-blend-screen"
            style={{
              left: '73%',
              top: '14%',
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(196,181,253,0.5) 70deg, transparent 150deg, rgba(254,240,138,0.45) 240deg, transparent 330deg)',
              animationDuration: '14s',
            }}
          />
          <div
            className="realm-crystal-pulse absolute h-10 w-16 rounded-full bg-violet-200/45 blur-[4px] mix-blend-screen"
            style={{ left: '73%', top: '14%', animationDuration: '3.6s' }}
          />

          {/* Twin Pulsing Violet Portals */}
          <div
            className="realm-crystal-pulse absolute h-14 w-11 rounded-full bg-violet-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '16.5%', top: '19%', animationDuration: '2.8s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-18 w-14 rounded-full bg-fuchsia-400/48 blur-[4px] mix-blend-screen"
            style={{ left: '85.5%', top: '63%', animationDelay: '0.9s', animationDuration: '2.8s' }}
          />

          {/* Glowing Path Rune Gems */}
          <div
            className="realm-crystal-pulse absolute h-6 w-6 rounded-full bg-sky-300/50 blur-sm mix-blend-screen"
            style={{ left: '18%', top: '64%', animationDelay: '0.4s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-6 w-6 rounded-full bg-pink-400/50 blur-sm mix-blend-screen"
            style={{ left: '31.5%', top: '56%', animationDelay: '1.2s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-7 w-7 rounded-full bg-cyan-300/50 blur-sm mix-blend-screen"
            style={{ left: '78.5%', top: '39%', animationDelay: '1.8s' }}
          />

          {/* Drifting Abyssal Mist */}
          <div
            className="realm-mist-drift absolute bottom-[4%] left-[-14%] h-12 w-[128%] opacity-45"
            style={{
              background:
                'radial-gradient(ellipse 35% 60% at 28% 65%, rgba(167,139,250,0.34), transparent 72%), radial-gradient(ellipse 38% 60% at 76% 65%, rgba(192,132,252,0.34), transparent 72%)',
            }}
          />
        </div>
      )}

      {isActive && isLoopingLabyrinth && !isPurified && tier === 'intermediate' && (
        /* 2. DREAD LABYRINTH (Intermediate · Cursed): Fiery Sky Vortex, Lightning, Molten Portals & Embers */
        <div className="pointer-events-none absolute inset-0">
          {/* Storm Lightning Flash */}
          <div
            className="realm-lightning-flash absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 40% 50% at 36% 14%, rgba(255,228,230,0.7), transparent 70%), radial-gradient(ellipse 40% 50% at 74% 18%, rgba(254,205,211,0.65), transparent 70%)',
            }}
          />

          {/* Swirling Crimson Sky Vortex */}
          <div
            className="realm-vortex-spin absolute h-16 w-28 rounded-full blur-sm mix-blend-screen"
            style={{
              left: '73%',
              top: '14%',
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(251,146,60,0.55) 80deg, transparent 170deg, rgba(244,63,94,0.5) 260deg, transparent 340deg)',
              animationDuration: '11s',
            }}
          />

          {/* Twin Fiery Portals */}
          <div
            className="realm-torch-flicker absolute h-14 w-11 rounded-full bg-orange-500/55 blur-[4px] mix-blend-screen"
            style={{ left: '16.5%', top: '19%' }}
          />
          <div
            className="realm-torch-flicker absolute h-20 w-15 rounded-full bg-orange-500/55 blur-[4px] mix-blend-screen"
            style={{ left: '85.5%', top: '63%', animationDelay: '0.5s' }}
          />

          {/* Molten Lava Cracks Glow */}
          <div
            className="realm-aura-pulse absolute bottom-0 left-0 right-0 h-14 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 35% 65% at 58% 88%, rgba(249,115,22,0.42), transparent 72%), radial-gradient(ellipse 25% 65% at 84% 84%, rgba(244,63,94,0.42), transparent 72%)',
              animationDuration: '2.7s',
            }}
          />

          {/* Rising Fiery Embers */}
          {[
            { left: '20%', top: '82%', delay: '0s', dur: '3.8s' },
            { left: '46%', top: '88%', delay: '1.0s', dur: '4.2s' },
            { left: '66%', top: '84%', delay: '0.4s', dur: '3.6s' },
            { left: '84%', top: '76%', delay: '1.7s', dur: '4.0s' },
            { left: '34%', top: '68%', delay: '2.2s', dur: '4.4s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-ember-rise absolute h-1 w-1 rounded-none bg-amber-300 shadow-[0_0_5px_1.5px_rgba(249,115,22,0.95)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLoopingLabyrinth && !isPurified && tier === 'advanced' && (
        /* 3. BLIGHT LABYRINTH (Advanced · Cursed): Void Vortex, Twin Amethyst Portals, Miasma & Spores */
        <div className="pointer-events-none absolute inset-0">
          {/* Swirling Dark-Violet Void Vortex */}
          <div
            className="realm-vortex-spin absolute h-18 w-30 rounded-full blur-sm mix-blend-screen"
            style={{
              left: '73%',
              top: '14%',
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(217,70,239,0.52) 75deg, transparent 165deg, rgba(168,85,247,0.5) 255deg, transparent 340deg)',
              animationDuration: '10s',
            }}
          />

          {/* Twin Void Portals */}
          <div
            className="realm-crystal-pulse absolute h-14 w-11 rounded-full bg-fuchsia-500/52 blur-[4px] mix-blend-screen"
            style={{ left: '16.5%', top: '19%', animationDuration: '2.5s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-20 w-15 rounded-full bg-purple-500/52 blur-[4px] mix-blend-screen"
            style={{ left: '85.5%', top: '63%', animationDelay: '0.8s', animationDuration: '2.6s' }}
          />

          {/* Pulsing Blight Rune Gems */}
          <div
            className="realm-crystal-pulse absolute h-6 w-6 rounded-full bg-fuchsia-400/50 blur-sm mix-blend-screen"
            style={{ left: '31.5%', top: '56%', animationDelay: '0.5s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-7 w-7 rounded-full bg-violet-400/50 blur-sm mix-blend-screen"
            style={{ left: '78.5%', top: '39%', animationDelay: '1.3s' }}
          />

          {/* Swirling Purple Blight Miasma */}
          <div
            className="realm-mist-drift absolute bottom-[4%] left-[-15%] h-14 w-[130%] opacity-55"
            style={{
              background:
                'radial-gradient(ellipse 36% 62% at 24% 62%, rgba(168,85,247,0.38), transparent 72%), radial-gradient(ellipse 36% 62% at 78% 62%, rgba(217,70,239,0.36), transparent 72%)',
            }}
          />

          {/* Rising Void Spores */}
          {[
            { left: '22%', top: '76%', delay: '0.2s', dur: '5.0s' },
            { left: '44%', top: '68%', delay: '1.3s', dur: '4.8s' },
            { left: '68%', top: '74%', delay: '0.7s', dur: '5.3s' },
            { left: '84%', top: '56%', delay: '2.0s', dur: '4.6s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1.5 w-1.5 rounded-none bg-fuchsia-300 shadow-[0_0_6px_2px_rgba(192,38,211,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLoopingLabyrinth && isPurified && tier === 'easy' && (
        /* 4. DAWN LABYRINTH (Easy · Purified): Golden Sunrise Rays, Amber Vortex, Twin Golden Portals */
        <div className="pointer-events-none absolute inset-0">
          {/* Warm Morning Sunbeams from Top-Left */}
          <div
            className="realm-sunbeam-breathe absolute inset-0 mix-blend-screen"
            style={{
              background:
                'linear-gradient(128deg, rgba(254,249,195,0.4) 0%, rgba(253,224,71,0.18) 28%, transparent 56%)',
            }}
          />

          {/* Gentle Golden Sky Vortex */}
          <div
            className="realm-vortex-spin absolute h-14 w-26 rounded-full blur-sm mix-blend-screen"
            style={{
              left: '73%',
              top: '14%',
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(254,240,138,0.45) 80deg, transparent 170deg, rgba(253,186,116,0.4) 260deg, transparent 340deg)',
              animationDuration: '16s',
            }}
          />

          {/* Twin Warm Golden Portals */}
          <div
            className="realm-crystal-pulse absolute h-14 w-11 rounded-full bg-amber-200/48 blur-[4px] mix-blend-screen"
            style={{ left: '16.5%', top: '19%', animationDuration: '3.2s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-18 w-14 rounded-full bg-amber-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '85.5%', top: '63%', animationDelay: '1.0s', animationDuration: '3.2s' }}
          />

          {/* Floating Morning Sun-Motes */}
          {[
            { left: '28%', top: '48%', delay: '0s', dur: '5.8s' },
            { left: '50%', top: '56%', delay: '1.4s', dur: '6.2s' },
            { left: '72%', top: '44%', delay: '2.2s', dur: '5.4s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-yellow-100 shadow-[0_0_6px_2px_rgba(253,224,71,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLoopingLabyrinth && isPurified && tier === 'intermediate' && (
        /* 5. BLOOM LABYRINTH (Intermediate · Purified): Emerald Vortex, Twin Jade Portals, 4 Waterfalls & Petals */
        <div className="pointer-events-none absolute inset-0">
          {/* Swirling Emerald-Aqua Sky Vortex */}
          <div
            className="realm-vortex-spin absolute h-16 w-28 rounded-full blur-sm mix-blend-screen"
            style={{
              left: '73%',
              top: '14%',
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(110,231,183,0.48) 80deg, transparent 170deg, rgba(125,211,252,0.44) 260deg, transparent 340deg)',
              animationDuration: '14s',
            }}
          />

          {/* Twin Glowing Emerald Portals */}
          <div
            className="realm-crystal-pulse absolute h-14 w-11 rounded-full bg-emerald-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '16.5%', top: '19%', animationDuration: '3.0s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-20 w-15 rounded-full bg-emerald-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '85.5%', top: '63%', animationDelay: '0.9s', animationDuration: '3.0s' }}
          />

          {/* 4 Cascading Labyrinth Waterfalls */}
          {[
            { left: '18%', top: '29%', w: '14px', h: '26px' },
            { left: '18%', top: '52%', w: '16px', h: '34px' },
            { left: '55.5%', top: '70%', w: '14px', h: '32px' },
            { left: '70.5%', top: '60%', w: '16px', h: '34px' },
          ].map((wf, i) => (
            <div
              key={i}
              className="realm-waterfall-flow absolute -translate-x-1/2 opacity-50 mix-blend-screen"
              style={{ left: wf.left, top: wf.top, width: wf.w, height: wf.h }}
            />
          ))}

          {/* Drifting Blossom Petals */}
          {[
            { left: '10%', top: '24%', delay: '0s', dur: '6.2s' },
            { left: '34%', top: '16%', delay: '1.6s', dur: '6.8s' },
            { left: '62%', top: '22%', delay: '0.9s', dur: '6.0s' },
            { left: '82%', top: '28%', delay: '2.4s', dur: '5.6s' },
          ].map((p, i) => (
            <span
              key={i}
              className="realm-petal-drift absolute h-1.5 w-2 rounded-none bg-pink-200/90 shadow-[0_0_4px_rgba(244,114,182,0.75)]"
              style={{
                left: p.left,
                top: p.top,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isLoopingLabyrinth && isPurified && tier === 'advanced' && (
        /* 6. EDEN LABYRINTH (Advanced · Purified): Heavenly Sunbeams, Golden-Cyan Vortex, Twin Crystal Portals & Waterfalls */
        <div className="pointer-events-none absolute inset-0">
          {/* Heavenly Sunbeams from Top-Left */}
          <div
            className="realm-sunbeam-breathe absolute inset-0 mix-blend-screen"
            style={{
              background:
                'linear-gradient(128deg, rgba(254,249,195,0.44) 0%, rgba(224,242,254,0.22) 28%, transparent 56%)',
            }}
          />

          {/* Swirling Celestial Gold-White Vortex */}
          <div
            className="realm-vortex-spin absolute h-16 w-28 rounded-full blur-sm mix-blend-screen"
            style={{
              left: '73%',
              top: '14%',
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(254,240,138,0.52) 80deg, transparent 170deg, rgba(186,230,253,0.48) 260deg, transparent 340deg)',
              animationDuration: '14s',
            }}
          />

          {/* Twin Radiant Cyan-White Portals */}
          <div
            className="realm-crystal-pulse absolute h-14 w-11 rounded-full bg-sky-200/52 blur-[4px] mix-blend-screen"
            style={{ left: '16.5%', top: '19%', animationDuration: '2.9s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-20 w-15 rounded-full bg-cyan-200/52 blur-[4px] mix-blend-screen"
            style={{ left: '85.5%', top: '63%', animationDelay: '0.9s', animationDuration: '2.9s' }}
          />

          {/* 4 Flowing Crystal Waterfalls */}
          {[
            { left: '18%', top: '29%', w: '14px', h: '26px' },
            { left: '18%', top: '52%', w: '16px', h: '34px' },
            { left: '55.5%', top: '70%', w: '14px', h: '32px' },
            { left: '70.5%', top: '60%', w: '16px', h: '34px' },
          ].map((wf, i) => (
            <div
              key={i}
              className="realm-waterfall-flow absolute -translate-x-1/2 opacity-52 mix-blend-screen"
              style={{ left: wf.left, top: wf.top, width: wf.w, height: wf.h }}
            />
          ))}

          {/* Rising Celestial Stardust */}
          {[
            { left: '28%', top: '42%', delay: '0s', dur: '5.2s' },
            { left: '48%', top: '50%', delay: '1.1s', dur: '5.8s' },
            { left: '64%', top: '34%', delay: '2.0s', dur: '4.8s' },
            { left: '78%', top: '46%', delay: '0.6s', dur: '5.4s' },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-white shadow-[0_0_6px_2px_rgba(186,230,253,0.95)]"
              style={{
                left: s.left,
                top: s.top,
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* ── FUNCTION FORGE LIVING IDLE EFFECTS ── */}
      {isActive && isFunctionForge && (
        /* Shared Layer 2: Subtle Rising Chimney Smoke & Forge Heat Haze */
        <div className="pointer-events-none absolute inset-0">
          {[
            { left: '38%', top: '26%', delay: '0s', dur: '5.8s' },
            { left: '40%', top: '22%', delay: '2.4s', dur: '6.4s' },
            { left: '24%', top: '16%', delay: '1.1s', dur: '6.0s' },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-smoke-rise absolute h-7 w-7 rounded-full blur-[4px] mix-blend-screen"
              style={{
                left: s.left,
                top: s.top,
                background: isPurified
                  ? 'radial-gradient(circle, rgba(254,243,199,0.28), transparent 72%)'
                  : 'radial-gradient(circle, rgba(148,163,184,0.28), transparent 72%)',
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </div>
      )}
      {isActive && isFunctionForge && !isPurified && tier === 'easy' && (
        /* 1. DUSK FORGE (Easy · Cursed): Dim Furnace Hearth, Twin Violet Wall Torches, Smoldering Mist & Embers */
        <div className="pointer-events-none absolute inset-0">
          {/* Flickering Twin Violet Wall Torches */}
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-violet-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-violet-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.55s' }}
          />

          {/* Smoldering Furnace Hearth */}
          <div
            className="realm-torch-flicker absolute h-14 w-14 rounded-full bg-orange-400/45 blur-[4px] mix-blend-screen"
            style={{ left: '24.5%', top: '57%', animationDuration: '2.6s' }}
          />

          {/* Subtle Drifting Forge Smoke */}
          <div
            className="realm-mist-drift absolute bottom-[10%] left-[-12%] h-12 w-[124%] opacity-40"
            style={{
              background:
                'radial-gradient(ellipse 34% 60% at 32% 60%, rgba(148,163,184,0.32), transparent 72%), radial-gradient(ellipse 36% 60% at 72% 60%, rgba(167,139,250,0.28), transparent 72%)',
            }}
          />

          {/* Lazy Rising Forge Embers */}
          {[
            { left: '25%', top: '64%', delay: '0s', dur: '4.6s' },
            { left: '36%', top: '76%', delay: '1.3s', dur: '5.2s' },
            { left: '58%', top: '62%', delay: '2.1s', dur: '4.9s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-ember-rise absolute h-1 w-1 rounded-none bg-amber-300 shadow-[0_0_5px_1.5px_rgba(251,146,60,0.9)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isFunctionForge && !isPurified && tier === 'intermediate' && (
        /* 2. DREAD FORGE (Intermediate · Cursed): Volcanic Lightning, Overheating Furnaces, Molten Channels & Sparks */
        <div className="pointer-events-none absolute inset-0">
          {/* Storm Lightning Crackle Over Furnace & Roof */}
          <div
            className="realm-lightning-flash absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 36% 48% at 22% 24%, rgba(255,228,230,0.72), transparent 70%), radial-gradient(ellipse 36% 48% at 65% 14%, rgba(254,205,211,0.68), transparent 70%)',
            }}
          />

          {/* Blazing Furnace Mouths & Wall Torches */}
          <div
            className="realm-torch-flicker absolute h-18 w-16 rounded-full bg-orange-500/55 blur-[4px] mix-blend-screen"
            style={{ left: '24.5%', top: '57%' }}
          />
          <div
            className="realm-torch-flicker absolute h-12 w-12 rounded-full bg-amber-500/50 blur-[4px] mix-blend-screen"
            style={{ left: '38.5%', top: '49%', animationDelay: '0.4s' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-orange-500/52 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%', animationDelay: '0.7s' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-orange-500/52 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.25s' }}
          />

          {/* Pulsing Molten Floor Channels */}
          <div
            className="realm-aura-pulse absolute bottom-0 left-0 right-0 h-16 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 32% 72% at 34% 88%, rgba(249,115,22,0.5), transparent 72%), radial-gradient(ellipse 30% 72% at 72% 88%, rgba(244,63,94,0.46), transparent 72%)',
              animationDuration: '2.5s',
            }}
          />

          {/* Rising Volcanic Embers */}
          {[
            { left: '22%', top: '76%', delay: '0s', dur: '3.5s' },
            { left: '36%', top: '86%', delay: '0.8s', dur: '3.9s' },
            { left: '58%', top: '66%', delay: '1.5s', dur: '3.4s' },
            { left: '76%', top: '74%', delay: '0.4s', dur: '4.1s' },
            { left: '84%', top: '86%', delay: '2.0s', dur: '3.7s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-ember-rise absolute h-1 w-1 rounded-none bg-amber-200 shadow-[0_0_5px_1.5px_rgba(249,115,22,0.95)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isFunctionForge && !isPurified && tier === 'advanced' && (
        /* 3. BLIGHT FORGE (Advanced · Cursed): Void Furnace, Amethyst Lava Channels, Torches, Crystals & Miasma */
        <div className="pointer-events-none absolute inset-0">
          {/* Twin Flickering Amethyst Wall Torches */}
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-fuchsia-400/52 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-fuchsia-400/52 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.6s' }}
          />

          {/* Pulsing Void Furnace & Cursed Anvil Shards */}
          <div
            className="realm-crystal-pulse absolute h-16 w-14 rounded-full bg-purple-500/48 blur-[4px] mix-blend-screen"
            style={{ left: '24.5%', top: '57%', animationDuration: '2.7s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-14 w-16 rounded-full bg-fuchsia-500/38 blur-[4px] mix-blend-screen"
            style={{ left: '59%', top: '58%', animationDelay: '0.9s', animationDuration: '3.1s' }}
          />

          {/* Glowing Violet Void-Lava Floor */}
          <div
            className="realm-aura-pulse absolute bottom-0 left-0 right-0 h-14 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 30% 72% at 34% 88%, rgba(192,38,211,0.45), transparent 72%), radial-gradient(ellipse 26% 70% at 68% 88%, rgba(168,85,247,0.42), transparent 72%)',
              animationDuration: '3.0s',
            }}
          />

          {/* Swirling Purple Forge Miasma */}
          <div
            className="realm-mist-drift absolute bottom-[8%] left-[-14%] h-14 w-[128%] opacity-52"
            style={{
              background:
                'radial-gradient(ellipse 36% 62% at 28% 60%, rgba(168,85,247,0.34), transparent 72%), radial-gradient(ellipse 36% 62% at 75% 60%, rgba(217,70,239,0.32), transparent 72%)',
            }}
          />

          {/* Rising Void Spores */}
          {[
            { left: '24%', top: '68%', delay: '0.2s', dur: '4.8s' },
            { left: '46%', top: '76%', delay: '1.4s', dur: '5.4s' },
            { left: '62%', top: '58%', delay: '0.7s', dur: '4.6s' },
            { left: '84%', top: '74%', delay: '2.0s', dur: '5.1s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1.5 w-1.5 rounded-none bg-fuchsia-300 shadow-[0_0_6px_2px_rgba(192,38,211,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isFunctionForge && isPurified && tier === 'easy' && (
        /* 4. DAWN FORGE (Easy · Purified): Warm Sunlit Skylight, Glowing Hearth, Anvil Rune & Golden Sparks */
        <div className="pointer-events-none absolute inset-0">
          {/* Warm Morning Shaft from Cave Opening */}
          <div
            className="realm-sunbeam-breathe absolute inset-x-0 top-0 h-32 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 36% 85% at 54% 12%, rgba(254,240,138,0.42), transparent 72%)',
            }}
          />

          {/* Flickering Furnace Hearth, Wall Torches & Glowing Anvil Rune */}
          <div
            className="realm-torch-flicker absolute h-16 w-14 rounded-full bg-amber-400/50 blur-[4px] mix-blend-screen"
            style={{ left: '24.5%', top: '57%' }}
          />
          <div
            className="realm-torch-flicker absolute h-9 w-9 rounded-full bg-amber-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%', animationDelay: '0.4s' }}
          />
          <div
            className="realm-torch-flicker absolute h-9 w-9 rounded-full bg-amber-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.8s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-10 w-12 rounded-full bg-amber-300/42 blur-sm mix-blend-screen"
            style={{ left: '60%', top: '70%', animationDuration: '3.2s' }}
          />

          {/* Rising Golden Forge Sparks */}
          {[
            { left: '28%', top: '72%', delay: '0s', dur: '4.8s' },
            { left: '56%', top: '62%', delay: '1.2s', dur: '5.2s' },
            { left: '72%', top: '76%', delay: '2.1s', dur: '4.6s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-yellow-100 shadow-[0_0_6px_2px_rgba(251,191,36,0.92)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isFunctionForge && isPurified && tier === 'intermediate' && (
        /* 5. BLOOM FORGE (Intermediate · Purified): Radiant Anvil Spark Burst, Blazing Furnace, Golden Runes & Embers */
        <div className="pointer-events-none absolute inset-0">
          {/* Radiant Anvil Hammer-Strike Spark Flash */}
          <div
            className="realm-crystal-pulse absolute h-18 w-24 rounded-full bg-yellow-200/50 blur-[4px] mix-blend-screen"
            style={{ left: '60%', top: '58%', animationDuration: '2.2s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-10 w-12 rounded-full bg-amber-400/45 blur-sm mix-blend-screen"
            style={{ left: '60%', top: '70%', animationDelay: '0.6s', animationDuration: '2.8s' }}
          />

          {/* Twin Blazing Furnaces */}
          <div
            className="realm-torch-flicker absolute h-18 w-16 rounded-full bg-orange-400/52 blur-[4px] mix-blend-screen"
            style={{ left: '24.5%', top: '57%' }}
          />
          <div
            className="realm-torch-flicker absolute h-12 w-10 rounded-full bg-amber-400/48 blur-[4px] mix-blend-screen"
            style={{ left: '38.5%', top: '50%', animationDelay: '0.5s' }}
          />

          {/* Glowing Molten Channels */}
          <div
            className="realm-aura-pulse absolute bottom-0 left-0 right-0 h-14 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 30% 72% at 34% 88%, rgba(251,191,36,0.42), transparent 72%), radial-gradient(ellipse 26% 70% at 70% 88%, rgba(249,115,22,0.4), transparent 72%)',
              animationDuration: '2.9s',
            }}
          />

          {/* Rising Golden Hammer Sparks */}
          {[
            { left: '52%', top: '58%', delay: '0s', dur: '3.4s' },
            { left: '60%', top: '54%', delay: '0.7s', dur: '3.8s' },
            { left: '68%', top: '58%', delay: '1.4s', dur: '3.2s' },
            { left: '26%', top: '68%', delay: '1.9s', dur: '4.2s' },
            { left: '72%', top: '82%', delay: '0.4s', dur: '4.0s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-ember-rise absolute h-1 w-1 rounded-none bg-yellow-100 shadow-[0_0_5px_1.5px_rgba(251,191,36,0.95)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isFunctionForge && isPurified && tier === 'advanced' && (
        /* 6. EDEN FORGE (Advanced · Purified): Heavenly Golden Sunbeams, Cyan Runic Anvil, Golden Braziers & Stardust */
        <div className="pointer-events-none absolute inset-0">
          {/* Heavenly Sunbeams Pouring Onto the Golden Anvil */}
          <div
            className="realm-sunbeam-breathe absolute inset-x-0 top-0 h-40 mix-blend-screen"
            style={{
              background:
                'conic-gradient(from 154deg at 53% -8%, transparent 0deg, rgba(254,249,195,0.44) 14deg, transparent 26deg, rgba(254,240,138,0.38) 38deg, transparent 52deg, rgba(224,242,254,0.32) 62deg, transparent 74deg)',
            }}
          />

          {/* Glowing Celestial Furnace & Cyan Runic Crystals */}
          <div
            className="realm-torch-flicker absolute h-18 w-16 rounded-full bg-amber-300/52 blur-[4px] mix-blend-screen"
            style={{ left: '24.5%', top: '57%' }}
          />
          <div
            className="realm-crystal-pulse absolute h-12 w-14 rounded-full bg-cyan-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '60%', top: '70%', animationDuration: '2.8s' }}
          />
          <div
            className="realm-crystal-pulse absolute h-10 w-8 rounded-full bg-sky-300/45 blur-sm mix-blend-screen"
            style={{ left: '23%', top: '21%', animationDelay: '0.8s' }}
          />

          {/* Twin Foreground Golden Braziers */}
          <div
            className="realm-torch-flicker absolute h-12 w-12 rounded-full bg-amber-300/52 blur-[4px] mix-blend-screen"
            style={{ left: '8%', top: '82%' }}
          />
          <div
            className="realm-torch-flicker absolute h-12 w-12 rounded-full bg-amber-300/52 blur-[4px] mix-blend-screen"
            style={{ left: '92%', top: '82%', animationDelay: '0.5s' }}
          />

          {/* Rising Celestial Golden Stardust */}
          {[
            { left: '42%', top: '46%', delay: '0s', dur: '5.0s' },
            { left: '54%', top: '38%', delay: '1.0s', dur: '5.6s' },
            { left: '62%', top: '56%', delay: '1.9s', dur: '4.8s' },
            { left: '70%', top: '44%', delay: '0.6s', dur: '5.4s' },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-yellow-50 shadow-[0_0_6px_2px_rgba(253,224,71,0.95)]"
              style={{
                left: s.left,
                top: s.top,
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* ── ARRAY CATACOMBS LIVING IDLE EFFECTS ── */}
      {isActive && isArrayCatacombs && isPurified && tier !== 'easy' && (
        /* Shared Layer 2: Gentle Underground Canal Surface Shimmer */
        <div
          className="realm-water-shimmer pointer-events-none absolute bottom-[4%] left-[22%] h-7 w-36 rounded-full mix-blend-screen"
          style={{
            background:
              tier === 'advanced'
                ? 'radial-gradient(ellipse 65% 45% at 50% 50%, rgba(254,240,138,0.34), transparent 72%)'
                : 'radial-gradient(ellipse 65% 45% at 50% 50%, rgba(165,243,252,0.34), transparent 72%)',
          }}
        />
      )}
      {isActive && isArrayCatacombs && !isPurified && tier === 'easy' && (
        /* 1. DUSK CATACOMBS (Easy · Cursed): Violet Wall Torches, Ghostly Cyan Wisps & Catacomb Mist */
        <div className="pointer-events-none absolute inset-0">
          {/* Twin Flickering Violet Sconces */}
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-violet-400/52 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-violet-400/52 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.55s' }}
          />

          {/* Pulsing Spectral Cyan Memory Wisps */}
          {[
            { left: '11.5%', top: '67%', delay: '0s' },
            { left: '27%', top: '89%', delay: '0.9s' },
            { left: '36%', top: '43%', delay: '1.7s' },
          ].map((w, i) => (
            <div
              key={i}
              className="realm-crystal-pulse absolute h-7 w-7 rounded-full bg-cyan-300/48 blur-sm mix-blend-screen"
              style={{ left: w.left, top: w.top, animationDelay: w.delay, animationDuration: '3.2s' }}
            />
          ))}

          {/* Drifting Crypt Floor Mist */}
          <div
            className="realm-mist-drift absolute bottom-[6%] left-[-12%] h-12 w-[124%] opacity-45"
            style={{
              background:
                'radial-gradient(ellipse 34% 60% at 30% 62%, rgba(125,211,252,0.28), transparent 72%), radial-gradient(ellipse 36% 60% at 72% 62%, rgba(167,139,250,0.3), transparent 72%)',
            }}
          />

          {/* Floating Soul-Motes */}
          {[
            { left: '20%', top: '52%', delay: '0s', dur: '5.5s' },
            { left: '54%', top: '58%', delay: '1.4s', dur: '6.0s' },
            { left: '72%', top: '50%', delay: '2.2s', dur: '5.2s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-cyan-200 shadow-[0_0_6px_2px_rgba(103,232,249,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isArrayCatacombs && !isPurified && tier === 'intermediate' && (
        /* 2. DREAD CATACOMBS (Intermediate · Cursed): Blazing [0][1][2] Vaults, Overhead Runes, Lava Pit & Embers */
        <div className="pointer-events-none absolute inset-0">
          {/* Twin Flickering Wall Torches */}
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-orange-500/55 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-orange-500/55 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.5s' }}
          />

          {/* Pulsing Fiery [0] [1] [2] Vault Doors & Overhead Sigils */}
          {[
            { left: '55%', top: '52%', delay: '0s' },
            { left: '69%', top: '52%', delay: '0.45s' },
            { left: '86%', top: '52%', delay: '0.9s' },
          ].map((v, i) => (
            <div
              key={i}
              className="realm-torch-flicker absolute h-14 w-10 rounded-full bg-orange-500/48 blur-[4px] mix-blend-screen"
              style={{ left: v.left, top: v.top, animationDelay: v.delay }}
            />
          ))}
          {[
            { left: '54.5%', top: '25%', delay: '0.2s' },
            { left: '68.5%', top: '22%', delay: '0.8s' },
            { left: '85.5%', top: '19%', delay: '1.4s' },
          ].map((r, i) => (
            <div
              key={i}
              className="realm-crystal-pulse absolute h-8 w-8 rounded-full bg-rose-500/42 blur-sm mix-blend-screen"
              style={{ left: r.left, top: r.top, animationDelay: r.delay, animationDuration: '2.6s' }}
            />
          ))}

          {/* Molten Underground Pit & Cracks */}
          <div
            className="realm-aura-pulse absolute bottom-0 left-0 right-0 h-14 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 30% 72% at 48% 92%, rgba(249,115,22,0.48), transparent 72%), radial-gradient(ellipse 26% 70% at 88% 88%, rgba(244,63,94,0.46), transparent 72%)',
              animationDuration: '2.6s',
            }}
          />

          {/* Rising Fiery Embers */}
          {[
            { left: '22%', top: '82%', delay: '0s', dur: '3.8s' },
            { left: '48%', top: '90%', delay: '0.9s', dur: '4.2s' },
            { left: '58%', top: '64%', delay: '1.6s', dur: '3.6s' },
            { left: '72%', top: '62%', delay: '0.4s', dur: '4.0s' },
            { left: '86%', top: '66%', delay: '2.1s', dur: '3.7s' },
          ].map((e, i) => (
            <span
              key={i}
              className="realm-ember-rise absolute h-1 w-1 rounded-none bg-amber-300 shadow-[0_0_5px_1.5px_rgba(249,115,22,0.95)]"
              style={{
                left: e.left,
                top: e.top,
                animationDelay: e.delay,
                animationDuration: e.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isArrayCatacombs && !isPurified && tier === 'advanced' && (
        /* 3. BLIGHT CATACOMBS (Advanced · Cursed): Void Rift [0][1][2] Portals, Amethyst Torches, Miasma & Spores */
        <div className="pointer-events-none absolute inset-0">
          {/* Twin Flickering Amethyst Wall Torches */}
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-fuchsia-400/52 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-fuchsia-400/52 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.6s' }}
          />

          {/* Pulsing Void Rift Vaults [0] [1] [2] */}
          {[
            { left: '55%', top: '52%', delay: '0s' },
            { left: '69%', top: '52%', delay: '0.6s' },
            { left: '86%', top: '52%', delay: '1.2s' },
          ].map((v, i) => (
            <div
              key={i}
              className="realm-crystal-pulse absolute h-14 w-10 rounded-full bg-fuchsia-500/48 blur-[4px] mix-blend-screen"
              style={{ left: v.left, top: v.top, animationDelay: v.delay, animationDuration: '2.7s' }}
            />
          ))}

          {/* Swirling Violet Catacomb Miasma */}
          <div
            className="realm-mist-drift absolute bottom-[6%] left-[-14%] h-14 w-[128%] opacity-55"
            style={{
              background:
                'radial-gradient(ellipse 36% 62% at 24% 62%, rgba(168,85,247,0.38), transparent 72%), radial-gradient(ellipse 36% 62% at 78% 62%, rgba(217,70,239,0.36), transparent 72%)',
            }}
          />

          {/* Rising Void Spores */}
          {[
            { left: '24%', top: '72%', delay: '0.2s', dur: '4.9s' },
            { left: '54%', top: '60%', delay: '1.2s', dur: '5.4s' },
            { left: '70%', top: '58%', delay: '0.7s', dur: '4.6s' },
            { left: '86%', top: '62%', delay: '1.9s', dur: '5.1s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1.5 w-1.5 rounded-none bg-fuchsia-300 shadow-[0_0_6px_2px_rgba(192,38,211,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isArrayCatacombs && isPurified && tier === 'easy' && (
        /* 4. DAWN CATACOMBS (Easy · Purified): Skylight Sunbeams, Warm Braziers, Golden [0][1][2] Vaults */
        <div className="pointer-events-none absolute inset-0">
          {/* Diagonal Morning Skylight Beams */}
          <div
            className="realm-sunbeam-breathe absolute inset-0 mix-blend-screen"
            style={{
              background:
                'linear-gradient(132deg, rgba(254,249,195,0.4) 0%, rgba(253,224,71,0.18) 28%, transparent 56%)',
            }}
          />

          {/* Twin Warm Wall Torches */}
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-amber-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-amber-300/48 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.55s' }}
          />

          {/* Warm Glowing [0] [1] [2] Vault Thresholds */}
          {[
            { left: '55%', top: '54%', delay: '0s' },
            { left: '69%', top: '54%', delay: '0.6s' },
            { left: '86%', top: '54%', delay: '1.2s' },
          ].map((v, i) => (
            <div
              key={i}
              className="realm-crystal-pulse absolute h-12 w-9 rounded-full bg-amber-200/38 blur-[4px] mix-blend-screen"
              style={{ left: v.left, top: v.top, animationDelay: v.delay, animationDuration: '3.4s' }}
            />
          ))}

          {/* Floating Sun-Motes */}
          {[
            { left: '26%', top: '40%', delay: '0s', dur: '5.6s' },
            { left: '46%', top: '52%', delay: '1.3s', dur: '6.2s' },
            { left: '68%', top: '46%', delay: '2.2s', dur: '5.4s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-yellow-100 shadow-[0_0_6px_2px_rgba(253,224,71,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isArrayCatacombs && isPurified && tier === 'intermediate' && (
        /* 5. BLOOM CATACOMBS (Intermediate · Purified): Aqua Skylight, Glowing Cyan [0][1][2] Vaults, Runes & Canal Waterfalls */
        <div className="pointer-events-none absolute inset-0">
          {/* Cool Turquoise Skylight Glow */}
          <div
            className="realm-sunbeam-breathe absolute inset-x-0 top-0 h-28 mix-blend-screen"
            style={{
              background:
                'radial-gradient(ellipse 38% 85% at 32% 8%, rgba(165,243,252,0.44), transparent 72%)',
            }}
          />

          {/* Twin Cyan Lantern Sconces */}
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-cyan-300/50 blur-[4px] mix-blend-screen"
            style={{ left: '6.5%', top: '46%' }}
          />
          <div
            className="realm-torch-flicker absolute h-10 w-10 rounded-full bg-cyan-300/50 blur-[4px] mix-blend-screen"
            style={{ left: '93.5%', top: '46%', animationDelay: '0.5s' }}
          />

          {/* Pulsing Cyan [0] [1] [2] Vault Portals & Overhead Glyphs */}
          {[
            { left: '55%', top: '52%', delay: '0s' },
            { left: '69%', top: '52%', delay: '0.5s' },
            { left: '86%', top: '52%', delay: '1.0s' },
          ].map((v, i) => (
            <div
              key={i}
              className="realm-crystal-pulse absolute h-14 w-10 rounded-full bg-cyan-300/45 blur-[4px] mix-blend-screen"
              style={{ left: v.left, top: v.top, animationDelay: v.delay, animationDuration: '3.0s' }}
            />
          ))}
          {[
            { left: '54.5%', top: '25%', delay: '0.3s' },
            { left: '68.5%', top: '22%', delay: '0.9s' },
            { left: '85.5%', top: '19%', delay: '1.5s' },
          ].map((r, i) => (
            <div
              key={i}
              className="realm-crystal-pulse absolute h-8 w-8 rounded-full bg-teal-300/45 blur-sm mix-blend-screen"
              style={{ left: r.left, top: r.top, animationDelay: r.delay, animationDuration: '2.8s' }}
            />
          ))}

          {/* Flowing Underground Canal Waterfalls */}
          {[
            { left: '12.5%', top: '63%', w: '14px', h: '22px' },
            { left: '33%', top: '83%', w: '18px', h: '28px' },
          ].map((wf, i) => (
            <div
              key={i}
              className="realm-waterfall-flow absolute -translate-x-1/2 opacity-54 mix-blend-screen"
              style={{ left: wf.left, top: wf.top, width: wf.w, height: wf.h }}
            />
          ))}

          {/* Floating Aqua Mana Spores */}
          {[
            { left: '24%', top: '42%', delay: '0s', dur: '5.4s' },
            { left: '44%', top: '48%', delay: '1.2s', dur: '6.0s' },
            { left: '64%', top: '38%', delay: '2.0s', dur: '5.0s' },
          ].map((m, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-cyan-100 shadow-[0_0_6px_2px_rgba(34,211,238,0.9)]"
              style={{
                left: m.left,
                top: m.top,
                animationDelay: m.delay,
                animationDuration: m.dur,
              }}
            />
          ))}
        </div>
      )}

      {isActive && isArrayCatacombs && isPurified && tier === 'advanced' && (
        /* 6. EDEN CATACOMBS (Advanced · Purified): Heavenly Sunbeams, Hologram Memory Cubes, Golden Canal & Braziers */
        <div className="pointer-events-none absolute inset-0">
          {/* Heavenly Skylight Sunbeams */}
          <div
            className="realm-sunbeam-breathe absolute inset-0 mix-blend-screen"
            style={{
              background:
                'linear-gradient(132deg, rgba(254,249,195,0.44) 0%, rgba(253,224,71,0.2) 30%, transparent 58%)',
            }}
          />

          {/* Pulsing Floating Holographic Memory Cubes & Vault Portals */}
          {[
            { left: '24%', top: '41%', delay: '0s', size: 'h-10 w-10' },
            { left: '54.5%', top: '26%', delay: '0.5s', size: 'h-9 w-9' },
            { left: '68.5%', top: '22%', delay: '1.0s', size: 'h-9 w-9' },
            { left: '85.5%', top: '19%', delay: '1.5s', size: 'h-9 w-9' },
          ].map((c, i) => (
            <div
              key={i}
              className={`realm-crystal-pulse absolute ${c.size} rounded-full bg-sky-300/48 blur-[4px] mix-blend-screen`}
              style={{ left: c.left, top: c.top, animationDelay: c.delay, animationDuration: '2.8s' }}
            />
          ))}
          {[
            { left: '55%', top: '52%', delay: '0.2s' },
            { left: '69%', top: '52%', delay: '0.7s' },
            { left: '86%', top: '52%', delay: '1.2s' },
          ].map((v, i) => (
            <div
              key={i}
              className="realm-crystal-pulse absolute h-14 w-10 rounded-full bg-cyan-200/42 blur-[4px] mix-blend-screen"
              style={{ left: v.left, top: v.top, animationDelay: v.delay, animationDuration: '3.1s' }}
            />
          ))}

          {/* Flowing Golden Liquid-Light Canal Falls */}
          {[
            { left: '12.5%', top: '63%', w: '14px', h: '22px' },
            { left: '33%', top: '83%', w: '18px', h: '28px' },
          ].map((wf, i) => (
            <div
              key={i}
              className="realm-waterfall-flow realm-waterfall-flow-gold absolute -translate-x-1/2 opacity-52 mix-blend-screen"
              style={{ left: wf.left, top: wf.top, width: wf.w, height: wf.h }}
            />
          ))}

          {/* Twin Foreground Golden Braziers */}
          <div
            className="realm-torch-flicker absolute h-12 w-12 rounded-full bg-amber-300/52 blur-[4px] mix-blend-screen"
            style={{ left: '8%', top: '83%' }}
          />
          <div
            className="realm-torch-flicker absolute h-12 w-12 rounded-full bg-amber-300/52 blur-[4px] mix-blend-screen"
            style={{ left: '92%', top: '83%', animationDelay: '0.5s' }}
          />

          {/* Rising Celestial Stardust */}
          {[
            { left: '26%', top: '36%', delay: '0s', dur: '5.0s' },
            { left: '48%', top: '44%', delay: '1.0s', dur: '5.6s' },
            { left: '66%', top: '34%', delay: '1.9s', dur: '4.8s' },
            { left: '82%', top: '36%', delay: '0.6s', dur: '5.4s' },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-mote-rise absolute h-1 w-1 rounded-none bg-white shadow-[0_0_6px_2px_rgba(253,224,71,0.95)]"
              style={{
                left: s.left,
                top: s.top,
                animationDelay: s.delay,
                animationDuration: s.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* Extra Subtle Golden Sanctuary Shimmer when All 3 Difficulties Are Mastered */}
      {isSanctuary && (
        <div
          className="realm-sunbeam-breathe pointer-events-none absolute inset-0 mix-blend-screen"
          style={{
            background:
              'linear-gradient(120deg, transparent 25%, rgba(253,224,71,0.18) 50%, transparent 75%)',
          }}
        />
      )}

      {/* ── MYSTERY (???) HOLLOW VOID PARTICLES + WHISPERS + UNIQUE REALM CHAINS ── */}
      {isMystery && (
        <div className="pointer-events-none absolute inset-0">
          {/* Darkened Sealed-Void Vignette (darker than open realms, richer than closed/locked) */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 64% 62% at 47% 36%, rgba(8, 3, 18, 0.14) 18%, rgba(8, 3, 18, 0.64) 74%, rgba(3, 1, 8, 0.9) 100%)',
            }}
          />

          {/* Desynced Concentric Vertigo Ripples from the Abyssal Eye */}
          {[0, 1, 2].map((ringIdx) => (
            <div
              key={ringIdx}
              className={`realm-vertigo-ring absolute h-16 w-16 rounded-full border ${
                ringIdx === 0
                  ? 'border-purple-300/30'
                  : ringIdx === 1
                    ? 'border-fuchsia-300/22'
                    : 'border-violet-200/18'
              }`}
              style={{
                left: '47%',
                top: '34%',
                animationDuration: `${mysteryProfile.ringDur}s`,
                animationDelay: `${-(mysteryProfile.phaseOffset + ringIdx * (mysteryProfile.ringDur / 3)).toFixed(2)}s`,
              }}
            />
          ))}

          {/* Desynced Quiet Breathing Void Core Glow */}
          <div
            className="realm-crystal-pulse absolute h-20 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-400/22 blur-[6px] mix-blend-screen"
            style={{
              left: '47%',
              top: '34%',
              animationDuration: `${mysteryProfile.coreDur}s`,
              animationDelay: `${-(mysteryProfile.phaseOffset * 0.85).toFixed(2)}s`,
            }}
          />

          {/* Idle Suspended Void Particles — Desynced Per Particle & Per Realm */}
          {[
            { left: '13%', top: '72%', dur: 6.4, offset: 0.3, size: 2, tone: 'bg-purple-200/80 shadow-[0_0_5px_rgba(216,180,254,0.85)]' },
            { left: '23%', top: '48%', dur: 7.9, offset: 2.7, size: 1.5, tone: 'bg-white/75 shadow-[0_0_4px_rgba(233,213,255,0.8)]' },
            { left: '33%', top: '80%', dur: 5.8, offset: 4.1, size: 2, tone: 'bg-violet-300/75 shadow-[0_0_5px_rgba(167,139,250,0.8)]' },
            { left: '44%', top: '62%', dur: 8.3, offset: 1.6, size: 1.5, tone: 'bg-fuchsia-200/80 shadow-[0_0_5px_rgba(240,171,252,0.85)]' },
            { left: '54%', top: '26%', dur: 7.1, offset: 5.2, size: 2, tone: 'bg-white/80 shadow-[0_0_6px_rgba(216,180,254,0.9)]' },
            { left: '64%', top: '75%', dur: 6.7, offset: 3.4, size: 2, tone: 'bg-purple-300/75 shadow-[0_0_5px_rgba(192,132,252,0.85)]' },
            { left: '75%', top: '43%', dur: 8.6, offset: 0.9, size: 1.5, tone: 'bg-indigo-200/80 shadow-[0_0_5px_rgba(199,210,254,0.85)]' },
            { left: '85%', top: '66%', dur: 6.1, offset: 4.8, size: 2, tone: 'bg-purple-200/75 shadow-[0_0_5px_rgba(216,180,254,0.8)]' },
            { left: '38%', top: '22%', dur: 7.5, offset: 2.2, size: 1.5, tone: 'bg-white/70 shadow-[0_0_4px_rgba(255,255,255,0.75)]' },
          ].map((p, i) => {
            const shiftedDur = +(p.dur + ((mysteryProfile.phaseOffset * (i + 1)) % 2.1)).toFixed(2);
            const negDelay = -(((mysteryProfile.phaseOffset * 1.7 + p.offset + i * 1.13) % shiftedDur)).toFixed(2);
            return (
              <span
                key={i}
                className={`realm-void-ash absolute rounded-none ${p.tone}`}
                style={{
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animationDelay: `${negDelay}s`,
                  animationDuration: `${shiftedDur}s`,
                }}
              />
            );
          })}

          {/* Distant Still Stars Inside the Cavern Opening — Desynced */}
          {[
            { left: '41%', top: '12%', dur: 4.7, offset: 0.6 },
            { left: '56%', top: '14%', dur: 6.1, offset: 2.9 },
            { left: '49%', top: '8%', dur: 5.3, offset: 1.8 },
          ].map((s, i) => (
            <span
              key={i}
              className="realm-star-twinkle absolute h-[2px] w-[2px] bg-purple-100 shadow-[0_0_4px_1px_rgba(233,213,255,0.9)]"
              style={{
                left: s.left,
                top: s.top,
                animationDelay: `${-(mysteryProfile.phaseOffset + s.offset).toFixed(2)}s`,
                animationDuration: `${s.dur}s`,
              }}
            />
          ))}

          {/* Eerie Unsynced Whispers, Screams & Growls Emerging From Behind the Chains */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {mysteryProfile.whispers.map((w, idx) => {
              const step = mysteryProfile.whisperCycle / mysteryProfile.whispers.length;
              const negDelay = -(
                (mysteryProfile.whisperOffset + idx * step) %
                mysteryProfile.whisperCycle
              ).toFixed(2);
              const toneClass =
                w.tone === 'scream'
                  ? 'font-black tracking-wider text-rose-200/95 [text-shadow:0_0_6px_rgba(244,63,94,0.85),0_1px_2px_rgba(0,0,0,0.95)]'
                  : w.tone === 'growl'
                    ? 'italic tracking-wide text-fuchsia-200/90 [text-shadow:0_0_6px_rgba(192,38,211,0.85),0_1px_2px_rgba(0,0,0,0.95)]'
                    : 'tracking-wide text-purple-100/90 [text-shadow:0_0_6px_rgba(168,85,247,0.85),0_1px_2px_rgba(0,0,0,0.95)]';
              return (
                <span
                  key={idx}
                  className={`realm-void-whisper absolute whitespace-nowrap font-mono text-[8.5px] leading-none ${toneClass}`}
                  style={{
                    left: w.left,
                    top: w.top,
                    animationDuration: `${mysteryProfile.whisperCycle}s`,
                    animationDelay: `${negDelay}s`,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>

          {/* Unique Per-Realm Arcane Chains (Individually Idle & Unsynced) + Code Incantations */}
          <svg
            viewBox="0 0 320 176"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            <defs>
              <filter id={`rune-glow-${topicId}`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="1.6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* REALM 1 (SYNTAX VALLEY): Faceted Crystal-Diamond Binding Chains */}
            {isSyntaxValley && (
              <>
                <g
                  className="realm-chain-idle-a"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurA}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 0.4).toFixed(2)}s`,
                  }}
                >
                  {Array.from({ length: 12 }, (_, i) => {
                    const cx = 4 + i * 29;
                    const cy = 6 + i * 15.2;
                    return (
                      <g key={i} transform={`translate(${cx}, ${cy}) rotate(27)`}>
                        <polygon
                          points="-13,0 0,-6.5 13,0 0,6.5"
                          fill="#120620"
                          fillOpacity="0.6"
                          stroke="#1e1030"
                          strokeWidth="4.2"
                        />
                        <polygon
                          points="-13,0 0,-6.5 13,0 0,6.5"
                          fill="none"
                          stroke={mysteryProfile.chainPrimary}
                          strokeWidth="1.9"
                          strokeOpacity="0.9"
                        />
                      </g>
                    );
                  })}
                </g>
                <g
                  className="realm-chain-idle-b"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurB}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 3.6).toFixed(2)}s`,
                  }}
                >
                  {Array.from({ length: 12 }, (_, i) => {
                    const cx = 4 + i * 29;
                    const cy = 170 - i * 15.2;
                    return (
                      <g key={i} transform={`translate(${cx}, ${cy}) rotate(-27)`}>
                        <polygon
                          points="-13,0 0,-6.5 13,0 0,6.5"
                          fill="#0e051a"
                          fillOpacity="0.55"
                          stroke="#160a24"
                          strokeWidth="4.2"
                        />
                        <polygon
                          points="-13,0 0,-6.5 13,0 0,6.5"
                          fill="none"
                          stroke={mysteryProfile.chainSecondary}
                          strokeWidth="1.7"
                          strokeOpacity="0.78"
                        />
                      </g>
                    );
                  })}
                </g>
              </>
            )}

            {/* REALM 2 (LOGIC GATE KEEP): Forged Portcullis Bars & Heavy Gate Shackles */}
            {isLogicGate && (
              <>
                <g
                  className="realm-chain-idle-a"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurA}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 1.2).toFixed(2)}s`,
                  }}
                >
                  {[42, 112, 208, 278].map((bx) => (
                    <g key={bx}>
                      <line x1={bx} y1="0" x2={bx} y2="176" stroke="#130d26" strokeWidth="7" />
                      <line
                        x1={bx}
                        y1="0"
                        x2={bx}
                        y2="176"
                        stroke={mysteryProfile.chainPrimary}
                        strokeWidth="2.2"
                        strokeOpacity="0.78"
                      />
                      <rect
                        x={bx - 5}
                        y="82"
                        width="10"
                        height="12"
                        fill="#140c29"
                        stroke={mysteryProfile.chainSecondary}
                        strokeWidth="1.4"
                      />
                    </g>
                  ))}
                </g>
                <g
                  className="realm-chain-idle-b"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurB}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 4.3).toFixed(2)}s`,
                  }}
                >
                  {Array.from({ length: 11 }, (_, i) => {
                    const x1 = 4 + i * 30;
                    const y1 = 16 + i * 14.5;
                    const y2 = 160 - i * 14.5;
                    return (
                      <g key={i}>
                        <rect
                          x={x1}
                          y={y1}
                          width="22"
                          height="9"
                          rx="1.5"
                          fill="none"
                          stroke="#140c29"
                          strokeWidth="4.8"
                          transform={`rotate(26 ${x1 + 11} ${y1 + 4.5})`}
                        />
                        <rect
                          x={x1}
                          y={y1}
                          width="22"
                          height="9"
                          rx="1.5"
                          fill="none"
                          stroke={mysteryProfile.chainSecondary}
                          strokeWidth="1.8"
                          strokeOpacity="0.82"
                          transform={`rotate(26 ${x1 + 11} ${y1 + 4.5})`}
                        />
                        <rect
                          x={x1}
                          y={y2}
                          width="22"
                          height="9"
                          rx="1.5"
                          fill="none"
                          stroke="#140c29"
                          strokeWidth="4.8"
                          transform={`rotate(-26 ${x1 + 11} ${y2 + 4.5})`}
                        />
                        <rect
                          x={x1}
                          y={y2}
                          width="22"
                          height="9"
                          rx="1.5"
                          fill="none"
                          stroke={mysteryProfile.chainPrimary}
                          strokeWidth="1.8"
                          strokeOpacity="0.78"
                          transform={`rotate(-26 ${x1 + 11} ${y2 + 4.5})`}
                        />
                      </g>
                    );
                  })}
                </g>
              </>
            )}

            {/* REALM 3 (LOOPING LABYRINTH): Concentric Ouroboros Ring Chains & Tethers */}
            {isLoopingLabyrinth && (
              <>
                <g
                  className="realm-chain-idle-a"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurA}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 0.8).toFixed(2)}s`,
                  }}
                >
                  <ellipse
                    cx="152"
                    cy="76"
                    rx="116"
                    ry="62"
                    fill="none"
                    stroke="#1c0829"
                    strokeWidth="7"
                    strokeDasharray="16 8"
                  />
                  <ellipse
                    cx="152"
                    cy="76"
                    rx="116"
                    ry="62"
                    fill="none"
                    stroke={mysteryProfile.chainPrimary}
                    strokeWidth="2.4"
                    strokeDasharray="16 8"
                    strokeOpacity="0.88"
                  />
                  <ellipse
                    cx="152"
                    cy="76"
                    rx="74"
                    ry="38"
                    fill="none"
                    stroke="#160622"
                    strokeWidth="5.5"
                    strokeDasharray="11 7"
                  />
                  <ellipse
                    cx="152"
                    cy="76"
                    rx="74"
                    ry="38"
                    fill="none"
                    stroke={mysteryProfile.chainSecondary}
                    strokeWidth="2"
                    strokeDasharray="11 7"
                    strokeOpacity="0.82"
                  />
                </g>
                <g
                  className="realm-chain-idle-b"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurB}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 3.9).toFixed(2)}s`,
                  }}
                >
                  {[
                    [0, 12, 86, 52],
                    [320, 12, 218, 52],
                    [0, 168, 86, 102],
                    [320, 168, 218, 102],
                  ].map(([x1, y1, x2, y2], idx) => (
                    <g key={idx}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1a0726" strokeWidth="6.5" strokeDasharray="12 5" />
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={mysteryProfile.chainPrimary}
                        strokeWidth="2.1"
                        strokeDasharray="12 5"
                        strokeOpacity="0.85"
                      />
                    </g>
                  ))}
                </g>
              </>
            )}

            {/* REALM 4 (FUNCTION FORGE): Barbed Forged Hook-Chains */}
            {isFunctionForge && (
              <>
                <g
                  className="realm-chain-idle-a"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurA}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 1.5).toFixed(2)}s`,
                  }}
                >
                  {Array.from({ length: 11 }, (_, i) => {
                    const cx = 6 + i * 31;
                    const cy = 12 + i * 15;
                    return (
                      <g key={i} transform={`translate(${cx}, ${cy}) rotate(26)`}>
                        <path
                          d="M-12,-4 L8,-4 L14,0 L8,4 L-12,4 L-7,0 Z"
                          fill="#190822"
                          fillOpacity="0.72"
                          stroke="#260c30"
                          strokeWidth="3.2"
                        />
                        <path
                          d="M-12,-4 L8,-4 L14,0 L8,4 L-12,4 L-7,0 Z"
                          fill="none"
                          stroke={mysteryProfile.chainPrimary}
                          strokeWidth="1.7"
                          strokeOpacity="0.88"
                        />
                      </g>
                    );
                  })}
                </g>
                <g
                  className="realm-chain-idle-b"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurB}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 4.9).toFixed(2)}s`,
                  }}
                >
                  {Array.from({ length: 11 }, (_, i) => {
                    const cx = 6 + i * 31;
                    const cy = 164 - i * 15;
                    return (
                      <g key={i} transform={`translate(${cx}, ${cy}) rotate(-26)`}>
                        <path
                          d="M-12,-4 L8,-4 L14,0 L8,4 L-12,4 L-7,0 Z"
                          fill="#190822"
                          fillOpacity="0.68"
                          stroke="#260c30"
                          strokeWidth="3.2"
                        />
                        <path
                          d="M-12,-4 L8,-4 L14,0 L8,4 L-12,4 L-7,0 Z"
                          fill="none"
                          stroke={mysteryProfile.chainSecondary}
                          strokeWidth="1.6"
                          strokeOpacity="0.82"
                        />
                      </g>
                    );
                  })}
                </g>
              </>
            )}

            {/* REALM 5 (ARRAY CATACOMBS): Interlocking Monolith Vault Bracket-Chains */}
            {isArrayCatacombs && (
              <>
                <g
                  className="realm-chain-idle-a"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurA}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 0.9).toFixed(2)}s`,
                  }}
                >
                  {[46, 130].map((hy) => (
                    <g key={hy}>
                      {Array.from({ length: 11 }, (_, i) => {
                        const x = -4 + i * 31;
                        return (
                          <g key={i}>
                            <rect
                              x={x}
                              y={hy - 4.5}
                              width="24"
                              height="9"
                              fill="#14061d"
                              fillOpacity="0.65"
                              stroke="#1f092b"
                              strokeWidth="3.5"
                            />
                            <rect
                              x={x}
                              y={hy - 4.5}
                              width="24"
                              height="9"
                              fill="none"
                              stroke={mysteryProfile.chainPrimary}
                              strokeWidth="1.7"
                              strokeOpacity="0.86"
                            />
                            <line
                              x1={x + 12}
                              y1={hy - 7}
                              x2={x + 12}
                              y2={hy + 7}
                              stroke={mysteryProfile.chainSecondary}
                              strokeWidth="1.2"
                              strokeOpacity="0.65"
                            />
                          </g>
                        );
                      })}
                    </g>
                  ))}
                </g>
                <g
                  className="realm-chain-idle-b"
                  style={{
                    animationDuration: `${mysteryProfile.chainDurB}s`,
                    animationDelay: `${-(mysteryProfile.phaseOffset + 5.1).toFixed(2)}s`,
                  }}
                >
                  {Array.from({ length: 10 }, (_, i) => {
                    const x = 10 + i * 32;
                    const y1 = 4 + i * 17;
                    const y2 = 172 - i * 17;
                    return (
                      <g key={i}>
                        <rect
                          x={x}
                          y={y1}
                          width="20"
                          height="8"
                          fill="none"
                          stroke="#1a061c"
                          strokeWidth="4.2"
                          transform={`rotate(30 ${x + 10} ${y1 + 4})`}
                        />
                        <rect
                          x={x}
                          y={y1}
                          width="20"
                          height="8"
                          fill="none"
                          stroke={mysteryProfile.chainSecondary}
                          strokeWidth="1.6"
                          strokeOpacity="0.78"
                          transform={`rotate(30 ${x + 10} ${y1 + 4})`}
                        />
                        <rect
                          x={x}
                          y={y2}
                          width="20"
                          height="8"
                          fill="none"
                          stroke="#1a061c"
                          strokeWidth="4.2"
                          transform={`rotate(-30 ${x + 10} ${y2 + 4})`}
                        />
                        <rect
                          x={x}
                          y={y2}
                          width="20"
                          height="8"
                          fill="none"
                          stroke={mysteryProfile.chainPrimary}
                          strokeWidth="1.6"
                          strokeOpacity="0.78"
                          transform={`rotate(-30 ${x + 10} ${y2 + 4})`}
                        />
                      </g>
                    );
                  })}
                </g>
              </>
            )}

            {/* Arcane Code Incantation Glyphs Woven Onto the Chains (Individually Idle & Unsynced) */}
            {[
              { x: 46, y: 38, rot: isLogicGate ? 0 : 24, glyph: incantation.glyphs[0], dur: 4.3 },
              { x: 274, y: 38, rot: isLogicGate ? 0 : -24, glyph: incantation.glyphs[1], dur: 5.7 },
              { x: 94, y: 68, rot: isLoopingLabyrinth ? -14 : 24, glyph: incantation.glyphs[2], dur: 4.9 },
              { x: 226, y: 68, rot: isLoopingLabyrinth ? 14 : -24, glyph: incantation.glyphs[3], dur: 6.1 },
              { x: 64, y: 138, rot: isArrayCatacombs ? 0 : -24, glyph: incantation.glyphs[4], dur: 5.2 },
              { x: 256, y: 138, rot: isArrayCatacombs ? 0 : 24, glyph: incantation.glyphs[5], dur: 4.6 },
            ].map((node, idx) => (
              <g
                key={idx}
                transform={`translate(${node.x}, ${node.y}) rotate(${node.rot})`}
                className="realm-incantation-glow"
                style={{
                  animationDuration: `${node.dur}s`,
                  animationDelay: `${-(mysteryProfile.phaseOffset * 1.3 + idx * 1.17).toFixed(2)}s`,
                }}
                filter={`url(#rune-glow-${topicId})`}
              >
                <rect
                  x="-22"
                  y="-9"
                  width="44"
                  height="17"
                  rx={isLoopingLabyrinth ? 8 : isSyntaxValley ? 0 : 2}
                  fill="#10051c"
                  fillOpacity="0.9"
                  stroke={mysteryProfile.runeBorder}
                  strokeWidth="1.15"
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#f3e8ff"
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="bold"
                  letterSpacing="0.5"
                >
                  {node.glyph}
                </text>
              </g>
            ))}
          </svg>
        </div>
      )}

      {/* Iron Chains Overlay when Locked */}
      {isLocked && (
        <svg
          viewBox="0 0 320 176"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
        >
          {Array.from({ length: 12 }, (_, i) => {
            const x1 = -6 + i * 30;
            const y1 = -6 + i * 16.5;
            const y2 = 178 - i * 16.5;
            return (
              <g key={i}>
                <rect
                  x={x1}
                  y={y1}
                  width="24"
                  height="10"
                  rx="5"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="3.5"
                  transform={`rotate(29 ${x1 + 12} ${y1 + 5})`}
                />
                <rect
                  x={x1}
                  y={y2}
                  width="24"
                  height="10"
                  rx="5"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="3.5"
                  transform={`rotate(-29 ${x1 + 12} ${y2 + 5})`}
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* Subtle Bottom Vignette so Card Border & Tags Stay Crisp */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/20" />
    </div>
  );
}
