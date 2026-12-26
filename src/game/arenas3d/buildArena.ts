import * as THREE from 'three';
import {
  createArenaFloorTextures,
  createBannerTexture,
  createBuildingFacadeTexture,
  createConcreteTextures,
  createFlameTexture,
  createSoftGlowTexture,
} from './textures';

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

export interface ArenaBuildResult {
  group: THREE.Group;
  quinjet: THREE.Group;
  ringMaterials: THREE.MeshStandardMaterial[];
  floorMaterial: THREE.MeshStandardMaterial;
  fireLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }>;
  flameSprites: Array<{
    sprite: THREE.Mesh;
    baseScaleY: number;
    baseScaleX: number;
    baseY: number;
    phase: number;
    speed: number;
  }>;
  banners: THREE.Mesh[];
  embers: {
    points: THREE.Points;
    velocities: Float32Array;
    baseX: Float32Array;
    phases: Float32Array;
  };
  update: (elapsed: number, delta: number, fireMult: number, ringMult: number) => void;
  dispose: () => void;
}

function buildMonumentalAvengersA(
  concreteMat: THREE.MeshStandardMaterial,
  darkSteelMat: THREE.MeshStandardMaterial,
  rebarMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const monument = new THREE.Group();
  const extrudeSettings = {
    depth: 1.55,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.14,
    bevelThickness: 0.18,
  };

  // Ruined massive outer ring arc (open at bottom-left, chipped at top)
  const outerRingShape = new THREE.Shape();
  const rOut = 6.2;
  const rIn = 4.65;
  const startA = -Math.PI * 0.44;
  const endA = Math.PI * 1.12;
  outerRingShape.absarc(0, 0, rOut, startA, endA, false);
  outerRingShape.lineTo(Math.cos(endA) * rIn, Math.sin(endA) * rIn);
  outerRingShape.absarc(0, 0, rIn, endA, startA, true);
  outerRingShape.closePath();

  const ringGeo = new THREE.ExtrudeGeometry(outerRingShape, {
    depth: 1.45,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.12,
    bevelThickness: 0.16,
    curveSegments: 36,
  });
  ringGeo.center();
  const ringMesh = new THREE.Mesh(ringGeo, concreteMat);
  ringMesh.castShadow = true;
  ringMesh.receiveShadow = true;
  ringMesh.position.set(0.35, 0.2, -0.15);
  monument.add(ringMesh);

  // Inner metallic structural arc rim
  const innerFlangeGeo = new THREE.TorusGeometry(4.52, 0.19, 10, 42, Math.PI * 1.48);
  const innerFlange = new THREE.Mesh(innerFlangeGeo, darkSteelMat);
  innerFlange.rotation.z = -Math.PI * 0.42;
  innerFlange.position.set(0.35, 0.2, 0.68);
  monument.add(innerFlange);

  // Shattered upper-left outer curved rib (signature broken silhouette detail)
  const brokenRibGeo = new THREE.TorusGeometry(6.85, 0.2, 8, 22, Math.PI * 0.44);
  const brokenRib = new THREE.Mesh(brokenRibGeo, darkSteelMat);
  brokenRib.rotation.z = Math.PI * 0.56;
  brokenRib.position.set(0.25, 0.35, 0.0);
  monument.add(brokenRib);

  // Main slanted A body (left diagonal + vertical right spine)
  const aShape = new THREE.Shape();
  aShape.moveTo(0.8, 6.9);
  aShape.lineTo(2.7, 6.9);
  aShape.lineTo(2.7, -2.5);
  aShape.lineTo(1.05, -2.5);
  aShape.lineTo(1.05, 2.75);
  aShape.lineTo(-3.4, -6.15);
  aShape.lineTo(-5.35, -6.15);
  aShape.closePath();

  const aGeo = new THREE.ExtrudeGeometry(aShape, extrudeSettings);
  aGeo.translate(0, 0, -extrudeSettings.depth / 2);
  const aMesh = new THREE.Mesh(aGeo, concreteMat);
  aMesh.castShadow = true;
  aMesh.receiveShadow = true;
  aMesh.position.set(0.15, 0.4, 0.22);
  monument.add(aMesh);

  // Dark steel inner trim framing the A
  const crossbarShape = new THREE.Shape();
  crossbarShape.moveTo(-1.35, -1.45);
  crossbarShape.lineTo(2.7, -1.45);
  crossbarShape.lineTo(4.05, -2.7);
  crossbarShape.lineTo(2.7, -3.95);
  crossbarShape.lineTo(-1.35, -3.95);
  crossbarShape.closePath();
  const crossbarGeo = new THREE.ExtrudeGeometry(crossbarShape, {
    ...extrudeSettings,
    depth: 1.38,
  });
  crossbarGeo.translate(0, 0, -0.69);
  const crossbarMesh = new THREE.Mesh(crossbarGeo, concreteMat);
  crossbarMesh.castShadow = true;
  crossbarMesh.receiveShadow = true;
  crossbarMesh.position.set(0.2, 1.35, 0.28);
  monument.add(crossbarMesh);

  // Detached lower-right arrowhead chevron chunk
  const tipShape = new THREE.Shape();
  tipShape.moveTo(1.05, -3.55);
  tipShape.lineTo(3.4, -3.55);
  tipShape.lineTo(1.05, -5.85);
  tipShape.closePath();
  const tipGeo = new THREE.ExtrudeGeometry(tipShape, {
    ...extrudeSettings,
    depth: 1.35,
  });
  tipGeo.translate(0, 0, -0.675);
  const tipMesh = new THREE.Mesh(tipGeo, concreteMat);
  tipMesh.castShadow = true;
  tipMesh.receiveShadow = true;
  tipMesh.position.set(0.12, 0.9, 0.35);
  tipMesh.rotation.z = -0.06;
  monument.add(tipMesh);

  // Steel bracing struts tucked behind the monument
  const strutSpecs: Array<[number, number, number, number, number]> = [
    [-2.5, 4.4, -0.7, 0.35, 2.2],
    [-4.8, 1.8, -0.3, -0.5, 2.1],
    [1.9, 6.2, -0.6, 0.15, 2.4],
    [5.8, -0.4, -0.2, 0.72, 2.0],
    [-0.9, -4.4, -0.4, -0.3, 2.6],
    [3.8, -3.8, -0.1, 0.65, 1.8],
  ];
  for (const [x, y, z, rz, len] of strutSpecs) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, len, 6), rebarMat);
    rod.position.set(x, y, z);
    rod.rotation.z = rz;
    rod.rotation.x = 0.25;
    monument.add(rod);
  }

  // Heavy chipped stone base pedestal banking into rubble
  const plinthGeo = new THREE.BoxGeometry(11.6, 1.8, 3.8);
  const plinth = new THREE.Mesh(plinthGeo, concreteMat);
  plinth.position.set(-0.2, -5.8, -0.2);
  plinth.receiveShadow = true;
  monument.add(plinth);

  return monument;
}

function buildWatchPillar(
  side: 'left' | 'right',
  concreteMat: THREE.MeshStandardMaterial,
  darkSteelMat: THREE.MeshStandardMaterial,
  bannerTex: THREE.CanvasTexture,
  rebarMat: THREE.MeshStandardMaterial,
): { group: THREE.Group; banner: THREE.Mesh } {
  const g = new THREE.Group();
  const h = side === 'left' ? 7.4 : 7.6;

  // Stepped base plinth
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.9, 3.7), concreteMat);
  base1.position.y = 0.45;
  base1.receiveShadow = true;
  base1.castShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.7, 3.15), concreteMat);
  base2.position.y = 1.25;
  base2.receiveShadow = true;
  base2.castShadow = true;
  g.add(base2);

  // Main fortified column shaft
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.75, h - 2.6, 2.75), concreteMat);
  shaft.position.y = 1.6 + (h - 2.6) / 2;
  shaft.receiveShadow = true;
  shaft.castShadow = true;
  g.add(shaft);

  // Flanking pilaster ribs
  for (const sx of [-1.18, 1.18]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.42, h - 2.2, 3.05), darkSteelMat);
    rib.position.set(sx, 1.6 + (h - 2.2) / 2, 0);
    rib.castShadow = true;
    g.add(rib);
  }

  // Projecting upper cornice cap
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.65, 3.45), concreteMat);
  cornice.position.y = h - 0.68;
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  g.add(cornice);

  const capTrim = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.28, 3.65), darkSteelMat);
  capTrim.position.y = h - 0.22;
  g.add(capTrim);

  // Damaged crown rubble & rebar silhouettes on top
  const chunkCount = side === 'right' ? 5 : 4;
  for (let i = 0; i < chunkCount; i++) {
    const cw = 0.45 + (i % 3) * 0.22;
    const ch = 0.35 + (i % 2) * 0.38;
    const chunk = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.55), concreteMat);
    chunk.position.set(-0.9 + i * 0.48, h + ch * 0.35, -0.2 + (i % 2) * 0.4);
    chunk.rotation.set(i * 0.2, i * 0.5, (i - 2) * 0.16);
    g.add(chunk);
  }

  // Tall crooked steel antenna mast (matches both flanking vertical beams in reference)
  const mastH = side === 'right' ? 6.6 : 6.0;
  const mastX = side === 'right' ? 2.15 : -1.95;
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.42, mastH, 0.42), darkSteelMat);
  mast.position.set(mastX, h * 0.62 + mastH * 0.3, -0.4);
  mast.rotation.z = side === 'right' ? -0.05 : 0.04;
  mast.castShadow = true;
  g.add(mast);

  // Horizontal cross-arms at top of mast
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.16), rebarMat);
  arm.position.set(mastX, h * 0.62 + mastH * 0.72, -0.4);
  g.add(arm);

  // Sagging catenary cables connecting cornice to outer mast
  const cableStart = new THREE.Vector3(side === 'right' ? 1.45 : -1.45, h - 0.15, 0.3);
  const cableMid = new THREE.Vector3(
    (cableStart.x + mastX) * 0.5,
    h + 1.25,
    -0.05,
  );
  const cableEnd = new THREE.Vector3(mastX, h * 0.62 + mastH * 0.72, -0.4);
  const curve = new THREE.QuadraticBezierCurve3(cableStart, cableMid, cableEnd);
  const cableGeo = new THREE.TubeGeometry(curve, 14, 0.045, 5, false);
  g.add(new THREE.Mesh(cableGeo, rebarMat));

  // Second lower sagging cable
  const curve2 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(cableStart.x, h - 1.2, 0.4),
    new THREE.Vector3((cableStart.x + mastX) * 0.5, h - 0.35, 0.0),
    new THREE.Vector3(mastX, h * 0.62 + mastH * 0.45, -0.4),
  );
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve2, 12, 0.032, 5, false), rebarMat));

  // Hanging red Avengers "A" banner on the front face of the shaft
  const bannerGeo = new THREE.PlaneGeometry(1.92, 4.15, 6, 12);
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.88,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const banner = new THREE.Mesh(bannerGeo, bannerMat);
  banner.position.set(0, h * 0.51, 1.46);
  banner.castShadow = true;
  g.add(banner);

  // Horizontal metal banner crossbar
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.25, 8), darkSteelMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, h * 0.51 + 2.1, 1.47);
  g.add(rod);

  return { group: g, banner };
}

function buildQuinjet(): THREE.Group {
  const qj = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x3b424d,
    metalness: 0.68,
    roughness: 0.36,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x20242c,
    metalness: 0.82,
    roughness: 0.28,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a2636,
    metalness: 0.15,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const thrusterMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xff9d3b,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  // Main sleek faceted fuselage
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-3.6, 0.0);
  bodyShape.lineTo(-1.8, 0.62);
  bodyShape.lineTo(1.6, 0.52);
  bodyShape.lineTo(3.4, 0.12);
  bodyShape.lineTo(3.0, -0.32);
  bodyShape.lineTo(-1.2, -0.42);
  bodyShape.lineTo(-3.2, -0.18);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.25,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.14,
    bevelThickness: 0.16,
  });
  bodyGeo.translate(0, 0, -0.625);
  const body = new THREE.Mesh(bodyGeo, hullMat);
  qj.add(body);

  // Raised cockpit nose ridge & tinted visor canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.88), canopyMat);
  canopy.position.set(-1.55, 0.52, 0);
  canopy.rotation.z = 0.24;
  qj.add(canopy);

  // Swept delta wings (left + right)
  for (const side of [-1, 1]) {
    const wingShape = new THREE.Shape();
    wingShape.moveTo(-0.9, 0);
    wingShape.lineTo(2.4, 0);
    wingShape.lineTo(3.2, side * 3.1);
    wingShape.lineTo(1.7, side * 3.4);
    wingShape.lineTo(-0.2, side * 1.15);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.05,
      bevelThickness: 0.05,
    });
    wingGeo.rotateX(Math.PI / 2);
    const wing = new THREE.Mesh(wingGeo, hullMat);
    wing.position.set(-0.25, 0.16, side * 0.55);
    wing.rotation.x = side * 0.06;
    qj.add(wing);

    // Upturned twin angled vertical tail fins
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.12), darkMat);
    fin.position.set(2.45, 0.58, side * 1.05);
    fin.rotation.x = side * -0.45;
    fin.rotation.z = -0.35;
    qj.add(fin);

    // Under-wing twin engine nacelle pods + glowing exhaust rings
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.1, 12), darkMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(0.85, -0.26, side * 1.45);
    qj.add(pod);

    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), thrusterMat);
    glow.rotation.z = Math.PI / 2;
    glow.position.set(1.92, -0.26, side * 1.45);
    qj.add(glow);
  }

  // Rear center engine glow
  const tailGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.86), thrusterMat);
  tailGlow.position.set(3.38, -0.05, 0);
  qj.add(tailGlow);

  // Ventral landing/sensor pods
  const bellyPod = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.62), darkMat);
  bellyPod.position.set(-0.8, -0.52, 0);
  qj.add(bellyPod);

  // Warm front nav beacon light dot (tiny non-distracting aircraft light)
  const navTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd790 }),
  );
  navTip.position.set(-3.42, -0.08, 0);
  qj.add(navTip);

  return qj;
}

export function buildAvengersCompoundArena(maxAnisotropy: number): ArenaBuildResult {
  const group = new THREE.Group();
  const rand = mulberry32(1337);
  const disposables: Array<{ dispose: () => void }> = [];

  const floorTex = createArenaFloorTextures(maxAnisotropy);
  const concreteTex = createConcreteTextures(maxAnisotropy, 99);
  const darkConcreteTex = createConcreteTextures(maxAnisotropy, 214);
  const bannerTex = createBannerTexture(maxAnisotropy);
  const flameTex = createFlameTexture();
  const smokeTex = createSoftGlowTexture('rgba(28, 22, 22, 0.42)', 'rgba(20, 18, 20, 0.18)');
  const emberGlowTex = createSoftGlowTexture('rgba(255, 228, 150, 1)', 'rgba(255, 130, 32, 0.55)');

  disposables.push(
    floorTex.map,
    floorTex.emissiveMap,
    floorTex.roughnessMap,
    floorTex.bumpMap,
    concreteTex.map,
    concreteTex.bumpMap,
    darkConcreteTex.map,
    darkConcreteTex.bumpMap,
    bannerTex,
    flameTex,
    smokeTex,
    emberGlowTex,
  );

  // Primary shared PBR materials (distinct roughness/metalness contrast between adjacent parts!)
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.14,
    color: 0x8f8886,
    roughness: 0.9,
    metalness: 0.08,
  });
  const darkConcreteMat = new THREE.MeshStandardMaterial({
    map: darkConcreteTex.map,
    bumpMap: darkConcreteTex.bumpMap,
    bumpScale: 0.18,
    color: 0x5c5757,
    roughness: 0.94,
    metalness: 0.06,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2c2f36,
    roughness: 0.42,
    metalness: 0.78,
  });
  const rebarMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c25,
    roughness: 0.65,
    metalness: 0.72,
  });
  const groundMat = new THREE.MeshStandardMaterial({
    map: darkConcreteTex.map,
    color: 0x3c3431,
    roughness: 0.98,
    metalness: 0.02,
  });

  // 1. EXPANSIVE OUTDOOR RUBBLE TERRAIN (never floating in a void!)
  darkConcreteTex.map.repeat.set(16, 16);
  const terrainGeo = new THREE.CircleGeometry(120, 48);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(terrainGeo, groundMat);
  terrain.position.y = -0.38;
  terrain.receiveShadow = true;
  group.add(terrain);

  // Undulating outer rubble mounds forming natural perimeter amphitheater
  const moundGeo = new THREE.DodecahedronGeometry(1, 1);
  const moundMat = new THREE.MeshStandardMaterial({
    color: 0x3b3332,
    roughness: 0.96,
    metalness: 0.04,
  });
  const moundCount = 46;
  const mounds = new THREE.InstancedMesh(moundGeo, moundMat, moundCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < moundCount; i++) {
    const angle = (i / moundCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    // Keep front establishing sightline lower so camera has clear view of heroes
    const isFront = Math.sin(angle) > 0.55;
    const dist = isFront ? 22 + rand() * 14 : 14 + rand() * 16;
    const sx = 3.2 + rand() * 4.4;
    const sy = isFront ? 0.6 + rand() * 0.9 : 1.1 + rand() * 2.6;
    const sz = 2.6 + rand() * 4.2;
    dummy.position.set(Math.cos(angle) * dist, -0.45 + sy * 0.25, Math.sin(angle) * dist);
    dummy.rotation.set(rand() * 0.3, rand() * Math.PI, rand() * 0.3);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mounds.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.05 + rand() * 0.03, 0.12, 0.18 + rand() * 0.12);
    mounds.setColorAt(i, tint);
  }
  mounds.instanceMatrix.needsUpdate = true;
  if (mounds.instanceColor) mounds.instanceColor.needsUpdate = true;
  mounds.computeBoundingSphere();
  mounds.receiveShadow = true;
  group.add(mounds);

  // 2. CENTRAL CIRCULAR ARENA PLATFORM (radius 9.8, flush at y = 0)
  const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    emissive: new THREE.Color(0xffb454),
    emissiveMap: floorTex.emissiveMap,
    emissiveIntensity: 1.85,
    roughnessMap: floorTex.roughnessMap,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.62,
    metalness: 0.38,
  });

  const arenaTopGeo = new THREE.CircleGeometry(9.85, 72);
  arenaTopGeo.rotateX(-Math.PI / 2);
  const arenaTop = new THREE.Mesh(arenaTopGeo, floorMaterial);
  arenaTop.position.y = 0.0;
  arenaTop.receiveShadow = true;
  group.add(arenaTop);

  // Thick structural platform rim under the arena deck
  const platformBody = new THREE.Mesh(
    new THREE.CylinderGeometry(9.95, 10.65, 0.65, 72),
    darkSteelMat,
  );
  platformBody.position.y = -0.34;
  platformBody.receiveShadow = true;
  group.add(platformBody);

  // Raised 3D glowing golden concentric energy rings (for crisp parallax from every 3D angle!)
  const ringMaterials: THREE.MeshStandardMaterial[] = [];
  const ringSpecs: Array<[number, number, number, number]> = [
    [8.78, 0.068, 0xffd07d, 2.0],
    [8.08, 0.042, 0xf29f3d, 1.5],
    [4.32, 0.052, 0xffcb72, 1.75],
    [3.02, 0.042, 0xffe2a3, 1.85],
  ];
  for (const [radius, tube, hex, em] of ringSpecs) {
    const rMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: new THREE.Color(hex),
      emissiveIntensity: em,
      roughness: 0.2,
      metalness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    ringMaterials.push(rMat);
    const ringGeo = new THREE.TorusGeometry(radius, tube, 8, 96);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, rMat);
    ringMesh.position.y = 0.012;
    group.add(ringMesh);
  }

  // 3. SHATTERED CONCRETE CURB SLABS & FOREGROUND RUBBLE RING (InstancedMesh)
  const slabGeo = new THREE.BoxGeometry(1.5, 0.58, 0.95);
  const slabCount = 54;
  const slabs = new THREE.InstancedMesh(slabGeo, concreteMat, slabCount);
  let sIdx = 0;
  for (let i = 0; i < slabCount; i++) {
    const angle = (i / slabCount) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    // Leave staircase opening at back center (-PI/2) and clear front viewport
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    if (sinA < -0.92 && Math.abs(cosA) < 0.34) continue;
    const isFront = sinA > 0.62 && Math.abs(cosA) < 0.45;
    const r = 10.25 + rand() * (isFront ? 1.4 : 2.1);
    const sx = 0.72 + rand() * 0.95;
    const sy = isFront ? 0.26 + rand() * 0.36 : 0.45 + rand() * 0.85;
    const sz = 0.65 + rand() * 0.85;
    dummy.position.set(cosA * r, -0.08 + sy * 0.22, sinA * r);
    dummy.rotation.set((rand() - 0.5) * 0.35, -angle + (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.32);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    slabs.setMatrixAt(sIdx, dummy.matrix);
    tint.setHSL(0.06, 0.06, 0.38 + rand() * 0.25);
    slabs.setColorAt(sIdx, tint);
    sIdx++;
  }
  slabs.count = sIdx;
  slabs.instanceMatrix.needsUpdate = true;
  if (slabs.instanceColor) slabs.instanceColor.needsUpdate = true;
  slabs.computeBoundingSphere();
  slabs.castShadow = true;
  slabs.receiveShadow = true;
  group.add(slabs);

  // Foreground jagged framing boulders (low corners matching reference without blocking heroes)
  const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
  const rockCount = 68;
  const rocks = new THREE.InstancedMesh(rockGeo, darkConcreteMat, rockCount);
  for (let i = 0; i < rockCount; i++) {
    const angle = rand() * Math.PI * 2;
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    // Keep arena floor 100% clear + keep center front corridor open
    const dist = 10.8 + rand() * 9.5;
    const hScale = sinA > 0.65 && Math.abs(cosA) < 0.38 ? 0.24 : 0.35 + rand() * 1.15;
    dummy.position.set(cosA * dist, -0.1 + hScale * 0.3, sinA * dist);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(0.55 + rand() * 1.25, hScale, 0.55 + rand() * 1.15);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.04, 0.08, 0.25 + rand() * 0.22);
    rocks.setColorAt(i, tint);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  group.add(rocks);

  // 4. REAR STONE STAIRCASE (12 o'clock, leading toward the ruined A!)
  const stairs = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(5.6 - i * 0.25, 0.28, 0.85),
      concreteMat,
    );
    step.position.set(0, 0.14 + i * 0.24, -10.1 - i * 0.72);
    step.receiveShadow = true;
    step.castShadow = true;
    stairs.add(step);
  }
  // Low jagged parapet walls flanking stairs
  for (const sx of [-3.6, 3.6]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.05, 1.2), darkConcreteMat);
    wall.position.set(sx, 0.5, -10.8);
    wall.rotation.z = sx < 0 ? 0.06 : -0.05;
    wall.castShadow = true;
    wall.receiveShadow = true;
    stairs.add(wall);
  }
  group.add(stairs);

  // 5. GIANT SHATTERED MONUMENTAL AVENGERS "A" (back-left focal landmark!)
  const monumentA = buildMonumentalAvengersA(concreteMat, darkSteelMat, rebarMat);
  monumentA.position.set(-7.1, 4.95, -16.8);
  monumentA.rotation.set(-0.08, 0.26, -0.09);
  monumentA.scale.setScalar(1.06);
  group.add(monumentA);

  // Sloped rubble ramp banked into the left base of the giant "A"
  const rampGeo = new THREE.BoxGeometry(12.5, 2.8, 4.2);
  const ramp = new THREE.Mesh(rampGeo, darkConcreteMat);
  ramp.position.set(-10.8, 0.9, -14.2);
  ramp.rotation.set(0.18, 0.35, -0.34);
  ramp.receiveShadow = true;
  group.add(ramp);

  // 6. FLANKING WATCH-PILLARS WITH RED AVENGERS BANNERS
  const banners: THREE.Mesh[] = [];
  const leftPillar = buildWatchPillar('left', concreteMat, darkSteelMat, bannerTex, rebarMat);
  leftPillar.group.position.set(-11.8, -0.1, -6.2);
  leftPillar.group.rotation.y = 0.72;
  group.add(leftPillar.group);
  banners.push(leftPillar.banner);

  const rightPillar = buildWatchPillar('right', concreteMat, darkSteelMat, bannerTex, rebarMat);
  rightPillar.group.position.set(11.3, -0.1, -6.3);
  rightPillar.group.rotation.y = -0.7;
  group.add(rightPillar.group);
  banners.push(rightPillar.banner);

  // Mid-back slender scarred banner pylon right of center (against sunset sky!)
  const pylon = new THREE.Group();
  pylon.position.set(3.85, -0.1, -15.6);
  const pylonPole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.8, 0.55), darkSteelMat);
  pylonPole.position.y = 4.4;
  pylonPole.castShadow = true;
  pylon.add(pylonPole);
  const pylonArm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.16), rebarMat);
  pylonArm.position.set(0, 8.2, 0);
  pylon.add(pylonArm);
  const pylonBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 5.2, 4, 10),
    new THREE.MeshStandardMaterial({
      color: 0x3b2d2b,
      roughness: 0.92,
      side: THREE.DoubleSide,
    }),
  );
  pylonBanner.position.set(0, 5.5, 0.32);
  pylon.add(pylonBanner);
  banners.push(pylonBanner);
  group.add(pylon);

  // 7. BOMBED-OUT CITY SKYLINE RING (hero towers at exact reference sightlines + full 360° surround!)
  const bTexA = createBuildingFacadeTexture(maxAnisotropy, 311);
  const bTexB = createBuildingFacadeTexture(maxAnisotropy, 577);
  disposables.push(bTexA, bTexB);

  const bldgMatA = new THREE.MeshStandardMaterial({
    map: bTexA,
    color: 0x9b928d,
    roughness: 0.88,
    metalness: 0.15,
  });
  const bldgMatB = new THREE.MeshStandardMaterial({
    map: bTexB,
    color: 0x867f82,
    roughness: 0.9,
    metalness: 0.14,
  });

  // Hero ruined skyscrapers right behind the arena (left-center, right-center, flanking wing)
  const skylineSpecs: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    ry: number;
    mat: THREE.MeshStandardMaterial;
    hasSpire?: boolean;
  }> = [
    // Hero tower 1 (between giant A and sunset)
    { x: 1.5, z: -26.5, w: 4.1, h: 10.2, d: 3.8, ry: 0.18, mat: bldgMatA, hasSpire: true },
    // Hero tower 2 (taller bombed high-rise to the right framing the solar glow)
    { x: 7.4, z: -25.2, w: 4.5, h: 12.1, d: 4.1, ry: -0.15, mat: bldgMatB, hasSpire: true },
    // Distant small tower right beside the sun
    { x: 13.8, z: -30.5, w: 2.8, h: 7.6, d: 2.8, ry: 0.08, mat: bldgMatA },
    // Ruined compound wing wall behind left watch-pillar
    { x: -18.2, z: -13.5, w: 9.2, h: 9.6, d: 5.5, ry: 0.55, mat: bldgMatB },
    // Far back-left block silhouette
    { x: -14.8, z: -29.0, w: 6.4, h: 11.4, d: 5.0, ry: 0.25, mat: bldgMatA },
    // Right flank compound ruin
    { x: 20.5, z: -12.0, w: 6.8, h: 6.5, d: 4.8, ry: -0.62, mat: bldgMatB },
    // 360-degree distant city ring behind the camera so Reverse/Side angles stay rich
    { x: 24, z: 16, w: 6.2, h: 7.4, d: 5.4, ry: -0.35, mat: bldgMatA },
    { x: 12, z: 29, w: 5.4, h: 6.2, d: 4.8, ry: 0.2, mat: bldgMatB },
    { x: -4, z: 32, w: 7.2, h: 8.1, d: 5.2, ry: -0.1, mat: bldgMatA },
    { x: -19, z: 24, w: 5.8, h: 7.2, d: 5.0, ry: 0.45, mat: bldgMatB },
    { x: -26, z: 6, w: 6.0, h: 8.6, d: 5.2, ry: 0.28, mat: bldgMatA },
    { x: 27, z: -1, w: 5.6, h: 6.8, d: 4.6, ry: -0.42, mat: bldgMatB },
  ];

  for (const b of skylineSpecs) {
    const bGroup = new THREE.Group();
    const core = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.mat);
    core.position.y = b.h / 2 - 0.3;
    core.castShadow = false;
    core.receiveShadow = true;
    bGroup.add(core);

    // Damaged stepped roof penthouse / rubble crown
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.52, 1.35, b.d * 0.5),
      darkConcreteMat,
    );
    crown.position.set(b.w * 0.1, b.h + 0.15, 0);
    bGroup.add(crown);

    if (b.hasSpire) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 2.8, 6), rebarMat);
      spire.position.set(-b.w * 0.18, b.h + 1.2, 0);
      bGroup.add(spire);
    }

    bGroup.position.set(b.x, 0, b.z);
    bGroup.rotation.y = b.ry;
    group.add(bGroup);
  }

  // 8. HOVERING QUINJET IN UPPER-RIGHT SKY
  const quinjet = buildQuinjet();
  quinjet.position.set(9.1, 10.6, -16.8);
  quinjet.rotation.set(0.06, -0.34, 0.14);
  quinjet.scale.setScalar(1.08);
  group.add(quinjet);

  // 9. ANIMATED FIRES, SMOKE WISPS & FLOATING SUNSET EMBERS
  const fireLocations: Array<{ x: number; y: number; z: number; scale: number; intensity: number }> = [
    // Prominent left-side burning rubble pocket (exact match to reference!)
    { x: -9.5, y: 0.45, z: -7.8, scale: 1.85, intensity: 16 },
    // Back-center-left fire near the stone stairs & giant A base
    { x: -1.8, y: 0.55, z: -13.2, scale: 1.55, intensity: 14 },
    // Smaller fiery rubble glow beside right pillar base
    { x: 11.9, y: 0.35, z: -7.9, scale: 1.15, intensity: 10 },
  ];

  const fireLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }> = [];
  const flameSprites: Array<{
    sprite: THREE.Mesh;
    baseScaleY: number;
    baseScaleX: number;
    baseY: number;
    phase: number;
    speed: number;
  }> = [];

  const flameMatBase = new THREE.MeshBasicMaterial({
    map: flameTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const smokeMat = new THREE.MeshBasicMaterial({
    map: smokeTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  fireLocations.forEach((loc, idx) => {
    const light = new THREE.PointLight(0xff7e2b, loc.intensity, 16, 1.8);
    light.position.set(loc.x, loc.y + 1.35, loc.z + 0.5);
    group.add(light);
    fireLights.push({ light, baseIntensity: loc.intensity, phase: idx * 2.1 });

    // Crossed multi-angle flickering flame tongues (visible from every 3D orbit angle!)
    for (let k = 0; k < 4; k++) {
      const w = (0.95 + (k % 2) * 0.45) * loc.scale;
      const h = (1.6 + (k % 3) * 0.45) * loc.scale;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flameMatBase);
      const offX = (k - 1.5) * 0.38 * loc.scale;
      const offZ = ((k % 2) - 0.5) * 0.35 * loc.scale;
      plane.position.set(loc.x + offX, loc.y + h * 0.42, loc.z + offZ);
      plane.rotation.y = (k / 4) * Math.PI;
      group.add(plane);
      flameSprites.push({
        sprite: plane,
        baseScaleX: 1,
        baseScaleY: 1,
        baseY: loc.y + h * 0.42,
        phase: idx * 1.7 + k * 1.35,
        speed: 4.8 + k * 0.9,
      });
    }

    // Soft rising smoke plume puffs
    for (let s = 0; s < 2; s++) {
      const puff = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2 * loc.scale, 3.6 * loc.scale),
        smokeMat,
      );
      puff.position.set(loc.x + (s - 0.5) * 0.8, loc.y + 2.8 + s * 1.6, loc.z - 0.4);
      puff.rotation.y = s * 1.1;
      group.add(puff);
    }
  });

  // Floating golden embers drifting gently across the sunset arena
  const emberCount = 140;
  const emberPositions = new Float32Array(emberCount * 3);
  const velocities = new Float32Array(emberCount);
  const baseX = new Float32Array(emberCount);
  const phases = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    const x = (rand() - 0.5) * 28;
    const y = rand() * 11;
    const z = -15 + rand() * 24;
    emberPositions[i * 3] = x;
    emberPositions[i * 3 + 1] = y;
    emberPositions[i * 3 + 2] = z;
    baseX[i] = x;
    velocities[i] = 0.35 + rand() * 0.75;
    phases[i] = rand() * Math.PI * 2;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberMat = new THREE.PointsMaterial({
    map: emberGlowTex,
    size: 0.24,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffb85c,
  });
  const embersPoints = new THREE.Points(emberGeo, emberMat);
  embersPoints.frustumCulled = false;
  group.add(embersPoints);

  const update = (elapsed: number, delta: number, fireMult: number, ringMult: number) => {
    // Gentle Quinjet hovering bob & banking
    quinjet.position.y = 10.6 + Math.sin(elapsed * 0.9) * 0.26;
    quinjet.rotation.z = 0.14 + Math.sin(elapsed * 0.65) * 0.025;
    quinjet.rotation.x = 0.06 + Math.cos(elapsed * 0.55) * 0.015;

    // Gentle glowing ring breathing
    const ringPulse = ringMult * (0.94 + Math.sin(elapsed * 1.4) * 0.06);
    floorMaterial.emissiveIntensity = ringPulse;
    for (let i = 0; i < ringMaterials.length; i++) {
      ringMaterials[i].emissiveIntensity = ringPulse * (0.92 + (i % 2) * 0.12);
    }

    // Flickering fire lights & flame tongues
    for (const fl of fireLights) {
      const flick =
        0.84 +
        Math.sin(elapsed * 7.5 + fl.phase) * 0.12 +
        Math.sin(elapsed * 13.2 + fl.phase * 1.7) * 0.08;
      fl.light.intensity = fl.baseIntensity * flick * fireMult;
    }
    for (const f of flameSprites) {
      const sY = 0.85 + Math.sin(elapsed * f.speed + f.phase) * 0.18;
      const sX = 0.92 + Math.cos(elapsed * (f.speed * 0.85) + f.phase) * 0.09;
      f.sprite.scale.set(f.baseScaleX * sX, f.baseScaleY * sY, 1);
      f.sprite.position.y = f.baseY + (sY - 1) * 0.55;
      f.sprite.visible = fireMult > 0.05;
    }

    // Subtle sunset wind ripple on banners
    for (let i = 0; i < banners.length; i++) {
      banners[i].rotation.x = Math.sin(elapsed * 1.8 + i * 1.2) * 0.045;
    }

    // Rising golden sunset ember drift
    const pos = emberGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < emberCount; i++) {
      let y = pos.getY(i) + velocities[i] * delta;
      if (y > 11.5) y = 0.15;
      const x = baseX[i] + Math.sin(elapsed * 0.85 + phases[i]) * 0.55;
      pos.setXY(i, x, y);
    }
    pos.needsUpdate = true;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    });
  };

  return {
    group,
    quinjet,
    ringMaterials,
    floorMaterial,
    fireLights,
    flameSprites,
    banners,
    embers: { points: embersPoints, velocities, baseX, phases },
    update,
    dispose,
  };
}
