import * as THREE from 'three';
import { buildAvengersCompoundArena } from './arenas3d/buildArena';
import { buildCosmicFractureArena } from './arenas3d/buildCosmicArena';
import { buildCastleDoomArena } from './arenas3d/buildDoomArena';
import { buildHeroSelectionHangar } from './arenas3d/buildHangarArena';
import { buildTowerSiegeArena } from './arenas3d/buildTowerSiegeArena';
import { buildUltronCitadelArena } from './arenas3d/buildUltronArena';
import { createStormyDoomSkyTexture } from './arenas3d/doomPalaceTextures';
import { createCosmicSkyTexture } from './arenas3d/extraArenaTextures';
import { createHangarSunsetSkyTexture } from './arenas3d/hangarTextures';
import { createSunsetSkyTexture } from './arenas3d/textures';
import { createSiegeSunsetSkyTexture } from './arenas3d/towerSiegeTextures';
import { ARENA_RADIUS } from './config';
import { ArenaTextureSet } from './textures';
import { StageId } from './types';

export type ArenaTheme = StageId | 'siege' | 'hangar';

export interface BuiltArena {
  theme: ArenaTheme;
  isDetailed3D: boolean;
  group: THREE.Group;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  exposure: number;
  keyColor: number;
  keyIntensity: number;
  keyPosition: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  effectMult: number;
  ringEmissive: number;
  animatedProps: { obj: THREE.Object3D; speed: number; type: 'spin' | 'bob' | 'rift' }[];
  update?: (elapsed: number, delta: number, effectMult: number, ringMult: number) => void;
  dispose?: () => void;
}

/**
 * Exact scale factor expanding the imported 9.85-radius circular combat deck
 * to fit Avengers Rush's wide ARENA_RADIUS (19.5) playable circumference flush at y = 0.
 */
const COMBAT_ARENA_SCALE = 2.02;

function attachSkyDome(
  parent: THREE.Group,
  tex: THREE.CanvasTexture,
  rotationY: number,
  radius = 340,
  tint = 0xffffff
): { dispose: () => void } {
  const geo = new THREE.SphereGeometry(radius, 32, 24);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: tint,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = rotationY;
  mesh.renderOrder = -10;
  parent.add(mesh);
  return {
    dispose: () => {
      tex.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}

function addArenaBoundaryRing(parent: THREE.Group, colorHex: number): { dispose: () => void } {
  const geo = new THREE.RingGeometry(ARENA_RADIUS - 0.14, ARENA_RADIUS + 0.28, 72);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.position.y = 0.03;
  ring.renderOrder = 2;
  parent.add(ring);
  return {
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function buildArena(
  theme: ArenaTheme,
  textures: ArenaTextureSet,
  options?: { maxAnisotropy?: number; useLegacy?: boolean }
): BuiltArena {
  const maxAnisotropy = options?.maxAnisotropy ?? 4;
  const useLegacy = options?.useLegacy ?? false;

  if (!useLegacy && theme === 'siege') {
    const group = new THREE.Group();
    const built = buildTowerSiegeArena(maxAnisotropy);
    group.add(built.group);
    const sky = attachSkyDome(group, createSiegeSunsetSkyTexture(), Math.PI * 0.3, 340);
    return {
      theme,
      isDetailed3D: true,
      group,
      skyColor: 0x453b4a,
      fogColor: 0x453b4a,
      fogDensity: 0.0068,
      exposure: 1.18,
      keyColor: 0xffba75,
      keyIntensity: 2.95,
      keyPosition: [18, 14, -26],
      hemiSky: 0x8e88b0,
      hemiGround: 0x4a3126,
      hemiIntensity: 1.12,
      rimColor: 0x6ec6ff,
      rimIntensity: 1.45,
      effectMult: 1.0,
      ringEmissive: 2.3,
      animatedProps: [],
      update: (elapsed, delta, effectMult, ringMult) =>
        built.update(elapsed, delta, effectMult, ringMult),
      dispose: () => {
        built.dispose();
        sky.dispose();
      },
    };
  }

  if (!useLegacy && theme === 'hangar') {
    const group = new THREE.Group();
    const built = buildHeroSelectionHangar(maxAnisotropy);
    group.add(built.group);
    const sky = attachSkyDome(group, createHangarSunsetSkyTexture(), Math.PI * 0.49, 260);
    return {
      theme,
      isDetailed3D: true,
      group,
      skyColor: 0x202636,
      fogColor: 0x202636,
      fogDensity: 0.0072,
      exposure: 1.18,
      keyColor: 0xffba78,
      keyIntensity: 2.6,
      keyPosition: [10, 10, -24],
      hemiSky: 0x7cb0e0,
      hemiGround: 0x3b2c26,
      hemiIntensity: 1.05,
      rimColor: 0x76d6ff,
      rimIntensity: 1.5,
      effectMult: 1.0,
      ringEmissive: 2.0,
      animatedProps: [],
      update: (elapsed, delta, effectMult, ringMult) =>
        built.update(elapsed, delta, effectMult, ringMult),
      dispose: () => {
        built.dispose();
        sky.dispose();
      },
    };
  }

  if (!useLegacy && theme === 'loki') {
    const group = new THREE.Group();
    const built = buildAvengersCompoundArena(maxAnisotropy);
    built.group.scale.setScalar(COMBAT_ARENA_SCALE);
    group.add(built.group);
    const sky = attachSkyDome(group, createSunsetSkyTexture(), Math.PI * 0.16, 420);
    const rim = addArenaBoundaryRing(group, 0x10b981);
    return {
      theme,
      isDetailed3D: true,
      group,
      skyColor: 0x4b4242,
      fogColor: 0x4b4242,
      fogDensity: 0.0062,
      exposure: 1.12,
      keyColor: 0xffb36b,
      keyIntensity: 2.95,
      keyPosition: [22, 16, -24],
      hemiSky: 0x7c8ea8,
      hemiGround: 0x4e3526,
      hemiIntensity: 1.05,
      rimColor: 0xffc785,
      rimIntensity: 1.35,
      effectMult: 1.0,
      ringEmissive: 1.9,
      animatedProps: [],
      update: (elapsed, delta, effectMult, ringMult) =>
        built.update(elapsed, delta, effectMult, ringMult),
      dispose: () => {
        built.dispose();
        sky.dispose();
        rim.dispose();
      },
    };
  }

  if (!useLegacy && theme === 'ultron') {
    const group = new THREE.Group();
    const built = buildUltronCitadelArena(maxAnisotropy);
    built.group.scale.setScalar(COMBAT_ARENA_SCALE);
    group.add(built.group);
    const rim = addArenaBoundaryRing(group, 0xef4444);
    return {
      theme,
      isDetailed3D: true,
      group,
      skyColor: 0x101319,
      fogColor: 0x101319,
      fogDensity: 0.0072,
      exposure: 1.15,
      keyColor: 0xd0e2ff,
      keyIntensity: 1.9,
      keyPosition: [14, 18, 10],
      hemiSky: 0x4b6285,
      hemiGround: 0x3b1218,
      hemiIntensity: 0.95,
      rimColor: 0xff3b46,
      rimIntensity: 1.75,
      effectMult: 1.0,
      ringEmissive: 2.2,
      animatedProps: [],
      update: (elapsed, delta, effectMult, ringMult) =>
        built.update(elapsed, delta, effectMult, ringMult),
      dispose: () => {
        built.dispose();
        rim.dispose();
      },
    };
  }

  if (!useLegacy && theme === 'thanos') {
    const group = new THREE.Group();
    const built = buildCosmicFractureArena(maxAnisotropy);
    built.group.scale.setScalar(COMBAT_ARENA_SCALE);
    group.add(built.group);
    const sky = attachSkyDome(group, createCosmicSkyTexture(), Math.PI * 0.04, 420);
    const rim = addArenaBoundaryRing(group, 0xa855f7);
    return {
      theme,
      isDetailed3D: true,
      group,
      skyColor: 0x261538,
      fogColor: 0x261538,
      fogDensity: 0.0046,
      exposure: 1.15,
      keyColor: 0xffd092,
      keyIntensity: 2.6,
      keyPosition: [18, 18, -22],
      hemiSky: 0x9c6ad6,
      hemiGround: 0x452b3f,
      hemiIntensity: 1.12,
      rimColor: 0xdf9cff,
      rimIntensity: 1.55,
      effectMult: 1.0,
      ringEmissive: 2.0,
      animatedProps: [],
      update: (elapsed, delta, effectMult, ringMult) =>
        built.update(elapsed, delta, effectMult, ringMult),
      dispose: () => {
        built.dispose();
        sky.dispose();
        rim.dispose();
      },
    };
  }

  if (!useLegacy && theme === 'doom') {
    const group = new THREE.Group();
    const built = buildCastleDoomArena(maxAnisotropy);
    built.group.scale.setScalar(COMBAT_ARENA_SCALE);
    group.add(built.group);
    const sky = attachSkyDome(group, createStormyDoomSkyTexture(), 0, 420);
    const rim = addArenaBoundaryRing(group, 0x22c55e);
    return {
      theme,
      isDetailed3D: true,
      group,
      skyColor: 0x162d26,
      fogColor: 0x162d26,
      fogDensity: 0.006,
      exposure: 1.16,
      keyColor: 0x9cf0bf,
      keyIntensity: 2.1,
      keyPosition: [18, 22, -26],
      hemiSky: 0x4b8770,
      hemiGround: 0x182b24,
      hemiIntensity: 1.08,
      rimColor: 0x5eff96,
      rimIntensity: 1.45,
      effectMult: 1.0,
      ringEmissive: 2.0,
      animatedProps: [],
      update: (elapsed, delta, effectMult, ringMult) =>
        built.update(elapsed, delta, effectMult, ringMult),
      dispose: () => {
        built.dispose();
        sky.dispose();
        rim.dispose();
      },
    };
  }

  // Legacy arenas preserved for special mini-battles (Godzilla, Hela, Surtur)
  const stage: StageId =
    theme === 'siege' || theme === 'hangar' ? 'loki' : theme;
  return buildLegacyArena(stage, textures);
}

function buildLegacyArena(stage: StageId, textures: ArenaTextureSet): BuiltArena {
  const group = new THREE.Group();
  const animatedProps: BuiltArena['animatedProps'] = [];

  let groundTex = textures.lokiGround;
  let skyColor = 0x162235;
  let fogColor = 0x18253a;
  let fogDensity = 0.015;
  let keyColor = 0xffe4c4;
  let keyIntensity = 2.6;
  let hemiSky = 0x6ea8fe;
  let hemiGround = 0x2c3440;
  let hemiIntensity = 0.95;
  let rimColor = 0x38bdf8;
  let borderAccent = 0x10b981;

  if (stage === 'ultron') {
    groundTex = textures.ultronGround;
    skyColor = 0x1b1d24;
    fogColor = 0x211b1c;
    fogDensity = 0.016;
    keyColor = 0xffcfa3;
    keyIntensity = 2.5;
    hemiSky = 0x94a3b8;
    hemiGround = 0x451a03;
    hemiIntensity = 0.9;
    rimColor = 0xef4444;
    borderAccent = 0xf97316;
  } else if (stage === 'thanos') {
    groundTex = textures.thanosGround;
    skyColor = 0x261a2c;
    fogColor = 0x2b1c2e;
    fogDensity = 0.014;
    keyColor = 0xffc88a;
    keyIntensity = 2.75;
    hemiSky = 0xc084fc;
    hemiGround = 0x4a2a20;
    hemiIntensity = 0.92;
    rimColor = 0xd946ef;
    borderAccent = 0xa855f7;
  } else if (stage === 'doom') {
    groundTex = textures.doomGround;
    skyColor = 0x0b1613;
    fogColor = 0x0f1f1a;
    fogDensity = 0.015;
    keyColor = 0xd6ffe8;
    keyIntensity = 2.35;
    hemiSky = 0x4ade80;
    hemiGround = 0x11181c;
    hemiIntensity = 0.85;
    rimColor = 0x22c55e;
    borderAccent = 0x22c55e;
  }

  const outerGeo = new THREE.PlaneGeometry(240, 240);
  outerGeo.rotateX(-Math.PI / 2);
  const outerMat = new THREE.MeshStandardMaterial({
    color: fogColor,
    roughness: 0.92,
    metalness: 0.1,
  });
  const outer = new THREE.Mesh(outerGeo, outerMat);
  outer.position.y = -0.35;
  outer.receiveShadow = true;
  group.add(outer);

  const floorGeo = new THREE.CylinderGeometry(ARENA_RADIUS + 1.2, ARENA_RADIUS + 2.4, 0.4, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: stage === 'ultron' ? 0.5 : 0.78,
    metalness: stage === 'ultron' ? 0.55 : stage === 'doom' ? 0.35 : 0.15,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  group.add(floor);

  const rimGeo = new THREE.RingGeometry(ARENA_RADIUS - 0.15, ARENA_RADIUS + 0.35, 64);
  rimGeo.rotateX(-Math.PI / 2);
  const rimMat = new THREE.MeshBasicMaterial({
    color: borderAccent,
    transparent: true,
    opacity: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.y = 0.025;
  group.add(rim);

  const centerRingGeo = new THREE.PlaneGeometry(14, 14);
  centerRingGeo.rotateX(-Math.PI / 2);
  const centerRingMat = new THREE.MeshBasicMaterial({
    map: textures.runeRing,
    color: borderAccent,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const centerRing = new THREE.Mesh(centerRingGeo, centerRingMat);
  centerRing.position.y = 0.02;
  group.add(centerRing);

  if (stage === 'loki') {
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x222c3c, roughness: 0.7, metalness: 0.35 });
    const count = 26;
    const inst = new THREE.InstancedMesh(towerGeo, towerMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 32 + Math.random() * 26;
      const h = 12 + Math.random() * 28;
      const w = 4.5 + Math.random() * 5.5;
      dummy.position.set(Math.cos(a) * r, h * 0.5 - 0.5, Math.sin(a) * r);
      dummy.scale.set(w, h, w);
      dummy.rotation.y = a + Math.random() * 0.3;
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.computeBoundingSphere();
    group.add(inst);

    const portalGroup = new THREE.Group();
    portalGroup.position.set(0, 21, -22);
    portalGroup.rotation.x = 0.65;
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.45, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
    );
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.35, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.68 })
    );
    portalGroup.add(outerRing, innerRing);
    group.add(portalGroup);
    animatedProps.push({ obj: outerRing, speed: 0.7, type: 'spin' });
    animatedProps.push({ obj: innerRing, speed: -1.1, type: 'spin' });
  } else if (stage === 'thanos') {
    const rockGeo = new THREE.DodecahedronGeometry(1.4, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x4a3b4f, roughness: 0.85, metalness: 0.15 });
    const count = 22;
    const inst = new THREE.InstancedMesh(rockGeo, rockMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = ARENA_RADIUS + 5 + Math.random() * 14;
      dummy.position.set(Math.cos(a) * r, 1.5 + Math.random() * 9, Math.sin(a) * r);
      const s = 1.0 + Math.random() * 2.2;
      dummy.scale.set(s, s * 1.4, s);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.computeBoundingSphere();
    group.add(inst);
  } else {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.8 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = ARENA_RADIUS + 6.8;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 22, 3.4), steelMat);
      tower.position.set(Math.cos(a) * r, 10.5, Math.sin(a) * r);
      tower.rotation.y = -a;
      group.add(tower);
      const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 18, 0.45), trimMat);
      conduit.position.set(Math.cos(a) * (r - 1.6), 9.5, Math.sin(a) * (r - 1.6));
      group.add(conduit);
    }
  }

  return {
    theme: stage,
    isDetailed3D: false,
    group,
    skyColor,
    fogColor,
    fogDensity,
    exposure: 1.1,
    keyColor,
    keyIntensity,
    keyPosition: [18, 28, 16],
    hemiSky,
    hemiGround,
    hemiIntensity,
    rimColor,
    rimIntensity: 1.0,
    effectMult: 1.0,
    ringEmissive: 1.8,
    animatedProps,
  };
}

export function disposeArena(arena: BuiltArena): void {
  if (arena.dispose) {
    arena.dispose();
    return;
  }
  arena.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material.dispose();
    }
  });
}
