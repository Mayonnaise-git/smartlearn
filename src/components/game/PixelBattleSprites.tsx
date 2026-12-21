'use client';

import React from 'react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';

/**
 * High-resolution 2D anime-inspired pixel-art sprites, VFX bursts, and layered
 * environment backdrops for SmartLearn side-view RPG battles.
 * All art uses crispEdges pixel clusters with dark pixel outlines and 3-tone shading
 * to match the student's 32x58 PixelCharacter avatar density.
 */

/**
 * Sleek 24x24 Pixel-Art Arcane Syntax Blade — EXACT two-pass render so the dark
 * 1px outline NEVER overwrites the gleaming silver-white & cyan rune blade!
 */
export function PixelArcaneBlade({ className = '' }: { className?: string }) {
  const bladeSteps = Array.from({ length: 13 }, (_, i) => ({
    bx: 8 + i,
    by: 14 - i,
    isRune: i % 3 === 1,
  }));

  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className={className}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* PASS 1: Crisp 1px Dark Outline around hilt, crossguard, and full blade */}
      <g fill="#0e0a14">
        <rect x="2" y="19" width="4" height="4" />
        <rect x="4" y="17" width="4" height="4" />
        <rect x="4" y="13" width="4" height="4" />
        <rect x="7" y="16" width="4" height="4" />
        {bladeSteps.map(({ bx, by }, idx) => (
          <rect key={`out-${idx}`} x={bx - 1} y={by - 1} width="4" height="4" />
        ))}
      </g>

      {/* PASS 2: Hilt, Gold Crossguard & Gleaming Silver-White / Cyan Rune Blade */}
      <g>
        <rect x="3" y="20" width="2" height="2" fill="#78350f" />
        <rect x="5" y="18" width="2" height="2" fill="#92400e" />
        <rect x="5" y="14" width="2" height="2" fill="#fbbf24" />
        <rect x="6" y="15" width="2" height="2" fill="#fef08a" />
        <rect x="7" y="16" width="2" height="2" fill="#fbbf24" />
        <rect x="8" y="17" width="2" height="2" fill="#d97706" />
        {bladeSteps.map(({ bx, by, isRune }, idx) => (
          <g key={`bld-${idx}`}>
            <rect x={bx + 1} y={by + 1} width="1" height="1" fill="#64748b" />
            <rect x={bx} y={by} width="2" height="2" fill="#f8fafc" />
            {isRune && <rect x={bx} y={by} width="1" height="1" fill="#38bdf8" />}
          </g>
        ))}
        <rect x="20" y="2" width="2" height="2" fill="#ffffff" />
      </g>
    </svg>
  );
}

/** Layered Pixel-Art Combat & NPC Helper VFX (positioned directly on the target!) */
export function PixelSlashVfx({
  variant = 'attack',
}: {
  variant?: 'attack' | 'heal' | 'give_item' | 'pick_up' | 'hurt' | 'monster_claw' | 'monster_slam' | 'monster_blitz';
}) {
  if (variant === 'heal') {
    return (
      <svg
        viewBox="0 0 36 36"
        shapeRendering="crispEdges"
        className="pixel-slash-arc h-20 w-20"
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        {/* Rising Emerald Healing Crosses & Golden Aura */}
        <rect x="16" y="4" width="4" height="12" fill="#4ade80" />
        <rect x="12" y="8" width="12" height="4" fill="#4ade80" />
        <rect x="17" y="9" width="2" height="2" fill="#ffffff" />
        <rect x="6" y="18" width="2" height="6" fill="#fde047" />
        <rect x="4" y="20" width="6" height="2" fill="#fde047" />
        <rect x="28" y="16" width="2" height="6" fill="#86efac" />
        <rect x="26" y="18" width="6" height="2" fill="#86efac" />
        <rect x="10" y="28" width="16" height="2" fill="#4ade80" opacity="0.85" />
      </svg>
    );
  }

  if (variant === 'give_item') {
    return (
      <svg
        viewBox="0 0 36 36"
        shapeRendering="crispEdges"
        className="pixel-slash-arc h-20 w-20"
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        {/* Glowing Pixel Scroll / Supply Parcel Handed Over */}
        <rect x="10" y="12" width="16" height="12" fill="#0f0c18" />
        <rect x="11" y="13" width="14" height="10" fill="#fde68a" />
        <rect x="11" y="17" width="14" height="2" fill="#ef4444" />
        <rect x="17" y="13" width="2" height="10" fill="#ef4444" />
        <rect x="16" y="16" width="4" height="4" fill="#facc15" />
        {/* Sparkles */}
        <rect x="7" y="7" width="2" height="4" fill="#fef08a" />
        <rect x="6" y="8" width="4" height="2" fill="#fef08a" />
        <rect x="27" y="8" width="2" height="4" fill="#38bdf8" />
        <rect x="26" y="9" width="4" height="2" fill="#38bdf8" />
      </svg>
    );
  }

  if (variant === 'pick_up') {
    return (
      <svg
        viewBox="0 0 36 36"
        shapeRendering="crispEdges"
        className="pixel-slash-arc h-20 w-20"
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        {/* Pixel Wooden Supply Crate Lifted Together + Joy Sparkles */}
        <rect x="10" y="14" width="16" height="14" fill="#1c0f07" />
        <rect x="11" y="15" width="14" height="12" fill="#b45309" />
        <rect x="12" y="16" width="12" height="10" fill="#d97706" />
        <rect x="11" y="20" width="14" height="2" fill="#78350f" />
        <rect x="17" y="15" width="2" height="12" fill="#78350f" />
        <rect x="16" y="6" width="4" height="4" fill="#fde047" />
        <rect x="10" y="9" width="2" height="2" fill="#4ade80" />
        <rect x="24" y="9" width="2" height="2" fill="#4ade80" />
      </svg>
    );
  }

  if (variant === 'monster_claw') {
    return (
      <svg
        viewBox="0 0 36 36"
        shapeRendering="crispEdges"
        className="pixel-slash-arc h-20 w-20"
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        {/* 3 Parallel Jagged Crimson Claw Marks */}
        <rect x="6" y="6" width="4" height="4" fill="#f43f5e" />
        <rect x="10" y="10" width="4" height="4" fill="#fb7185" />
        <rect x="14" y="14" width="4" height="4" fill="#ffffff" />
        <rect x="18" y="18" width="4" height="4" fill="#f43f5e" />
        <rect x="14" y="4" width="4" height="4" fill="#be123c" />
        <rect x="18" y="8" width="4" height="4" fill="#f43f5e" />
        <rect x="22" y="12" width="4" height="4" fill="#fda4af" />
        <rect x="26" y="16" width="4" height="4" fill="#be123c" />
        <rect x="4" y="16" width="4" height="4" fill="#be123c" />
        <rect x="8" y="20" width="4" height="4" fill="#f43f5e" />
        <rect x="12" y="24" width="4" height="4" fill="#fda4af" />
      </svg>
    );
  }

  if (variant === 'monster_slam') {
    return (
      <svg
        viewBox="0 0 36 36"
        shapeRendering="crispEdges"
        className="pixel-slash-arc h-20 w-20"
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        {/* Ground-Shaking Crimson Shockwave Impact */}
        <rect x="4" y="24" width="28" height="4" fill="#be123c" />
        <rect x="8" y="20" width="20" height="4" fill="#f43f5e" />
        <rect x="12" y="14" width="12" height="6" fill="#fda4af" />
        <rect x="15" y="16" width="6" height="4" fill="#ffffff" />
        <rect x="6" y="14" width="3" height="3" fill="#f59e0b" />
        <rect x="27" y="14" width="3" height="3" fill="#f59e0b" />
      </svg>
    );
  }

  if (variant === 'monster_blitz' || variant === 'hurt') {
    return (
      <svg
        viewBox="0 0 36 36"
        shapeRendering="crispEdges"
        className="pixel-slash-arc h-20 w-20"
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        {/* High-Speed Crimson & Violet Charge Burst */}
        <rect x="15" y="4" width="6" height="28" fill="#f43f5e" />
        <rect x="4" y="15" width="28" height="6" fill="#a855f7" />
        <rect x="12" y="12" width="12" height="12" fill="#fda4af" />
        <rect x="15" y="15" width="6" height="6" fill="#ffffff" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 40 40"
      shapeRendering="crispEdges"
      className="pixel-slash-arc h-24 w-24"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Multi-layered Cyan + Gold Pixel Crescent Slash right across enemy */}
      <rect x="28" y="4" width="6" height="4" fill="#0284c7" />
      <rect x="24" y="8" width="6" height="4" fill="#38bdf8" />
      <rect x="20" y="12" width="6" height="4" fill="#38bdf8" />
      <rect x="15" y="16" width="7" height="4" fill="#38bdf8" />
      <rect x="10" y="20" width="7" height="4" fill="#0284c7" />
      <rect x="5" y="25" width="6" height="4" fill="#0369a1" />
      {/* Secondary counter-slash streak */}
      <rect x="8" y="8" width="4" height="4" fill="#fef08a" />
      <rect x="14" y="14" width="4" height="4" fill="#ffffff" />
      <rect x="22" y="22" width="4" height="4" fill="#fef08a" />
      <rect x="28" y="28" width="4" height="4" fill="#38bdf8" />
      {/* White-hot core sparks */}
      <rect x="26" y="10" width="3" height="3" fill="#ffffff" />
      <rect x="18" y="16" width="4" height="3" fill="#ffffff" />
      <rect x="11" y="22" width="3" height="2" fill="#e0f2fe" />
      <rect x="30" y="18" width="2" height="2" fill="#fef08a" />
      <rect x="12" y="6" width="2" height="2" fill="#7dd3fc" />
    </svg>
  );
}

/**
 * High-Craft Anime Pixel-Art Enemy & NPC Sprites (Dark pixel outlines + 3-tone shading):
 * - NPC Villager Scholar (28x38 grid -> grounded human height)
 * - Easy: Forest Slime (24x20 grid -> compact knee-high ooze)
 * - Intermediate: Horned River Troll (34x36 grid -> towering brute)
 * - Advanced: Mist-Wraith Stalker (40x44 grid -> huge terrifying skeletal shadow phantom)
 */
export type NpcMood = 'neutral' | 'happy' | 'mad' | 'disappointed' | 'sad' | 'scared';

export function AnimePixelSprite({
  kind,
  tier,
  hitFlash,
  npcMood = 'neutral',
  scared = false,
}: {
  kind: 'monster' | 'npc';
  tier: GameDifficultyTier;
  hitFlash: boolean;
  npcMood?: NpcMood;
  scared?: boolean;
}) {
  const effectiveNpcMood: NpcMood = scared ? 'scared' : npcMood;
  if (kind === 'npc') {
    /* High-craft Anime Pixel-Art Settlement Scholar / Villager with Expressive Moods & Warm Lantern */
    return (
      <svg
        viewBox="0 0 28 38"
        shapeRendering="crispEdges"
        className={`h-24 w-20 pixel-idle-breathe ${hitFlash ? 'scale-105' : ''}`}
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        {/* Ground Shadow */}
        <rect x="5" y="36" width="16" height="2" fill="#000000" opacity="0.45" />
        {/* Mood Icon Accent above/beside head */}
        {effectiveNpcMood === 'mad' && (
          <>
            {/* Classic anime red anger vein mark */}
            <rect x="21" y="3" width="1" height="4" fill="#ef4444" />
            <rect x="20" y="4" width="3" height="1" fill="#ef4444" />
            <rect x="22" y="2" width="1" height="1" fill="#fca5a5" />
          </>
        )}
        {effectiveNpcMood === 'disappointed' && (
          <>
            {/* Dark gloom/sigh lines */}
            <rect x="2" y="4" width="1" height="4" fill="#60a5fa" opacity="0.85" />
            <rect x="4" y="3" width="1" height="5" fill="#3b82f6" opacity="0.85" />
          </>
        )}
        {effectiveNpcMood === 'sad' && (
          <>
            {/* Little blue raindrop / sweat accent */}
            <rect x="21" y="4" width="2" height="3" fill="#38bdf8" />
            <rect x="21" y="3" width="1" height="1" fill="#bae6fd" />
          </>
        )}
        {effectiveNpcMood === 'scared' && (
          <>
            {/* Terrified yellow ! alert + sweat drops */}
            <rect x="2" y="2" width="2" height="4" fill="#facc15" />
            <rect x="2" y="7" width="2" height="1" fill="#facc15" />
            <rect x="21" y="3" width="2" height="3" fill="#38bdf8" />
          </>
        )}
        {effectiveNpcMood === 'happy' && (
          <>
            {/* Joyful golden sparkles */}
            <rect x="2" y="5" width="1" height="3" fill="#fde047" />
            <rect x="1" y="6" width="3" height="1" fill="#fde047" />
            <rect x="22" y="4" width="1" height="3" fill="#fde047" />
            <rect x="21" y="5" width="3" height="1" fill="#fde047" />
          </>
        )}
        {/* Dark Outline Silhouette */}
        <rect x="8" y="2" width="10" height="2" fill="#0f0c18" />
        <rect x="6" y="4" width="14" height="8" fill="#0f0c18" />
        <rect x="5" y="12" width="16" height="17" fill="#0f0c18" />
        <rect x="7" y="29" width="12" height="7" fill="#0f0c18" />
        {/* Layered Anime Hood / Hair */}
        <rect x="9" y="3" width="8" height="2" fill="#1e3a8a" />
        <rect x="7" y="5" width="12" height="3" fill="#2563eb" />
        <rect x="8" y="5" width="4" height="1" fill="#60a5fa" />
        {/* Side hair bangs */}
        <rect x="7" y="8" width="2" height="5" fill="#7c2d12" />
        <rect x="17" y="8" width="2" height="5" fill="#7c2d12" />
        {/* Anime Face with shading & mood-reactive expression */}
        <rect x="9" y="8" width="8" height="6" fill="#fde68a" />
        <rect x="9" y="8" width="8" height="1" fill="#f5c678" />
        {effectiveNpcMood === 'happy' ? (
          <>
            {/* Happy closed-arc smiling eyes */}
            <rect x="10" y="10" width="2" height="1" fill="#1e293b" />
            <rect x="9" y="11" width="1" height="1" fill="#1e293b" />
            <rect x="14" y="10" width="2" height="1" fill="#1e293b" />
            <rect x="16" y="11" width="1" height="1" fill="#1e293b" />
            {/* Bright happy blush & wide smile */}
            <rect x="9" y="12" width="2" height="1" fill="#fb7185" />
            <rect x="15" y="12" width="2" height="1" fill="#fb7185" />
            <rect x="11" y="12" width="4" height="1" fill="#9a3412" />
            <rect x="12" y="13" width="2" height="1" fill="#f43f5e" />
          </>
        ) : effectiveNpcMood === 'mad' ? (
          <>
            {/* Furrowed angry brows */}
            <rect x="10" y="9" width="2" height="1" fill="#7f1d1d" />
            <rect x="12" y="10" width="1" height="1" fill="#7f1d1d" />
            <rect x="14" y="9" width="2" height="1" fill="#7f1d1d" />
            <rect x="13" y="10" width="1" height="1" fill="#7f1d1d" />
            {/* Sharp glaring eyes */}
            <rect x="10" y="10" width="2" height="2" fill="#1e293b" />
            <rect x="14" y="10" width="2" height="2" fill="#1e293b" />
            {/* Flushed angry cheeks & frowning mouth */}
            <rect x="9" y="12" width="1" height="1" fill="#ef4444" />
            <rect x="16" y="12" width="1" height="1" fill="#ef4444" />
            <rect x="11" y="13" width="4" height="1" fill="#7f1d1d" />
            <rect x="12" y="12" width="2" height="1" fill="#991b1b" />
          </>
        ) : effectiveNpcMood === 'disappointed' ? (
          <>
            {/* Heavy flat half-lidded brows */}
            <rect x="10" y="10" width="2" height="1" fill="#1e293b" />
            <rect x="14" y="10" width="2" height="1" fill="#1e293b" />
            <rect x="10" y="11" width="2" height="1" fill="#475569" />
            <rect x="14" y="11" width="2" height="1" fill="#475569" />
            {/* Flat unimpressed frown */}
            <rect x="11" y="13" width="4" height="1" fill="#78350f" />
          </>
        ) : effectiveNpcMood === 'sad' ? (
          <>
            {/* Worried upturned sad brows */}
            <rect x="10" y="9" width="1" height="1" fill="#334155" />
            <rect x="15" y="9" width="1" height="1" fill="#334155" />
            {/* Watery eyes with cyan pixel tears */}
            <rect x="10" y="10" width="2" height="2" fill="#1e293b" />
            <rect x="10" y="10" width="1" height="1" fill="#bae6fd" />
            <rect x="14" y="10" width="2" height="2" fill="#1e293b" />
            <rect x="14" y="10" width="1" height="1" fill="#bae6fd" />
            {/* Falling cyan teardrops */}
            <rect x="10" y="12" width="1" height="2" fill="#38bdf8" />
            <rect x="15" y="12" width="1" height="2" fill="#38bdf8" />
            {/* Sad downturned mouth */}
            <rect x="12" y="12" width="2" height="1" fill="#78350f" />
            <rect x="11" y="13" width="1" height="1" fill="#78350f" />
            <rect x="14" y="13" width="1" height="1" fill="#78350f" />
          </>
        ) : effectiveNpcMood === 'scared' ? (
          <>
            {/* Wide terrified white eyes + tiny pupils + screaming mouth */}
            <rect x="9" y="9" width="3" height="3" fill="#ffffff" />
            <rect x="10" y="10" width="1" height="1" fill="#0f0c18" />
            <rect x="14" y="9" width="3" height="3" fill="#ffffff" />
            <rect x="15" y="10" width="1" height="1" fill="#0f0c18" />
            <rect x="11" y="12" width="4" height="2" fill="#7f1d1d" />
            <rect x="12" y="12" width="2" height="1" fill="#fca5a5" />
          </>
        ) : (
          <>
            {/* Expressive neutral anime eyes */}
            <rect x="10" y="10" width="2" height="2" fill="#1e293b" />
            <rect x="10" y="10" width="1" height="1" fill="#ffffff" />
            <rect x="14" y="10" width="2" height="2" fill="#1e293b" />
            <rect x="14" y="10" width="1" height="1" fill="#ffffff" />
            {/* Cheek blush & gentle smile */}
            <rect x="9" y="12" width="1" height="1" fill="#fda4af" />
            <rect x="16" y="12" width="1" height="1" fill="#fda4af" />
            <rect x="12" y="13" width="2" height="1" fill="#b45309" />
          </>
        )}
        {/* Golden Scarf */}
        <rect x="7" y="14" width="12" height="2" fill="#f59e0b" />
        <rect x="8" y="14" width="5" height="1" fill="#fde047" />
        <rect x="15" y="16" width="3" height="4" fill="#d97706" />
        {/* Layered Cobalt Traveler Tunic */}
        <rect x="7" y="16" width="12" height="12" fill="#1d4ed8" />
        <rect x="8" y="16" width="4" height="11" fill="#3b82f6" />
        <rect x="15" y="16" width="4" height="11" fill="#1e3a8a" />
        {/* Belt & Satchel */}
        <rect x="7" y="23" width="12" height="2" fill="#451a03" />
        <rect x="12" y="23" width="2" height="2" fill="#fbbf24" />
        {/* Boots */}
        <rect x="8" y="29" width="4" height="6" fill="#451a03" />
        <rect x="14" y="29" width="4" height="6" fill="#451a03" />
        <rect x="8" y="29" width="2" height="4" fill="#78350f" />
        {/* Warm Glowing Pixel Lantern */}
        <rect x="20" y="16" width="6" height="9" fill="#0f0c18" />
        <rect x="21" y="17" width="4" height="1" fill="#b45309" />
        <rect x="21" y="18" width="4" height="5" fill="#fde047" />
        <rect x="22" y="19" width="2" height="3" fill="#ffffff" />
        <rect x="21" y="23" width="4" height="1" fill="#b45309" />
      </svg>
    );
  }

  if (tier === 'easy') {
    /* High-craft 24x20 Pixel-Art Emerald Forest Slime (knee-high) */
    return (
      <svg
        viewBox="0 0 24 20"
        shapeRendering="crispEdges"
        className={`h-16 w-20 ${hitFlash ? 'pixel-hit-anim' : 'pixel-idle-breathe'}`}
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        <rect x="3" y="18" width="18" height="2" fill="#000000" opacity="0.45" />
        {/* Crisp dark pixel outline */}
        <rect x="7" y="3" width="10" height="2" fill="#052e16" />
        <rect x="4" y="5" width="16" height="3" fill="#052e16" />
        <rect x="2" y="8" width="20" height="8" fill="#052e16" />
        <rect x="4" y="16" width="16" height="2" fill="#052e16" />
        {/* 3-Tone Translucent Emerald Body */}
        <rect x="7" y="4" width="10" height="2" fill="#4ade80" />
        <rect x="5" y="6" width="14" height="3" fill="#22c55e" />
        <rect x="3" y="9" width="18" height="6" fill="#22c55e" />
        <rect x="4" y="14" width="16" height="3" fill="#15803d" />
        <rect x="6" y="16" width="12" height="1" fill="#166534" />
        {/* Glossy Pixel Highlight Clusters */}
        <rect x="6" y="5" width="4" height="2" fill="#bbf7d0" />
        <rect x="5" y="7" width="2" height="2" fill="#dcfce7" />
        {/* Glowing Inner Mana Core */}
        <rect x="11" y="9" width="3" height="3" fill="#86efac" opacity="0.7" />
        {/* Expressive Anime Slime Eyes (or terrified fear eyes when fleeing Abomination!) */}
        {scared ? (
          <>
            <rect x="5" y="9" width="4" height="4" fill="#ffffff" />
            <rect x="7" y="10" width="1" height="1" fill="#052e16" />
            <rect x="15" y="9" width="4" height="4" fill="#ffffff" />
            <rect x="16" y="10" width="1" height="1" fill="#052e16" />
            <rect x="10" y="13" width="4" height="3" fill="#052e16" />
            <rect x="20" y="3" width="2" height="3" fill="#38bdf8" />
            <rect x="2" y="2" width="2" height="4" fill="#facc15" />
          </>
        ) : (
          <>
            <rect x="6" y="10" width="3" height="3" fill="#052e16" />
            <rect x="6" y="10" width="1" height="1" fill="#ffffff" />
            <rect x="15" y="10" width="3" height="3" fill="#052e16" />
            <rect x="15" y="10" width="1" height="1" fill="#ffffff" />
            {/* Cute Cheek Blushes & Mouth */}
            <rect x="4" y="12" width="2" height="1" fill="#86efac" />
            <rect x="18" y="12" width="2" height="1" fill="#86efac" />
            <rect x="10" y="13" width="4" height="1" fill="#052e16" />
          </>
        )}
      </svg>
    );
  }

  if (tier === 'intermediate') {
    /* High-craft 34x36 Pixel-Art Horned River Troll (towering brute) */
    return (
      <svg
        viewBox="0 0 34 36"
        shapeRendering="crispEdges"
        className={`h-28 w-28 ${hitFlash ? 'pixel-hit-anim' : 'pixel-idle-breathe'}`}
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        <rect x="4" y="34" width="24" height="2" fill="#000000" opacity="0.55" />
        {/* Dark Outline Silhouette */}
        <rect x="9" y="5" width="14" height="10" fill="#0c1408" />
        <rect x="4" y="13" width="24" height="14" fill="#0c1408" />
        <rect x="6" y="26" width="8" height="9" fill="#0c1408" />
        <rect x="18" y="26" width="8" height="9" fill="#0c1408" />
        {/* Curved Multi-Tone Ivory Horns */}
        <rect x="4" y="2" width="3" height="5" fill="#0c1408" />
        <rect x="5" y="3" width="2" height="3" fill="#fef3c7" />
        <rect x="6" y="6" width="4" height="3" fill="#fde68a" />
        <rect x="25" y="2" width="3" height="5" fill="#0c1408" />
        <rect x="25" y="3" width="2" height="3" fill="#fef3c7" />
        <rect x="22" y="6" width="4" height="3" fill="#fde68a" />
        {/* Head & Fierce Brow */}
        <rect x="10" y="6" width="12" height="8" fill="#4d7c0f" />
        <rect x="11" y="6" width="6" height="3" fill="#65a30d" />
        <rect x="10" y="9" width="12" height="2" fill="#365314" />
        {/* Glowing Amber Eyes (or wide terrified white eyes when fleeing Abomination!) */}
        {scared ? (
          <>
            <rect x="10" y="9" width="4" height="3" fill="#ffffff" />
            <rect x="12" y="10" width="1" height="1" fill="#0c1408" />
            <rect x="18" y="9" width="4" height="3" fill="#ffffff" />
            <rect x="19" y="10" width="1" height="1" fill="#0c1408" />
            <rect x="13" y="12" width="6" height="3" fill="#7f1d1d" />
            <rect x="2" y="2" width="2" height="4" fill="#facc15" />
            <rect x="29" y="3" width="2" height="3" fill="#38bdf8" />
          </>
        ) : (
          <>
            <rect x="11" y="10" width="3" height="2" fill="#f59e0b" />
            <rect x="12" y="10" width="1" height="1" fill="#fef9c3" />
            <rect x="18" y="10" width="3" height="2" fill="#f59e0b" />
            <rect x="19" y="10" width="1" height="1" fill="#fef9c3" />
          </>
        )}
        {/* Tusks */}
        <rect x="11" y="13" width="2" height="2" fill="#fef9c3" />
        <rect x="19" y="13" width="2" height="2" fill="#fef9c3" />
        {/* Armored Broad Torso & Leather Pauldrons */}
        <rect x="5" y="14" width="22" height="12" fill="#3f6212" />
        <rect x="7" y="15" width="10" height="9" fill="#4d7c0f" />
        <rect x="5" y="14" width="6" height="5" fill="#78350f" />
        <rect x="6" y="15" width="3" height="2" fill="#b45309" />
        <rect x="21" y="14" width="6" height="5" fill="#78350f" />
        {/* Heavy Belt */}
        <rect x="6" y="23" width="20" height="3" fill="#451a03" />
        <rect x="14" y="23" width="4" height="3" fill="#fbbf24" />
        {/* Legs */}
        <rect x="7" y="27" width="6" height="7" fill="#365314" />
        <rect x="19" y="27" width="6" height="7" fill="#365314" />
        {/* Massive Rune-Etched Stone Club */}
        <rect x="26" y="6" width="7" height="16" fill="#0c1408" />
        <rect x="27" y="7" width="5" height="12" fill="#57534e" />
        <rect x="28" y="8" width="2" height="9" fill="#a8a29e" />
        <rect x="29" y="11" width="2" height="2" fill="#38bdf8" />
        <rect x="28" y="20" width="3" height="6" fill="#78350f" />
      </svg>
    );
  }

  /* ADVANCED: Huge 40x44 Terrifying Skeletal Mist-Wraith Stalker (Boss Scale!) */
  return (
    <svg
      viewBox="0 0 40 44"
      shapeRendering="crispEdges"
      className={`h-36 w-36 drop-shadow-[0_0_18px_rgba(244,63,94,0.55)] ${
        hitFlash ? 'pixel-hit-anim' : 'pixel-idle-float'
      }`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Abyssal Shadow Pool */}
      <rect x="8" y="41" width="24" height="3" fill="#2a0410" opacity="0.75" />

      {/* Jagged Shadow-Crown Horns */}
      <rect x="12" y="1" width="2" height="5" fill="#4c0519" />
      {scared && (
        <>
          <rect x="4" y="3" width="2" height="5" fill="#facc15" />
          <rect x="4" y="9" width="2" height="2" fill="#facc15" />
          <rect x="33" y="4" width="2" height="4" fill="#38bdf8" />
        </>
      )}
      <rect x="13" y="2" width="1" height="3" fill="#f43f5e" />
      <rect x="26" y="1" width="2" height="5" fill="#4c0519" />
      <rect x="26" y="2" width="1" height="3" fill="#f43f5e" />

      {/* Gaunt Hollow Skull-Shroud Head */}
      <rect x="13" y="5" width="14" height="10" fill="#050308" />
      <rect x="15" y="6" width="10" height="8" fill="#180814" />
      {/* Piercing Slanted Crimson Anime Predator Eyes */}
      <rect x="15" y="8" width="4" height="2" fill="#f43f5e" />
      <rect x="16" y="8" width="2" height="1" fill="#ffffff" />
      <rect x="21" y="8" width="4" height="2" fill="#f43f5e" />
      <rect x="22" y="8" width="2" height="1" fill="#ffffff" />
      {/* Exposed Skeletal Jaw & Fangs */}
      <rect x="16" y="12" width="8" height="2" fill="#09040a" />
      <rect x="17" y="12" width="1" height="2" fill="#e2e8f0" />
      <rect x="19" y="12" width="2" height="1" fill="#cbd5e1" />
      <rect x="22" y="12" width="1" height="2" fill="#e2e8f0" />

      {/* Massive Jagged Shoulders & Abyssal Mantle */}
      <rect x="7" y="15" width="26" height="5" fill="#050308" />
      <rect x="8" y="16" width="24" height="4" fill="#1f081a" />
      <rect x="6" y="17" width="3" height="6" fill="#3b0724" />
      <rect x="31" y="17" width="3" height="6" fill="#3b0724" />

      {/* Torso Void + Glowing Exposed Spectral Ribcage */}
      <rect x="10" y="20" width="20" height="13" fill="#09040d" />
      <rect x="12" y="20" width="16" height="11" fill="#160718" />
      <rect x="14" y="21" width="12" height="1" fill="#f43f5e" />
      <rect x="15" y="24" width="10" height="1" fill="#fb7185" />
      <rect x="16" y="27" width="8" height="1" fill="#f43f5e" />
      <rect x="19" y="20" width="2" height="9" fill="#050308" />
      {/* Glowing Abyssal Core */}
      <rect x="18" y="22" width="4" height="4" fill="#be123c" />
      <rect x="19" y="23" width="2" height="2" fill="#fda4af" />

      {/* Wicked Elongated Scythe-Claws */}
      <rect x="2" y="19" width="5" height="3" fill="#050308" />
      <rect x="1" y="22" width="3" height="6" fill="#4c0519" />
      <rect x="0" y="26" width="3" height="5" fill="#f43f5e" />
      <rect x="2" y="28" width="1" height="3" fill="#ffffff" />

      <rect x="33" y="19" width="5" height="3" fill="#050308" />
      <rect x="36" y="22" width="3" height="6" fill="#4c0519" />
      <rect x="37" y="26" width="3" height="5" fill="#f43f5e" />
      <rect x="37" y="28" width="1" height="3" fill="#ffffff" />

      {/* Shredded Floating Mist Tendrils */}
      <rect x="10" y="33" width="3" height="6" fill="#09040d" />
      <rect x="14" y="33" width="3" height="8" fill="#1f081a" />
      <rect x="19" y="33" width="3" height="7" fill="#3b0724" />
      <rect x="24" y="33" width="3" height="8" fill="#1f081a" />
      <rect x="28" y="33" width="2" height="5" fill="#09040d" />
      <rect x="15" y="40" width="1" height="2" fill="#f43f5e" />
      <rect x="25" y="40" width="1" height="2" fill="#f43f5e" />
    </svg>
  );
}

/**
 * Terrifying Giant Stalking Abomination (Cutscene Scene 1 Pursuer):
 * Massive horned nightmare predator with articulated clawed legs, glowing crimson
 * multi-eyes, exposed bone ribs, gaping fanged jaws, and giant lunging scythe-claws.
 */
export function GiantAbominationSprite() {
  return (
    <svg
      viewBox="0 0 64 56"
      shapeRendering="crispEdges"
      className="h-44 w-52 drop-shadow-[0_0_22px_rgba(244,63,94,0.6)] pixel-stalk-lunge"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Towering Jagged Bone Horns & Spine Ridge */}
      <rect x="12" y="2" width="3" height="9" fill="#3b0722" />
      <rect x="13" y="1" width="2" height="4" fill="#f43f5e" />
      <rect x="22" y="1" width="4" height="10" fill="#1e0614" />
      <rect x="23" y="0" width="2" height="4" fill="#fb7185" />
      <rect x="33" y="3" width="3" height="8" fill="#3b0722" />
      <rect x="42" y="5" width="3" height="6" fill="#4c0519" />

      {/* Hulking Hunched Nightmare Torso & Exposed Ribcage */}
      <rect x="8" y="10" width="34" height="22" fill="#07030a" />
      <rect x="10" y="12" width="30" height="18" fill="#180616" />
      <rect x="14" y="14" width="18" height="14" fill="#2a0922" />
      {/* Glowing Crimson Rib Slits */}
      <rect x="16" y="17" width="10" height="2" fill="#f43f5e" opacity="0.85" />
      <rect x="18" y="21" width="8" height="2" fill="#fb7185" opacity="0.75" />
      <rect x="20" y="25" width="6" height="2" fill="#f43f5e" opacity="0.65" />

      {/* Snarling Forward-Lunging Skull Head */}
      <rect x="32" y="9" width="22" height="16" fill="#07030a" />
      <rect x="34" y="11" width="18" height="12" fill="#1f0719" />
      {/* 5 Glowing Predator Eyes */}
      <rect x="37" y="12" width="3" height="2" fill="#f43f5e" />
      <rect x="38" y="12" width="1" height="1" fill="#ffffff" />
      <rect x="43" y="11" width="4" height="2" fill="#fb7185" />
      <rect x="45" y="11" width="1" height="1" fill="#ffffff" />
      <rect x="47" y="14" width="3" height="2" fill="#f43f5e" />
      <rect x="40" y="15" width="2" height="2" fill="#fda4af" />
      <rect x="35" y="15" width="2" height="1" fill="#f43f5e" />
      {/* Wide Gaping Fanged Jaws */}
      <rect x="36" y="19" width="18" height="6" fill="#040106" />
      <rect x="38" y="19" width="2" height="3" fill="#f8fafc" />
      <rect x="42" y="19" width="2" height="4" fill="#f8fafc" />
      <rect x="46" y="19" width="2" height="3" fill="#f8fafc" />
      <rect x="50" y="19" width="2" height="3" fill="#f8fafc" />
      <rect x="40" y="23" width="2" height="2" fill="#cbd5e1" />
      <rect x="44" y="23" width="2" height="2" fill="#cbd5e1" />
      <rect x="48" y="23" width="2" height="2" fill="#cbd5e1" />

      {/* Massive Lunging Scythe-Claw Forearm */}
      <rect x="38" y="26" width="16" height="6" fill="#07030a" />
      <rect x="40" y="27" width="13" height="4" fill="#2a0922" />
      <rect x="53" y="24" width="8" height="2" fill="#f43f5e" />
      <rect x="55" y="27" width="9" height="2" fill="#fda4af" />
      <rect x="53" y="30" width="7" height="2" fill="#f43f5e" />

      {/* Articulated Stalking Beast Legs & Sharp Clawed Feet (grounded on the road!) */}
      {/* Back-left powerful haunch & foot */}
      <rect x="8" y="32" width="10" height="10" fill="#07030a" />
      <rect x="10" y="33" width="6" height="8" fill="#1b0718" />
      <rect x="5" y="42" width="8" height="10" fill="#07030a" />
      <rect x="7" y="43" width="5" height="8" fill="#2a0922" />
      <rect x="4" y="51" width="12" height="4" fill="#07030a" />
      <rect x="14" y="52" width="3" height="3" fill="#f43f5e" />
      <rect x="11" y="53" width="2" height="2" fill="#fda4af" />

      {/* Front-right lunging leg & clawed foot */}
      <rect x="26" y="32" width="10" height="10" fill="#07030a" />
      <rect x="28" y="33" width="6" height="8" fill="#22081c" />
      <rect x="31" y="42" width="9" height="10" fill="#07030a" />
      <rect x="33" y="43" width="5" height="8" fill="#320b26" />
      <rect x="32" y="51" width="14" height="4" fill="#07030a" />
      <rect x="44" y="52" width="4" height="3" fill="#f43f5e" />
      <rect x="40" y="53" width="3" height="2" fill="#fda4af" />

      {/* Whipping Shadow Tail behind */}
      <rect x="2" y="24" width="6" height="4" fill="#180616" />
      <rect x="0" y="20" width="4" height="6" fill="#3b0722" />
    </svg>
  );
}

/**
 * Environment-Adaptive Layered Pixel-Art Syntax Valley Backdrop:
 * Synced directly to Syntax Valley's iconic Realm Card landmark:
 * - Twin carved rune obelisks with vertical glowing rune slits
 * - Floating arcane crystal hovering over the valley
 * - Carved mossy stone flagstone road & low stone parapet bridge posts
 * - Difficulty-adaptive sky, moon/eclipse, and lighting
 */
export function PixelForestStageBackdrop({
  tier,
  scrolling = false,
  purified = false,
  progressRatio = 0,
}: {
  tier: GameDifficultyTier;
  scrolling?: boolean;
  purified?: boolean;
  progressRatio?: number;
}) {
  const palette = purified
    ? {
        sky1: '#0e4f6e',
        sky2: '#1d7894',
        sky3: '#3ba39c',
        runeGlow: '#fde047',
        moon: '#fef08a',
        moonHole: '#fef08a',
        treeFar: '#166534',
        treeMid: '#15803d',
        obelisk: '#475569',
        obeliskShade: '#334155',
        roadEdge: '#94a3b8',
        roadMain: '#3f525a',
        roadTile: '#5a737d',
        moss: '#4ade80',
      }
    : tier === 'advanced'
      ? {
          sky1: '#140309',
          sky2: '#240713',
          sky3: '#380b1d',
          runeGlow: '#f43f5e',
          moon: '#f43f5e',
          moonHole: '#140309',
          treeFar: '#170610',
          treeMid: '#260a1b',
          obelisk: '#26101c',
          obeliskShade: '#12060d',
          roadEdge: '#5b1f33',
          roadMain: '#240f18',
          roadTile: '#3b1826',
          moss: '#7f1d1d',
        }
      : tier === 'intermediate'
        ? {
            sky1: '#0e071f',
            sky2: '#1b0f36',
            sky3: '#2a164d',
            runeGlow: '#c084fc',
            moon: '#c084fc',
            moonHole: '#0e071f',
            treeFar: '#150d2b',
            treeMid: '#1f153b',
            obelisk: '#271c40',
            obeliskShade: '#140d24',
            roadEdge: '#4c3a6e',
            roadMain: '#1b152b',
            roadTile: '#2d2345',
            moss: '#6b21a8',
          }
        : {
            sky1: '#0c0f1d',
            sky2: '#15192e',
            sky3: '#21223d',
            runeGlow: '#a855f7',
            moon: '#e9d5ff',
            moonHole: '#0c0f1d',
            treeFar: '#121c24',
            treeMid: '#192a2e',
            obelisk: '#262438',
            obeliskShade: '#141221',
            roadEdge: '#4c4663',
            roadMain: '#232030',
            roadTile: '#36324a',
            moss: '#581c87',
          };

  const deepProgress = Math.min(1, Math.max(0, progressRatio));

  return (
    <svg
      viewBox="0 0 360 140"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Stepped pixel sky */}
      <rect x="0" y="0" width="360" height="36" fill={palette.sky1} />
      <rect x="0" y="36" width="360" height="36" fill={palette.sky2} />
      <rect x="0" y="72" width="360" height="38" fill={palette.sky3} />

      {/* Crisp pixel stars */}
      {[20, 58, 104, 152, 206, 248, 326].map((x, i) => (
        <rect key={x} x={x} y={10 + (i % 3) * 11} width="2" height="2" fill="#ffffff" opacity="0.55" />
      ))}

      {/* Pixel Moon / Eclipse (or Radiant Golden Sun when Purified!) */}
      <rect x="292" y="10" width="18" height="18" fill={palette.moon} />
      <rect x="290" y="12" width="22" height="14" fill={palette.moon} />
      <rect x="294" y="8" width="14" height="22" fill={palette.moon} />
      {purified ? (
        <>
          {/* Sunbeams & Soft White Pixel Clouds */}
          <rect x="286" y="18" width="4" height="2" fill="#fde047" opacity="0.7" />
          <rect x="314" y="18" width="4" height="2" fill="#fde047" opacity="0.7" />
          <rect x="300" y="3" width="2" height="4" fill="#fde047" opacity="0.7" />
          <rect x="44" y="16" width="24" height="6" fill="#ffffff" opacity="0.5" />
          <rect x="48" y="13" width="14" height="4" fill="#ffffff" opacity="0.6" />
          <rect x="190" y="12" width="28" height="6" fill="#ffffff" opacity="0.45" />
          <rect x="196" y="9" width="16" height="4" fill="#ffffff" opacity="0.55" />
        </>
      ) : (
        <>
          {tier === 'advanced' && <rect x="294" y="12" width="14" height="14" fill={palette.moonHole} />}
          {tier !== 'advanced' && <rect x="299" y="10" width="11" height="14" fill={palette.moonHole} />}
        </>
      )}

      {/* Far Valley Pine Ridges */}
      {[8, 60, 118, 224, 286, 330].map((x) => (
        <g key={`far-${x}`}>
          <rect x={x + 10} y="44" width="4" height="6" fill={palette.treeFar} />
          <rect x={x + 6} y="50" width="12" height="12" fill={palette.treeFar} />
          <rect x={x + 2} y="62" width="20" height="16" fill={palette.treeFar} />
          <rect x={x - 2} y="78" width="28" height="30" fill={palette.treeFar} />
        </g>
      ))}

      {/* ── SYNTAX VALLEY ICONIC LANDMARK: TWIN CARVED RUNE OBELISKS + FLOATING CRYSTAL ── */}
      {/* Left Obelisk */}
      <rect x="128" y="36" width="16" height="72" fill={palette.obeliskShade} />
      <rect x="130" y="32" width="12" height="76" fill={palette.obelisk} />
      <rect x="134" y="28" width="4" height="4" fill={palette.obelisk} />
      <rect x="135" y="44" width="2" height="28" fill={palette.runeGlow} className="realm-curse-glow" />
      {/* Right Obelisk */}
      <rect x="216" y="36" width="16" height="72" fill={palette.obeliskShade} />
      <rect x="218" y="32" width="12" height="76" fill={palette.obelisk} />
      <rect x="222" y="28" width="4" height="4" fill={palette.obelisk} />
      <rect x="223" y="44" width="2" height="28" fill={palette.runeGlow} className="realm-curse-glow" />

      {/* CURSED REALM OVERLAY: Creeping Black-Purple Thorny Vines & Corrupted Spores on Unfinished Realms! */}
      {!purified && (
        <g>
          {/* Thorny dark curse vines coiling around both obelisks */}
          <rect x="127" y="54" width="18" height="2" fill="#09040e" />
          <rect x="129" y="52" width="4" height="2" fill="#7e22ce" />
          <rect x="126" y="76" width="19" height="2" fill="#09040e" />
          <rect x="139" y="74" width="4" height="2" fill="#a855f7" />
          <rect x="215" y="60" width="18" height="2" fill="#09040e" />
          <rect x="217" y="58" width="4" height="2" fill="#a855f7" />
          <rect x="214" y="82" width="19" height="2" fill="#09040e" />
          {/* Cursed Floating Shadow Wisps (intensify as you progress deeper!) */}
          <rect x="42" y="64" width="3" height="3" fill={palette.runeGlow} className="realm-firefly" opacity={0.55 + deepProgress * 0.4} />
          <rect x="108" y="52" width="2" height="4" fill="#c084fc" className="realm-firefly" style={{ animationDelay: '0.7s' }} />
          <rect x="268" y="58" width="3" height="3" fill={palette.runeGlow} className="realm-firefly" style={{ animationDelay: '1.4s' }} />
          {deepProgress >= 0.45 && (
            <>
              <rect x="78" y="44" width="2" height="5" fill="#f43f5e" className="realm-firefly" style={{ animationDelay: '0.3s' }} />
              <rect x="196" y="48" width="3" height="3" fill="#f43f5e" className="realm-firefly" style={{ animationDelay: '1.1s' }} />
              <rect x="320" y="52" width="2" height="4" fill="#c084fc" className="realm-firefly" style={{ animationDelay: '1.8s' }} />
            </>
          )}
        </g>
      )}

      {/* PURIFIED REALM OVERLAY: Blooming Vines, Golden Petals & Sunlit Sparkles! */}
      {purified && (
        <g>
          <rect x="128" y="62" width="16" height="2" fill="#22c55e" />
          <rect x="131" y="60" width="3" height="2" fill="#f472b6" />
          <rect x="216" y="66" width="16" height="2" fill="#22c55e" />
          <rect x="225" y="64" width="3" height="2" fill="#fde047" />
          <rect x="52" y="66" width="3" height="2" fill="#fde047" className="realm-firefly" />
          <rect x="164" y="56" width="3" height="2" fill="#f9a8d4" className="realm-firefly" style={{ animationDelay: '0.8s' }} />
          <rect x="276" y="62" width="3" height="2" fill="#86efac" className="realm-firefly" style={{ animationDelay: '1.5s' }} />
        </g>
      )}
      {/* Center Floating Valley Crystal + Distant Valley Waterfall */}
      <rect x="174" y="62" width="12" height="44" fill={palette.runeGlow} opacity="0.16" />
      <rect x="177" y="64" width="4" height="42" fill="#ffffff" opacity="0.14" />
      <rect x="182" y="72" width="2" height="34" fill={palette.runeGlow} opacity="0.28" />
      <g className="pixel-idle-float">
        <rect x="178" y="38" width="4" height="18" fill={palette.runeGlow} />
        <rect x="176" y="42" width="8" height="10" fill={palette.runeGlow} />
        <rect x="178" y="43" width="3" height="6" fill="#ffffff" opacity="0.7" />
      </g>

      {/* Distant Twilight Birds / Bats Drifting in Sky */}
      <g className="realm-mist" opacity="0.7">
        <rect x="74" y="24" width="3" height="1" fill="#0f0c18" />
        <rect x="77" y="25" width="2" height="1" fill="#0f0c18" />
        <rect x="79" y="24" width="3" height="1" fill="#0f0c18" />
        <rect x="92" y="30" width="2" height="1" fill="#0f0c18" />
        <rect x="94" y="31" width="2" height="1" fill="#0f0c18" />
        <rect x="96" y="30" width="2" height="1" fill="#0f0c18" />
      </g>

      {/* Lively Drifting Valley Fireflies / Mana Motes */}
      <rect x="64" y="76" width="2" height="2" fill={palette.runeGlow} className="realm-firefly" />
      <rect x="148" y="68" width="2" height="2" fill="#fef08a" className="realm-firefly" style={{ animationDelay: '1.1s' }} />
      <rect x="242" y="74" width="2" height="2" fill={palette.runeGlow} className="realm-firefly" style={{ animationDelay: '2.1s' }} />
      <rect x="304" y="82" width="2" height="2" fill="#fef08a" className="realm-firefly" style={{ animationDelay: '0.6s' }} />

      {/* Mid Pine Layer Framing the Valley Bridge */}
      <g className={scrolling ? 'pixel-ground-scroll' : undefined}>
        {[-6, 44, 88, 256, 306, 354].map((x) => (
          <g key={`mid-${x}`}>
            <rect x={x + 11} y="52" width="4" height="6" fill={palette.treeMid} />
            <rect x={x + 7} y="58" width="12" height="12" fill={palette.treeMid} />
            <rect x={x + 3} y="70" width="20" height="14" fill={palette.treeMid} />
            <rect x={x - 1} y="84" width="28" height="22" fill={palette.treeMid} />
          </g>
        ))}
      </g>

      {/* Subtle horizon rune glow */}
      <rect x="0" y="103" width="360" height="3" fill={palette.runeGlow} opacity="0.24" />

      {/* ── SYNTAX VALLEY CARVED STONE BRIDGE, LANTERN BRAZIERS & MOSSY FLAGSTONE ROAD ── */}
      <rect x="0" y="106" width="360" height="4" fill={palette.roadEdge} />
      <g className={scrolling ? 'pixel-ground-scroll' : undefined}>
        {[18, 82, 146, 210, 274, 338, 402].map((x, idx) => (
          <g key={`post-${x}`}>
            <rect x={x} y="96" width="8" height="12" fill={palette.obelisk} />
            <rect x={x + 2} y="99" width="4" height="3" fill={palette.runeGlow} opacity="0.9" />
            {/* Flickering Pixel Torch / Lantern Flame on alternating posts */}
            {idx % 2 === 0 && (
              <g className="realm-curse-glow">
                <rect x={x + 2} y="92" width="4" height="4" fill="#f59e0b" />
                <rect x={x + 3} y="90" width="2" height="3" fill="#fef08a" />
              </g>
            )}
          </g>
        ))}
      </g>

      {/* Flagstone Bridge Road Deck + Wildflowers / Grass Tufts / Cracked Embers */}
      <rect x="0" y="110" width="360" height="30" fill={palette.roadMain} />
      <rect x="0" y="110" width="360" height="2" fill={palette.moss} />
      <g className={scrolling ? 'pixel-ground-scroll' : undefined}>
        {[8, 44, 80, 116, 152, 188, 224, 260, 296, 332, 368, 404].map((x, idx) => (
          <g key={`flag-${x}`}>
            <rect x={x} y="115" width="30" height="8" fill={palette.roadTile} opacity="0.72" />
            <rect x={x + 14} y="126" width="26" height="8" fill={palette.roadTile} opacity="0.58" />
            {idx % 2 === 0 && <rect x={x + 2} y="114" width="6" height="2" fill={palette.moss} opacity="0.85" />}
            {purified && (
              <>
                <rect x={x + 4} y="107" width="3" height="3" fill="#fde047" />
                <rect x={x + 12} y="108" width="3" height="2" fill="#f472b6" />
                <rect x={x + 20} y="108" width="2" height="2" fill="#38bdf8" />
              </>
            )}
            {!purified && idx % 2 === 1 && (
              <rect x={x + 6} y="118" width="10" height="1" fill={palette.runeGlow} opacity="0.7" />
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Floating Pixel-Art Need Icon Badge above NPCs so players immediately see what they need! */
export function PixelNeedBadge({
  scenario,
  fulfilled = false,
}: {
  scenario: 'crates' | 'supply' | 'bandits';
  fulfilled?: boolean;
}) {
  if (fulfilled) {
    return (
      <div className="mb-1 inline-flex items-center gap-1 border-2 border-emerald-400 bg-emerald-950/90 px-2 py-0.5 text-[8px] font-black uppercase text-emerald-200 shadow-[0_2px_0_#000]">
        <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className="h-3.5 w-3.5" style={{ imageRendering: 'pixelated' }}>
          <rect x="2" y="6" width="2" height="2" fill="#34d399" />
          <rect x="4" y="8" width="2" height="2" fill="#34d399" />
          <rect x="6" y="6" width="2" height="2" fill="#34d399" />
          <rect x="8" y="4" width="2" height="2" fill="#6ee7b7" />
        </svg>
        <span>HELPED!</span>
      </div>
    );
  }

  return (
    <div
      className={`mb-1 inline-flex items-center gap-1.5 border-2 px-2 py-0.5 text-[8px] font-black uppercase shadow-[0_2px_0_#000] ${
        scenario === 'bandits'
          ? 'animate-pulse border-rose-500 bg-rose-950/95 text-rose-200'
          : scenario === 'crates'
            ? 'border-amber-400 bg-amber-950/95 text-amber-200'
            : 'border-sky-400 bg-sky-950/95 text-sky-200'
      }`}
    >
      {scenario === 'crates' && (
        <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className="h-3.5 w-3.5" style={{ imageRendering: 'pixelated' }}>
          <rect x="1" y="1" width="10" height="10" fill="#451a03" />
          <rect x="2" y="2" width="8" height="8" fill="#b45309" />
          <rect x="3" y="3" width="6" height="6" fill="#d97706" />
          <rect x="2" y="5" width="8" height="2" fill="#78350f" />
          <rect x="5" y="2" width="2" height="8" fill="#78350f" />
        </svg>
      )}
      {scenario === 'supply' && (
        <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className="h-3.5 w-3.5" style={{ imageRendering: 'pixelated' }}>
          <rect x="4" y="1" width="4" height="2" fill="#fde68a" />
          <rect x="5" y="3" width="2" height="2" fill="#bae6fd" />
          <rect x="2" y="5" width="8" height="6" fill="#0f172a" />
          <rect x="3" y="6" width="6" height="4" fill="#ef4444" />
          <rect x="4" y="6" width="2" height="2" fill="#fca5a5" />
        </svg>
      )}
      {scenario === 'bandits' && (
        <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className="h-3.5 w-3.5" style={{ imageRendering: 'pixelated' }}>
          <rect x="2" y="2" width="2" height="2" fill="#f8fafc" />
          <rect x="4" y="4" width="2" height="2" fill="#cbd5e1" />
          <rect x="6" y="6" width="2" height="2" fill="#cbd5e1" />
          <rect x="8" y="2" width="2" height="2" fill="#f8fafc" />
          <rect x="6" y="4" width="2" height="2" fill="#cbd5e1" />
          <rect x="4" y="6" width="2" height="2" fill="#cbd5e1" />
          <rect x="2" y="8" width="2" height="2" fill="#f59e0b" />
          <rect x="8" y="8" width="2" height="2" fill="#f59e0b" />
        </svg>
      )}
      <span>
        {scenario === 'crates'
          ? 'MOVE CRATES'
          : scenario === 'supply'
            ? 'NEEDS POTION'
            : 'AMBUSH! SAVE'}
      </span>
    </div>
  );
}

/** Wooden Merchant Carriage + Pile of Fallen Crates for the Crates NPC Scenario */
export function PixelCarriageAndCrates({ loaded }: { loaded: boolean }) {
  return (
    <svg
      viewBox="0 0 64 42"
      shapeRendering="crispEdges"
      className="h-24 w-36 shrink-0"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Ground Shadow */}
      <rect x="4" y="39" width="56" height="3" fill="#000000" opacity="0.4" />

      {/* Wooden Merchant Carriage (right side of prop) */}
      <rect x="26" y="10" width="34" height="22" fill="#1c0d04" />
      {/* Arched Canvas Canopy */}
      <rect x="29" y="6" width="28" height="12" fill="#d6c5a3" />
      <rect x="31" y="4" width="24" height="3" fill="#efe4c8" />
      <rect x="29" y="14" width="28" height="4" fill="#b8a178" />
      {/* Wooden Wagon Bed */}
      <rect x="27" y="18" width="32" height="12" fill="#78350f" />
      <rect x="28" y="20" width="30" height="2" fill="#b45309" />
      <rect x="28" y="24" width="30" height="2" fill="#92400e" />
      {/* Wagon Wheels */}
      <rect x="30" y="28" width="10" height="11" fill="#1c0d04" />
      <rect x="31" y="29" width="8" height="9" fill="#451a03" />
      <rect x="33" y="31" width="4" height="5" fill="#92400e" />
      <rect x="34" y="33" width="2" height="2" fill="#fbbf24" />
      <rect x="48" y="28" width="10" height="11" fill="#1c0d04" />
      <rect x="49" y="29" width="8" height="9" fill="#451a03" />
      <rect x="51" y="31" width="4" height="5" fill="#92400e" />
      <rect x="52" y="33" width="2" height="2" fill="#fbbf24" />

      {!loaded ? (
        /* Pile of 4 Fallen Crates on the Ground Needing Help! */
        <g>
          {/* Crate 1 (front left) */}
          <rect x="3" y="29" width="10" height="10" fill="#1c0d04" />
          <rect x="4" y="30" width="8" height="8" fill="#b45309" />
          <rect x="5" y="31" width="6" height="6" fill="#d97706" />
          <rect x="4" y="33" width="8" height="2" fill="#78350f" />
          {/* Crate 2 (mid) */}
          <rect x="13" y="29" width="10" height="10" fill="#1c0d04" />
          <rect x="14" y="30" width="8" height="8" fill="#b45309" />
          <rect x="15" y="31" width="6" height="6" fill="#d97706" />
          <rect x="17" y="30" width="2" height="8" fill="#78350f" />
          {/* Crate 3 (stacked top) */}
          <rect x="8" y="20" width="10" height="10" fill="#1c0d04" />
          <rect x="9" y="21" width="8" height="8" fill="#c25e0a" />
          <rect x="10" y="22" width="6" height="6" fill="#f59e0b" />
          <rect x="9" y="24" width="8" height="2" fill="#78350f" />
          {/* Crate 4 (tilted beside wheel) */}
          <rect x="20" y="25" width="8" height="8" fill="#1c0d04" />
          <rect x="21" y="26" width="6" height="6" fill="#b45309" />
          <rect x="22" y="27" width="4" height="4" fill="#d97706" />
        </g>
      ) : (
        /* Crates Neatly Loaded into Carriage with Golden Sparkles! */
        <g>
          <rect x="31" y="13" width="8" height="6" fill="#b45309" />
          <rect x="32" y="14" width="6" height="4" fill="#f59e0b" />
          <rect x="40" y="13" width="8" height="6" fill="#b45309" />
          <rect x="41" y="14" width="6" height="4" fill="#f59e0b" />
          <rect x="49" y="13" width="7" height="6" fill="#b45309" />
          <rect x="50" y="14" width="5" height="4" fill="#f59e0b" />
          {/* Sparkles */}
          <rect x="35" y="8" width="2" height="2" fill="#fde047" />
          <rect x="46" y="7" width="2" height="2" fill="#34d399" />
        </g>
      )}
    </svg>
  );
}

/** Menacing Pixel-Art Forest Bandit (3 surround the civilian in the Ambush NPC Scenario) */
export function PixelBanditSprite({
  facing = 'left',
  slashed = false,
  scared = false,
}: {
  facing?: 'left' | 'right';
  slashed?: boolean;
  scared?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 34"
      shapeRendering="crispEdges"
      className={`h-20 w-14 ${slashed ? 'bandit-slashed' : 'pixel-idle-breathe'}`}
      style={{
        imageRendering: 'pixelated',
        transform: facing === 'right' ? 'scaleX(-1)' : undefined,
      }}
      aria-hidden="true"
    >
      {/* Shadow */}
      <rect x="4" y="32" width="16" height="2" fill="#000000" opacity="0.45" />
      {/* Dark Outline */}
      <rect x="6" y="3" width="12" height="9" fill="#0d0a12" />
      <rect x="4" y="12" width="16" height="13" fill="#0d0a12" />
      <rect x="6" y="25" width="12" height="7" fill="#0d0a12" />
      {/* Hooded Cloak */}
      <rect x="7" y="4" width="10" height="4" fill="#1f2937" />
      <rect x="8" y="4" width="6" height="2" fill="#374151" />
      {/* Eyes / Face */}
      <rect x="8" y="8" width="8" height="3" fill="#f1c27d" />
      {scared ? (
        <>
          <rect x="8" y="8" width="3" height="3" fill="#ffffff" />
          <rect x="9" y="9" width="1" height="1" fill="#000000" />
          <rect x="13" y="8" width="3" height="3" fill="#ffffff" />
          <rect x="14" y="9" width="1" height="1" fill="#000000" />
        </>
      ) : (
        <>
          <rect x="9" y="9" width="2" height="1" fill="#ef4444" />
          <rect x="13" y="9" width="2" height="1" fill="#ef4444" />
        </>
      )}
      {/* Crimson Bandit Mask Bandana */}
      <rect x="7" y="10" width="10" height="3" fill="#991b1b" />
      <rect x="8" y="11" width="6" height="1" fill="#dc2626" />
      {/* Dark Tunic & Sash */}
      <rect x="5" y="13" width="14" height="11" fill="#1e1b24" />
      <rect x="6" y="14" width="5" height="9" fill="#312e3d" />
      <rect x="5" y="21" width="14" height="2" fill="#7f1d1d" />
      {/* Boots */}
      <rect x="7" y="25" width="4" height="6" fill="#111827" />
      <rect x="13" y="25" width="4" height="6" fill="#111827" />
      {/* Steel Bandit Dagger held forward-left */}
      <rect x="1" y="15" width="5" height="2" fill="#e2e8f0" />
      <rect x="0" y="15" width="2" height="1" fill="#ffffff" />
      <rect x="5" y="14" width="2" height="4" fill="#92400e" />
      {/* Dramatic Slash Mark if cut down by hero */}
      {slashed && (
        <>
          <rect x="2" y="6" width="4" height="2" fill="#38bdf8" />
          <rect x="6" y="10" width="6" height="2" fill="#ffffff" />
          <rect x="12" y="14" width="6" height="2" fill="#38bdf8" />
          <rect x="18" y="18" width="4" height="2" fill="#ffffff" />
        </>
      )}
    </svg>
  );
}

/** Crimson Chomp Jaws + Pixelated Blood Splatter VFX for the Giant Shadow Abomination Defeat Cutscene */
export function PixelChompVfx({ withBlood = true }: { withBlood?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 48"
      shapeRendering="crispEdges"
      className="h-36 w-36 pixel-blood-anim"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Upper Jagged Crimson Fangs */}
      <rect x="8" y="6" width="32" height="5" fill="#9f1239" />
      <rect x="10" y="11" width="4" height="7" fill="#ffffff" />
      <rect x="18" y="11" width="5" height="9" fill="#ffffff" />
      <rect x="27" y="11" width="5" height="9" fill="#ffffff" />
      <rect x="35" y="11" width="4" height="7" fill="#ffffff" />
      {/* Lower Jagged Crimson Fangs */}
      <rect x="8" y="33" width="32" height="5" fill="#9f1239" />
      <rect x="11" y="26" width="4" height="7" fill="#ffffff" />
      <rect x="19" y="24" width="5" height="9" fill="#ffffff" />
      <rect x="28" y="24" width="5" height="9" fill="#ffffff" />
      <rect x="35" y="26" width="4" height="7" fill="#ffffff" />
      {/* Bite Impact Core */}
      <rect x="16" y="19" width="16" height="6" fill="#be123c" />
      <rect x="20" y="20" width="8" height="4" fill="#fb7185" />
      {/* Pixelated Blood Splatter Droplets Flying Outward */}
      {withBlood && (
        <g>
          <rect x="2" y="10" width="3" height="3" fill="#dc2626" />
          <rect x="5" y="15" width="4" height="3" fill="#991b1b" />
          <rect x="1" y="24" width="3" height="4" fill="#ef4444" />
          <rect x="42" y="8" width="4" height="3" fill="#dc2626" />
          <rect x="40" y="17" width="5" height="3" fill="#991b1b" />
          <rect x="43" y="27" width="3" height="4" fill="#ef4444" />
          <rect x="12" y="2" width="3" height="3" fill="#dc2626" />
          <rect x="31" y="1" width="4" height="3" fill="#b91c1c" />
          <rect x="14" y="40" width="5" height="3" fill="#991b1b" />
          <rect x="26" y="41" width="6" height="3" fill="#dc2626" />
          <rect x="21" y="44" width="4" height="3" fill="#7f1d1d" />
        </g>
      )}
    </svg>
  );
}

/** Reaching Shadow Claw that physically grabs the hero and pulls them into the Abomination's jaws */
export function PixelAbominationGrabClaw() {
  return (
    <svg
      viewBox="0 0 42 20"
      shapeRendering="crispEdges"
      className="h-14 w-28"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Long sinewy shadow arm extending right */}
      <rect x="0" y="7" width="26" height="6" fill="#0d0614" />
      <rect x="0" y="8" width="24" height="4" fill="#2e1065" />
      <rect x="4" y="9" width="16" height="2" fill="#4c1d95" />
      {/* Huge 3-Taloned Grabbing Claw */}
      <rect x="24" y="3" width="12" height="14" fill="#0d0614" />
      <rect x="26" y="4" width="8" height="3" fill="#581c87" />
      <rect x="34" y="2" width="6" height="3" fill="#f43f5e" />
      <rect x="26" y="8" width="10" height="4" fill="#4c1d95" />
      <rect x="36" y="8" width="5" height="3" fill="#f43f5e" />
      <rect x="26" y="13" width="8" height="3" fill="#581c87" />
      <rect x="34" y="15" width="6" height="3" fill="#f43f5e" />
    </svg>
  );
}

/** Golden Boss Crown hovered above the Final Stage Boss */
export function PixelBossCrown() {
  return (
    <svg
      viewBox="0 0 20 12"
      shapeRendering="crispEdges"
      className="h-5 w-8 pixel-idle-float"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="1" y="2" width="18" height="9" fill="#0f0c18" />
      <rect x="2" y="3" width="3" height="6" fill="#fbbf24" />
      <rect x="8" y="1" width="4" height="8" fill="#fde047" />
      <rect x="15" y="3" width="3" height="6" fill="#fbbf24" />
      <rect x="2" y="7" width="16" height="3" fill="#f59e0b" />
      <rect x="9" y="7" width="2" height="2" fill="#ef4444" />
      <rect x="4" y="8" width="2" height="1" fill="#38bdf8" />
      <rect x="14" y="8" width="2" height="1" fill="#38bdf8" />
    </svg>
  );
}

/** Radiant Syntax Valley Crystal Relic descending during the Purification Victory Cutscene */
export function PixelSyntaxRelic() {
  return (
    <svg
      viewBox="0 0 24 28"
      shapeRendering="crispEdges"
      className="h-16 w-14 pixel-idle-float drop-shadow-[0_0_16px_rgba(250,204,21,0.85)]"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="9" y="1" width="6" height="4" fill="#fde047" />
      <rect x="6" y="5" width="12" height="16" fill="#0f172a" />
      <rect x="7" y="6" width="10" height="14" fill="#10b981" />
      <rect x="9" y="8" width="6" height="10" fill="#6ee7b7" />
      <rect x="10" y="9" width="3" height="6" fill="#ffffff" />
      <rect x="9" y="21" width="6" height="4" fill="#f59e0b" />
      {/* Sparkles */}
      <rect x="2" y="8" width="2" height="2" fill="#fde047" />
      <rect x="20" y="12" width="2" height="2" fill="#fde047" />
      <rect x="4" y="20" width="2" height="2" fill="#38bdf8" />
    </svg>
  );
}
