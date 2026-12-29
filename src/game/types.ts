export type HeroId = 'ironman' | 'captain' | 'thor' | 'vision';

export type StageId = 'loki' | 'ultron' | 'thanos' | 'doom';

export type SpecialBossId = 'gojira' | 'hela' | 'surtur';

export type SpecialEventId = 'gojira' | 'ragnarok';

export type ModelVariant = 'base' | 'alt';

export type CharacterSlotId = HeroId | StageId | SpecialBossId;

export type CharacterCategory = 'heroes' | 'villains' | 'special';

export type GamePhase =
  | 'title'
  | 'select'
  | 'viewer'
  | 'practice'
  | 'playing'
  | 'intro'
  | 'fracture'
  | 'defeated'
  | 'paused'
  | 'victory'
  | 'defeat';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type AttackCategory = 'melee' | 'ranged' | 'special' | 'coop' | 'block';

export type DodgeDirection = 'left' | 'right' | 'forward' | 'back';

export type CompanionRole = 'protector' | 'breaker' | 'striker' | 'vanguard';

export type AIDecisionType =
  | 'attack'
  | 'defend'
  | 'dodge'
  | 'reposition'
  | 'protectPlayer'
  | 'distractBoss'
  | 'targetNode'
  | 'initiateCoop'
  | 'exploitOpening'
  | 'retreat';

export type CoopOpportunityType =
  | 'none'
  | 'node_destabilize'
  | 'shield_shatter'
  | 'restrain_window'
  | 'flank_resonance'
  | 'core_exposed';

export type AdaptationType =
  | 'none'
  | 'projectile_ward'
  | 'area_denial'
  | 'dodge_trap'
  | 'ability_disrupt';

export interface AbilitySpec {
  key: 'LMB' | 'RMB' | 'SPACE' | 'Q' | 'E';
  name: string;
  shortDesc: string;
  cooldown: number;
  resourceCost: number;
  damage: number;
  range: number;
  category: AttackCategory;
}

export interface HeroDefinition {
  id: HeroId;
  name: string;
  archetype: string;
  accentHex: string;
  secondaryHex: string;
  maxHp: number;
  maxResource: number;
  resourceName: string;
  resourceRegen: number;
  moveSpeed: number;
  dodgeDistance: number;
  dodgeDuration: number;
  summary: string;
  strengths: string[];
  abilities: Record<'primary' | 'secondary' | 'dodge' | 'special' | 'coop', AbilitySpec>;
}

export interface VillainDefinition {
  id: StageId;
  order: number;
  name: string;
  title: string;
  arenaName: string;
  maxHp: number;
  moveSpeed: number;
  accentHex: string;
  minionName: string;
  minionCount: number;
  minionHp: number;
  introLine: string;
  mechanicHint: string;
  targetSeconds: number;
  slideTitle: string;
  slideDescription: string;
  slideTagline: string;
  slideImageUrl: string;
}

export interface NoveltyConfig {
  combatMemoryEnabled: boolean;
  dualResonanceEnabled: boolean;
  adaptiveDoomEnabled: boolean;
}

export interface GameConfig {
  maxMatchDuration: number; // Strictly <= 285 seconds
  difficulty: number; // 0.65 - 1.5
  enemyAggression: number; // 0.5 - 1.6
  aiDecisionInterval: number; // 0.15 - 0.8 seconds
  adaptationStrength: number; // 0.0 - 1.5
  coopWindowDuration: number; // 3.0 - 9.0 seconds
  heroDamageMult: number; // 0.6 - 1.8
  cooldownMult: number; // 0.5 - 1.5
  multiverseInstability: number; // 0.2 - 1.5
  graphicsQuality: GraphicsQuality;
  novelty: NoveltyConfig;
}

export interface PlayerCombatProfile {
  samples: number;
  avgDistance: number;
  rangedRatio: number;
  meleeRatio: number;
  specialUsageRate: number;
  dodgeFrequency: number;
  defensiveRatio: number;
  aggressionLevel: number; // 0..1
  damageTakenRate: number; // hp lost per second
  dominantDodgeDir: DodgeDirection;
  archetypeLabel: string;
  recommendedRole: CompanionRole;
  recommendedReason: string;
}

export interface TelemetryState {
  startTime: number;
  elapsedSeconds: number;
  damageDealt: number;
  damageTaken: number;
  damageAvoided: number;
  attacksAttempted: number;
  attacksHit: number;
  meleeAttacks: number;
  rangedAttacks: number;
  specialUses: number;
  coopAttacksCompleted: number;
  companionDamageDealt: number;
  companionBlocksOrSaves: number;
  companionNodesDisabled: number;
  dodgesPerformed: number;
  successfulDodges: number;
  blocksPerformed: number;
  distanceSamplesSum: number;
  distanceSamplesCount: number;
  dodgeDirCounts: Record<DodgeDirection, number>;
  abilityHits: number;
  abilityCasts: number;
  lastDamageAvoidedAt: number;
}

export interface AIUtilityOption {
  action: AIDecisionType;
  score: number;
  reason: string;
}

export interface AIDecisionSnapshot {
  decision: AIDecisionType;
  reason: string;
  target: string;
  coopOpportunity: CoopOpportunityType;
  role: CompanionRole;
  companionHeroId: HeroId;
  companionName: string;
  options: AIUtilityOption[];
  timestamp: number;
}

export interface CoopNodeSnapshot {
  id: string;
  active: boolean;
  hp: number;
  maxHp: number;
  destabilized: boolean;
}

export interface AbilityCooldownSnapshot {
  key: 'LMB' | 'RMB' | 'SPACE' | 'Q' | 'E';
  name: string;
  remaining: number;
  duration: number;
  ready: boolean;
  affordable: boolean;
  cost: number;
}

export interface EndSummary {
  outcome: 'victory' | 'defeat';
  defeatReason: 'none' | 'player_hp' | 'timeout' | 'solo_lock';
  heroId: HeroId;
  heroName: string;
  companionHeroId: HeroId | null;
  companionName: string | null;
  stagesCleared: number;
  completionTime: number;
  timeRemaining: number;
  damageDealt: number;
  damageTaken: number;
  damageAvoided: number;
  successfulDodges: number;
  dodgesPerformed: number;
  abilityEfficiency: number; // 0..100
  coopAttacksCompleted: number;
  companionContributions: {
    damage: number;
    nodesDisabled: number;
    saves: number;
  };
  combatProfile: PlayerCombatProfile;
  doomAdaptationsTriggered: number;
}

export interface GameUISnapshot {
  phase: GamePhase;
  stage: StageId;
  stageIndex: number; // 0..3
  selectedHero: HeroId;
  heroName: string;
  playerHp: number;
  playerMaxHp: number;
  playerResource: number;
  playerMaxResource: number;
  playerResourceName: string;
  playerBlocking: boolean;
  abilities: AbilityCooldownSnapshot[];
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossShieldActive: boolean;
  bossShieldHp: number;
  bossShieldMaxHp: number;
  bossAccentHex: string;
  minionsRemaining: number;
  matchElapsed: number;
  matchRemaining: number;
  matchMaxDuration: number;
  introTitle: string;
  introSubtitle: string;
  introHint: string;
  introDescription: string;
  introTagline: string;
  introImageUrl: string;
  introProgress: number;
  defeatedProgress: number;
  tutorialText: string;
  tutorialVisible: boolean;
  // Companion (strictly null/inactive before Doom)
  companionActive: boolean;
  companionName: string;
  companionHeroId: HeroId | null;
  companionHp: number;
  companionMaxHp: number;
  companionDowned: boolean;
  companionReviveProgress: number;
  companionDecision: AIDecisionType;
  companionSignal: string;
  // Doom Dual Resonance & Adaptive state
  resonanceActive: boolean;
  resonanceRemaining: number;
  resonanceDuration: number;
  resonanceMeter: number; // 0..1
  resonanceCount: number;
  resonancePrompt: string;
  doomAdaptation: AdaptationType;
  doomAdaptationLabel: string;
  doomAdaptationRemaining: number;
  doomSoloBlockedFlash: boolean;
  coopNodes: CoopNodeSnapshot[];
  // Combat status callout
  bannerText: string;
  bannerTone: 'neutral' | 'warn' | 'coop' | 'hit';
  muted: boolean;
  volume: number;
  graphicsQuality: GraphicsQuality;
  // Developer inspector payload
  aiSnapshot: AIDecisionSnapshot | null;
  combatProfile: PlayerCombatProfile;
  config: GameConfig;
  // Special mini-battle & mid-fight skin transformation state
  specialEvent: SpecialEventId | null;
  activeSpecialBoss: SpecialBossId | null;
  bossTransformed: boolean;
  heroTransformed: boolean;
  // Practice combo lab state
  practiceTargetSlot: StageId | SpecialBossId;
  practiceAutoSpar: boolean;
  practiceHeroVariant: ModelVariant;
  practiceComboView: boolean;
  comboCount: number;
  comboStep: number;
  comboDamage: number;
  comboHistory: string[];
  // Custom .glb 3D model viewer & override state
  viewerTargetSlot: CharacterSlotId;
  viewerTargetVariant: ModelVariant;
  customModelSlots: CharacterSlotId[];
  customAltSlots: CharacterSlotId[];
  customModel: CustomModelInfo | null;
  customModelLoading: boolean;
  customModelError: string | null;
  viewerAutoRotate: boolean;
  showcaseHeroesLoaded: number;
  showcaseHeroesTotal: number;
  summary: EndSummary | null;
}

export interface CustomModelInfo {
  slotId: CharacterSlotId;
  variant: ModelVariant;
  kind: 'hero' | 'villain' | 'special';
  displayName: string;
  fileName: string;
  animations: string[];
  activeClipIndex: number;
  animationPlaying: boolean;
  meshCount: number;
  triangleCount: number;
  appliedInGame: boolean;
}

export interface MatchRulesState {
  stage: StageId;
  stageIndex: number;
  elapsedSeconds: number;
  maxDuration: number;
  playerHp: number;
  companionAllowed: boolean;
  doomMaxHp: number;
  doomHp: number;
  doomShieldActive: boolean;
  resonanceActive: boolean;
  coopStrikesLanded: number;
  requiredCoopStrikes: number;
  dualResonanceEnabled: boolean;
}
