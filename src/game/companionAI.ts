import {
  AIDecisionSnapshot,
  AIDecisionType,
  AIUtilityOption,
  CompanionRole,
  CoopOpportunityType,
  HeroId,
  PlayerCombatProfile,
} from './types';

export interface CompanionAIInput {
  companionHeroId: HeroId;
  companionName: string;
  companionHpRatio: number;
  companionResourceRatio: number;
  companionDowned: boolean;
  playerHpRatio: number;
  playerDistanceToBoss: number;
  companionDistanceToBoss: number;
  companionDistanceToPlayer: number;
  bossHpRatio: number;
  bossShieldActive: boolean;
  bossTelegraphing: boolean;
  bossTelegraphTargetsCompanion: boolean;
  bossTelegraphTargetsPlayer: boolean;
  hazardUnderCompanion: boolean;
  activeNodeCount: number;
  nearestNodeDistance: number;
  resonanceActive: boolean;
  coopCooldownReady: boolean;
  specialCooldownReady: boolean;
  dodgeCooldownReady: boolean;
  role: CompanionRole;
  profile: PlayerCombatProfile;
  combatMemoryEnabled: boolean;
  dualResonanceEnabled: boolean;
}

/**
 * Genuine Utility-Based Autonomous AI decision engine.
 * Evaluates 10 competing tactical options every tick from real game state.
 */
export function evaluateCompanionAI(input: CompanionAIInput): AIDecisionSnapshot {
  const roleBias = input.combatMemoryEnabled ? input.role : 'vanguard';
  const options: AIUtilityOption[] = [];

  const coopOpp: CoopOpportunityType = !input.dualResonanceEnabled
    ? 'none'
    : input.resonanceActive
      ? 'core_exposed'
      : input.activeNodeCount > 0 && input.bossShieldActive
        ? 'node_destabilize'
        : input.bossShieldActive
          ? 'shield_shatter'
          : input.playerDistanceToBoss > 7 && input.companionDistanceToBoss < 7
            ? 'flank_resonance'
            : 'restrain_window';

  // 1. Dodge incoming telegraph or standing hazard
  let dodgeScore = 10;
  let dodgeReason = 'No immediate threat';
  if (input.dodgeCooldownReady && (input.hazardUnderCompanion || input.bossTelegraphTargetsCompanion)) {
    dodgeScore = input.companionHpRatio < 0.45 ? 96 : 84;
    dodgeReason = input.hazardUnderCompanion
      ? 'Active arcane hazard under position'
      : 'Doom telegraph locked onto companion';
  }
  options.push({ action: 'dodge', score: dodgeScore, reason: dodgeReason });

  // 2. Retreat & preserve HP when critically low
  let retreatScore = 5;
  let retreatReason = 'Health healthy';
  if (input.companionHpRatio < 0.28) {
    retreatScore = input.hazardUnderCompanion ? 92 : 76;
    retreatReason = 'Companion HP critical — repositioning to survive';
  }
  options.push({ action: 'retreat', score: retreatScore, reason: retreatReason });

  // 3. Protect player if player is low HP or targeted
  let protectScore = 18;
  let protectReason = 'Player stability acceptable';
  if (input.playerHpRatio < 0.48 || input.bossTelegraphTargetsPlayer) {
    protectScore = 62 + (roleBias === 'protector' ? 20 : 6) + (input.playerHpRatio < 0.3 ? 16 : 0);
    protectReason =
      input.playerHpRatio < 0.35
        ? 'Player HP low — stepping in to draw Doom aggro'
        : 'Drawing boss focus away from threatened player';
  }
  options.push({ action: 'protectPlayer', score: protectScore, reason: protectReason });

  // 4. Target active arcane defensive node to break Doom's Multiverse Armor
  let nodeScore = 8;
  let nodeReason = 'No active shield pylons';
  if (input.activeNodeCount > 0 && input.dualResonanceEnabled) {
    nodeScore = 72 + (input.bossShieldActive ? 16 : 0) + (roleBias === 'striker' ? 8 : 0);
    if (input.nearestNodeDistance < 9) nodeScore += 5;
    nodeReason = `${input.activeNodeCount} arcane node(s) empowering Doom's shield`;
  }
  options.push({ action: 'targetNode', score: nodeScore, reason: nodeReason });

  // 5. Initiate Dual Resonance window when nodes are down or cooldown is ready
  let initCoopScore = 12;
  let initCoopReason = 'Waiting for shield opening';
  if (input.dualResonanceEnabled && !input.resonanceActive && input.activeNodeCount === 0 && input.coopCooldownReady) {
    initCoopScore = 88 + (roleBias === 'breaker' ? 6 : 0);
    initCoopReason = 'Pylons cleared — initiating Dual Resonance breach!';
  } else if (input.dualResonanceEnabled && !input.resonanceActive && input.activeNodeCount > 0 && input.coopCooldownReady) {
    initCoopScore = 44;
    initCoopReason = 'Saving resonance pulse until nodes destabilize';
  }
  options.push({ action: 'initiateCoop', score: initCoopScore, reason: initCoopReason });

  // 6. Exploit active Dual Resonance opening
  let exploitScore = 10;
  let exploitReason = 'Resonance not yet active';
  if (input.resonanceActive) {
    exploitScore = 91 + (input.specialCooldownReady ? 7 : 0);
    exploitReason = 'Dual Resonance active — unleashing synchronized burst!';
  }
  options.push({ action: 'exploitOpening', score: exploitScore, reason: exploitReason });

  // 7. Distract Doom (especially when player is ranged/recovering)
  let distractScore = 24;
  let distractReason = 'Standard aggro balance';
  if (input.playerDistanceToBoss > 9 && roleBias === 'breaker') {
    distractScore = 66;
    distractReason = 'Player favors range — anchoring Doom in melee range';
  } else if (input.bossShieldActive && input.activeNodeCount === 0) {
    distractScore = 54;
    distractReason = 'Baiting Doom attack to create flank angle';
  }
  options.push({ action: 'distractBoss', score: distractScore, reason: distractReason });

  // 8. Defend / guard when telegraphing nearby
  let defendScore = 16;
  let defendReason = 'No block needed';
  if (input.bossTelegraphing && input.companionDistanceToBoss < 7 && input.companionHpRatio < 0.72) {
    defendScore = 58 + (roleBias === 'protector' ? 14 : 0);
    defendReason = 'Bracing against close-range Doom wave';
  }
  options.push({ action: 'defend', score: defendScore, reason: defendReason });

  // 9. Reposition for complementary flank angle
  let repositionScore = 30;
  let repositionReason = 'Maintaining optimal spacing';
  if (input.companionDistanceToPlayer < 2.8) {
    repositionScore = 60;
    repositionReason = 'Spreading out to avoid stacked area damage';
  } else if (input.companionDistanceToBoss > 16) {
    repositionScore = 56;
    repositionReason = 'Closing distance to keep Doom pressured';
  }
  options.push({ action: 'reposition', score: repositionScore, reason: repositionReason });

  // 10. Standard sustained attack
  let attackScore = 42 + (roleBias === 'striker' ? 14 : 0);
  let attackReason = 'Applying steady pressure to Doom';
  if (input.bossShieldActive && input.dualResonanceEnabled) {
    attackScore -= 18;
    attackReason = 'Armor up — chipping shield while watching for nodes';
  }
  if (input.companionResourceRatio > 0.65) {
    attackScore += 10;
  }
  options.push({ action: 'attack', score: attackScore, reason: attackReason });

  // Sort descending by real utility score
  options.sort((a, b) => b.score - a.score);
  const chosen: AIUtilityOption = options[0];

  let target = 'Doctor Doom';
  const action: AIDecisionType = chosen.action;
  if (action === 'targetNode') target = 'Arcane Shield Node';
  else if (action === 'protectPlayer') target = 'Player (Escort)';
  else if (action === 'retreat') target = 'Safe Perimeter';
  else if (action === 'reposition') target = 'Flank Vector';

  return {
    decision: action,
    reason: chosen.reason,
    target,
    coopOpportunity: coopOpp,
    role: roleBias,
    companionHeroId: input.companionHeroId,
    companionName: input.companionName,
    options,
    timestamp: Date.now(),
  };
}
