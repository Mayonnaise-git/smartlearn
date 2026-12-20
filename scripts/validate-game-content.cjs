#!/usr/bin/env node
/**
 * SmartLearn authored game-content release check.
 * Uses the project's existing TypeScript devDependency; no extra package needed.
 */
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const projectRoot = path.resolve(__dirname, '..');
const originalResolve = Module._resolveFilename;

Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    request = path.join(projectRoot, 'src', request.slice(2));
  }
  return originalResolve.call(this, request, parent, isMain, options);
};

require.extensions['.ts'] = function (module, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  module._compile(output.outputText, filename);
};

const {
  GAME_SCENARIOS,
  GAME_SCENARIO_VALIDATION_ISSUES,
} = require(path.join(projectRoot, 'src/lib/game-engine/scenarios.ts'));
const {
  evaluateStageDecision,
} = require(path.join(projectRoot, 'src/lib/game-engine/evaluate-stage.ts'));

const failures = [...GAME_SCENARIO_VALIDATION_ISSUES];
let stageCount = 0;
let optionCount = 0;
const coverage = {};
const tierEncounterTotals = { easy: 0, intermediate: 0, advanced: 0 };
const topicEncounterTotals = {};

for (const scenario of GAME_SCENARIOS) {
  coverage[scenario.subjectCode] = (coverage[scenario.subjectCode] || 0) + 1;
  tierEncounterTotals[scenario.difficultyTier] += scenario.stages.length;
  topicEncounterTotals[scenario.topicId] = (topicEncounterTotals[scenario.topicId] || 0) + scenario.stages.length;

  for (const stage of scenario.stages) {
    stageCount += 1;

    for (const option of stage.environment.config.options) {
      optionCount += 1;
      const evaluated = evaluateStageDecision(stage, option.id);

      if (!evaluated) {
        failures.push({
          scenarioId: scenario.id,
          stageId: stage.id,
          message: `Mechanic did not evaluate option ${option.id}.`,
        });
      } else if (evaluated.isCorrect !== option.isCorrect) {
        failures.push({
          scenarioId: scenario.id,
          stageId: stage.id,
          message: `Mechanic result disagrees with authored correctness for option ${option.id}.`,
        });
      }
    }
  }
}

console.log('SmartLearn authored game-content validation');
console.log(`Scenarios: ${GAME_SCENARIOS.length}`);
console.log(`Stages: ${stageCount}`);
console.log(`Answer options evaluated: ${optionCount}`);
console.log(`Tier encounter totals: Difficult=${tierEncounterTotals.easy}, Need Practice=${tierEncounterTotals.intermediate}, Confident=${tierEncounterTotals.advanced}`);
console.log(`Total encounters: ${Object.values(tierEncounterTotals).reduce((sum, count) => sum + count, 0)}`);
console.log(`Topics with expected 23 encounters: ${Object.values(topicEncounterTotals).filter((count) => count === 23).length}/${Object.keys(topicEncounterTotals).length}`);
console.log(`Scenario coverage: ${Object.entries(coverage).map(([code, count]) => `${code}=${count}`).join(', ')}`);
console.log(`Validation issues: ${failures.length}`);

if (failures.length) {
  for (const issue of failures) {
    console.error(`- ${issue.scenarioId}${issue.stageId ? ` / ${issue.stageId}` : ''}: ${issue.message}`);
  }
  process.exitCode = 1;
} else {
  console.log('PASS: all authored scenarios, maps, stages, and mechanic answers passed.');
}
