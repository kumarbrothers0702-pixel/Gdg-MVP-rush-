import * as THREE from 'three';
import { ProceduralRig } from './proceduralRig';
import { HeroId, StageId } from './types';

export interface ArticulatedCharacter {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cape?: THREE.Mesh;
  weapon?: THREE.Object3D;
  shieldDome?: THREE.Mesh;
  auraRing?: THREE.Mesh;
  contactShadow: THREE.Mesh;
  primaryMaterials: THREE.MeshStandardMaterial[];
  hitFlashTimer: number;
  baseEmissives: number[];
  mixer?: THREE.AnimationMixer;
  proceduralRig?: ProceduralRig;
  hasRealEmbeddedAnim?: boolean;
  isCustom?: boolean;
  leftHandBone?: THREE.Object3D;
  rightHandBone?: THREE.Object3D;
  attachedWeapon?: THREE.Object3D;
  slotId?: string;
  variant?: 'base' | 'alt';
}

function makeMat(
  color: number,
  roughness: number,
  metalness: number,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function makeContactShadow(tex: THREE.Texture, radius = 1.05): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  mesh.renderOrder = 1;
  return mesh;
}

function enableShadows(group: THREE.Object3D): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (m.material instanceof THREE.MeshStandardMaterial) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    }
  });
}

export function buildHeroModel(
  heroId: HeroId,
  contactShadowTex: THREE.Texture,
  runeRingTex: THREE.Texture
): ArticulatedCharacter {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.95;
  root.add(body);

  const head = new THREE.Group();
  head.position.y = 0.85;
  body.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56, 0.58, 0);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.56, 0.58, 0);
  body.add(rightArm);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, -0.05, 0);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, -0.05, 0);
  body.add(rightLeg);

  const primaryMaterials: THREE.MeshStandardMaterial[] = [];
  let cape: THREE.Mesh | undefined;
  let weapon: THREE.Object3D | undefined;

  if (heroId === 'ironman') {
    const crimson = makeMat(0xb91c1c, 0.22, 0.88);
    const gold = makeMat(0xf59e0b, 0.2, 0.94);
    const darkJoint = makeMat(0x1f2937, 0.65, 0.45);
    const arc = makeMat(0x38bdf8, 0.15, 0.2, 0x38bdf8, 2.2);
    primaryMaterials.push(crimson, gold);

    // Tapered chest armor
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.78, 8), crimson);
    torso.position.y = 0.34;
    body.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.36), gold);
    chestPlate.position.set(0, 0.45, 0.16);
    body.add(chestPlate);

    // Glowing triangular/hex Arc core
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 6), arc);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.46, 0.34);
    body.add(core);

    // Waist & thrusters
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 8), darkJoint);
    belt.position.y = -0.02;
    body.add(belt);

    const jetpack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.2), crimson);
    jetpack.position.set(0, 0.44, -0.28);
    body.add(jetpack);
    [-0.14, 0.14].forEach((tx) => {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.16, 8), arc);
      nozzle.position.set(tx, 0.2, -0.32);
      body.add(nozzle);
    });

    // Helmet with gold faceplate & eye slits
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 8), crimson);
    helm.position.y = 0.1;
    head.add(helm);
    const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.12), gold);
    faceplate.position.set(0, 0.09, 0.19);
    head.add(faceplate);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.05), arc);
    visor.position.set(0, 0.13, 0.25);
    head.add(visor);

    // Shoulders & repulsor arms
    [leftArm, rightArm].forEach((arm, idx) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), crimson);
      pauldron.scale.set(1.05, 0.85, 1.0);
      arm.add(pauldron);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.34, 8), gold);
      upper.position.y = -0.22;
      arm.add(upper);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.34, 8), crimson);
      forearm.position.y = -0.52;
      arm.add(forearm);
      const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), arc);
      emitter.position.set(0, -0.7, 0.04);
      arm.add(emitter);
      if (idx === 1) weapon = emitter;
    });

    // Legs & boot jets
    [leftLeg, rightLeg].forEach((leg) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.44, 8), gold);
      thigh.position.y = -0.22;
      leg.add(thigh);
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.46, 8), crimson);
      boot.position.y = -0.66;
      leg.add(boot);
    });
  } else if (heroId === 'captain') {
    const suitBlue = makeMat(0x1d4ed8, 0.62, 0.18);
    const leather = makeMat(0x5c3420, 0.78, 0.1);
    const trimRed = makeMat(0xdc2626, 0.55, 0.25);
    const vibranium = makeMat(0xe2e8f0, 0.18, 0.92);
    const starWhite = makeMat(0xf8fafc, 0.35, 0.3);
    primaryMaterials.push(suitBlue, trimRed);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.4), suitBlue);
    torso.position.y = 0.34;
    body.add(torso);

    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 5), starWhite);
    star.rotation.x = Math.PI / 2;
    star.position.set(0, 0.44, 0.21);
    body.add(star);

    const harness = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.44), leather);
    harness.position.y = 0.02;
    body.add(harness);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.69, 0.16, 0.41), trimRed);
    stripe.position.y = 0.16;
    body.add(stripe);

    // Helmet with jaw strap
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), suitBlue);
    helm.position.y = 0.1;
    head.add(helm);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.16), makeMat(0xe5b899, 0.85, 0.02));
    face.position.set(0, 0.02, 0.15);
    head.add(face);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.04), starWhite);
    emblem.position.set(0, 0.19, 0.22);
    head.add(emblem);

    [leftArm, rightArm].forEach((arm, idx) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), suitBlue);
      arm.add(shoulder);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.42, 8), suitBlue);
      sleeve.position.y = -0.24;
      arm.add(sleeve);
      const glove = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 8), trimRed);
      glove.position.y = -0.54;
      arm.add(glove);

      // Concentric Vibranium Shield on left arm
      if (idx === 0) {
        const shieldGroup = new THREE.Group();
        shieldGroup.position.set(-0.18, -0.42, 0.16);
        shieldGroup.rotation.y = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.07, 24), trimRed);
        rim.rotation.x = Math.PI / 2;
        shieldGroup.add(rim);
        const midRing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), vibranium);
        midRing.rotation.x = Math.PI / 2;
        shieldGroup.add(midRing);
        const innerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 24), trimRed);
        innerRing.rotation.x = Math.PI / 2;
        shieldGroup.add(innerRing);
        const centerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 20), suitBlue);
        centerDisc.rotation.x = Math.PI / 2;
        shieldGroup.add(centerDisc);
        const shieldStar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 5), starWhite);
        shieldStar.rotation.x = Math.PI / 2;
        shieldGroup.add(shieldStar);
        arm.add(shieldGroup);
        weapon = shieldGroup;
      }
    });

    [leftLeg, rightLeg].forEach((leg) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.44, 8), suitBlue);
      thigh.position.y = -0.22;
      leg.add(thigh);
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.46, 8), leather);
      boot.position.y = -0.66;
      leg.add(boot);
    });
  } else {
    // Thor — wide heroic armor, flowing crimson cape, Mjolnir hammer with crackling blue accent
    const steel = makeMat(0x334155, 0.35, 0.82);
    const chrome = makeMat(0xcbd5e1, 0.22, 0.9);
    const crimsonCape = makeMat(0x991b1b, 0.88, 0.04);
    const lightning = makeMat(0x38bdf8, 0.2, 0.4, 0x38bdf8, 1.8);
    const skin = makeMat(0xe7bfa1, 0.8, 0.05);
    primaryMaterials.push(steel, chrome);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.82, 8), steel);
    torso.position.y = 0.36;
    body.add(torso);

    // 6 silver chest discs
    [
      [-0.17, 0.56],
      [0.17, 0.56],
      [-0.16, 0.34],
      [0.16, 0.34],
    ].forEach(([dx, dy]) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 10), chrome);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(dx, dy, 0.36);
      body.add(disc);
    });

    // Flowing crimson cape
    const capeGeo = new THREE.BoxGeometry(0.76, 1.28, 0.06);
    capeGeo.translate(0, -0.58, 0);
    cape = new THREE.Mesh(capeGeo, crimsonCape);
    cape.position.set(0, 0.72, -0.28);
    cape.rotation.x = 0.16;
    body.add(cape);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), skin);
    headMesh.position.y = 0.1;
    head.add(headMesh);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.38), makeMat(0xd4a34c, 0.72, 0.08));
    hair.position.set(0, 0.16, -0.05);
    head.add(hair);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.18), makeMat(0xc1903e, 0.75, 0.05));
    beard.position.set(0, -0.05, 0.15);
    head.add(beard);

    [leftArm, rightArm].forEach((arm, idx) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), steel);
      arm.add(pauldron);
      const biceps = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.36, 8), skin);
      biceps.position.y = -0.22;
      arm.add(biceps);
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.32, 8), chrome);
      bracer.position.y = -0.52;
      arm.add(bracer);

      if (idx === 1) {
        const hammer = new THREE.Group();
        hammer.position.set(0, -0.68, 0.12);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), makeMat(0x5c3d2e, 0.85, 0.05));
        handle.rotation.x = Math.PI / 2;
        hammer.add(handle);
        const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.5), chrome);
        headBlock.position.set(0, 0, 0.36);
        hammer.add(headBlock);
        const rune = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.52), lightning);
        rune.position.set(0, 0, 0.36);
        hammer.add(rune);
        arm.add(hammer);
        weapon = hammer;
      }
    });

    [leftLeg, rightLeg].forEach((leg) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.44, 8), steel);
      thigh.position.y = -0.22;
      leg.add(thigh);
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.46, 8), makeMat(0x1f2937, 0.65, 0.3));
      boot.position.y = -0.66;
      leg.add(boot);
    });
  }

  // Subtle floor ring under hero for crisp spatial readability during busy combat
  const auraMat = new THREE.MeshBasicMaterial({
    map: runeRingTex,
    color: heroId === 'ironman' ? 0xf59e0b : heroId === 'captain' ? 0x3b82f6 : 0x38bdf8,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auraGeo = new THREE.PlaneGeometry(2.1, 2.1);
  auraGeo.rotateX(-Math.PI / 2);
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.position.y = 0.04;
  auraRing.renderOrder = 2;
  root.add(auraRing);

  const contactShadow = makeContactShadow(contactShadowTex, 0.95);
  root.add(contactShadow);
  enableShadows(root);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    weapon,
    auraRing,
    contactShadow,
    primaryMaterials,
    hitFlashTimer: 0,
    baseEmissives: primaryMaterials.map((m) => m.emissiveIntensity),
  };
}

export function buildBossModel(
  stage: StageId,
  contactShadowTex: THREE.Texture,
  runeRingTex: THREE.Texture,
  isIllusion = false
): ArticulatedCharacter {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const scale = stage === 'thanos' ? 1.48 : stage === 'doom' ? 1.38 : stage === 'ultron' ? 1.24 : 1.08;
  body.position.y = 0.95 * scale;
  root.add(body);

  const head = new THREE.Group();
  head.position.y = 0.85 * scale;
  body.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.62 * scale, 0.56 * scale, 0);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.62 * scale, 0.56 * scale, 0);
  body.add(rightArm);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.24 * scale, -0.05 * scale, 0);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.24 * scale, -0.05 * scale, 0);
  body.add(rightLeg);

  const primaryMaterials: THREE.MeshStandardMaterial[] = [];
  let cape: THREE.Mesh | undefined;
  let weapon: THREE.Object3D | undefined;
  let shieldDome: THREE.Mesh | undefined;

  if (stage === 'loki') {
    const emerald = makeMat(isIllusion ? 0x10b981 : 0x065f46, 0.45, 0.45, isIllusion ? 0x10b981 : 0x000000, isIllusion ? 0.4 : 0);
    const gold = makeMat(isIllusion ? 0x34d399 : 0xeab308, 0.24, 0.9, isIllusion ? 0x000000 : 0xca8a04, isIllusion ? 0 : 0.35);
    const capeMat = makeMat(0x064e3b, 0.85, 0.05);
    const scepterGlow = makeMat(0x38bdf8, 0.15, 0.2, 0x38bdf8, 2.0);
    if (isIllusion) {
      [emerald, gold, capeMat].forEach((m) => {
        m.transparent = true;
        m.opacity = 0.68;
      });
    }
    primaryMaterials.push(emerald, gold);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.88, 8), emerald);
    torso.position.y = 0.36;
    body.add(torso);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.42), gold);
    trim.position.y = 0.56;
    body.add(trim);

    const capeGeo = new THREE.BoxGeometry(0.72, 1.38, 0.06);
    capeGeo.translate(0, -0.62, 0);
    cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.72, -0.26);
    cape.rotation.x = 0.14;
    body.add(cape);

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 8), makeMat(0xd6b097, 0.78, 0.05));
    helm.position.y = 0.1;
    head.add(helm);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 16), gold);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.24;
    head.add(crown);
    // Signature curved twin horns
    [-1, 1].forEach((s) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.62, 6), gold);
      horn.position.set(s * 0.24, 0.48, 0.08);
      horn.rotation.z = s * -0.45;
      horn.rotation.x = 0.45;
      head.add(horn);
    });

    [leftArm, rightArm].forEach((arm, idx) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.66, 8), emerald);
      sleeve.position.y = -0.32;
      arm.add(sleeve);
      if (idx === 1) {
        const scepter = new THREE.Group();
        scepter.position.set(0, -0.62, 0.15);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.85, 8), gold);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.z = 0.45;
        scepter.add(shaft);
        const blade = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), scepterGlow);
        blade.position.z = 1.42;
        scepter.add(blade);
        arm.add(scepter);
        weapon = scepter;
      }
    });

    [leftLeg, rightLeg].forEach((leg) => {
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.9, 8), makeMat(0x111827, 0.72, 0.2));
      legMesh.position.y = -0.45;
      leg.add(legMesh);
    });
  } else if (stage === 'ultron') {
    const chrome = makeMat(0x94a3b8, 0.18, 0.95);
    const darkMetal = makeMat(0x1e293b, 0.38, 0.78);
    const crimson = makeMat(0xef4444, 0.2, 0.3, 0xef4444, 2.4);
    primaryMaterials.push(chrome, darkMetal);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 1.0, 8), chrome);
    torso.position.y = 0.42;
    body.add(torso);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), crimson);
    core.position.set(0, 0.52, 0.42);
    body.add(core);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.54), darkMetal);
    rib.position.y = 0.26;
    body.add(rib);

    // Floating robotic halo
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 6, 24), crimson);
    halo.position.set(0, 0.85, -0.35);
    body.add(halo);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.42), chrome);
    skull.position.y = 0.14;
    head.add(skull);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.1), crimson);
    visor.position.set(0, 0.16, 0.2);
    head.add(visor);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.08), crimson);
    jaw.position.set(0, 0.02, 0.2);
    head.add(jaw);

    [leftArm, rightArm].forEach((arm) => {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), darkMetal);
      arm.add(sh);
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.88, 6), chrome);
      limb.position.y = -0.42;
      arm.add(limb);
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), crimson);
      palm.position.y = -0.88;
      arm.add(palm);
    });

    [leftLeg, rightLeg].forEach((leg) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 1.05, 6), darkMetal);
      mesh.position.y = -0.52;
      leg.add(mesh);
    });

    // Kinetic shield dome (visible when Ultron barrier is active)
    const domeGeo = new THREE.SphereGeometry(2.15, 22, 16);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.2,
      wireframe: true,
      depthWrite: false,
    });
    shieldDome = new THREE.Mesh(domeGeo, domeMat);
    shieldDome.position.y = 1.65;
    shieldDome.visible = false;
    root.add(shieldDome);
  } else if (stage === 'thanos') {
    const titanSkin = makeMat(0x6b4c7a, 0.72, 0.06);
    const armorGold = makeMat(0xd4a017, 0.26, 0.88);
    const armorNavy = makeMat(0x1e293b, 0.48, 0.65);
    primaryMaterials.push(armorGold, armorNavy);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.24, 0.82), armorNavy);
    torso.position.y = 0.56;
    body.add(torso);
    const chestGold = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.86), armorGold);
    chestGold.position.y = 0.88;
    body.add(chestGold);

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.54), titanSkin);
    headMesh.position.y = 0.22;
    head.add(headMesh);
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.3, 8), armorGold);
    helm.position.y = 0.42;
    head.add(helm);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.08), makeMat(0xc084fc, 0.2, 0.3, 0xa855f7, 2.0));
    eyes.position.set(0, 0.25, 0.26);
    head.add(eyes);

    [leftArm, rightArm].forEach((arm, idx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), armorGold);
      arm.add(sh);
      const biceps = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.55, 8), titanSkin);
      biceps.position.y = -0.34;
      arm.add(biceps);

      // Left arm wears the Infinity Gauntlet!
      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.23, 0.58, 8),
        idx === 0 ? armorGold : armorNavy
      );
      forearm.position.y = -0.82;
      arm.add(forearm);
      if (idx === 0) {
        const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), armorGold);
        gauntlet.position.y = -1.16;
        arm.add(gauntlet);
        const stoneColors = [0xa855f7, 0x3b82f6, 0xef4444, 0xf97316, 0x22c55e, 0xeab308];
        stoneColors.forEach((c, i) => {
          const stone = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.07, 0),
            makeMat(c, 0.1, 0.2, c, 2.4)
          );
          const col = (i % 3) - 1;
          const row = Math.floor(i / 3);
          stone.position.set(col * 0.13, -1.12 - row * 0.14, 0.24);
          arm.add(stone);
        });
        weapon = gauntlet;
      }
    });

    [leftLeg, rightLeg].forEach((leg) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.62, 8), armorNavy);
      thigh.position.y = -0.3;
      leg.add(thigh);
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.68, 8), armorGold);
      boot.position.y = -0.92;
      leg.add(boot);
    });
  } else {
    // Doctor Doom — armored steel monarch, deep emerald hood & cloak, glowing green arcane runes
    const doomSteel = makeMat(0x64748b, 0.26, 0.9);
    const doomEmerald = makeMat(0x14532d, 0.86, 0.06);
    const doomGold = makeMat(0xca8a04, 0.3, 0.85);
    const arcane = makeMat(0x22c55e, 0.15, 0.2, 0x22c55e, 2.5);
    primaryMaterials.push(doomSteel, doomEmerald);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 1.18, 8), doomSteel);
    torso.position.y = 0.5;
    body.add(torso);
    const tunic = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 0.68), doomEmerald);
    tunic.position.y = 0.32;
    body.add(tunic);

    // Clasp medallions
    [-0.28, 0.28].forEach((mx) => {
      const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10), doomGold);
      clasp.rotation.x = Math.PI / 2;
      clasp.position.set(mx, 0.78, 0.44);
      body.add(clasp);
    });

    // Regal hooded cloak cape
    const capeGeo = new THREE.BoxGeometry(1.18, 2.1, 0.08);
    capeGeo.translate(0, -0.95, 0);
    cape = new THREE.Mesh(capeGeo, doomEmerald);
    cape.position.set(0, 1.0, -0.44);
    cape.rotation.x = 0.14;
    body.add(cape);

    // Overhead Multiverse Crest ring
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 8, 28), arcane);
    crest.position.set(0, 1.15, -0.5);
    body.add(crest);

    // Hood & iron mask
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 8), doomEmerald);
    hood.position.set(0, 0.24, -0.05);
    head.add(hood);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.34), doomSteel);
    mask.position.set(0, 0.12, 0.16);
    head.add(mask);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.08), arcane);
    eyes.position.set(0, 0.16, 0.33);
    head.add(eyes);

    [leftArm, rightArm].forEach((arm, idx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), doomSteel);
      arm.add(sh);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.85, 8), doomSteel);
      sleeve.position.y = -0.45;
      arm.add(sleeve);
      const runeOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), arcane);
      runeOrb.position.set(0, -0.95, 0.12);
      arm.add(runeOrb);
      if (idx === 1) weapon = runeOrb;
    });

    [leftLeg, rightLeg].forEach((leg) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 1.18, 8), doomSteel);
      mesh.position.y = -0.58;
      leg.add(mesh);
    });

    // Multiverse Armor dome (visible when solo damage is locked!)
    const domeGeo = new THREE.IcosahedronGeometry(2.55, 1);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
      depthWrite: false,
    });
    shieldDome = new THREE.Mesh(domeGeo, domeMat);
    shieldDome.position.y = 1.85;
    shieldDome.visible = true;
    root.add(shieldDome);
  }

  // Boss floor ring
  const ringColor =
    stage === 'loki' ? 0x10b981 : stage === 'ultron' ? 0xef4444 : stage === 'thanos' ? 0xa855f7 : 0x22c55e;
  const auraMat = new THREE.MeshBasicMaterial({
    map: runeRingTex,
    color: ringColor,
    transparent: true,
    opacity: isIllusion ? 0.18 : 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auraGeo = new THREE.PlaneGeometry(3.2 * (stage === 'thanos' ? 1.2 : 1), 3.2 * (stage === 'thanos' ? 1.2 : 1));
  auraGeo.rotateX(-Math.PI / 2);
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.position.y = 0.045;
  auraRing.renderOrder = 2;
  root.add(auraRing);

  const contactShadow = makeContactShadow(contactShadowTex, 1.25 * scale);
  root.add(contactShadow);
  enableShadows(root);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    weapon,
    shieldDome,
    auraRing,
    contactShadow,
    primaryMaterials,
    hitFlashTimer: 0,
    baseEmissives: primaryMaterials.map((m) => m.emissiveIntensity),
  };
}

export function buildMinionModel(stage: StageId, contactShadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  if (stage === 'loki') {
    // Chitauri Raider
    const armor = makeMat(0x94a3b8, 0.32, 0.72);
    const accent = makeMat(0x38bdf8, 0.2, 0.3, 0x38bdf8, 1.2);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.76, 0.4), armor);
    torso.position.y = 0.96;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 6), armor);
    head.position.y = 1.5;
    g.add(head);
    const blaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.7), accent);
    blaster.position.set(0.38, 0.95, 0.35);
    g.add(blaster);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.6, 6), makeMat(0x334155, 0.65, 0.4));
    legs.position.y = 0.32;
    g.add(legs);
  } else if (stage === 'ultron') {
    // Hovering Sentry Drone
    const shell = makeMat(0x475569, 0.28, 0.88);
    const eye = makeMat(0xef4444, 0.15, 0.2, 0xef4444, 2.2);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), shell);
    core.position.y = 1.4;
    g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 6, 16), shell);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.4;
    g.add(ring);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), eye);
    lens.position.set(0, 1.4, 0.38);
    g.add(lens);
  } else {
    // Outrider
    const bodyMat = makeMat(0x1e1b2e, 0.72, 0.22);
    const vein = makeMat(0xc084fc, 0.25, 0.2, 0xa855f7, 1.4);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.62), bodyMat);
    torso.position.y = 0.86;
    g.add(torso);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.5), vein);
    crest.position.set(0, 1.24, 0.1);
    g.add(crest);
    const clawL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 5), vein);
    clawL.position.set(-0.48, 0.88, 0.32);
    clawL.rotation.x = Math.PI / 2;
    g.add(clawL);
    const clawR = clawL.clone();
    clawR.position.x = 0.48;
    g.add(clawR);
  }
  g.add(makeContactShadow(contactShadowTex, 0.68));
  enableShadows(g);
  return g;
}

export function buildCoopNodeModel(runeRingTex: THREE.Texture): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const baseMat = makeMat(0x1e293b, 0.35, 0.85);
  const crystalMat = makeMat(0x22c55e, 0.15, 0.3, 0x22c55e, 2.2);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 0.55, 6), baseMat);
  plinth.position.y = 0.275;
  group.add(plinth);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.8, 6), baseMat);
  pillar.position.y = 1.25;
  group.add(pillar);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), crystalMat);
  crystal.position.y = 2.65;
  group.add(crystal);

  const ringGeo = new THREE.PlaneGeometry(2.8, 2.8);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    map: runeRingTex,
    color: 0x4ade80,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.05;
  group.add(ring);

  enableShadows(group);
  return { group, crystal, ring, material: crystalMat };
}

export function disposeCharacter(char: ArticulatedCharacter): void {
  if (char.mixer) {
    char.mixer.stopAllAction();
  }
  char.root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material.dispose();
    }
  });
}
