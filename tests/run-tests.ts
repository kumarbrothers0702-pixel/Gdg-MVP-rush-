import assert from 'node:assert/strict';
import {
  buildCombatProfile,
  createTelemetry,
  recordAttack,
  recordDistanceSample,
  recordDodge,
  recordHit,
} from '../src/game/combatMemory.ts';
import { evaluateCompanionAI } from '../src/game/companionAI.ts';
import { MAX_HARD_MATCH_DURATION } from '../src/game/config.ts';
import { pickCompanionHero } from '../src/game/heroes.ts';
import {
  checkMatchOutcome,
  createInitialMatchRules,
  isCompanionAllowed,
  validateDoomDamage,
} from '../src/game/matchState.ts';

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('Solo encounters strictly forbid AI companion', () => {
  assert.equal(isCompanionAllowed('loki'), false);
  assert.equal(isCompanionAllowed('ultron'), false);
  assert.equal(isCompanionAllowed('thanos'), false);
  assert.equal(isCompanionAllowed('doom'), true);
});

test('Match duration is capped at 285 seconds and triggers timeout defeat', () => {
  const state = createInitialMatchRules('loki', 999, true);
  assert.equal(state.maxDuration, MAX_HARD_MATCH_DURATION);
  state.elapsedSeconds = 284.9;
  assert.equal(checkMatchOutcome(state).status, 'ongoing');
  state.elapsedSeconds = 285;
  const out = checkMatchOutcome(state);
  assert.equal(out.status, 'defeat');
  assert.equal(out.reason, 'timeout');
});

test('Player HP reaching zero triggers defeat', () => {
  const state = createInitialMatchRules('thanos');
  state.playerHp = 0;
  const out = checkMatchOutcome(state);
  assert.equal(out.status, 'defeat');
  assert.equal(out.reason, 'player_hp');
});

test('Doctor Doom cannot be killed solo when Dual Resonance is enabled', () => {
  const soloRes = validateDoomDamage({
    rawDamage: 9999,
    currentHp: 120,
    maxHp: 920,
    source: 'player',
    isResonanceActive: false,
    isCoopAbility: false,
    shieldActive: true,
    coopStrikesLanded: 0,
    requiredCoopStrikes: 2,
    dualResonanceEnabled: true,
  });
  assert.equal(soloRes.lethalAllowed, false);
  assert.equal(soloRes.blockedBySoloLock, true);
  assert.ok(soloRes.allowedDamage < 120);

  // Even if shield is cracked, lethal kill requires requiredCoopStrikes
  const crackedNoCoop = validateDoomDamage({
    rawDamage: 500,
    currentHp: 100,
    maxHp: 920,
    source: 'player',
    isResonanceActive: false,
    isCoopAbility: false,
    shieldActive: false,
    coopStrikesLanded: 0,
    requiredCoopStrikes: 2,
    dualResonanceEnabled: true,
  });
  assert.equal(crackedNoCoop.lethalAllowed, false);
  assert.equal(crackedNoCoop.allowedDamage, 99);

  // During Dual Resonance with prior coop strike, lethal damage is granted
  const coopKill = validateDoomDamage({
    rawDamage: 120,
    currentHp: 120,
    maxHp: 920,
    source: 'player',
    isResonanceActive: true,
    isCoopAbility: true,
    shieldActive: false,
    coopStrikesLanded: 1,
    requiredCoopStrikes: 2,
    dualResonanceEnabled: true,
  });
  assert.equal(coopKill.lethalAllowed, true);
  assert.equal(coopKill.wasCoopStrike, true);
  assert.ok(coopKill.allowedDamage >= 120);
});

test('Match outcome blocks victory on Doom without required coop strikes', () => {
  const state = createInitialMatchRules('doom', 285, true);
  state.doomHp = 0;
  state.coopStrikesLanded = 1;
  assert.equal(checkMatchOutcome(state).status, 'ongoing');
  state.coopStrikesLanded = 2;
  assert.equal(checkMatchOutcome(state).status, 'victory');
});

test('Combat Memory profiles ranged players and recommends breaker companion', () => {
  const t = createTelemetry(0);
  t.elapsedSeconds = 40;
  for (let i = 0; i < 12; i++) {
    recordAttack(t, 'ranged', i % 3 === 0);
    recordDistanceSample(t, 13.5);
    recordHit(t, 28, false);
  }
  recordDodge(t, 'left');
  recordDodge(t, 'left');
  recordDodge(t, 'right');

  const profile = buildCombatProfile(t);
  assert.equal(profile.archetypeLabel, 'Long-Range Marksman');
  assert.equal(profile.recommendedRole, 'breaker');
  assert.equal(profile.dominantDodgeDir, 'left');
  const ally = pickCompanionHero('ironman', profile.recommendedRole);
  assert.notEqual(ally, 'ironman');
  assert.equal(ally, 'thor');
});

test('Autonomous Utility AI prioritizes node destruction, coop exploit, and dodging threats', () => {
  const t = createTelemetry(0);
  t.elapsedSeconds = 30;
  const profile = buildCombatProfile(t);

  const dodgeSnap = evaluateCompanionAI({
    companionHeroId: 'captain',
    companionName: 'Captain America',
    companionHpRatio: 0.4,
    companionResourceRatio: 0.8,
    companionDowned: false,
    playerHpRatio: 0.9,
    playerDistanceToBoss: 10,
    companionDistanceToBoss: 6,
    companionDistanceToPlayer: 7,
    bossHpRatio: 0.8,
    bossShieldActive: true,
    bossTelegraphing: true,
    bossTelegraphTargetsCompanion: true,
    bossTelegraphTargetsPlayer: false,
    hazardUnderCompanion: true,
    activeNodeCount: 2,
    nearestNodeDistance: 8,
    resonanceActive: false,
    coopCooldownReady: true,
    specialCooldownReady: true,
    dodgeCooldownReady: true,
    role: 'protector',
    profile,
    combatMemoryEnabled: true,
    dualResonanceEnabled: true,
  });
  assert.equal(dodgeSnap.decision, 'dodge');

  const nodeSnap = evaluateCompanionAI({
    companionHeroId: 'captain',
    companionName: 'Captain America',
    companionHpRatio: 0.85,
    companionResourceRatio: 0.8,
    companionDowned: false,
    playerHpRatio: 0.85,
    playerDistanceToBoss: 8,
    companionDistanceToBoss: 7,
    companionDistanceToPlayer: 6,
    bossHpRatio: 0.7,
    bossShieldActive: true,
    bossTelegraphing: false,
    bossTelegraphTargetsCompanion: false,
    bossTelegraphTargetsPlayer: false,
    hazardUnderCompanion: false,
    activeNodeCount: 2,
    nearestNodeDistance: 7,
    resonanceActive: false,
    coopCooldownReady: false,
    specialCooldownReady: true,
    dodgeCooldownReady: true,
    role: 'striker',
    profile,
    combatMemoryEnabled: true,
    dualResonanceEnabled: true,
  });
  assert.equal(nodeSnap.decision, 'targetNode');
  assert.equal(nodeSnap.coopOpportunity, 'node_destabilize');

  const exploitSnap = evaluateCompanionAI({
    companionHeroId: 'thor',
    companionName: 'Thor',
    companionHpRatio: 0.9,
    companionResourceRatio: 0.9,
    companionDowned: false,
    playerHpRatio: 0.9,
    playerDistanceToBoss: 6,
    companionDistanceToBoss: 5,
    companionDistanceToPlayer: 5,
    bossHpRatio: 0.4,
    bossShieldActive: false,
    bossTelegraphing: false,
    bossTelegraphTargetsCompanion: false,
    bossTelegraphTargetsPlayer: false,
    hazardUnderCompanion: false,
    activeNodeCount: 0,
    nearestNodeDistance: 99,
    resonanceActive: true,
    coopCooldownReady: true,
    specialCooldownReady: true,
    dodgeCooldownReady: true,
    role: 'breaker',
    profile,
    combatMemoryEnabled: true,
    dualResonanceEnabled: true,
  });
  assert.equal(exploitSnap.decision, 'exploitOpening');
  assert.equal(exploitSnap.coopOpportunity, 'core_exposed');
});

console.log(`\nALL ${passed} TESTS PASSED`);
