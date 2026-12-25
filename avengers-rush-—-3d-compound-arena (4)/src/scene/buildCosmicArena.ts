import * as THREE from 'three';
import { createPlanetTexture, createTitanFloorTextures } from './extraArenaTextures';
import { createConcreteTextures, createSoftGlowTexture } from './textures';
import type { ExtraArenaBuildResult } from './buildUltronArena';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildRunePillar(
  stoneMat: THREE.MeshStandardMaterial,
  goldGlowMat: THREE.MeshStandardMaterial,
  height: number,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 3.2), stoneMat);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.35, height - 1.5, 2.35), stoneMat);
  shaft.position.y = 0.9 + (height - 1.5) / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Subtle carved glowing golden energy crack running vertically down the inner face
  const rune = new THREE.Mesh(new THREE.BoxGeometry(0.14, height * 0.42, 0.1), goldGlowMat);
  rune.position.set(0, height * 0.56, 1.18);
  g.add(rune);

  // Broken sloped capital stone cap
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.95, 2.85), stoneMat);
  cap.position.y = height - 0.3;
  cap.rotation.z = 0.08;
  cap.castShadow = true;
  g.add(cap);

  return g;
}

export function buildCosmicFractureArena(maxAnisotropy: number): ExtraArenaBuildResult {
  const group = new THREE.Group();
  const rand = mulberry32(27182);
  const disposables: Array<{ dispose: () => void }> = [];

  const floorTex = createTitanFloorTextures(maxAnisotropy);
  const stoneTex = createConcreteTextures(maxAnisotropy, 515);
  const planetTex = createPlanetTexture();
  const dustTex = createSoftGlowTexture('rgba(240, 200, 255, 1)', 'rgba(180, 90, 235, 0.45)');
  disposables.push(
    floorTex.map,
    floorTex.emissiveMap,
    floorTex.roughnessMap,
    floorTex.bumpMap,
    stoneTex.map,
    stoneTex.bumpMap,
    planetTex,
    dustTex,
  );

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.16,
    color: 0x6f5f7c,
    roughness: 0.88,
    metalness: 0.12,
  });
  const darkBasaltMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    color: 0x3b3145,
    roughness: 0.92,
    metalness: 0.14,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd07d,
    emissive: new THREE.Color(0xffaa3b),
    emissiveIntensity: 2.0,
    roughness: 0.2,
    metalness: 0.85,
  });

  // 1. Circular Cracked Stone Arena Deck (flush at y = 0)
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    emissive: new THREE.Color(0xffb554),
    emissiveMap: floorTex.emissiveMap,
    emissiveIntensity: 1.9,
    roughnessMap: floorTex.roughnessMap,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.055,
    roughness: 0.65,
    metalness: 0.3,
  });
  const arenaTop = new THREE.Mesh(new THREE.CircleGeometry(9.85, 72), floorMaterial);
  arenaTop.rotation.x = -Math.PI / 2;
  arenaTop.receiveShadow = true;
  group.add(arenaTop);

  // Thick floating cliff-stone underside tapering into cosmic void
  const underCliff = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 6.2, 5.2, 48), darkBasaltMat);
  underCliff.position.y = -2.62;
  group.add(underCliff);

  // Raised 3D golden concentric rings
  const ringMats: THREE.MeshStandardMaterial[] = [];
  for (const [r, tube] of [
    [8.72, 0.072],
    [8.12, 0.04],
    [4.32, 0.05],
    [2.82, 0.038],
  ]) {
    const rm = goldGlowMat.clone();
    ringMats.push(rm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 96), rm);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.015;
    group.add(ring);
  }

  // Dual glowing foreground radial causeway strips (signature detail in bottom-left reference!)
  for (const sx of [-2.4, 2.4]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 4.8), goldGlowMat);
    strip.position.set(sx, 0.02, 11.4);
    strip.rotation.y = sx < 0 ? -0.18 : 0.18;
    group.add(strip);
    const stoneBeam = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 5.0), darkBasaltMat);
    stoneBeam.position.set(sx, -0.22, 11.4);
    stoneBeam.rotation.y = sx < 0 ? -0.18 : 0.18;
    group.add(stoneBeam);
  }

  // 2. Broken Rim Rocks & Rear Stone Staircase (12 o'clock)
  const stairs = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6 - i * 0.25, 0.28, 0.85), stoneMat);
    step.position.set(0, 0.14 + i * 0.24, -10.1 - i * 0.72);
    step.receiveShadow = true;
    stairs.add(step);
  }
  group.add(stairs);

  const rimRockGeo = new THREE.DodecahedronGeometry(0.95, 0);
  const rimRocks = new THREE.InstancedMesh(rimRockGeo, darkBasaltMat, 60);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 + (rand() - 0.5) * 0.1;
    const isFront = Math.sin(a) > 0.65 && Math.abs(Math.cos(a)) < 0.42;
    const r = 10.6 + rand() * 3.6;
    const h = isFront ? 0.28 + rand() * 0.3 : 0.45 + rand() * 1.15;
    dummy.position.set(Math.cos(a) * r, -0.1 + h * 0.25, Math.sin(a) * r);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(0.6 + rand() * 1.25, h, 0.6 + rand() * 1.15);
    dummy.updateMatrix();
    rimRocks.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.76 + rand() * 0.05, 0.16, 0.24 + rand() * 0.18);
    rimRocks.setColorAt(i, tint);
  }
  rimRocks.instanceMatrix.needsUpdate = true;
  if (rimRocks.instanceColor) rimRocks.instanceColor.needsUpdate = true;
  rimRocks.computeBoundingSphere();
  rimRocks.receiveShadow = true;
  group.add(rimRocks);

  // 3. Two Tall Carved Monolith Rune Pillars flanking left & right
  const leftPillar = buildRunePillar(stoneMat, goldGlowMat, 8.8);
  leftPillar.position.set(-11.4, -0.1, -5.8);
  leftPillar.rotation.y = 0.62;
  group.add(leftPillar);

  const rightPillar = buildRunePillar(stoneMat, goldGlowMat, 9.2);
  rightPillar.position.set(11.1, -0.1, -6.0);
  rightPillar.rotation.y = -0.62;
  group.add(rightPillar);

  // 4. Colossal Shattered Curved Orbital Megastructure Arch behind left-center
  const archShape = new THREE.Shape();
  archShape.absarc(0, 0, 14.2, Math.PI * 0.42, Math.PI * 1.25, false);
  archShape.lineTo(Math.cos(Math.PI * 1.25) * 11.4, Math.sin(Math.PI * 1.25) * 11.4);
  archShape.absarc(0, 0, 11.4, Math.PI * 1.25, Math.PI * 0.42, true);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 2.2,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.24,
    bevelThickness: 0.28,
    curveSegments: 42,
  });
  archGeo.translate(0, 0, -1.1);
  const archMesh = new THREE.Mesh(archGeo, darkBasaltMat);
  archMesh.position.set(-3.2, 5.2, -24.5);
  archMesh.rotation.set(0.06, 0.22, -0.05);
  group.add(archMesh);

  // Golden fracture glow rib along the inner broken orbital rim
  const archGlow = new THREE.Mesh(
    new THREE.TorusGeometry(11.35, 0.14, 8, 48, Math.PI * 0.78),
    goldGlowMat,
  );
  archGlow.position.set(-3.2, 5.2, -23.3);
  archGlow.rotation.set(0.06, 0.22, Math.PI * 0.42);
  group.add(archGlow);

  // Two broken twisted rock spires standing in the cosmic gap inside the arch
  for (const [sx, sz, h, rz] of [
    [-2.8, -19.5, 6.8, 0.14],
    [3.8, -22.2, 5.4, -0.18],
  ]) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.85, h, 7), darkBasaltMat);
    spire.position.set(sx, h * 0.35 - 1.2, sz);
    spire.rotation.z = rz;
    group.add(spire);
  }

  // 5. Colossal Slowly Rotating Cratered Planet in Upper-Right Cosmic Sky
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(16.2, 48, 36),
    new THREE.MeshStandardMaterial({
      map: planetTex,
      roughness: 0.92,
      metalness: 0.05,
      emissive: new THREE.Color(0x2d1448),
      emissiveIntensity: 0.45,
    }),
  );
  planet.position.set(22.5, 14.5, -52);
  group.add(planet);

  // Soft purple atmospheric rim halo around the planet
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(15.9, 17.8, 64),
    new THREE.MeshBasicMaterial({
      color: 0xd07aff,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.position.copy(planet.position);
  halo.lookAt(0, 3, 14);
  group.add(halo);

  // 6. Live Animated Floating Asteroid Field (zero-gravity drifting & tumbling!)
  const floatingAsteroids: Array<{
    mesh: THREE.Mesh;
    baseY: number;
    phase: number;
    amp: number;
    rotSpeed: [number, number];
  }> = [];
  const astGeo = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 36; i++) {
    const isHero = i < 6;
    const angle = -Math.PI * 0.95 + (i / 36) * Math.PI * 1.9;
    const dist = isHero ? 15.5 + rand() * 8 : 16 + rand() * 24;
    const m = new THREE.Mesh(astGeo, i % 2 === 0 ? stoneMat : darkBasaltMat);
    const sx = (isHero ? 1.35 : 0.45) + rand() * (isHero ? 1.15 : 1.0);
    const sy = (isHero ? 0.95 : 0.4) + rand() * (isHero ? 1.25 : 0.85);
    const sz = (isHero ? 1.25 : 0.45) + rand() * (isHero ? 1.1 : 0.95);
    m.scale.set(sx, sy, sz);
    const baseY = 1.6 + rand() * 11.5;
    m.position.set(
      isHero ? (i % 2 === 0 ? -15 + i * 1.5 : 12 + (i - 1) * 1.8) : Math.cos(angle) * dist,
      baseY,
      isHero ? -11 - i * 1.6 : Math.sin(angle) * dist - 8,
    );
    m.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    group.add(m);
    floatingAsteroids.push({
      mesh: m,
      baseY,
      phase: rand() * Math.PI * 2,
      amp: 0.25 + rand() * 0.55,
      rotSpeed: [(rand() - 0.5) * 0.22, (rand() - 0.5) * 0.26],
    });
  }

  // 7. Cosmic Violet-Gold Stardust Motes drifting upward
  const moteCount = 170;
  const motePos = new Float32Array(moteCount * 3);
  const moteVel = new Float32Array(moteCount);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() - 0.5) * 38;
    motePos[i * 3 + 1] = -1 + rand() * 15;
    motePos[i * 3 + 2] = -20 + rand() * 32;
    moteVel[i] = 0.22 + rand() * 0.48;
    motePhase[i] = rand() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: dustTex,
      size: 0.24,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xe6b4ff,
    }),
  );
  motes.frustumCulled = false;
  group.add(motes);

  // Subtle magenta rim bounce light coming from the rift nebula
  const nebulaLight = new THREE.PointLight(0xc24dff, 22, 34, 1.4);
  nebulaLight.position.set(-4, 9, -15);
  group.add(nebulaLight);

  const update = (elapsed: number, delta: number, effectMult: number, ringMult: number) => {
    // Slowly rotating massive cosmic planet
    planet.rotation.y = elapsed * 0.035;

    // Gentle floating & tumbling asteroids in zero-gravity
    for (const a of floatingAsteroids) {
      a.mesh.position.y = a.baseY + Math.sin(elapsed * 0.65 + a.phase) * a.amp;
      a.mesh.rotation.x += a.rotSpeed[0] * delta;
      a.mesh.rotation.y += a.rotSpeed[1] * delta;
    }

    // Ring & nebula energy breath
    floorMaterial.emissiveIntensity = ringMult * (0.94 + Math.sin(elapsed * 1.4) * 0.06);
    ringMats.forEach((m) => (m.emissiveIntensity = ringMult * 1.0));
    nebulaLight.intensity = 22 * effectMult * (0.9 + Math.sin(elapsed * 1.2) * 0.12);

    // Rising stardust motes
    const pos = moteGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < moteCount; i++) {
      let y = pos.getY(i) + moteVel[i] * delta;
      if (y > 14.5) y = -0.8;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(elapsed * 0.7 + motePhase[i]) * 0.004);
    }
    pos.needsUpdate = true;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      const m = (obj as THREE.Mesh).material;
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else if (m) m.dispose();
    });
  };

  return { group, update, dispose };
}
