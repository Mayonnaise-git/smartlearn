/**
 * Automated Verification & 10,000-Run Monte Carlo Combat Simulation Suite
 * for Realm 03: Looping Labyrinth Balance Sheet.
 *
 * Run with: npx tsx scripts/test-labyrinth-combat.ts
 */

import assert from 'node:assert/strict';
import type { GameDifficultyTier } from '../src/lib/game-engine/types';
import {
  AERIAL_PITY_THRESHOLD,
  LABYRINTH_ATTACK_DISTRIBUTION,
  LABYRINTH_TIER_CANNON_CONFIG,
  rollCannonAttackOutcome,
  type CannonAttackOutcomeType,
} from '../src/lib/game-engine/labyrinth-combat-config';
import {
  calculateFlatCannonDamage,
  createLabyrinthSimState,
  selectAerialTargets,
  stepLabyrinthSimulation,
  triggerAnswerCannonAttack,
} from '../src/lib/game-engine/labyrinth-engine';
import { generateLabyrinthQuestionDeck } from '../src/lib/game-engine/looping-labyrinth-bank';

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

console.log('=== 1. Base Probability Distribution (100,000 Independent Rolls) ===');
{
  const rng = createMulberry32(20260401);
  const TRIALS = 100_000;
  const counts: Record<CannonAttackOutcomeType, number> = {
    single: 0,
    double: 0,
    triple: 0,
    quad: 0,
    penta: 0,
    aerial: 0,
  };
  for (let i = 0; i < TRIALS; i++) {
    const res = rollCannonAttackOutcome(0, rng);
    counts[res.outcome.type]++;
  }
  for (const entry of LABYRINTH_ATTACK_DISTRIBUTION) {
    const observedPct = (counts[entry.type] / TRIALS) * 100;
    const diff = Math.abs(observedPct - entry.weight);
    console.log(
      `  ${entry.label.padEnd(28)} expected=${entry.weight.toFixed(1)}%  observed=${observedPct.toFixed(2)}%  (Δ ${diff.toFixed(2)}%)`
    );
    assert(diff <= 0.6, `Base distribution mismatch for ${entry.type}: ${observedPct}%`);
  }
}

console.log('\n=== 2. Soft Pity, MCQ-Only Deck Counts & Wrong-Answer Cannon Jam ===');
{
  // Soft pity after 5 non-aerials
  const pityRes = rollCannonAttackOutcome(AERIAL_PITY_THRESHOLD, () => 0.0);
  assert.equal(pityRes.outcome.type, 'aerial');
  assert.equal(pityRes.triggeredByPity, true);
  assert.equal(pityRes.nextConsecutiveNonAerial, 0);

  // Exact 10 / 15 / 20 MCQ-only decks
  for (const [tier, expected] of [
    ['easy', 10],
    ['intermediate', 15],
    ['advanced', 20],
  ] as const) {
    const deck = generateLabyrinthQuestionDeck(tier);
    assert.equal(deck.length, expected, `${tier} deck must have ${expected} questions`);
    assert(
      deck.every((q) => q.format === 'mcq' && Array.isArray(q.options) && q.options.length === 4),
      `${tier} deck must be 100% MCQ with 4 options`
    );
  }

  // Wrong answer causes 0 damage + Cannon Jam + does not alter pity
  const sim = createLabyrinthSimState('easy');
  stepLabyrinthSimulation(sim, 0.1);
  assert(sim.enemies.length >= 1, 'Wave 1 should spawn at t=0');
  const hpBefore = sim.enemies[0].hp;
  const jamRes = triggerAnswerCannonAttack(sim, false, 1, () => 0.5);
  assert.equal(jamRes.jammed, true);
  assert.equal(jamRes.shotCount, 0);
  assert.equal(sim.queuedShots.length, 0);
  assert.equal(sim.consecutiveNonAerial, 0);
  assert.equal(sim.cannonJamTimerSec, LABYRINTH_TIER_CANNON_CONFIG.easy.wrongAnswerJamSec);
  stepLabyrinthSimulation(sim, 0.5);
  assert.equal(sim.enemies[0].hp, hpBefore, 'Wrong answer must deal 0 damage');

  // Duplicate answerSeqId guard
  const dupRes = triggerAnswerCannonAttack(sim, true, 1, () => 0.5);
  assert.equal(dupRes.triggered, false, 'Duplicate answerSeqId must be blocked');

  // Aerial target cap (no fake targets)
  const aerialTargets = selectAerialTargets(sim.enemies, 5);
  assert.equal(aerialTargets.length, sim.enemies.length);

  // Flat damage strictly within tier min/max
  for (const tier of ['easy', 'intermediate', 'advanced'] as const) {
    const cfg = LABYRINTH_TIER_CANNON_CONFIG[tier];
    for (let i = 0; i < 50; i++) {
      const d = calculateFlatCannonDamage(tier, 'direct', i % 2 === 0);
      assert(d >= cfg.directHitMin && d <= cfg.directHitMax);
    }
  }
  console.log('  PASS: Soft pity, 10/15/20 MCQ-only decks, 0-damage Cannon Jam, duplicate guard, flat damage bounds.');
}

interface ProfileSimSummary {
  tier: GameDifficultyTier;
  profileLabel: string;
  runs: number;
  winRatePct: number;
  avgBastionHpWin: number;
  avgBastionHpAll: number;
  avgBossKillSec: number;
  overtimeUsedPct: number;
  avgEnemiesReachedBastion: number;
  pityAdjustedAerialPct: number;
}

function runMonteCarlo(
  tier: GameDifficultyTier,
  profileLabel: string,
  accuracyMin: number,
  accuracyMax: number,
  runs: number,
  seed: number
): ProfileSimSummary {
  const rng = createMulberry32(seed);
  const cfg = LABYRINTH_TIER_CANNON_CONFIG[tier];
  const DT = 0.25; // 250ms deterministic simulation tick (exact spawn, movement, travel & attack math)

  let wins = 0;
  let totalBastionHpWin = 0;
  let totalBastionHpAll = 0;
  let bossKillCount = 0;
  let totalBossKillSec = 0;
  let overtimeUsed = 0;
  let totalEnemiesReached = 0;
  let totalCorrectRolls = 0;
  let totalAerialRolls = 0;

  for (let r = 0; r < runs; r++) {
    const sim = createLabyrinthSimState(tier);
    const acc = accuracyMin + rng() * (accuracyMax - accuracyMin);
    let mainRemaining = cfg.questionBudget;
    let inReserve = false;
    let reserveRemaining = 0;
    let answerSeq = 0;

    // First question thinking time (6–10s) + 0.7s anti-mash
    let nextAnswerAtSec = cfg.antiMashLockSec + 6 + rng() * 4;
    let safetySteps = 0;

    while (sim.status === 'running' && safetySteps < 2000) {
      safetySteps++;
      stepLabyrinthSimulation(sim, DT);
      if (sim.status !== 'running') break;

      const hasQuestions = mainRemaining > 0 || (inReserve && reserveRemaining > 0);
      if (
        !hasQuestions &&
        sim.queuedShots.length === 0 &&
        sim.projectiles.length === 0 &&
        (sim.enemies.length > 0 || sim.pendingSpawns.length > 0)
      ) {
        // Out of all main + 5 reserve shells with enemies alive -> avatar flees (Defeat)
        sim.status = 'defeat';
        break;
      }

      if (
        hasQuestions &&
        sim.elapsedSec >= nextAnswerAtSec &&
        sim.cannonJamTimerSec <= 0
      ) {
        const isCorrect = rng() < acc;
        answerSeq++;

        let extraReloadSec = 0;
        if (!inReserve) {
          mainRemaining--;
          if (mainRemaining === 0) {
            // Avatar finds +5 extra uncredited reserve shells and reloads (2.1s)
            inReserve = true;
            reserveRemaining = cfg.extraReserveShots;
            overtimeUsed++;
            extraReloadSec = 2.1;
          }
        } else {
          reserveRemaining--;
        }

        const res = triggerAnswerCannonAttack(sim, isCorrect, answerSeq, rng);
        if (isCorrect && res.triggered) {
          totalCorrectRolls++;
          if (res.outcomeType === 'aerial') totalAerialRolls++;
        }

        const thinkSec = 6 + rng() * 4;
        const postDelay = isCorrect ? 0.9 : cfg.wrongAnswerJamSec;
        nextAnswerAtSec = sim.elapsedSec + postDelay + extraReloadSec + cfg.antiMashLockSec + thinkSec;
      }
    }

    if (sim.status === 'victory') {
      wins++;
      totalBastionHpWin += sim.bastionHp;
    }
    totalBastionHpAll += sim.bastionHp;
    if (sim.bossKillElapsedSec !== null) {
      bossKillCount++;
      totalBossKillSec += sim.bossKillElapsedSec;
    }
    totalEnemiesReached += sim.enemiesReachedBastion;
  }

  return {
    tier,
    profileLabel,
    runs,
    winRatePct: (wins / runs) * 100,
    avgBastionHpWin: wins > 0 ? totalBastionHpWin / wins : 0,
    avgBastionHpAll: totalBastionHpAll / runs,
    avgBossKillSec: bossKillCount > 0 ? totalBossKillSec / bossKillCount : 0,
    overtimeUsedPct: (overtimeUsed / runs) * 100,
    avgEnemiesReachedBastion: totalEnemiesReached / runs,
    pityAdjustedAerialPct:
      totalCorrectRolls > 0 ? (totalAerialRolls / totalCorrectRolls) * 100 : 0,
  };
}

console.log('\n=== 3. 10,000 Monte Carlo Combat Simulations Per Difficulty (30,000 Total) ===');
const RUNS_PER_PROFILE = 3334; // 3 profiles × 3,334 = 10,002 simulations per difficulty!
const tiers: GameDifficultyTier[] = ['easy', 'intermediate', 'advanced'];
const profiles = [
  { label: 'Strong (85%)', min: 0.85, max: 0.85 },
  { label: 'Average (70%)', min: 0.70, max: 0.70 },
  { label: 'Spammer (25-40%)', min: 0.25, max: 0.40 },
];

for (let t = 0; t < tiers.length; t++) {
  const tier = tiers[t];
  console.log(`\n--- ${tier.toUpperCase()} TIER (${RUNS_PER_PROFILE * profiles.length} runs) ---`);
  for (let p = 0; p < profiles.length; p++) {
    const prof = profiles[p];
    const summary = runMonteCarlo(
      tier,
      prof.label,
      prof.min,
      prof.max,
      RUNS_PER_PROFILE,
      1000 + t * 100 + p * 17
    );
    console.log(
      `  ${summary.profileLabel.padEnd(18)} | Win: ${summary.winRatePct
        .toFixed(1)
        .padStart(5)}% | BastionHP(win): ${summary.avgBastionHpWin
        .toFixed(1)
        .padStart(5)} | BossKill: ${summary.avgBossKillSec
        .toFixed(1)
        .padStart(5)}s | OT: ${summary.overtimeUsedPct
        .toFixed(1)
        .padStart(5)}% | GateHits: ${summary.avgEnemiesReachedBastion.toFixed(
        2
      )} | Aerial(pity): ${summary.pityAdjustedAerialPct.toFixed(1)}%`
    );
  }
}

console.log('\nAll Realm 03 Balance Sheet & Monte Carlo checks completed.');
