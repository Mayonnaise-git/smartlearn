import type { GameScenario, StageConfig } from './types';
import { isRegisteredMechanic } from './mechanics/registry';
import {
  getAuthoredExplorationMap,
  hasAuthoredExplorationMap,
  validateExplorationMapConfig,
} from './exploration-maps';
import { CANONICAL_TOPICS } from '@/lib/constants';

export interface GameContentIssue {
  scenarioId: string;
  stageId?: string;
  message: string;
}

/**
 * Validates all authored Adventure Mode content at the release boundary.
 * Missing map data is an error (rather than silently using the generic fallback).
 */
export function validateGameScenarios(scenarios: GameScenario[]): GameContentIssue[] {
  const issues: GameContentIssue[] = [];
  const scenarioIds = new Set<string>();
  const topicTiers = new Map<string, Set<string>>();

  for (const scenario of scenarios) {
    const add = (message: string) => issues.push({ scenarioId: scenario.id || '(missing scenario id)', message });
    if (!scenario.id?.trim()) add('Scenario ID is required.');
    if (scenarioIds.has(scenario.id)) add('Duplicate scenario ID.');
    scenarioIds.add(scenario.id);

    if (!['CP1', 'DS', 'DBM'].includes(scenario.subjectCode)) {
      add('Unsupported subject code.');
    }
    if (!scenario.topicId?.trim()) {
      add('Topic ID is required.');
    } else {
      const canonicalTopic = CANONICAL_TOPICS.find((topic) => topic.id === scenario.topicId);
      if (!canonicalTopic) {
        add(`Unknown canonical topic: ${scenario.topicId}.`);
      } else if (canonicalTopic.subject_code !== scenario.subjectCode) {
        add(`Scenario subject ${scenario.subjectCode} does not match topic subject ${canonicalTopic.subject_code}.`);
      }
      const tiers = topicTiers.get(scenario.topicId) ?? new Set<string>();
      if (!scenario.difficultyTier) add('Scenario must declare a difficulty tier.');
      else if (tiers.has(scenario.difficultyTier)) add(`Duplicate ${scenario.difficultyTier} variant for topic ${scenario.topicId}.`);
      else tiers.add(scenario.difficultyTier);
      topicTiers.set(scenario.topicId, tiers);
    }

    if (!scenario.title?.trim()) add('Scenario title is required.');
    if (!scenario.realmName?.trim()) add('Realm name is required.');
    if (!scenario.introStory?.trim()) add('Intro story is required.');
    if (!scenario.learningObjective?.trim()) add('Scenario learning objective is required.');
    if (!scenario.relicReward?.id?.trim() || !scenario.relicReward?.name?.trim()) {
      add('Relic reward requires an ID and name.');
    }
    if (!Array.isArray(scenario.stages) || !scenario.stages.length) {
      add('Scenario must contain at least one stage.');
      continue;
    }

    const expectedStages = scenario.difficultyTier === 'easy' ? 5 : scenario.difficultyTier === 'intermediate' ? 8 : 10;
    if (scenario.stages.length !== expectedStages) {
      add(`Expected ${expectedStages} encounters for ${scenario.difficultyTier}, found ${scenario.stages.length}.`);
    }

    const stageIds = new Set<string>();
    const stageNumbers = new Set<number>();
    scenario.stages.forEach((stage) => {
      if (!stage.environment || !isRegisteredMechanic(stage.environment.type)) {
        issues.push({
          scenarioId: scenario.id,
          stageId: stage.id,
          message: `Unregistered or missing game mechanic: ${String(stage.environment?.type)}.`,
        });
      } else {
        if (!hasAuthoredExplorationMap(scenario.id, stage.id)) {
          issues.push({
            scenarioId: scenario.id,
            stageId: stage.id,
            message: 'No authored exploration map exists for this stage; the renderer would otherwise use a generic fallback.',
          });
        } else {
          const mapIssues = validateExplorationMapConfig(getAuthoredExplorationMap(scenario.id, stage.id)!);
          mapIssues.forEach((issue) => issues.push({
            scenarioId: scenario.id,
            stageId: stage.id,
            message: `Invalid exploration map: ${issue.message}`,
          }));
        }
      }
      issues.push(...validateStage(scenario.id, stage, stageIds, stageNumbers));
    });
  }
  for (const topic of CANONICAL_TOPICS) {
    const tiers = topicTiers.get(topic.id) ?? new Set<string>();
    for (const tier of ['easy', 'intermediate', 'advanced']) {
      if (!tiers.has(tier)) issues.push({ scenarioId: topic.id, message: `Missing ${tier} difficulty variant.` });
    }
  }
  return issues;
}

function validateStage(
  scenarioId: string,
  stage: StageConfig,
  stageIds: Set<string>,
  stageNumbers: Set<number>
): GameContentIssue[] {
  const issues: GameContentIssue[] = [];
  const add = (message: string) => issues.push({ scenarioId, stageId: stage.id, message });
  if (!stage.id?.trim()) add('Stage ID is required.');
  if (stageIds.has(stage.id)) add('Duplicate stage ID within scenario.');
  stageIds.add(stage.id);
  if (!Number.isInteger(stage.stageNumber) || stage.stageNumber < 1) add('Stage number must be a positive integer.');
  if (stageNumbers.has(stage.stageNumber)) add(`Duplicate stage number: ${stage.stageNumber}.`);
  stageNumbers.add(stage.stageNumber);
  if (!stage.title?.trim()) add('Stage title is required.');
  if (!stage.storyNarrative?.trim()) add('Stage story narrative is required.');
  if (!stage.learningObjective?.trim()) add('Stage learning objective is required.');
  if (!stage.codeSnippet?.code?.trim()) add('Code/example snippet is required.');

  const options = stage.environment?.config?.options;
  if (!Array.isArray(options)) {
    add('Mechanic configuration must provide an options array.');
    return issues;
  }
  if (options.length < 2) add('Each stage must offer at least two answer choices.');
  if (options.filter((option) => option.isCorrect).length !== 1) {
    add('Each stage must have exactly one correct answer.');
  }

  const optionIds = new Set<string>();
  options.forEach((option) => {
    if (!option.id?.trim()) add('Every answer option needs an ID.');
    if (optionIds.has(option.id)) add(`Duplicate answer option ID: ${option.id}.`);
    optionIds.add(option.id);
    if (!option.label?.trim()) add(`Option ${option.id} has no label.`);
    if (!option.explanation?.trim()) add(`Option ${option.id} has no explanation.`);
    if (!option.outcomeFeedback?.trim()) add(`Option ${option.id} has no outcome feedback.`);
  });

  if (stage.environment.type === 'path_selection') {
    stage.environment.config.options.forEach((option) => {
      if (!option.destinationNode?.trim()) add(`Path option ${option.id} has no destination node.`);
      if (!option.codeAction?.trim()) add(`Path option ${option.id} has no code action.`);
    });
  }

  if (stage.environment.type === 'loop_maze') {
    stage.environment.config.options.forEach((option) => {
      if (!Number.isFinite(option.iterations) || option.iterations < 0) add(`Loop option ${option.id} has an invalid iteration count.`);
      if (!Number.isFinite(option.finalVariableValue)) add(`Loop option ${option.id} has an invalid final value.`);
      if (!Array.isArray(option.stepTrace)) add(`Loop option ${option.id} needs a step trace array.`);
      option.stepTrace?.forEach((step) => {
        if (!Number.isInteger(step.iterationIndex) || step.iterationIndex < 1) add(`Loop option ${option.id} has an invalid trace index.`);
        if (!Number.isFinite(step.variableValue)) add(`Loop option ${option.id} has an invalid trace variable value.`);
      });
    });
  }

  if (stage.environment.type === 'sequence_pipeline') {
    stage.environment.config.options.forEach((option) => {
      if (!option.codeExpression?.trim()) add(`Sequence option ${option.id} has no code expression.`);
      if (!option.resultingState || typeof option.resultingState !== 'object' ||
          Object.keys(option.resultingState).length === 0) {
        add(`Sequence option ${option.id} must define a resulting state.`);
      }
    });
  }
  return issues;
}
