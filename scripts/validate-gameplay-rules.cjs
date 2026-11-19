#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');

require.extensions['.ts'] = function (module, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  module._compile(output.outputText, filename);
};

const { recordRealmCompletion, recordFailedRealmAttempt, starsForScore, xpForScore } =
  require(path.join(root, 'src/lib/game-engine/progress.ts'));
const { applyAnswerOutcome } =
  require(path.join(root, 'src/lib/game-engine/run-rules.ts'));

assert.equal(starsForScore(20), 0);
assert.equal(starsForScore(59), 0);
assert.equal(starsForScore(60), 1);
assert.equal(starsForScore(75), 2);
assert.equal(starsForScore(90), 3);
assert.equal(xpForScore(2, 10), 20);
assert.equal(xpForScore(8, 10), 80);

let run = { hearts: 3, score: 0 };
run = applyAnswerOutcome(run, false);
assert.deepEqual(run, { hearts: 2, score: 0, isGameOver: false });
run = applyAnswerOutcome(run, true);
assert.deepEqual(run, { hearts: 2, score: 1, isGameOver: false });
run = applyAnswerOutcome(run, false);
assert.deepEqual(run, { hearts: 1, score: 1, isGameOver: false });
run = applyAnswerOutcome(run, false);
assert.deepEqual(run, { hearts: 0, score: 1, isGameOver: true });

const first = recordRealmCompletion({
  profileId: 'test-student', scenarioId: 'topic__advanced', correctCount: 8, totalStages: 10,
  relicName: 'Test Relic', existingProgress: {},
});
assert.equal(first.currentResult.scorePercentage, 80);
assert.equal(first.currentResult.stars, 2);
assert.equal(first.currentResult.xpEarned, 80);
assert.equal(first.updatedRecord.completed, true);
assert.equal(first.updatedRecord.relicUnlocked, false);

const replay = recordRealmCompletion({
  profileId: 'test-student', scenarioId: 'topic__advanced', correctCount: 8, totalStages: 10,
  relicName: 'Test Relic', existingProgress: first.allProgress,
});
assert.equal(replay.currentResult.xpEarned, 0, 'same-score replay must not farm XP');

const improved = recordRealmCompletion({
  profileId: 'test-student', scenarioId: 'topic__advanced', correctCount: 9, totalStages: 10,
  relicName: 'Test Relic', existingProgress: replay.allProgress,
});
assert.equal(improved.currentResult.xpEarned, 10, 'only the personal-best XP difference is granted');
assert.equal(improved.currentResult.stars, 3);
assert.equal(improved.updatedRecord.relicUnlocked, true);

const failed = recordFailedRealmAttempt({
  scenarioId: 'topic__advanced', correctCount: 2, totalStages: 10,
  existingProgress: improved.allProgress,
});
assert.equal(failed['topic__advanced'].xp, improved.updatedRecord.xp);
assert.equal(failed['topic__advanced'].stars, 3);
assert.equal(failed['topic__advanced'].completed, true);
assert.equal(failed['topic__advanced'].attempts, improved.updatedRecord.attempts + 1);

console.log('PASS: 3-mistake game-over rule, star thresholds, XP personal-best rewards, replay protection, relic unlock, and failed-run preservation.');
