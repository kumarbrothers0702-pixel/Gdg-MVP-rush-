import { MAX_HARD_MATCH_DURATION, STAGE_ORDER } from './config';
import { MatchRulesState, StageId } from './types';

export interface DamageValidationResult {
  allowedDamage: number;
  blockedBySoloLock: boolean;
  wasCoopStrike: boolean;
  lethalAllowed: boolean;
  reason: string;
}

export function isCompanionAllowed(stage: StageId): boolean {
  // Hard competition rule: AI companion joins ONLY for Doctor Doom.
  return stage === 'doom';
}

export function createInitialMatchRules(
  stage: StageId = 'loki',
  maxDuration: number = MAX_HARD_MATCH_DURATION,
  dualResonanceEnabled: boolean = true,
  doomMaxHp: number = 920
): MatchRulesState {
  const cappedDuration = Math.min(MAX_HARD_MATCH_DURATION, Math.max(30, maxDuration));
  return {
    stage,
    stageIndex: STAGE_ORDER.indexOf(stage),
    elapsedSeconds: 0,
    maxDuration: cappedDuration,
    playerHp: 210,
    companionAllowed: isCompanionAllowed(stage),
    doomMaxHp,
    doomHp: doomMaxHp,
    doomShieldActive: stage === 'doom' && dualResonanceEnabled,
    resonanceActive: false,
    coopStrikesLanded: 0,
    requiredCoopStrikes: 2,
    dualResonanceEnabled,
  };
}

export function checkMatchOutcome(state: MatchRulesState): {
  status: 'ongoing' | 'victory' | 'defeat';
  reason: 'none' | 'player_hp' | 'timeout' | 'solo_lock';
} {
  if (state.playerHp <= 0) {
    return { status: 'defeat', reason: 'player_hp' };
  }
  if (state.elapsedSeconds >= state.maxDuration || state.elapsedSeconds >= MAX_HARD_MATCH_DURATION) {
    return { status: 'defeat', reason: 'timeout' };
  }
  if (state.stage === 'doom' && state.doomHp <= 0) {
    if (state.dualResonanceEnabled && state.coopStrikesLanded < state.requiredCoopStrikes) {
      // Safety invariant: Doom cannot die without cooperative resonance strikes.
      return { status: 'ongoing', reason: 'solo_lock' };
    }
    return { status: 'victory', reason: 'none' };
  }
  return { status: 'ongoing', reason: 'none' };
}

/**
 * Genuine cooperative damage validation for Doctor Doom.
 * Solo damage alone can NEVER reduce Doom to 0 HP when Dual Resonance is enabled.
 */
export function validateDoomDamage(params: {
  rawDamage: number;
  currentHp: number;
  maxHp: number;
  source: 'player' | 'companion';
  isResonanceActive: boolean;
  isCoopAbility: boolean;
  shieldActive: boolean;
  coopStrikesLanded: number;
  requiredCoopStrikes: number;
  dualResonanceEnabled: boolean;
}): DamageValidationResult {
  const {
    rawDamage,
    currentHp,
    source,
    isResonanceActive,
    isCoopAbility,
    shieldActive,
    coopStrikesLanded,
    requiredCoopStrikes,
    dualResonanceEnabled,
  } = params;

  if (rawDamage <= 0) {
    return {
      allowedDamage: 0,
      blockedBySoloLock: false,
      wasCoopStrike: false,
      lethalAllowed: false,
      reason: 'zero_damage',
    };
  }

  if (!dualResonanceEnabled) {
    return {
      allowedDamage: rawDamage,
      blockedBySoloLock: false,
      wasCoopStrike: isResonanceActive,
      lethalAllowed: true,
      reason: 'dual_resonance_disabled',
    };
  }

  // During an active Dual Resonance window, both heroes deal amplified true damage!
  if (isResonanceActive) {
    const mult = isCoopAbility ? 1.75 : source === 'player' ? 1.45 : 1.15;
    const total = Math.round(rawDamage * mult);
    const futureCoopStrikes = coopStrikesLanded + (source === 'player' ? 1 : 0);
    const canKill = futureCoopStrikes >= requiredCoopStrikes;
    const clamped = canKill ? total : Math.min(total, Math.max(0, currentHp - 1));
    return {
      allowedDamage: clamped,
      blockedBySoloLock: !canKill && total >= currentHp,
      wasCoopStrike: true,
      lethalAllowed: canKill,
      reason: canKill ? 'resonance_true_damage' : 'resonance_building_lock',
    };
  }

  // Outside Dual Resonance, Multiverse Armor deflects most solo attacks and prevents lethal blows.
  if (shieldActive) {
    const reduced = Math.max(1, Math.round(rawDamage * (source === 'companion' ? 0.14 : 0.1)));
    const safeDamage = Math.min(reduced, Math.max(0, currentHp - Math.max(1, Math.round(params.maxHp * 0.12))));
    return {
      allowedDamage: safeDamage,
      blockedBySoloLock: true,
      wasCoopStrike: false,
      lethalAllowed: false,
      reason: 'multiverse_shield_deflect',
    };
  }

  // Nodes down / shield cracked, but if player still hasn't landed required cooperative strikes,
  // cap HP at 1 so final kill requires teamwork.
  const canKill = coopStrikesLanded >= requiredCoopStrikes;
  const reduced = Math.round(rawDamage * (source === 'player' ? 0.65 : 0.55));
  const clamped = canKill ? reduced : Math.min(reduced, Math.max(0, currentHp - 1));
  return {
    allowedDamage: clamped,
    blockedBySoloLock: !canKill && reduced >= currentHp,
    wasCoopStrike: false,
    lethalAllowed: canKill,
    reason: canKill ? 'shield_down_vulnerable' : 'requires_coop_finisher',
  };
}
