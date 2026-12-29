import * as THREE from 'three';
import { BUNDLED_MODELS } from 'virtual:bundled-models';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArenaTheme, BuiltArena, buildArena, disposeArena } from './arenas';
import { ProceduralAudio } from './audio';
import {
  buildCombatProfile,
  createTelemetry,
  recordAttack,
  recordAvoidedDamage,
  recordDistanceSample,
  recordDodge,
  recordHit,
} from './combatMemory';
import { evaluateCompanionAI } from './companionAI';
import {
  ARENA_RADIUS,
  BOSS_HIT_RADIUS,
  COMPANION_HIT_RADIUS,
  DEFAULT_CONFIG,
  MINION_HIT_RADIUS,
  PLAYER_HIT_RADIUS,
  STAGE_ORDER,
  cloneConfig,
} from './config';
import { HERO_LIST, HEROES, pickCompanionHero } from './heroes';
import { checkMatchOutcome, isCompanionAllowed, validateDoomDamage } from './matchState';
import {
  CustomGLBAsset,
  WeaponTemplates,
  attachWeaponsToCharacter,
  buildCustomCharacterRig,
  disposeGLBAsset,
  getSlotDisplayName,
  getSlotTargetHeight,
  getSlotVariantLabel,
  isHeroSlot,
  isSpecialSlot,
  loadGLBFromFile,
  loadGLBFromUrl,
  loadWeaponGLB,
} from './customModels';
import {
  ArticulatedCharacter,
  buildBossModel,
  buildCoopNodeModel,
  buildHeroModel,
  buildMinionModel,
  disposeCharacter,
} from './models';
import { ProceduralActionKind, updateProceduralCharacterPose } from './proceduralRig';
import { ArenaTextureSet, createProceduralTextures, disposeTextures } from './textures';
import {
  AIDecisionSnapshot,
  AdaptationType,
  CharacterSlotId,
  DodgeDirection,
  EndSummary,
  GameConfig,
  GamePhase,
  GameUISnapshot,
  GraphicsQuality,
  HeroId,
  ModelVariant,
  SpecialBossId,
  SpecialEventId,
  StageId,
  TelemetryState,
} from './types';
import { VFXManager } from './vfx';
import { VILLAINS } from './villains';

interface Projectile {
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  damage: number;
  life: number;
  owner: 'player' | 'companion' | 'enemy';
  color: number;
  isCoop: boolean;
  isSpecial: boolean;
  isRicochet?: boolean;
  bouncesLeft?: number;
  homing?: boolean;
  isBoomerang?: boolean;
  returning?: boolean;
  hasHitBoss?: boolean;
  boomerangKind?: 'shield' | 'stormbreaker' | 'hammer';
  ownsMaterial?: boolean;
}

interface TelegraphHazard {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  radius: number;
  elapsed: number;
  windup: number;
  damage: number;
  color: number;
  type: 'circle' | 'ring' | 'vortex';
  targetTag: 'player' | 'companion' | 'both';
  detonated: boolean;
  linger: number;
}

interface MinionEntity {
  group: THREE.Group;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  hitFlash: number;
  orbitAngle: number;
}

interface IllusionEntity {
  model: ArticulatedCharacter;
  x: number;
  z: number;
  attackCooldown: number;
  life: number;
}

interface CoopNodeEntity {
  id: string;
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  active: boolean;
  destabilized: boolean;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _raycaster = new THREE.Raycaster();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class AvengersRushEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: GameUISnapshot) => void;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private textures: ArenaTextureSet;
  private vfx: VFXManager;
  private audio = new ProceduralAudio();

  private currentArena: BuiltArena | null = null;
  private showcaseGroup = new THREE.Group();
  private showcaseHeroes: Partial<Record<HeroId, ArticulatedCharacter>>;
  private showcaseTurnAngle = 0;

  // Dedicated Character aesthetic viewer (.glb studio stage with OrbitControls)
  private orbitControls: OrbitControls;
  private viewerGroup = new THREE.Group();
  private viewerFloorMesh: THREE.Mesh | null = null;
  private viewerPlinthMesh: THREE.Mesh | null = null;
  private viewerModel: THREE.Group | null = null;
  private viewerMixer: THREE.AnimationMixer | null = null;
  private viewerActions: THREE.AnimationAction[] = [];
  private viewerActiveClipIndex = 0;
  private viewerPlaying = true;
  private viewerAutoRotate = true;
  private viewerReturnPhase: GamePhase = 'title';
  private customAssets: Partial<Record<CharacterSlotId, CustomGLBAsset>> = {};
  private customAltAssets: Partial<Record<CharacterSlotId, CustomGLBAsset>> = {};
  private weaponTemplates: WeaponTemplates = { shield: null, stormbreaker: null };
  private showcaseUserInteracting = false;
  private showcaseTransitionPending = true;
  private titleSweepActive = false;
  private titleSweepElapsed = 0;
  private readonly titleSweepDuration = 3.8;
  private customModelLoading = false;
  private customModelError: string | null = null;
  private viewerTargetSlot: CharacterSlotId = 'ironman';
  private viewerTargetVariant: ModelVariant = 'base';

  // Game state
  private config: GameConfig = cloneConfig(DEFAULT_CONFIG);
  private phase: GamePhase = 'title';
  private previousPhase: GamePhase = 'playing';
  private selectedHero: HeroId = 'ironman';
  private stage: StageId = 'loki';
  private specialEvent: SpecialEventId | null = null;
  private activeSpecialBoss: SpecialBossId | null = null;
  private bossTransformed = false;
  private heroTransformed = false;
  private heroPowerupDamageMult = 1.0;
  private matchElapsed = 0;
  private introTimer = 0;
  private introDuration = 4.6;
  private fractureTimer = 0;
  private defeatedTimer = 0;
  private defeatedStage: StageId = 'loki';
  private hitStopTimer = 0;
  private shakeStrength = 0;
  private simTime = 0;

  // Entities
  private playerModel: ArticulatedCharacter | null = null;
  private playerX = 0;
  private playerZ = 10;
  private playerYaw = Math.PI;
  private playerHp = 210;
  private playerMaxHp = 210;
  private playerResource = 100;
  private playerMaxResource = 100;
  private playerDodgeTimer = 0;
  private playerDodgeCooldown = 0;
  private playerDodgeVx = 0;
  private playerDodgeVz = 0;
  private playerBlocking = false;
  private playerBlockHeld = false;
  private playerAnimTimer = 0;
  private playerAnimDuration = 0.24;
  private playerComboStep = 0;
  private playerComboResetTimer = 0;
  private playerActionKind: ProceduralActionKind = 'none';
  private playerWalkCycle = 0;
  private lastLeftClickTime = 0;
  private ironManThrusterTimer = 0;
  private hiddenBaseHammerMesh: THREE.Object3D | null = null;
  private visionBoomerang: {
    phase: 'out' | 'return';
    originX: number;
    originZ: number;
    dirX: number;
    dirZ: number;
    timer: number;
    hasHit: boolean;
    damage: number;
  } | null = null;
  private visionPhaseRush: {
    dirX: number;
    dirZ: number;
    timer: number;
    hasHit: boolean;
    damage: number;
  } | null = null;
  private cooldowns = { primary: 0, secondary: 0, dodge: 0, special: 0, coop: 0 };
  private hasMovedTutorial = false;
  private hasAttackedTutorial = false;
  private hasDodgedTutorial = false;

  // Practice combo lab state
  private practiceTargetSlot: StageId | SpecialBossId = 'loki';
  private practiceAutoSpar = false;
  private practiceHeroVariant: ModelVariant = 'base';
  private practiceComboView = false;
  private comboCount = 0;
  private comboDamage = 0;
  private comboResetTimer = 0;
  private comboHistory: string[] = [];
  private practiceQueuedComboSteps = 0;
  private practiceQueueTimer = 0;

  private bossModel: ArticulatedCharacter | null = null;
  private bossX = 0;
  private bossZ = -8;
  private bossYaw = 0;
  private bossHp = 460;
  private bossMaxHp = 460;
  private bossShieldActive = false;
  private bossShieldHp = 0;
  private bossShieldMaxHp = 0;
  private bossAttackTimer = 1.6;
  private bossSpecialTimer = 5.2;
  private bossTeleportTimer = 7.5;
  private bossStaggerTimer = 0;
  private bossTelegraphTimer = 0;
  private bossActionKind: ProceduralActionKind = 'none';
  private bossAnimDuration = 0.85;
  private bossAttackIndex = 0;
  private bossAmbientFxTimer = 0;
  private bossTelegraphTarget: 'player' | 'companion' = 'player';
  private bossAnimCycle = 0;
  private bossSoloBlockedFlash = 0;

  // Companion (STRICTLY null before Doctor Doom!)
  private companionModel: ArticulatedCharacter | null = null;
  private companionHeroId: HeroId | null = null;
  private companionX = -5;
  private companionZ = 7;
  private companionYaw = Math.PI;
  private companionHp = 240;
  private companionMaxHp = 240;
  private companionResource = 100;
  private companionDowned = false;
  private companionReviveProgress = 0;
  private companionAttackCd = 0;
  private companionSpecialCd = 0;
  private companionCoopCd = 0;
  private companionDodgeCd = 0;
  private companionDodgeTimer = 0;
  private companionDodgeVx = 0;
  private companionDodgeVz = 0;
  private companionWalkCycle = 0;
  private aiDecisionTimer = 0;
  private aiSnapshot: AIDecisionSnapshot | null = null;

  // Doom Dual Resonance & Adaptive state
  private coopNodes: CoopNodeEntity[] = [];
  private resonanceActive = false;
  private resonanceRemaining = 0;
  private resonanceMeter = 0;
  private coopStrikesLanded = 0;
  private requiredCoopStrikes = 2;
  private nodeRespawnTimer = 0;
  private doomAdaptation: AdaptationType = 'none';
  private doomAdaptationRemaining = 0;
  private doomAdaptTimer = 11;
  private doomAdaptationsTriggered = 0;

  // Dynamic entities
  private minions: MinionEntity[] = [];
  private illusions: IllusionEntity[] = [];
  private projectiles: Projectile[] = [];
  private hazards: TelegraphHazard[] = [];

  // Telemetry & UI feedback
  private telemetry: TelemetryState = createTelemetry();
  private distanceSampleTimer = 0;
  private bannerText = '';
  private bannerTone: 'neutral' | 'warn' | 'coop' | 'hit' = 'neutral';
  private bannerTimer = 0;
  private summary: EndSummary | null = null;
  private stagesCleared = 0;

  // Input state
  private keys = new Set<string>();
  private aimPoint = new THREE.Vector3(0, 0, -4);
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private rightClickTime = 0;

  // Loop & lifecycle
  private frameId = 0;
  private lastTs = 0;
  private snapshotTimer = 0;
  private disposed = false;

  private sharedProjGeo = new THREE.SphereGeometry(0.28, 10, 10);
  private sharedHazardGeo = new THREE.CircleGeometry(1, 32);
  private sharedRingGeo = new THREE.RingGeometry(0.72, 1.0, 36);

  constructor(container: HTMLElement, onSnapshot: (snap: GameUISnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.isSoftwareGl = detectSoftwareGl();

    this.sharedHazardGeo.rotateX(-Math.PI / 2);
    this.sharedRingGeo.rotateX(-Math.PI / 2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1623);
    this.scene.fog = new THREE.FogExp2(0x111927, 0.015);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(46, Math.max(0.5, w / Math.max(1, h)), 0.5, 1200);
    this.camera.position.set(0, 14, 24);
    this.camera.lookAt(0, 1.5, 0);

    // Balanced warm/cool 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x7fb5ff, 0x262d38, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe6c7, 2.6);
    this.keyLight.position.set(16, 26, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 75;
    this.keyLight.shadow.camera.left = -22;
    this.keyLight.shadow.camera.right = 22;
    this.keyLight.shadow.camera.top = 22;
    this.keyLight.shadow.camera.bottom = -22;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
    this.rimLight.position.set(-18, 14, -20);
    this.scene.add(this.rimLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.vfx = new VFXManager(this.isSoftwareGl ? 140 : 240);
    this.scene.add(this.vfx.group);

    // Opening title scene: Avengers Tower Siege battle pad with curved Tower & mothership beam
    this.loadArena('siege');
    this.showcaseHeroes = {
      ironman: buildHeroModel('ironman', this.textures.contactShadow, this.textures.runeRing),
      captain: buildHeroModel('captain', this.textures.contactShadow, this.textures.runeRing),
      thor: buildHeroModel('thor', this.textures.contactShadow, this.textures.runeRing),
    };
    HERO_LIST.forEach((id, i) => {
      const m = this.showcaseHeroes[id];
      if (!m) return;
      const angle = (i - 1) * 0.65;
      m.root.position.set(Math.sin(angle) * 2.85, 0, Math.cos(angle) * 0.9 - 0.6);
      m.root.rotation.y = -angle * 0.42;
      this.showcaseGroup.add(m.root);
    });
    this.scene.add(this.showcaseGroup);

    // Setup dedicated studio viewer pedestal & OrbitControls for Title, Select, Viewer & Combo View
    this.setupViewerStage();
    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enableDamping = !this.isSoftwareGl;
    this.orbitControls.dampingFactor = 0.06;
    this.orbitControls.enablePan = true;
    this.orbitControls.minDistance = 1.8;
    this.orbitControls.maxDistance = 36;
    this.orbitControls.maxPolarAngle = Math.PI * 0.495;
    this.orbitControls.autoRotate = !this.isSoftwareGl;
    this.orbitControls.autoRotateSpeed = 0.55;
    this.orbitControls.target.set(0, 2.2, -3.5);
    this.orbitControls.enabled = true;
    this.orbitControls.addEventListener('start', () => {
      if (this.phase === 'title' || this.phase === 'select') {
        this.showcaseUserInteracting = true;
        this.showcaseTransitionPending = false;
        this.titleSweepActive = false;
        this.orbitControls.autoRotate = false;
      }
    });
    this.camera.position.set(0, 3.2, 13.6);
    this.orbitControls.update();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitSnapshot(true);
    void this.loadBundledModels();

    this.lastTs = performance.now();
    this.scheduleNextTick();
  }

  private async loadBundledModels(): Promise<void> {
    const loadEntry = async (entry: (typeof BUNDLED_MODELS)[number]): Promise<void> => {
      try {
        const asset = await loadGLBFromUrl(
          entry.url,
          entry.fileName,
          entry.slotId,
          getSlotTargetHeight(entry.slotId),
          !this.isSoftwareGl,
          entry.variant
        );
        const targetMap = entry.variant === 'alt' ? this.customAltAssets : this.customAssets;
        if (this.disposed || targetMap[entry.slotId]) {
          disposeGLBAsset(asset);
          return;
        }
        targetMap[entry.slotId] = asset;
        if (entry.variant === 'base' && isHeroSlot(entry.slotId)) {
          this.replaceShowcaseHero(entry.slotId);
        }
        if (
          this.phase === 'viewer' &&
          this.viewerTargetSlot === entry.slotId &&
          this.viewerTargetVariant === entry.variant
        ) {
          this.mountViewerModel(entry.slotId, entry.variant);
        }
        this.emitSnapshot(true);
      } catch (err) {
        console.error(`Failed to load bundled model ${entry.url}:`, err);
        if (
          this.phase === 'viewer' &&
          this.viewerTargetSlot === entry.slotId &&
          this.viewerTargetVariant === entry.variant
        ) {
          this.customModelError =
            err instanceof Error
              ? `Failed to load ${entry.fileName}: ${err.message}`
              : `Failed to load ${entry.fileName}`;
          this.emitSnapshot(true);
        }
      }
    };

    // Load standalone pulled weapon GLBs (Captain America Shield & King Thor Stormbreaker)
    const weaponsTask = Promise.all([
      loadWeaponGLB('/models/weapons/captain_shield.glb', 0.82, 'shield', !this.isSoftwareGl)
        .then((grp) => {
          if (this.disposed) return;
          this.weaponTemplates.shield = grp;
          this.attachWeaponsToActiveRigs();
        })
        .catch((err) => console.error('Failed to load captain_shield.glb:', err)),
      loadWeaponGLB('/models/weapons/stormbreaker.glb', 1.28, 'axe', !this.isSoftwareGl)
        .then((grp) => {
          if (this.disposed) return;
          this.weaponTemplates.stormbreaker = grp;
          this.attachWeaponsToActiveRigs();
        })
        .catch((err) => console.error('Failed to load stormbreaker.glb:', err)),
    ]);

    if (BUNDLED_MODELS.length === 0) {
      await weaponsTask;
      return;
    }

    // Priority wave: load the 3 visible title-screen heroes first so the intro finishes fast
    const priorityEntries = BUNDLED_MODELS.filter(
      (e) => e.variant === 'base' && isHeroSlot(e.slotId)
    );
    const backgroundEntries = BUNDLED_MODELS.filter(
      (e) => !(e.variant === 'base' && isHeroSlot(e.slotId))
    );

    await Promise.all([weaponsTask, ...priorityEntries.map(loadEntry)]);

    // Stream remaining models in small batches in the background
    const batchSize = 3;
    for (let i = 0; i < backgroundEntries.length; i += batchSize) {
      if (this.disposed) return;
      const batch = backgroundEntries.slice(i, i + batchSize);
      await Promise.all(batch.map(loadEntry));
    }
  }

  private attachWeaponsToActiveRigs(): void {
    HERO_LIST.forEach((id) => {
      const m = this.showcaseHeroes[id];
      if (m) attachWeaponsToCharacter(m, this.weaponTemplates);
    });
    if (this.playerModel) attachWeaponsToCharacter(this.playerModel, this.weaponTemplates);
    if (this.companionModel) attachWeaponsToCharacter(this.companionModel, this.weaponTemplates);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = Math.max(0.5, w / Math.max(1, h));
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      e.repeat &&
      ['Space', 'KeyQ', 'KeyE', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'ShiftLeft', 'ShiftRight', 'Escape', 'KeyP'].includes(e.code)
    ) {
      return;
    }
    this.audio.unlock();
    this.keys.add(e.code);

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
    }
    if (this.phase === 'playing' || this.phase === 'practice') {
      if (e.code === 'Space') {
        e.preventDefault();
        this.tryPlayerDodge();
      } else if (e.code === 'Digit1') {
        // 1 -> Right click action
        if (this.selectedHero === 'thor' || this.selectedHero === 'vision') {
          this.tryPlayerBoomerangThrow();
        } else {
          this.tryPlayerSecondary();
        }
      } else if (e.code === 'Digit2') {
        // 2 -> Double click action
        if (this.selectedHero === 'captain' || this.selectedHero === 'thor' || this.selectedHero === 'vision') {
          this.tryPlayerBoomerangThrow();
        } else {
          this.tryPlayerPrimary();
        }
      } else if (e.code === 'KeyQ' || e.code === 'Digit3') {
        // 3 -> Q (Special)
        this.tryPlayerSpecial();
      } else if ((e.code === 'KeyE' || e.code === 'Digit4') && this.phase === 'playing') {
        // 4 -> E (Dual Resonance)
        this.tryPlayerCoop();
      } else if (e.code === 'ShiftLeft') {
        // Left Shift -> Right click action
        if (this.selectedHero === 'captain') {
          this.playerBlockHeld = true;
        } else if (this.selectedHero === 'thor' || this.selectedHero === 'vision') {
          this.tryPlayerBoomerangThrow();
        } else {
          this.tryPlayerSecondary();
        }
      } else if (e.code === 'ShiftRight') {
        // Right Shift -> Left click action
        this.tryPlayerPrimary();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'ShiftLeft') {
      this.playerBlockHeld = false;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_mouseNdc, this.camera);
    _raycaster.ray.intersectPlane(_groundPlane, this.aimPoint);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    this.handlePointerMove(e);
    if (this.phase !== 'playing' && this.phase !== 'practice') return;
    // Allow free 3D camera dragging inside Practice Combo View without accidental combo firing
    if (this.phase === 'practice' && this.practiceComboView) return;
    if (e.button === 0) {
      this.mouseDownLeft = true;
      const now = this.simTime;
      const isDouble = now - this.lastLeftClickTime > 0.06 && now - this.lastLeftClickTime < 0.34;
      this.lastLeftClickTime = now;
      if (isDouble && (this.selectedHero === 'captain' || this.selectedHero === 'thor')) {
        this.tryPlayerBoomerangThrow();
      } else {
        this.tryPlayerPrimary();
      }
    } else if (e.button === 2) {
      this.mouseDownRight = true;
      this.rightClickTime = this.simTime;
      if (this.selectedHero === 'captain') {
        this.playerBlockHeld = true;
      } else if (this.selectedHero === 'thor') {
        this.tryPlayerBoomerangThrow();
      } else {
        this.tryPlayerSecondary();
      }
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.button === 0) {
      this.mouseDownLeft = false;
    } else if (e.button === 2) {
      this.mouseDownRight = false;
      if ((this.phase === 'playing' || this.phase === 'practice') && this.selectedHero === 'captain') {
        const held = this.simTime - this.rightClickTime;
        this.playerBlockHeld = false;
        this.playerBlocking = false;
        if (held < 0.28) {
          this.tryPlayerSecondary();
        }
      }
    }
  };

  // --- Public API for React UI ---
  private setupViewerStage(): void {
    this.viewerGroup.visible = false;

    // Studio floor disc (hidden when showing a matching 3D arena backdrop)
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.5, 0.25, 48),
      new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.72, metalness: 0.25 })
    );
    floor.position.y = -0.13;
    floor.receiveShadow = true;
    this.viewerFloorMesh = floor;
    this.viewerGroup.add(floor);

    // Brushed metallic turntable plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.85, 2.08, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: 0x262f3f, roughness: 0.34, metalness: 0.85 })
    );
    plinth.position.y = -0.07;
    plinth.receiveShadow = true;
    this.viewerPlinthMesh = plinth;
    this.viewerGroup.add(plinth);

    // Crisp rim accent ring on plinth edge
    const trim = new THREE.Mesh(
      new THREE.RingGeometry(1.82, 1.9, 64),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    trim.rotation.x = -Math.PI / 2;
    trim.position.y = 0.008;
    this.viewerGroup.add(trim);

    // Subtle studio floor ring decal
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({
        map: this.textures.runeRing,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.y = 0.004;
    this.viewerGroup.add(decal);

    this.scene.add(this.viewerGroup);
  }

  private restoreArenaLighting(): void {
    if (this.currentArena) {
      this.renderer.toneMappingExposure = this.currentArena.exposure;
      this.scene.background = new THREE.Color(this.currentArena.skyColor);
      this.scene.fog = new THREE.FogExp2(this.currentArena.fogColor, this.currentArena.fogDensity);
      this.keyLight.color.setHex(this.currentArena.keyColor);
      this.keyLight.intensity = this.currentArena.keyIntensity;
      this.keyLight.position.set(...this.currentArena.keyPosition);
      this.hemiLight.color.setHex(this.currentArena.hemiSky);
      this.hemiLight.groundColor.setHex(this.currentArena.hemiGround);
      this.hemiLight.intensity = this.currentArena.hemiIntensity;
      this.rimLight.color.setHex(this.currentArena.rimColor);
      this.rimLight.intensity = this.currentArena.rimIntensity;
      this.rimLight.position.set(-18, 14, -20);
    }
  }

  private clearViewerModel(): void {
    if (this.viewerMixer) {
      this.viewerMixer.stopAllAction();
      this.viewerMixer = null;
    }
    this.viewerActions = [];
    if (this.viewerModel) {
      this.viewerGroup.remove(this.viewerModel);
      this.viewerModel = null;
    }
  }

  private applyViewerArenaBackdrop(slotId: CharacterSlotId): void {
    // Load the character's matching 3D arena inside Character aesthetic!
    if (isHeroSlot(slotId)) {
      this.loadArena('hangar', false);
    } else if (isSpecialSlot(slotId)) {
      const legacyTheme: ArenaTheme =
        slotId === 'gojira' ? 'loki' : slotId === 'hela' ? 'thanos' : 'doom';
      this.loadArena(legacyTheme, true);
      if (slotId === 'gojira') {
        this.scene.background = new THREE.Color(0x0b1a2b);
        this.scene.fog = new THREE.FogExp2(0x0e2238, 0.015);
        this.rimLight.color.setHex(0x38bdf8);
      } else if (slotId === 'hela') {
        this.scene.background = new THREE.Color(0x11241d);
        this.scene.fog = new THREE.FogExp2(0x152c24, 0.015);
        this.rimLight.color.setHex(0x10b981);
      } else {
        this.scene.background = new THREE.Color(0x2a0c05);
        this.scene.fog = new THREE.FogExp2(0x3a1106, 0.014);
        this.rimLight.color.setHex(0xf97316);
      }
    } else {
      this.loadArena(slotId, false);
    }
    if (this.currentArena) this.currentArena.group.visible = true;
    // Keep character textures crisp & vivid while preserving arena atmosphere
    this.hemiLight.intensity = Math.max(this.hemiLight.intensity, 1.15);
    this.keyLight.intensity = Math.max(this.keyLight.intensity, 2.75);
    this.rimLight.intensity = Math.max(this.rimLight.intensity, 1.45);
    if (this.viewerFloorMesh) this.viewerFloorMesh.visible = false;
    if (this.viewerPlinthMesh) this.viewerPlinthMesh.visible = false;
  }

  private mountViewerModel(slotId: CharacterSlotId, variant: ModelVariant = 'base'): void {
    this.clearViewerModel();
    this.viewerTargetSlot = slotId;
    this.viewerTargetVariant = variant;
    this.applyViewerArenaBackdrop(slotId);

    const asset =
      variant === 'alt'
        ? this.customAltAssets[slotId] ?? this.customAssets[slotId]
        : this.customAssets[slotId];

    if (asset) {
      const rig = buildCustomCharacterRig(asset, this.textures.contactShadow, this.textures.runeRing);
      attachWeaponsToCharacter(rig, this.weaponTemplates);
      this.viewerModel = rig.root;
      this.viewerGroup.add(this.viewerModel);

      if (asset.animations.length > 0 && rig.mixer) {
        this.viewerMixer = rig.mixer;
        this.viewerMixer.stopAllAction();
        this.viewerActions = asset.animations.map((clip) => this.viewerMixer!.clipAction(clip));
        this.viewerActiveClipIndex = 0;
        const first = this.viewerActions[0];
        first.reset().play();
        first.paused = !this.viewerPlaying;
      }
      this.resetViewerCamera(asset.boundingRadius, asset.normalizedHeight * 0.5);
    } else if (isHeroSlot(slotId)) {
      const rig = buildHeroModel(slotId, this.textures.contactShadow, this.textures.runeRing);
      this.viewerModel = rig.root;
      this.viewerGroup.add(this.viewerModel);
      this.resetViewerCamera(1.35, 1.08);
    } else if (isSpecialSlot(slotId)) {
      const fallbackStage: StageId = slotId === 'gojira' ? 'thanos' : slotId === 'hela' ? 'loki' : 'doom';
      const rig = buildBossModel(fallbackStage, this.textures.contactShadow, this.textures.runeRing);
      this.viewerModel = rig.root;
      this.viewerGroup.add(this.viewerModel);
      const targetH = getSlotTargetHeight(slotId);
      this.resetViewerCamera(targetH * 0.58, targetH * 0.5);
    } else {
      const rig = buildBossModel(slotId, this.textures.contactShadow, this.textures.runeRing);
      this.viewerModel = rig.root;
      this.viewerGroup.add(this.viewerModel);
      const targetH = getSlotTargetHeight(slotId);
      const radiusHint = slotId === 'thanos' ? 2.1 : slotId === 'doom' ? 1.85 : slotId === 'ultron' ? 1.65 : 1.48;
      this.resetViewerCamera(radiusHint, targetH * 0.5);
    }
  }

  public selectViewerSlot(slotId: CharacterSlotId, variant: ModelVariant = 'base'): void {
    this.audio.unlock();
    this.customModelError = null;
    if (isHeroSlot(slotId)) {
      this.selectedHero = slotId;
    }
    if (this.phase !== 'viewer') {
      this.openModelViewer(slotId, variant);
      return;
    }
    this.mountViewerModel(slotId, variant);
    this.audio.lightHit();
    this.emitSnapshot(true);
  }

  public openModelViewer(slotId: CharacterSlotId = 'ironman', variant: ModelVariant = 'base'): void {
    this.audio.unlock();
    if (this.phase !== 'viewer') {
      this.viewerReturnPhase = this.phase === 'playing' || this.phase === 'paused' ? 'select' : this.phase;
    }
    this.phase = 'viewer';
    this.practiceComboView = false;
    if (isHeroSlot(slotId)) {
      this.selectedHero = slotId;
    }
    this.showcaseGroup.visible = false;
    this.vfx.group.visible = false;
    this.clearCombatEntities();
    this.viewerGroup.visible = true;
    this.mountViewerModel(slotId, variant);
    this.orbitControls.enabled = true;
    this.orbitControls.minDistance = 1.6;
    this.orbitControls.maxDistance = 32;
    this.orbitControls.autoRotate = !this.isSoftwareGl && this.viewerAutoRotate;
    this.orbitControls.autoRotateSpeed = 1.4;
    this.emitSnapshot(true);
  }

  public closeModelViewer(): void {
    this.viewerGroup.visible = false;
    this.clearViewerModel();
    this.vfx.group.visible = true;
    const nextPhase = this.viewerReturnPhase === 'viewer' ? 'title' : this.viewerReturnPhase;
    this.phase = nextPhase;
    if (nextPhase === 'select') {
      this.loadArena('hangar', false);
    } else {
      this.loadArena('siege', false);
    }
    this.showcaseGroup.visible = true;
    this.showcaseUserInteracting = false;
    this.showcaseTransitionPending = true;
    this.orbitControls.enabled = true;
    this.orbitControls.minDistance = 4.0;
    this.orbitControls.maxDistance = 36;
    this.orbitControls.autoRotate = !this.isSoftwareGl;
    this.orbitControls.autoRotateSpeed = 0.5;
    this.emitSnapshot(true);
  }

  public resetViewerCamera(radiusHint?: number, targetY?: number): void {
    const fallbackH = getSlotTargetHeight(this.viewerTargetSlot);
    const asset =
      this.viewerTargetVariant === 'alt'
        ? this.customAltAssets[this.viewerTargetSlot] ?? this.customAssets[this.viewerTargetSlot]
        : this.customAssets[this.viewerTargetSlot];
    const r = radiusHint ?? (asset ? asset.boundingRadius : fallbackH * 0.62);
    const y = targetY ?? (asset ? asset.normalizedHeight * 0.5 : fallbackH * 0.5);
    const dist = Math.max(3.6, Math.min(13.5, r * 2.95));
    this.camera.position.set(dist * 0.42, dist * 0.46, dist);
    this.orbitControls.target.set(0, y, 0);
    this.orbitControls.update();
  }

  public setViewerAutoRotate(enabled: boolean): void {
    this.viewerAutoRotate = enabled;
    this.orbitControls.autoRotate = !this.isSoftwareGl && enabled && this.phase === 'viewer';
    this.emitSnapshot(true);
  }

  public setViewerClip(index: number): void {
    if (!this.viewerMixer || index < 0 || index >= this.viewerActions.length) return;
    this.viewerActions.forEach((act, i) => {
      if (i === index) {
        act.reset().fadeIn(0.2).play();
        act.paused = !this.viewerPlaying;
      } else {
        act.fadeOut(0.2);
      }
    });
    this.viewerActiveClipIndex = index;
    this.emitSnapshot(true);
  }

  public setViewerPlaying(playing: boolean): void {
    this.viewerPlaying = playing;
    const act = this.viewerActions[this.viewerActiveClipIndex];
    if (act) act.paused = !playing;
    this.emitSnapshot(true);
  }

  private replaceShowcaseHero(heroId: HeroId): void {
    const prev = this.showcaseHeroes[heroId];
    if (!prev) return;
    const pos = prev.root.position.clone();
    const rotY = prev.root.rotation.y;
    const scale = prev.root.scale.x;
    this.showcaseGroup.remove(prev.root);
    disposeCharacter(prev);

    const custom = this.customAssets[heroId];
    const next = custom
      ? buildCustomCharacterRig(custom, this.textures.contactShadow, this.textures.runeRing)
      : buildHeroModel(heroId, this.textures.contactShadow, this.textures.runeRing);
    attachWeaponsToCharacter(next, this.weaponTemplates);
    next.root.position.copy(pos);
    next.root.rotation.y = rotY;
    next.root.scale.setScalar(scale);
    this.showcaseHeroes[heroId] = next;
    this.showcaseGroup.add(next.root);
  }

  private createHeroCharacter(heroId: HeroId): ArticulatedCharacter {
    const custom = this.customAssets[heroId];
    if (custom) {
      const rig = buildCustomCharacterRig(custom, this.textures.contactShadow, this.textures.runeRing);
      attachWeaponsToCharacter(rig, this.weaponTemplates);
      return rig;
    }
    return buildHeroModel(heroId, this.textures.contactShadow, this.textures.runeRing);
  }

  private createBossCharacter(stage: StageId): ArticulatedCharacter {
    const custom = this.customAssets[stage];
    if (custom) {
      return buildCustomCharacterRig(custom, this.textures.contactShadow, this.textures.runeRing);
    }
    return buildBossModel(stage, this.textures.contactShadow, this.textures.runeRing);
  }

  public async loadCustomGLBFile(
    file: File,
    targetSlot?: CharacterSlotId,
    targetVariant?: ModelVariant
  ): Promise<void> {
    this.audio.unlock();
    const slot: CharacterSlotId =
      targetSlot ?? (this.phase === 'viewer' ? this.viewerTargetSlot : 'ironman');
    const variant: ModelVariant =
      targetVariant ?? (this.phase === 'viewer' ? this.viewerTargetVariant : 'base');
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      this.customModelError = 'Please select a .glb or .gltf 3D model file.';
      this.emitSnapshot(true);
      return;
    }

    this.customModelLoading = true;
    this.customModelError = null;
    this.emitSnapshot(true);

    try {
      const targetHeight = getSlotTargetHeight(slot);
      const asset = await loadGLBFromFile(file, slot, targetHeight, !this.isSoftwareGl, variant);
      const map = variant === 'alt' ? this.customAltAssets : this.customAssets;
      const prev = map[slot];
      if (prev) {
        disposeGLBAsset(prev);
      }
      map[slot] = asset;
      this.viewerPlaying = true;
      if (variant === 'base' && isHeroSlot(slot)) {
        this.selectedHero = slot;
        this.replaceShowcaseHero(slot);
      }

      // Open studio viewer focused on the uploaded hero/villain/special & variant
      this.openModelViewer(slot, variant);
      this.audio.companionArrival();
    } catch (err) {
      this.customModelError =
        err instanceof Error ? `Failed to load GLB: ${err.message}` : 'Failed to parse .glb model.';
    } finally {
      this.customModelLoading = false;
      this.emitSnapshot(true);
    }
  }

  public clearCustomGLB(targetSlot?: CharacterSlotId, targetVariant?: ModelVariant): void {
    const slot: CharacterSlotId = targetSlot ?? this.viewerTargetSlot;
    const variant: ModelVariant = targetVariant ?? this.viewerTargetVariant;
    const map = variant === 'alt' ? this.customAltAssets : this.customAssets;
    const prev = map[slot];
    if (prev) {
      disposeGLBAsset(prev);
      delete map[slot];
    }
    this.customModelError = null;
    if (variant === 'base' && isHeroSlot(slot)) {
      this.replaceShowcaseHero(slot);
    }
    if (this.phase === 'viewer') {
      this.mountViewerModel(slot, variant);
    }
    this.emitSnapshot(true);
  }

  private createSpecialBossCharacter(bossId: SpecialBossId): ArticulatedCharacter {
    const custom = this.customAssets[bossId];
    if (custom) {
      return buildCustomCharacterRig(custom, this.textures.contactShadow, this.textures.runeRing);
    }
    const fallbackStage: StageId = bossId === 'gojira' ? 'thanos' : bossId === 'hela' ? 'loki' : 'doom';
    return buildBossModel(fallbackStage, this.textures.contactShadow, this.textures.runeRing);
  }

  public startSpecialEvent(eventId: SpecialEventId): void {
    this.audio.unlock();
    if (this.phase === 'viewer') {
      this.orbitControls.enabled = false;
      this.viewerGroup.visible = false;
      this.clearViewerModel();
      if (this.currentArena) this.currentArena.group.visible = true;
      this.vfx.group.visible = true;
      this.restoreArenaLighting();
    }
    this.showcaseGroup.visible = false;
    this.selectedHero = 'thor';
    this.resetMatchState();
    this.specialEvent = eventId;
    this.activeSpecialBoss = eventId === 'gojira' ? 'gojira' : 'hela';
    this.clearCombatEntities();

    // Preserve existing legacy arenas for special mini-battles (Godzilla, Hela, Surtur)
    this.loadArena(eventId === 'gojira' ? 'loki' : 'thanos', true);
    if (eventId === 'gojira') {
      this.scene.background = new THREE.Color(0x0b1a2b);
      this.scene.fog = new THREE.FogExp2(0x0e2238, 0.015);
      this.keyLight.color.setHex(0xbfe8ff);
      this.rimLight.color.setHex(0x38bdf8);
    } else {
      this.scene.background = new THREE.Color(0x11241d);
      this.scene.fog = new THREE.FogExp2(0x152c24, 0.015);
      this.keyLight.color.setHex(0xd4ffea);
      this.rimLight.color.setHex(0x10b981);
    }

    this.playerX = 0;
    this.playerZ = 10.5;
    this.playerYaw = Math.PI;
    this.playerModel = this.createHeroCharacter('thor');
    this.playerModel.root.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.playerModel.root);

    this.bossX = 0;
    this.bossZ = -8.2;
    this.bossYaw = 0;
    this.bossMaxHp = eventId === 'gojira' ? 760 : 540;
    this.bossHp = this.bossMaxHp;
    this.bossShieldActive = false;
    this.bossShieldMaxHp = 0;
    this.bossShieldHp = 0;
    this.bossAttackTimer = 1.5;
    this.bossSpecialTimer = 4.2;
    this.bossStaggerTimer = 0;
    this.bossTelegraphTimer = 0;
    this.bossModel = this.createSpecialBossCharacter(this.activeSpecialBoss);
    this.bossModel.root.position.set(this.bossX, 0, this.bossZ);
    this.scene.add(this.bossModel.root);

    this.phase = 'intro';
    this.introTimer = 2.0;
    this.audio.portalOpen();
    this.vfx.spawnShockwave(0, -8.2, eventId === 'gojira' ? 0x38bdf8 : 0x10b981, 1.5, 11, 0.8);
    this.showBanner(
      eventId === 'gojira'
        ? 'Special Battle: Thor vs. Godzilla!'
        : 'Ragnarok: Defeat Hela before Surtur awakens!',
      'coop',
      3.8
    );
    this.emitSnapshot(true);
  }

  public openHeroSelect(): void {
    this.audio.unlock();
    if (this.selectedHero === 'vision') this.selectedHero = 'ironman';
    if (this.phase === 'viewer') {
      this.viewerGroup.visible = false;
      this.clearViewerModel();
      this.vfx.group.visible = true;
    }
    this.phase = 'select';
    this.practiceComboView = false;
    this.titleSweepActive = false;
    this.loadArena('hangar');
    this.showcaseGroup.visible = true;
    this.showcaseUserInteracting = false;
    this.showcaseTransitionPending = true;
    this.orbitControls.enabled = true;
    this.orbitControls.minDistance = 4.0;
    this.orbitControls.maxDistance = 36;
    this.orbitControls.autoRotate = !this.isSoftwareGl;
    this.orbitControls.autoRotateSpeed = 0.5;
    this.clearCombatEntities();
    this.emitSnapshot(true);
  }

  public returnToTitle(): void {
    this.audio.unlock();
    if (this.selectedHero === 'vision') this.selectedHero = 'ironman';
    this.clearCombatEntities();
    this.practiceComboView = false;
    this.titleSweepActive = false;
    this.phase = 'title';
    this.loadArena('siege');
    this.showcaseGroup.visible = true;
    this.showcaseUserInteracting = false;
    this.showcaseTransitionPending = true;
    this.orbitControls.enabled = true;
    this.orbitControls.minDistance = 4.0;
    this.orbitControls.maxDistance = 36;
    this.orbitControls.autoRotate = !this.isSoftwareGl;
    this.orbitControls.autoRotateSpeed = 0.5;
    this.emitSnapshot(true);
  }

  public triggerThunder(): void {
    this.audio.unlock();
    this.audio.thunderCrack();
  }

  public startTitleIntroSweep(): void {
    if (this.phase !== 'title') return;
    this.titleSweepActive = true;
    this.titleSweepElapsed = 0;
    this.showcaseTransitionPending = false;
    this.showcaseUserInteracting = false;
    this.orbitControls.autoRotate = false;
    // Start behind Iron Man, Captain America, and Thor for a full 360° reveal
    this.camera.position.set(0, 4.2, -15.0);
    this.orbitControls.target.set(0, 2.15, -4.0);
    this.orbitControls.update();
  }

  public cancelTitleIntroSweep(): void {
    this.titleSweepActive = false;
  }

  // --- Practice Combo Lab API ---
  private buildPracticeHero(heroId: HeroId, variant: ModelVariant): ArticulatedCharacter {
    const asset =
      variant === 'alt'
        ? this.customAltAssets[heroId] ?? this.customAssets[heroId]
        : this.customAssets[heroId];
    if (asset) {
      const rig = buildCustomCharacterRig(asset, this.textures.contactShadow, this.textures.runeRing);
      attachWeaponsToCharacter(rig, this.weaponTemplates);
      return rig;
    }
    return buildHeroModel(heroId, this.textures.contactShadow, this.textures.runeRing);
  }

  private buildPracticeTarget(targetSlot: StageId | SpecialBossId): ArticulatedCharacter {
    if (isSpecialSlot(targetSlot)) {
      return this.createSpecialBossCharacter(targetSlot);
    }
    return this.createBossCharacter(targetSlot);
  }

  public openPractice(heroId?: HeroId, targetSlot?: StageId | SpecialBossId): void {
    this.audio.unlock();
    if (this.phase === 'viewer') {
      this.orbitControls.enabled = false;
      this.viewerGroup.visible = false;
      this.clearViewerModel();
      if (this.currentArena) this.currentArena.group.visible = true;
      this.vfx.group.visible = true;
      this.restoreArenaLighting();
    }
    this.showcaseGroup.visible = false;
    if (heroId) this.selectedHero = heroId;
    if (targetSlot) this.practiceTargetSlot = targetSlot;
    this.resetMatchState();
    this.resetPracticeCombo();
    this.clearCombatEntities();

    const slot = this.practiceTargetSlot;
    const isSpecialTarget = isSpecialSlot(slot);
    const arenaStage: StageId = isSpecialTarget
      ? slot === 'surtur'
        ? 'doom'
        : slot === 'hela'
          ? 'thanos'
          : 'loki'
      : slot;
    this.loadArena(arenaStage, isSpecialTarget);
    this.stage = arenaStage;
    this.activeSpecialBoss = isSpecialTarget ? slot : null;

    this.playerX = 0;
    this.playerZ = 5.2;
    this.playerYaw = Math.PI;
    this.playerModel = this.buildPracticeHero(this.selectedHero, this.practiceHeroVariant);
    this.playerModel.root.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.playerModel.root);

    this.bossX = 0;
    this.bossZ = -2.8;
    this.bossYaw = 0;
    this.bossMaxHp = 1000;
    this.bossHp = 1000;
    this.bossShieldActive = false;
    this.bossAttackTimer = 2.0;
    this.bossSpecialTimer = 5.0;
    this.bossStaggerTimer = 0;
    this.bossTelegraphTimer = 0;
    this.bossModel = this.buildPracticeTarget(this.practiceTargetSlot);
    this.bossModel.root.position.set(this.bossX, 0, this.bossZ);
    this.scene.add(this.bossModel.root);

    this.phase = 'practice';
    this.practiceComboView = false;
    this.orbitControls.enabled = false;
    this.audio.portalOpen();
    this.showBanner(`Practice Arena — Test combos with ${HEROES[this.selectedHero].name}!`, 'coop', 2.8);
    this.emitSnapshot(true);
  }

  public setPracticeHero(heroId: HeroId, variant: ModelVariant = this.practiceHeroVariant): void {
    this.audio.unlock();
    this.visionBoomerang = null;
    this.visionPhaseRush = null;
    this.setVisionPhaseOpacity(1);
    this.selectedHero = heroId;
    this.practiceHeroVariant = variant;
    const h = HEROES[heroId];
    this.playerMaxHp = h.maxHp;
    this.playerHp = h.maxHp;
    this.playerMaxResource = h.maxResource;
    this.playerResource = h.maxResource;
    if (this.phase === 'practice' && this.playerModel) {
      const px = this.playerX;
      const pz = this.playerZ;
      const yaw = this.playerYaw;
      this.restoreHeldWeaponVisibility();
      this.scene.remove(this.playerModel.root);
      disposeCharacter(this.playerModel);
      this.playerModel = this.buildPracticeHero(heroId, variant);
      this.playerModel.root.position.set(px, 0, pz);
      this.playerModel.root.rotation.y = yaw;
      this.scene.add(this.playerModel.root);
      this.vfx.spawnShockwave(px, pz, variant === 'alt' ? 0xfacc15 : 0x38bdf8, 0.7, 6.2, 0.55);
      this.audio.companionArrival();
    }
    this.emitSnapshot(true);
  }

  public setPracticeTarget(targetSlot: StageId | SpecialBossId): void {
    this.audio.unlock();
    this.practiceTargetSlot = targetSlot;
    if (this.phase === 'practice' && this.bossModel) {
      const bx = this.bossX;
      const bz = this.bossZ;
      this.scene.remove(this.bossModel.root);
      disposeCharacter(this.bossModel);
      const isSpecialTarget = isSpecialSlot(targetSlot);
      const arenaStage: StageId = isSpecialTarget
        ? targetSlot === 'surtur'
          ? 'doom'
          : targetSlot === 'hela'
            ? 'thanos'
            : 'loki'
        : targetSlot;
      this.loadArena(arenaStage, isSpecialTarget);
      this.activeSpecialBoss = isSpecialTarget ? targetSlot : null;
      this.stage = arenaStage;
      this.bossModel = this.buildPracticeTarget(targetSlot);
      this.bossModel.root.position.set(bx, 0, bz);
      this.bossHp = this.bossMaxHp;
      this.scene.add(this.bossModel.root);
      this.vfx.spawnShockwave(bx, bz, 0xf59e0b, 0.9, 8.2, 0.6);
      this.audio.portalOpen();
    }
    this.emitSnapshot(true);
  }

  public setPracticeAutoSpar(enabled: boolean): void {
    this.practiceAutoSpar = enabled;
    this.bossAttackTimer = 1.4;
    this.bossSpecialTimer = 4.2;
    this.emitSnapshot(true);
  }

  public runPracticeCombo(): void {
    this.audio.unlock();
    if (this.phase !== 'practice') return;
    // Aim squarely at dummy & step forward into striking range for clean 3-hit combo showcase
    this.aimPoint.set(this.bossX, 0, this.bossZ);
    const dx = this.bossX - this.playerX;
    const dz = this.bossZ - this.playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist > 4.2) {
      const ndx = dx / dist;
      const ndz = dz / dist;
      this.playerX = this.bossX - ndx * 3.1;
      this.playerZ = this.bossZ - ndz * 3.1;
    }
    this.playerResource = this.playerMaxResource;
    this.cooldowns.primary = 0;
    this.playerComboStep = 0;
    this.practiceQueuedComboSteps = 3;
    this.practiceQueueTimer = 0.01;
    this.emitSnapshot(true);
  }

  public triggerPracticeSpecial(): void {
    this.audio.unlock();
    if (this.phase !== 'practice') return;
    this.aimPoint.set(this.bossX, 0, this.bossZ);
    this.playerResource = this.playerMaxResource;
    this.cooldowns.special = 0;
    this.tryPlayerSpecial();
    this.emitSnapshot(true);
  }

  public triggerPracticeBossAttack(isSpecial = false): void {
    this.audio.unlock();
    if (this.phase !== 'practice' || !this.bossModel) return;
    this.executeBossAttack(isSpecial, this.playerX, this.playerZ, true);
    this.emitSnapshot(true);
  }

  public resetPracticeCombo(): void {
    this.comboCount = 0;
    this.comboDamage = 0;
    this.comboResetTimer = 0;
    this.comboHistory = [];
    this.playerComboStep = 0;
    this.practiceQueuedComboSteps = 0;
    this.bossHp = this.bossMaxHp;
    this.emitSnapshot(true);
  }

  public setPracticeComboView(enabled: boolean): void {
    this.audio.unlock();
    this.practiceComboView = enabled;
    if (this.phase === 'practice') {
      if (enabled) {
        this.orbitControls.enabled = true;
        this.orbitControls.autoRotate = false;
        this.orbitControls.minDistance = 2.0;
        this.orbitControls.maxDistance = 18.0;
        const focusY = this.selectedHero === 'ironman' ? 1.55 : 1.25;
        this.orbitControls.target.set(this.playerX, focusY, this.playerZ);
        // Frame hero from crisp front-3/4 angle so hands, elbows, legs & weapon throws shine!
        const angle = this.playerYaw - 0.55;
        this.camera.position.set(
          this.playerX + Math.sin(angle) * 4.8,
          focusY + 0.95,
          this.playerZ + Math.cos(angle) * 4.8
        );
        this.orbitControls.update();
      } else {
        this.orbitControls.enabled = false;
      }
    }
    this.emitSnapshot(true);
  }

  public triggerPracticeThrow(): void {
    this.audio.unlock();
    if (this.phase !== 'practice') return;
    this.aimPoint.set(this.bossX, 0, this.bossZ);
    this.playerResource = this.playerMaxResource;
    this.cooldowns.secondary = 0;
    this.tryPlayerBoomerangThrow();
    this.emitSnapshot(true);
  }

  private pushComboMove(label: string): void {
    this.comboHistory = [...this.comboHistory.slice(-4), label];
    this.comboResetTimer = 2.8;
  }

  public selectHero(heroId: HeroId): void {
    this.audio.unlock();
    this.selectedHero = heroId;
    this.audio.lightHit();
    this.emitSnapshot(true);
  }

  public startMatch(heroId?: HeroId): void {
    this.audio.unlock();
    this.orbitControls.enabled = false;
    this.practiceComboView = false;
    if (this.selectedHero === 'vision' && (!heroId || heroId === 'vision')) {
      this.selectedHero = 'ironman';
    }
    if (this.phase === 'viewer') {
      this.viewerGroup.visible = false;
      this.clearViewerModel();
      if (this.currentArena) this.currentArena.group.visible = true;
      this.vfx.group.visible = true;
      this.restoreArenaLighting();
    }
    if (heroId) this.selectedHero = heroId;
    this.showcaseGroup.visible = false;
    this.resetMatchState();
    this.beginStage('loki', false);
    this.emitSnapshot(true);
  }

  public restartMatch(): void {
    this.startMatch(this.selectedHero);
  }

  public returnToSelect(): void {
    this.clearCombatEntities();
    this.phase = 'select';
    this.practiceComboView = false;
    this.titleSweepActive = false;
    this.loadArena('hangar');
    this.showcaseGroup.visible = true;
    this.showcaseUserInteracting = false;
    this.showcaseTransitionPending = true;
    this.orbitControls.enabled = true;
    this.orbitControls.minDistance = 4.0;
    this.orbitControls.maxDistance = 36;
    this.orbitControls.autoRotate = !this.isSoftwareGl;
    this.orbitControls.autoRotateSpeed = 0.5;
    this.emitSnapshot(true);
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.previousPhase = this.phase;
      this.phase = 'paused';
      this.emitSnapshot(true);
    } else if (!paused && this.phase === 'paused') {
      this.phase = this.previousPhase;
      this.lastTs = performance.now();
      this.emitSnapshot(true);
    }
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
    this.emitSnapshot(true);
  }

  public setVolume(v: number): void {
    this.audio.setVolume(v);
    this.emitSnapshot(true);
  }

  public setGraphicsQuality(q: GraphicsQuality): void {
    this.config.graphicsQuality = q;
    const pr =
      this.isSoftwareGl || q === 'low'
        ? 1
        : q === 'medium'
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pr);
    const shadows = !this.isSoftwareGl && q !== 'low';
    this.renderer.shadowMap.enabled = shadows;
    this.keyLight.castShadow = shadows;
    this.emitSnapshot(true);
  }

  public updateConfig(patch: Partial<GameConfig>): void {
    this.config = cloneConfig({
      ...this.config,
      ...patch,
      novelty: {
        ...this.config.novelty,
        ...(patch.novelty ?? {}),
      },
    });
    if (patch.graphicsQuality) {
      this.setGraphicsQuality(patch.graphicsQuality);
    }
    this.emitSnapshot(true);
  }

  public jumpToStage(stage: StageId): void {
    this.audio.unlock();
    this.orbitControls.enabled = false;
    this.practiceComboView = false;
    if (this.phase === 'viewer') {
      this.viewerGroup.visible = false;
      this.clearViewerModel();
      if (this.currentArena) this.currentArena.group.visible = true;
      this.vfx.group.visible = true;
      this.restoreArenaLighting();
      this.resetMatchState();
      this.showcaseGroup.visible = false;
    } else if (
      this.phase === 'title' ||
      this.phase === 'select' ||
      this.phase === 'victory' ||
      this.phase === 'defeat'
    ) {
      this.resetMatchState();
      this.showcaseGroup.visible = false;
    }
    this.stagesCleared = STAGE_ORDER.indexOf(stage);
    this.beginStage(stage, stage === 'doom');
    this.emitSnapshot(true);
  }

  public triggerTouchAction(action: 'primary' | 'secondary' | 'dodge' | 'special' | 'coop'): void {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (action === 'primary') this.tryPlayerPrimary();
    if (action === 'secondary') this.tryPlayerSecondary();
    if (action === 'dodge') this.tryPlayerDodge();
    if (action === 'special') this.tryPlayerSpecial();
    if (action === 'coop') this.tryPlayerCoop();
  }

  private resetMatchState(): void {
    this.matchElapsed = 0;
    this.stagesCleared = 0;
    this.summary = null;
    this.telemetry = createTelemetry();
    this.hasMovedTutorial = false;
    this.hasAttackedTutorial = false;
    this.hasDodgedTutorial = false;
    this.doomAdaptation = 'none';
    this.doomAdaptationRemaining = 0;
    this.doomAdaptationsTriggered = 0;
    this.coopStrikesLanded = 0;
    this.resonanceActive = false;
    this.resonanceRemaining = 0;
    this.resonanceMeter = 0;
    this.aiSnapshot = null;
    this.specialEvent = null;
    this.activeSpecialBoss = null;
    this.bossTransformed = false;
    this.heroTransformed = false;
    this.heroPowerupDamageMult = 1.0;

    const h = HEROES[this.selectedHero];
    this.playerMaxHp = h.maxHp;
    this.playerHp = h.maxHp;
    this.playerMaxResource = h.maxResource;
    this.playerResource = h.maxResource;
    this.cooldowns = { primary: 0, secondary: 0, dodge: 0, special: 0, coop: 0 };
  }

  private loadArena(theme: ArenaTheme, useLegacy = false): void {
    const targetDetailed = !useLegacy;
    if (
      this.currentArena &&
      this.currentArena.theme === theme &&
      this.currentArena.isDetailed3D === targetDetailed
    ) {
      this.currentArena.group.visible = true;
      this.restoreArenaLighting();
      return;
    }
    if (this.currentArena) {
      this.scene.remove(this.currentArena.group);
      disposeArena(this.currentArena);
    }
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const arena = buildArena(theme, this.textures, {
      maxAnisotropy: maxAniso,
      useLegacy,
    });
    this.currentArena = arena;
    this.scene.add(arena.group);
    this.restoreArenaLighting();
  }

  private clearCombatEntities(): void {
    if (this.playerModel) {
      this.scene.remove(this.playerModel.root);
      disposeCharacter(this.playerModel);
      this.playerModel = null;
    }
    if (this.bossModel) {
      this.scene.remove(this.bossModel.root);
      disposeCharacter(this.bossModel);
      this.bossModel = null;
    }
    this.removeCompanion();
    this.minions.forEach((m) => this.scene.remove(m.group));
    this.minions = [];
    this.illusions.forEach((il) => {
      this.scene.remove(il.model.root);
      disposeCharacter(il.model);
    });
    this.illusions = [];
    this.projectiles.forEach((p) => {
      this.scene.remove(p.mesh);
      if (p.ownsMaterial !== false && (p.mesh as THREE.Mesh).material) {
        const m = (p.mesh as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m.dispose();
      }
    });
    this.projectiles = [];
    this.restoreHeldWeaponVisibility();
    this.visionBoomerang = null;
    this.visionPhaseRush = null;
    this.setVisionPhaseOpacity(1);
    this.hazards.forEach((hz) => {
      this.scene.remove(hz.mesh);
      (hz.mesh.material as THREE.Material).dispose();
    });
    this.hazards = [];
    this.coopNodes.forEach((n) => this.scene.remove(n.group));
    this.coopNodes = [];
    this.vfx.clear();
  }

  private removeCompanion(): void {
    if (this.companionModel) {
      this.scene.remove(this.companionModel.root);
      disposeCharacter(this.companionModel);
      this.companionModel = null;
    }
    this.companionHeroId = null;
    this.aiSnapshot = null;
    this.companionDowned = false;
    this.companionReviveProgress = 0;
  }

  private beginStage(stage: StageId, withFracture = false): void {
    this.clearCombatEntities();
    this.stage = stage;
    this.loadArena(stage);

    const v = VILLAINS[stage];
    // Player spawn & partial heal between solo battles for tight boss-rush pacing
    this.playerX = 0;
    this.playerZ = 10.5;
    this.playerYaw = Math.PI;
    if (stage !== 'loki') {
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + Math.round(this.playerMaxHp * 0.36));
      this.playerResource = this.playerMaxResource;
    }
    this.playerModel = this.createHeroCharacter(this.selectedHero);
    this.playerModel.root.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.playerModel.root);

    // Boss spawn scaled by difficulty
    this.bossX = 0;
    this.bossZ = -8;
    this.bossYaw = 0;
    this.bossMaxHp = Math.round(v.maxHp * this.config.difficulty);
    this.bossHp = this.bossMaxHp;
    this.bossShieldActive = stage === 'ultron' || (stage === 'doom' && this.config.novelty.dualResonanceEnabled);
    this.bossShieldMaxHp = stage === 'ultron' ? 180 : stage === 'doom' ? 260 : 0;
    this.bossShieldHp = this.bossShieldMaxHp;
    this.bossAttackTimer = 1.6;
    this.bossSpecialTimer = stage === 'doom' ? 4.2 : 4.8;
    this.bossTeleportTimer = 6.5;
    this.bossStaggerTimer = 0;
    this.bossTelegraphTimer = 0;
    this.bossModel = this.createBossCharacter(stage);
    this.bossModel.root.position.set(this.bossX, 0, this.bossZ);
    this.scene.add(this.bossModel.root);

    // Minions per stage
    if (stage === 'loki') {
      this.spawnMinions(stage, v.minionCount, v.minionHp);
      this.spawnLokiIllusions();
    } else if (stage === 'ultron') {
      this.spawnMinions(stage, v.minionCount, v.minionHp);
    } else if (stage === 'thanos') {
      this.spawnMinions(stage, v.minionCount, v.minionHp);
    }

    // Hard Competition Rule: AI companion strictly arrives ONLY on Doctor Doom!
    if (isCompanionAllowed(stage)) {
      this.spawnCompanionForDoom();
      this.spawnCoopNodes();
      this.resonanceActive = false;
      this.resonanceRemaining = 0;
      this.resonanceMeter = 0.25;
      this.coopStrikesLanded = 0;
      this.doomAdaptation = 'none';
      this.doomAdaptTimer = 9;
    } else {
      this.removeCompanion();
    }

    this.audio.portalOpen();
    this.vfx.spawnShockwave(0, -8, Number(v.accentHex.replace('#', '0x')), 1.2, 8.5, 0.7);

    if (withFracture) {
      this.phase = 'fracture';
      this.introDuration = 4.6;
      this.fractureTimer = 4.6;
      this.audio.companionArrival();
    } else {
      this.phase = 'intro';
      this.introDuration = 4.6;
      this.introTimer = 4.6;
    }
    this.showBanner(v.introLine, stage === 'doom' ? 'coop' : 'neutral', 3.4);
  }

  public skipIntroSlide(): void {
    if (this.phase === 'intro' || this.phase === 'fracture') {
      this.introTimer = 0;
      this.fractureTimer = 0;
      this.phase = 'playing';
      if (this.stage === 'doom') {
        this.showBanner('AI Ally Arrived! Break green pylons & press E for Dual Resonance.', 'coop', 4.0);
      }
      this.emitSnapshot(true);
    }
  }

  private spawnCompanionForDoom(): void {
    // Vision always joins as the AI sidekick on Doctor Doom regardless of player hero
    const chosenId: HeroId = 'vision';

    this.companionHeroId = chosenId;
    const heroDef = HEROES[chosenId];
    this.companionMaxHp = Math.round(heroDef.maxHp * 1.18);
    this.companionHp = this.companionMaxHp;
    this.companionResource = 100;
    this.companionDowned = false;
    this.companionReviveProgress = 0;
    this.companionX = -5.5;
    this.companionZ = 7.5;
    this.companionAttackCd = 0.6;
    this.companionSpecialCd = 2.5;
    this.companionCoopCd = 2.0;
    this.companionDodgeCd = 0;

    this.companionModel = this.createHeroCharacter(chosenId);
    this.companionModel.root.position.set(this.companionX, 0, this.companionZ);
    this.scene.add(this.companionModel.root);

    this.vfx.spawnShockwave(this.companionX, this.companionZ, 0xeab308, 0.8, 7.5, 0.7);
    this.vfx.spawnBurst(this.companionX, 1.4, this.companionZ, 0x10b981, 22, 9, 1.1, 8);
  }

  private spawnCoopNodes(): void {
    this.coopNodes.forEach((n) => this.scene.remove(n.group));
    this.coopNodes = [];
    const positions: [number, number][] = [
      [-11.5, -2.5],
      [11.5, -2.5],
      [0, -13.5],
    ];
    positions.forEach(([x, z], idx) => {
      const built = buildCoopNodeModel(this.textures.runeRing);
      built.group.position.set(x, 0, z);
      this.scene.add(built.group);
      this.coopNodes.push({
        id: `node_${idx + 1}`,
        group: built.group,
        crystal: built.crystal,
        ring: built.ring,
        material: built.material,
        x,
        z,
        hp: 105,
        maxHp: 105,
        active: true,
        destabilized: false,
      });
    });
  }

  private spawnMinions(stage: StageId, count: number, hp: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + 0.6;
      const dist = 7.5 + (i % 2) * 3;
      const mx = Math.cos(angle) * dist;
      const mz = Math.sin(angle) * dist - 4;
      const group = buildMinionModel(stage, this.textures.contactShadow);
      group.position.set(mx, 0, mz);
      this.scene.add(group);
      this.minions.push({
        group,
        x: mx,
        z: mz,
        hp: Math.round(hp * this.config.difficulty),
        maxHp: Math.round(hp * this.config.difficulty),
        attackCooldown: 1.5 + i * 0.7,
        hitFlash: 0,
        orbitAngle: angle,
      });
    }
  }

  private spawnLokiIllusions(): void {
    this.illusions.forEach((il) => {
      this.scene.remove(il.model.root);
      disposeCharacter(il.model);
    });
    this.illusions = [];
    for (let i = 0; i < 2; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 6.5 + Math.random() * 5;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r - 2;
      const model = buildBossModel('loki', this.textures.contactShadow, this.textures.runeRing, true);
      model.root.position.set(x, 0, z);
      this.scene.add(model.root);
      this.vfx.spawnBurst(x, 1.5, z, 0x10b981, 14, 6, 0.9, 6);
      this.illusions.push({ model, x, z, attackCooldown: 2.0 + i * 0.8, life: 16 });
    }
  }

  private showBanner(text: string, tone: 'neutral' | 'warn' | 'coop' | 'hit', duration = 2.4): void {
    this.bannerText = text;
    this.bannerTone = tone;
    this.bannerTimer = duration;
  }

  // --- Combat Actions ---
  private getAimDir(): { dx: number; dz: number } {
    let dx = this.aimPoint.x - this.playerX;
    let dz = this.aimPoint.z - this.playerZ;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) {
      return { dx: Math.sin(this.playerYaw), dz: Math.cos(this.playerYaw) };
    }
    return { dx: dx / len, dz: dz / len };
  }

  private getHandWorldPos(side: 'left' | 'right', out: THREE.Vector3, dx: number, dz: number): THREE.Vector3 {
    const bone = side === 'left' ? this.playerModel?.leftHandBone : this.playerModel?.rightHandBone;
    if (bone && this.playerModel) {
      this.playerModel.root.updateMatrixWorld(true);
      bone.getWorldPosition(out);
      out.x += dx * 0.14;
      out.z += dz * 0.14;
      return out;
    }
    const rightX = -dz;
    const rightZ = dx;
    const sideSign = side === 'left' ? -1 : 1;
    out.set(this.playerX + dx * 0.9 + rightX * 0.34 * sideSign, 1.55, this.playerZ + dz * 0.9 + rightZ * 0.34 * sideSign);
    return out;
  }

  private getHeadWorldPos(out: THREE.Vector3, dx: number, dz: number): THREE.Vector3 {
    const headBone = this.playerModel?.proceduralRig?.bones.head?.node;
    if (headBone && this.playerModel) {
      this.playerModel.root.updateMatrixWorld(true);
      headBone.getWorldPosition(out);
      out.x += dx * 0.16;
      out.y += 0.12;
      out.z += dz * 0.16;
      return out;
    }
    out.set(this.playerX + dx * 0.25, 1.92, this.playerZ + dz * 0.25);
    return out;
  }

  private setVisionPhaseOpacity(opacity: number): void {
    if (!this.playerModel) return;
    const isTransparent = opacity < 0.99;
    this.playerModel.primaryMaterials.forEach((mat) => {
      mat.transparent = isTransparent;
      mat.opacity = opacity;
      mat.depthWrite = !isTransparent;
      mat.needsUpdate = true;
    });
  }

  private restoreHeldWeaponVisibility(): void {
    if (this.playerModel?.attachedWeapon) {
      this.playerModel.attachedWeapon.visible = true;
    }
    if (this.hiddenBaseHammerMesh) {
      this.hiddenBaseHammerMesh.visible = true;
      this.hiddenBaseHammerMesh = null;
    }
  }

  private hasActiveBoomerang(): boolean {
    return this.projectiles.some((p) => p.isBoomerang && p.owner === 'player');
  }

  private tryPlayerBoomerangThrow(): void {
    if (this.selectedHero === 'vision') {
      if (this.visionBoomerang || this.visionPhaseRush) return;
      const hero = HEROES.vision;
      const spec = hero.abilities.secondary;
      if (this.phase !== 'practice' && (this.cooldowns.secondary > 0 || this.playerResource < spec.resourceCost)) {
        return;
      }
      this.hasAttackedTutorial = true;
      this.cooldowns.secondary = spec.cooldown * this.config.cooldownMult;
      this.playerResource = Math.max(0, this.playerResource - Math.min(spec.resourceCost, this.playerResource));
      this.playerActionKind = 'throw';
      this.playerAnimDuration = 0.72;
      this.playerAnimTimer = 0.72;
      const { dx, dz } = this.getAimDir();
      this.playerYaw = Math.atan2(dx, dz);
      const dmg = Math.round(spec.damage * this.config.heroDamageMult);
      this.pushComboMove('Solar Boomerang Charge');
      recordAttack(this.telemetry, spec.category, true);
      this.audio.repulsor();
      this.vfx.spawnBurst(this.playerX, 1.4, this.playerZ, 0xeab308, 14, 7, 0.55, 6);
      this.visionBoomerang = {
        phase: 'out',
        originX: this.playerX,
        originZ: this.playerZ,
        dirX: dx,
        dirZ: dz,
        timer: 0.42,
        hasHit: false,
        damage: dmg,
      };
      return;
    }
    if (this.hasActiveBoomerang()) return;
    if (this.selectedHero !== 'captain' && this.selectedHero !== 'thor') return;
    const hero = HEROES[this.selectedHero];
    const spec = hero.abilities.secondary;
    if (this.phase !== 'practice' && (this.cooldowns.secondary > 0 || this.playerResource < spec.resourceCost)) {
      return;
    }
    this.hasAttackedTutorial = true;
    this.cooldowns.secondary = Math.max(0.75, spec.cooldown * 0.65) * this.config.cooldownMult;
    this.playerResource = Math.max(0, this.playerResource - Math.min(spec.resourceCost, this.playerResource));
    this.playerActionKind = 'throw';
    this.playerAnimDuration = 0.52;
    this.playerAnimTimer = 0.52;

    const { dx, dz } = this.getAimDir();
    this.playerYaw = Math.atan2(dx, dz);
    const dmg = Math.round(spec.damage * this.config.heroDamageMult * 1.15);

    const isKingThor = this.selectedHero === 'thor' && (this.heroTransformed || this.practiceHeroVariant === 'alt');
    const kind: 'shield' | 'stormbreaker' | 'hammer' =
      this.selectedHero === 'captain' ? 'shield' : isKingThor ? 'stormbreaker' : 'hammer';

    this.pushComboMove(
      kind === 'shield' ? 'Shield Throw' : kind === 'stormbreaker' ? 'Stormbreaker Throw' : 'Hammer Throw'
    );
    recordAttack(this.telemetry, spec.category, true);

    let projObj: THREE.Object3D;
    let ownsMaterial = false;
    if (kind === 'shield' && this.weaponTemplates.shield) {
      projObj = this.weaponTemplates.shield.clone(true);
      projObj.rotation.x = Math.PI * 0.5;
      if (this.playerModel?.attachedWeapon) this.playerModel.attachedWeapon.visible = false;
      this.audio.shieldThrow();
    } else if (kind === 'stormbreaker' && this.weaponTemplates.stormbreaker) {
      projObj = this.weaponTemplates.stormbreaker.clone(true);
      projObj.rotation.z = Math.PI * 0.5;
      if (this.playerModel?.attachedWeapon) this.playerModel.attachedWeapon.visible = false;
      this.audio.thunderStrike();
    } else {
      const grp = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.34, 0.62),
        new THREE.MeshStandardMaterial({ color: kind === 'shield' ? 0xef4444 : 0xcbd5e1, roughness: 0.25, metalness: 0.85 })
      );
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.1, 0.64),
        new THREE.MeshBasicMaterial({ color: kind === 'shield' ? 0x3b82f6 : 0x38bdf8 })
      );
      grp.add(head, glow);
      projObj = grp;
      ownsMaterial = false;
      // Temporarily hide base Thor's built-in hammer mesh while thrown!
      if (this.selectedHero === 'thor' && this.playerModel) {
        this.playerModel.root.traverse((o) => {
          if ((o as THREE.Mesh).isMesh && /weapon_0$/i.test(o.name || '') && o.visible) {
            o.visible = false;
            this.hiddenBaseHammerMesh = o;
          }
        });
      }
      if (kind === 'shield' && this.playerModel?.attachedWeapon) {
        this.playerModel.attachedWeapon.visible = false;
      }
      this.audio.thunderStrike();
    }

    const startX = this.playerX + dx * 0.95;
    const startZ = this.playerZ + dz * 0.95;
    projObj.position.set(startX, 1.38, startZ);
    this.scene.add(projObj);

    this.projectiles.push({
      mesh: projObj,
      x: startX,
      y: 1.38,
      z: startZ,
      vx: dx * 26,
      vz: dz * 26,
      radius: 0.92,
      damage: dmg,
      life: 2.2,
      owner: 'player',
      color: kind === 'shield' ? 0x3b82f6 : 0x38bdf8,
      isCoop: false,
      isSpecial: true,
      isRicochet: true,
      bouncesLeft: 1,
      isBoomerang: true,
      returning: false,
      hasHitBoss: false,
      boomerangKind: kind,
      ownsMaterial,
    });

    this.vfx.spawnBurst(startX, 1.38, startZ, kind === 'shield' ? 0x60a5fa : 0x38bdf8, 10, 6, 0.55, 6);
  }

  private tryPlayerPrimary(): void {
    // Captain America automatically throws his shield at long range and uses close-combat combos up close
    if (
      this.selectedHero === 'captain' &&
      this.bossModel &&
      Math.hypot(this.bossX - this.playerX, this.bossZ - this.playerZ) > 5.2 &&
      !this.hasActiveBoomerang()
    ) {
      this.tryPlayerBoomerangThrow();
      return;
    }

    const hero = HEROES[this.selectedHero];
    const spec = hero.abilities.primary;
    if (this.cooldowns.primary > 0 || this.playerResource < spec.resourceCost) return;

    // Advance 3-hit combo chain: 1 -> 2 -> 3
    this.playerComboStep = (this.playerComboStep % 3) + 1;
    this.playerComboResetTimer = 1.85;
    this.playerActionKind = 'primary';
    this.playerAnimDuration = this.playerComboStep === 3 ? 0.52 : 0.34;
    this.playerAnimTimer = this.playerAnimDuration;

    if (this.selectedHero === 'ironman') {
      this.pushComboMove(
        this.playerComboStep === 1
          ? 'Right Hand Repulsor'
          : this.playerComboStep === 2
            ? 'Left Hand Repulsor'
            : 'Dual Repulsor Blast'
      );
    } else if (this.selectedHero === 'vision') {
      this.pushComboMove(
        this.playerComboStep === 1
          ? 'Mind Stone Beam'
          : this.playerComboStep === 2
            ? 'Solar Focus Beam'
            : 'Mind Stone Finisher'
      );
    } else if (this.selectedHero === 'captain') {
      this.pushComboMove(
        this.playerComboStep === 1 ? 'Shield Lunge' : this.playerComboStep === 2 ? 'Right Cross' : 'Shield Slam'
      );
    } else {
      this.pushComboMove(
        this.playerComboStep === 1 ? 'Cleave' : this.playerComboStep === 2 ? 'Backhand Slash' : 'Thunder Slam'
      );
    }

    this.hasAttackedTutorial = true;
    this.cooldowns.primary = spec.cooldown * this.config.cooldownMult;
    this.playerResource = Math.max(0, this.playerResource - spec.resourceCost);
    recordAttack(this.telemetry, spec.category, false);

    const { dx, dz } = this.getAimDir();
    this.playerYaw = Math.atan2(dx, dz);
    const finisherBonus = this.playerComboStep === 3 ? 1.42 : 1.0;
    const dmg = Math.round(spec.damage * this.config.heroDamageMult * finisherBonus);

    if (this.selectedHero === 'ironman') {
      this.audio.repulsor();
      const targetPos = _v2.set(this.playerX + dx * 15, 1.45, this.playerZ + dz * 15);
      if (this.playerComboStep === 1) {
        const origin = this.getHandWorldPos('right', _v1, dx, dz);
        this.spawnProjectile(origin.x, origin.y, origin.z, dx * 29, dz * 29, 0.52, dmg, 0.95, 'player', 0x38bdf8, false, false);
        this.vfx.spawnBurst(origin.x, origin.y, origin.z, 0x38bdf8, 8, 5, 0.55, 4);
        this.vfx.spawnBeam(origin, targetPos, 0x38bdf8, 0.16, 0.12);
      } else if (this.playerComboStep === 2) {
        const origin = this.getHandWorldPos('left', _v1, dx, dz);
        this.spawnProjectile(origin.x, origin.y, origin.z, dx * 29, dz * 29, 0.56, dmg, 0.95, 'player', 0x7dd3fc, false, false);
        this.vfx.spawnBurst(origin.x, origin.y, origin.z, 0x7dd3fc, 8, 5, 0.55, 4);
        this.vfx.spawnBeam(origin, targetPos, 0x7dd3fc, 0.18, 0.12);
      } else {
        // Combo 3: BOTH hands fire simultaneous twin repulsor finisher!
        const rOrigin = this.getHandWorldPos('right', _v1, dx, dz);
        const lOrigin = this.getHandWorldPos('left', _v3, dx, dz);
        this.spawnProjectile(rOrigin.x, rOrigin.y, rOrigin.z, dx * 32, dz * 32, 0.68, Math.round(dmg * 0.58), 1.0, 'player', 0x38bdf8, false, true);
        this.spawnProjectile(lOrigin.x, lOrigin.y, lOrigin.z, dx * 32, dz * 32, 0.68, Math.round(dmg * 0.58), 1.0, 'player', 0xf59e0b, false, true);
        this.vfx.spawnBeam(rOrigin, targetPos, 0x38bdf8, 0.28, 0.2);
        this.vfx.spawnBeam(lOrigin, targetPos, 0xfef08a, 0.28, 0.2);
        this.vfx.spawnBurst(rOrigin.x, rOrigin.y, rOrigin.z, 0x38bdf8, 12, 7, 0.7, 5);
        this.vfx.spawnBurst(lOrigin.x, lOrigin.y, lOrigin.z, 0xf59e0b, 12, 7, 0.7, 5);
        this.shakeStrength = Math.max(this.shakeStrength, 0.22);
      }
    } else if (this.selectedHero === 'vision') {
      // Vision fires Mind Stone beams directly from his forehead/head bone!
      this.audio.unibeam();
      const headOrigin = this.getHeadWorldPos(_v1, dx, dz);
      const beamLen = this.playerComboStep === 3 ? 19 : 16;
      const targetPos = _v2.set(headOrigin.x + dx * beamLen, 1.45, headOrigin.z + dz * beamLen);
      const beamColor = this.playerComboStep === 2 ? 0x10b981 : 0xfacc15;
      this.spawnProjectile(
        headOrigin.x,
        headOrigin.y,
        headOrigin.z,
        dx * 34,
        dz * 34,
        this.playerComboStep === 3 ? 0.7 : 0.54,
        dmg,
        0.95,
        'player',
        beamColor,
        false,
        this.playerComboStep === 3
      );
      this.vfx.spawnBeam(headOrigin, targetPos, beamColor, this.playerComboStep === 3 ? 0.42 : 0.22, 0.2);
      this.vfx.spawnBeam(headOrigin, targetPos, 0xffffff, this.playerComboStep === 3 ? 0.18 : 0.09, 0.14);
      this.vfx.spawnBurst(headOrigin.x, headOrigin.y, headOrigin.z, beamColor, 10, 5.5, 0.55, 5);
      if (this.playerComboStep === 3) {
        this.shakeStrength = Math.max(this.shakeStrength, 0.24);
      }
    } else if (this.selectedHero === 'captain') {
      this.audio.lightHit();
      this.performMeleeArc(this.playerX, this.playerZ, dx, dz, spec.range, dmg, 0x60a5fa, false, false);
    } else {
      this.audio.hammerSwing();
      this.playerResource = Math.min(this.playerMaxResource, this.playerResource + 14);
      this.performMeleeArc(this.playerX, this.playerZ, dx, dz, spec.range, dmg, 0xfacc15, false, false);
    }
  }

  private tryPlayerSecondary(): void {
    if (this.selectedHero === 'captain' || this.selectedHero === 'thor' || this.selectedHero === 'vision') {
      this.tryPlayerBoomerangThrow();
      return;
    }
    const hero = HEROES[this.selectedHero];
    const spec = hero.abilities.secondary;
    if (this.cooldowns.secondary > 0 || this.playerResource < spec.resourceCost) return;

    this.hasAttackedTutorial = true;
    this.cooldowns.secondary = spec.cooldown * this.config.cooldownMult;
    this.playerResource = Math.max(0, this.playerResource - spec.resourceCost);
    this.playerActionKind = 'secondary';
    this.playerAnimDuration = 0.36;
    this.playerAnimTimer = 0.36;
    this.pushComboMove('Triple Repulsor');
    recordAttack(this.telemetry, spec.category, true);

    const { dx, dz } = this.getAimDir();
    this.playerYaw = Math.atan2(dx, dz);
    const dmg = Math.round(spec.damage * this.config.heroDamageMult);

    this.audio.repulsor();
    const rHand = this.getHandWorldPos('right', _v1, dx, dz);
    [-0.22, 0, 0.22].forEach((spread) => {
      const a = Math.atan2(dz, dx) + spread;
      this.spawnProjectile(
        rHand.x,
        rHand.y,
        rHand.z,
        Math.cos(a) * 24,
        Math.sin(a) * 24,
        0.7,
        Math.round(dmg * 0.56),
        1.0,
        'player',
        0xf59e0b,
        false,
        true
      );
    });
  }

  private tryPlayerDodge(): void {
    const hero = HEROES[this.selectedHero];
    const spec = hero.abilities.dodge;
    if (this.playerDodgeCooldown > 0 || this.playerResource < spec.resourceCost) return;

    this.hasDodgedTutorial = true;
    this.playerResource = Math.max(0, this.playerResource - spec.resourceCost);
    this.playerDodgeCooldown = spec.cooldown * this.config.cooldownMult;
    this.cooldowns.dodge = this.playerDodgeCooldown;
    this.playerDodgeTimer = hero.dodgeDuration;

    let mx = 0;
    let mz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (mx === 0 && mz === 0) {
      const aim = this.getAimDir();
      mx = aim.dx;
      mz = aim.dz;
    } else {
      const l = Math.hypot(mx, mz);
      mx /= l;
      mz /= l;
    }

    const speed = hero.dodgeDistance / hero.dodgeDuration;
    this.playerDodgeVx = mx * speed;
    this.playerDodgeVz = mz * speed;

    // Classify dodge direction relative to boss for Adaptive Doom telemetry
    const dir: DodgeDirection =
      Math.abs(mx) > Math.abs(mz) ? (mx < 0 ? 'left' : 'right') : mz < 0 ? 'forward' : 'back';
    recordDodge(this.telemetry, dir);

    this.audio.dodge();
    this.vfx.spawnBurst(this.playerX, 0.8, this.playerZ, 0xe2e8f0, 10, 5.5, 0.65, 6);
  }

  private tryPlayerSpecial(): void {
    const hero = HEROES[this.selectedHero];
    const spec = hero.abilities.special;
    if (this.cooldowns.special > 0 || this.playerResource < spec.resourceCost) return;

    this.hasAttackedTutorial = true;
    this.cooldowns.special = spec.cooldown * this.config.cooldownMult;
    this.playerResource = Math.max(0, this.playerResource - spec.resourceCost);
    this.playerActionKind = 'special';
    this.playerAnimDuration = 0.56;
    this.playerAnimTimer = 0.56;
    this.pushComboMove('Special');
    recordAttack(this.telemetry, 'special', true);

    const { dx, dz } = this.getAimDir();
    this.playerYaw = Math.atan2(dx, dz);
    const dmg = Math.round(spec.damage * this.config.heroDamageMult);
    this.shakeStrength = Math.max(this.shakeStrength, 0.42);
    this.hitStopTimer = 0.045;

    if (this.selectedHero === 'ironman') {
      this.audio.unibeam();
      _v1.set(this.playerX + dx * 0.6, 1.38, this.playerZ + dz * 0.6);
      _v2.set(this.playerX + dx * 18, 1.38, this.playerZ + dz * 18);
      this.vfx.spawnBeam(_v1, _v2, 0x38bdf8, 0.9, 0.38);
      this.vfx.spawnBeam(_v1, _v2, 0xffffff, 0.42, 0.28);
      this.performLineHit(this.playerX, this.playerZ, dx, dz, 18.5, 1.9, dmg, true, false);
    } else if (this.selectedHero === 'vision') {
      // Phase-Through Rush: turns intangible & passes straight through the boss!
      this.audio.heavyHit();
      this.setVisionPhaseOpacity(0.34);
      this.vfx.spawnShockwave(this.playerX, this.playerZ, 0x10b981, 0.7, 4.2, 0.4);
      this.vfx.spawnBurst(this.playerX, 1.3, this.playerZ, 0xfacc15, 18, 8, 0.75, 8);
      this.visionPhaseRush = {
        dirX: dx,
        dirZ: dz,
        timer: 0.46,
        hasHit: false,
        damage: dmg,
      };
    } else if (this.selectedHero === 'captain') {
      this.audio.heavyHit();
      this.vfx.spawnShockwave(this.playerX, this.playerZ, 0x3b82f6, 1.0, spec.range + 1.4, 0.45);
      this.vfx.spawnBurst(this.playerX, 0.7, this.playerZ, 0x60a5fa, 22, 9, 1.0, 12);
      this.performAreaHit(this.playerX, this.playerZ, spec.range + 0.8, dmg, true, false);
    } else {
      this.audio.thunderStrike();
      const tx = this.aimPoint.x;
      const tz = this.aimPoint.z;
      const cx = Math.hypot(tx, tz) > ARENA_RADIUS ? (tx / Math.hypot(tx, tz)) * ARENA_RADIUS : tx;
      const cz = Math.hypot(tx, tz) > ARENA_RADIUS ? (tz / Math.hypot(tx, tz)) * ARENA_RADIUS : tz;
      _v1.set(cx, 18, cz);
      _v2.set(cx, 0.4, cz);
      this.vfx.spawnBeam(_v1, _v2, 0x7dd3fc, 1.25, 0.36);
      this.vfx.spawnShockwave(cx, cz, 0xfacc15, 0.8, spec.range, 0.5);
      this.vfx.spawnBurst(cx, 1.0, cz, 0x38bdf8, 28, 11, 1.1, 14);
      this.performAreaHit(cx, cz, spec.range, dmg, true, false);
    }
  }

  private tryPlayerCoop(): void {
    const hero = HEROES[this.selectedHero];
    const spec = hero.abilities.coop;
    if (this.cooldowns.coop > 0 || this.playerResource < spec.resourceCost) return;

    this.cooldowns.coop = spec.cooldown * this.config.cooldownMult;
    this.playerResource = Math.max(0, this.playerResource - spec.resourceCost);
    this.playerAnimTimer = 0.38;
    recordAttack(this.telemetry, 'coop', true);

    const dmg = Math.round(spec.damage * this.config.heroDamageMult);
    this.audio.resonanceTrigger();
    this.vfx.spawnShockwave(this.playerX, this.playerZ, 0xfacc15, 0.8, 7.5, 0.5);

    if (this.stage === 'doom') {
      // Overload nearby nodes OR detonate Dual Resonance beam between hero & AI ally!
      this.coopNodes.forEach((n) => {
        if (n.active && Math.hypot(n.x - this.playerX, n.z - this.playerZ) <= 9.5) {
          this.damageCoopNode(n, 70, 'player');
        }
      });

      if (this.companionModel && !this.companionDowned) {
        _v1.set(this.playerX, 1.3, this.playerZ);
        _v2.set(this.companionX, 1.3, this.companionZ);
        this.vfx.spawnBeam(_v1, _v2, 0xfacc15, 0.5, 0.42);
      }

      if (this.resonanceActive || this.activeNodeCount() === 0 || this.resonanceMeter >= 0.7) {
        if (!this.resonanceActive) this.activateDualResonance('Player Resonance Pulse!');
        this.damageBoss(dmg, 'player', true, true);
        this.vfx.spawnBurst(this.bossX, 1.8, this.bossZ, 0xfacc15, 24, 10, 1.1, 10);
      } else {
        this.damageBoss(Math.round(dmg * 0.4), 'player', true, true);
        this.resonanceMeter = Math.min(1, this.resonanceMeter + 0.25);
        this.showBanner('Disable the green pylons with your AI ally to shatter Doom’s armor!', 'coop', 2.4);
      }
    } else {
      // On solo fights E works as a crisp tactical stagger burst
      this.performAreaHit(this.playerX, this.playerZ, 7.0, Math.round(dmg * 0.65), true, false);
    }
  }

  private performMeleeArc(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    range: number,
    damage: number,
    color: number,
    isSpecial: boolean,
    isCoop: boolean
  ): void {
    this.vfx.spawnShockwave(ox + dx * 1.4, oz + dz * 1.4, color, 0.6, range * 0.88, 0.22);
    // Check boss
    const bd = Math.hypot(this.bossX - ox, this.bossZ - oz);
    if (bd <= range + BOSS_HIT_RADIUS) {
      const dot = ((this.bossX - ox) * dx + (this.bossZ - oz) * dz) / Math.max(0.001, bd);
      if (dot > -0.15 || bd < 2.5) {
        this.damageBoss(damage, 'player', isSpecial, isCoop);
      }
    }
    // Check illusions
    for (let i = this.illusions.length - 1; i >= 0; i--) {
      const il = this.illusions[i];
      if (Math.hypot(il.x - ox, il.z - oz) <= range + 1.1) {
        this.destroyIllusion(i);
      }
    }
    // Check minions
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const m = this.minions[i];
      if (Math.hypot(m.x - ox, m.z - oz) <= range + MINION_HIT_RADIUS) {
        this.damageMinion(i, damage, 'player', isSpecial);
      }
    }
    // Check Doom coop nodes
    for (const n of this.coopNodes) {
      if (n.active && Math.hypot(n.x - ox, n.z - oz) <= range + 1.2) {
        this.damageCoopNode(n, damage, 'player');
      }
    }
  }

  private performAreaHit(
    cx: number,
    cz: number,
    radius: number,
    damage: number,
    isSpecial: boolean,
    isCoop: boolean
  ): void {
    if (Math.hypot(this.bossX - cx, this.bossZ - cz) <= radius + BOSS_HIT_RADIUS) {
      this.damageBoss(damage, 'player', isSpecial, isCoop);
    }
    for (let i = this.illusions.length - 1; i >= 0; i--) {
      if (Math.hypot(this.illusions[i].x - cx, this.illusions[i].z - cz) <= radius + 0.9) {
        this.destroyIllusion(i);
      }
    }
    for (let i = this.minions.length - 1; i >= 0; i--) {
      if (Math.hypot(this.minions[i].x - cx, this.minions[i].z - cz) <= radius + MINION_HIT_RADIUS) {
        this.damageMinion(i, damage, 'player', isSpecial);
      }
    }
    for (const n of this.coopNodes) {
      if (n.active && Math.hypot(n.x - cx, n.z - cz) <= radius + 1.1) {
        this.damageCoopNode(n, damage, 'player');
      }
    }
  }

  private performLineHit(
    ox: number,
    oz: number,
    dx: number,
    dz: number,
    length: number,
    halfWidth: number,
    damage: number,
    isSpecial: boolean,
    isCoop: boolean
  ): void {
    const check = (tx: number, tz: number, extra: number): boolean => {
      const vx = tx - ox;
      const vz = tz - oz;
      const proj = vx * dx + vz * dz;
      if (proj < -0.5 || proj > length + extra) return false;
      const perp = Math.abs(vx * -dz + vz * dx);
      return perp <= halfWidth + extra;
    };
    if (check(this.bossX, this.bossZ, BOSS_HIT_RADIUS)) {
      this.damageBoss(damage, 'player', isSpecial, isCoop);
    }
    for (let i = this.illusions.length - 1; i >= 0; i--) {
      if (check(this.illusions[i].x, this.illusions[i].z, 0.9)) this.destroyIllusion(i);
    }
    for (let i = this.minions.length - 1; i >= 0; i--) {
      if (check(this.minions[i].x, this.minions[i].z, MINION_HIT_RADIUS)) {
        this.damageMinion(i, damage, 'player', isSpecial);
      }
    }
    for (const n of this.coopNodes) {
      if (n.active && check(n.x, n.z, 1.1)) this.damageCoopNode(n, damage, 'player');
    }
  }

  private destroyIllusion(index: number): void {
    const il = this.illusions[index];
    this.vfx.spawnBurst(il.x, 1.5, il.z, 0x10b981, 18, 7, 0.9, 8);
    this.scene.remove(il.model.root);
    disposeCharacter(il.model);
    this.illusions.splice(index, 1);
    this.audio.lightHit();
    this.showBanner('Illusion shattered — strike the real Loki!', 'neutral', 1.6);
  }

  private damageMinion(index: number, damage: number, source: 'player' | 'companion', isAbility: boolean): void {
    const m = this.minions[index];
    m.hp -= damage;
    m.hitFlash = 0.16;
    this.vfx.spawnBurst(m.x, 1.2, m.z, 0xf97316, 10, 6, 0.65, 10);
    if (source === 'player') recordHit(this.telemetry, damage, isAbility);
    else this.telemetry.companionDamageDealt += damage;

    if (m.hp <= 0) {
      this.audio.heavyHit();
      this.vfx.spawnBurst(m.x, 1.2, m.z, 0xfef08a, 18, 9, 0.9, 12);
      this.scene.remove(m.group);
      this.minions.splice(index, 1);
      if (this.stage === 'ultron' && this.bossShieldActive) {
        this.bossShieldHp = Math.max(0, this.bossShieldHp - 65);
        if (this.bossShieldHp <= 0) {
          this.bossShieldActive = false;
          this.bossStaggerTimer = 2.0;
          this.showBanner('Ultron’s kinetic barrier collapsed!', 'coop', 2.2);
          this.audio.resonanceTrigger();
        }
      }
    }
  }

  private damageCoopNode(node: CoopNodeEntity, damage: number, source: 'player' | 'companion'): void {
    if (!node.active) return;
    node.hp -= damage;
    this.vfx.spawnBurst(node.x, 2.2, node.z, 0x4ade80, 12, 6, 0.75, 10);
    if (source === 'player') recordHit(this.telemetry, damage * 0.4, false);
    else this.telemetry.companionDamageDealt += Math.round(damage * 0.4);

    if (node.hp <= 0) {
      node.active = false;
      node.destabilized = true;
      node.crystal.visible = false;
      node.ring.visible = false;
      node.material.emissiveIntensity = 0.1;
      if (source === 'companion') this.telemetry.companionNodesDisabled += 1;
      this.audio.shieldImpact();
      this.vfx.spawnShockwave(node.x, node.z, 0x4ade80, 0.7, 6.2, 0.55);
      this.resonanceMeter = Math.min(1, this.resonanceMeter + 0.34);

      if (this.activeNodeCount() === 0) {
        this.activateDualResonance('All pylons down — Dual Resonance OPEN!');
      } else {
        this.showBanner(`${this.activeNodeCount()} arcane pylon(s) remaining`, 'coop', 1.8);
      }
    }
  }

  private activeNodeCount(): number {
    return this.coopNodes.filter((n) => n.active).length;
  }

  private activateDualResonance(message: string): void {
    if (this.resonanceActive) return;
    this.resonanceActive = true;
    this.resonanceRemaining = this.config.coopWindowDuration;
    this.bossShieldActive = false;
    this.bossStaggerTimer = Math.max(this.bossStaggerTimer, 1.3);
    this.resonanceMeter = 1;
    this.audio.resonanceTrigger();
    this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xfacc15, 1.2, 11, 0.65);
    this.showBanner(message, 'coop', 3.2);
  }

  private triggerHeroPowerUp(): void {
    if (this.heroTransformed || !this.playerModel) return;
    this.heroTransformed = true;
    this.heroPowerupDamageMult = 1.28;
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + Math.round(this.playerMaxHp * 0.32));
    this.playerResource = this.playerMaxResource;

    const alt = this.customAltAssets[this.selectedHero];
    if (alt) {
      const px = this.playerX;
      const pz = this.playerZ;
      const yaw = this.playerYaw;
      this.scene.remove(this.playerModel.root);
      disposeCharacter(this.playerModel);
      this.playerModel = buildCustomCharacterRig(
        alt,
        this.textures.contactShadow,
        this.textures.runeRing
      );
      attachWeaponsToCharacter(this.playerModel, this.weaponTemplates);
      this.playerModel.root.position.set(px, 0, pz);
      this.playerModel.root.rotation.y = yaw;
      this.scene.add(this.playerModel.root);
    }

    this.vfx.spawnShockwave(this.playerX, this.playerZ, 0xfacc15, 0.9, 10.5, 0.72);
    this.vfx.spawnBurst(this.playerX, 1.5, this.playerZ, 0xfef08a, 28, 11, 1.0, 9);
    this.audio.companionArrival();
    this.shakeStrength = Math.max(this.shakeStrength, 0.45);
  }

  private triggerBossAltTransformation(slot: CharacterSlotId): void {
    if (this.bossTransformed || !this.bossModel) return;
    this.bossTransformed = true;
    const alt = this.customAltAssets[slot];
    if (alt) {
      const bx = this.bossX;
      const bz = this.bossZ;
      const yaw = this.bossYaw;
      this.scene.remove(this.bossModel.root);
      disposeCharacter(this.bossModel);
      this.bossModel = buildCustomCharacterRig(
        alt,
        this.textures.contactShadow,
        this.textures.runeRing
      );
      this.bossModel.root.position.set(bx, 0, bz);
      this.bossModel.root.rotation.y = yaw;
      this.scene.add(this.bossModel.root);
    }
    this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xf59e0b, 1.2, 13.5, 0.85);
    this.vfx.spawnBurst(this.bossX, 2.0, this.bossZ, 0xfde047, 36, 12, 1.15, 9);
    this.hitStopTimer = 0.08;
    this.shakeStrength = 0.7;
    this.audio.resonanceTrigger();

    const bossAltLabel = alt ? getSlotVariantLabel(slot, 'alt') : 'Overdrive';
    const heroPowerLabel = this.customAltAssets[this.selectedHero]
      ? getSlotVariantLabel(this.selectedHero, 'alt')
      : `${HEROES[this.selectedHero].name} Power-Up`;
    this.showBanner(`${getSlotDisplayName(slot)} awakens ${bossAltLabel} — ${heroPowerLabel} unlocked!`, 'coop', 4.0);
    this.triggerHeroPowerUp();
  }

  private triggerSurturRagnarokPhase(): void {
    if (!this.bossModel) return;
    this.activeSpecialBoss = 'surtur';
    this.bossTransformed = true;
    this.bossMaxHp = 780;
    this.bossHp = 780;
    this.bossShieldActive = false;
    this.bossAttackTimer = 1.6;
    this.bossSpecialTimer = 3.8;

    const bx = this.bossX;
    const bz = this.bossZ;
    this.scene.remove(this.bossModel.root);
    disposeCharacter(this.bossModel);
    this.bossModel = this.createSpecialBossCharacter('surtur');
    this.bossModel.root.position.set(bx, 0, bz);
    this.scene.add(this.bossModel.root);

    // Transform sky & lighting into fiery Ragnarok apocalypse!
    this.scene.background = new THREE.Color(0x2a0c05);
    this.scene.fog = new THREE.FogExp2(0x3a1106, 0.014);
    this.keyLight.color.setHex(0xffa04a);
    this.keyLight.intensity = 3.2;
    this.hemiLight.color.setHex(0xf97316);
    this.hemiLight.groundColor.setHex(0x450a0a);
    this.rimLight.color.setHex(0xef4444);

    this.vfx.spawnShockwave(bx, bz, 0xf97316, 1.5, 18, 1.0);
    this.vfx.spawnBurst(bx, 2.8, bz, 0xf97316, 48, 15, 1.35, 12);
    this.hitStopTimer = 0.1;
    this.shakeStrength = 0.9;
    this.audio.portalOpen();
    this.showBanner('RAGNAROK! Surtur destroys Asgard — King Thor awakens!', 'warn', 4.5);
    this.triggerHeroPowerUp();
  }

  private damageBoss(
    rawDamage: number,
    source: 'player' | 'companion',
    isAbility: boolean,
    isCoopAbility: boolean
  ): void {
    if ((this.phase !== 'playing' && this.phase !== 'practice') || !this.bossModel) return;
    const scaledRaw = source === 'player' ? rawDamage * this.heroPowerupDamageMult : rawDamage;

    // Practice Arena: endless regenerating sparring target + live combo tracking!
    if (this.phase === 'practice') {
      const dmgInt = Math.max(1, Math.round(scaledRaw));
      this.bossHp = Math.max(120, this.bossHp - dmgInt);
      this.comboCount += 1;
      this.comboDamage += dmgInt;
      this.comboResetTimer = 2.8;
      this.bossModel.hitFlashTimer = 0.14;
      this.vfx.spawnBurst(
        this.bossX,
        this.activeSpecialBoss === 'gojira' || this.activeSpecialBoss === 'surtur' ? 2.4 : 1.7,
        this.bossZ,
        isAbility ? 0xfacc15 : 0x38bdf8,
        isAbility ? 18 : 10,
        8,
        0.8,
        10
      );
      if (isAbility) {
        this.shakeStrength = Math.max(this.shakeStrength, 0.28);
        this.audio.heavyHit();
      } else {
        this.audio.lightHit();
      }
      this.emitSnapshot(true);
      return;
    }

    // Special mini-battles: Godzilla and Ragnarok (Hela -> Surtur)
    if (this.activeSpecialBoss) {
      this.bossHp = Math.max(0, this.bossHp - scaledRaw);
      this.bossModel.hitFlashTimer = 0.14;
      if (source === 'player') recordHit(this.telemetry, scaledRaw, isAbility);
      this.vfx.spawnBurst(
        this.bossX,
        this.activeSpecialBoss === 'gojira' || this.activeSpecialBoss === 'surtur' ? 2.4 : 1.7,
        this.bossZ,
        this.activeSpecialBoss === 'surtur' ? 0xf97316 : 0x38bdf8,
        isAbility ? 18 : 10,
        8,
        0.85,
        10
      );
      if (isAbility) {
        this.shakeStrength = Math.max(this.shakeStrength, 0.3);
        this.audio.heavyHit();
      } else {
        this.audio.lightHit();
      }

      if (this.activeSpecialBoss === 'gojira' && !this.bossTransformed && this.bossHp > 0 && this.bossHp <= this.bossMaxHp * 0.5) {
        this.bossTransformed = true;
        this.vfx.spawnShockwave(this.bossX, this.bossZ, 0x38bdf8, 1.4, 15, 0.85);
        this.showBanner('Godzilla overcharges Atomic Breath — King Thor awakens!', 'coop', 4.0);
        this.triggerHeroPowerUp();
      } else if (this.activeSpecialBoss === 'hela' && this.bossHp <= this.bossMaxHp * 0.35) {
        this.triggerSurturRagnarokPhase();
        return;
      }

      if (this.bossHp <= 0) {
        this.handleBossDefeated();
      }
      return;
    }

    // Ultron kinetic shield
    if (this.stage === 'ultron' && this.bossShieldActive) {
      const shieldDmg = isAbility ? scaledRaw * 1.15 : scaledRaw * 0.45;
      this.bossShieldHp = Math.max(0, this.bossShieldHp - shieldDmg);
      this.audio.shieldDeflect();
      this.vfx.spawnBurst(this.bossX, 1.9, this.bossZ, 0xef4444, 10, 6, 0.7, 6);
      if (this.bossShieldHp <= 0) {
        this.bossShieldActive = false;
        this.bossStaggerTimer = 2.0;
        this.audio.resonanceTrigger();
        this.showBanner('Barrier shattered — attack Ultron!', 'coop', 2.0);
      }
      return;
    }

    // Doctor Doom adaptive projectile ward
    let effectiveRaw = scaledRaw;
    if (this.stage === 'doom' && this.doomAdaptation === 'projectile_ward' && source === 'player' && !isCoopAbility && !this.resonanceActive) {
      if (this.selectedHero === 'ironman') effectiveRaw *= 0.65;
    }

    // Doctor Doom cooperative Dual Resonance damage validation!
    if (this.stage === 'doom') {
      const result = validateDoomDamage({
        rawDamage: effectiveRaw,
        currentHp: this.bossHp,
        maxHp: this.bossMaxHp,
        source,
        isResonanceActive: this.resonanceActive,
        isCoopAbility,
        shieldActive: this.bossShieldActive,
        coopStrikesLanded: this.coopStrikesLanded,
        requiredCoopStrikes: this.requiredCoopStrikes,
        dualResonanceEnabled: this.config.novelty.dualResonanceEnabled,
      });

      if (result.blockedBySoloLock) {
        this.bossSoloBlockedFlash = 0.75;
        this.audio.shieldDeflect();
        this.vfx.spawnBurst(this.bossX, 2.0, this.bossZ, 0x22c55e, 10, 5, 0.7, 4);
        if (this.activeNodeCount() > 0 && this.bannerTimer <= 0.4) {
          this.showBanner('Solo damage deflected — break pylons or trigger E with ally!', 'warn', 2.0);
        }
      }

      if (result.wasCoopStrike && source === 'player') {
        this.coopStrikesLanded += 1;
        this.telemetry.coopAttacksCompleted += 1;
        this.shakeStrength = Math.max(this.shakeStrength, 0.46);
        this.hitStopTimer = 0.05;
        this.vfx.spawnBurst(this.bossX, 2.1, this.bossZ, 0xfacc15, 22, 10, 1.0, 8);
      }

      this.bossHp = Math.max(0, this.bossHp - result.allowedDamage);
      if (source === 'player') recordHit(this.telemetry, result.allowedDamage, isAbility);
      else this.telemetry.companionDamageDealt += result.allowedDamage;
      this.bossModel.hitFlashTimer = 0.14;
      this.audio.heavyHit();

      if (!this.bossTransformed && this.bossHp > 0 && this.bossHp <= this.bossMaxHp * 0.5) {
        this.triggerBossAltTransformation('doom');
      }

      if (this.bossHp <= 0) {
        this.handleBossDefeated();
      }
      return;
    }

    // Standard solo bosses (Loki, Ultron, Thanos)
    this.bossHp = Math.max(0, this.bossHp - effectiveRaw);
    this.bossModel.hitFlashTimer = 0.14;
    if (source === 'player') recordHit(this.telemetry, effectiveRaw, isAbility);
    this.vfx.spawnBurst(this.bossX, 1.7, this.bossZ, isAbility ? 0xfacc15 : 0xf97316, isAbility ? 16 : 9, 7, 0.75, 10);
    if (isAbility) {
      this.shakeStrength = Math.max(this.shakeStrength, 0.28);
      this.audio.heavyHit();
    } else {
      this.audio.lightHit();
    }

    // Mid-fight 50% HP surge transformation (alt skin + hero power-up!)
    if (!this.bossTransformed && this.bossHp > 0 && this.bossHp <= this.bossMaxHp * 0.5) {
      this.triggerBossAltTransformation(this.stage);
    }

    if (this.bossHp <= 0) {
      this.handleBossDefeated();
    }
  }

  private handleBossDefeated(): void {
    this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xfacc15, 1.0, 12, 0.7);
    this.vfx.spawnBurst(this.bossX, 1.8, this.bossZ, 0xfef08a, 34, 12, 1.15, 10);
    this.hitStopTimer = 0.09;
    this.shakeStrength = 0.65;

    if (this.specialEvent) {
      this.stagesCleared = 1;
      this.finishMatch('victory', 'none');
      return;
    }

    const idx = STAGE_ORDER.indexOf(this.stage);
    this.stagesCleared = Math.max(this.stagesCleared, idx + 1);

    // Show 3-second "[Villain] Defeated" card before next villain slide (or victory after Doom)
    this.phase = 'defeated';
    this.defeatedTimer = 3.0;
    this.defeatedStage = this.stage;
    this.emitSnapshot(true);
  }

  private damagePlayer(amount: number): void {
    if (this.phase !== 'playing') return;
    if (this.playerDodgeTimer > 0) {
      recordAvoidedDamage(this.telemetry, amount);
      if (this.selectedHero === 'ironman') {
        this.playerResource = Math.min(this.playerMaxResource, this.playerResource + 18);
      }
      this.showBanner('Perfect dodge!', 'coop', 1.1);
      return;
    }
    let finalDmg = amount * this.config.difficulty;
    if (this.playerBlocking) {
      const reduced = Math.round(finalDmg * 0.2);
      recordAvoidedDamage(this.telemetry, Math.round(finalDmg - reduced));
      finalDmg = reduced;
      this.audio.shieldImpact();
      this.vfx.spawnBurst(this.playerX, 1.3, this.playerZ, 0x60a5fa, 12, 6, 0.7, 8);
    } else {
      this.audio.heavyHit();
      this.shakeStrength = Math.max(this.shakeStrength, 0.34);
      if (this.playerModel) this.playerModel.hitFlashTimer = 0.16;
      this.vfx.spawnBurst(this.playerX, 1.3, this.playerZ, 0xef4444, 12, 7, 0.7, 10);
    }
    const rounded = Math.max(1, Math.round(finalDmg));
    this.playerHp = Math.max(0, this.playerHp - rounded);
    this.telemetry.damageTaken += rounded;

    if (this.playerHp <= 0) {
      this.finishMatch('defeat', 'player_hp');
    }
  }

  private damageCompanion(amount: number): void {
    if (!this.companionModel || this.companionDowned) return;
    if (this.companionDodgeTimer > 0) return;
    this.companionHp = Math.max(0, this.companionHp - Math.round(amount * 0.72));
    this.companionModel.hitFlashTimer = 0.14;
    if (this.companionHp <= 0) {
      this.companionDowned = true;
      this.companionReviveProgress = 0;
      this.showBanner('AI ally downed — stay near them or survive to reboot!', 'warn', 2.8);
    }
  }

  private finishMatch(outcome: 'victory' | 'defeat', defeatReason: 'none' | 'player_hp' | 'timeout' | 'solo_lock'): void {
    this.phase = outcome;
    if (outcome === 'victory') this.audio.victory();
    else this.audio.defeat();

    const profile = buildCombatProfile(this.telemetry);
    const abilityEff =
      this.telemetry.abilityCasts > 0
        ? Math.min(100, Math.round((this.telemetry.abilityHits / Math.max(1, this.telemetry.abilityCasts)) * 100))
        : 0;

    this.summary = {
      outcome,
      defeatReason,
      heroId: this.selectedHero,
      heroName: HEROES[this.selectedHero].name,
      companionHeroId: this.companionHeroId,
      companionName: this.companionHeroId ? HEROES[this.companionHeroId].name : null,
      stagesCleared: this.stagesCleared,
      completionTime: Number(this.matchElapsed.toFixed(1)),
      timeRemaining: Number(Math.max(0, this.config.maxMatchDuration - this.matchElapsed).toFixed(1)),
      damageDealt: this.telemetry.damageDealt,
      damageTaken: this.telemetry.damageTaken,
      damageAvoided: this.telemetry.damageAvoided,
      successfulDodges: this.telemetry.successfulDodges,
      dodgesPerformed: this.telemetry.dodgesPerformed,
      abilityEfficiency: abilityEff,
      coopAttacksCompleted: this.telemetry.coopAttacksCompleted,
      companionContributions: {
        damage: Math.round(this.telemetry.companionDamageDealt),
        nodesDisabled: this.telemetry.companionNodesDisabled,
        saves: this.telemetry.companionBlocksOrSaves,
      },
      combatProfile: profile,
      doomAdaptationsTriggered: this.doomAdaptationsTriggered,
    };
    this.emitSnapshot(true);
  }

  private spawnProjectile(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    radius: number,
    damage: number,
    life: number,
    owner: 'player' | 'companion' | 'enemy',
    color: number,
    isCoop: boolean,
    isSpecial: boolean,
    isRicochet = false
  ): void {
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(this.sharedProjGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(radius * 1.45);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      x,
      y,
      z,
      vx,
      vz,
      radius,
      damage,
      life,
      owner,
      color,
      isCoop,
      isSpecial,
      isRicochet,
      bouncesLeft: isRicochet ? 2 : 0,
    });
  }

  private spawnHazard(
    x: number,
    z: number,
    radius: number,
    windup: number,
    damage: number,
    color: number,
    type: 'circle' | 'ring' | 'vortex',
    targetTag: 'player' | 'companion' | 'both' = 'both',
    linger = 0
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(type === 'ring' ? this.sharedRingGeo : this.sharedHazardGeo, mat);
    mesh.position.set(x, 0.055, z);
    mesh.scale.setScalar(type === 'ring' ? 0.5 : radius);
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    this.audio.telegraphWarning();
    this.hazards.push({
      mesh,
      x,
      z,
      radius,
      elapsed: 0,
      windup,
      damage,
      color,
      type,
      targetTag,
      detonated: false,
      linger,
    });
  }

  // --- Simulation Loop ---
  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTs) / 1000;
    this.lastTs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.simTime += dt;

    this.updateSceneProps(dt);

    if (this.phase === 'title' || this.phase === 'select') {
      this.updateShowcase(dt);
    } else if (this.phase === 'viewer') {
      this.orbitControls.update();
      if (this.viewerMixer && this.viewerPlaying) {
        this.viewerMixer.update(dt);
      }
    } else if (this.phase === 'defeated') {
      this.defeatedTimer -= dt;
      this.updateCombatCamera(dt);
      this.vfx.update(dt * 0.65);
      if (this.defeatedTimer <= 0) {
        if (this.defeatedStage === 'loki') {
          this.beginStage('ultron', false);
        } else if (this.defeatedStage === 'ultron') {
          this.beginStage('thanos', false);
        } else if (this.defeatedStage === 'thanos') {
          this.beginStage('doom', true);
        } else {
          this.finishMatch('victory', 'none');
        }
      }
    } else if (this.phase === 'intro') {
      this.introTimer -= dt;
      this.updateIntroCamera(dt);
      this.vfx.update(dt);
      if (this.introTimer <= 0) {
        this.phase = 'playing';
        this.emitSnapshot(true);
      }
    } else if (this.phase === 'fracture') {
      this.fractureTimer -= dt;
      this.updateFractureCamera(dt);
      this.vfx.update(dt);
      if (this.fractureTimer <= 0) {
        this.phase = 'playing';
        this.showBanner('AI Ally Arrived! Break green pylons & press E for Dual Resonance.', 'coop', 4.0);
        this.emitSnapshot(true);
      }
    } else if (this.phase === 'practice') {
      this.stepPractice(dt);
      this.updateCombatCamera(dt);
      this.vfx.update(dt);
    } else if (this.phase === 'playing') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
      } else {
        this.stepCombat(dt);
      }
      this.updateCombatCamera(dt);
      this.vfx.update(dt);
    } else {
      this.vfx.update(dt * 0.35);
    }

    // Strict competition timeout rule check
    if (this.phase === 'playing' || this.phase === 'intro' || this.phase === 'fracture') {
      const outcome = checkMatchOutcome({
        stage: this.stage,
        stageIndex: STAGE_ORDER.indexOf(this.stage),
        elapsedSeconds: this.matchElapsed,
        maxDuration: this.config.maxMatchDuration,
        playerHp: this.playerHp,
        companionAllowed: isCompanionAllowed(this.stage),
        doomMaxHp: this.bossMaxHp,
        doomHp: this.bossHp,
        doomShieldActive: this.bossShieldActive,
        resonanceActive: this.resonanceActive,
        coopStrikesLanded: this.coopStrikesLanded,
        requiredCoopStrikes: this.requiredCoopStrikes,
        dualResonanceEnabled: this.config.novelty.dualResonanceEnabled,
      });
      if (outcome.status === 'defeat') {
        this.finishMatch('defeat', outcome.reason);
      }
    }

    this.renderer.render(this.scene, this.camera);

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.085) {
      this.snapshotTimer = 0;
      this.emitSnapshot(false);
    }

    this.scheduleNextTick();
  }

  private updateSceneProps(dt: number): void {
    if (!this.currentArena) return;
    const instability = this.stage === 'doom' ? this.config.multiverseInstability : 1;
    if (this.currentArena.update) {
      this.currentArena.update(
        this.simTime,
        dt,
        this.currentArena.effectMult * instability,
        this.currentArena.ringEmissive
      );
    }
    for (const p of this.currentArena.animatedProps) {
      if (p.type === 'spin') p.obj.rotation.z += p.speed * dt;
      else if (p.type === 'rift') {
        p.obj.rotation.z += p.speed * dt * instability;
      }
    }
  }

  private updateShowcase(dt: number): void {
    this.showcaseTurnAngle += dt * 0.22;
    const inHangar = this.phase === 'select';
    HERO_LIST.forEach((id, i) => {
      const m = this.showcaseHeroes[id];
      if (!m) return;
      const isSelected = id === this.selectedHero;
      const baseAngle = (i - 1) * 0.68;
      const targetScale = isSelected ? 1.12 : 0.92;
      m.root.scale.setScalar(THREE.MathUtils.damp(m.root.scale.x, targetScale, 6, dt));
      m.root.position.z = THREE.MathUtils.damp(
        m.root.position.z,
        isSelected ? (inHangar ? 1.1 : 0.7) : -0.9,
        5,
        dt
      );
      m.root.rotation.y = isSelected
        ? Math.sin(this.simTime * 0.8) * 0.38
        : -baseAngle * 0.48;
      this.animateCharacterIdle(m, this.simTime + i * 1.1, isSelected ? 1.2 : 0.6, false, id);
    });

    // 540° (360° + 180°) continuous title reveal sweep -> closes in and lands in front of the 3 heroes
    if (this.titleSweepActive && !inHangar && !this.showcaseUserInteracting) {
      this.titleSweepElapsed += dt;
      const p = THREE.MathUtils.clamp(this.titleSweepElapsed / this.titleSweepDuration, 0, 1);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const angle = Math.PI + ease * Math.PI * 3;
      const radius = THREE.MathUtils.lerp(15.5, 7.4, ease);
      const height = THREE.MathUtils.lerp(4.4, 2.3, ease);
      const targetY = THREE.MathUtils.lerp(2.15, 1.65, ease);
      const targetZ = THREE.MathUtils.lerp(-3.5, -0.5, ease);
      this.camera.position.set(
        Math.sin(angle) * radius,
        height,
        -0.3 + Math.cos(angle) * radius
      );
      this.orbitControls.target.set(0, targetY, targetZ);
      if (p >= 1) {
        this.titleSweepActive = false;
        this.orbitControls.autoRotate = !this.isSoftwareGl;
      }
      this.orbitControls.update();
      return;
    }

    // Smooth initial transition into Tower Siege / Hangar, then let OrbitControls drive freely!
    if (this.showcaseTransitionPending && !this.showcaseUserInteracting) {
      const tx = inHangar
        ? this.selectedHero === 'ironman'
          ? -2.2
          : this.selectedHero === 'thor'
            ? 2.2
            : 0
        : 0;
      const ty = inHangar ? 2.85 : 3.2;
      const tz = inHangar ? 9.6 : 13.6;
      const lookX = inHangar ? tx * 0.42 : 0;
      const lookY = inHangar ? 1.9 : 2.65;
      const lookZ = inHangar ? -2.5 : -4.8;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, tx, 4.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, ty, 4.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, tz, 4.2, dt);
      this.orbitControls.target.x = THREE.MathUtils.damp(this.orbitControls.target.x, lookX, 4.2, dt);
      this.orbitControls.target.y = THREE.MathUtils.damp(this.orbitControls.target.y, lookY, 4.2, dt);
      this.orbitControls.target.z = THREE.MathUtils.damp(this.orbitControls.target.z, lookZ, 4.2, dt);
      if (Math.hypot(this.camera.position.x - tx, this.camera.position.z - tz) < 0.12) {
        this.showcaseTransitionPending = false;
      }
    }
    this.orbitControls.update();
  }

  private updateIntroCamera(dt: number): void {
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.bossX + 5.5, 2.8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 7.5, 2.8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.bossZ + 14.5, 2.8, dt);
    this.camera.lookAt(this.bossX, 1.8, this.bossZ);
  }

  private updateFractureCamera(dt: number): void {
    const t = 1 - Math.max(0, this.fractureTimer) / 2.4;
    const angle = t * 1.6 - 0.8;
    const r = 18 - t * 3;
    this.camera.position.set(Math.sin(angle) * r, 9.5 + Math.sin(t * Math.PI) * 4, Math.cos(angle) * r);
    this.camera.lookAt(0, 2.2, -2);
    if (Math.random() < 0.35) {
      this.vfx.spawnBurst((Math.random() - 0.5) * 14, 2 + Math.random() * 6, (Math.random() - 0.5) * 10, Math.random() < 0.5 ? 0x22c55e : 0xa855f7, 4, 6, 0.9, 2);
    }
  }

  private updateCombatCamera(dt: number): void {
    if (this.phase === 'practice' && this.practiceComboView) {
      const focusY = this.selectedHero === 'ironman' || this.selectedHero === 'vision' ? 1.55 : 1.25;
      this.orbitControls.target.x = THREE.MathUtils.damp(this.orbitControls.target.x, this.playerX, 8, dt);
      this.orbitControls.target.y = THREE.MathUtils.damp(this.orbitControls.target.y, focusY, 8, dt);
      this.orbitControls.target.z = THREE.MathUtils.damp(this.orbitControls.target.z, this.playerZ, 8, dt);
      this.orbitControls.update();
      return;
    }

    const midX = this.playerX * 0.65 + this.bossX * 0.35;
    const midZ = this.playerZ * 0.65 + this.bossZ * 0.35;
    const dist = Math.hypot(this.playerX - this.bossX, this.playerZ - this.bossZ);
    const zoom = Math.min(8, Math.max(0, (dist - 10) * 0.45));

    const targetX = midX;
    const targetY = 14.5 + zoom * 0.55;
    const targetZ = midZ + 16.5 + zoom * 0.8;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 4.8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 4.8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 4.8, dt);

    if (this.shakeStrength > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeStrength * 1.4;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeStrength * 1.1;
      this.shakeStrength = Math.max(0, this.shakeStrength - dt * 2.2);
    }
    this.camera.lookAt(midX, 1.0, midZ - 0.8);
  }

  private stepPractice(dt: number): void {
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    // Auto-regenerate both player & sparring partner HP so combo practice never stops
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 22 * dt);
    this.bossHp = Math.min(this.bossMaxHp, this.bossHp + 65 * dt);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) {
        this.comboCount = 0;
        this.comboDamage = 0;
        this.comboHistory = [];
      }
    }

    // Play queued 3-hit demo combo smoothly for one-click animation preview
    if (this.practiceQueuedComboSteps > 0) {
      this.practiceQueueTimer -= dt;
      if (this.practiceQueueTimer <= 0) {
        this.aimPoint.set(this.bossX, 0, this.bossZ);
        this.cooldowns.primary = 0;
        this.playerResource = this.playerMaxResource;
        this.tryPlayerPrimary();
        this.practiceQueuedComboSteps -= 1;
        this.practiceQueueTimer = this.playerComboStep === 2 ? 0.44 : 0.40;
      }
    }

    this.updatePlayer(dt);
    if (this.bossModel) {
      const bossSlot = this.activeSpecialBoss ?? this.stage;
      if (this.practiceAutoSpar) {
        this.updateBoss(dt);
      } else {
        // Keep dummy facing player & breathing naturally — and animate one-click signature attacks!
        const dx = this.playerX - this.bossX;
        const dz = this.playerZ - this.bossZ;
        this.bossYaw = Math.atan2(dx, dz);
        this.bossModel.root.position.set(this.bossX, 0, this.bossZ);
        this.bossModel.root.rotation.y = this.bossYaw;
        if (this.bossTelegraphTimer > 0) {
          this.animateCharacterCombat(
            this.bossModel,
            false,
            this.bossAnimCycle,
            this.bossTelegraphTimer,
            false,
            false,
            dt,
            {
              attackDuration: this.bossAnimDuration,
              comboStep: 1,
              actionKind: this.bossActionKind,
              isBoss: true,
              slotId: bossSlot,
            }
          );
          this.bossTelegraphTimer -= dt;
          if (this.bossTelegraphTimer <= 0) {
            this.bossActionKind = 'none';
          }
        } else {
          this.animateCharacterIdle(this.bossModel, this.simTime, 1.0, true, bossSlot);
        }
      }
      this.updateBossAmbientFx(bossSlot, dt);
    }
    this.updateProjectiles(dt);
    this.updateHazards(dt);
  }

  private stepCombat(dt: number): void {
    this.matchElapsed += dt;
    this.telemetry.elapsedSeconds = this.matchElapsed;

    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.bossSoloBlockedFlash > 0) this.bossSoloBlockedFlash -= dt;

    this.distanceSampleTimer += dt;
    if (this.distanceSampleTimer >= 0.45) {
      this.distanceSampleTimer = 0;
      recordDistanceSample(this.telemetry, Math.hypot(this.playerX - this.bossX, this.playerZ - this.bossZ));
    }

    this.updatePlayer(dt);
    this.updateBoss(dt);
    this.updateMinions(dt);
    this.updateIllusions(dt);
    if (this.stage === 'doom') {
      this.updateCompanion(dt);
      this.updateDoomSystems(dt);
    }
    this.updateProjectiles(dt);
    this.updateHazards(dt);
  }

  private updatePlayer(dt: number): void {
    const hero = HEROES[this.selectedHero];
    // Cooldowns & resource regen
    (Object.keys(this.cooldowns) as (keyof typeof this.cooldowns)[]).forEach((k) => {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    });
    if (this.playerDodgeCooldown > 0) this.playerDodgeCooldown -= dt;
    if (this.playerAnimTimer > 0) this.playerAnimTimer = Math.max(0, this.playerAnimTimer - dt);
    if (this.playerAnimTimer <= 0) this.playerActionKind = 'none';
    if (this.playerComboResetTimer > 0) {
      this.playerComboResetTimer -= dt;
      if (this.playerComboResetTimer <= 0) this.playerComboStep = 0;
    }
    this.playerResource = Math.min(this.playerMaxResource, this.playerResource + hero.resourceRegen * dt);

    // Hold-to-block for Captain America
    if (this.selectedHero === 'captain' && this.playerBlockHeld && this.playerResource > 2) {
      this.playerBlocking = true;
      this.playerResource = Math.max(0, this.playerResource - 8 * dt);
    } else {
      this.playerBlocking = false;
    }

    // Continuous primary attack while holding left mouse button
    if (this.mouseDownLeft && this.cooldowns.primary <= 0) {
      this.tryPlayerPrimary();
    }

    let vx = 0;
    let vz = 0;
    if (this.visionBoomerang) {
      const vb = this.visionBoomerang;
      vb.timer -= dt;
      if (vb.phase === 'out') {
        vx = vb.dirX * 28;
        vz = vb.dirZ * 28;
        if (Math.random() < 0.65) {
          this.vfx.spawnBurst(this.playerX, 1.35, this.playerZ, 0xeab308, 2, 3, 0.35, 1);
        }
        if (!vb.hasHit && this.bossModel && Math.hypot(this.playerX - this.bossX, this.playerZ - this.bossZ) <= 2.4) {
          vb.hasHit = true;
          this.damageBoss(vb.damage, 'player', true, false);
          this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xeab308, 0.5, 4.2, 0.35);
          this.vfx.spawnBurst(this.bossX, 1.4, this.bossZ, 0xfacc15, 16, 8, 0.7, 7);
          this.audio.heavyHit();
          vb.phase = 'return';
          vb.timer = 0.55;
        } else if (vb.timer <= 0) {
          vb.phase = 'return';
          vb.timer = 0.55;
        }
      } else {
        const rx = vb.originX - this.playerX;
        const rz = vb.originZ - this.playerZ;
        const rd = Math.hypot(rx, rz);
        if (rd < 1.1 || vb.timer <= 0) {
          this.visionBoomerang = null;
          this.vfx.spawnBurst(this.playerX, 1.35, this.playerZ, 0xeab308, 8, 4, 0.45, 2);
        } else {
          vx = (rx / rd) * 30;
          vz = (rz / rd) * 30;
        }
      }
    } else if (this.visionPhaseRush) {
      const vp = this.visionPhaseRush;
      vp.timer -= dt;
      vx = vp.dirX * 30;
      vz = vp.dirZ * 30;
      if (Math.random() < 0.75) {
        this.vfx.spawnBurst(this.playerX, 1.35, this.playerZ, 0x10b981, 2, 2.5, 0.32, 0);
      }
      if (!vp.hasHit && this.bossModel && Math.hypot(this.playerX - this.bossX, this.playerZ - this.bossZ) <= 2.6) {
        vp.hasHit = true;
        this.damageBoss(vp.damage, 'player', true, false);
        this.vfx.spawnShockwave(this.bossX, this.bossZ, 0x10b981, 0.6, 5.2, 0.42);
        this.vfx.spawnBurst(this.bossX, 1.4, this.bossZ, 0xfacc15, 20, 9, 0.85, 8);
        this.audio.heavyHit();
      }
      if (vp.timer <= 0) {
        this.visionPhaseRush = null;
        this.setVisionPhaseOpacity(1);
        this.vfx.spawnBurst(this.playerX, 1.35, this.playerZ, 0x10b981, 10, 5, 0.5, 4);
      }
    } else if (this.playerDodgeTimer > 0) {
      this.playerDodgeTimer -= dt;
      vx = this.playerDodgeVx;
      vz = this.playerDodgeVz;
    } else {
      let mx = 0;
      let mz = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
      if (mx !== 0 || mz !== 0) {
        this.hasMovedTutorial = true;
        const len = Math.hypot(mx, mz);
        const speedMult = this.playerBlocking ? 0.55 : 1.0;
        vx = (mx / len) * hero.moveSpeed * speedMult;
        vz = (mz / len) * hero.moveSpeed * speedMult;
        this.playerWalkCycle += dt * 11;
      }
    }

    this.playerX += vx * dt;
    this.playerZ += vz * dt;
    const clamped = this.clampToArena(this.playerX, this.playerZ, ARENA_RADIUS - 0.8);
    this.playerX = clamped.x;
    this.playerZ = clamped.z;

    const aim = this.getAimDir();
    this.playerYaw = Math.atan2(aim.dx, aim.dz);

    if (this.playerModel) {
      this.playerModel.root.position.set(this.playerX, 0, this.playerZ);
      this.playerModel.root.rotation.y = this.playerYaw;
      this.animateCharacterCombat(
        this.playerModel,
        Math.hypot(vx, vz) > 0.5,
        this.playerWalkCycle,
        this.playerAnimTimer,
        this.playerBlocking,
        this.playerDodgeTimer > 0,
        dt,
        {
          attackDuration: this.playerAnimDuration,
          comboStep: this.playerComboStep,
          actionKind: this.playerActionKind,
          isBoss: false,
          slotId: this.selectedHero,
        }
      );
      // Subtle Iron Man & Vision hovering repulsor/solar puffs
      if ((this.selectedHero === 'ironman' || this.selectedHero === 'vision') && !this.playerModel.hasRealEmbeddedAnim) {
        this.ironManThrusterTimer -= dt;
        if (this.ironManThrusterTimer <= 0) {
          this.ironManThrusterTimer = 0.09;
          const puffColor = this.selectedHero === 'vision' ? 0xeab308 : 0x7dd3fc;
          this.vfx.spawnBurst(this.playerX, 0.24, this.playerZ, puffColor, 2, 1.5, 0.34, -1.6);
        }
      }
    }
  }

  private updateBoss(dt: number): void {
    if (!this.bossModel) return;
    const v = VILLAINS[this.stage];

    if (this.bossModel.shieldDome) {
      this.bossModel.shieldDome.visible = this.bossShieldActive;
      if (this.bossShieldActive) {
        this.bossModel.shieldDome.rotation.y += dt * 0.9;
      }
    }

    if (this.bossStaggerTimer > 0) {
      this.bossStaggerTimer -= dt;
      if (!this.bossModel.isCustom) {
        this.bossModel.body.position.y = 0.9 + Math.sin(this.simTime * 16) * 0.08;
      } else if (this.bossModel.mixer) {
        this.bossModel.mixer.update(dt * 0.35);
      }
      this.updateHitFlash(this.bossModel, dt);
      return;
    }

    // Choose target (Doom may target companion when companion protects/distracts)
    let tx = this.playerX;
    let tz = this.playerZ;
    let targetingComp = false;
    if (
      this.stage === 'doom' &&
      this.companionModel &&
      !this.companionDowned &&
      (this.aiSnapshot?.decision === 'protectPlayer' || this.aiSnapshot?.decision === 'distractBoss')
    ) {
      tx = this.companionX;
      tz = this.companionZ;
      targetingComp = true;
    }
    this.bossTelegraphTarget = targetingComp ? 'companion' : 'player';

    const dx = tx - this.bossX;
    const dz = tz - this.bossZ;
    const dist = Math.hypot(dx, dz);
    this.bossYaw = Math.atan2(dx, dz);

    // Move toward optimal combat range
    const desiredDist = this.stage === 'loki' ? 8.5 : this.stage === 'ultron' ? 9.5 : 4.6;
    let moving = false;
    if (dist > desiredDist) {
      const spd = v.moveSpeed * (0.85 + this.config.enemyAggression * 0.25);
      this.bossX += (dx / dist) * spd * dt;
      this.bossZ += (dz / dist) * spd * dt;
      moving = true;
    } else if (dist < desiredDist - 2.6 && (this.stage === 'loki' || this.stage === 'ultron')) {
      this.bossX -= (dx / dist) * v.moveSpeed * 0.65 * dt;
      this.bossZ -= (dz / dist) * v.moveSpeed * 0.65 * dt;
      moving = true;
    }

    const clamped = this.clampToArena(this.bossX, this.bossZ, ARENA_RADIUS - 1.5);
    this.bossX = clamped.x;
    this.bossZ = clamped.z;
    if (moving) this.bossAnimCycle += dt * 7;

    const bossSlot = this.activeSpecialBoss ?? this.stage;
    this.bossModel.root.position.set(this.bossX, 0, this.bossZ);
    this.bossModel.root.rotation.y = this.bossYaw;
    this.animateCharacterCombat(
      this.bossModel,
      moving,
      this.bossAnimCycle,
      this.bossTelegraphTimer,
      false,
      false,
      dt,
      {
        attackDuration: this.bossAnimDuration,
        comboStep: 1,
        actionKind: this.bossTelegraphTimer > 0 ? this.bossActionKind : 'none',
        isBoss: true,
        slotId: bossSlot,
      }
    );

    if (this.bossTelegraphTimer > 0) {
      this.bossTelegraphTimer -= dt;
      if (this.bossTelegraphTimer <= 0) this.bossActionKind = 'none';
    }
    this.updateBossAmbientFx(bossSlot, dt);

    // Boss attack timers scaled by aggression
    const agg = this.config.enemyAggression;
    this.bossAttackTimer -= dt * agg;
    this.bossSpecialTimer -= dt * agg;
    if (this.stage === 'loki') this.bossTeleportTimer -= dt;

    if (this.bossAttackTimer <= 0) {
      this.bossAttackTimer =
        this.activeSpecialBoss === 'gojira'
          ? 2.0
          : this.activeSpecialBoss === 'surtur'
            ? 1.9
            : this.stage === 'thanos'
              ? 2.25
              : this.stage === 'doom'
                ? 1.95
                : 2.1;
      this.executeBossAttack(false, tx, tz, false);
    }

    if (this.bossSpecialTimer <= 0) {
      this.bossSpecialTimer = this.activeSpecialBoss === 'surtur' ? 4.2 : this.stage === 'thanos' ? 5.2 : this.stage === 'doom' ? 4.8 : 6.4;
      this.executeBossAttack(true, tx, tz, false);
    }

    if (!this.activeSpecialBoss && this.stage === 'loki' && this.bossTeleportTimer <= 0) {
      this.bossTeleportTimer = 8.5;
      const a = Math.random() * Math.PI * 2;
      this.vfx.spawnBurst(this.bossX, 1.5, this.bossZ, 0x10b981, 16, 7, 0.9, 6);
      this.bossX = Math.cos(a) * 9.5;
      this.bossZ = Math.sin(a) * 9.5 - 2;
      this.audio.portalOpen();
      this.spawnLokiIllusions();
    }
  }

  private updateBossAmbientFx(bossSlot: StageId | SpecialBossId, dt: number): void {
    if (!this.bossModel) return;
    if (bossSlot !== 'thanos' && bossSlot !== 'doom' && bossSlot !== 'surtur') return;
    this.bossAmbientFxTimer -= dt;
    if (this.bossAmbientFxTimer > 0) return;
    this.bossAmbientFxTimer = this.bossTelegraphTimer > 0 ? 0.08 : 0.22;

    const fx = Math.sin(this.bossYaw);
    const fz = Math.cos(this.bossYaw);
    const rx = -fz;
    const rz = fx;

    if (bossSlot === 'thanos') {
      const gx = this.bossX + fx * 0.72 - rx * 0.75;
      const gz = this.bossZ + fz * 0.72 - rz * 0.75;
      const color = this.bossActionKind === 'gauntlet_mind' ? 0xfbbf24 : 0xa855f7;
      this.vfx.spawnBurst(gx, 1.95, gz, color, 2, 1.8, 0.42, -1.2);
    } else if (bossSlot === 'doom') {
      const lx = this.bossX + fx * 0.62 - rx * 0.72;
      const lz = this.bossZ + fz * 0.62 - rz * 0.72;
      const rxh = this.bossX + fx * 0.62 + rx * 0.72;
      const rzh = this.bossZ + fz * 0.62 + rz * 0.72;
      this.vfx.spawnBurst(lx, 1.85, lz, 0x05090e, 2, 1.6, 0.52, -0.8);
      this.vfx.spawnBurst(rxh, 1.85, rzh, 0x22c55e, 2, 1.8, 0.42, -1.0);
    } else if (bossSlot === 'surtur') {
      this.vfx.spawnBurst(this.bossX + fx * 0.4, 2.8, this.bossZ + fz * 0.4, 0xf97316, 2, 2.4, 0.48, -1.6);
    }
  }

  private executeBossAttack(isSpecial: boolean, tx: number, tz: number, showBanner: boolean): void {
    const dx = tx - this.bossX;
    const dz = tz - this.bossZ;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const ndx = dx / dist;
    const ndz = dz / dist;
    // Right-hand basis vector perpendicular to facing direction (character's left = -right)
    const rightX = -ndz;
    const rightZ = ndx;
    this.bossYaw = Math.atan2(dx, dz);
    this.bossAttackIndex = (this.bossAttackIndex + 1) % 2;

    if (this.activeSpecialBoss === 'gojira') {
      this.bossActionKind = 'roar';
      this.bossAnimDuration = isSpecial ? 1.1 : 0.85;
      this.bossTelegraphTimer = this.bossAnimDuration;
      if (isSpecial) {
        this.audio.heavyHit();
        this.shakeStrength = Math.max(this.shakeStrength, 0.45);
        this.vfx.spawnShockwave(this.bossX, this.bossZ, 0x38bdf8, 1.2, 13, 0.7);
        this.spawnHazard(this.bossX, this.bossZ, 12.5, 1.1, 34, 0x38bdf8, 'ring', 'player');
        if (showBanner) this.showBanner('Godzilla — Seismic Atomic Roar!', 'warn', 2.0);
      } else {
        this.audio.unibeam();
        _v1.set(this.bossX + ndx * 1.1, 2.75, this.bossZ + ndz * 1.1);
        _v2.set(tx, 1.2, tz);
        this.vfx.spawnBeam(_v1, _v2, 0x38bdf8, 0.65, 0.42);
        this.vfx.spawnBeam(_v1, _v2, 0xe0f2fe, 0.28, 0.34);
        [-0.14, 0, 0.14].forEach((s) => {
          const a = Math.atan2(ndz, ndx) + s;
          this.spawnProjectile(this.bossX + ndx, 2.5, this.bossZ + ndz, Math.cos(a) * 20, Math.sin(a) * 20, 0.65, 24, 1.8, 'enemy', 0x38bdf8, false, false);
        });
        if (showBanner) this.showBanner('Godzilla — Atomic Breath!', 'warn', 2.0);
      }
      return;
    }

    if (this.activeSpecialBoss === 'hela') {
      this.bossActionKind = 'sword_sweep';
      this.bossAnimDuration = isSpecial ? 0.95 : 0.72;
      this.bossTelegraphTimer = this.bossAnimDuration;
      if (isSpecial) {
        this.vfx.spawnBurst(this.bossX, 1.5, this.bossZ, 0x10b981, 18, 8, 0.9, 8);
        this.spawnHazard(tx, tz, 4.5, 0.9, 25, 0x10b981, 'circle', 'player');
        if (showBanner) this.showBanner('Hela — Necrosword Spire!', 'warn', 2.0);
      } else {
        [-0.22, 0, 0.22].forEach((s) => {
          const a = Math.atan2(ndz, ndx) + s;
          this.spawnProjectile(this.bossX + ndx * 0.8, 1.6, this.bossZ + ndz * 0.8, Math.cos(a) * 18, Math.sin(a) * 18, 0.45, 20, 1.7, 'enemy', 0x10b981, false, false);
        });
        if (showBanner) this.showBanner('Hela — Nightsword Volley!', 'warn', 2.0);
      }
      return;
    }

    if (this.activeSpecialBoss === 'surtur') {
      this.bossActionKind = isSpecial ? 'roar' : 'sword_sweep';
      this.bossAnimDuration = isSpecial ? 1.1 : 0.85;
      this.bossTelegraphTimer = this.bossAnimDuration;
      this.audio.heavyHit();
      this.shakeStrength = Math.max(this.shakeStrength, 0.42);
      if (isSpecial) {
        this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xf97316, 1.4, 14, 0.75);
        this.vfx.spawnBurst(this.bossX, 2.2, this.bossZ, 0xfb923c, 24, 10, 1.1, 10);
        this.spawnHazard(this.bossX, this.bossZ, 14.0, 1.15, 38, 0xf97316, 'ring', 'player');
        if (showBanner) this.showBanner('Surtur — Twilight Apocalypse!', 'warn', 2.0);
      } else {
        this.vfx.spawnBurst(this.bossX + ndx * 1.4, 2.0, this.bossZ + ndz * 1.4, 0xf97316, 16, 9, 0.95, 10);
        this.spawnHazard(tx, tz, 4.8, 0.9, 32, 0xf97316, 'circle', 'player');
        if (showBanner) this.showBanner('Surtur — Twilight Sword Slam!', 'warn', 2.0);
      }
      return;
    }

    if (this.stage === 'loki') {
      this.bossActionKind = isSpecial ? 'doom_summon' : 'secondary';
      this.bossAnimDuration = isSpecial ? 0.9 : 0.65;
      this.bossTelegraphTimer = this.bossAnimDuration;
      if (isSpecial) {
        this.spawnHazard(tx, tz, 4.2, 0.9, 24, 0x10b981, 'circle', 'player');
        if (showBanner) this.showBanner('Loki — Emerald Trap!', 'warn', 2.0);
      } else {
        this.spawnProjectile(this.bossX + ndx, 1.5, this.bossZ + ndz, ndx * 16, ndz * 16, 0.55, 22, 1.8, 'enemy', 0x10b981, false, false);
        if (showBanner) this.showBanner('Loki — Scepter Bolt!', 'warn', 2.0);
      }
      return;
    }

    if (this.stage === 'ultron') {
      this.bossActionKind = isSpecial ? 'telegraph' : 'secondary';
      this.bossAnimDuration = isSpecial ? 0.9 : 0.68;
      this.bossTelegraphTimer = this.bossAnimDuration;
      if (isSpecial) {
        this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xef4444, 0.9, 8.6, 0.55);
        this.spawnHazard(this.bossX, this.bossZ, 8.2, 1.05, 28, 0xef4444, 'ring', 'player');
        if (showBanner) this.showBanner('Ultron — Repulsor Pulse!', 'warn', 2.0);
      } else {
        [-0.25, 0, 0.25].forEach((s) => {
          const a = Math.atan2(ndz, ndx) + s;
          this.spawnProjectile(this.bossX, 1.6, this.bossZ, Math.cos(a) * 18, Math.sin(a) * 18, 0.5, 19, 1.6, 'enemy', 0xef4444, false, false);
        });
        if (showBanner) this.showBanner('Ultron — Tri-Beam Barrage!', 'warn', 2.0);
      }
      return;
    }

    if (this.stage === 'thanos') {
      // Thanos alternates between Power Stone (violet ground slam & vortex) and Mind Stone (golden gauntlet beam)!
      const gauntletX = this.bossX + ndx * 0.9 - rightX * 0.82;
      const gauntletZ = this.bossZ + ndz * 0.9 - rightZ * 0.82;
      if (isSpecial) {
        this.bossActionKind = 'gauntlet_power';
        this.bossAnimDuration = 1.05;
        this.bossTelegraphTimer = 1.05;
        this.audio.heavyHit();
        this.shakeStrength = Math.max(this.shakeStrength, 0.48);
        _v1.set(gauntletX, 0.25, gauntletZ);
        _v2.set(gauntletX, 9.5, gauntletZ);
        this.vfx.spawnBeam(_v1, _v2, 0xa855f7, 0.72, 0.52);
        this.vfx.spawnBeam(_v1, _v2, 0xf0abfc, 0.3, 0.4);
        this.vfx.spawnShockwave(this.bossX, this.bossZ, 0xc084fc, 0.8, 11.8, 0.68);
        this.vfx.spawnBurst(gauntletX, 1.8, gauntletZ, 0xa855f7, 26, 10, 1.15, 10);
        this.spawnHazard(this.bossX, this.bossZ, 11.5, 1.15, 36, 0xc084fc, 'ring', 'player');
        this.spawnHazard(tx + 2.5, tz - 1.5, 3.6, 1.0, 18, 0xec4899, 'vortex', 'player', 2.4);
        if (showBanner) this.showBanner('Thanos — Power Stone Surge & Reality Vortex!', 'warn', 2.2);
      } else if (this.bossAttackIndex === 0) {
        // Power Stone Slam!
        this.bossActionKind = 'gauntlet_power';
        this.bossAnimDuration = 0.9;
        this.bossTelegraphTimer = 0.9;
        this.audio.heavyHit();
        this.shakeStrength = Math.max(this.shakeStrength, 0.34);
        this.vfx.spawnBurst(gauntletX, 2.0, gauntletZ, 0xa855f7, 20, 8.5, 1.05, 8);
        this.vfx.spawnShockwave(gauntletX, gauntletZ, 0x9333ea, 0.4, 5.2, 0.48);
        this.spawnHazard(tx, tz, 4.4, 0.95, 34, 0xa855f7, 'circle', 'both');
        if (showBanner) this.showBanner('Thanos — Power Stone Slam!', 'warn', 2.0);
      } else {
        // Mind Stone Beam from the left gauntlet!
        this.bossActionKind = 'gauntlet_mind';
        this.bossAnimDuration = 0.88;
        this.bossTelegraphTimer = 0.88;
        this.audio.unibeam();
        _v1.set(gauntletX, 1.95, gauntletZ);
        _v2.set(tx, 1.3, tz);
        this.vfx.spawnBeam(_v1, _v2, 0xfbbf24, 0.46, 0.45);
        this.vfx.spawnBeam(_v1, _v2, 0xfffbeb, 0.2, 0.36);
        this.vfx.spawnBurst(gauntletX, 1.95, gauntletZ, 0xfde047, 16, 6.5, 0.9, 2);
        this.vfx.spawnShockwave(tx, tz, 0xfbbf24, 0.4, 3.8, 0.4);
        this.spawnProjectile(gauntletX, 1.95, gauntletZ, ndx * 21, ndz * 21, 0.55, 24, 1.4, 'enemy', 0xfbbf24, false, false);
        if (showBanner) this.showBanner('Thanos — Mind Stone Beam!', 'warn', 2.0);
      }
      return;
    }

    // Doctor Doom: Black & Green Latverian Sorcery!
    const lHandX = this.bossX + ndx * 0.7 - rightX * 0.78;
    const lHandZ = this.bossZ + ndz * 0.7 - rightZ * 0.78;
    const rHandX = this.bossX + ndx * 0.7 + rightX * 0.78;
    const rHandZ = this.bossZ + ndz * 0.7 + rightZ * 0.78;

    if (isSpecial) {
      // Levitating Dark Rift Eruption: black shadow cores + emerald lightning pillars
      this.bossActionKind = 'doom_summon';
      this.bossAnimDuration = 1.08;
      this.bossTelegraphTimer = 1.08;
      this.audio.portalOpen();
      this.shakeStrength = Math.max(this.shakeStrength, 0.4);
      const rad = 4.2 + this.config.multiverseInstability * 1.4;
      _v1.set(tx, 0.1, tz);
      _v2.set(tx, 10.5, tz);
      this.vfx.spawnBeam(_v1, _v2, 0x22c55e, 0.62, 0.55);
      this.vfx.spawnShockwave(tx, tz, 0x4ade80, 0.6, rad + 1.4, 0.62);
      this.vfx.spawnBurst(this.bossX, 2.3, this.bossZ, 0x05090e, 18, 7.5, 1.25, 4);
      this.vfx.spawnBurst(this.bossX, 2.3, this.bossZ, 0x22c55e, 20, 8.5, 1.0, 5);
      this.vfx.spawnBurst(tx, 0.6, tz, 0x05090e, 16, 7.0, 1.15, 6);
      this.vfx.spawnBurst(tx, 0.9, tz, 0x4ade80, 16, 7.5, 0.95, 7);

      if (this.doomAdaptation === 'dodge_trap') {
        const profile = buildCombatProfile(this.telemetry);
        const offX = profile.dominantDodgeDir === 'left' ? -3.5 : profile.dominantDodgeDir === 'right' ? 3.5 : 0;
        const offZ = profile.dominantDodgeDir === 'forward' ? -3.5 : profile.dominantDodgeDir === 'back' ? 3.5 : 0;
        this.spawnHazard(this.playerX + offX, this.playerZ + offZ, rad, 0.95, 32, 0x0f2e18, 'circle', 'player');
      } else if (this.doomAdaptation === 'area_denial') {
        this.spawnHazard(this.bossX, this.bossZ, 9.5, 1.1, 30, 0x22c55e, 'ring', 'both');
      } else {
        this.spawnHazard(tx, tz, rad, 1.0, 28, 0x0b2615, 'circle', 'both');
      }
      if (showBanner) this.showBanner('Doctor Doom — Black & Green Rift Eruption!', 'warn', 2.2);
    } else {
      // Sweeping Dual-Hand Black & Emerald Arcane Cast!
      this.bossActionKind = 'doom_magic';
      this.bossAnimDuration = 0.86;
      this.bossTelegraphTimer = 0.86;
      this.audio.thunderStrike();
      _v1.set(lHandX, 1.9, lHandZ);
      _v2.set(tx, 1.25, tz);
      this.vfx.spawnBeam(_v1, _v2, 0x22c55e, 0.34, 0.38);
      _v1.set(rHandX, 1.9, rHandZ);
      this.vfx.spawnBeam(_v1, _v2, 0x4ade80, 0.24, 0.32);
      // Black shadow burst + emerald fire burst directly from Doom's palms
      this.vfx.spawnBurst(lHandX, 1.9, lHandZ, 0x05090e, 12, 5.5, 1.2, 2);
      this.vfx.spawnBurst(rHandX, 1.9, rHandZ, 0x22c55e, 12, 6.2, 0.95, 2);
      // Center obsidian dark-magic orb flanked by emerald arcane bolts
      this.spawnProjectile(this.bossX + ndx * 0.9, 1.85, this.bossZ + ndz * 0.9, ndx * 18.5, ndz * 18.5, 0.72, 26, 1.8, 'enemy', 0x05090e, false, false);
      [-0.22, 0.22].forEach((s) => {
        const a = Math.atan2(ndz, ndx) + s;
        this.spawnProjectile(this.bossX + ndx * 0.9, 1.85, this.bossZ + ndz * 0.9, Math.cos(a) * 20, Math.sin(a) * 20, 0.44, 18, 1.7, 'enemy', 0x22c55e, false, false);
      });
      if (showBanner) this.showBanner('Doctor Doom — Black & Green Arcane Volley!', 'warn', 2.0);
    }
  }

  private updateMinions(dt: number): void {
    for (const m of this.minions) {
      m.orbitAngle += dt * 0.9;
      const targetX = this.playerX + Math.cos(m.orbitAngle) * (this.stage === 'ultron' ? 8.5 : 3.2);
      const targetZ = this.playerZ + Math.sin(m.orbitAngle) * (this.stage === 'ultron' ? 8.5 : 3.2);
      const dx = targetX - m.x;
      const dz = targetZ - m.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.6) {
        const spd = this.stage === 'thanos' ? 5.2 : 4.2;
        m.x += (dx / d) * spd * dt;
        m.z += (dz / d) * spd * dt;
      }
      const c = this.clampToArena(m.x, m.z, ARENA_RADIUS - 1);
      m.x = c.x;
      m.z = c.z;
      m.group.position.set(m.x, this.stage === 'ultron' ? Math.sin(this.simTime * 3 + m.orbitAngle) * 0.2 : 0, m.z);
      m.group.lookAt(this.playerX, m.group.position.y, this.playerZ);

      m.attackCooldown -= dt * this.config.enemyAggression;
      if (m.attackCooldown <= 0) {
        m.attackCooldown = this.stage === 'ultron' ? 2.6 : 2.1;
        const pdx = this.playerX - m.x;
        const pdz = this.playerZ - m.z;
        const pd = Math.max(0.01, Math.hypot(pdx, pdz));
        if (this.stage === 'thanos' && pd < 2.9) {
          this.damagePlayer(14);
        } else {
          this.spawnProjectile(m.x, 1.15, m.z, (pdx / pd) * 14, (pdz / pd) * 14, 0.4, 12, 1.6, 'enemy', this.stage === 'ultron' ? 0xf97316 : 0x38bdf8, false, false);
        }
      }
    }
  }

  private updateIllusions(dt: number): void {
    for (let i = this.illusions.length - 1; i >= 0; i--) {
      const il = this.illusions[i];
      il.life -= dt;
      if (il.life <= 0) {
        this.scene.remove(il.model.root);
        disposeCharacter(il.model);
        this.illusions.splice(i, 1);
        continue;
      }
      il.model.root.rotation.y = Math.atan2(this.playerX - il.x, this.playerZ - il.z);
      this.animateCharacterIdle(il.model, this.simTime + i * 2, 0.9);
      il.attackCooldown -= dt;
      if (il.attackCooldown <= 0) {
        il.attackCooldown = 3.2;
        const dx = this.playerX - il.x;
        const dz = this.playerZ - il.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        this.spawnProjectile(il.x, 1.4, il.z, (dx / d) * 12, (dz / d) * 12, 0.42, 8, 1.5, 'enemy', 0x34d399, false, false);
      }
    }
  }

  private updateDoomSystems(dt: number): void {
    // Animate active coop nodes
    for (const n of this.coopNodes) {
      if (!n.active) continue;
      n.crystal.rotation.y += dt * 1.8;
      n.crystal.position.y = 2.65 + Math.sin(this.simTime * 3 + n.x) * 0.16;
      n.ring.rotation.z += dt * 0.55;
    }

    // Dual Resonance timer & pylon regeneration
    if (this.resonanceActive) {
      this.resonanceRemaining -= dt;
      if (this.resonanceRemaining <= 0) {
        this.resonanceActive = false;
        this.resonanceRemaining = 0;
        this.resonanceMeter = 0;
        if (this.config.novelty.dualResonanceEnabled && this.bossHp > 0) {
          this.bossShieldActive = true;
          this.nodeRespawnTimer = 1.2;
          this.showBanner('Multiverse armor reformed — break pylons again!', 'warn', 2.4);
        }
      }
    } else if (this.activeNodeCount() === 0 && this.config.novelty.dualResonanceEnabled) {
      this.nodeRespawnTimer -= dt;
      if (this.nodeRespawnTimer <= 0 && !this.bossShieldActive) {
        this.coopNodes.forEach((n) => {
          n.active = true;
          n.destabilized = false;
          n.hp = n.maxHp;
          n.crystal.visible = true;
          n.ring.visible = true;
          n.material.emissiveIntensity = 2.2;
        });
      }
    }

    // Adaptive Doom system (uses real player Combat Memory!)
    if (this.config.novelty.adaptiveDoomEnabled) {
      if (this.doomAdaptationRemaining > 0) {
        this.doomAdaptationRemaining -= dt;
        if (this.doomAdaptationRemaining <= 0) this.doomAdaptation = 'none';
      }
      this.doomAdaptTimer -= dt * Math.max(0.4, this.config.adaptationStrength);
      if (this.doomAdaptTimer <= 0) {
        this.doomAdaptTimer = 11.5;
        const p = buildCombatProfile(this.telemetry);
        let next: AdaptationType = 'area_denial';
        if (p.rangedRatio > 0.58) next = 'projectile_ward';
        else if (p.dodgeFrequency > 1.8) next = 'dodge_trap';
        else if (p.specialUsageRate > 0.8) next = 'ability_disrupt';
        this.doomAdaptation = next;
        this.doomAdaptationRemaining = 7.5;
        this.doomAdaptationsTriggered += 1;
        this.showBanner(`Doom adapted: ${this.getAdaptationLabel(next)}`, 'warn', 2.4);
      }
    }
  }

  private getAdaptationLabel(a: AdaptationType): string {
    if (a === 'projectile_ward') return 'Projectile Ward';
    if (a === 'area_denial') return 'Area Denial';
    if (a === 'dodge_trap') return 'Dodge-Dir Trap';
    if (a === 'ability_disrupt') return 'Arcane Disrupt';
    return 'Baseline';
  }

  private updateCompanion(dt: number): void {
    if (!this.companionModel || !this.companionHeroId) return;
    const hero = HEROES[this.companionHeroId];

    // Fair downed/revive teamwork rule
    if (this.companionDowned) {
      const distPlayer = Math.hypot(this.playerX - this.companionX, this.playerZ - this.companionZ);
      const rate = distPlayer < 3.5 ? 0.52 : 0.14;
      this.companionReviveProgress = Math.min(1, this.companionReviveProgress + rate * dt);
      this.companionModel.body.rotation.x = 0.85;
      if (this.companionReviveProgress >= 1) {
        this.companionDowned = false;
        this.companionHp = Math.round(this.companionMaxHp * 0.65);
        this.companionModel.body.rotation.x = 0;
        this.audio.companionArrival();
        this.showBanner(`${hero.name} is back online!`, 'coop', 2.0);
      }
      return;
    }

    this.companionResource = Math.min(100, this.companionResource + 14 * dt);
    if (this.companionAttackCd > 0) this.companionAttackCd -= dt;
    if (this.companionSpecialCd > 0) this.companionSpecialCd -= dt;
    if (this.companionCoopCd > 0) this.companionCoopCd -= dt;
    if (this.companionDodgeCd > 0) this.companionDodgeCd -= dt;

    // Nearest active node
    let nearestNode: CoopNodeEntity | null = null;
    let nearestNodeDist = 999;
    for (const n of this.coopNodes) {
      if (!n.active) continue;
      const d = Math.hypot(n.x - this.companionX, n.z - this.companionZ);
      if (d < nearestNodeDist) {
        nearestNodeDist = d;
        nearestNode = n;
      }
    }

    const hazardUnder = this.hazards.some(
      (h) => !h.detonated && Math.hypot(h.x - this.companionX, h.z - this.companionZ) < h.radius + 1.0
    );

    // Run real Utility-Based AI decision engine on configurable interval
    this.aiDecisionTimer -= dt;
    if (this.aiDecisionTimer <= 0 || !this.aiSnapshot) {
      this.aiDecisionTimer = this.config.aiDecisionInterval;
      const profile = buildCombatProfile(this.telemetry);
      this.aiSnapshot = evaluateCompanionAI({
        companionHeroId: this.companionHeroId,
        companionName: hero.name,
        companionHpRatio: this.companionHp / Math.max(1, this.companionMaxHp),
        companionResourceRatio: this.companionResource / 100,
        companionDowned: this.companionDowned,
        playerHpRatio: this.playerHp / Math.max(1, this.playerMaxHp),
        playerDistanceToBoss: Math.hypot(this.playerX - this.bossX, this.playerZ - this.bossZ),
        companionDistanceToBoss: Math.hypot(this.companionX - this.bossX, this.companionZ - this.bossZ),
        companionDistanceToPlayer: Math.hypot(this.companionX - this.playerX, this.companionZ - this.playerZ),
        bossHpRatio: this.bossHp / Math.max(1, this.bossMaxHp),
        bossShieldActive: this.bossShieldActive,
        bossTelegraphing: this.bossTelegraphTimer > 0,
        bossTelegraphTargetsCompanion: this.bossTelegraphTarget === 'companion' && this.bossTelegraphTimer > 0,
        bossTelegraphTargetsPlayer: this.bossTelegraphTarget === 'player' && this.bossTelegraphTimer > 0,
        hazardUnderCompanion: hazardUnder,
        activeNodeCount: this.activeNodeCount(),
        nearestNodeDistance: nearestNodeDist,
        resonanceActive: this.resonanceActive,
        coopCooldownReady: this.companionCoopCd <= 0,
        specialCooldownReady: this.companionSpecialCd <= 0,
        dodgeCooldownReady: this.companionDodgeCd <= 0,
        role: profile.recommendedRole,
        profile,
        combatMemoryEnabled: this.config.novelty.combatMemoryEnabled,
        dualResonanceEnabled: this.config.novelty.dualResonanceEnabled,
      });
    }

    const decision = this.aiSnapshot.decision;
    let moveX = 0;
    let moveZ = 0;
    let faceX = this.bossX;
    let faceZ = this.bossZ;

    if (this.companionDodgeTimer > 0) {
      this.companionDodgeTimer -= dt;
      moveX = this.companionDodgeVx;
      moveZ = this.companionDodgeVz;
    } else if (decision === 'dodge' && this.companionDodgeCd <= 0) {
      const a = Math.atan2(this.companionZ - this.bossZ, this.companionX - this.bossX) + Math.PI * 0.5;
      this.companionDodgeVx = Math.cos(a) * 16;
      this.companionDodgeVz = Math.sin(a) * 16;
      this.companionDodgeTimer = 0.25;
      this.companionDodgeCd = 2.2;
    } else if (decision === 'targetNode' && nearestNode) {
      faceX = nearestNode.x;
      faceZ = nearestNode.z;
      const d = Math.hypot(nearestNode.x - this.companionX, nearestNode.z - this.companionZ);
      if (d > 4.2) {
        moveX = ((nearestNode.x - this.companionX) / d) * hero.moveSpeed * 0.96;
        moveZ = ((nearestNode.z - this.companionZ) / d) * hero.moveSpeed * 0.96;
      }
      if (d < 8.5 && this.companionAttackCd <= 0) {
        this.companionAttackCd = 0.72;
        this.damageCoopNode(nearestNode, 42, 'companion');
        _v1.set(this.companionX, 1.4, this.companionZ);
        _v2.set(nearestNode.x, 2.2, nearestNode.z);
        this.vfx.spawnBeam(_v1, _v2, 0x38bdf8, 0.24, 0.16);
      }
    } else if (decision === 'initiateCoop' && this.companionCoopCd <= 0) {
      this.companionCoopCd = 8.0;
      this.activateDualResonance(`${hero.name} opened Dual Resonance!`);
      _v1.set(this.companionX, 1.35, this.companionZ);
      _v2.set(this.bossX, 1.8, this.bossZ);
      this.vfx.spawnBeam(_v1, _v2, 0xfacc15, 0.48, 0.35);
      this.damageBoss(65, 'companion', true, true);
    } else if (decision === 'protectPlayer') {
      const mx = this.playerX * 0.6 + this.bossX * 0.4;
      const mz = this.playerZ * 0.6 + this.bossZ * 0.4;
      const d = Math.hypot(mx - this.companionX, mz - this.companionZ);
      if (d > 1.2) {
        moveX = ((mx - this.companionX) / d) * hero.moveSpeed;
        moveZ = ((mz - this.companionZ) / d) * hero.moveSpeed;
      }
      this.telemetry.companionBlocksOrSaves += 0.02;
    } else if (decision === 'retreat') {
      const d = Math.max(0.01, Math.hypot(this.companionX - this.bossX, this.companionZ - this.bossZ));
      moveX = ((this.companionX - this.bossX) / d) * hero.moveSpeed * 0.9;
      moveZ = ((this.companionZ - this.bossZ) / d) * hero.moveSpeed * 0.9;
    } else {
      // Attack / exploitOpening / distractBoss / reposition
      const desiredR = decision === 'distractBoss' ? 4.4 : 7.5;
      const dx = this.bossX - this.companionX;
      const dz = this.bossZ - this.companionZ;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      if (d > desiredR + 0.8) {
        moveX = (dx / d) * hero.moveSpeed * 0.9;
        moveZ = (dz / d) * hero.moveSpeed * 0.9;
      } else if (d < desiredR - 1.2) {
        moveX = -(dx / d) * hero.moveSpeed * 0.7;
        moveZ = -(dz / d) * hero.moveSpeed * 0.7;
      } else {
        // Flank perpendicular to player angle
        moveX = (-dz / d) * 3.6;
        moveZ = (dx / d) * 3.6;
      }

      if (this.companionAttackCd <= 0 && d < 14) {
        this.companionAttackCd = decision === 'exploitOpening' ? 0.52 : 0.88;
        const dmg = decision === 'exploitOpening' ? 44 : 26;
        this.damageBoss(dmg, 'companion', decision === 'exploitOpening', decision === 'exploitOpening');
        _v1.set(this.companionX, this.companionHeroId === 'vision' ? 1.92 : 1.35, this.companionZ);
        _v2.set(this.bossX, 1.7, this.bossZ);
        const beamCol =
          this.companionHeroId === 'vision'
            ? 0xfacc15
            : this.companionHeroId === 'thor'
              ? 0x38bdf8
              : 0x60a5fa;
        this.vfx.spawnBeam(_v1, _v2, beamCol, 0.25, 0.16);
      }
    }

    this.companionX += moveX * dt;
    this.companionZ += moveZ * dt;
    const c = this.clampToArena(this.companionX, this.companionZ, ARENA_RADIUS - 1.1);
    this.companionX = c.x;
    this.companionZ = c.z;
    this.companionYaw = Math.atan2(faceX - this.companionX, faceZ - this.companionZ);
    const moving = Math.hypot(moveX, moveZ) > 0.5;
    if (moving) this.companionWalkCycle += dt * 10;

    this.companionModel.root.position.set(this.companionX, 0, this.companionZ);
    this.companionModel.root.rotation.y = this.companionYaw;
    this.animateCharacterCombat(
      this.companionModel,
      moving,
      this.companionWalkCycle,
      this.companionAttackCd > 0.5 ? 0.2 : 0,
      decision === 'defend',
      this.companionDodgeTimer > 0,
      dt,
      {
        attackDuration: 0.28,
        comboStep: 1,
        actionKind: 'primary',
        slotId: this.companionHeroId ?? undefined,
      }
    );
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p) continue;
      p.life -= dt;

      // Boomerang weapon physics (Captain America shield & Thor/King Thor Stormbreaker!)
      if (p.isBoomerang && p.owner === 'player') {
        if (p.returning || p.life < 1.35 || Math.hypot(p.x, p.z) > ARENA_RADIUS - 0.5) {
          p.returning = true;
          const rx = this.playerX - p.x;
          const rz = this.playerZ - p.z;
          const rd = Math.max(0.01, Math.hypot(rx, rz));
          const retSpeed = 28;
          p.vx = (rx / rd) * retSpeed;
          p.vz = (rz / rd) * retSpeed;
        }
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.mesh.position.set(p.x, p.y, p.z);
        if (p.boomerangKind === 'shield') {
          p.mesh.rotation.z += dt * 24;
        } else {
          p.mesh.rotation.x += dt * 22;
        }
        if (Math.random() < 0.45) {
          this.vfx.spawnBurst(p.x, p.y, p.z, p.color, 1, 2.2, 0.28, -0.5);
        }

        if (!p.hasHitBoss && Math.hypot(p.x - this.bossX, p.z - this.bossZ) <= p.radius + BOSS_HIT_RADIUS) {
          p.hasHitBoss = true;
          this.damageBoss(p.damage, 'player', true, false);
          if (this.projectiles[i] !== p) return;
          this.vfx.spawnShockwave(p.x, p.z, p.color, 0.45, 3.6, 0.35);
          this.vfx.spawnBurst(p.x, p.y, p.z, p.color, 14, 8, 0.65, 6);
          this.audio.shieldImpact();
          p.returning = true;
        }

        // Catch back in hand!
        if (p.returning && Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 1.35) {
          this.restoreHeldWeaponVisibility();
          this.vfx.spawnBurst(this.playerX, 1.35, this.playerZ, p.color, 8, 4.5, 0.45, 2);
          this.audio.lightHit();
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.life <= -1.0) {
          this.restoreHeldWeaponVisibility();
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      if (p.isRicochet) p.mesh.rotation.y += dt * 14;

      let remove = p.life <= 0 || Math.hypot(p.x, p.z) > ARENA_RADIUS + 2.5;

      if (!remove && p.owner === 'player') {
        if (Math.hypot(p.x - this.bossX, p.z - this.bossZ) <= p.radius + BOSS_HIT_RADIUS) {
          this.damageBoss(p.damage, 'player', p.isSpecial, p.isCoop);
          if (this.projectiles[i] !== p) return;
          if (p.isRicochet && (p.bouncesLeft ?? 0) > 0 && this.minions.length > 0) {
            const target = this.minions[0];
            const dx = target.x - p.x;
            const dz = target.z - p.z;
            const d = Math.max(0.01, Math.hypot(dx, dz));
            p.vx = (dx / d) * 24;
            p.vz = (dz / d) * 24;
            p.bouncesLeft = (p.bouncesLeft ?? 1) - 1;
          } else {
            remove = true;
          }
        }
        if (!remove) {
          for (let j = this.illusions.length - 1; j >= 0; j--) {
            if (Math.hypot(p.x - this.illusions[j].x, p.z - this.illusions[j].z) <= p.radius + 1.0) {
              this.destroyIllusion(j);
              remove = true;
              break;
            }
          }
        }
        if (!remove) {
          for (let j = this.minions.length - 1; j >= 0; j--) {
            if (Math.hypot(p.x - this.minions[j].x, p.z - this.minions[j].z) <= p.radius + MINION_HIT_RADIUS) {
              this.damageMinion(j, p.damage, 'player', p.isSpecial);
              remove = true;
              break;
            }
          }
        }
        if (!remove) {
          for (const n of this.coopNodes) {
            if (n.active && Math.hypot(p.x - n.x, p.z - n.z) <= p.radius + 1.2) {
              this.damageCoopNode(n, p.damage, 'player');
              if (this.projectiles[i] !== p) return;
              remove = true;
              break;
            }
          }
        }
      } else if (!remove && p.owner === 'enemy') {
        if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) <= p.radius + PLAYER_HIT_RADIUS) {
          this.damagePlayer(p.damage);
          if (this.projectiles[i] !== p) return;
          remove = true;
        } else if (
          this.companionModel &&
          !this.companionDowned &&
          Math.hypot(p.x - this.companionX, p.z - this.companionZ) <= p.radius + COMPANION_HIT_RADIUS
        ) {
          this.damageCompanion(p.damage);
          if (this.projectiles[i] !== p) return;
          remove = true;
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        if (p.ownsMaterial !== false && (p.mesh as THREE.Mesh).material) {
          const mat = (p.mesh as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (!h) continue;
      h.elapsed += dt;
      const mat = h.mesh.material as THREE.MeshBasicMaterial;

      if (!h.detonated) {
        const prog = Math.min(1, h.elapsed / h.windup);
        mat.opacity = 0.22 + prog * 0.52;
        if (h.type === 'ring') {
          h.mesh.scale.setScalar(0.8 + prog * h.radius);
        }
        if (h.elapsed >= h.windup) {
          h.detonated = true;
          this.vfx.spawnShockwave(h.x, h.z, h.color, 0.8, h.radius, 0.35);
          this.audio.heavyHit();

          const checkHit = (tx: number, tz: number): boolean => {
            const d = Math.hypot(tx - h.x, tz - h.z);
            return h.type === 'ring' ? d >= h.radius * 0.58 && d <= h.radius + 0.8 : d <= h.radius;
          };
          if (h.targetTag !== 'companion' && checkHit(this.playerX, this.playerZ)) {
            this.damagePlayer(h.damage);
            if (this.hazards[i] !== h) return;
          }
          if (h.targetTag !== 'player' && this.companionModel && checkHit(this.companionX, this.companionZ)) {
            this.damageCompanion(h.damage);
            if (this.hazards[i] !== h) return;
          }
        }
      } else {
        h.linger -= dt;
        mat.opacity = Math.max(0, (h.linger / 2.4) * 0.35);
      }

      if (h.detonated && h.linger <= 0) {
        this.scene.remove(h.mesh);
        mat.dispose();
        this.hazards.splice(i, 1);
      }
    }
  }

  private animateCharacterIdle(
    char: ArticulatedCharacter,
    t: number,
    amp = 1,
    isBoss = false,
    slotId?: string
  ): void {
    if (char.isCustom) {
      if (char.mixer) char.mixer.update(0.016);
      updateProceduralCharacterPose(
        char.proceduralRig,
        char.body,
        {
          time: t,
          moving: false,
          cycle: 0,
          attackTimer: 0,
          attackDuration: 0.3,
          comboStep: 0,
          actionKind: 'none',
          blocking: false,
          dodging: false,
          isBoss,
          slotId,
          inArena: false,
        },
        Boolean(char.hasRealEmbeddedAnim),
        0.016
      );
      if (char.auraRing) char.auraRing.rotation.z += 0.008;
      return;
    }
    char.body.position.y = (char.body.position.y > 1.2 ? char.body.position.y : 0.95) * 0.92 + (0.95 + Math.sin(t * 2.4) * 0.03 * amp) * 0.08;
    char.leftArm.rotation.x = Math.sin(t * 2.0) * 0.08 * amp;
    char.rightArm.rotation.x = -Math.sin(t * 2.0) * 0.08 * amp;
    if (char.cape) char.cape.rotation.x = 0.14 + Math.sin(t * 3.1) * 0.08 * amp;
  }

  private animateCharacterCombat(
    char: ArticulatedCharacter,
    moving: boolean,
    cycle: number,
    attackTimer: number,
    blocking: boolean,
    dodging: boolean,
    dt: number,
    meta?: {
      attackDuration: number;
      comboStep: number;
      actionKind: ProceduralActionKind;
      isBoss?: boolean;
      slotId?: string;
    }
  ): void {
    if (char.isCustom) {
      if (char.mixer) {
        char.mixer.timeScale = dodging ? 1.8 : moving ? 1.25 : 0.85;
        char.mixer.update(dt);
      }
      const inferredKind =
        meta?.actionKind ??
        (dodging ? 'dodge' : blocking ? 'block' : attackTimer > 0 ? 'telegraph' : 'none');
      updateProceduralCharacterPose(
        char.proceduralRig,
        char.body,
        {
          time: this.simTime,
          moving,
          cycle,
          attackTimer,
          attackDuration: meta?.attackDuration ?? 0.45,
          comboStep: meta?.comboStep ?? 1,
          actionKind: inferredKind,
          blocking,
          dodging,
          isBoss: meta?.isBoss ?? false,
          slotId: meta?.slotId,
          inArena: true,
        },
        Boolean(char.hasRealEmbeddedAnim),
        dt
      );
      if (char.auraRing) char.auraRing.rotation.z += dt * 0.5;
      this.updateHitFlash(char, dt);
      return;
    }
    const legSwing = moving ? Math.sin(cycle) * 0.58 : 0;
    char.leftLeg.rotation.x = legSwing;
    char.rightLeg.rotation.x = -legSwing;
    if (dodging) {
      char.body.rotation.x = 0.52;
    } else {
      char.body.rotation.x = THREE.MathUtils.damp(char.body.rotation.x, 0, 12, dt);
    }
    if (blocking) {
      char.leftArm.rotation.x = -1.2;
      char.leftArm.rotation.z = 0.4;
    } else if (attackTimer > 0) {
      char.rightArm.rotation.x = -1.35 + Math.sin(attackTimer * 20) * 0.35;
      char.leftArm.rotation.z = THREE.MathUtils.damp(char.leftArm.rotation.z, 0, 10, dt);
    } else {
      char.rightArm.rotation.x = moving ? -legSwing * 0.7 : 0;
      char.leftArm.rotation.x = moving ? legSwing * 0.7 : 0;
      char.leftArm.rotation.z = 0;
    }
    if (char.cape) {
      char.cape.rotation.x = 0.16 + (moving ? 0.32 : 0.05) + Math.sin(this.simTime * 5) * 0.09;
    }
    if (char.auraRing) char.auraRing.rotation.z += dt * 0.5;
    this.updateHitFlash(char, dt);
  }

  private updateHitFlash(char: ArticulatedCharacter, dt: number): void {
    // Keep original character textures intact (no white material flash on hit)
    if (char.hitFlashTimer > 0) {
      char.hitFlashTimer = Math.max(0, char.hitFlashTimer - dt);
    }
  }

  private clampToArena(x: number, z: number, maxR: number): { x: number; z: number } {
    const d = Math.hypot(x, z);
    if (d <= maxR) return { x, z };
    return { x: (x / d) * maxR, z: (z / d) * maxR };
  }

  private emitSnapshot(force: boolean): void {
    if (!force && this.disposed) return;
    const hero = HEROES[this.selectedHero];
    const villain = VILLAINS[this.stage];
    const profile = buildCombatProfile(this.telemetry);
    const compActive = isCompanionAllowed(this.stage) && this.companionModel !== null && this.companionHeroId !== null;
    const compName = compActive && this.companionHeroId ? HEROES[this.companionHeroId].name : '';

    const abilities = (['primary', 'secondary', 'dodge', 'special', 'coop'] as const).map((k) => {
      const s = hero.abilities[k];
      const dur = s.cooldown * this.config.cooldownMult;
      const rem = this.cooldowns[k];
      return {
        key: s.key,
        name: s.name,
        remaining: Number(rem.toFixed(1)),
        duration: Number(dur.toFixed(2)),
        ready: rem <= 0.05,
        affordable: this.playerResource >= s.resourceCost,
        cost: s.resourceCost,
      };
    });

    const tutorialText = !this.hasMovedTutorial
      ? 'Move with WASD to dodge incoming attacks'
      : !this.hasAttackedTutorial
        ? 'Aim with mouse · Left-click to attack · Q for special'
        : !this.hasDodgedTutorial
          ? 'Press Space to dodge through shockwaves'
          : '';

    const snap: GameUISnapshot = {
      phase: this.phase,
      stage: this.stage,
      stageIndex: STAGE_ORDER.indexOf(this.stage),
      selectedHero: this.selectedHero,
      heroName: hero.name,
      playerHp: Math.round(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      playerResource: Math.round(this.playerResource),
      playerMaxResource: this.playerMaxResource,
      playerResourceName: hero.resourceName,
      playerBlocking: this.playerBlocking,
      abilities,
      bossName:
        this.activeSpecialBoss === 'gojira'
          ? 'Godzilla'
          : this.activeSpecialBoss === 'hela'
            ? 'Hela'
            : this.activeSpecialBoss === 'surtur'
              ? 'Surtur'
              : villain.name,
      bossTitle:
        this.activeSpecialBoss === 'gojira'
          ? 'King of the Monsters'
          : this.activeSpecialBoss === 'hela'
            ? 'Goddess of Death'
            : this.activeSpecialBoss === 'surtur'
              ? 'Doom of Asgard'
              : villain.title,
      bossHp: Math.round(this.bossHp),
      bossMaxHp: this.bossMaxHp,
      bossShieldActive: this.bossShieldActive,
      bossShieldHp: Math.round(this.bossShieldHp),
      bossShieldMaxHp: this.bossShieldMaxHp,
      bossAccentHex:
        this.activeSpecialBoss === 'gojira'
          ? '#38bdf8'
          : this.activeSpecialBoss === 'hela'
            ? '#10b981'
            : this.activeSpecialBoss === 'surtur'
              ? '#f97316'
              : villain.accentHex,
      minionsRemaining: this.minions.length,
      matchElapsed: Number(this.matchElapsed.toFixed(1)),
      matchRemaining: Number(Math.max(0, this.config.maxMatchDuration - this.matchElapsed).toFixed(1)),
      matchMaxDuration: this.config.maxMatchDuration,
      introTitle:
        this.activeSpecialBoss === 'gojira'
          ? 'Thor vs. Godzilla'
          : this.activeSpecialBoss === 'hela'
            ? 'Ragnarok: Hela'
            : this.activeSpecialBoss === 'surtur'
              ? 'Ragnarok: Surtur'
              : villain.slideTitle,
      introSubtitle:
        this.activeSpecialBoss === 'gojira'
          ? 'Storm-Flooded Rift'
          : this.activeSpecialBoss
            ? 'Asgard in Flames'
            : villain.arenaName,
      introHint:
        this.activeSpecialBoss === 'gojira'
          ? 'Dodge Atomic Breath beams. Thor awakens King Thor at 50% HP.'
          : this.activeSpecialBoss
            ? 'Push Hela past 35% HP to trigger Surtur destroying Asgard.'
            : villain.mechanicHint,
      introDescription: this.activeSpecialBoss ? villain.introLine : villain.slideDescription,
      introTagline: this.activeSpecialBoss ? '' : villain.slideTagline,
      introImageUrl: this.activeSpecialBoss ? '' : villain.slideImageUrl,
      introProgress:
        this.phase === 'fracture'
          ? THREE.MathUtils.clamp(1 - this.fractureTimer / Math.max(0.1, this.introDuration), 0, 1)
          : this.phase === 'intro'
            ? THREE.MathUtils.clamp(1 - this.introTimer / Math.max(0.1, this.introDuration), 0, 1)
            : 1,
      defeatedProgress:
        this.phase === 'defeated'
          ? THREE.MathUtils.clamp(1 - this.defeatedTimer / 3.0, 0, 1)
          : 0,
      tutorialText,
      tutorialVisible: this.stage === 'loki' && this.phase === 'playing' && tutorialText.length > 0 && this.matchElapsed < 22,
      companionActive: compActive,
      companionName: compName,
      companionHeroId: compActive ? this.companionHeroId : null,
      companionHp: Math.round(this.companionHp),
      companionMaxHp: this.companionMaxHp,
      companionDowned: this.companionDowned,
      companionReviveProgress: Number(this.companionReviveProgress.toFixed(2)),
      companionDecision: this.aiSnapshot?.decision ?? 'attack',
      companionSignal: this.aiSnapshot?.reason ?? '',
      resonanceActive: this.resonanceActive,
      resonanceRemaining: Number(this.resonanceRemaining.toFixed(1)),
      resonanceDuration: this.config.coopWindowDuration,
      resonanceMeter: Number(this.resonanceMeter.toFixed(2)),
      resonanceCount: this.coopStrikesLanded,
      resonancePrompt:
        this.stage === 'doom'
          ? this.resonanceActive
            ? 'Dual Resonance active — strike Doom now (E / Q)'
            : this.activeNodeCount() > 0
              ? `Break ${this.activeNodeCount()} green pylon(s) with ${compName}`
              : 'Press E to trigger Dual Resonance'
          : '',
      doomAdaptation: this.doomAdaptation,
      doomAdaptationLabel: this.getAdaptationLabel(this.doomAdaptation),
      doomAdaptationRemaining: Number(this.doomAdaptationRemaining.toFixed(1)),
      doomSoloBlockedFlash: this.bossSoloBlockedFlash > 0,
      coopNodes: this.coopNodes.map((n) => ({
        id: n.id,
        active: n.active,
        hp: Math.max(0, Math.round(n.hp)),
        maxHp: n.maxHp,
        destabilized: n.destabilized,
      })),
      bannerText: this.bannerTimer > 0 ? this.bannerText : '',
      bannerTone: this.bannerTone,
      muted: this.audio.isMuted(),
      volume: this.audio.getVolume(),
      graphicsQuality: this.config.graphicsQuality,
      aiSnapshot: this.aiSnapshot,
      combatProfile: profile,
      config: cloneConfig(this.config),
      specialEvent: this.specialEvent,
      activeSpecialBoss: this.activeSpecialBoss,
      bossTransformed: this.bossTransformed,
      heroTransformed: this.heroTransformed,
      practiceTargetSlot: this.practiceTargetSlot,
      practiceAutoSpar: this.practiceAutoSpar,
      practiceHeroVariant: this.practiceHeroVariant,
      practiceComboView: this.practiceComboView,
      comboCount: this.comboCount,
      comboStep: this.playerComboStep,
      comboDamage: Math.round(this.comboDamage),
      comboHistory: this.comboHistory,
      viewerTargetSlot: this.viewerTargetSlot,
      viewerTargetVariant: this.viewerTargetVariant,
      customModelSlots: Object.keys(this.customAssets) as CharacterSlotId[],
      customAltSlots: Object.keys(this.customAltAssets) as CharacterSlotId[],
      customModel: (() => {
        const asset =
          this.viewerTargetVariant === 'alt'
            ? this.customAltAssets[this.viewerTargetSlot] ?? null
            : this.customAssets[this.viewerTargetSlot] ?? null;
        if (!asset) return null;
        return {
          slotId: asset.slotId,
          variant: asset.variant,
          kind: asset.kind,
          displayName: getSlotDisplayName(asset.slotId),
          fileName: asset.fileName,
          animations: asset.animations.map((c, i) => c.name || `Clip ${i + 1}`),
          activeClipIndex: this.viewerActiveClipIndex,
          animationPlaying: this.viewerPlaying,
          meshCount: asset.meshCount,
          triangleCount: asset.triangleCount,
          appliedInGame: true,
        };
      })(),
      customModelLoading: this.customModelLoading,
      customModelError: this.customModelError,
      viewerAutoRotate: this.viewerAutoRotate,
      showcaseHeroesLoaded: (['ironman', 'captain', 'thor'] as const).filter(
        (id) => Boolean(this.customAssets[id])
      ).length,
      showcaseHeroesTotal: 3,
      summary: this.summary,
    };
    this.onSnapshot(snap);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.clearCombatEntities();
    this.clearViewerModel();
    this.orbitControls.dispose();
    Object.values(this.customAssets).forEach((asset) => {
      if (asset) disposeGLBAsset(asset);
    });
    Object.values(this.customAltAssets).forEach((asset) => {
      if (asset) disposeGLBAsset(asset);
    });
    this.customAssets = {};
    this.customAltAssets = {};
    this.weaponTemplates = { shield: null, stormbreaker: null };
    HERO_LIST.forEach((id) => {
      const m = this.showcaseHeroes[id];
      if (m) disposeCharacter(m);
    });
    if (this.currentArena) disposeArena(this.currentArena);
    this.vfx.dispose();
    disposeTextures(this.textures);
    this.sharedProjGeo.dispose();
    this.sharedHazardGeo.dispose();
    this.sharedRingGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
