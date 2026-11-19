import type { GameMechanicType, LoopIterationStep, StageConfig } from '../types';

export interface MechanicDecision {
  isCorrect: boolean;
  title: string;
  feedback: string;
  explanation: string;
  trace?: LoopIterationStep[];
}

type MechanicEvaluator = (stage: StageConfig, optionId: string) => MechanicDecision | null;

const evaluatePathSelection: MechanicEvaluator = (stage, optionId) => {
  const option = stage.environment.config.options.find((item) => item.id === optionId);
  if (!option) return null;
  return {
    isCorrect: option.isCorrect,
    title: option.isCorrect ? 'Path Unlocked & Traversed!' : 'Obstacle Encountered!',
    feedback: option.outcomeFeedback,
    explanation: option.explanation,
  };
};

const evaluateLoopMaze: MechanicEvaluator = (stage, optionId) => {
  if (stage.environment.type !== 'loop_maze') return null;
  const option = stage.environment.config.options.find((item) => item.id === optionId);
  if (!option) return null;
  return {
    isCorrect: option.isCorrect,
    title: option.isCorrect ? 'Loop Executed Successfully!' : 'Loop Bound Mismatch!',
    feedback: option.outcomeFeedback,
    explanation: option.explanation,
    trace: option.stepTrace,
  };
};

const evaluateSequencePipeline: MechanicEvaluator = (stage, optionId) => {
  if (stage.environment.type !== 'sequence_pipeline') return null;
  const option = stage.environment.config.options.find((item) => item.id === optionId);
  if (!option) return null;
  return {
    isCorrect: option.isCorrect,
    title: option.isCorrect ? 'Memory Registers Balanced!' : 'Register State Divergence!',
    feedback: option.outcomeFeedback,
    explanation: option.explanation,
  };
};

/**
 * The registry is the single extension point for reusable gameplay mechanics.
 * A new topic should normally add scenario data, not a new page or renderer.
 * A genuinely new mechanic is registered here once and then reused by scenarios.
 */
export const GAME_MECHANIC_REGISTRY: Record<
  GameMechanicType,
  { label: string; purpose: string; evaluate: MechanicEvaluator }
> = {
  path_selection: {
    label: 'Interactive Path Selection',
    purpose: 'Branching decisions, conditions, SQL operation choices, and route selection.',
    evaluate: evaluatePathSelection,
  },
  loop_maze: {
    label: 'Loop Maze',
    purpose: 'Iteration, repeated operations, traversal, and step-by-step state changes.',
    evaluate: evaluateLoopMaze,
  },
  sequence_pipeline: {
    label: 'Sequence Pipeline',
    purpose: 'Ordered instructions, variable state, memory updates, and sequential execution.',
    evaluate: evaluateSequencePipeline,
  },
};

export function isRegisteredMechanic(value: string): value is GameMechanicType {
  return Object.prototype.hasOwnProperty.call(GAME_MECHANIC_REGISTRY, value);
}

export function evaluateWithRegisteredMechanic(
  stage: StageConfig,
  optionId: string
): MechanicDecision | null {
  const mechanic = stage.environment?.type;
  if (!mechanic || !isRegisteredMechanic(mechanic)) return null;
  return GAME_MECHANIC_REGISTRY[mechanic].evaluate(stage, optionId);
}
