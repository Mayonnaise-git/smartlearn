'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, ArrowRight, RotateCcw, BookOpen, Sparkles } from 'lucide-react';

interface FeedbackDialogProps {
  isCorrect: boolean;
  outcomeTitle: string;
  feedbackText: string;
  explanation: string;
  stepTrace?: Array<{
    iterationIndex?: number;
    variableValue?: number;
    actionSummary?: string;
    stateChange?: string;
  }>;
  onNext: () => void;
  isLastStage: boolean;
}

export function FeedbackDialog({
  isCorrect,
  outcomeTitle,
  feedbackText,
  explanation,
  stepTrace,
  onNext,
  isLastStage,
}: FeedbackDialogProps) {
  return (
    <div
      role="status"
      className={`border-2 p-4 sm:p-5 transition-all shadow-[0_6px_0_#050c09] ${
        isCorrect
          ? 'border-lime-600 bg-[#0d2216]'
          : 'border-amber-700 bg-[#25150c]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-black/40 pb-3">
        <div className="flex items-center gap-2">
          {isCorrect ? (
            <CheckCircle2 size={20} className="text-lime-400" />
          ) : (
            <AlertTriangle size={20} className="text-amber-400" />
          )}
          <h3
            className={`text-sm font-black uppercase tracking-wider ${
              isCorrect ? 'text-lime-300' : 'text-amber-300'
            }`}
          >
            {outcomeTitle}
          </h3>
        </div>

        <span
          className={`px-2 py-0.5 text-[9px] font-black uppercase border ${
            isCorrect
              ? 'border-lime-500 bg-lime-950 text-lime-300'
              : 'border-amber-600 bg-amber-950 text-amber-200'
          }`}
        >
          {isCorrect ? 'SUCCESS' : 'EDUCATIONAL CLUE'}
        </span>
      </div>

      {/* Outcome Story Feedback */}
      <p className="mt-3 text-xs leading-6 text-stone-100 font-medium">
        {feedbackText}
      </p>

      {/* Concrete Educational Explanation */}
      <div className="mt-3 border border-black/40 bg-black/40 p-3">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-300 uppercase tracking-wider">
          <BookOpen size={13} />
          <span>Programming Analysis:</span>
        </div>
        <p className="mt-1 font-mono text-[11px] leading-6 text-stone-300 whitespace-pre-line">
          {explanation}
        </p>
      </div>

      {/* Step Trace if provided (e.g. for Loops) */}
      {stepTrace && stepTrace.length > 0 && (
        <div className="mt-3 border border-stone-800 bg-[#070e0b] p-2.5 font-mono text-[10px]">
          <span className="block text-[8px] font-black uppercase text-amber-400 mb-1">
            Execution Trace Log:
          </span>
          <div className="space-y-1">
            {stepTrace.map((st, idx) => (
              <div key={idx} className="flex items-center justify-between text-stone-300">
                <span>Cycle {st.iterationIndex ?? idx + 1}: {st.actionSummary}</span>
                <span className="text-amber-300/80">{st.stateChange}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Navigation */}
      <div className="mt-4 flex justify-end">
        <button
          onClick={onNext}
          className={`flex items-center gap-2 border-2 px-6 py-2.5 text-xs font-black uppercase transition shadow-[0_3px_0_#020604] ${
            isCorrect
              ? 'border-lime-400 bg-lime-500 text-lime-950 hover:bg-lime-400'
              : 'border-amber-400 bg-amber-500 text-amber-950 hover:bg-amber-400'
          }`}
        >
          <span>{isLastStage ? 'COMPLETE REALM' : 'NEXT ENCOUNTER'}</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

