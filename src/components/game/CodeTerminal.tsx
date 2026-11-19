'use client';

import React from 'react';
import { StageConfig } from '@/lib/game-engine/types';
import { Terminal, Code2, Play, CheckCircle2, BookOpen, AlertCircle } from 'lucide-react';

interface CodeTerminalProps {
  stage: StageConfig;
  selectedOptionId: string | null;
  onSelectOption: (id: string) => void;
  onExecute: () => void;
  isChecked: boolean;
  isSimulating: boolean;
}

export function CodeTerminal({
  stage,
  selectedOptionId,
  onSelectOption,
  onExecute,
  isChecked,
  isSimulating,
}: CodeTerminalProps) {
  const env = stage.environment;

  // Extract the selectable options depending on stage type
  const options =
    env.type === 'path_selection'
      ? env.config.options.map((o) => ({
          id: o.id,
          label: o.label,
          subLabel: o.codeAction,
          isCorrect: o.isCorrect,
        }))
      : env.type === 'loop_maze'
      ? env.config.options.map((o) => ({
          id: o.id,
          label: o.label,
          subLabel: o.codeExpression,
          isCorrect: o.isCorrect,
        }))
      : env.config.options.map((o) => ({
          id: o.id,
          label: o.label,
          subLabel: o.codeExpression,
          isCorrect: o.isCorrect,
        }));

  return (
    <div className="border-2 border-stone-800 bg-[#09110d] p-4 text-emerald-50">
      {/* Terminal Title Bar */}
      <div className="flex flex-col gap-3 border-b border-stone-800 pb-3 md:flex-row md:items-center">
        <div className="flex shrink-0 items-center justify-center gap-2 md:justify-start">
          <Terminal size={17} className="text-amber-400" />
          <span className="text-xs font-black uppercase tracking-widest text-amber-300">
            Code Terminal &middot; {stage.codeSnippet.language.toUpperCase()}
          </span>
        </div>
        <div
          className="flex min-h-16 min-w-0 flex-1 items-center justify-center border-2 border-amber-400/60 bg-amber-950/45 px-4 py-4 text-center text-lg font-black leading-snug tracking-wide text-white shadow-[0_0_18px_rgba(251,191,36,0.14)] sm:text-xl lg:text-2xl md:ml-3"
          aria-label={`Encounter Objective: ${stage.learningObjective}`}
        >
          <span>
            <span className="text-amber-300">Encounter Objective:</span>{' '}
            {stage.learningObjective}
          </span>
        </div>
      </div>

      {/* Code Snippet Display with Retro Styling */}
      <div className="mt-3 overflow-x-auto border border-emerald-950 bg-[#040806] p-3 font-mono text-xs text-amber-100">
        <pre className="leading-6">
          {stage.codeSnippet.code.split('\n').map((line, idx) => (
            <div key={idx} className="table-row">
              <span className="table-cell select-none pr-4 text-right text-[10px] text-stone-600">
                {idx + 1}
              </span>
              <span className="table-cell">
                {line.startsWith('//') ? (
                  <span className="text-emerald-500 italic">{line}</span>
                ) : line.includes('if') || line.includes('else') || line.includes('for') || line.includes('while') ? (
                  <span className="text-amber-300 font-bold">{line}</span>
                ) : (
                  <span>{line}</span>
                )}
              </span>
            </div>
          ))}
        </pre>
      </div>

      {/* Interactive Decision Options */}
      <div className="mt-4">
        <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
          Make Your Decision:
        </p>

        <div className="mt-2 grid gap-2">
          {options.map((option, idx) => {
            const isSelected = selectedOptionId === option.id;
            const letter = String.fromCharCode(65 + idx);

            return (
              <button
                key={option.id}
                disabled={isChecked || isSimulating}
                onClick={() => onSelectOption(option.id)}
                className={`group flex items-start gap-3 border p-3 text-left transition ${
                  isSelected
                    ? 'border-amber-400 bg-amber-950/70 text-amber-100 shadow-[0_2px_0_#b45309]'
                    : 'border-stone-800 bg-[#0d1611] text-emerald-100/90 hover:border-emerald-700 hover:bg-[#121f18]'
                } ${isChecked ? 'cursor-default opacity-85' : ''}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center text-[10px] font-black ${
                    isSelected ? 'bg-amber-400 text-amber-950' : 'bg-stone-800 text-stone-300'
                  }`}
                >
                  {letter}
                </span>

                <div className="flex-1">
                  <p className="text-xs font-bold leading-5">{option.label}</p>
                  <p className="font-mono text-[10px] text-amber-300/60 mt-0.5">
                    {option.subLabel}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Execution Button */}
      {!isChecked && (
        <div className="mt-4 flex items-center justify-between border-t border-stone-800/80 pt-3">
          <span className="text-[10px] text-stone-400">
            {selectedOptionId
              ? 'Ready to execute decision.'
              : 'Select a path or loop condition above.'}
          </span>
          <button
            disabled={!selectedOptionId || isSimulating}
            onClick={onExecute}
            className="flex items-center gap-2 border-2 border-amber-400 bg-amber-500 px-6 py-2.5 text-xs font-black uppercase text-amber-950 transition hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_3px_0_#92400e]"
          >
            <Play size={14} className="fill-amber-950" />
            <span>EXECUTE DECISION</span>
          </button>
        </div>
      )}
    </div>
  );
}

