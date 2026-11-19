'use client';

import React from 'react';
import { GameScenario } from '@/lib/game-engine/types';
import { Trophy, Zap, Star, RotateCcw, ArrowLeft, Sparkles, CheckCircle2, Shield } from 'lucide-react';

interface RealmCompletionScreenProps {
  scenario: GameScenario;
  score: number;
  totalStages: number;
  scorePercentage: number;
  xpEarned: number;
  stars: number;
  isFlawless: boolean;
  relicUnlocked: boolean;
  isSaved: boolean;
  onRestart: () => void;
  onExit: () => void;
}

export function RealmCompletionScreen({
  scenario,
  score,
  totalStages,
  scorePercentage,
  xpEarned,
  stars,
  isFlawless,
  relicUnlocked,
  isSaved,
  onRestart,
  onExit,
}: RealmCompletionScreenProps) {
  return (
    <div className="border-2 border-amber-600 bg-[#120b06] p-6 text-center text-amber-50 shadow-[0_8px_0_#060301]">
      {/* Trophy & Header */}
      <div className="flex justify-center">
        <div className="relative flex h-16 w-16 items-center justify-center border-2 border-amber-400 bg-amber-950/80 shadow-[0_0_24px_rgba(245,158,11,0.5)]">
          <Trophy className="text-amber-300" size={36} />
        </div>
      </div>

      <h2 className="mt-4 text-2xl font-black text-amber-200 sm:text-3xl">
        {isFlawless ? 'REALM CONQUERED!' : 'QUEST COMPLETE!'}
      </h2>

      <p className="mt-1 text-xs text-amber-300/80 uppercase tracking-widest font-black">
        {scenario.realmName} &middot; {scenario.title}
      </p>

      <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-stone-300">
        You successfully resolved {score} of {totalStages} programming encounters.
        {isSaved
          ? ' Your practice result was saved to your profile.'
          : ' This result is not confirmed as saved. Check your connection and try again before leaving this screen.'}
      </p>

      {/* Stars Display */}
      <div className="mt-4 flex items-center justify-center gap-2">
        {[1, 2, 3].map((starIndex) => (
          <Star
            key={starIndex}
            size={24}
            className={
              starIndex <= stars
                ? 'fill-amber-400 text-amber-400 filter drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                : 'text-stone-700'
            }
          />
        ))}
      </div>

      {/* Metric Cards (Verified exact scores!) */}
      <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-3">
        {/* Quest Score % */}
        <div className="border border-amber-700/80 bg-[#251509] p-4 text-center">
          <Zap className="mx-auto text-amber-400" size={22} />
          <p className="mt-2 text-3xl font-black text-amber-100">{scorePercentage}%</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300/70">
            QUEST SCORE
          </p>
        </div>

        {/* Practice XP */}
        <div className="border border-emerald-700/80 bg-[#0d2218] p-4 text-center">
          <Trophy className="mx-auto text-lime-400" size={22} />
          <p className="mt-2 text-3xl font-black text-lime-200">+{xpEarned} XP</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/70">
            PRACTICE XP EARNED
          </p>
        </div>
      </div>

      {/* Relic Reward Section */}
      {relicUnlocked && scenario.relicReward && (
        <div className="mx-auto mt-6 max-w-md border-2 border-amber-500 bg-[#29170a] p-4 text-left shadow-[0_0_16px_rgba(245,158,11,0.2)]">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{scenario.relicReward.icon}</span>
            <div>
              <span className="text-[9px] font-black uppercase text-amber-400 tracking-wider">
                Relic Unlocked!
              </span>
              <h4 className="text-sm font-black text-amber-100">
                {scenario.relicReward.name}
              </h4>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-amber-100/75">
            {scenario.relicReward.description}
          </p>
        </div>
      )}

      {/* Disclaimers & Notes */}
      <p className="mx-auto mt-6 max-w-lg text-[10px] text-stone-400 leading-5">
        Adventure Mode is optional self-paced practice. Practice XP is saved to your profile
        and remains separate from official grading and professor assignments.
      </p>

      {/* Action Buttons */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={onRestart}
          className="flex items-center gap-2 border border-amber-500 bg-[#241308] px-5 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-950 transition"
        >
          <RotateCcw size={14} />
          <span>REPLAY REALM</span>
        </button>

        <button
          onClick={onExit}
          className="flex items-center gap-2 border-2 border-emerald-500 bg-emerald-600 px-6 py-2.5 text-xs font-black uppercase text-emerald-950 hover:bg-emerald-500 transition shadow-[0_3px_0_#064e3b]"
        >
          <ArrowLeft size={14} />
          <span>REALM SELECTION</span>
        </button>
      </div>
    </div>
  );
}

