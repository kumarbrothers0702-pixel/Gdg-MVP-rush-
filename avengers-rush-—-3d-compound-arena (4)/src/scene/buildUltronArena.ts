import * as THREE from 'three';
import {
  createCryoMistTexture,
  createDetailedUltronWallTexture,
  createHazardStripeTexture,
  createHoloScreenTexture,
  createUltronLabBannerTexture,
  createUltronLabFloorTextures,
} from './ultronLabTextures';
import { createSoftGlowTexture } from './textures';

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

export interface ExtraArenaBuildResult {
  group: THREE.Group;
  update: (elapsed: number, delta: number, effectMult: number, ringMult: number) => void;
  dispose: () => void;
}

/**
 * Heavy multi-jointed industrial robotic manipulator arm matching image_57347ff2.png
 */
function buildHeavyRoboticArm(
  side: -1 | 1,
  armorMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  chromeMat: THREE.MeshStandardMaterial,
  redGlowMat: THREE.MeshStandardMaterial,
  amberGlowMat: THREE.MeshStandardMaterial,
  hazardMat: THREE.MeshStandardMaterial,
): { root: THREE.Group; shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group } {
  const root = new THREE.Group();

  // Stepped circular armored floor turret plinth with 12 bolted flange fasteners
  const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 2.1, 0.44, 24), darkMat);
  baseFlange.position.y = 0.22;
  baseFlange.receiveShadow = true;
  root.add(baseFlange);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 6), chromeMat);
    bolt.position.set(Math.cos(a) * 1.9, 0.42, Math.sin(a) * 1.9);
    root.add(bolt);
  }

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.068, 8, 36), redGlowMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.46;
  root.add(baseRing);

  const plinthDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.58, 0.96, 18), armorMat);
  plinthDrum.position.y = 0.9;
  plinthDrum.castShadow = true;
  root.add(plinthDrum);

  // Side armored hydraulic manifold junction box on turret plinth
  const manifold = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.72), darkMat);
  manifold.position.set(side * -1.48, 0.92, 0.2);
  root.add(manifold);
  const manLight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.12), amberGlowMat);
  manLight.position.set(side * -1.76, 0.94, 0.2);
  root.add(manLight);

  const collarStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.44, 0.16, 18), hazardMat);
  collarStripe.position.y = 1.28;
  root.add(collarStripe);

  // Turret swivel housing & glowing red main pivot hub
  const shoulder = new THREE.Group();
  shoulder.position.set(0, 1.72, 0);
  root.add(shoulder);

  for (const sz of [-0.54, 0.54]) {
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.32, 0.36), darkMat);
    yoke.position.set(0, 0.26, sz);
    shoulder.add(yoke);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.12), armorMat);
    guard.position.set(side * -0.1, 0.28, sz + Math.sign(sz) * 0.22);
    shoulder.add(guard);
  }
  const mainHub = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.56, 22), armorMat);
  mainHub.rotation.x = Math.PI / 2;
  mainHub.position.y = 0.36;
  shoulder.add(mainHub);

  for (const fz of [-0.82, 0.82]) {
    const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.062, 8, 24), redGlowMat);
    hubRing.position.set(0, 0.36, fz);
    shoulder.add(hubRing);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 16), chromeMat);
    innerRing.position.set(0, 0.36, fz);
    shoulder.add(innerRing);
  }

  // Lower Heavy Twin-Beam Boom with gusset plates, cross-bracing & dual chrome hydraulics
  const boomLen = 4.65;
  const boomGroup = new THREE.Group();
  boomGroup.position.set(0, 0.45, 0);
  boomGroup.rotation.z = -side * 0.48; // leans up and inward toward the center beam
  shoulder.add(boomGroup);

  const lowerMain = new THREE.Mesh(new THREE.BoxGeometry(0.96, boomLen, 0.88), armorMat);
  lowerMain.position.y = boomLen * 0.5;
  lowerMain.castShadow = true;
  boomGroup.add(lowerMain);

  // Armored beveled side rails & 4 horizontal steel gusset collars
  for (const sx of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, boomLen * 0.9, 1.1), darkMat);
    rail.position.set(sx, boomLen * 0.5, 0);
    boomGroup.add(rail);
  }
  for (let i = 0; i < 4; i++) {
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 1.16), darkMat);
    gusset.position.y = 0.85 + i * 1.05;
    boomGroup.add(gusset);
  }
  const lowerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.98), amberGlowMat);
  lowerGlow.position.set(side * -0.45, boomLen * 0.52, 0);
  boomGroup.add(lowerGlow);

  // Exposed gleaming chrome dual hydraulic piston cylinders with brass/dark collars
  for (const pz of [-0.56, 0.56]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 2.3, 12), darkMat);
    housing.position.set(side * 0.66, 1.45, pz);
    boomGroup.add(housing);
    const sealRing = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 12), hazardMat);
    sealRing.position.set(side * 0.66, 2.58, pz);
    boomGroup.add(sealRing);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.45, 12), chromeMat);
    rod.position.set(side * 0.66, 3.15, pz);
    boomGroup.add(rod);
  }

  // Dual braided curved hydraulic hoses looping over lower arm
  for (const [hz, hr] of [
    [0.45, 0.068],
    [-0.42, 0.052],
  ] as const) {
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * -0.5, 0.5, hz),
      new THREE.Vector3(side * -1.02, 2.1, hz * 1.3),
      new THREE.Vector3(side * -0.55, 4.15, hz * 0.8),
    ]);
    boomGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 18, hr, 6, false), darkMat));
  }

  // Heavy Bolted Elbow Servo Drum Joint
  const elbow = new THREE.Group();
  elbow.position.set(0, boomLen + 0.1, 0);
  elbow.rotation.z = -side * 1.24;
  boomGroup.add(elbow);

  const elbowDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 1.62, 22), darkMat);
  elbowDrum.rotation.x = Math.PI / 2;
  elbow.add(elbowDrum);

  for (const fz of [-0.84, 0.84]) {
    const eRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.064, 8, 24), redGlowMat);
    eRing.position.z = fz;
    elbow.add(eRing);
    // 6 radial servo cap fins
    for (let k = 0; k < 6; k++) {
      const ka = (k / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.12), armorMat);
      fin.position.set(Math.cos(ka) * 0.68, Math.sin(ka) * 0.68, fz);
      fin.rotation.z = ka + Math.PI / 2;
      elbow.add(fin);
    }
  }

  // Upper Tapered Articulated Forearm Boom with layered overlapping armor shrouds
  const foreLen = 5.65;
  const foreMain = new THREE.Mesh(new THREE.BoxGeometry(0.84, foreLen, 0.78), armorMat);
  foreMain.position.y = foreLen * 0.5;
  foreMain.castShadow = true;
  elbow.add(foreMain);

  for (let i = 0; i < 5; i++) {
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(1.06 - i * 0.06, 0.36, 1.0 - i * 0.06),
      i % 2 === 0 ? darkMat : armorMat,
    );
    collar.position.y = 0.78 + i * 1.08;
    elbow.add(collar);
  }
  const foreGlow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.8, 0.86), redGlowMat);
  foreGlow.position.set(side * -0.42, foreLen * 0.46, 0);
  elbow.add(foreGlow);

  // Twin side forearm pneumatic actuators
  for (const az of [-0.46, 0.46]) {
    const fPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 4.1, 10), chromeMat);
    fPiston.position.set(side * 0.56, foreLen * 0.44, az);
    elbow.add(fPiston);
    const fClamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.2), darkMat);
    fClamp.position.set(side * 0.54, 1.4, az);
    elbow.add(fClamp);
  }

  // Curved hydraulic hose along forearm back
  const fHose = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * -0.5, 0.2, -0.4),
    new THREE.Vector3(side * -0.94, 2.4, -0.35),
    new THREE.Vector3(side * -0.45, 4.95, -0.2),
  ]);
  elbow.add(new THREE.Mesh(new THREE.TubeGeometry(fHose, 16, 0.058, 6, false), darkMat));

  // Articulated Precision Wrist Sensor Collar & 3-Jaw Laser/Welder Pincer Claw
  const wrist = new THREE.Group();
  wrist.position.set(0, foreLen + 0.15, 0);
  elbow.add(wrist);

  const wristCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 0.88, 16), darkMat);
  wristCollar.position.y = 0.28;
  wrist.add(wristCollar);

  const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.048, 8, 20), redGlowMat);
  wristRing.rotation.x = Math.PI / 2;
  wristRing.position.y = 0.48;
  wrist.add(wristRing);

  // Three converging tapered welder claw fingers
  for (let j = 0; j < 3; j++) {
    const ja = (j / 3) * Math.PI * 2;
    const jawPivot = new THREE.Group();
    jawPivot.position.set(Math.cos(ja) * 0.26, 0.72, Math.sin(ja) * 0.26);
    jawPivot.rotation.y = -ja;
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.28, 6), chromeMat);
    jaw.position.set(0.06, 0.55, 0);
    jaw.rotation.z = 0.18;
    jawPivot.add(jaw);
    wrist.add(jawPivot);
  }
  const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), redGlowMat);
  tipGlow.position.y = 1.56;
  wrist.add(tipGlow);

  return { root, shoulder, elbow, wrist };
}

/**
 * Relic 1: Electric-Blue Tesseract (Space Stone Cube)
 */
function buildTesseractRelic(): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.2, 1.2),
    new THREE.MeshPhysicalMaterial({
      color: 0x3ea8ff,
      emissive: new THREE.Color(0x1f7eff),
      emissiveIntensity: 1.75,
      roughness: 0.06,
      metalness: 0.12,
      transparent: true,
      opacity: 0.68,
      clearcoat: 1.0,
    }),
  );
  g.add(outer);

  // 12 Crisp 3D glowing edge frame bars outlining the Space Stone cube
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xbaf0ff });
  const h = 0.61;
  for (const a of [-h, h]) {
    for (const b of [-h, h]) {
      const bx = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.045), edgeMat);
      bx.position.set(0, a, b);
      g.add(bx);
      const by = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.26, 0.045), edgeMat);
      by.position.set(a, 0, b);
      g.add(by);
      const bz = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 1.26), edgeMat);
      bz.position.set(a, b, 0);
      g.add(bz);
    }
  }

  // Bright nested inner plasma cube & hypercube energy diagonals
  const innerCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.56, 0.56),
    new THREE.MeshBasicMaterial({ color: 0xe6f8ff }),
  );
  g.add(innerCore);

  const diagGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-h, -h, -h),
    new THREE.Vector3(h, h, h),
    new THREE.Vector3(h, -h, -h),
    new THREE.Vector3(-h, h, h),
    new THREE.Vector3(-h, -h, h),
    new THREE.Vector3(h, h, -h),
    new THREE.Vector3(h, -h, h),
    new THREE.Vector3(-h, h, -h),
  ]);
  g.add(new THREE.LineSegments(diagGeo, new THREE.LineBasicMaterial({ color: 0xffffff })));

  // Thin tilted orbital energy halo around the Tesseract
  const orbRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.022, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0x70d8ff, transparent: true, opacity: 0.72 }),
  );
  orbRing.rotation.set(0.65, 0.4, 0.2);
  g.add(orbRing);

  g.rotation.set(0.42, 0.65, 0.2);
  return g;
}

/**
 * Relic 2: Iron Man Arc Reactor (machined bezel + 10 copper/steel coil brackets + glowing triangle core)
 */
function buildArcReactorRelic(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xb0bccb, metalness: 0.94, roughness: 0.18 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x262e3a, metalness: 0.88, roughness: 0.32 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xc27b48, metalness: 0.88, roughness: 0.26 });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: 0xd4f8ff });
  const ringGlow = new THREE.MeshStandardMaterial({
    color: 0x72dbff,
    emissive: new THREE.Color(0x2ebfff),
    emissiveIntensity: 2.5,
    roughness: 0.1,
  });

  // Outer beveled titanium chassis + back housing plate
  const backDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.16, 32), darkMetal);
  backDisc.rotation.x = Math.PI / 2;
  backDisc.position.z = -0.1;
  g.add(backDisc);

  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.13, 14, 36), metal);
  g.add(outer);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.068, 12, 36), ringGlow);
  g.add(glowRing);

  // 10 dual-part radial copper & steel electromagnetic coil brackets + micro bolts
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const coil = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.28, 0.24), darkMetal);
    coil.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
    coil.rotation.z = a + Math.PI / 2;
    g.add(coil);

    const winding = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.26), copper);
    winding.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.01);
    winding.rotation.z = a + Math.PI / 2;
    g.add(winding);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 6), metal);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a + 0.31) * 0.84, Math.sin(a + 0.31) * 0.84, 0.02);
    g.add(bolt);
  }

  // Central beveled glowing inverted triangle core
  const triShape = new THREE.Shape();
  triShape.moveTo(0, -0.46);
  triShape.lineTo(0.44, 0.3);
  triShape.lineTo(-0.44, 0.3);
  triShape.closePath();

  const triFrame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(triShape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.032, bevelThickness: 0.032 }),
    cyanGlow,
  );
  triFrame.position.z = -0.05;
  g.add(triFrame);

  const innerTri = new THREE.Mesh(new THREE.CircleGeometry(0.18, 3), darkMetal);
  innerTri.rotation.z = -Math.PI / 2;
  innerTri.position.z = 0.14;
  g.add(innerTri);

  return g;
}

/**
 * Relic 3: Purple Power / Reality Faceted Crystal Cluster with secondary angled shards & containment ring
 */
function buildPurpleCrystalRelic(): THREE.Group {
  const g = new THREE.Group();
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xa64dff,
    emissive: new THREE.Color(0x8822ff),
    emissiveIntensity: 1.65,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xf8dcff });

  // Hero double-terminated hexagonal central spire
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.08, 6), crystalMat);
  top.position.y = 0.54;
  g.add(top);

  const bot = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.98, 6), crystalMat);
  bot.rotation.x = Math.PI;
  bot.position.y = -0.49;
  g.add(bot);

  const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
  g.add(inner);

  // 4 Secondary angled cluster crystals erupting asymmetrically from the core
  const clusterSpecs: Array<[number, number, number, number, number, number]> = [
    [-0.36, 0.14, 0.18, 0.22, 0.85, 0.42],
    [0.34, 0.05, 0.2, 0.2, 0.78, -0.38],
    [0.14, 0.28, -0.28, 0.18, 0.72, 0.26],
    [-0.22, -0.22, -0.2, 0.19, 0.68, -0.46],
  ];
  for (const [cx, cy, cz, cr, ch, rz] of clusterSpecs) {
    const cg = new THREE.Group();
    const sTop = new THREE.Mesh(new THREE.ConeGeometry(cr, ch, 6), crystalMat);
    sTop.position.y = ch * 0.5;
    cg.add(sTop);
    const sBot = new THREE.Mesh(new THREE.ConeGeometry(cr, ch * 0.65, 6), crystalMat);
    sBot.rotation.x = Math.PI;
    sBot.position.y = -ch * 0.32;
    cg.add(sBot);
    cg.position.set(cx, cy, cz);
    cg.rotation.z = rz;
    g.add(cg);
  }

  // Orbiting violet containment energy ring
  const vRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.02, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0xdf9cff, transparent: true, opacity: 0.72 }),
  );
  vRing.rotation.set(1.1, 0.3, -0.2);
  g.add(vRing);

  return g;
}

/**
 * Relic 4: Gleaming Golden Infinity Gauntlet with articulated segmented fingers & all 6 Infinity Stones!
 */
function buildInfinityGauntletRelic(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab93f,
    metalness: 0.96,
    roughness: 0.18,
  });
  const trimGold = new THREE.MeshStandardMaterial({
    color: 0xba8216,
    metalness: 0.92,
    roughness: 0.28,
  });

  // Heavy flared armored forearm cuff with raised engraved band trim
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.43, 0.94, 14), goldMat);
  cuff.position.y = -0.4;
  g.add(cuff);

  for (const ry of [-0.78, -0.42, -0.08]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47 - Math.abs(ry + 0.4) * 0.03, 0.045, 8, 22), trimGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    g.add(ring);
  }

  // Sculpted armored palm & beveled knuckle plate
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.48), goldMat);
  palm.position.set(0, 0.26, 0.02);
  g.add(palm);

  const knuckleBar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.52), trimGold);
  knuckleBar.position.set(0, 0.58, 0.04);
  g.add(knuckleBar);

  // 4 Segmented articulated golden armored fingers (proximal + distal curled phalanges!)
  const fingerX = [-0.31, -0.1, 0.11, 0.31];
  const fingerH = [0.34, 0.42, 0.39, 0.3];
  for (let i = 0; i < 4; i++) {
    const fg = new THREE.Group();
    fg.position.set(fingerX[i], 0.64, 0.05);
    const prox = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, fingerH[i], 8), goldMat);
    prox.position.y = fingerH[i] * 0.5;
    prox.rotation.x = 0.22;
    fg.add(prox);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 8), trimGold);
    joint.position.set(0, fingerH[i], 0.05);
    fg.add(joint);

    const dist = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.086, fingerH[i] * 0.72, 8), goldMat);
    dist.position.set(0, fingerH[i] + fingerH[i] * 0.3, 0.14);
    dist.rotation.x = 0.56;
    fg.add(dist);
    g.add(fg);
  }

  // Segmented angled armored thumb
  const thumbGroup = new THREE.Group();
  thumbGroup.position.set(-0.46, 0.12, 0.14);
  thumbGroup.rotation.set(0.24, 0, 0.76);
  const tProx = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.112, 0.34, 8), goldMat);
  tProx.position.y = 0.17;
  thumbGroup.add(tProx);
  const tDist = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.094, 0.26, 8), goldMat);
  tDist.position.set(0, 0.44, 0.06);
  tDist.rotation.x = 0.42;
  thumbGroup.add(tDist);
  g.add(thumbGroup);

  // All 6 vibrant glowing Infinity Stones seated cleanly inside raised gold bezels!
  const stones: Array<[number, number, number, number, number]> = [
    [-0.31, 0.58, 0.3, 0x3ea8ff, 0.076], // Space (Blue)
    [-0.1, 0.62, 0.3, 0xc04dff, 0.08], // Power (Purple)
    [0.11, 0.6, 0.3, 0xff2f3b, 0.078], // Reality (Red)
    [0.31, 0.56, 0.3, 0xff942e, 0.074], // Soul (Orange)
    [-0.5, 0.34, 0.26, 0x36ff82, 0.072], // Time (Green - thumb)
    [0.0, 0.26, 0.29, 0xffe44d, 0.132], // Mind (Yellow - large center!)
  ];
  for (const [sx, sy, sz, col, sr] of stones) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(sr * 1.12, 0.024, 6, 16), trimGold);
    bezel.position.set(sx, sy, sz - 0.015);
    g.add(bezel);

    const sMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(col),
      emissiveIntensity: 2.8,
      roughness: 0.04,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(sr, 1), sMat);
    gem.position.set(sx, sy, sz);
    g.add(gem);
  }

  return g;
}

/**
 * Glass Containment Pod with chamfered armored hood, base screen, corner pillars & floating relic
 */
function buildArtifactPod(
  relic: THREE.Group,
  accentHex: number,
  screenTex: THREE.CanvasTexture,
  armorMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  glassMat: THREE.MeshPhysicalMaterial,
): { group: THREE.Group; relic: THREE.Group; podLight: THREE.PointLight } {
  const g = new THREE.Group();

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });

  // Heavy stepped base housing
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.72, 2.35), darkMat);
  base1.position.y = 0.36;
  base1.receiveShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.85, 2.1), armorMat);
  base2.position.y = 1.12;
  g.add(base2);

  // Embedded front angled diagnostic screen
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.78, 0.78),
    new THREE.MeshBasicMaterial({ map: screenTex }),
  );
  screen.position.set(0, 1.05, 1.08);
  screen.rotation.x = -0.22;
  g.add(screen);

  // Glowing lower perimeter bar
  const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.12), accentMat);
  lowerBar.position.set(0, 1.56, 1.02);
  g.add(lowerBar);

  // Heavy beveled upper containment hood cap
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.82, 2.32), armorMat);
  hood.position.y = 5.45;
  hood.castShadow = true;
  g.add(hood);

  const capTrim = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.22, 1.95), darkMat);
  capTrim.position.y = 5.92;
  g.add(capTrim);

  // 4 Armored vertical structural corner columns
  for (const [cx, cz] of [
    [-1.08, -0.92],
    [1.08, -0.92],
    [-1.08, 0.92],
    [1.08, 0.92],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.62, 0.24), darkMat);
    post.position.set(cx, 3.35, cz);
    g.add(post);
  }

  // Interior subtle glowing rim light disc below relic
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 0.1, 20), accentMat);
  pad.position.y = 1.62;
  g.add(pad);

  // Place relic centered inside chamber
  relic.position.y = 3.45;
  g.add(relic);

  // Soft colored bounce light casting relic color onto arena steel floor!
  const podLight = new THREE.PointLight(accentHex, 15, 13, 1.5);
  podLight.position.set(0, 3.1, 1.35);
  g.add(podLight);

  // Translucent physical glass housing cylinder (clean depthWrite=false sorting)
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 3.55, 24, 1, true), glassMat);
  glass.position.y = 3.35;
  glass.renderOrder = 3;
  g.add(glass);

  return { group: g, relic, podLight };
}

function buildConsoleKiosk(
  screenTex: THREE.CanvasTexture,
  darkMat: THREE.MeshStandardMaterial,
  armorMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.05, 1.05), darkMat);
  base.position.y = 0.52;
  g.add(base);

  const head = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 1.28), armorMat);
  head.position.set(0, 1.15, 0.12);
  head.rotation.x = 0.42;
  g.add(head);

  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 1.02),
    new THREE.MeshBasicMaterial({ map: screenTex }),
  );
  scr.position.set(0, 1.28, 0.16);
  scr.rotation.x = -Math.PI / 2 + 0.42;
  g.add(scr);

  return g;
}

export function buildUltronCitadelArena(maxAnisotropy: number): ExtraArenaBuildResult {
  const group = new THREE.Group();
  const rand = mulberry32(201505);
  const disposables: Array<{ dispose: () => void }> = [];

  const floorTex = createUltronLabFloorTextures(maxAnisotropy);
  const bannerTex = createUltronLabBannerTexture(maxAnisotropy);
  const wallTex = createDetailedUltronWallTexture(maxAnisotropy);
  const hazardTex = createHazardStripeTexture(maxAnisotropy);
  const cyanScr = createHoloScreenTexture('cyan', 101, maxAnisotropy);
  const amberScr = createHoloScreenTexture('amber', 202, maxAnisotropy);
  const sparkTex = createSoftGlowTexture('rgba(255, 180, 175, 1)', 'rgba(255, 36, 48, 0.48)');
  const mistTex = createCryoMistTexture();

  // Exact cropped Ultron skull banner textures straight from image_57347ff2.png
  const texLoader = new THREE.TextureLoader();
  const loadUltronBanner = (url: string) => {
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    return t;
  };
  const exactUltronLeftBanner = loadUltronBanner('/assets/arenas/details/ultron_banner_left_flat.png');
  const exactUltronRightBanner = loadUltronBanner('/assets/arenas/details/ultron_banner_right_flat.png');

  disposables.push(
    floorTex.map,
    floorTex.emissiveMap,
    floorTex.roughnessMap,
    floorTex.bumpMap,
    bannerTex,
    exactUltronLeftBanner,
    exactUltronRightBanner,
    wallTex,
    hazardTex,
    cyanScr,
    amberScr,
    sparkTex,
    mistTex,
  );

  // Core industrial PBR materials
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x161a21,
    metalness: 0.88,
    roughness: 0.36,
  });
  const armorSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b424f,
    metalness: 0.82,
    roughness: 0.28,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd8,
    metalness: 0.96,
    roughness: 0.16,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.65,
    metalness: 0.35,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    color: 0x8e98aa,
    metalness: 0.72,
    roughness: 0.48,
    side: THREE.BackSide,
  });
  const redGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff3b46,
    emissive: new THREE.Color(0xff1e2c),
    emissiveIntensity: 2.35,
    roughness: 0.15,
  });
  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffa642,
    emissive: new THREE.Color(0xff7218),
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });
  const redCoreMat = new THREE.MeshBasicMaterial({ color: 0xff6b72 });
  const cyanStripMat = new THREE.MeshBasicMaterial({ color: 0xcceeff });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaad4ff,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 1. ARENA DECK WITH GLOWING RED "A" + HAZARD APRON + FOREGROUND GRATES & CABLES
  const outerFloor = new THREE.Mesh(
    new THREE.CircleGeometry(24, 64),
    new THREE.MeshStandardMaterial({ color: 0x101318, metalness: 0.76, roughness: 0.45 }),
  );
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.35;
  outerFloor.receiveShadow = true;
  group.add(outerFloor);

  const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    emissive: new THREE.Color(0xff2c38),
    emissiveMap: floorTex.emissiveMap,
    emissiveIntensity: 2.1,
    roughnessMap: floorTex.roughnessMap,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.28,
    metalness: 0.8,
  });
  const arenaTop = new THREE.Mesh(new THREE.CircleGeometry(9.85, 72), floorMaterial);
  arenaTop.rotation.x = -Math.PI / 2;
  arenaTop.receiveShadow = true;
  group.add(arenaTop);

  // Outer industrial steel apron ring
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(10.05, 10.95, 0.56, 72), darkSteelMat);
  apron.position.y = -0.29;
  group.add(apron);

  // Raised 3D crimson concentric rings
  const ringMats: THREE.MeshStandardMaterial[] = [];
  for (const [r, tube] of [
    [8.94, 0.08],
    [8.22, 0.04],
    [6.42, 0.048],
    [3.34, 0.055],
  ]) {
    const rm = redGlowMat.clone();
    ringMats.push(rm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 96), rm);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.016;
    group.add(ring);
  }

  // Foreground recessed glowing amber-orange industrial floor vent grates + heavy cables
  const grateAngles = [Math.PI * 0.36, Math.PI * 0.44, Math.PI * 0.56, Math.PI * 0.64];
  for (const a of grateAngles) {
    const gx = Math.cos(a) * 10.6;
    const gz = Math.sin(a) * 10.6;
    const gFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.72), darkSteelMat);
    gFrame.position.set(gx, -0.02, gz);
    gFrame.rotation.y = -a + Math.PI / 2;
    group.add(gFrame);

    const gGlow = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.42), amberGlowMat);
    gGlow.position.set(gx, 0.03, gz);
    gGlow.rotation.y = -a + Math.PI / 2;
    group.add(gGlow);
  }

  // Flanking tubular steel safety guardrails along far-left and far-right foreground rim
  for (const side of [-1, 1]) {
    const railGroup = new THREE.Group();
    const rx = side * 12.6;
    const rz = 3.2;
    for (const py of [0.55, 1.02]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.2, 8), armorSteelMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(0, py, 0);
      railGroup.add(bar);
    }
    for (const pz of [-2.4, 0, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.1, 8), darkSteelMat);
      post.position.set(0, 0.55, pz);
      railGroup.add(post);
    }
    railGroup.position.set(rx, -0.1, rz);
    railGroup.rotation.y = side * -0.45;
    group.add(railGroup);
  }

  // 2. ENCLOSED INDUSTRIAL BUNKER ROTUNDA
  const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(21.5, 21.5, 20.5, 48, 1, true), wallMat);
  rotunda.position.y = 9.8;
  group.add(rotunda);

  const ceiling = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 22, 48),
    new THREE.MeshStandardMaterial({ color: 0x0c0f15, metalness: 0.8, roughness: 0.5, side: THREE.DoubleSide }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 19.6;
  group.add(ceiling);

  // Heavy structural vertical wall pilasters around chamber (InstancedMesh)
  const colGeo = new THREE.BoxGeometry(1.32, 20.0, 1.75);
  const cols = new THREE.InstancedMesh(colGeo, armorSteelMat, 16);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 20.2, 9.6, Math.sin(a) * 20.2);
    dummy.rotation.set(0, -a + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cols.setMatrixAt(i, dummy.matrix);
  }
  cols.instanceMatrix.needsUpdate = true;
  cols.computeBoundingSphere();
  group.add(cols);

  // Catwalk rings
  for (const ry of [9.6, 15.2]) {
    const cat = new THREE.Mesh(new THREE.TorusGeometry(19.4, 0.36, 8, 64), darkSteelMat);
    cat.rotation.x = Math.PI / 2;
    cat.position.y = ry;
    group.add(cat);
  }

  // Cool blue-white upper skylight LED light banks (exact contrast from reference!)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const led = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.62, 0.16), cyanStripMat);
    led.position.set(Math.cos(a) * 18.7, 15.8, Math.sin(a) * 18.7);
    led.rotation.y = -a + Math.PI / 2;
    group.add(led);
  }

  // Warm amber-red vertical wall bulkhead lamps flanking far-left & far-right
  for (const side of [-1, 1]) {
    for (const [angOff, ly] of [
      [-0.22, 4.2],
      [0.05, 8.8],
    ]) {
      const a = (side < 0 ? Math.PI : 0) + side * (0.45 + angOff);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 0.18), amberGlowMat);
      lamp.position.set(Math.cos(a) * 18.8, ly, Math.sin(a) * 18.8);
      lamp.rotation.y = -a + Math.PI / 2;
      group.add(lamp);
    }
  }

  // Two Hanging Wall Diagnostic Monitors (far-left cyan, far-right amber-red!)
  for (const [side, scr] of [
    [-1, cyanScr],
    [1, amberScr],
  ] as const) {
    const mGroup = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.15, 0.22), darkSteelMat);
    mGroup.add(frame);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(3.18, 1.84),
      new THREE.MeshBasicMaterial({ map: scr }),
    );
    face.position.z = 0.13;
    mGroup.add(face);
    mGroup.position.set(side * 16.4, 4.6, -2.5);
    mGroup.rotation.y = side * -1.15;
    group.add(mGroup);
  }

  // 3. CENTRAL BACK STAIRCASE + CONSOLE KIOSKS + BEAM PEDESTAL
  const pedGroup = new THREE.Group();
  pedGroup.position.set(0, 0, -10.8);
  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.65, 32), darkSteelMat);
  altarBase.position.y = 0.32;
  pedGroup.add(altarBase);
  const altarRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.08, 8, 48), redGlowMat);
  altarRing.rotation.x = Math.PI / 2;
  altarRing.position.y = 0.66;
  pedGroup.add(altarRing);
  group.add(pedGroup);

  // Front central 3-step wide staircase with glowing amber-red riser strips!
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.6 - i * 0.2, 0.22, 0.72), darkSteelMat);
    step.position.set(0, 0.11 + i * 0.2, -7.8 - i * 0.68);
    group.add(step);
    const riserGlow = new THREE.Mesh(new THREE.BoxGeometry(3.2 - i * 0.2, 0.05, 0.06), amberGlowMat);
    riserGlow.position.set(0, 0.12 + i * 0.2, -7.42 - i * 0.68);
    group.add(riserGlow);
  }

  // Flanking angled Command Console Kiosks directly in front of the inner pods
  const leftKiosk = buildConsoleKiosk(cyanScr, darkSteelMat, armorSteelMat);
  leftKiosk.position.set(-4.3, 0, -8.3);
  leftKiosk.rotation.y = 0.38;
  group.add(leftKiosk);

  const rightKiosk = buildConsoleKiosk(amberScr, darkSteelMat, armorSteelMat);
  rightKiosk.position.set(4.3, 0, -8.3);
  rightKiosk.rotation.y = -0.38;
  group.add(rightKiosk);

  // Flanking glowing red vertical stair bollards
  for (const sx of [-6.8, 6.8]) {
    const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.55, 0.45), darkSteelMat);
    bollard.position.set(sx, 0.78, -6.8);
    group.add(bollard);
    const bGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.5), redGlowMat);
    bGlow.position.set(sx, 0.85, -6.8);
    group.add(bGlow);
  }

  // 4. OVERHEAD SUSPENDED REACTOR CORE + 20 CURVING UMBILICAL CABLES + 5-RING HOLO BEAM!
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 10.2, -10.8);

  const upperDrum = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 4.4, 5.2, 24), darkSteelMat);
  upperDrum.position.y = 4.2;
  coreGroup.add(upperDrum);

  const midShroud = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 3.3, 2.4, 20), armorSteelMat);
  midShroud.position.y = 1.4;
  coreGroup.add(midShroud);

  const coreHazard = new THREE.Mesh(new THREE.CylinderGeometry(4.48, 4.48, 0.45, 24), hazardMat);
  coreHazard.position.y = 2.6;
  coreGroup.add(coreHazard);

  // Rotating lower armored cooling fin ring
  const coreRotator = new THREE.Group();
  const rMain = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.34, 10, 36), armorSteelMat);
  rMain.rotation.x = Math.PI / 2;
  coreRotator.add(rMain);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.75), darkSteelMat);
    fin.position.set(Math.cos(a) * 3.85, 0.4, Math.sin(a) * 3.85);
    fin.rotation.y = -a;
    coreRotator.add(fin);
  }
  const emitOuter = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.14, 10, 48), redGlowMat);
  emitOuter.rotation.x = Math.PI / 2;
  emitOuter.position.y = -0.25;
  coreRotator.add(emitOuter);
  coreGroup.add(coreRotator);

  const emitInner = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.12, 10, 40), redGlowMat);
  emitInner.rotation.x = Math.PI / 2;
  emitInner.position.y = -0.45;
  coreGroup.add(emitInner);

  // 20 Sweeping black power umbilical hoses draping from ceiling vault into reactor!
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r0 = 3.85 + (i % 2) * 0.4;
    const rMid = 6.2 + (i % 3) * 0.85;
    const rTop = 7.4 + (i % 2) * 1.4;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * r0, 1.8 + (i % 2) * 0.6, Math.sin(a) * r0),
      new THREE.Vector3(Math.cos(a) * rMid, 3.8 + (i % 3) * 0.9, Math.sin(a) * rMid),
      new THREE.Vector3(Math.cos(a) * rTop, 9.6, Math.sin(a) * rTop),
    ]);
    const hose = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.08 + (i % 3) * 0.03, 6, false),
      darkSteelMat,
    );
    coreGroup.add(hose);
  }

  // Translucent Crimson Containment Beam Column
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff2b38,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 9.8, 24, 1, true), beamMat);
  beamCore.position.y = -5.2;
  coreGroup.add(beamCore);

  const beamInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.45, 9.8, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xff989e,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beamInner.position.y = -5.2;
  coreGroup.add(beamInner);

  // 5 Crisp Rotating Holographic Red Data Rings stacked cleanly inside the vertical beam!
  const holoRings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const hr = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.038, 6, 48), redCoreMat);
    hr.rotation.x = Math.PI / 2;
    hr.position.y = -1.6 - i * 1.65;
    coreGroup.add(hr);
    holoRings.push(hr);
  }
  group.add(coreGroup);

  const coreLight = new THREE.PointLight(0xff2936, 36, 30, 1.45);
  coreLight.position.set(0, 4.4, -9.8);
  group.add(coreLight);

  // 5. TWO COLOSSAL HEAVY INDUSTRIAL ROBOTIC MANIPULATOR ARMS
  const leftArm = buildHeavyRoboticArm(
    1,
    armorSteelMat,
    darkSteelMat,
    chromeMat,
    redGlowMat,
    amberGlowMat,
    hazardMat,
  );
  leftArm.root.position.set(-10.8, 0, -5.8);
  leftArm.root.rotation.y = 0.52;
  group.add(leftArm.root);

  const rightArm = buildHeavyRoboticArm(
    -1,
    armorSteelMat,
    darkSteelMat,
    chromeMat,
    redGlowMat,
    amberGlowMat,
    hazardMat,
  );
  rightArm.root.position.set(10.8, 0, -5.8);
  rightArm.root.rotation.y = -0.52;
  group.add(rightArm.root);

  // 6. FOUR ICONIC GLASS CONTAINMENT PODS (Tesseract, Arc Reactor, Purple Crystal, Infinity Gauntlet!)
  const podDefs: Array<{
    relic: THREE.Group;
    x: number;
    z: number;
    ry: number;
    accent: number;
    screen: THREE.CanvasTexture;
    spinSpeed: number;
  }> = [
    {
      relic: buildTesseractRelic(),
      x: -7.5,
      z: -10.8,
      ry: 0.45,
      accent: 0x3ea8ff,
      screen: cyanScr,
      spinSpeed: 0.55,
    },
    {
      relic: buildArcReactorRelic(),
      x: -3.9,
      z: -12.6,
      ry: 0.24,
      accent: 0x72dbff,
      screen: cyanScr,
      spinSpeed: 0.4,
    },
    {
      relic: buildPurpleCrystalRelic(),
      x: 3.9,
      z: -12.6,
      ry: -0.24,
      accent: 0xb64dff,
      screen: amberScr,
      spinSpeed: 0.65,
    },
    {
      relic: buildInfinityGauntletRelic(),
      x: 7.5,
      z: -10.8,
      ry: -0.45,
      accent: 0xffc642,
      screen: amberScr,
      spinSpeed: 0.35,
    },
  ];

  const pods = podDefs.map((d) => {
    const p = buildArtifactPod(d.relic, d.accent, d.screen, armorSteelMat, darkSteelMat, glassMat);
    p.group.position.set(d.x, 0, d.z);
    p.group.rotation.y = d.ry;
    group.add(p.group);
    return { ...p, spinSpeed: d.spinSpeed };
  });

  // Overhead horizontal conduit pipe bundles encircling the back bunker wall behind pods
  for (const [py, pr] of [
    [6.4, 0.22],
    [7.05, 0.16],
    [7.58, 0.14],
  ]) {
    const conduit = new THREE.Mesh(
      new THREE.TorusGeometry(19.9, pr, 8, 64, Math.PI * 1.15),
      darkSteelMat,
    );
    conduit.rotation.x = Math.PI / 2;
    conduit.rotation.z = Math.PI * 0.92;
    conduit.position.y = py;
    group.add(conduit);
  }

  // 7. HANGING EXACT-REFERENCE CRIMSON ULTRON SKULL BANNERS (swallowtail V-tip + LED rail!)
  const makeUltronBannerGeo = (w: number, h: number, notchDepth: number) => {
    const geo = new THREE.PlaneGeometry(w, h, 6, 12);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const normX = Math.abs(x) / (w * 0.5);
      const tFromTop = (h * 0.5 - y) / h;
      if (tFromTop > 0.78) {
        const p = (tFromTop - 0.78) / 0.22;
        pos.setY(i, y - (1 - normX) * notchDepth * p);
      }
    }
    geo.computeVertexNormals();
    return geo;
  };
  const uBannerGeo = makeUltronBannerGeo(3.65, 8.2, 1.35);

  const banners: THREE.Mesh[] = [];
  for (const [bx, bz, ry, tex] of [
    [-13.8, -7.6, 0.58, exactUltronLeftBanner],
    [13.8, -7.6, -0.58, exactUltronRightBanner],
  ] as const) {
    const bWrap = new THREE.Group();
    bWrap.position.set(bx, 11.1, bz);
    bWrap.rotation.y = ry;

    // Armored horizontal mounting rod & glowing red top edge strip matching image_57347ff2.png
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.1, 10), armorSteelMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 4.15;
    bWrap.add(rod);
    const topLed = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 0.12), redGlowMat);
    topLed.position.set(0, 4.18, 0.14);
    bWrap.add(topLed);

    // Unlit exact-color material so the Ultron skull face and crimson banner stay pixel-exact
    const b = new THREE.Mesh(
      uBannerGeo,
      new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
      }),
    );
    bWrap.add(b);
    group.add(bWrap);
    banners.push(b);
  }

  // 8. LOW SWIRLING CRYO-MIST AROUND POD BASES & TURRETS
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistPlumes: Array<{ mesh: THREE.Mesh; baseX: number; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 3.6), mistMat);
    const bx = (i - 2.5) * 4.8;
    mp.position.set(bx, 1.35, -7.2 - (i % 2) * 2.2);
    group.add(mp);
    mistPlumes.push({ mesh: mp, baseX: bx, phase: i * 1.1 });
  }

  // Rising crimson energy sparks around beam
  const sparkCount = 140;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel = new Float32Array(sparkCount);
  const sparkPhase = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 0.5 + rand() * 3.8;
    sparkPos[i * 3] = Math.cos(a) * rad;
    sparkPos[i * 3 + 1] = rand() * 10.2;
    sparkPos[i * 3 + 2] = -10.8 + Math.sin(a) * rad;
    sparkVel[i] = 0.7 + rand() * 1.3;
    sparkPhase[i] = rand() * Math.PI * 2;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkPoints = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      map: sparkTex,
      size: 0.22,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xff424e,
    }),
  );
  sparkPoints.frustumCulled = false;
  group.add(sparkPoints);

  const update = (elapsed: number, delta: number, effectMult: number, ringMult: number) => {
    // Rotating reactor drum ring
    coreRotator.rotation.y = elapsed * 0.32;

    // 5 Holographic rings pulsing gently up & down + scale breathing
    holoRings.forEach((hr, idx) => {
      hr.position.y = -1.6 - idx * 1.65 + Math.sin(elapsed * 1.8 + idx * 0.8) * 0.14;
      const sc = 0.96 + Math.sin(elapsed * 2.4 + idx) * 0.05;
      hr.scale.set(sc, sc, 1);
    });

    // Subtle synchronized scanning articulation on both colossal robotic arms
    const sway = Math.sin(elapsed * 0.85) * 0.04;
    leftArm.shoulder.rotation.y = sway * 1.2;
    leftArm.elbow.rotation.z = -1.24 + sway;
    leftArm.wrist.rotation.z = Math.sin(elapsed * 1.6) * 0.05;

    rightArm.shoulder.rotation.y = -sway * 1.2;
    rightArm.elbow.rotation.z = 1.24 - sway;
    rightArm.wrist.rotation.z = -Math.sin(elapsed * 1.6 + 0.5) * 0.05;

    // All 4 iconic relics gently levitating & rotating inside their glass pods!
    pods.forEach((p, idx) => {
      p.relic.position.y = 3.45 + Math.sin(elapsed * 1.5 + idx * 1.3) * 0.14;
      if (idx === 1 || idx === 3) {
        // Arc Reactor & Infinity Gauntlet face forward with graceful sway
        p.relic.rotation.y = Math.sin(elapsed * 0.9 + idx) * 0.32;
      } else {
        // Tesseract & Purple Crystal spin smoothly 360°
        p.relic.rotation.y += p.spinSpeed * delta;
      }
      p.podLight.intensity = (14 + Math.sin(elapsed * 2.2 + idx) * 2.5) * effectMult;
    });

    // Low cryo-mist drifting softly
    mistPlumes.forEach((m) => {
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.35 + m.phase) * 1.25;
    });

    // Banners swaying softly
    banners.forEach((b, idx) => {
      b.rotation.x = Math.sin(elapsed * 1.4 + idx * 1.6) * 0.035;
    });

    // Core beam & floor glow pulse
    const pulse = 0.9 + Math.sin(elapsed * 3.8) * 0.1;
    coreLight.intensity = 36 * pulse * effectMult;
    beamMat.opacity = (0.36 + Math.sin(elapsed * 4.5) * 0.08) * Math.min(1.25, effectMult);
    floorMaterial.emissiveIntensity = ringMult * (0.95 + Math.sin(elapsed * 1.6) * 0.06);
    ringMats.forEach((m) => (m.emissiveIntensity = ringMult * 1.05));

    // Rising crimson sparks
    const pos = sparkGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      let y = pos.getY(i) + sparkVel[i] * delta;
      if (y > 10.2) y = 0.6;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(elapsed * 1.6 + sparkPhase[i]) * 0.006);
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
