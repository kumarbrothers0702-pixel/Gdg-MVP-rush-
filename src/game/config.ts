import { GameConfig, StageId } from './types';

export const STAGE_ORDER: StageId[] = ['loki', 'ultron', 'thanos', 'doom'];

export const MAX_HARD_MATCH_DURATION = 285; // 4:45 strict competition cap

export const DEFAULT_CONFIG: GameConfig = {
  maxMatchDuration: MAX_HARD_MATCH_DURATION,
  difficulty: 1.0,
  enemyAggression: 1.0,
  aiDecisionInterval: 0.35,
  adaptationStrength: 1.0,
  coopWindowDuration: 5.5,
  heroDamageMult: 1.0,
  cooldownMult: 1.0,
  multiverseInstability: 1.0,
  graphicsQuality: 'medium',
  novelty: {
    combatMemoryEnabled: true,
    dualResonanceEnabled: true,
    adaptiveDoomEnabled: true,
  },
};

export const ARENA_RADIUS = 19.5;
export const PLAYER_HIT_RADIUS = 0.85;
export const BOSS_HIT_RADIUS = 1.45;
export const MINION_HIT_RADIUS = 0.72;
export const COMPANION_HIT_RADIUS = 0.85;

export function cloneConfig(cfg: GameConfig): GameConfig {
  return {
    ...cfg,
    maxMatchDuration: Math.min(MAX_HARD_MATCH_DURATION, Math.max(60, cfg.maxMatchDuration)),
    novelty: { ...cfg.novelty },
  };
}
