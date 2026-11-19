'use client';

import React from 'react';
import { GameScenario, SavedRealmProgress } from '@/lib/game-engine/types';
import { Sparkles, CheckCircle2, Trophy, Star, ShieldAlert, Gamepad2, ArrowRight } from 'lucide-react';
import { TopicDifficultyRating } from '@/types';

interface RealmCardProps {
  scenario: GameScenario;
  index: number;
  savedProgress?: SavedRealmProgress;
  studentDifficulty?: TopicDifficultyRating;
  onSelect: (scenarioId: string) => void;
}

export function RealmCard({
  scenario,
  index,
  savedProgress,
  studentDifficulty,
  onSelect,
}: RealmCardProps) {
  const isCompleted = savedProgress?.completed;
  const bestScore = savedProgress?.bestScore;
  const xp = savedProgress?.xp;
  const stars = savedProgress?.stars || 0;
  const relicUnlocked = savedProgress?.relicUnlocked;

  return (
    <div
      className={`group relative flex flex-col justify-between border-2 p-5 text-left transition-all ${
        isCompleted
          ? 'border-emerald-600/80 bg-[#0d2218] hover:border-emerald-400'
          : 'border-stone-800 bg-[#101713] hover:border-amber-600/80'
      } shadow-[0_5px_0_#060d09]`}
    >
      <div>
        {/* Top Header: Realm Index + Completion status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
              REALM 0{index + 1}
            </span>
            <span className="border border-emerald-700/60 bg-emerald-950/70 px-2 py-0.5 text-[8px] font-bold text-emerald-300 uppercase">
              {scenario.conceptBadge}
            </span>
          </div>

          {isCompleted ? (
            <div className="flex items-center gap-1 text-lime-400">
              <CheckCircle2 size={16} />
              <span className="text-[9px] font-black uppercase">CONQUERED</span>
            </div>
          ) : (
            <Sparkles size={16} className="text-amber-400/80" />
          )}
        </div>

        {/* Title & Realm Details */}
        <h3 className="mt-3 text-lg font-black text-amber-100 group-hover:text-amber-300 transition">
          {scenario.title}
        </h3>
        <p className="mt-0.5 text-xs text-emerald-300/70 font-mono">
          {scenario.realmName} &middot; {scenario.mechanicLabel}
        </p>

        {/* Learning Objective & Intro */}
        <p className="mt-3 text-xs leading-5 text-stone-300/90">
          {scenario.introStory}
        </p>

        {/* Self-Assessed Difficulty Callout (Requirement 3: Optional Student Intervention) */}
        {studentDifficulty && (
          <div
            className={`mt-3 flex items-center gap-2 border px-2.5 py-1.5 text-[9px] font-bold ${
              studentDifficulty === 'struggling'
                ? 'border-amber-500/80 bg-amber-950/60 text-amber-200'
                : studentDifficulty === 'moderate'
                ? 'border-cyan-600/80 bg-cyan-950/60 text-cyan-200'
                : 'border-emerald-600/60 bg-emerald-950/60 text-emerald-300'
            }`}
          >
            {studentDifficulty === 'struggling' && <ShieldAlert size={13} className="text-amber-400" />}
            <span>
              {studentDifficulty === 'struggling'
                ? 'RECOMMENDED FOR YOU: Marked as difficult in your topic self-assessment'
                : studentDifficulty === 'moderate'
                ? 'TARGETED PRACTICE: Marked as needing practice in your topics'
                : 'CONFIDENT: Test your mastery'}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Footer: Stats + Play Action */}
      <div className="mt-5 border-t border-stone-800/80 pt-3">
        {/* Personal Best Record */}
        {savedProgress && typeof bestScore === 'number' ? (
          <div className="mb-3 flex items-center justify-between text-[10px] font-mono">
            <div className="flex items-center gap-1.5 text-lime-300 font-black">
              <Trophy size={13} />
              <span>
                PERSONAL BEST: {bestScore}% &middot; {xp} PRACTICE XP
              </span>
            </div>
            <div className="flex items-center gap-0.5 text-amber-400">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  size={12}
                  className={s <= stars ? 'fill-amber-400 text-amber-400' : 'text-stone-700'}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-3 text-[10px] font-mono text-stone-500">
            NOT YET ATTEMPTED &middot; 0% RECORD
          </div>
        )}

        {/* Relic Preview if Unlocked */}
        {relicUnlocked && scenario.relicReward && (
          <div className="mb-3 flex items-center gap-2 rounded border border-amber-800/40 bg-amber-950/30 px-2 py-1 text-[9px] text-amber-200">
            <span>{scenario.relicReward.icon}</span>
            <span className="font-bold">{scenario.relicReward.name}</span>
          </div>
        )}

        {/* Play Button */}
        <button
          onClick={() => onSelect(scenario.id)}
          className="flex w-full items-center justify-center gap-2 border-2 border-amber-500 bg-amber-500 py-2.5 text-xs font-black uppercase text-amber-950 transition hover:bg-amber-400 shadow-[0_3px_0_#92400e]"
        >
          <Gamepad2 size={15} />
          <span>ENTER REALM</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

