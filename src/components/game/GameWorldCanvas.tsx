'use client';

import React from 'react';
import { PixelCharacter, CharacterConfig, DEFAULT_CHARACTER } from '@/components/character/PixelCharacter';
import { StageConfig } from '@/lib/game-engine/types';

interface GameWorldCanvasProps {
  stage: StageConfig;
  characterConfig?: CharacterConfig;
  activeOptionId: string | null;
  isChecked: boolean;
  isSimulating: boolean;
  simulationStep: number;
  stageCompleted: boolean;
}

function getSimulationSteps(stage: StageConfig, activeOptionId: string | null): string[] {
  const env = stage.environment;
  if (env.type === 'loop_maze') {
    const option = env.config.options.find((item) => item.id === activeOptionId);
    if (option?.stepTrace?.length) {
      return option.stepTrace.map((item) =>
        `Iteration ${item.iterationIndex}: ${item.actionSummary} — ${item.stateChange}`
      );
    }
  }

  // A scenario can override the default sequence without changing this renderer.
  const configured = env.config.simulationSteps;
  if (configured?.length) return configured;

  if (env.type === 'path_selection') {
    return ['Evaluate the condition', 'Select the matching branch', 'Apply the path outcome'];
  }
  if (env.type === 'loop_maze') {
    return ['Check the loop condition', 'Execute the loop body', 'Update the loop variable'];
  }
  return ['Read the initial values', 'Evaluate the ordered operations', 'Apply the resulting state'];
}

function SimulationPanel({
  stage, activeOptionId, isChecked, isSimulating, simulationStep,
}: Pick<GameWorldCanvasProps, 'stage' | 'activeOptionId' | 'isChecked' | 'isSimulating' | 'simulationStep'>) {
  if (!isSimulating && !isChecked) return null;
  const steps = getSimulationSteps(stage, activeOptionId);
  const completed = isChecked ? steps.length : Math.min(simulationStep, steps.length);

  return (
    <section className="mt-4 border border-cyan-800 bg-[#071a19] p-3" aria-live="polite">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[9px] font-black uppercase tracking-widest text-cyan-300">
          {isSimulating ? 'Running Game Simulation' : 'Simulation Complete'}
        </span>
        <span className="font-mono text-[9px] text-cyan-100/70">{completed}/{steps.length} steps</span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden bg-stone-800">
        <div className="h-full bg-cyan-400 transition-all" style={{ width: `${steps.length ? completed / steps.length * 100 : 0}%` }} />
      </div>
      <ol className="grid gap-1">
        {steps.map((step, index) => (
          <li key={`${index}-${step}`} className={`flex gap-2 text-[9px] ${index < completed ? 'text-emerald-300' : index === completed && isSimulating ? 'text-amber-200' : 'text-stone-500'}`}>
            <span className="w-4 shrink-0 font-mono">{index < completed ? '✓' : index === completed && isSimulating ? '▶' : '·'}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function GameWorldCanvas({
  stage, characterConfig = DEFAULT_CHARACTER, activeOptionId, isChecked,
  isSimulating, simulationStep, stageCompleted,
}: GameWorldCanvasProps) {
  const env = stage.environment;
  const config = env.config;
  const selected = config.options.find((option) => option.id === activeOptionId);
  const title = 'obstacleName' in config ? config.obstacleName : config.envType.split('_').join(' ');
  const description = config.sceneDescription;
  const stateEntries = Object.entries(stage.liveState);
  const resultingState = selected && 'resultingState' in selected ? selected.resultingState : null;
  const registers = 'registers' in config ? config.registers : null;

  return (
    <section className="relative min-h-[340px] w-full overflow-hidden border-2 border-[#5c3a21] bg-[#0c1311] p-4 text-emerald-50">
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'linear-gradient(to right, #1f3b2b 1px, transparent 1px), linear-gradient(to bottom, #1f3b2b 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/60 pb-3">
        <div>
          <span className="text-[9px] font-black uppercase tracking-widest text-amber-300">Interactive Environment</span>
          <h3 className="mt-1 text-sm font-black text-emerald-100">{title}</h3>
        </div>
        <span className="border border-emerald-800 bg-emerald-950 px-2 py-1 text-[9px] font-mono text-emerald-300">
          {env.type.split('_').join(' ').toUpperCase()}
        </span>
      </div>

      <div className="relative z-10 mx-auto mt-5 max-w-3xl">
        <p className="text-center text-xs leading-6 text-emerald-100/75">{description || stage.storyNarrative}</p>

        <SimulationPanel stage={stage} activeOptionId={activeOptionId} isChecked={isChecked} isSimulating={isSimulating} simulationStep={simulationStep} />

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(registers ? Object.entries(registers) : stateEntries.map(([key, value]) => [key, value] as [string, string | number | boolean])).map(([key, value]) => (
            <div key={key} className="border border-emerald-700 bg-[#0d2218]/95 p-3 text-center">
              <span className="block text-[9px] font-black uppercase tracking-wider text-emerald-400">{key.split('_').join(' ')}</span>
              <span className="mt-2 block break-words font-mono text-base font-black text-amber-200">{String(value)}</span>
            </div>
          ))}
        </div>

        {resultingState && (
          <div className="mt-3 border border-cyan-800 bg-cyan-950/40 p-3">
            <p className="mb-2 text-[9px] font-black uppercase tracking-widest text-cyan-300">Resulting game state</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(resultingState).map(([key, value]) => (
                <div key={key} className="border border-cyan-900 bg-black/20 p-2 text-center">
                  <span className="block text-[8px] uppercase text-cyan-200/60">{key.split('_').join(' ')}</span>
                  <span className="font-mono text-xs font-bold text-cyan-100">{String(value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {selected && (
          <div className={`mt-4 border p-3 text-center ${isChecked ? selected.isCorrect ? 'border-lime-500 bg-lime-950/40' : 'border-rose-700 bg-rose-950/30' : 'border-amber-700 bg-amber-950/30'}`}>
            <p className="text-[9px] font-black uppercase tracking-widest text-amber-200">{isChecked ? selected.isCorrect ? 'Mechanism activated' : 'Mechanism resisted' : 'Selected action'}</p>
            <p className="mt-1 text-xs font-bold text-emerald-50">{selected.label}</p>
          </div>
        )}

        <div className="mt-4 flex justify-center">
          <div className="scale-75">
            <PixelCharacter config={characterConfig} size={0.4} animate={!isChecked && !stageCompleted} />
          </div>
        </div>
      </div>
    </section>
  );
}
