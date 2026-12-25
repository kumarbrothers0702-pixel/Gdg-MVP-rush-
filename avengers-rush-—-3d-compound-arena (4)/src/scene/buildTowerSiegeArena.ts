import * as THREE from 'three';
import type { ExtraArenaBuildResult } from './buildUltronArena';
import {
  createChryslerCrownTexture,
  createDamagedConcreteTexture,
  createDamagedSkyscraperTexture,
  createMothershipBeamTexture,
  createSiegeBannerTexture,
  createSiegeFireTexture,
  createSiegeOuterPlazaTextures,
  createSiegePadTextures,
  createSiegeSmokeTexture,
  createSkyscraperWindowTexture,
  createTowerFacadeTexture,
  createTowerLobbyTexture,
  createWarPortalTexture,
} from './towerSiegeTextures';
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

/**
 * Extruded 3D Avengers "A" emblem with beveled gold metallic faces for Avengers Tower
 */
function build3DAvengersLogo(
  goldMat: THREE.MeshStandardMaterial,
  darkBackingMat: THREE.MeshStandardMaterial,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  // Outer broken circle ring
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, 1.55, Math.PI * 0.44, Math.PI * 1.94, false);
  ringShape.absarc(0, 0, 1.24, Math.PI * 1.94, Math.PI * 0.44, true);
  ringShape.closePath();

  const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 32,
  });
  ringGeo.translate(0, 0, -0.14);
  g.add(new THREE.Mesh(ringGeo, goldMat));

  // Slanted iconic A leg + vertical spine
  const aShape = new THREE.Shape();
  aShape.moveTo(0.18, 1.88);
  aShape.lineTo(0.68, 1.88);
  aShape.lineTo(0.68, -0.82);
  aShape.lineTo(0.24, -0.82);
  aShape.lineTo(0.24, 0.56);
  aShape.lineTo(-0.74, -1.78);
  aShape.lineTo(-1.32, -1.78);
  aShape.closePath();

  const aGeo = new THREE.ExtrudeGeometry(aShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  aGeo.translate(0, 0, -0.17);
  g.add(new THREE.Mesh(aGeo, goldMat));

  // Crossbar arrow
  const crossShape = new THREE.Shape();
  crossShape.moveTo(-0.28, -0.22);
  crossShape.lineTo(0.68, -0.22);
  crossShape.lineTo(1.1, -0.58);
  crossShape.lineTo(0.68, -0.92);
  crossShape.lineTo(-0.28, -0.92);
  crossShape.closePath();

  const crossGeo = new THREE.ExtrudeGeometry(crossShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  crossGeo.translate(0, 0, -0.16);
  g.add(new THREE.Mesh(crossGeo, goldMat));

  // Lower right detached arrow point
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0.24, -1.04);
  tailShape.lineTo(0.88, -1.04);
  tailShape.lineTo(0.24, -1.68);
  tailShape.closePath();

  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  tailGeo.translate(0, 0, -0.15);
  g.add(new THREE.Mesh(tailGeo, goldMat));

  // Subtle dark standoff brackets connecting the glowing logo cleanly to the glass facade
  const mount1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.72), darkBackingMat);
  mount1.position.set(0.45, 0.6, -0.36);
  g.add(mount1);
  const mount2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.72), darkBackingMat);
  mount2.position.set(-0.6, -0.8, -0.36);
  g.add(mount2);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Composite wrecked/burned vehicle husk (chassis, cabin, wheel wells, bumper) for battleground perimeter
 */
function buildWreckedVehicle(
  bodyMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  glassMat: THREE.MeshStandardMaterial,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 1.56), bodyMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 1.4), bodyMat);
  cabin.position.set(-0.18, 1.16, 0);
  cabin.rotation.z = 0.04;
  cabin.castShadow = true;
  g.add(cabin);

  // Cracked darkened windows inset
  const winBand = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.42, 1.44), glassMat);
  winBand.position.set(-0.18, 1.14, 0);
  g.add(winBand);

  // Hood dent plate & bumpers
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 1.48), darkMat);
  hood.position.set(1.18, 0.96, 0);
  hood.rotation.z = -0.09;
  g.add(hood);

  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.62), darkMat);
  bumperF.position.set(1.74, 0.36, 0);
  bumperF.rotation.x = 0.08;
  g.add(bumperF);

  const bumperR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.6), darkMat);
  bumperR.position.set(-1.72, 0.38, 0);
  g.add(bumperR);

  // 4 charred wheel drums
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
  wheelGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.08, 0.78],
    [-1.08, -0.78],
    [1.04, 0.78],
    [1.04, -0.78],
  ] as const) {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(wx, 0.32, wz);
    g.add(w);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Multi-tiered Chitauri/alien mothership carrier with glowing blue reactor beam
 */
function buildMothership(
  hullMat: THREE.MeshStandardMaterial,
  darkTrimMat: THREE.MeshStandardMaterial,
  blueCoreMat: THREE.MeshStandardMaterial,
  beamTex: THREE.CanvasTexture,
  glowTex: THREE.CanvasTexture,
): {
  root: THREE.Group;
  reactorRing: THREE.Mesh;
  beamOuter: THREE.Mesh;
  beamInner: THREE.Mesh;
  podLights: THREE.Mesh[];
  glowSprite: THREE.Sprite;
} {
  const root = new THREE.Group();
  const podLights: THREE.Mesh[] = [];

  // Primary wide saucer hull (Lathe profile for authentic sculpted sci-fi silhouette)
  const hullPts = [
    new THREE.Vector2(0.0, -1.35),
    new THREE.Vector2(1.4, -1.2),
    new THREE.Vector2(3.1, -0.82),
    new THREE.Vector2(5.4, -0.35),
    new THREE.Vector2(6.9, -0.05),
    new THREE.Vector2(7.35, 0.22),
    new THREE.Vector2(6.1, 0.65),
    new THREE.Vector2(4.2, 1.05),
    new THREE.Vector2(2.4, 1.48),
    new THREE.Vector2(1.1, 1.65),
    new THREE.Vector2(0.0, 1.72),
  ];
  const hullGeo = new THREE.LatheGeometry(hullPts, 28);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.scale.set(1.06, 0.92, 0.78);
  root.add(hull);

  // Upper armored dorsal ridge spine & command bridge tower
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.78, 2.2), darkTrimMat);
  ridge.position.set(0, 1.38, 0);
  root.add(ridge);

  const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.8, 0.62, 14), darkTrimMat);
  upperDeck.position.set(0, 1.56, 0);
  root.add(upperDeck);

  // Radial armor rib fins & underside mandible blades around the rim
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rx = Math.cos(a) * 6.45 * 1.06;
    const rz = Math.sin(a) * 6.45 * 0.78;
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, i % 2 === 0 ? 0.62 : 0.42, 0.48),
      darkTrimMat,
    );
    fin.position.set(rx, -0.08 + (i % 2 === 0 ? 0.14 : -0.18), rz);
    fin.rotation.y = -a;
    fin.rotation.z = 0.22;
    root.add(fin);

    // Subtle rim navigation / thruster pods glowing electric cyan-blue
    if (i % 2 === 0) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.8), blueCoreMat);
      pod.position.set(Math.cos(a) * 5.8 * 1.06, -0.45, Math.sin(a) * 5.8 * 0.78);
      pod.rotation.y = -a;
      root.add(pod);
      podLights.push(pod);
    }
  }

  // Heavy lower mandible stabilizer pods framing the reactor core
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const claw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 0.62), hullMat);
    claw.position.set(Math.cos(a) * 3.1, -0.95, Math.sin(a) * 2.5);
    claw.rotation.y = -a;
    claw.rotation.z = -0.35;
    root.add(claw);
  }

  // Central ventral glowing blue reactor ring
  const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.28, 12, 32), blueCoreMat);
  reactorRing.rotation.x = Math.PI / 2;
  reactorRing.position.y = -1.24;
  root.add(reactorRing);

  const reactorDisk = new THREE.Mesh(
    new THREE.CircleGeometry(1.58, 28),
    new THREE.MeshBasicMaterial({
      color: 0xbde8ff,
      side: THREE.DoubleSide,
    }),
  );
  reactorDisk.rotation.x = Math.PI / 2;
  reactorDisk.position.y = -1.2;
  root.add(reactorDisk);

  // Shimmering vertical blue tractor/repulsor energy beam descending toward Manhattan!
  const beamH = 16.5;
  const beamOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 2.35, beamH, 24, 1, true),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0x62b2ff,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beamOuter.position.y = -1.22 - beamH / 2;
  root.add(beamOuter);

  const beamInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 1.05, beamH * 0.92, 18, 1, true),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xd0eeff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beamInner.position.y = -1.22 - (beamH * 0.92) / 2;
  root.add(beamInner);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x5fb8ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glowSprite.scale.set(9.5, 4.6, 1);
  glowSprite.position.set(0, -1.55, 0);
  root.add(glowSprite);

  return { root, reactorRing, beamOuter, beamInner, podLights, glowSprite };
}

/**
 * Smaller distant hovering escort patrol gunship with blue ventral thruster
 */
function buildEscortShip(
  hullMat: THREE.MeshStandardMaterial,
  blueCoreMat: THREE.MeshStandardMaterial,
  glowTex: THREE.CanvasTexture,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.65, 0.58, 14), hullMat);
  body.scale.set(1.3, 0.85, 0.72);
  g.add(body);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), hullMat);
  dome.scale.set(1.2, 0.52, 0.75);
  dome.position.y = 0.25;
  g.add(dome);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.6), hullMat);
  wingL.position.set(-1.65, 0.0, 0);
  wingL.rotation.z = -0.14;
  g.add(wingL);

  const wingR = wingL.clone();
  wingR.position.x = 1.65;
  wingR.rotation.z = 0.14;
  g.add(wingR);

  const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.45, 12), blueCoreMat);
  thruster.position.y = -0.35;
  g.add(thruster);

  const jetGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x62bdff,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  jetGlow.scale.set(1.8, 2.2, 1);
  jetGlow.position.y = -1.05;
  g.add(jetGlow);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Iconic Art Deco Chrysler Building (stepped tower + 6-tier sunburst metallic crown + needle spire)
 */
function buildChryslerBuilding(
  towerMat: THREE.MeshStandardMaterial,
  crownMat: THREE.MeshStandardMaterial,
  spireMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();

  // Base & main Art Deco setback shafts
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 10.5, 4.4), towerMat);
  base.position.y = 5.25;
  g.add(base);

  const mid = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.2, 3.6), towerMat);
  mid.position.y = 13.5;
  g.add(mid);

  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(2.95, 2.8, 2.95), towerMat);
  shoulder.position.y = 17.6;
  g.add(shoulder);

  // Classic 6-tier tapering terraced metallic sunburst crown dome
  for (let i = 0; i < 6; i++) {
    const r = 1.68 - i * 0.23;
    const h = 0.92 - i * 0.05;
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, h, 16), crownMat);
    tier.position.y = 19.35 + i * 0.76;
    g.add(tier);
  }

  // Soaring stainless steel Art Deco needle spire
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.8, 12), spireMat);
  spire.position.y = 25.4;
  g.add(spire);

  return g;
}

/**
 * Multi-tier composite Manhattan skyscraper supporting three states:
 * damageLevel 0 = intact / battle-scarred, 1 = cracked & blown-out, 2 = totally destroyed collapsed ruin
 */
function buildWarSkyscraper(
  w: number,
  h: number,
  d: number,
  bodyMat: THREE.MeshStandardMaterial,
  steelMat: THREE.MeshStandardMaterial,
  fireCoreMat: THREE.MeshBasicMaterial,
  beaconMat: THREE.MeshBasicMaterial,
  variant: number,
  hasSpire: boolean,
  damageLevel: 0 | 1 | 2,
): { group: THREE.Group; beacon: THREE.Mesh | null; fireTopPos: THREE.Vector3 | null } {
  const g = new THREE.Group();

  // Wide street-level masonry/steel podium base
  const podH = Math.min(3.4, h * 0.22);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w * 1.14, podH, d * 1.14), steelMat);
  podium.position.y = podH * 0.5;
  g.add(podium);

  if (damageLevel === 2) {
    // --- TOTALLY DESTROYED / COLLAPSED SKYSCRAPER ---
    const ruinH = h * (0.48 + (variant % 3) * 0.08);
    const leanDir = variant % 2 === 0 ? 1 : -1;

    // Lower shattered tower stump slightly leaning from structural failure
    const stump = new THREE.Mesh(new THREE.BoxGeometry(w, ruinH, d), bodyMat);
    stump.position.y = ruinH * 0.5;
    stump.rotation.z = leanDir * 0.045;
    g.add(stump);

    // Jagged dark blast fissure cracks slashed across the front & side faces
    for (let c = 0; c < 3; c++) {
      const crack = new THREE.Mesh(
        new THREE.BoxGeometry(w * (0.38 + c * 0.14), 0.55 + (c % 2) * 0.35, d + 0.24),
        steelMat,
      );
      crack.position.set(leanDir * (c - 1) * w * 0.16, ruinH * (0.36 + c * 0.2), 0);
      crack.rotation.z = leanDir * (0.35 - c * 0.22);
      g.add(crack);
    }

    // Exposed interior molten orange fire glow inside the ripped-open floor deck
    const coreGlow = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.68, 2.2, d * 0.68),
      fireCoreMat,
    );
    coreGlow.position.set(-leanDir * w * 0.08, ruinH - 0.6, 0);
    g.add(coreGlow);

    // Stepped jagged collapsed concrete floor slabs overhanging the break
    for (let s = 0; s < 4; s++) {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(w * (0.52 + (s % 2) * 0.32), 0.62, d * (0.56 + ((s + 1) % 2) * 0.28)),
        s % 2 === 0 ? bodyMat : steelMat,
      );
      slab.position.set(
        (s - 1.5) * w * 0.16,
        ruinH + 0.35 + s * 0.72,
        (s % 2 === 0 ? 1 : -1) * d * 0.1,
      );
      slab.rotation.set(0.14 * (s % 2 === 0 ? 1 : -1), 0.12 * s, leanDir * (0.18 + s * 0.08));
      g.add(slab);
    }

    // Sheared steel I-beam skeleton columns jutting skyward out of the wreckage
    for (let b = 0; b < 8; b++) {
      const bx = ((b % 4) - 1.5) * (w * 0.27);
      const bz = (b < 4 ? -1 : 1) * (d * 0.34);
      const beamH = 3.2 + ((b * 1.7 + variant) % 4.4);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, beamH, 0.28), steelMat);
      beam.position.set(bx, ruinH + beamH * 0.45, bz);
      beam.rotation.z = leanDir * (0.08 + (b % 3) * 0.09);
      beam.rotation.x = ((b % 2) * 2 - 1) * 0.12;
      g.add(beam);
    }

    // Toppled upper chunk resting slanted against the broken stump
    const fallenTop = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.76, h * 0.22, d * 0.72),
      bodyMat,
    );
    fallenTop.position.set(leanDir * w * 0.28, ruinH + 1.15, 0.25);
    fallenTop.rotation.z = -leanDir * 0.52;
    fallenTop.rotation.y = leanDir * 0.22;
    g.add(fallenTop);

    // Corner debris mound heaped around podium base
    for (let r = 0; r < 5; r++) {
      const chunk = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.1 + (r % 3) * 0.45, 0),
        steelMat,
      );
      chunk.position.set(
        (r - 2) * (w * 0.26),
        0.75 + (r % 2) * 0.4,
        -d * 0.52 - (r % 2) * 0.8,
      );
      chunk.rotation.set(r * 0.7, r * 1.1, r * 0.5);
      g.add(chunk);
    }

    return { group: g, beacon: null, fireTopPos: new THREE.Vector3(0, ruinH + 1.8, 0) };
  }

  // Main tower shaft (intact or heavily cracked)
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  shaft.position.y = h * 0.5;
  g.add(shaft);

  // Vertical architectural corner buttress fins for strong silhouette relief
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, h * 0.96, 0.42), steelMat);
      fin.position.set(sx * (w * 0.5), h * 0.48, sz * (d * 0.5));
      g.add(fin);
    }
  }

  // Horizontal mechanical setback ledge bands
  if (h > 12) {
    const midBand = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 0.46, d * 1.04), steelMat);
    midBand.position.y = h * 0.58;
    g.add(midBand);
  }

  // Upper Art Deco setback crown tiers
  const crownH = 1.9 + (variant % 3) * 0.9;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, crownH, d * 0.72), bodyMat);
  crown.position.y = h + crownH * 0.5;
  g.add(crown);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.34, d * 0.76), steelMat);
  roofCap.position.y = h + crownH;
  g.add(roofCap);

  // Rooftop mechanical penthouse
  const pent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, 1.4, d * 0.36), steelMat);
  pent.position.set(damageLevel === 1 ? -w * 0.12 : 0, h + crownH + 0.7, 0);
  g.add(pent);

  let fireTopPos: THREE.Vector3 | null = null;
  if (damageLevel === 1) {
    // Heavily cracked & side-blasted building with diagonal fissure, exposed girders & fire cavity
    const sideDir = variant % 2 === 0 ? 1 : -1;
    const blastH = h * (0.52 + (variant % 3) * 0.11);

    const fissure1 = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.62, 0.58, d + 0.22),
      steelMat,
    );
    fissure1.position.set(sideDir * w * 0.14, blastH, 0);
    fissure1.rotation.z = sideDir * 0.44;
    g.add(fissure1);

    const fissure2 = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.44, 0.48, d + 0.22),
      steelMat,
    );
    fissure2.position.set(-sideDir * w * 0.18, blastH - 2.2, 0);
    fissure2.rotation.z = -sideDir * 0.32;
    g.add(fissure2);

    const holeFire = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, 2.8, d + 0.16), fireCoreMat);
    holeFire.position.set(sideDir * w * 0.28, blastH + 0.2, 0);
    g.add(holeFire);

    // Sheared corner overhang & bent roof girders
    const scar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 1.45, d * 0.56), steelMat);
    scar.position.set(sideDir * w * 0.26, h + crownH * 0.6, -d * 0.18);
    scar.rotation.z = -sideDir * 0.34;
    scar.rotation.y = 0.22;
    g.add(scar);

    for (let b = 0; b < 4; b++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.22), steelMat);
      bar.position.set(sideDir * w * 0.46, blastH + (b - 1.5) * 0.85, (b % 2 === 0 ? 1 : -1) * d * 0.35);
      bar.rotation.z = -sideDir * 0.65;
      g.add(bar);
    }

    fireTopPos = new THREE.Vector3(sideDir * w * 0.34, blastH + 0.6, -d * 0.55);
  }

  let topY = h + crownH + 1.4;
  if (hasSpire) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 4.6, 8), steelMat);
    spire.position.y = h + crownH + 3.4;
    if (damageLevel === 1) spire.rotation.z = 0.16;
    g.add(spire);
    topY = h + crownH + 5.75;
  }

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), beaconMat);
  beacon.position.set(0, topY, 0);
  g.add(beacon);

  return { group: g, beacon, fireTopPos };
}

interface RunningNpc {
  root: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  torso: THREE.Object3D;
  waypoints: Array<[number, number]>;
  speed: number;
  phase: number;
  progress: number;
}

/**
 * Articulated composite 3D running battlefield NPC (tactical responder or alien skirmisher)
 */
function buildRunningNpc(
  suitMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshBasicMaterial,
  waypoints: Array<[number, number]>,
  speed: number,
  phase: number,
  scale = 1.0,
): RunningNpc {
  const root = new THREE.Group();

  const torso = new THREE.Group();
  torso.position.y = 1.1;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.26), suitMat);
  chest.position.y = 0.22;
  chest.castShadow = true;
  torso.add(chest);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.16), darkMat);
  pack.position.set(0, 0.24, -0.2);
  torso.add(pack);

  const coreBadge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.04), accentMat);
  coreBadge.position.set(0, 0.3, 0.14);
  torso.add(coreBadge);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), darkMat);
  head.position.y = 0.68;
  head.castShadow = true;
  torso.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.05), accentMat);
  visor.position.set(0, 0.7, 0.13);
  torso.add(visor);

  // Articulated arms hinged at shoulders
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.31, 0.44, 0);
  const laMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.15), suitMat);
  laMesh.position.y = -0.22;
  leftArm.add(laMesh);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.31, 0.44, 0);
  const raMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.15), suitMat);
  raMesh.position.y = -0.22;
  rightArm.add(raMesh);
  // Compact blaster/baton silhouette carried by running NPC
  const blaster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.42), darkMat);
  blaster.position.set(0, -0.44, 0.2);
  rightArm.add(blaster);
  torso.add(rightArm);

  // Articulated legs hinged at hips
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.96, 0);
  const llMesh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.9, 0.19), darkMat);
  llMesh.position.y = -0.45;
  llMesh.castShadow = true;
  leftLeg.add(llMesh);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.96, 0);
  const rlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.9, 0.19), darkMat);
  rlMesh.position.y = -0.45;
  rlMesh.castShadow = true;
  rightLeg.add(rlMesh);
  root.add(rightLeg);

  // Lean slightly forward into sprint
  torso.rotation.x = 0.24;
  root.scale.setScalar(scale);

  return {
    root,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    torso,
    waypoints,
    speed,
    phase,
    progress: phase,
  };
}

/**
 * Classic crossed steel Czech hedgehog anti-tank barricade for authentic war-zone perimeter detail
 */
function buildTankTrap(mat: THREE.MeshStandardMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const beamGeo = new THREE.BoxGeometry(0.18, 2.15, 0.18);
  const b1 = new THREE.Mesh(beamGeo, mat);
  b1.rotation.set(0.75, 0, 0.55);
  const b2 = new THREE.Mesh(beamGeo, mat);
  b2.rotation.set(-0.75, 0.9, -0.55);
  const b3 = new THREE.Mesh(beamGeo, mat);
  b3.rotation.set(0.35, -0.95, -0.82);
  g.add(b1, b2, b3);
  g.position.y = 0.62 * scale;
  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds the complete Manhattan Avengers Tower Siege 3D battle playground matching image_aa5ac669.png
 */
export function buildTowerSiegeArena(maxAnisotropy: number): ExtraArenaBuildResult {
  const group = new THREE.Group();
  const rand = mulberry32(2024);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // --- Shared procedural PBR textures ---
  const padTex = createSiegePadTextures(maxAnisotropy);
  trackTex(padTex.map);
  trackTex(padTex.emissiveMap);
  trackTex(padTex.roughnessMap);
  trackTex(padTex.bumpMap);

  const plazaTex = createSiegeOuterPlazaTextures(maxAnisotropy);
  trackTex(plazaTex.map);
  trackTex(plazaTex.roughnessMap);
  trackTex(plazaTex.bumpMap);

  const towerFacade = createTowerFacadeTexture(maxAnisotropy);
  trackTex(towerFacade.map);
  trackTex(towerFacade.emissiveMap);

  const towerLobby = createTowerLobbyTexture(maxAnisotropy);
  trackTex(towerLobby.map);
  trackTex(towerLobby.emissiveMap);

  const bannerTex = trackTex(createSiegeBannerTexture(maxAnisotropy));
  const concreteTex = createDamagedConcreteTexture(maxAnisotropy);
  trackTex(concreteTex.map);
  trackTex(concreteTex.bumpMap);

  const chryslerCrownTex = trackTex(createChryslerCrownTexture(maxAnisotropy));
  const beamTex = trackTex(createMothershipBeamTexture());
  const fireTex = trackTex(createSiegeFireTexture());
  const smokeTex = trackTex(createSiegeSmokeTexture());
  const portalTex = trackTex(createWarPortalTexture());
  const glowTex = trackTex(
    createSoftGlowTexture('rgba(255, 255, 255, 1)', 'rgba(200, 224, 255, 0.35)'),
  );

  // --- Shared PBR materials ---
  const towerSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x383f4d,
      metalness: 0.84,
      roughness: 0.32,
    }),
  );
  const darkArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d2129,
      metalness: 0.78,
      roughness: 0.42,
    }),
  );
  const weatheredConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      bumpMap: concreteTex.bumpMap,
      bumpScale: 0.08,
      color: 0x8e8886,
      metalness: 0.12,
      roughness: 0.82,
    }),
  );
  const scorchedIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262426,
      metalness: 0.72,
      roughness: 0.56,
    }),
  );
  const carBodyDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2e3138,
      metalness: 0.65,
      roughness: 0.46,
    }),
  );
  const carBodyRustMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x453b38,
      metalness: 0.58,
      roughness: 0.58,
    }),
  );
  const brokenGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x121820,
      metalness: 0.85,
      roughness: 0.16,
    }),
  );
  const goldLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd178,
      emissive: 0xffa638,
      emissiveIntensity: 2.35,
      metalness: 0.88,
      roughness: 0.22,
    }),
  );
  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x70d8ff,
      emissive: 0x219bff,
      emissiveIntensity: 2.6,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );
  const blueRingEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8ce2ff,
      emissive: 0x1f9aff,
      emissiveIntensity: 2.8,
      roughness: 0.16,
      metalness: 0.1,
    }),
  );
  const alienHullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2d36,
      metalness: 0.86,
      roughness: 0.34,
    }),
  );

  // =========================================================================
  // 1. EXPANSIVE WET PLAZA & CENTRAL BLUE-RING AVENGERS "A" BATTLE PAD (y=0)
  // =========================================================================
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(78, 72)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: plazaTex.map,
        roughnessMap: plazaTex.roughnessMap,
        bumpMap: plazaTex.bumpMap,
        bumpScale: 0.06,
        metalness: 0.42,
        roughness: 0.56,
      }),
    ),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Main glossy battle pad disk (heroes stand flush at y = 0)
  const arenaPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: padTex.map,
      emissiveMap: padTex.emissiveMap,
      emissive: new THREE.Color(0x52c2ff),
      emissiveIntensity: 2.25,
      roughnessMap: padTex.roughnessMap,
      bumpMap: padTex.bumpMap,
      bumpScale: 0.05,
      metalness: 0.72,
      roughness: 0.36,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const arenaPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.9, 8.2, 0.08, 72)), arenaPadMat);
  arenaPad.position.y = -0.04;
  arenaPad.receiveShadow = true;
  group.add(arenaPad);

  // Subtle 3D raised segmented steel rim brackets around the blue ring (keeps pad flat inside!)
  const ringDividerGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.78));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const div = new THREE.Mesh(ringDividerGeo, darkArmorMat);
    div.position.set(Math.cos(a) * 5.45, 0.03, Math.sin(a) * 5.45);
    div.rotation.y = -a + Math.PI / 2;
    div.receiveShadow = true;
    group.add(div);
  }

  // Real physical glowing electric-blue torus arc segments nestled around the arena edge
  const glowRingArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const segArc = (Math.PI * 2) / 12 - 0.14;
    const arcGeo = trackGeo(new THREE.TorusGeometry(5.45, 0.055, 8, 12, segArc));
    const arc = new THREE.Mesh(arcGeo, blueRingEmissiveMat);
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = (i / 12) * Math.PI * 2 + 0.07;
    arc.position.y = 0.015;
    group.add(arc);
    glowRingArcs.push(arc);
  }

  // Outer raised armored perimeter curb segments (r = 7.9..8.4)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const curb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, 0.14 + (rand() > 0.7 ? 0.08 : 0), 0.56)),
      i % 3 === 0 ? towerSteelMat : darkArmorMat,
    );
    curb.position.set(Math.cos(a) * 8.15, 0.06, Math.sin(a) * 8.15);
    curb.rotation.y = -a + Math.PI / 2;
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Soft cyan up-wash lighting from the pad center
  const padBlueLight = new THREE.PointLight(0x3ba8ff, 12, 16, 1.5);
  padBlueLight.position.set(0, 1.2, 0.5);
  group.add(padBlueLight);

  // =========================================================================
  // 2. AVENGERS TOWER BASE (Massive Left Hero Landmark, curved facade + Gold "A")
  // =========================================================================
  const tower = new THREE.Group();
  tower.position.set(-7.6, 0, -10.8);
  tower.rotation.y = 0.44;
  group.add(tower);

  // Massive curved dark-glass upper tower core soaring high out of frame
  const towerShaftMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: towerFacade.map,
      emissiveMap: towerFacade.emissiveMap,
      emissive: new THREE.Color(0xffbe68),
      emissiveIntensity: 1.55,
      metalness: 0.76,
      roughness: 0.28,
    }),
  );

  // Lofted curved outer front shaft segments leaning dramatically inward as it rises!
  for (let tier = 0; tier < 11; tier++) {
    const t = tier / 10;
    const w = 13.6 - t * 3.4;
    const d = 8.4 - t * 1.4;
    const segH = 2.4;
    const y = 4.9 + tier * 2.22;
    const tiltZ = -t * 0.14;
    const zBack = -t * t * 1.65;

    const seg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, segH, d)), towerShaftMat);
    seg.position.set(0, y, zBack - d * 0.35);
    seg.rotation.x = 0.08 * t;
    seg.rotation.z = tiltZ * 0.18;
    seg.castShadow = true;
    seg.receiveShadow = true;
    tower.add(seg);

    // Sweeping titanium outer corner ribs flanking the glass facade (signature curve!)
    for (const side of [-1, 1] as const) {
      const rib = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.18 - t * 0.18, segH + 0.15, d + 0.65)),
        side === 1 ? towerSteelMat : darkArmorMat,
      );
      rib.position.set(side * (w * 0.5 + 0.32), y, zBack - d * 0.32 + 0.18);
      rib.rotation.z = -side * (0.04 + t * 0.05);
      rib.rotation.x = 0.06 * t;
      tower.add(rib);
    }

    // Horizontal armored spandrel ledge every 2 tiers
    if (tier % 2 === 0 && tier > 0) {
      const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 1.1, 0.34, d + 0.9)), darkArmorMat);
      ledge.position.set(0, y - segH * 0.5, zBack - d * 0.32);
      tower.add(ledge);
    }

    // Rear structural elevator spine & accent glow band so reverse angles show clean detailing
    const rearSpine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.85, segH + 0.1, 0.85)),
      darkArmorMat,
    );
    rearSpine.position.set(0, y, zBack - d * 0.86);
    tower.add(rearSpine);
    if (tier % 2 === 1) {
      const rearLight = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.45, segH * 0.72, 0.18)),
        cyanGlowMat,
      );
      rearLight.position.set(0, y, zBack - d * 0.9 - 0.38);
      tower.add(rearLight);
    }
  }

  // Iconic giant glowing GOLD 3D Avengers "A" emblem mounted on the upper curved facade!
  const towerLogo = build3DAvengersLogo(goldLogoMat, darkArmorMat, 1.38);
  towerLogo.position.set(1.25, 10.65, 1.48);
  towerLogo.rotation.x = 0.06;
  tower.add(towerLogo);

  const logoGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb347,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  logoGlow.scale.set(9.5, 8.5, 1);
  logoGlow.position.set(1.25, 10.65, 1.25);
  tower.add(logoGlow);

  const logoPoint = new THREE.PointLight(0xffb555, 22, 16, 1.4);
  logoPoint.position.set(1.25, 10.4, 3.8);
  tower.add(logoPoint);

  // Heavy flared cantilevered armored canopy deck above the lobby entrance
  const canopyDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.2, 1.35, 7.6)), towerSteelMat);
  canopyDeck.position.set(-0.2, 4.7, 1.0);
  canopyDeck.castShadow = true;
  canopyDeck.receiveShadow = true;
  tower.add(canopyDeck);

  const canopyFascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.6, 0.42, 7.95)), darkArmorMat);
  canopyFascia.position.set(-0.2, 5.4, 1.0);
  tower.add(canopyFascia);

  // Underside truss beams
  for (let i = -3; i <= 3; i++) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.65, 7.4)), darkArmorMat);
    beam.position.set(i * 2.1, 4.02, 0.9);
    tower.add(beam);
  }

  // Splayed diagonal buttress legs flaring out into the plaza on left & right of the lobby
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 6.2, 3.2)), towerSteelMat);
    leg.position.set(side * 6.5, 2.35, 2.2);
    leg.rotation.z = side * 0.34;
    leg.rotation.x = 0.22;
    leg.castShadow = true;
    leg.receiveShadow = true;
    tower.add(leg);

    const legFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 1.15, 3.8)), weatheredConcreteMat);
    legFoot.position.set(side * 7.4, 0.55, 2.9);
    legFoot.receiveShadow = true;
    tower.add(legFoot);
  }

  // Glowing electric-blue glass lobby entrance bay underneath the cantilevered canopy!
  const lobbyBay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(10.6, 4.05)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: towerLobby.map,
        emissiveMap: towerLobby.emissiveMap,
        emissive: new THREE.Color(0x52c4ff),
        emissiveIntensity: 1.9,
        metalness: 0.5,
        roughness: 0.18,
      }),
    ),
  );
  lobbyBay.position.set(0.2, 2.02, 0.65);
  tower.add(lobbyBay);

  // Glowing blue entrance canopy cornice bar
  const lobbyBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 0.28, 0.42)), cyanGlowMat);
  lobbyBar.position.set(0.2, 3.35, 2.45);
  tower.add(lobbyBar);

  // Steel vestibule awning pillars flanking lobby entrance
  for (const px of [-3.6, -1.2, 1.6, 4.0] as const) {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.4, 0.28)), darkArmorMat);
    p.position.set(px, 1.7, 2.42);
    tower.add(p);
  }

  const lobbyLight = new THREE.PointLight(0x2ca2ff, 26, 18, 1.4);
  lobbyLight.position.set(0.2, 2.4, 4.8);
  tower.add(lobbyLight);

  // Sheared mechanical blast gantry & structural overhang on the far left holding the CRIMSON BANNER
  const leftGantry = new THREE.Group();
  leftGantry.position.set(-7.6, 5.2, 3.5);
  leftGantry.rotation.z = 0.08;
  tower.add(leftGantry);

  const gantryArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.45, 2.8)), towerSteelMat);
  leftGantry.add(gantryArm);

  const gantryStrut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 6.0, 1.1)), darkArmorMat);
  gantryStrut.position.set(-2.3, -2.5, 0.3);
  gantryStrut.rotation.z = -0.32;
  leftGantry.add(gantryStrut);

  // Hanging CRIMSON AVENGERS SWALLOWTAIL BANNER (gently fluttering in fire updraft!)
  const bannerGeo = trackGeo(new THREE.PlaneGeometry(2.35, 5.2, 8, 16));
  const bPos = bannerGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    const tFromTop = (2.6 - by) / 5.2;
    const normX = Math.abs(bx) / 1.175;
    if (tFromTop > 0.78) {
      const p = (tFromTop - 0.78) / 0.22;
      bPos.setY(i, by - (1 - normX) * 0.95 * p);
    }
  }
  bannerGeo.computeVertexNormals();
  const baseBannerZ = Float32Array.from(
    Array.from({ length: bPos.count }, (_, i) => bPos.getZ(i)),
  );

  const bannerMesh = new THREE.Mesh(
    bannerGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        map: bannerTex,
        roughness: 0.78,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }),
    ),
  );
  bannerMesh.position.set(-5.85, 2.6, 4.95);
  bannerMesh.rotation.y = -0.06;
  bannerMesh.castShadow = true;
  tower.add(bannerMesh);

  const bannerRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 10)),
    goldLogoMat,
  );
  bannerRod.rotation.z = Math.PI / 2;
  bannerRod.position.set(-5.85, 5.2, 4.95);
  tower.add(bannerRod);

  // =========================================================================
  // 3. RIGHT MIDGROUND: RUINED ELEVATED CONCRETE HIGHWAY OVERPASS
  // =========================================================================
  const overpass = new THREE.Group();
  overpass.position.set(16.8, 0, -11.6);
  overpass.rotation.y = -0.32;
  group.add(overpass);

  // 4 stout concrete support piers with footings & heavy cap beams
  for (let i = 0; i < 4; i++) {
    const px = -5.4 + i * 3.9;
    const pier = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 5.8, 1.35)),
      weatheredConcreteMat,
    );
    pier.position.set(px, 2.9, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    overpass.add(pier);

    const foot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.68, 0.72, 1.85)),
      weatheredConcreteMat,
    );
    foot.position.set(px, 0.36, 0);
    overpass.add(foot);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.85, 0.78, 3.6)),
      weatheredConcreteMat,
    );
    cap.position.set(px, 5.9, 0);
    overpass.add(cap);
  }

  // Main fractured elevated concrete roadway deck
  const deckSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.6, 1.05, 4.4)),
    weatheredConcreteMat,
  );
  deckSlab.position.set(0.6, 6.65, 0);
  deckSlab.rotation.z = 0.055;
  deckSlab.castShadow = true;
  deckSlab.receiveShadow = true;
  overpass.add(deckSlab);

  // Jagged broken slab lip at the sheared left end
  const brokenLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.88, 3.9)),
    weatheredConcreteMat,
  );
  brokenLip.position.set(-7.1, 6.18, 0.15);
  brokenLip.rotation.z = 0.14;
  brokenLip.rotation.y = 0.08;
  overpass.add(brokenLip);

  // Bent steel highway guardrails & lamp posts atop the broken deck
  for (let i = 0; i < 6; i++) {
    const gx = -5.6 + i * 2.5;
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.88, 0.14)), scorchedIronMat);
    post.position.set(gx, 7.5 + i * 0.13, 2.02);
    post.rotation.z = (rand() - 0.5) * 0.45;
    overpass.add(post);
  }
  const railBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 0.16, 0.12)), scorchedIronMat);
  railBar.position.set(0.4, 7.72, 2.04);
  railBar.rotation.z = 0.065;
  overpass.add(railBar);

  // Protruding twisted steel rebar rods sticking out of the shattered concrete end!
  for (let i = 0; i < 10; i++) {
    const rebar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.4 + rand() * 1.4, 6)),
      scorchedIronMat,
    );
    rebar.position.set(-7.85 - rand() * 0.45, 5.95 + (rand() - 0.5) * 0.65, (rand() - 0.5) * 3.1);
    rebar.rotation.z = Math.PI / 2 + (rand() - 0.5) * 0.55;
    rebar.rotation.y = (rand() - 0.5) * 0.4;
    overpass.add(rebar);
  }

  // Fallen concrete highway chunk resting in debris under the sheared left end
  const fallenSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 0.72, 2.4)),
    weatheredConcreteMat,
  );
  fallenSlab.position.set(-7.2, 0.45, 0.8);
  fallenSlab.rotation.set(0.24, 0.3, -0.35);
  overpass.add(fallenSlab);

  // --- Extended Ruined Highway Viaduct continuing back along the right flank toward the +Z war zone ---
  const extBridge = new THREE.Group();
  extBridge.position.set(22.8, 0, -5.8);
  extBridge.rotation.y = -1.48;
  group.add(extBridge);

  for (let i = 0; i < 6; i++) {
    const bx = -4.0 + i * 5.8;
    const pier = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.3, 6.2, 1.5)),
      weatheredConcreteMat,
    );
    pier.position.set(bx, 3.1, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    extBridge.add(pier);

    const foot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, 0.75, 2.1)),
      weatheredConcreteMat,
    );
    foot.position.set(bx, 0.37, 0);
    extBridge.add(foot);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.0, 0.8, 4.2)),
      weatheredConcreteMat,
    );
    cap.position.set(bx, 6.25, 0);
    extBridge.add(cap);
  }

  const extDeck1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(18.5, 1.05, 4.8)),
    weatheredConcreteMat,
  );
  extDeck1.position.set(2.5, 6.95, 0);
  extDeck1.rotation.z = 0.015;
  extDeck1.castShadow = true;
  extDeck1.receiveShadow = true;
  extBridge.add(extDeck1);

  // Second sagging fractured span curving further into the +Z war zone
  const extDeck2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(16.0, 1.0, 4.8)),
    weatheredConcreteMat,
  );
  extDeck2.position.set(19.2, 6.45, 0.2);
  extDeck2.rotation.z = -0.055;
  extDeck2.castShadow = true;
  extDeck2.receiveShadow = true;
  extBridge.add(extDeck2);

  // Concrete side parapet rails & damaged highway lamp posts along the extended bridge
  for (const side of [-2.18, 2.18] as const) {
    const parapet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(31.5, 0.92, 0.36)),
      weatheredConcreteMat,
    );
    parapet.position.set(10.2, 7.62, side);
    parapet.rotation.z = -0.012;
    extBridge.add(parapet);
  }
  for (let i = 0; i < 4; i++) {
    const lampPole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8)),
      scorchedIronMat,
    );
    lampPole.position.set(-1.5 + i * 9.0, 9.6, -2.18);
    lampPole.rotation.z = (rand() - 0.5) * 0.28;
    extBridge.add(lampPole);
  }

  // Rebar rods & burning stranded car atop the extended broken overpass span
  for (let i = 0; i < 8; i++) {
    const rRod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.5 + rand() * 1.2, 6)),
      scorchedIronMat,
    );
    rRod.position.set(27.2 + rand() * 0.4, 6.0 + (rand() - 0.5) * 0.5, (rand() - 0.5) * 3.2);
    rRod.rotation.z = Math.PI / 2 + (rand() - 0.5) * 0.45;
    extBridge.add(rRod);
  }
  const bridgeCar = buildWreckedVehicle(carBodyRustMat, scorchedIronMat, brokenGlassMat, 0.95);
  bridgeCar.position.set(8.5, 7.45, -0.3);
  bridgeCar.rotation.y = 0.24;
  extBridge.add(bridgeCar);

  // Connecting corner overpass stub linking original overpass into extended right viaduct
  const cornerDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.5, 1.05, 4.9)),
    weatheredConcreteMat,
  );
  cornerDeck.position.set(22.2, 6.95, -9.8);
  cornerDeck.rotation.y = -0.82;
  extBridge.parent?.add(cornerDeck);

  // =========================================================================
  // 4. BACKGROUND SKYLINE: ICONIC CHRYSLER BUILDING + MANHATTAN SUNSET TOWERS
  // =========================================================================
  const cityGroup = new THREE.Group();
  group.add(cityGroup);

  const chryslerWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSkyscraperWindowTexture(1930, 0.45, maxAnisotropy)),
      color: 0xb0a4ac,
      metalness: 0.42,
      roughness: 0.55,
    }),
  );
  const chryslerCrownMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: chryslerCrownTex,
      emissive: new THREE.Color(0xffd6a0),
      emissiveMap: chryslerCrownTex,
      emissiveIntensity: 0.38,
      metalness: 0.88,
      roughness: 0.22,
    }),
  );
  const spireSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      metalness: 0.92,
      roughness: 0.18,
    }),
  );

  // Iconic Chrysler Building rising right at center-right between Tower & Overpass!
  const chrysler = buildChryslerBuilding(chryslerWallMat, chryslerCrownMat, spireSteelMat);
  chrysler.position.set(5.4, 0, -40.5);
  chrysler.rotation.y = 0.25;
  cityGroup.add(chrysler);

  // Surrounding Manhattan skyscraper skyline catching golden sunset silhouettes
  const towerTexList = [
    trackTex(createSkyscraperWindowTexture(401, 0.25, maxAnisotropy)),
    trackTex(createSkyscraperWindowTexture(402, 0.55, maxAnisotropy)),
    trackTex(createSkyscraperWindowTexture(403, 0.35, maxAnisotropy)),
  ];
  const citySpecs: Array<[number, number, number, number, number, boolean]> = [
    // [x, z, w, h, d, hasCrown]
    [-2.4, -46, 3.8, 17.5, 3.4, true],
    [0.8, -42, 3.6, 13.8, 3.4, false],
    [-4.8, -38, 3.2, 12.6, 3.0, false],
    [3.0, -47, 3.4, 15.2, 3.4, false],
    [8.9, -45, 3.6, 12.8, 3.4, false],
    [11.8, -41, 3.8, 15.8, 3.6, true],
    [15.6, -46, 4.4, 11.4, 3.8, false],
    [19.8, -43, 4.2, 13.6, 4.0, false],
    [24.5, -45, 5.2, 12.0, 4.2, false],
    [29.5, -42, 4.8, 14.2, 4.0, true],
    [35.0, -46, 5.6, 11.8, 4.6, false],
    [-12.0, -48, 5.4, 14.0, 4.8, false],
    [-19.5, -44, 5.8, 16.5, 5.0, true],
    // Distant -Z flanking towers (front Chrysler skyline)
    [-27.5, -40, 5.0, 12.4, 4.4, false],
  ];

  citySpecs.forEach(([x, z, w, h, d, hasCrown], idx) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: towerTexList[idx % towerTexList.length],
        color: 0x998c96,
        metalness: 0.4,
        roughness: 0.62,
      }),
    );
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    body.position.set(x, h / 2, z);
    cityGroup.add(body);

    if (hasCrown) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.66, 2.2, d * 0.66)),
        mat,
      );
      cap.position.set(x, h + 1.1, z);
      cityGroup.add(cap);

      const ant = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6)), spireSteelMat);
      ant.position.set(x, h + 3.8, z);
      cityGroup.add(ant);
    }
  });

  // --- Rich War-Torn Opposite (+Z) Skyline & Flank Skyscrapers (replacing sparse stick boxes!) ---
  const damagedFacades = [
    createDamagedSkyscraperTexture(8101, maxAnisotropy),
    createDamagedSkyscraperTexture(8102, maxAnisotropy),
    createDamagedSkyscraperTexture(8103, maxAnisotropy),
    createDamagedSkyscraperTexture(8104, maxAnisotropy),
  ];
  damagedFacades.forEach((f) => {
    trackTex(f.map);
    trackTex(f.emissiveMap);
  });

  const beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b2f }));
  const fireCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff8524 }));
  const roofBeacons: THREE.Mesh[] = [];
  const destroyedFirePoints: THREE.Vector3[] = [];

  // damageLevel: 0 = intact/scarred, 1 = cracked & side-blasted, 2 = totally destroyed collapsed ruin
  const warCitySpecs: Array<[number, number, number, number, number, number, boolean, 0 | 1 | 2]> = [
    // [x, z, w, h, d, rotY, hasSpire, damageLevel]
    // Dense +Z war skyline directly facing Stark Tower & behind the small war portal
    [-34.0, 26.0, 6.2, 16.5, 5.4, 0.25, false, 2],
    [-27.5, 32.5, 5.8, 22.0, 5.2, 0.14, true, 1],
    [-20.5, 36.5, 6.6, 18.8, 5.6, 0.08, false, 2],
    [-14.2, 34.0, 5.4, 24.5, 5.0, -0.05, true, 1],
    [-8.6, 39.5, 6.0, 19.5, 5.2, 0.1, false, 2],
    [-3.0, 42.0, 5.8, 27.2, 5.2, 0.02, true, 1],
    [3.8, 43.0, 6.4, 22.4, 5.6, -0.08, false, 2],
    [10.2, 38.5, 5.6, 25.0, 5.2, 0.06, true, 1],
    [16.8, 36.0, 6.2, 19.8, 5.4, -0.14, false, 2],
    [23.4, 33.0, 5.8, 21.8, 5.0, -0.2, true, 1],
    [30.2, 27.5, 6.4, 16.8, 5.6, -0.28, false, 2],
    // Farther depth row for layered Manhattan urban density
    [-18.0, 48.0, 7.2, 29.0, 6.0, 0.04, true, 0],
    [-6.5, 52.0, 6.8, 32.5, 6.2, -0.02, true, 1],
    [6.5, 51.0, 7.4, 28.0, 6.4, 0.05, false, 2],
    [18.5, 47.0, 6.8, 30.2, 6.0, -0.06, true, 0],
    // West flank (-X) towers closing the 360° skyline beside Stark Tower
    [-34.0, 8.0, 6.2, 19.4, 5.8, 0.45, false, 1],
    [-36.5, -6.0, 6.8, 22.8, 6.0, 0.55, true, 0],
    [-33.0, -22.0, 6.0, 17.6, 5.4, 0.32, false, 2],
    // East flank (+X) towers backing the extended ruined highway viaduct
    [34.5, 10.0, 6.4, 20.6, 5.6, -0.45, true, 2],
    [37.0, -6.0, 6.8, 18.5, 6.0, -0.35, false, 1],
    [35.0, -24.0, 6.2, 23.4, 5.6, -0.25, true, 0],
  ];

  warCitySpecs.forEach(([x, z, w, h, d, ry, hasSpire, damageLevel], idx) => {
    const fac = damagedFacades[idx % damagedFacades.length];
    const bMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: fac.map,
        emissiveMap: fac.emissiveMap,
        emissive: new THREE.Color(0xff9b45),
        emissiveIntensity: damageLevel === 2 ? 1.45 : damageLevel === 1 ? 1.2 : 0.72,
        metalness: 0.45,
        roughness: damageLevel === 2 ? 0.72 : 0.56,
      }),
    );
    const built = buildWarSkyscraper(
      w,
      h,
      d,
      bMat,
      darkArmorMat,
      fireCoreMat,
      beaconMat,
      idx,
      hasSpire,
      damageLevel,
    );
    built.group.position.set(x, 0, z);
    built.group.rotation.y = ry;
    cityGroup.add(built.group);
    if (built.beacon) roofBeacons.push(built.beacon);
    if (built.fireTopPos) {
      destroyedFirePoints.push(
        new THREE.Vector3(x + built.fireTopPos.x, built.fireTopPos.y, z + built.fireTopPos.z),
      );
    }
  });

  // Flames & dark billowing smoke pouring out of the totally destroyed & cracked skyscrapers
  destroyedFirePoints.forEach((pt) => {
    const fSp = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: fireTex,
          color: 0xffffff,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    fSp.position.copy(pt);
    fSp.scale.set(5.4, 6.2, 1);
    cityGroup.add(fSp);

    const sSp = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: 0x6c6878,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        }),
      ),
    );
    sSp.position.set(pt.x, pt.y + 4.8, pt.z);
    sSp.scale.set(11.5, 8.5, 1);
    cityGroup.add(sSp);
  });

  // --- Animated Running Battle NPCs patrolling the outer perimeter & +Z war zone ---
  const npcAllySuitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26486b, metalness: 0.45, roughness: 0.5 }),
  );
  const npcEnemySuitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b2830, metalness: 0.62, roughness: 0.42 }),
  );
  const npcAllyGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x5ed2ff }));
  const npcEnemyGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff4c38 }));

  const npcConfigs: Array<{ ally: boolean; speed: number; phase: number; scale: number; pts: Array<[number, number]> }> = [
    { ally: true, speed: 0.24, phase: 0.0, scale: 0.96, pts: [[-10.5, 13.0], [-4.8, 13.8], [-3.2, 18.2], [-9.4, 18.8]] },
    { ally: true, speed: 0.28, phase: 0.35, scale: 0.94, pts: [[10.8, 12.6], [4.5, 13.6], [3.6, 18.6], [9.8, 18.2]] },
    { ally: false, speed: 0.26, phase: 0.15, scale: 1.0, pts: [[-6.5, 20.8], [6.5, 20.4], [10.4, 24.5], [-10.2, 24.8]] },
    { ally: false, speed: 0.31, phase: 0.62, scale: 0.95, pts: [[13.2, 18.0], [18.2, 15.5], [17.8, 6.2], [11.8, 8.8]] },
    { ally: true, speed: 0.27, phase: 0.48, scale: 0.98, pts: [[-12.2, 7.6], [-16.0, 12.5], [-13.5, 19.5], [-9.8, 15.2]] },
    { ally: false, speed: 0.25, phase: 0.8, scale: 1.02, pts: [[-11.8, -1.5], [-14.2, 4.8], [-11.5, 9.6], [-9.4, 3.2]] },
    { ally: false, speed: 0.29, phase: 0.22, scale: 0.96, pts: [[11.6, -1.2], [15.4, 2.8], [13.2, 8.8], [9.8, 3.6]] },
    { ally: true, speed: 0.23, phase: 0.72, scale: 0.94, pts: [[-8.6, 25.0], [-2.5, 26.8], [4.2, 26.2], [8.8, 24.5], [0.0, 29.5]] },
    { ally: false, speed: 0.3, phase: 0.55, scale: 0.98, pts: [[14.5, -5.0], [9.4, -7.2], [12.8, -10.8], [17.5, -7.6]] },
    { ally: true, speed: 0.26, phase: 0.12, scale: 0.95, pts: [[-4.2, 9.8], [4.2, 9.8], [7.2, 12.8], [-7.2, 12.8]] },
  ];

  const runningNpcs: RunningNpc[] = npcConfigs.map((cfg) => {
    const npc = buildRunningNpc(
      cfg.ally ? npcAllySuitMat : npcEnemySuitMat,
      darkArmorMat,
      cfg.ally ? npcAllyGlowMat : npcEnemyGlowMat,
      cfg.pts,
      cfg.speed,
      cfg.phase,
      cfg.scale,
    );
    group.add(npc.root);
    return npc;
  });

  // Dramatic sweeping skyward searchlight beams rising behind the +Z war-torn skyscrapers
  const searchlightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xaad4ff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const searchLight1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.4, 4.2, 46, 16, 1, true)),
    searchlightMat,
  );
  searchLight1.position.set(-14.5, 22, 30.5);
  searchLight1.rotation.z = -0.28;
  cityGroup.add(searchLight1);

  const searchLight2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.4, 4.6, 50, 16, 1, true)),
    searchlightMat,
  );
  searchLight2.position.set(16.0, 24, 30.0);
  searchLight2.rotation.z = 0.25;
  cityGroup.add(searchLight2);

  // =========================================================================
  // 5. HOVERING ALIEN MOTHERSHIP CARRIER + BLUE BEAM + ESCORT GUNSHIPS
  // =========================================================================
  const mothership = buildMothership(
    alienHullMat,
    darkArmorMat,
    cyanGlowMat,
    beamTex,
    glowTex,
  );
  mothership.root.position.set(13.6, 15.8, -24.8);
  mothership.root.rotation.set(0.08, -0.34, 0.05);
  mothership.root.scale.setScalar(0.92);
  group.add(mothership.root);

  const escort1 = buildEscortShip(alienHullMat, cyanGlowMat, glowTex, 0.62);
  escort1.position.set(-0.2, 13.4, -32.2);
  escort1.rotation.set(0.06, 0.35, -0.05);
  group.add(escort1);

  const escort2 = buildEscortShip(alienHullMat, cyanGlowMat, glowTex, 0.85);
  escort2.position.set(-1.6, 10.6, -42.0);
  escort2.rotation.set(0.04, 0.15, 0.02);
  group.add(escort2);

  // Opposite-direction patrolling alien gunship gliding across the +Z war-torn sky
  const escortRear = buildEscortShip(alienHullMat, cyanGlowMat, glowTex, 0.78);
  escortRear.position.set(8.5, 13.8, 28.5);
  escortRear.rotation.set(-0.06, Math.PI - 0.3, 0.04);
  group.add(escortRear);

  // =========================================================================
  // 5B. SMALL SWIRLING WAR RIFT PORTAL (Opposite +Z Side, facing center arena!)
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0.0, 2.55, 22.8);
  portalGroup.rotation.y = Math.PI; // face directly back toward heroes & center pad
  group.add(portalGroup);

  const portalDiscOuter = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.1, 5.1)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  portalGroup.add(portalDiscOuter);

  const portalDiscInner = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.15, 4.15)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: portalTex,
        color: 0xffd088,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  portalDiscInner.position.z = 0.06;
  portalGroup.add(portalDiscInner);

  const portalHaloRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.02, 0.09, 10, 48)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffb84d,
      }),
    ),
  );
  portalGroup.add(portalHaloRing);

  const portalGlowSprite = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff8a2b,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  portalGlowSprite.scale.set(7.6, 7.6, 1);
  portalGroup.add(portalGlowSprite);

  const portalLight = new THREE.PointLight(0xff8e2b, 32, 18, 1.4);
  portalLight.position.set(0.0, 2.55, 20.6);
  group.add(portalLight);

  // Scorched ground crater & flanking shattered concrete pillars right beneath the small portal
  const craterRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.6, 0.32, 8, 24)),
    weatheredConcreteMat,
  );
  craterRim.rotation.x = Math.PI / 2;
  craterRim.position.set(0.0, 0.08, 22.8);
  craterRim.receiveShadow = true;
  group.add(craterRim);

  for (const side of [-1, 1] as const) {
    const pPillar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 2.3 + (side === 1 ? 0.5 : 0), 1.15)),
      weatheredConcreteMat,
    );
    pPillar.position.set(side * 3.1, 1.05, 22.6);
    pPillar.rotation.z = side * 0.16;
    pPillar.castShadow = true;
    pPillar.receiveShadow = true;
    group.add(pPillar);
  }

  // Orbiting glowing sling-ring spark motes around the portal rim
  const portalSparkCount = 24;
  const portalSparks: Array<{ sprite: THREE.Sprite; angle: number; radius: number; speed: number }> = [];
  for (let i = 0; i < portalSparkCount; i++) {
    const sp = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: i % 2 === 0 ? 0xffe29a : 0xff7b1c,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    sp.scale.set(0.45, 0.45, 1);
    portalGroup.add(sp);
    portalSparks.push({
      sprite: sp,
      angle: (i / portalSparkCount) * Math.PI * 2,
      radius: 1.95 + (i % 3) * 0.18,
      speed: 2.2 + (i % 4) * 0.6,
    });
  }

  // =========================================================================
  // 6. PERIMETER BATTLE WRECKAGE, BURNED VEHICLES, BARRICADES & RUBBLE
  // =========================================================================
  const vehiclePlacements: Array<[number, number, number, number, boolean]> = [
    [-7.9, -2.4, 0.52, 0.92, true], // left mid overturned/wrecked vehicle
    [-11.8, 3.4, -0.4, 0.98, false], // far left foreground vehicle wreck
    [7.6, -3.2, -0.28, 0.95, true], // right mid dark SUV wreck
    [10.8, 1.4, 0.65, 1.0, false], // right foreground wreck
    [-1.4, -9.2, 0.12, 0.88, false], // rear perimeter wreckage
    [3.8, -9.4, -0.2, 0.9, true], // rear-right wreckage
    // Opposite (+Z) war zone wreckage framing the approach to the small portal
    [-9.2, 16.5, 0.42, 1.05, true],
    [9.4, 15.8, -0.58, 1.02, false],
    [-14.5, 22.0, 1.15, 1.08, false],
    [13.8, 21.6, -0.88, 1.04, true],
  ];
  vehiclePlacements.forEach(([vx, vz, ry, sc, dark]) => {
    const car = buildWreckedVehicle(
      dark ? carBodyDarkMat : carBodyRustMat,
      scorchedIronMat,
      brokenGlassMat,
      sc,
    );
    car.position.set(vx, 0, vz);
    car.rotation.y = ry;
    car.rotation.z = (rand() - 0.5) * 0.08;
    group.add(car);
  });

  // Steel anti-tank Czech hedgehogs flanking the opposite (+Z) war approach (clear of Establishing camera!)
  const trapPositions: Array<[number, number, number, number]> = [
    [-5.6, 16.8, 0.3, 1.05],
    [-7.8, 19.2, 0.9, 0.95],
    [5.8, 16.4, -0.4, 1.08],
    [8.2, 19.5, 1.2, 0.96],
    [-11.6, 12.2, 0.5, 1.0],
    [12.2, 11.4, -0.7, 1.02],
  ];
  trapPositions.forEach(([tx, tz, ry, sc]) => {
    const trap = buildTankTrap(scorchedIronMat, sc);
    trap.position.set(tx, 0.62 * sc, tz);
    trap.rotation.y = ry;
    group.add(trap);
  });

  // Heavy foreground framed steel/concrete rubble shoulders (left & right lower corners)
  const foreBlocks: Array<[number, number, number, number, number, number, number]> = [
    [-8.6, 0.72, 6.9, 3.2, 1.45, 1.8, 0.36],
    [-10.4, 1.0, 5.2, 2.4, 2.0, 2.2, -0.25],
    [-6.6, 0.42, 8.2, 2.4, 0.85, 1.4, 0.55],
    [8.8, 0.65, 6.4, 3.0, 1.32, 1.8, -0.42],
    [10.6, 0.92, 4.4, 2.5, 1.84, 2.0, 0.18],
    [7.0, 0.38, 8.1, 2.1, 0.76, 1.35, -0.3],
    // Rear perimeter concrete Jersey barriers keeping center battle pad clean
    [-5.8, 0.46, -8.5, 2.8, 0.92, 0.72, 0.45],
    [6.6, 0.46, -8.2, 2.8, 0.92, 0.72, -0.42],
    [0.8, 0.36, -10.8, 2.6, 0.72, 0.68, 0.05],
  ];
  foreBlocks.forEach(([x, y, z, bw, bh, bd, ry], i) => {
    const blk = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw, bh, bd)),
      i % 2 === 0 ? weatheredConcreteMat : scorchedIronMat,
    );
    blk.position.set(x, y, z);
    blk.rotation.set((rand() - 0.5) * 0.08, ry, (rand() - 0.5) * 0.08);
    blk.castShadow = true;
    blk.receiveShadow = true;
    group.add(blk);
  });

  // Instanced jagged charred rubble chunks tightly ringing outside r = 7.9 (zero clutter inside pad!)
  const rubbleCount = 160;
  const rubbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.45, 0));
  const rubbleInst = new THREE.InstancedMesh(rubbleGeo, weatheredConcreteMat, rubbleCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < rubbleCount; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 8.1 + Math.pow(rand(), 0.72) * 14.5;
    const sx = 0.45 + rand() * 1.45;
    const sy = 0.25 + rand() * 0.78;
    const sz = 0.45 + rand() * 1.35;
    dummy.position.set(Math.cos(ang) * rad, sy * 0.22, Math.sin(ang) * rad);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rubbleInst.setMatrixAt(i, dummy.matrix);
    const v = 0.5 + rand() * 0.52;
    tint.setRGB(v, v * 0.94, v * 0.92);
    rubbleInst.setColorAt(i, tint);
  }
  rubbleInst.instanceMatrix.needsUpdate = true;
  if (rubbleInst.instanceColor) rubbleInst.instanceColor.needsUpdate = true;
  rubbleInst.computeBoundingSphere();
  rubbleInst.receiveShadow = true;
  group.add(rubbleInst);

  // =========================================================================
  // 7. ROARING BATTLE FIRES, BACKLIT SMOKE PLUMES & RISING EMBERS
  // =========================================================================
  interface AnimatedSprite {
    sprite: THREE.Sprite;
    baseScaleX: number;
    baseScaleY: number;
    baseY: number;
    baseOpacity: number;
    phase: number;
    speed: number;
  }
  const fires: AnimatedSprite[] = [];
  const smokes: AnimatedSprite[] = [];

  const fireClusters: Array<[number, number, number, number]> = [
    // [x, y, z, scale]
    [-11.8, 1.5, -5.2, 4.4],
    [-10.1, 1.25, -4.6, 3.6],
    [-13.4, 1.7, -6.2, 4.6],
    [-9.2, 0.95, -5.8, 2.8],
    [-8.4, 0.65, 5.2, 2.1],
    [-9.6, 0.85, 6.2, 2.4],
    [11.4, 1.25, -7.2, 3.4],
    [13.6, 1.45, -6.4, 4.2],
    [15.4, 1.15, -5.8, 3.2],
    [9.4, 0.72, -8.8, 2.3],
    // Opposite (+Z) war zone & extended bridge fires
    [-9.4, 1.35, 17.8, 3.8],
    [10.2, 1.45, 17.2, 4.1],
    [14.2, 1.55, 22.8, 4.5],
    [-14.6, 1.65, 23.0, 4.4],
    [23.9, 8.4, 2.6, 3.4], // fire atop the stranded bridge car!
  ];
  fireClusters.forEach(([fx, fy, fz, sc], i) => {
    const mat = trackMat(
      new THREE.SpriteMaterial({
        map: fireTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(mat);
    sp.position.set(fx, fy, fz);
    sp.scale.set(sc * 1.15, sc * 1.25, 1);
    group.add(sp);
    fires.push({
      sprite: sp,
      baseScaleX: sc * 1.15,
      baseScaleY: sc * 1.25,
      baseY: fy,
      baseOpacity: 0.9,
      phase: i * 1.7,
      speed: 2.2 + rand() * 1.8,
    });
  });

  // Dynamic flickering warm firelights reflecting onto the glossy blue-ring battle pad!
  const leftFireLight = new THREE.PointLight(0xff771f, 38, 22, 1.4);
  leftFireLight.position.set(-10.8, 2.6, -4.4);
  group.add(leftFireLight);

  const rightFireLight = new THREE.PointLight(0xff6b1c, 34, 22, 1.4);
  rightFireLight.position.set(12.8, 2.4, -6.2);
  group.add(rightFireLight);

  // Rolling cool lavender-grey backlit ground smoke plumes behind the arena & around tower base
  const smokePositions: Array<[number, number, number, number, number]> = [
    [-2.5, 1.6, -11.4, 8.2, 0.42],
    [2.6, 1.45, -12.6, 9.0, 0.44],
    [7.2, 1.55, -11.8, 8.6, 0.42],
    [-11.6, 3.8, -6.8, 9.4, 0.36],
    [-13.5, 5.2, -7.8, 10.6, 0.3],
    [13.4, 3.1, -8.4, 9.0, 0.38],
    [16.2, 4.4, -9.8, 10.2, 0.32],
    [-6.2, 1.1, -7.8, 6.2, 0.36],
    // Opposite (+Z) war smoke plumes & rising tower fires
    [-10.2, 3.2, 20.5, 9.8, 0.4],
    [11.4, 3.6, 20.2, 10.2, 0.4],
    [0.0, 4.4, 29.0, 11.4, 0.32],
    [22.5, 5.2, 14.0, 9.5, 0.36],
  ];
  smokePositions.forEach(([sx, sy, sz, sc, op], i) => {
    const mat = trackMat(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xc2c4d8,
        transparent: true,
        opacity: op,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(mat);
    sp.position.set(sx, sy, sz);
    sp.scale.set(sc * 1.4, sc * 0.72, 1);
    group.add(sp);
    smokes.push({
      sprite: sp,
      baseScaleX: sc * 1.4,
      baseScaleY: sc * 0.72,
      baseY: sy,
      baseOpacity: op,
      phase: i * 1.3,
      speed: 0.45 + rand() * 0.35,
    });
  });

  // Rising glowing orange battle embers drifting across the arena
  const emberCount = 160;
  const emberPos = new Float32Array(emberCount * 3);
  const emberVel = new Float32Array(emberCount);
  const emberPhase = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (rand() - 0.5) * 30;
    emberPos[i * 3 + 1] = rand() * 12;
    emberPos[i * 3 + 2] = -14 + rand() * 24;
    emberVel[i] = 0.55 + rand() * 1.25;
    emberPhase[i] = rand() * Math.PI * 2;
  }
  const emberGeo = trackGeo(new THREE.BufferGeometry());
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffa638,
      size: 0.14,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const embers = new THREE.Points(emberGeo, emberMat);
  group.add(embers);

  // --- Animation loop ---
  const update = (elapsed: number, delta: number, effectMult: number, ringMult: number) => {
    // Pulse glowing cyan Avengers "A" pad rings
    arenaPadMat.emissiveIntensity = ringMult * (0.94 + Math.sin(elapsed * 2.1) * 0.08);
    blueRingEmissiveMat.emissiveIntensity = ringMult * (1.18 + Math.sin(elapsed * 2.4) * 0.14);
    padBlueLight.intensity = (10 + Math.sin(elapsed * 2.1) * 2.5) * (ringMult / 2.2);

    // Subtle banner wind flutter in the fire updraft
    for (let i = 0; i < bPos.count; i++) {
      const y = bPos.getY(i);
      const tTop = Math.max(0, (2.6 - y) / 5.2);
      const wave =
        Math.sin(elapsed * 3.4 + bPos.getX(i) * 1.8 + y * 1.2) * 0.18 * tTop * tTop;
      bPos.setZ(i, baseBannerZ[i] + wave);
    }
    bPos.needsUpdate = true;

    // Mothership hover bobbing + scrolling tractor beam energy streaks
    mothership.root.position.y = 15.8 + Math.sin(elapsed * 0.72) * 0.32;
    mothership.root.rotation.z = 0.05 + Math.sin(elapsed * 0.48) * 0.015;
    beamTex.offset.x = (elapsed * 0.08) % 1;
    mothership.beamOuter.rotation.y = elapsed * 0.25;
    mothership.beamInner.rotation.y = -elapsed * 0.42;
    (mothership.beamOuter.material as THREE.MeshBasicMaterial).opacity =
      (0.5 + Math.sin(elapsed * 4.5) * 0.08) * Math.min(1.4, effectMult);
    (mothership.beamInner.material as THREE.MeshBasicMaterial).opacity =
      (0.68 + Math.sin(elapsed * 6.0) * 0.1) * Math.min(1.4, effectMult);
    mothership.glowSprite.material.opacity = 0.72 + Math.sin(elapsed * 3.6) * 0.12;

    // Patrol escort ships slowly drifting across the sunset & opposite war skies
    escort1.position.x = -0.2 + Math.sin(elapsed * 0.26) * 2.2;
    escort1.position.y = 13.4 + Math.cos(elapsed * 0.55) * 0.28;
    escort2.position.x = -1.6 + Math.cos(elapsed * 0.18) * 3.1;
    escort2.position.y = 10.6 + Math.sin(elapsed * 0.4) * 0.24;
    escortRear.position.x = 8.5 + Math.sin(elapsed * 0.22) * 5.2;
    escortRear.position.y = 13.8 + Math.cos(elapsed * 0.48) * 0.32;

    // Swirling small war portal animation + crackling rim sparks
    portalDiscOuter.rotation.z = elapsed * 1.1;
    portalDiscInner.rotation.z = -elapsed * 1.65;
    const pPulse = 0.96 + Math.sin(elapsed * 5.2) * 0.06;
    portalGroup.scale.setScalar(pPulse);
    portalLight.intensity = (28 + Math.sin(elapsed * 11.4) * 7) * effectMult;
    portalGlowSprite.material.opacity = (0.48 + Math.sin(elapsed * 6.4) * 0.12) * Math.min(1.3, effectMult);
    for (const ps of portalSparks) {
      const a = ps.angle + elapsed * ps.speed;
      ps.sprite.position.set(
        Math.cos(a) * ps.radius,
        Math.sin(a) * ps.radius,
        Math.sin(elapsed * 5 + ps.angle) * 0.18,
      );
    }

    // Sweeping war-zone searchlights & pulsing skyscraper red aviation beacons
    searchLight1.rotation.z = -0.26 + Math.sin(elapsed * 0.42) * 0.16;
    searchLight2.rotation.z = 0.24 + Math.cos(elapsed * 0.36) * 0.15;
    const bBlink = Math.sin(elapsed * 3.1) > 0.2 ? 1 : 0.2;
    beaconMat.color.setRGB(bBlink, 0.16 * bBlink, 0.12 * bBlink);
    void roofBeacons.length;

    // Flickering left & right roaring battle fires + dynamic floor light reflection
    const fl = 0.85 + Math.sin(elapsed * 9.5) * 0.14 + Math.sin(elapsed * 17.2) * 0.08;
    const fr = 0.88 + Math.cos(elapsed * 8.2) * 0.15 + Math.sin(elapsed * 14.5) * 0.08;
    leftFireLight.intensity = 38 * fl * effectMult;
    rightFireLight.intensity = 34 * fr * effectMult;

    for (const f of fires) {
      const flick = 0.9 + Math.sin(elapsed * f.speed + f.phase) * 0.14;
      f.sprite.scale.set(f.baseScaleX * flick, f.baseScaleY * (0.94 + (flick - 0.9) * 1.6), 1);
      f.sprite.position.y = f.baseY + Math.sin(elapsed * (f.speed * 0.8) + f.phase) * 0.14;
      f.sprite.material.opacity = Math.min(1, f.baseOpacity * (0.85 + 0.2 * flick) * effectMult);
    }

    // Gently billowing backlit battlefield smoke
    for (const s of smokes) {
      const drift = Math.sin(elapsed * s.speed + s.phase);
      s.sprite.scale.set(s.baseScaleX * (1 + drift * 0.06), s.baseScaleY * (1 + drift * 0.08), 1);
      s.sprite.position.y = s.baseY + drift * 0.2;
      s.sprite.material.opacity = s.baseOpacity * (0.9 + drift * 0.1);
    }

    // Running tactical battlefield NPCs sprinting around perimeter cover & +Z war zone
    for (const npc of runningNpcs) {
      npc.progress = (npc.progress + delta * npc.speed) % npc.waypoints.length;
      const idx = Math.floor(npc.progress);
      const nextIdx = (idx + 1) % npc.waypoints.length;
      const frac = npc.progress - idx;
      const p0 = npc.waypoints[idx];
      const p1 = npc.waypoints[nextIdx];
      const x = THREE.MathUtils.lerp(p0[0], p1[0], frac);
      const z = THREE.MathUtils.lerp(p0[1], p1[1], frac);
      const dx = p1[0] - p0[0];
      const dz = p1[1] - p0[1];
      npc.root.position.set(x, Math.abs(Math.sin(elapsed * 12 + npc.phase * 10)) * 0.12, z);
      npc.root.rotation.y = Math.atan2(dx, dz);

      const swing = Math.sin(elapsed * 12.5 + npc.phase * 10) * 0.85;
      npc.leftLeg.rotation.x = swing;
      npc.rightLeg.rotation.x = -swing;
      npc.leftArm.rotation.x = -swing * 0.9;
      npc.rightArm.rotation.x = swing * 0.72 - 0.35;
      npc.torso.rotation.y = -swing * 0.14;
    }

    // Rising embers loop
    const posAttr = emberGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < emberCount; i++) {
      let y = posAttr.getY(i) + emberVel[i] * delta;
      let x = posAttr.getX(i) + Math.sin(elapsed * 1.4 + emberPhase[i]) * delta * 0.32;
      if (y > 12.2) {
        y = 0.1;
        x = (rand() - 0.5) * 30;
      }
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
