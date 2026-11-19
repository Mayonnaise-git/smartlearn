import type { StageConfig, LoopIterationStep } from './types';
import { evaluateWithRegisteredMechanic } from './mechanics/registry';

export interface StageDecisionResult {
  isCorrect: boolean;
  title: string;
  feedback: string;
  explanation: string;
  trace?: LoopIterationStep[];
}

/**
 * Shared evaluator dispatches through the central mechanic registry.
 * Scenario content supplies answers and feedback; UI pages stay mechanic-agnostic.
 */
export function evaluateStageDecision(
  stage: StageConfig,
  optionId: string
): StageDecisionResult | null {
  return evaluateWithRegisteredMechanic(stage, optionId);
}
