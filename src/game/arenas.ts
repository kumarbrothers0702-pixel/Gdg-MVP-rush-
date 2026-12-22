import * as THREE from 'three';
import { ARENA_RADIUS } from './config';
import { ArenaTextureSet } from './textures';
import { StageId } from './types';

export interface BuiltArena {
  group: THREE.Group;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  animatedProps: { obj: THREE.Object3D; speed: number; type: 'spin' | 'bob' | 'rift' }[];
}

export function buildArena(stage: StageId, textures: ArenaTextureSet): BuiltArena {
  const group = new THREE.Group();
  const animatedProps: BuiltArena['animatedProps'] = [];

  // Shared outer extended terrain so the arena never looks boxed in an empty void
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

  // Extended horizon plane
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

  // Main circular combat floor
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

  // Crisp arena boundary ring so player instinctively reads playable area in 1 second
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

  // Central focal floor ring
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
    // Damaged urban skyline silhouettes beyond playable boundary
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

    // Overhead Chitauri invasion sky portal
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

    // Street barricade bollards at perimeter
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.4 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 0.75), bollardMat);
      b.position.set(Math.cos(a) * (ARENA_RADIUS + 1.0), 0.5, Math.sin(a) * (ARENA_RADIUS + 1.0));
      b.rotation.y = -a + Math.PI / 2;
      b.castShadow = true;
      b.receiveShadow = true;
      group.add(b);
    }
  } else if (stage === 'ultron') {
    // Towering foundry reactor columns & overhead gantries
    const colMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.85 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = ARENA_RADIUS + 6.5;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 16, 8), colMat);
      pillar.position.set(Math.cos(a) * r, 7.5, Math.sin(a) * r);
      pillar.castShadow = true;
      group.add(pillar);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.55, 8), glowMat);
      band.position.set(Math.cos(a) * r, 5.2, Math.sin(a) * r);
      group.add(band);
    }

    // Giant rotating core turbine ring in the backdrop
    const turbine = new THREE.Mesh(
      new THREE.TorusGeometry(9.5, 0.65, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.9, emissive: 0x991b1b, emissiveIntensity: 0.35 })
    );
    turbine.position.set(0, 11.5, -27);
    group.add(turbine);
    animatedProps.push({ obj: turbine, speed: 0.55, type: 'spin' });
  } else if (stage === 'thanos') {
    // Fractured cosmic monoliths & hovering basalt boulders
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

    // Tilted planetary ring looming across horizon
    const planetRing = new THREE.Mesh(
      new THREE.TorusGeometry(30, 0.6, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.25 })
    );
    planetRing.position.set(0, 18, -32);
    planetRing.rotation.x = 1.15;
    planetRing.rotation.y = 0.35;
    group.add(planetRing);
    animatedProps.push({ obj: planetRing, speed: 0.08, type: 'spin' });

    // Broken monolith pillars around edge
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const shard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9 + (i % 3) * 3, 2.0), rockMat);
      shard.position.set(Math.cos(a) * (ARENA_RADIUS + 4.5), 3.2, Math.sin(a) * (ARENA_RADIUS + 4.5));
      shard.rotation.z = (Math.random() - 0.5) * 0.42;
      shard.rotation.y = -a;
      group.add(shard);
    }
  } else {
    // Doctor Doom: Latverian Rift Citadel — towering gothic-futuristic bastions + multiverse tear
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.8 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = ARENA_RADIUS + 6.8;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 22, 3.4), steelMat);
      tower.position.set(Math.cos(a) * r, 10.5, Math.sin(a) * r);
      tower.rotation.y = -a;
      group.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.5, 6.5, 4), steelMat);
      spire.position.set(Math.cos(a) * r, 24.5, Math.sin(a) * r);
      spire.rotation.y = -a + Math.PI / 4;
      group.add(spire);
      const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 18, 0.45), trimMat);
      conduit.position.set(Math.cos(a) * (r - 1.6), 9.5, Math.sin(a) * (r - 1.6));
      group.add(conduit);
    }

    // Fractured multiverse tear dominating the back sky
    const rift = new THREE.Mesh(
      new THREE.TorusGeometry(8.5, 0.42, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 })
    );
    rift.position.set(0, 14.5, -24);
    rift.scale.set(1.5, 0.75, 1);
    group.add(rift);
    animatedProps.push({ obj: rift, speed: 0.38, type: 'rift' });

    const riftInner = new THREE.Mesh(
      new THREE.TorusGeometry(5.5, 0.3, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.65 })
    );
    riftInner.position.set(0, 14.5, -23.5);
    riftInner.scale.set(0.8, 1.4, 1);
    group.add(riftInner);
    animatedProps.push({ obj: riftInner, speed: -0.62, type: 'rift' });
  }

  return {
    group,
    skyColor,
    fogColor,
    fogDensity,
    keyColor,
    keyIntensity,
    hemiSky,
    hemiGround,
    hemiIntensity,
    rimColor,
    animatedProps,
  };
}

export function disposeArena(arena: BuiltArena): void {
  arena.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material.dispose();
    }
  });
}
