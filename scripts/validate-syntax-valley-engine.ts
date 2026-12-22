import assert from 'node:assert/strict';
import {
  SyntaxValleyPhysicsEngine,
  HERO_HOME_X,
  ENEMY_HOME_X,
  HERO_COLLISION_HALF_W,
  ENEMY_COLLISION_HALF_W,
  computeSwordHitbox,
  computeEnemyHurtbox,
  aabbIntersects,
} from '../src/lib/game-engine/syntax-valley-physics';

const DT = 1 / 60;

function stepFrames(engine: SyntaxValleyPhysicsEngine, frames: number) {
  let snap = engine.snapshot();
  for (let i = 0; i < frames; i++) {
    snap = engine.step(DT);
  }
  return snap;
}

// ── TEST 1–3: Velocity-driven world scroll, smooth acceleration, clean stop without snap ──
{
  const engine = new SyntaxValleyPhysicsEngine();
  engine.resetForEncounter(false, false, 200);
  const startScroll = engine.snapshot().worldScrollX;
  assert.equal(startScroll, 0, 'Initial worldScrollX should start at 0');

  // Accelerate right (sprint)
  engine.setInput(false, true, true);
  const midSnap = stepFrames(engine, 25);
  assert.ok(midSnap.heroVx > 150, `Expected heroVx > 150, got ${midSnap.heroVx}`);
  assert.ok(midSnap.worldScrollVx > 20, `Expected worldScrollVx > 20 while running, got ${midSnap.worldScrollVx}`);
  assert.ok(midSnap.worldScrollX > startScroll, 'worldScrollX must advance with player velocity');

  // Stop input -> decelerates cleanly to 0 without snapping worldScrollX back to 0!
  engine.setInput(false, false, false);
  const stopSnap = stepFrames(engine, 60);
  assert.equal(stopSnap.heroVx, 0, 'heroVx should settle to 0 when stopped');
  assert.equal(stopSnap.worldScrollVx, 0, 'worldScrollVx should settle to 0 when stopped');
  assert.ok(
    stopSnap.worldScrollX >= midSnap.worldScrollX,
    'worldScrollX must NEVER snap or reset backward when stopping'
  );
  console.log('PASS [1-3]: Velocity-driven background scroll, smooth accel & clean stop');
}

// ── TEST 4–6: Jump Attack Miss (out of range -> 0 damage, HP untouched, no hit callback) ──
{
  const engine = new SyntaxValleyPhysicsEngine();
  engine.resetForEncounter(false, false, 200);
  let hitCount = 0;
  let completed = false;
  // Hero at HERO_HOME_X (155), Enemy at ENEMY_HOME_X (810) -> completely out of range!
  engine.triggerImmediateJumpAttack(
    100,
    () => {
      hitCount += 1;
    },
    () => {
      completed = true;
    }
  );
  const endSnap = stepFrames(engine, 100);
  assert.equal(hitCount, 0, 'Missed jump attack must NOT fire hit callback');
  assert.equal(endSnap.enemyHp, 200, 'Missed jump attack must NOT reduce enemy HP');
  assert.equal(completed, true, 'Hero must still land, recover, and complete animation cleanly');
  assert.equal(endSnap.heroGrounded, true, 'Hero must land grounded on bridge');
  console.log('PASS [4-6]: Out-of-range Jump Attack misses with 0 damage and clean landing');
}

// ── TEST 7–9: Non-lethal Jump Attack Hit -> exact AABB hit, single-hit lock, monster survives & recovers ──
{
  const engine = new SyntaxValleyPhysicsEngine();
  engine.resetForEncounter(false, false, 250);
  const meleeTargetX = ENEMY_HOME_X - HERO_COLLISION_HALF_W - ENEMY_COLLISION_HALF_W - 14;
  const seenStates = new Set<string>();
  let hitCount = 0;
  let hpAtHit = -1;
  let defeatedFired = false;

  engine.triggerHeroAttack(
    'JUMP_ATTACK',
    meleeTargetX,
    100,
    (remainingHp) => {
      hitCount += 1;
      hpAtHit = remainingHp;
      engine.triggerEnemyKnockback(false);
    },
    undefined,
    () => {
      defeatedFired = true;
    }
  );

  for (let i = 0; i < 180; i++) {
    const s = engine.step(DT);
    seenStates.add(s.heroState);
    if (hitCount === 0) {
      assert.equal(s.enemyHp, 250, 'HP must NEVER decrease before active-frame AABB collision!');
    }
  }

  const afterSnap = engine.snapshot();
  assert.ok(seenStates.has('JUMP_PREPARATION'), 'Jump attack must pass through JUMP_PREPARATION');
  assert.ok(seenStates.has('JUMP'), 'Jump attack must pass through JUMP takeoff');
  assert.ok(seenStates.has('JUMP_ATTACK'), 'Jump attack must pass through airborne JUMP_ATTACK');
  assert.ok(seenStates.has('RECOVERY'), 'Jump attack must pass through grounded RECOVERY');
  assert.equal(hitCount, 1, 'Single jump attack must register damage EXACTLY ONCE (no duplicate hits)');
  assert.equal(hpAtHit, 150, `Expected remaining HP 150 after 100 dmg, got ${hpAtHit}`);
  assert.equal(afterSnap.enemyHp, 150, 'Enemy HP must remain 150');
  assert.equal(defeatedFired, false, 'Non-lethal hit must NOT trigger defeated callback');
  assert.equal(afterSnap.enemyAiState, 'PATROL', 'Surviving monster must recover to PATROL');
  console.log('PASS [7-9]: Non-lethal Jump Attack AABB collision, single-hit lock & monster recovery');
}

// ── TEST 10–12: Lethal Jump Attack -> Death Animation Completes -> Seamless Transition -> Next Encounter ──
{
  const engine = new SyntaxValleyPhysicsEngine();
  engine.resetForEncounter(false, false, 100);
  const meleeTargetX = ENEMY_HOME_X - HERO_COLLISION_HALF_W - ENEMY_COLLISION_HALF_W - 14;
  let hitFrame = -1;
  let deathCompleteFrame = -1;
  let swapped = false;
  let transitionReady = false;
  let scrollBeforeSwap = 0;

  engine.triggerHeroAttack(
    'JUMP_ATTACK',
    meleeTargetX,
    100,
    (remainingHp) => {
      assert.equal(remainingHp, 0, 'Lethal hit should reduce HP to 0');
      engine.triggerEnemyKnockback(true);
    },
    undefined,
    () => {
      assert.equal(engine.snapshot().enemyAiState, 'DEFEATED', 'Enemy must be DEFEATED when death completes');
      assert.equal(engine.snapshot().encounterState, 'COMPLETION', 'Encounter must be in COMPLETION state');
      scrollBeforeSwap = engine.snapshot().worldScrollX;
      engine.startSeamlessTransition(
        () => {
          swapped = true;
          return { isNpc: false, maxHp: 250 };
        },
        () => {
          transitionReady = true;
          assert.equal(engine.snapshot().enemyX, ENEMY_HOME_X, 'Next encounter must arrive at ENEMY_HOME_X');
        }
      );
    }
  );

  for (let i = 0; i < 320; i++) {
    const s = engine.step(DT);
    if (hitFrame === -1 && s.enemyHp === 0) hitFrame = i;
    if (deathCompleteFrame === -1 && s.enemyAiState === 'DEFEATED') deathCompleteFrame = i;
    if (s.enemyAiState === 'DYING' || s.enemyAiState === 'DEFEATED') {
      // Dead/dying monster must never be allowed to attack
      engine.triggerMonsterAttack('slime_hops');
      assert.notEqual(engine.snapshot().enemyAiState, 'ATTACKING', 'Dead monster must NEVER attack!');
    }
  }

  assert.ok(hitFrame > 0, 'Lethal hit must occur');
  assert.ok(
    deathCompleteFrame > hitFrame + 30,
    `Death animation must finish before completion (hit=${hitFrame}, done=${deathCompleteFrame})`
  );
  assert.equal(swapped, true, 'Seamless transition must swap in the next encounter');
  assert.equal(transitionReady, true, 'Seamless transition must settle cleanly into ACTIVE');

  const finalSnap = engine.snapshot();
  assert.equal(finalSnap.encounterState, 'ACTIVE', 'Next encounter must be ACTIVE');
  assert.equal(finalSnap.enemyHp, 250, 'Next encounter must have its fresh max HP (250)');
  assert.ok(
    Math.abs(finalSnap.enemyX - ENEMY_HOME_X) <= 15,
    `Next encounter must patrol around ENEMY_HOME_X (got ${finalSnap.enemyX})`
  );
  assert.equal(finalSnap.heroX, HERO_HOME_X, 'Hero must settle cleanly at HERO_HOME_X');
  assert.ok(
    finalSnap.worldScrollX > scrollBeforeSwap + 150,
    'Seamless transition must continuously scroll worldScrollX forward without resetting'
  );
  console.log('PASS [10-12]: Lethal Jump Attack -> Death animation -> Seamless continuous transition -> Next Encounter');
}

// ── BONUS: Direct AABB hitbox unit sanity check ──
{
  const hurt = computeEnemyHurtbox(810, 0);
  const hitBox = computeSwordHitbox(700, 40, 1, 'JUMP_ATTACK', 'active');
  const missBox = computeSwordHitbox(700, 40, -1, 'JUMP_ATTACK', 'active'); // facing away!
  assert.ok(hitBox && aabbIntersects(hitBox, hurt), 'Facing enemy in range must intersect');
  assert.ok(missBox && !aabbIntersects(missBox, hurt), 'Facing away from enemy must NOT intersect');
  assert.equal(computeSwordHitbox(700, 40, 1, 'JUMP_ATTACK', 'windup'), null, 'No active hitbox during windup');
  console.log('PASS [AABB]: Hitbox directionality and active-phase gating verified');
}

console.log('\nALL SYNTAX VALLEY PHYSICS, JUMP ATTACK, & SEAMLESS TRANSITION TESTS PASSED!');
