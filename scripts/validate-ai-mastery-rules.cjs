#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');

// Resolve @/* path aliases when loading TS modules directly in Node
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(root, 'src', request.slice(2));
    for (const candidate of [mapped, `${mapped}.ts`, `${mapped}.tsx`, path.join(mapped, 'index.ts')]) {
      if (fs.existsSync(candidate)) {
        return originalResolve.call(this, candidate, parent, isMain, options);
      }
    }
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

const { CANONICAL_TOPICS } = require(path.join(root, 'src/lib/constants.ts'));
const {
  PROGRAM_COMPETENCIES,
  CANONICAL_SYLLABUS_ALIGNMENTS,
} = require(path.join(root, 'src/lib/ai/syllabus.ts'));
const {
  evaluateTopicMastery,
  buildStudentLearningNeedsReport,
} = require(path.join(root, 'src/lib/ai/mastery-engine.ts'));

// 1. Every canonical topic must have a syllabus alignment, valid CLO, valid weeks, and valid POs
const compIds = new Set(PROGRAM_COMPETENCIES.map((c) => c.id));
assert.equal(CANONICAL_SYLLABUS_ALIGNMENTS.length, CANONICAL_TOPICS.length, 'Every canonical topic must have a syllabus alignment');

for (const topic of CANONICAL_TOPICS) {
  const align = CANONICAL_SYLLABUS_ALIGNMENTS.find((a) => a.topicId === topic.id);
  assert.ok(align, `Missing syllabus alignment for ${topic.id}`);
  assert.equal(align.subjectCode, topic.subject_code, `Subject code mismatch for ${topic.id}`);
  assert.ok(align.cloCode && align.cloStatement, `Missing CLO for ${topic.id}`);
  assert.ok(align.competencyIds.length > 0, `Missing Program Competencies for ${topic.id}`);
  for (const cid of align.competencyIds) {
    assert.ok(compIds.has(cid), `Unknown competency ${cid} on ${topic.id}`);
  }
  assert.ok(align.weekStart >= 1 && align.weekEnd <= 18 && align.weekEnd >= align.weekStart, `Invalid week range for ${topic.id}`);
}

// 2. Mastery Rule Gating: Novice -> Easy only
const noviceEval = evaluateTopicMastery({
  topicId: 'cp1_variables',
  realmProgress: {},
  syllabusWindow: { activeTerm: 'prelim', activeWeek: 2 },
});
assert.deepEqual(noviceEval.unlockedTiers, ['easy']);
assert.equal(noviceEval.recommendedTier, 'easy');
assert.equal(noviceEval.masteryLevel, 'novice');
assert.equal(noviceEval.timeStatus, 'current');
assert.equal(noviceEval.isCurrentLearningNeed, true);

// 3. Passing Easy with >= 60% unlocks Intermediate (and recommends Intermediate)
const developingEval = evaluateTopicMastery({
  topicId: 'cp1_variables',
  realmProgress: {
    'cp1_variables__easy::struggling': {
      completed: true,
      bestScore: 80,
      xp: 40,
      stars: 2,
      relicUnlocked: false,
      attempts: 1,
      lastPlayedAt: new Date().toISOString(),
    },
  },
  syllabusWindow: { activeTerm: 'prelim', activeWeek: 2 },
});
assert.deepEqual(developingEval.unlockedTiers, ['easy', 'intermediate']);
assert.equal(developingEval.recommendedTier, 'intermediate');
assert.equal(developingEval.masteryLevel, 'developing');

// 4. Passing Intermediate with >= 75% unlocks Advanced (and recommends Advanced)
const proficientEval = evaluateTopicMastery({
  topicId: 'cp1_variables',
  realmProgress: {
    'cp1_variables__easy::struggling': {
      completed: true,
      bestScore: 80,
      xp: 40,
      stars: 2,
      relicUnlocked: false,
      attempts: 1,
      lastPlayedAt: new Date().toISOString(),
    },
    'cp1_variables__intermediate::moderate': {
      completed: true,
      bestScore: 80,
      xp: 60,
      stars: 2,
      relicUnlocked: false,
      attempts: 1,
      lastPlayedAt: new Date().toISOString(),
    },
  },
  syllabusWindow: { activeTerm: 'prelim', activeWeek: 2 },
});
assert.deepEqual(proficientEval.unlockedTiers, ['easy', 'intermediate', 'advanced']);
assert.equal(proficientEval.recommendedTier, 'advanced');
assert.equal(proficientEval.masteryLevel, 'proficient');

// 5. Passing Advanced with >= 90% achieves Mastered
const masteredEval = evaluateTopicMastery({
  topicId: 'cp1_variables',
  realmProgress: {
    'cp1_variables__easy::struggling': {
      completed: true,
      bestScore: 100,
      xp: 50,
      stars: 3,
      relicUnlocked: true,
      attempts: 1,
      lastPlayedAt: new Date().toISOString(),
    },
    'cp1_variables__intermediate::moderate': {
      completed: true,
      bestScore: 90,
      xp: 70,
      stars: 3,
      relicUnlocked: true,
      attempts: 1,
      lastPlayedAt: new Date().toISOString(),
    },
    'cp1_variables__advanced::confident': {
      completed: true,
      bestScore: 90,
      xp: 90,
      stars: 3,
      relicUnlocked: true,
      attempts: 1,
      lastPlayedAt: new Date().toISOString(),
    },
  },
  syllabusWindow: { activeTerm: 'prelim', activeWeek: 2 },
});
assert.equal(masteredEval.masteryLevel, 'mastered');
assert.equal(masteredEval.isCurrentLearningNeed, false);

// 6. Time-aligned prioritization & automatic future-week locking
const report = buildStudentLearningNeedsReport({
  realmProgress: {},
  syllabusWindow: { activeTerm: 'prelim', activeWeek: 1 },
});
assert.equal(report.competencySummaries.length, PROGRAM_COMPETENCIES.length);
assert.ok(report.priorityLearningNeeds.length > 0, 'Should identify current-period learning needs');
assert.ok(
  report.priorityLearningNeeds.every((item) => item.isRealmOpen && (item.timeStatus === 'current' || item.timeStatus === 'overdue')),
  'Priority learning needs must be open and aligned to current or overdue syllabus periods'
);
const week1Eval = report.topicEvaluations.find((t) => t.topicId === 'cp1_variables');
const week4Eval = report.topicEvaluations.find((t) => t.topicId === 'cp1_conditionals');
const week13Eval = report.topicEvaluations.find((t) => t.topicId === 'cp1_arrays');
assert.equal(week1Eval.isRealmOpen, true, 'Week 1-3 realm must be open in Week 1');
assert.equal(week4Eval.isRealmOpen, false, 'Week 4-6 realm must be auto-locked in Week 1');
assert.equal(week13Eval.isRealmOpen, false, 'Week 13-18 realm must be auto-locked in Week 1');

// 7. Professor manual Open / Lock (not opened) / Close (ended) overrides
const manualOpenAlignments = CANONICAL_SYLLABUS_ALIGNMENTS.map((a) =>
  a.topicId === 'cp1_conditionals'
    ? { ...a, accessMode: 'open' }
    : a.topicId === 'cp1_variables'
      ? { ...a, accessMode: 'locked' }
      : a.topicId === 'cp1_loops'
        ? { ...a, accessMode: 'closed' }
        : a
);
const overrideReport = buildStudentLearningNeedsReport({
  realmProgress: {},
  syllabusWindow: { activeTerm: 'prelim', activeWeek: 1 },
  alignments: manualOpenAlignments,
});
assert.equal(overrideReport.topicEvaluations.find((t) => t.topicId === 'cp1_conditionals').isRealmOpen, true, 'Manual open override must open future realm');
assert.equal(overrideReport.topicEvaluations.find((t) => t.topicId === 'cp1_variables').isRealmOpen, false, 'Manual lock override must hold back current realm');
assert.equal(overrideReport.topicEvaluations.find((t) => t.topicId === 'cp1_variables').accessMode, 'locked');
assert.equal(overrideReport.topicEvaluations.find((t) => t.topicId === 'cp1_loops').isRealmOpen, false, 'Manual close override must close realm');
assert.equal(overrideReport.topicEvaluations.find((t) => t.topicId === 'cp1_loops').accessMode, 'closed');

console.log(
  `PASS: AI Competency & Mastery Rules validated (${CANONICAL_SYLLABUS_ALIGNMENTS.length} syllabus topics, ${PROGRAM_COMPETENCIES.length} program competencies, tier gating, and time-aligned prioritization).`
);
