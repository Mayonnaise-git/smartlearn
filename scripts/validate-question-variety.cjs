#!/usr/bin/env node
// Detect repeated learning questions within a single playable realm.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) request = path.join(root, 'src', request.slice(2));
  return originalResolve.call(this, request, parent, isMain, options);
};
require.extensions['.ts'] = function (module, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  module._compile(output.outputText, filename);
};
const { GAME_SCENARIOS } = require(path.join(root, 'src/lib/game-engine/scenarios.ts'));
let repeated = 0;
for (const scenario of GAME_SCENARIOS) {
  const seen = new Map();
  const seenChoiceSets = new Map();
  const expected = scenario.difficultyTier === 'easy' ? 5
    : scenario.difficultyTier === 'intermediate' ? 8 : 10;
  if (scenario.stages.length !== expected) {
    repeated += 1;
    console.error(`COUNT: ${scenario.id} expected ${expected}, got ${scenario.stages.length}`);
  }
  for (const stage of scenario.stages) {
    const question = stage.learningObjective.trim().toLowerCase();
    const code = stage.codeSnippet.code.trim().toLowerCase();
    const key = `${question}::${code}`;
    if (seen.has(key)) {
      repeated += 1;
      console.error(`REPEATED QUESTION: ${scenario.id} / ${stage.id} duplicates ${seen.get(key)}`);
    } else seen.set(key, stage.id);

    const options = stage.environment?.config?.options || [];
    const labels = options.map((option) => String(option.label).trim().toLowerCase());
    const choiceSet = [...labels].sort().join('::');
    if (options.length !== 3 || new Set(labels).size !== 3 || options.filter((option) => option.isCorrect).length !== 1) {
      repeated += 1;
      console.error(`INVALID ANSWER SET: ${scenario.id} / ${stage.id} must have 3 distinct choices and exactly 1 correct answer`);
    }
    if (seenChoiceSets.has(choiceSet)) {
      repeated += 1;
      console.error(`REPEATED ANSWER CHOICES: ${scenario.id} / ${stage.id} duplicates ${seenChoiceSets.get(choiceSet)}`);
    } else seenChoiceSets.set(choiceSet, stage.id);
  }
}
console.log(`Question-variety audit: ${repeated} repeated encounter(s) across ${GAME_SCENARIOS.length} scenarios.`);
if (repeated) process.exitCode = 1;
else console.log('PASS: every realm has its required encounter count; every encounter has a distinct question, code sample, and answer-choice set with exactly one correct answer.');
