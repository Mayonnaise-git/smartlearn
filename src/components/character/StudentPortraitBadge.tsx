'use client';

import React, { useMemo } from 'react';
import {
  PixelCharacter,
  type CharacterConfig,
  type EyeColor,
  type FemaleHairStyle,
  type HairColor,
  type MaleHairStyle,
  type SkinTone,
} from '@/components/character/PixelCharacter';

const SKIN_TONES: SkinTone[] = ['light', 'medium_light', 'medium', 'tan', 'dark'];
const HAIR_COLORS: HairColor[] = ['black', 'dark_brown', 'brown', 'auburn', 'blonde', 'gray'];
const MALE_STYLES: MaleHairStyle[] = ['short', 'swept', 'spiky', 'curly', 'wavy'];
const FEMALE_STYLES: FemaleHairStyle[] = ['bob', 'long', 'ponytail', 'braids', 'pixie'];
const EYE_COLORS: EyeColor[] = ['dark', 'brown', 'amber', 'emerald', 'blue'];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function resolveStudentCharacterConfig(
  avatarUrl?: string | null,
  seedKey = 'student'
): CharacterConfig {
  if (avatarUrl?.startsWith('character:')) {
    try {
      const parsed = JSON.parse(avatarUrl.replace('character:', ''));
      if (parsed && typeof parsed === 'object' && parsed.gender) {
        return parsed as CharacterConfig;
      }
    } catch {
      // fall through to deterministic portrait
    }
  }

  const h = hashSeed(seedKey);
  const gender = h % 2 === 0 ? 'male' : 'female';
  const styles = gender === 'male' ? MALE_STYLES : FEMALE_STYLES;
  return {
    gender,
    skinTone: SKIN_TONES[(h >>> 3) % SKIN_TONES.length],
    hairColor: HAIR_COLORS[(h >>> 7) % HAIR_COLORS.length],
    hairStyle: styles[(h >>> 11) % styles.length],
    eyeColor: EYE_COLORS[(h >>> 15) % EYE_COLORS.length],
    expression: 'classic',
  };
}

interface StudentPortraitBadgeProps {
  avatarUrl?: string | null;
  seedKey: string;
  sizeClass?: string;
  borderClass?: string;
}

/**
 * Compact 16-bit PLMUN student portrait badge over the mini retro backdrop.
 * Uses the student's real saved CharacterConfig when available, or a deterministic
 * 16-bit PLMUN student appearance seeded from their student ID / name.
 */
export function StudentPortraitBadge({
  avatarUrl,
  seedKey,
  sizeClass = 'w-10 h-10',
  borderClass = 'border border-amber-500/60',
}: StudentPortraitBadgeProps) {
  const config = useMemo(
    () => resolveStudentCharacterConfig(avatarUrl, seedKey),
    [avatarUrl, seedKey]
  );

  return (
    <div
      className={`relative ${sizeClass} ${borderClass} shrink-0 overflow-hidden rounded-sm bg-[#1b3654]`}
      style={{ boxShadow: 'inset 0 0 0 1px rgba(251,191,36,0.35)' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/character/wardrobe-plmun-bg.webp?v=2"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        style={{ imageRendering: 'pixelated' }}
      />
      <div className="relative z-10 h-full w-full pt-0.5">
        <PixelCharacter config={config} variant="portrait" />
      </div>
    </div>
  );
}
