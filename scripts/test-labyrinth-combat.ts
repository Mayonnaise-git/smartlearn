import assert from 'node:assert/strict';
import {
  AERIAL_PITY_THRESHOLD,
  LABYRINTH_ATTACK_DISTRIBUTION,
  LABYRINTH_CANNON_CONFIG,
  rollCannonAttackOutcome,
} from '../src/lib/game-engine/labyrinth-combat-config';
import {
  calculateDynamicCannonDamage,
  createLabyrinthSimState,
  selectAerialTargets,
  stepLabyrinthSimulation,
  triggerAnswerCannonAttack,
} from '../src/lib/game-engine/labyrinth-engine';

console.log('=== 1. PROBABILITY WEIGHTS & 100,000-ROLL SIMULATION ===');
const totalWeight = LABYRINTH_ATTACK_DISTRIBUTION.reduce((s, e) => s + e.weight, 0);
assert.equal(totalWeight, 100, 'Attack distribution weights must total exactly 100%');

const N = 100_000;
const counts: Record<string, number> = {
  single: 0,
  double: 0,
  triple: 0,
  quad: 0,
  penta: 0,
  aerial: 0,
};

// Test base distribution (pity counter fixed at 0 to isolate base weights)
for (let i = 0; i < N; i++) {
  const res = rollCannonAttackOutcome(0);
  counts[res.outcome.type]++;
  assert.equal(res.triggeredByPity, false);
}

for (const entry of LABYRINTH_ATTACK_DISTRIBUTION) {
  const observedPct = (counts[entry.type] / N) * 100;
  const diff = Math.abs(observedPct - entry.weight);
  console.log(
    `  ${entry.label.padEnd(28)} expected=${entry.weight.toFixed(1)}%  observed=${observedPct.toFixed(2)}%  (delta=${diff.toFixed(2)}%)`
  );
  assert.ok(diff < 0.8, `Expected ${entry.type} near ${entry.weight}%, got ${observedPct.toFixed(2)}%`);
}

console.log('\n=== 2. AERIAL SOFT PITY SYSTEM VERIFICATION ===');
// Force 5 consecutive non-aerial rolls (rng = 0.0 -> 'single'), verify 6th is guaranteed aerial
let streak = 0;
for (let i = 1; i <= AERIAL_PITY_THRESHOLD; i++) {
  const r = rollCannonAttackOutcome(streak, () => 0.0);
  assert.equal(r.outcome.type, 'single');
  assert.equal(r.triggeredByPity, false);
  streak = r.nextConsecutiveNonAerial;
  assert.equal(streak, i);
}
const sixth = rollCannonAttackOutcome(streak, () => 0.0);
assert.equal(sixth.outcome.type, 'aerial', '6th roll after 5 non-aerials MUST be aerial');
assert.equal(sixth.triggeredByPity, true, '6th roll MUST report triggeredByPity=true');
assert.equal(sixth.nextConsecutiveNonAerial, 0, 'Pity counter MUST reset to 0 after aerial');

// Verify natural aerial roll resets counter immediately
const natAerial = rollCannonAttackOutcome(3, () => 0.95);
assert.equal(natAerial.outcome.type, 'aerial');
assert.equal(natAerial.triggeredByPity, false);
assert.equal(natAerial.nextConsecutiveNonAerial, 0);
console.log('  PASS: Soft pity guarantees aerial on 6th roll and resets cleanly.');

console.log('\n=== 3. CONTINUOUS MULTI-ENEMY MOVEMENT & BASTION ATTACK TEST ===');
const sim = createLabyrinthSimState('easy');
// Advance 8 seconds with ZERO answers — multiple enemies MUST spawn and advance simultaneously
for (let i = 0; i < 160; i++) {
  stepLabyrinthSimulation(sim, 0.05);
}
assert.ok(sim.enemies.length >= 2, `Expected multiple simultaneous enemies, got ${sim.enemies.length}`);
assert.ok(
  sim.enemies.every((e) => e.pathProgress > 0),
  'All spawned enemies must advance continuously even while unanswered'
);
console.log(`  PASS: ${sim.enemies.length} simultaneous enemies advancing continuously with 0 answers.`);

// Advance until enemies reach the bastion and deal real bastion damage
const initialBastionHp = sim.bastionHp;
for (let i = 0; i < 900; i++) {
  stepLabyrinthSimulation(sim, 0.05);
  if (sim.bastionHp < initialBastionHp) break;
}
assert.ok(
  sim.bastionHp < initialBastionHp,
  `Expected bastion HP to drop below ${initialBastionHp}, still ${sim.bastionHp}`
);
assert.ok(
  sim.enemies.some((e) => e.state === 'attacking_bastion'),
  'Enemies reaching bastion must remain in attacking_bastion state (not vanish)'
);
console.log(
  `  PASS: Enemies reached bastion and dealt real damage (Bastion HP: ${initialBastionHp} -> ${sim.bastionHp}).`
);

console.log('\n=== 4. ANSWER-TRIGGERED MULTI-SHOT, DUPLICATE GUARD & DYNAMIC HP DAMAGE ===');
const sim2 = createLabyrinthSimState('advanced');
// Spawn 3 enemies across split-ring lanes
for (let i = 0; i < 120; i++) stepLabyrinthSimulation(sim2, 0.05);
assert.ok(sim2.enemies.length >= 2, 'Expected multiple enemies on advanced split-ring map');

// Force a 5-shot barrage (rng = 0.80 falls in [75, 85) -> 'penta')
const fire1 = triggerAnswerCannonAttack(sim2, true, 1, () => 0.80);
assert.equal(fire1.triggered, true);
assert.equal(fire1.outcomeType, 'penta');
assert.equal(fire1.shotCount, 5);
assert.equal(sim2.queuedShots.length, 5, '5-shot barrage must queue 5 distinct shots');

// Attempt duplicate trigger with the SAME answerSeqId -> MUST be blocked
const dup = triggerAnswerCannonAttack(sim2, true, 1, () => 0.80);
assert.equal(dup.triggered, false, 'Duplicate answerSeqId must not fire a second sequence');

// Step simulation and verify 5 real projectiles fire & resolve without duplicate damage
let totalShotsFired = 0;
let totalHits = 0;
for (let i = 0; i < 40; i++) {
  const ev = stepLabyrinthSimulation(sim2, 0.05);
  totalShotsFired += ev.shotsFired;
  totalHits += ev.enemiesHit;
}
assert.equal(totalShotsFired, 5, `Expected 5 separate shots fired, got ${totalShotsFired}`);
assert.ok(totalHits > 0 && totalHits <= 5, `Expected 1..5 real hits, got ${totalHits}`);
console.log(`  PASS: 5-shot barrage fired ${totalShotsFired} separate projectiles, resolved ${totalHits} real hits, duplicate blocked.`);

console.log('\n=== 5. AERIAL MULTI-TARGET BARRAGE & NO FAKE TARGETS TEST ===');
const sim3 = createLabyrinthSimState('intermediate');
// Spawn ONLY 1 enemy
for (let i = 0; i < 20; i++) stepLabyrinthSimulation(sim3, 0.05);
assert.equal(sim3.enemies.length, 1, 'Expected exactly 1 visible enemy');
const targetsWhenOne = selectAerialTargets(sim3.enemies, 5);
assert.equal(targetsWhenOne.length, 1, 'Aerial attack must NOT fabricate fake targets when only 1 enemy exists');

// Verify dynamic damage is strictly within 1%–50% of maxHp and enemies survive single hits
const sampleEnemy = sim3.enemies[0];
for (let k = 0; k < 50; k++) {
  const dmg = calculateDynamicCannonDamage(sampleEnemy.maxHp, true, 'direct');
  assert.ok(
    dmg >= Math.max(1, Math.floor(sampleEnemy.maxHp * LABYRINTH_CANNON_CONFIG.hardMinPct)) &&
      dmg <= Math.ceil(sampleEnemy.maxHp * LABYRINTH_CANNON_CONFIG.hardMaxPct),
    `Damage ${dmg} out of 1%-50% range for maxHp ${sampleEnemy.maxHp}`
  );
}
console.log('  PASS: Aerial never fabricates targets; dynamic damage strictly bounded to 1%–50% of maxHp.');
console.log('\nALL LABYRINTH COMBAT & PROBABILITY ACCEPTANCE TESTS PASSED!');
