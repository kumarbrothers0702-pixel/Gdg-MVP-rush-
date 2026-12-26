import {
  AttackCategory,
  CompanionRole,
  DodgeDirection,
  PlayerCombatProfile,
  TelemetryState,
} from './types';

export function createTelemetry(nowMs: number = Date.now()): TelemetryState {
  return {
    startTime: nowMs,
    elapsedSeconds: 0,
    damageDealt: 0,
    damageTaken: 0,
    damageAvoided: 0,
    attacksAttempted: 0,
    attacksHit: 0,
    meleeAttacks: 0,
    rangedAttacks: 0,
    specialUses: 0,
    coopAttacksCompleted: 0,
    companionDamageDealt: 0,
    companionBlocksOrSaves: 0,
    companionNodesDisabled: 0,
    dodgesPerformed: 0,
    successfulDodges: 0,
    blocksPerformed: 0,
    distanceSamplesSum: 0,
    distanceSamplesCount: 0,
    dodgeDirCounts: { left: 0, right: 0, forward: 0, back: 0 },
    abilityHits: 0,
    abilityCasts: 0,
    lastDamageAvoidedAt: 0,
  };
}

export function recordAttack(
  t: TelemetryState,
  category: AttackCategory,
  isAbility: boolean = false
): void {
  t.attacksAttempted += 1;
  if (category === 'melee') t.meleeAttacks += 1;
  if (category === 'ranged') t.rangedAttacks += 1;
  if (category === 'special') t.specialUses += 1;
  if (category === 'block') t.blocksPerformed += 1;
  if (isAbility) t.abilityCasts += 1;
}

export function recordHit(
  t: TelemetryState,
  damage: number,
  isAbility: boolean = false
): void {
  t.attacksHit += 1;
  t.damageDealt += Math.round(damage);
  if (isAbility) t.abilityHits += 1;
}

export function recordDistanceSample(t: TelemetryState, distance: number): void {
  if (!Number.isFinite(distance) || distance < 0) return;
  t.distanceSamplesSum += distance;
  t.distanceSamplesCount += 1;
}

export function recordDodge(t: TelemetryState, dir: DodgeDirection): void {
  t.dodgesPerformed += 1;
  t.dodgeDirCounts[dir] = (t.dodgeDirCounts[dir] ?? 0) + 1;
}

export function recordAvoidedDamage(t: TelemetryState, amount: number): void {
  t.successfulDodges += 1;
  t.damageAvoided += Math.round(amount);
}

export function buildCombatProfile(t: TelemetryState): PlayerCombatProfile {
  const totalOffense = Math.max(1, t.meleeAttacks + t.rangedAttacks);
  const rangedRatio = t.rangedAttacks / totalOffense;
  const meleeRatio = t.meleeAttacks / totalOffense;
  const elapsed = Math.max(5, t.elapsedSeconds);
  const avgDistance =
    t.distanceSamplesCount > 0 ? t.distanceSamplesSum / t.distanceSamplesCount : 8.5;
  const specialUsageRate = t.specialUses / (elapsed / 10);
  const dodgeFrequency = t.dodgesPerformed / (elapsed / 10);
  const defensiveRatio = Math.min(
    1,
    (t.blocksPerformed + t.successfulDodges * 0.7) / Math.max(4, totalOffense + t.blocksPerformed)
  );
  const damageTakenRate = t.damageTaken / elapsed;
  const aggressionLevel = Math.min(
    1,
    Math.max(0.05, (t.attacksAttempted / Math.max(1, elapsed)) * 0.42 - defensiveRatio * 0.25 + 0.15)
  );

  // Dominant dodge direction for Adaptive Doom counterplay
  let dominantDodgeDir: DodgeDirection = 'left';
  let maxCount = -1;
  (['left', 'right', 'forward', 'back'] as DodgeDirection[]).forEach((dir) => {
    if (t.dodgeDirCounts[dir] > maxCount) {
      maxCount = t.dodgeDirCounts[dir];
      dominantDodgeDir = dir;
    }
  });

  // Determine player archetype & complementary AI companion role
  let archetypeLabel = 'Balanced Tactician';
  let recommendedRole: CompanionRole = 'vanguard';
  let recommendedReason = 'Adapting to mixed combat distance with balanced pressure.';

  if (damageTakenRate > 3.2) {
    archetypeLabel = 'High-Risk Brawler';
    recommendedRole = 'protector';
    recommendedReason = 'Frequent incoming damage detected — ally prioritizes shields and aggro pull.';
  } else if (rangedRatio >= 0.62 || avgDistance >= 10.5) {
    archetypeLabel = 'Long-Range Marksman';
    recommendedRole = 'breaker';
    recommendedReason = 'Ranged focus detected — ally closes in to stagger Doom and expose openings.';
  } else if (defensiveRatio >= 0.38 || aggressionLevel < 0.35) {
    archetypeLabel = 'Cautious Defender';
    recommendedRole = 'striker';
    recommendedReason = 'Defensive pacing detected — ally applies relentless pressure and destabilizes nodes.';
  } else if (meleeRatio >= 0.65 && aggressionLevel >= 0.55) {
    archetypeLabel = 'Relentless Duelist';
    recommendedRole = 'protector';
    recommendedReason = 'Close-range aggression detected — ally covers flanks and opens resonance windows.';
  }

  return {
    samples: t.distanceSamplesCount + t.attacksAttempted,
    avgDistance: Number(avgDistance.toFixed(1)),
    rangedRatio: Number(rangedRatio.toFixed(2)),
    meleeRatio: Number(meleeRatio.toFixed(2)),
    specialUsageRate: Number(specialUsageRate.toFixed(2)),
    dodgeFrequency: Number(dodgeFrequency.toFixed(2)),
    defensiveRatio: Number(defensiveRatio.toFixed(2)),
    aggressionLevel: Number(aggressionLevel.toFixed(2)),
    damageTakenRate: Number(damageTakenRate.toFixed(2)),
    dominantDodgeDir,
    archetypeLabel,
    recommendedRole,
    recommendedReason,
  };
}
