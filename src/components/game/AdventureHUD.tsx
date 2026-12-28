'use client';

import React from 'react';
import { PixelCharacter, CharacterConfig, DEFAULT_CHARACTER } from '@/components/character/PixelCharacter';
import { Heart, Sparkles, Trophy, ArrowLeft, Shield } from 'lucide-react';

interface AdventureHUDProps {
  scenarioTitle: string;
  realmName: string;
  conceptBadge: string;
  currentStageIndex: number;
  totalStages: number;
  hearts: number; // max 3
  score: number;
  characterConfig?: CharacterConfig;
  onExit: () => void;
  relicName?: string;
  relicIcon?: string;
}

export function AdventureHUD({
  scenarioTitle,
  realmName,
  conceptBadge,
  currentStageIndex,
  totalStages,
  hearts,
  score,
  characterConfig = DEFAULT_CHARACTER,
  onExit,
  relicName,
  relicIcon,
}: AdventureHUDProps) {
  return (
    <div className="relative border-2 border-[#8c5b32] bg-[#140c06] p-4 shadow-[0_6px_0_#0a0502]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Player Avatar + Realm Info */}
        <div className="flex items-center gap-3">
          <div
            className="relative h-14 w-14 shrink-0 overflow-hidden border-2 border-amber-500"
            style={{
              background: 'linear-gradient(180deg, #2b547e 0%, #1a324d 62%, #131e2a 100%)',
              boxShadow: 'inset 0 0 8px rgba(0,0,0,0.65)',
            }}
          >
            <img
              src="/images/character/wardrobe-plmun-bg.webp?v=2"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-45"
              style={{ imageRendering: 'pixelated' }}
            />
            <div className="relative z-10 w-full h-full pt-0.5">
              <PixelCharacter config={characterConfig} variant="portrait" animate={true} />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-amber-400">
                {realmName}
              </span>
              <span className="border border-emerald-600 bg-emerald-950/80 px-2 py-0.5 text-[8px] font-bold text-emerald-300 uppercase">
                {conceptBadge}
              </span>
            </div>
            <h2 className="text-base font-black text-amber-100 sm:text-lg">
              {scenarioTitle}
            </h2>
          </div>
        </div>

        {/* Center: Stage Progress Tracker & Hearts */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {/* Hearts / Shields */}
          <div className="flex items-center gap-1.5 border border-amber-900/60 bg-[#1e1008] px-3 py-1.5">
            <span className="mr-1 text-[9px] font-bold text-amber-300 uppercase tracking-wider">
              Shields
            </span>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                size={16}
                className={
                  i < hearts
                    ? 'fill-red-500 text-red-500 filter drop-shadow-[0_0_6px_rgba(239,68,68,0.7)]'
                    : 'text-stone-700'
                }
              />
            ))}
          </div>

          {/* Stages Encounter Counter */}
          <div className="flex items-center gap-2 border border-emerald-800/60 bg-[#0d2218] px-3 py-1.5">
            <Shield size={14} className="text-emerald-400" />
            <span className="text-[10px] font-black text-emerald-100 uppercase tracking-wider">
              Encounter {Math.min(currentStageIndex + 1, totalStages)} / {totalStages}
            </span>
          </div>

          {/* Target Relic Display */}
          {relicName && (
            <div className="hidden md:flex items-center gap-2 border border-amber-700/60 bg-[#25150a] px-3 py-1.5 text-[10px] font-bold text-amber-200">
              <span className="text-base">{relicIcon || '🗝️'}</span>
              <span>{relicName}</span>
            </div>
          )}
        </div>

        {/* Right: Exit / Return Button */}
        <div>
          <button
            onClick={onExit}
            className="flex items-center gap-1.5 border border-stone-600 bg-[#1d1916] px-3 py-2 text-[10px] font-bold text-stone-300 transition hover:border-amber-500 hover:text-amber-200"
          >
            <ArrowLeft size={13} />
            <span>EXIT REALM</span>
          </button>
        </div>
      </div>

      {/* Progress Bar along bottom border */}
      <div className="mt-3 h-1.5 w-full overflow-hidden bg-black/60">
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
          style={{ width: `${((currentStageIndex) / totalStages) * 100}%` }}
        />
      </div>
    </div>
  );
}

