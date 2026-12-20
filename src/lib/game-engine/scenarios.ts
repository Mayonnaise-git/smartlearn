import { validateGameScenarios } from './validate-content';
import { GameScenario } from './types';
import { buildDifficultyScenarios } from './difficulty-scenarios';

export const GAME_SCENARIOS: GameScenario[] = buildDifficultyScenarios().filter(
  (scenario) => scenario.subjectCode === 'CP1'
);

/** Build-time/runtime content audit used to catch incomplete scenario additions early. */
export const GAME_SCENARIO_VALIDATION_ISSUES = validateGameScenarios(GAME_SCENARIOS);

if (process.env.NODE_ENV !== 'production' && GAME_SCENARIO_VALIDATION_ISSUES.length > 0) {
  console.error('[SmartLearn] Adventure content validation failed:', GAME_SCENARIO_VALIDATION_ISSUES);
}
