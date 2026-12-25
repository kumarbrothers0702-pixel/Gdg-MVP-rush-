import * as THREE from 'three';
import { createContactShadowTexture } from './textures';
import type { HeroFormationId } from './presets';

export interface HeroTrioResult {
  group: THREE.Group;
  ironMan: THREE.Group;
  captainAmerica: THREE.Group;
  thor: THREE.Group;
  setFormation: (formation: HeroFormationId) => void;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

function addContactShadow(parent: THREE.Group, tex: THREE.CanvasTexture, radius = 0.92) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.58,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.position.y = 0.015;
  parent.add(shadow);
}

/**
 * Iron Man — Left Hero (faithful stylized red-and-gold armor silhouette from image_e0db733a.png)
 */
function buildIronMan(shadowTex: THREE.CanvasTexture): {
  root: THREE.Group;
  body: THREE.Group;
  arcMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  addContactShadow(root, shadowTex, 0.98);

  const redArmor = new THREE.MeshStandardMaterial({
    color: 0xc21e1e,
    metalness: 0.78,
    roughness: 0.24,
  });
  const goldArmor = new THREE.MeshStandardMaterial({
    color: 0xe6b83c,
    metalness: 0.9,
    roughness: 0.2,
  });
  const darkJoint = new THREE.MeshStandardMaterial({
    color: 0x2a1d1f,
    metalness: 0.45,
    roughness: 0.65,
  });
  const arcMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: new THREE.Color(0xcdeeff),
    emissiveIntensity: 2.3,
    roughness: 0.1,
  });

  // Boots + Legs (bottom flush at y = 0)
  for (const sx of [-0.26, 0.26]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.46), redArmor);
    boot.position.set(sx, 0.12, 0.05);
    boot.castShadow = true;
    body.add(boot);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.3), redArmor);
    shin.position.set(sx, 0.52, 0);
    shin.castShadow = true;
    body.add(shin);

    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.33), goldArmor);
    knee.position.set(sx, 0.78, 0.02);
    body.add(knee);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.32), goldArmor);
    thigh.position.set(sx, 1.02, 0);
    thigh.castShadow = true;
    body.add(thigh);
  }

  // Pelvis / Belt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.44), redArmor);
  pelvis.position.set(0, 1.32, 0);
  pelvis.castShadow = true;
  body.add(pelvis);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.47), goldArmor);
  belt.position.set(0, 1.46, 0);
  body.add(belt);

  // Broad Stylized Chest Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.88, 0.52), redArmor);
  torso.position.set(0, 1.94, 0);
  torso.castShadow = true;
  body.add(torso);

  // Gold collar / chest frame trim (matches screenshot!)
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.55), goldArmor);
  collar.position.set(0, 2.34, 0);
  body.add(collar);

  const chestV = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 6), goldArmor);
  chestV.rotation.x = Math.PI / 2;
  chestV.position.set(0, 1.98, 0.27);
  body.add(chestV);

  // Glowing triangular/heart-like arc reactor
  const arcCore = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 6), arcMat);
  arcCore.rotation.x = Math.PI / 2;
  arcCore.position.set(0, 1.98, 0.29);
  body.add(arcCore);

  // Rounded glossy red shoulder pauldrons
  for (const sx of [-0.66, 0.66]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 12), redArmor);
    pauldron.position.set(sx, 2.24, 0);
    pauldron.castShadow = true;
    body.add(pauldron);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.44, 12), goldArmor);
    upperArm.position.set(sx * 1.04, 1.88, 0);
    upperArm.rotation.z = sx < 0 ? -0.14 : 0.14;
    upperArm.castShadow = true;
    body.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), darkJoint);
    elbow.position.set(sx * 1.1, 1.66, 0);
    body.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.44, 12), redArmor);
    forearm.position.set(sx * 1.12, 1.44, 0.08);
    forearm.rotation.x = -0.25;
    forearm.castShadow = true;
    body.add(forearm);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), arcMat);
    palm.position.set(sx * 1.12, 1.22, 0.16);
    body.add(palm);
  }

  // Helmeted Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.48), redArmor);
  head.position.set(0, 2.66, 0);
  head.castShadow = true;
  body.add(head);

  const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.09), goldArmor);
  faceplate.position.set(0, 2.65, 0.23);
  body.add(faceplate);

  // Horizontal glowing visor eyes
  for (const ex of [-0.1, 0.1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.04), arcMat);
    eye.position.set(ex, 2.71, 0.27);
    body.add(eye);
  }

  return { root, body, arcMat };
}

/**
 * Captain America — Center Hero (sleek dark navy/stealth suit + silver armor + shield)
 */
function buildCaptainAmerica(shadowTex: THREE.CanvasTexture): {
  root: THREE.Group;
  body: THREE.Group;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  addContactShadow(root, shadowTex, 0.92);

  const navySuit = new THREE.MeshStandardMaterial({
    color: 0x1b273b,
    metalness: 0.3,
    roughness: 0.62,
  });
  const silverArmor = new THREE.MeshStandardMaterial({
    color: 0xaab8c9,
    metalness: 0.85,
    roughness: 0.26,
  });
  const crimson = new THREE.MeshStandardMaterial({
    color: 0xa61f24,
    metalness: 0.58,
    roughness: 0.32,
  });
  const iceGlow = new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    emissive: new THREE.Color(0x6ec3ff),
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Grounded boots + athletic legs
  for (const sx of [-0.21, 0.21]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.38), silverArmor);
    boot.position.set(sx, 0.12, 0.04);
    boot.castShadow = true;
    body.add(boot);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.56, 12), navySuit);
    shin.position.set(sx, 0.52, 0);
    shin.castShadow = true;
    body.add(shin);

    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.2), silverArmor);
    knee.position.set(sx, 0.78, 0.05);
    body.add(knee);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 0.48, 12), navySuit);
    thigh.position.set(sx, 1.04, 0);
    thigh.castShadow = true;
    body.add(thigh);
  }

  // Tactical waist & belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.33, 0.16, 14), silverArmor);
  belt.position.set(0, 1.34, 0);
  body.add(belt);

  // Tapered athletic torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.88, 14), navySuit);
  torso.position.set(0, 1.84, 0);
  torso.castShadow = true;
  body.add(torso);

  // Chest silver harness armor + star emblem
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.38), silverArmor);
  plate.position.set(0, 2.02, 0.08);
  body.add(plate);

  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), iceGlow);
  starCore.scale.set(1, 1, 0.35);
  starCore.position.set(0, 2.02, 0.29);
  body.add(starCore);

  // Arms + Vibranium Shield on left forearm
  for (const sx of [-0.52, 0.52]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), silverArmor);
    sh.position.set(sx, 2.16, 0);
    sh.castShadow = true;
    body.add(sh);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.52, 10), navySuit);
    arm.position.set(sx * 1.08, 1.76, 0.02);
    arm.rotation.z = sx < 0 ? -0.18 : 0.18;
    arm.castShadow = true;
    body.add(arm);

    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.36, 10), silverArmor);
    gauntlet.position.set(sx * 1.18, 1.38, 0.09);
    gauntlet.rotation.x = -0.35;
    gauntlet.castShadow = true;
    body.add(gauntlet);
  }

  // Iconic layered Vibranium Shield angled cleanly on left side
  const shield = new THREE.Group();
  shield.position.set(-0.74, 1.48, 0.22);
  shield.rotation.set(0.08, -0.58, 0.12);

  const sOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 32), crimson);
  sOuter.rotation.x = Math.PI / 2;
  sOuter.castShadow = true;
  shield.add(sOuter);

  const sWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.072, 32), silverArmor);
  sWhite.rotation.x = Math.PI / 2;
  shield.add(sWhite);

  const sInnerRed = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.082, 32), crimson);
  sInnerRed.rotation.x = Math.PI / 2;
  shield.add(sInnerRed);

  const sCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.092, 32), navySuit);
  sCenter.rotation.x = Math.PI / 2;
  shield.add(sCenter);

  const sStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), silverArmor);
  sStar.scale.set(1, 1, 0.32);
  sStar.position.z = 0.055;
  shield.add(sStar);
  body.add(shield);

  // Sculpted Helmeted Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), navySuit);
  head.position.set(0, 2.52, 0);
  head.scale.set(0.92, 1.08, 0.96);
  head.castShadow = true;
  body.add(head);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.18), silverArmor);
  brow.position.set(0, 2.56, 0.16);
  body.add(brow);

  const chin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.2), silverArmor);
  chin.position.set(0, 2.38, 0.14);
  body.add(chin);

  return { root, body };
}

/**
 * Thor — Right Hero (blonde Norse warrior, silver pauldrons & chest discs, red cape, Mjolnir)
 */
function buildThor(shadowTex: THREE.CanvasTexture): {
  root: THREE.Group;
  body: THREE.Group;
  cape: THREE.Mesh;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  addContactShadow(root, shadowTex, 0.96);

  const darkTunic = new THREE.MeshStandardMaterial({
    color: 0x202736,
    metalness: 0.28,
    roughness: 0.62,
  });
  const silverMetal = new THREE.MeshStandardMaterial({
    color: 0xc2cbd6,
    metalness: 0.88,
    roughness: 0.24,
  });
  const capeRed = new THREE.MeshStandardMaterial({
    color: 0xa61c1f,
    metalness: 0.08,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const hairGold = new THREE.MeshStandardMaterial({
    color: 0xe3cb88,
    metalness: 0.1,
    roughness: 0.72,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a88a,
    metalness: 0.05,
    roughness: 0.65,
  });

  // Heavy grounded dark boots & legs
  for (const sx of [-0.25, 0.25]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.44), darkTunic);
    boot.position.set(sx, 0.12, 0.04);
    boot.castShadow = true;
    body.add(boot);

    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.96, 0.29), darkTunic);
    leg.position.set(sx, 0.72, 0);
    leg.castShadow = true;
    body.add(leg);
  }

  // Broad Norse armored torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.96, 0.5), darkTunic);
  torso.position.set(0, 1.72, 0);
  torso.castShadow = true;
  body.add(torso);

  // Classic 6 silver chest armor discs (exact detail from image_e0db733a.png!)
  for (let row = 0; row < 3; row++) {
    for (const sx of [-0.22, 0.22]) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), silverMetal);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(sx, 2.02 - row * 0.26, 0.27);
      body.add(disc);
    }
  }

  // Flowing crimson cape anchored behind shoulders
  const capeGeo = new THREE.PlaneGeometry(1.12, 2.05, 6, 12);
  capeGeo.translate(0, -1.025, 0);
  const cape = new THREE.Mesh(capeGeo, capeRed);
  cape.position.set(0, 2.24, -0.3);
  cape.rotation.x = 0.2;
  cape.castShadow = true;
  body.add(cape);

  // Metallic silver rounded shoulder pauldrons & arms
  for (const sx of [-0.62, 0.62]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), silverMetal);
    pauldron.position.set(sx, 2.08, 0);
    pauldron.castShadow = true;
    body.add(pauldron);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.48, 10), darkTunic);
    upperArm.position.set(sx * 1.04, 1.74, 0.02);
    upperArm.rotation.z = sx < 0 ? -0.15 : 0.15;
    upperArm.castShadow = true;
    body.add(upperArm);

    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.14, 0.36, 10), silverMetal);
    bracer.position.set(sx * 1.12, 1.38, 0.1);
    bracer.rotation.x = -0.32;
    bracer.castShadow = true;
    body.add(bracer);
  }

  // Mjolnir Hammer gripped in his left hand (viewer's right, matching screenshot!)
  const mjolnir = new THREE.Group();
  mjolnir.position.set(0.76, 1.24, 0.28);
  mjolnir.rotation.set(0.35, 0.2, -0.22);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.64, 8), darkTunic);
  handle.position.y = -0.18;
  mjolnir.add(handle);
  const headBrick = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.46), silverMetal);
  headBrick.position.y = 0.2;
  headBrick.castShadow = true;
  mjolnir.add(headBrick);
  body.add(mjolnir);

  // Head with flat blonde hair cap (matching silhouette!)
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.4), skinMat);
  face.position.set(0, 2.42, 0);
  face.castShadow = true;
  body.add(face);

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.46), hairGold);
  hairTop.position.set(0, 2.6, -0.02);
  body.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.18), hairGold);
  hairBack.position.set(0, 2.42, -0.18);
  body.add(hairBack);

  return { root, body, cape };
}

export function buildHeroTrio(): HeroTrioResult {
  const group = new THREE.Group();
  const shadowTex = createContactShadowTexture();

  const iron = buildIronMan(shadowTex);
  const cap = buildCaptainAmerica(shadowTex);
  const thor = buildThor(shadowTex);

  // Default V-formation directly matching image_e0db733a.png standing on the glowing golden A ring!
  const targets = {
    iron: new THREE.Vector3(-2.35, 0, 1.55),
    cap: new THREE.Vector3(0, 0, -0.35),
    thor: new THREE.Vector3(2.35, 0, 1.55),
  };

  iron.root.position.copy(targets.iron);
  iron.root.rotation.y = 0.16;

  cap.root.position.copy(targets.cap);
  cap.root.rotation.y = 0.0;

  thor.root.position.copy(targets.thor);
  thor.root.rotation.y = -0.16;

  group.add(iron.root, cap.root, thor.root);

  const setFormation = (formation: HeroFormationId) => {
    if (formation === 'v-shape') {
      targets.iron.set(-2.35, 0, 1.55);
      targets.cap.set(0, 0, -0.35);
      targets.thor.set(2.35, 0, 1.55);
    } else {
      targets.iron.set(-2.1, 0, 0.85);
      targets.cap.set(0, 0, 0.85);
      targets.thor.set(2.1, 0, 0.85);
    }
  };

  const update = (elapsed: number, delta: number) => {
    // Smooth formation gliding
    iron.root.position.x = THREE.MathUtils.damp(iron.root.position.x, targets.iron.x, 5, delta);
    iron.root.position.z = THREE.MathUtils.damp(iron.root.position.z, targets.iron.z, 5, delta);
    cap.root.position.x = THREE.MathUtils.damp(cap.root.position.x, targets.cap.x, 5, delta);
    cap.root.position.z = THREE.MathUtils.damp(cap.root.position.z, targets.cap.z, 5, delta);
    thor.root.position.x = THREE.MathUtils.damp(thor.root.position.x, targets.thor.x, 5, delta);
    thor.root.position.z = THREE.MathUtils.damp(thor.root.position.z, targets.thor.z, 5, delta);

    // Subtle heroic idle breathing
    iron.body.position.y = Math.sin(elapsed * 2.1) * 0.032;
    cap.body.position.y = Math.sin(elapsed * 1.8 + 1.2) * 0.024;
    thor.body.position.y = Math.sin(elapsed * 1.65 + 2.4) * 0.028;

    // Subtle arc reactor pulse
    iron.arcMat.emissiveIntensity = 2.0 + Math.sin(elapsed * 3.0) * 0.35;

    // Sunset breeze gently rippling Thor's cape
    thor.cape.rotation.x = 0.2 + Math.sin(elapsed * 2.2) * 0.055;
  };

  const dispose = () => {
    shadowTex.dispose();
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
    ironMan: iron.root,
    captainAmerica: cap.root,
    thor: thor.root,
    setFormation,
    update,
    dispose,
  };
}
