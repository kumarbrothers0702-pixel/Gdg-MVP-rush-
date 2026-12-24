import * as THREE from 'three';

type BoneKey =
  | 'hips'
  | 'spine'
  | 'chest'
  | 'head'
  | 'leftUpperArm'
  | 'rightUpperArm'
  | 'leftForeArm'
  | 'rightForeArm'
  | 'leftThigh'
  | 'rightThigh'
  | 'leftCalf'
  | 'rightCalf';

interface BoundBone {
  node: THREE.Object3D;
  restQuat: THREE.Quaternion;
  parentWorldInv: THREE.Quaternion;
  parentWorld: THREE.Quaternion;
}

export interface ProceduralRig {
  bones: Partial<Record<BoneKey, BoundBone>>;
  boneCount: number;
  hipRestY: number;
}

export type ProceduralActionKind =
  | 'none'
  | 'primary'
  | 'secondary'
  | 'special'
  | 'dodge'
  | 'block'
  | 'telegraph'
  | 'gauntlet_power'
  | 'gauntlet_mind'
  | 'doom_magic'
  | 'doom_summon'
  | 'sword_sweep'
  | 'roar';

export interface ProceduralPoseInput {
  time: number;
  moving: boolean;
  cycle: number;
  attackTimer: number;
  attackDuration: number;
  comboStep: number; // 0 = none, 1 = jab, 2 = cross, 3 = finisher
  actionKind: ProceduralActionKind;
  blocking: boolean;
  dodging: boolean;
  isBoss?: boolean;
  slotId?: string;
}

const SKIP_RE = /(twist|hlp|helper|ref_|_end|end_|ik_|ctrl|fx|_fx|socket|attach|weapon|prop|cloth|cape|skirt|hair|finger|thumb|index|middle|ring|pinky|toe|eye|jaw|tongue|brow|lip|cheek|ear|nose|corrective|roll)/i;

const BONE_PATTERNS: Record<BoneKey, RegExp[]> = {
  hips: [/^bip\d*\s*pelvis/i, /^bip_pelvis/i, /mixamorig.*hips/i, /^pelvis/i, /^hips/i, /^root_m/i],
  spine: [/mixamorig.*spine$/i, /mixamorig.*spine_\d+$/i, /^bip\d*\s*spine$/i, /^bip\d*\s*spine_\d+$/i, /^bip_spine_0/i, /^spine_0?1/i, /^spine1_m/i, /^spine$/i],
  chest: [/mixamorig.*spine2/i, /mixamorig.*spine1/i, /^bip\d*\s*spine[12]/i, /^bip_spine_[23]/i, /^spine_0?[34]/i, /^spine2_m/i, /^chest/i],
  head: [/mixamorig.*head$/i, /mixamorig.*head_\d+$/i, /^bip\d*\s*head/i, /^bip_head/i, /^head_m/i, /^head$/i, /^head_\d+$/i],
  leftUpperArm: [/mixamorig.*leftarm/i, /^bip\d*\s*l\s*upperarm/i, /^bip_upperarm_l/i, /^upperarm_l/i, /^leftarm/i, /^shoulder_l/i, /^arm_l/i, /^l_upperarm/i],
  rightUpperArm: [/mixamorig.*rightarm/i, /^bip\d*\s*r\s*upperarm/i, /^bip_upperarm_r/i, /^upperarm_r/i, /^rightarm/i, /^shoulder_r/i, /^arm_r/i, /^r_upperarm/i],
  leftForeArm: [/mixamorig.*leftforearm/i, /^bip\d*\s*l\s*forearm/i, /^bip_lowerarm_l/i, /^lowerarm_l/i, /^leftforearm/i, /^elbow_l/i, /^forearm_l/i, /^l_forearm/i],
  rightForeArm: [/mixamorig.*rightforearm/i, /^bip\d*\s*r\s*forearm/i, /^bip_lowerarm_r/i, /^lowerarm_r/i, /^rightforearm/i, /^elbow_r/i, /^forearm_r/i, /^r_forearm/i],
  leftThigh: [/mixamorig.*leftupleg/i, /^bip\d*\s*l\s*thigh/i, /^bip_hip_l/i, /^thigh_l/i, /^leftupleg/i, /^hip_l/i, /^l_thigh/i],
  rightThigh: [/mixamorig.*rightupleg/i, /^bip\d*\s*r\s*thigh/i, /^bip_hip_r/i, /^thigh_r/i, /^rightupleg/i, /^hip_r/i, /^r_thigh/i],
  leftCalf: [/mixamorig.*leftleg/i, /^bip\d*\s*l\s*calf/i, /^bip_knee_l/i, /^calf_l/i, /^leftleg/i, /^knee_l/i, /^l_calf/i],
  rightCalf: [/mixamorig.*rightleg/i, /^bip\d*\s*r\s*calf/i, /^bip_knee_r/i, /^calf_r/i, /^rightleg/i, /^knee_r/i, /^r_calf/i],
};

function cleanBoneName(raw: string): string {
  // Strip trailing numeric export suffixes like "_015", "_12" only when preceded by non-digit word boundary
  return raw.replace(/_\d+$/, '').trim();
}

const _euler = new THREE.Euler();
const _deltaModelQuat = new THREE.Quaternion();
const _tmpQuat = new THREE.Quaternion();
const _modelRootWorldQuat = new THREE.Quaternion();
const _modelRootWorldInv = new THREE.Quaternion();

/**
 * Inspects a cloned GLB scene graph once and binds standard humanoid/biped bones
 * without modifying any meshes, geometry, or textures.
 */
export function bindProceduralRig(root: THREE.Object3D): ProceduralRig {
  root.updateMatrixWorld(true);
  root.getWorldQuaternion(_modelRootWorldQuat);
  _modelRootWorldInv.copy(_modelRootWorldQuat).invert();

  const candidates: Array<{ node: THREE.Object3D; clean: string; raw: string; isBone: boolean }> = [];
  root.traverse((obj) => {
    if (!obj.name) return;
    const isBone = (obj as THREE.Bone).isBone === true;
    const raw = obj.name;
    if (SKIP_RE.test(raw)) return;
    candidates.push({ node: obj, clean: cleanBoneName(raw), raw, isBone });
  });

  // Prefer actual THREE.Bone nodes first
  candidates.sort((a, b) => Number(b.isBone) - Number(a.isBone));

  const bones: Partial<Record<BoneKey, BoundBone>> = {};
  const usedNodes = new Set<THREE.Object3D>();
  let boneCount = 0;

  (Object.keys(BONE_PATTERNS) as BoneKey[]).forEach((key) => {
    const patterns = BONE_PATTERNS[key];
    for (const pat of patterns) {
      const hit = candidates.find(
        (c) => !usedNodes.has(c.node) && (pat.test(c.clean) || pat.test(c.raw))
      );
      if (hit) {
        usedNodes.add(hit.node);
        const parentWorld = new THREE.Quaternion();
        if (hit.node.parent) {
          hit.node.parent.getWorldQuaternion(parentWorld);
        }
        // Express parent orientation relative to model root so pose axes are always character-space
        parentWorld.premultiply(_modelRootWorldInv);
        const parentWorldInv = parentWorld.clone().invert();
        bones[key] = {
          node: hit.node,
          restQuat: hit.node.quaternion.clone(),
          parentWorld,
          parentWorldInv,
        };
        boneCount += 1;
        break;
      }
    }
  });

  return {
    bones,
    boneCount,
    hipRestY: bones.hips ? bones.hips.node.position.y : 0,
  };
}

/**
 * Applies a rotation delta specified in model/character space:
 *   +X = pitch backward/forward (negative pitches forward/raises arm forward in right-handed +Z forward)
 *   +Y = yaw left/right
 *   +Z = roll tilt
 */
function applyBoneDelta(bound: BoundBone | undefined, rx: number, ry: number, rz: number): void {
  if (!bound) return;
  _euler.set(rx, ry, rz, 'YXZ');
  _deltaModelQuat.setFromEuler(_euler);
  // Convert model-space delta into parent-local delta and apply on top of rest pose
  _tmpQuat
    .copy(bound.parentWorldInv)
    .multiply(_deltaModelQuat)
    .multiply(bound.parentWorld)
    .multiply(bound.restQuat);
  bound.node.quaternion.slerp(_tmpQuat, 0.65);
}

/**
 * Drives real skeletal bones + whole-body combo choreography for any custom GLB character.
 * Safe on both rigged and static GLBs while leaving meshes and textures 100% unchanged.
 */
export function updateProceduralCharacterPose(
  rig: ProceduralRig | undefined,
  bodyGroup: THREE.Group,
  pose: ProceduralPoseInput,
  hasEmbeddedAnim: boolean,
  dt: number
): void {
  const { time, moving, cycle, attackTimer, attackDuration, comboStep, actionKind, blocking, dodging, isBoss, slotId } = pose;
  const speedScale = isBoss ? 0.78 : 1.0;

  // Normalized 0..1 progress through active attack
  const dur = Math.max(0.15, attackDuration);
  const p = attackTimer > 0 ? THREE.MathUtils.clamp(1 - attackTimer / dur, 0, 1) : 0;

  // --- 1. Whole-body secondary motion (enhances both skeletal & embedded-anim models!) ---
  let targetBodyY = 0;
  let targetBodyPitch = 0;
  let targetBodyYaw = 0;
  let targetBodyRoll = 0;
  let targetBodyZ = 0;

  if (dodging) {
    targetBodyPitch = 0.42;
    targetBodyY = 0.14;
    targetBodyZ = 0.25;
  } else if (blocking) {
    targetBodyY = -0.05;
    targetBodyPitch = -0.08;
  } else if (attackTimer > 0 && actionKind !== 'none') {
    if (actionKind === 'gauntlet_power') {
      // Thanos Power Stone Slam: heavy raise & twist -> crushing ground smash
      if (p < 0.46) {
        const w = p / 0.46;
        targetBodyY = Math.sin(w * Math.PI * 0.5) * 0.52;
        targetBodyPitch = -0.24 * w;
        targetBodyYaw = -0.52 * w;
        targetBodyRoll = 0.08 * w;
      } else {
        const s = Math.min(1, (p - 0.46) / 0.34);
        targetBodyY = Math.max(0, (1 - s * 1.15) * 0.52);
        targetBodyPitch = THREE.MathUtils.lerp(-0.24, 0.34, s);
        targetBodyYaw = THREE.MathUtils.lerp(-0.52, 0.38, s);
        targetBodyZ = Math.sin(s * Math.PI) * 0.55;
      }
    } else if (actionKind === 'gauntlet_mind') {
      // Thanos Mind Stone Beam: planted recoil & focused thrust
      const s = Math.sin(p * Math.PI);
      targetBodyYaw = -0.34 * s;
      targetBodyPitch = 0.06 * s;
      targetBodyZ = -0.14 * s + (p < 0.25 ? 0.2 * (p / 0.25) : 0);
      targetBodyY = 0.06 * s;
    } else if (actionKind === 'doom_magic') {
      // Doctor Doom black & green arcane cast: levitating command & thrust
      const s = Math.sin(p * Math.PI);
      targetBodyY = 0.24 + 0.22 * s;
      targetBodyYaw = THREE.MathUtils.lerp(-0.38, 0.42, p);
      targetBodyPitch = p < 0.35 ? -0.14 * (p / 0.35) : 0.16 * s;
      targetBodyZ = 0.22 * s;
    } else if (actionKind === 'doom_summon') {
      // Doctor Doom Dark Rift ritual: ominous rise then downward command slam
      if (p < 0.52) {
        const w = p / 0.52;
        targetBodyY = 0.25 + w * 0.85;
        targetBodyPitch = -0.24 * w;
        targetBodyYaw = Math.sin(w * Math.PI * 2) * 0.18;
      } else {
        const s = Math.min(1, (p - 0.52) / 0.48);
        targetBodyY = THREE.MathUtils.lerp(1.1, 0.12, s);
        targetBodyPitch = THREE.MathUtils.lerp(-0.24, 0.26, s);
        targetBodyZ = 0.32 * Math.sin(s * Math.PI);
      }
    } else if (actionKind === 'sword_sweep') {
      const s = Math.sin(p * Math.PI);
      targetBodyYaw = THREE.MathUtils.lerp(-0.62, 0.68, p);
      targetBodyPitch = 0.2 * s;
      targetBodyZ = 0.42 * s;
      targetBodyY = 0.14 * s;
    } else if (actionKind === 'roar') {
      const s = Math.sin(p * Math.PI);
      targetBodyPitch = -0.26 * s - Math.sin(time * 20) * 0.03 * s;
      targetBodyY = 0.22 * s;
    } else if (actionKind === 'special') {
      // Dramatic leap windup -> heavy ground slam!
      if (p < 0.42) {
        const w = p / 0.42;
        targetBodyY = Math.sin(w * Math.PI * 0.5) * 0.78;
        targetBodyPitch = -0.22 * w;
        targetBodyYaw = -0.45 * w;
      } else {
        const s = (p - 0.42) / 0.58;
        targetBodyY = Math.max(0, (1 - s * 1.4) * 0.78);
        targetBodyPitch = THREE.MathUtils.lerp(-0.22, 0.34, Math.min(1, s * 1.8));
        targetBodyYaw = THREE.MathUtils.lerp(-0.45, 0.2, s);
        targetBodyZ = Math.sin(Math.min(1, s) * Math.PI) * 0.45;
      }
    } else if (actionKind === 'telegraph') {
      targetBodyPitch = -0.18 - Math.sin(time * 18) * 0.04;
      targetBodyY = 0.16;
    } else if (comboStep === 3) {
      // Heavy finisher overhead slam
      const arc = Math.sin(p * Math.PI);
      targetBodyY = p < 0.4 ? arc * 0.48 : 0;
      targetBodyPitch = p < 0.4 ? -0.22 * arc : 0.3 * Math.sin(((p - 0.4) / 0.6) * Math.PI);
      targetBodyZ = arc * 0.42;
    } else if (comboStep === 2) {
      // Left cross / sweeping cleave
      const arc = Math.sin(p * Math.PI);
      targetBodyYaw = THREE.MathUtils.lerp(-0.42, 0.52, p);
      targetBodyRoll = -0.12 * arc;
      targetBodyZ = arc * 0.28;
      targetBodyPitch = 0.14 * arc;
    } else {
      // Right jab / quick strike
      const arc = Math.sin(p * Math.PI);
      targetBodyYaw = THREE.MathUtils.lerp(0.36, -0.42, p);
      targetBodyRoll = 0.08 * arc;
      targetBodyZ = arc * 0.24;
      targetBodyPitch = 0.11 * arc;
    }
  } else if (moving) {
    targetBodyY =
      slotId === 'doom'
        ? 0.22 + Math.sin(time * 3.2) * 0.08
        : Math.abs(Math.sin(cycle)) * 0.09 * speedScale;
    targetBodyPitch = slotId === 'doom' ? 0.15 : 0.11;
    targetBodyRoll = Math.sin(cycle) * (slotId === 'doom' ? 0.05 : 0.035);
  } else if (slotId === 'doom') {
    // Regal mystic hover idle for Doctor Doom
    targetBodyY = 0.18 + Math.sin(time * 2.1) * 0.09;
    targetBodyYaw = Math.sin(time * 0.9) * 0.08;
    targetBodyRoll = Math.sin(time * 1.3) * 0.03;
  } else if (slotId === 'thanos') {
    // Heavy warlord breathing & subtle shoulder sway
    targetBodyY = Math.sin(time * 1.8) * 0.04;
    targetBodyYaw = Math.sin(time * 0.75) * 0.07;
  } else {
    targetBodyY = Math.sin(time * 2.2) * 0.025;
  }

  bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, targetBodyY, 13, dt);
  bodyGroup.position.z = THREE.MathUtils.damp(bodyGroup.position.z, targetBodyZ, 13, dt);
  bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, targetBodyPitch, 13, dt);
  bodyGroup.rotation.y = THREE.MathUtils.damp(bodyGroup.rotation.y, targetBodyYaw, 14, dt);
  bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, targetBodyRoll, 13, dt);

  // Skip overriding bones when a model already plays real embedded combat/idle animations
  if (!rig || rig.boneCount === 0 || hasEmbeddedAnim) return;

  // --- 2. Skeletal Bone Pose Targets (character-space deltas) ---
  const breath = Math.sin(time * (isBoss ? 2.0 : 2.4));
  const sway = Math.sin(time * (isBoss ? 1.1 : 1.45));
  const stride = moving ? Math.sin(cycle) : 0;
  const kneeL = moving ? Math.max(0, Math.sin(cycle + 0.9)) * 0.65 : 0.06;
  const kneeR = moving ? Math.max(0, Math.sin(cycle + Math.PI + 0.9)) * 0.65 : 0.06;

  let spinePitch = 0.04 + breath * 0.03;
  let spineYaw = sway * 0.04;
  let chestPitch = breath * 0.035;
  let chestYaw = moving ? -stride * 0.12 : sway * 0.06;
  let headPitch = -0.04 - breath * 0.02;
  let headYaw = -sway * 0.08;

  // Distinct idle fighting stances so every character looks alive & in character
  let lArmX = moving ? stride * 0.55 : -0.22 + breath * 0.05;
  let rArmX = moving ? -stride * 0.55 : -0.28 - breath * 0.05;
  let lArmZ = 0.14;
  let rArmZ = -0.14;
  let lForeX = moving ? -0.35 - Math.max(0, stride) * 0.35 : -0.45;
  let rForeX = moving ? -0.35 - Math.max(0, -stride) * 0.35 : -0.52;

  let lThighX = moving ? -stride * 0.52 : -0.05;
  let rThighX = moving ? stride * 0.52 : 0.05;
  let lCalfX = kneeL;
  let rCalfX = kneeR;

  if (!moving && slotId === 'thanos') {
    // Thanos holds his Infinity Gauntlet (left arm) poised forward, inspecting/flexing power
    spinePitch = 0.06 + breath * 0.04;
    chestYaw = -0.12 + sway * 0.07;
    lArmX = -0.78 + Math.sin(time * 2.2) * 0.1;
    lArmZ = 0.28;
    lForeX = -0.68 + Math.sin(time * 2.6) * 0.08;
    rArmX = -0.24 - breath * 0.05;
    rArmZ = -0.26;
    rForeX = -0.38;
    lThighX = -0.14;
    rThighX = 0.12;
  } else if (!moving && slotId === 'doom') {
    // Doctor Doom hovers in a poised arcane stance, emerald energy ready in both hands
    spinePitch = -0.03 + breath * 0.04;
    chestPitch = -0.04 + breath * 0.04;
    lArmX = -0.68 + Math.sin(time * 2.3) * 0.14;
    rArmX = -0.64 - Math.sin(time * 2.3 + 0.8) * 0.14;
    lArmZ = 0.38 + sway * 0.08;
    rArmZ = -0.38 - sway * 0.08;
    lForeX = -0.62;
    rForeX = -0.58;
    lThighX = 0.16;
    rThighX = 0.24;
    lCalfX = 0.28;
    rCalfX = 0.42;
  } else if (!moving && (slotId === 'hela' || slotId === 'surtur')) {
    lArmX = -0.32 + breath * 0.06;
    rArmX = -0.45 - breath * 0.06;
    lArmZ = 0.24;
    rArmZ = -0.28;
    rForeX = -0.58;
  }

  if (dodging) {
    spinePitch = 0.28;
    lArmX = 0.45;
    rArmX = 0.45;
    lForeX = -0.6;
    rForeX = -0.6;
    lThighX = -0.45;
    rThighX = 0.35;
    lCalfX = 0.55;
    rCalfX = 0.45;
  } else if (blocking) {
    spinePitch = 0.1;
    lArmX = -1.15;
    lArmZ = -0.45;
    lForeX = -0.85;
    rArmX = -0.6;
    rForeX = -0.7;
  } else if (attackTimer > 0 && actionKind !== 'none') {
    if (actionKind === 'gauntlet_power') {
      // Thanos Power Stone Slam: raise left gauntlet high overhead, then slam earth-shatteringly!
      if (p < 0.46) {
        const w = p / 0.46;
        spinePitch = -0.26 * w;
        chestYaw = -0.58 * w;
        headPitch = -0.28 * w;
        lArmX = THREE.MathUtils.lerp(-0.6, -2.65, w);
        lArmZ = THREE.MathUtils.lerp(0.25, 0.42, w);
        lForeX = -0.18;
        rArmX = -0.42 - 0.3 * w;
        rArmZ = -0.45;
        rForeX = -0.55;
        lThighX = -0.35 * w;
        rThighX = 0.28 * w;
      } else {
        const s = Math.min(1, (p - 0.46) / 0.34);
        spinePitch = THREE.MathUtils.lerp(-0.26, 0.52, s);
        chestYaw = THREE.MathUtils.lerp(-0.58, 0.48, s);
        headPitch = THREE.MathUtils.lerp(-0.28, 0.18, s);
        lArmX = THREE.MathUtils.lerp(-2.65, -0.52, s);
        lArmZ = THREE.MathUtils.lerp(0.42, -0.24, s);
        lForeX = -0.32;
        rArmX = -0.25;
        rArmZ = -0.55;
        rForeX = -0.45;
        lThighX = -0.42;
        lCalfX = 0.52;
        rThighX = 0.35;
      }
    } else if (actionKind === 'gauntlet_mind') {
      // Thanos Mind Stone Beam: lock target, thrust left gauntlet straight forward!
      const s = Math.sin(Math.min(1, p * 1.15) * Math.PI);
      const hold = p < 0.2 ? p / 0.2 : p > 0.82 ? (1 - p) / 0.18 : 1;
      spinePitch = -0.05 * hold;
      chestYaw = -0.38 * hold;
      headYaw = 0.32 * hold;
      headPitch = -0.06 * hold;
      lArmX = THREE.MathUtils.lerp(-0.6, -1.56, hold);
      lArmZ = 0.08;
      lForeX = -0.06;
      rArmX = -0.35 + s * 0.2;
      rArmZ = -0.42;
      rForeX = -0.78;
      lThighX = -0.28 * hold;
      rThighX = 0.26 * hold;
      lCalfX = 0.25 * hold;
    } else if (actionKind === 'doom_magic') {
      // Doctor Doom Black & Green Arcane Cast: sweeping gather -> dual-palm sorcerer blast
      if (p < 0.38) {
        const w = p / 0.38;
        spinePitch = -0.16 * w;
        chestYaw = -0.32 * w;
        lArmX = THREE.MathUtils.lerp(-0.6, -1.35, w);
        rArmX = THREE.MathUtils.lerp(-0.6, -1.15, w);
        lArmZ = THREE.MathUtils.lerp(0.35, 1.08, w);
        rArmZ = THREE.MathUtils.lerp(-0.35, -1.08, w);
        lForeX = -0.75 * w;
        rForeX = -0.75 * w;
      } else {
        const s = Math.min(1, (p - 0.38) / 0.38);
        spinePitch = THREE.MathUtils.lerp(-0.16, 0.22, s);
        chestYaw = THREE.MathUtils.lerp(-0.32, 0.38, s);
        lArmX = THREE.MathUtils.lerp(-1.35, -1.58, s);
        rArmX = THREE.MathUtils.lerp(-1.15, -1.48, s);
        lArmZ = THREE.MathUtils.lerp(1.08, 0.14, s);
        rArmZ = THREE.MathUtils.lerp(-1.08, -0.14, s);
        lForeX = -0.12;
        rForeX = -0.12;
      }
      lThighX = 0.18;
      rThighX = 0.3;
      lCalfX = 0.34;
      rCalfX = 0.5;
    } else if (actionKind === 'doom_summon') {
      // Doctor Doom Dark Rift Invocation: ascend, arms flung wide to sky, then command downward!
      if (p < 0.54) {
        const w = p / 0.54;
        spinePitch = -0.28 * w;
        chestPitch = -0.18 * w;
        headPitch = -0.35 * w;
        lArmX = THREE.MathUtils.lerp(-0.6, -2.45, w);
        rArmX = THREE.MathUtils.lerp(-0.6, -2.45, w);
        lArmZ = 0.65 * w;
        rArmZ = -0.65 * w;
        lForeX = -0.22;
        rForeX = -0.22;
      } else {
        const s = Math.min(1, (p - 0.54) / 0.36);
        spinePitch = THREE.MathUtils.lerp(-0.28, 0.32, s);
        headPitch = THREE.MathUtils.lerp(-0.35, 0.16, s);
        lArmX = THREE.MathUtils.lerp(-2.45, -0.92, s);
        rArmX = THREE.MathUtils.lerp(-2.45, -0.92, s);
        lArmZ = THREE.MathUtils.lerp(0.65, 0.2, s);
        rArmZ = THREE.MathUtils.lerp(-0.65, -0.2, s);
        lForeX = -0.3;
        rForeX = -0.3;
      }
      lThighX = 0.22;
      rThighX = 0.36;
      lCalfX = 0.42;
      rCalfX = 0.58;
    } else if (actionKind === 'sword_sweep') {
      const s = Math.sin(p * Math.PI);
      spinePitch = 0.18 * s;
      chestYaw = THREE.MathUtils.lerp(-0.68, 0.72, p);
      rArmX = -1.65 * s - 0.25;
      rArmZ = THREE.MathUtils.lerp(-0.92, 0.68, p);
      rForeX = -0.18;
      lArmX = -0.75 * s - 0.2;
      lArmZ = 0.42;
      lForeX = -0.45;
    } else if (actionKind === 'roar') {
      const s = Math.sin(p * Math.PI);
      spinePitch = -0.28 * s;
      chestPitch = -0.2 * s;
      headPitch = -0.32 * s;
      lArmX = -1.1 * s - 0.3;
      rArmX = -1.1 * s - 0.3;
      lArmZ = 0.75 * s + 0.15;
      rArmZ = -0.75 * s - 0.15;
    } else if (actionKind === 'special') {
      if (p < 0.42) {
        // Overhead power charge windup
        const w = p / 0.42;
        spinePitch = -0.22 * w;
        lArmX = -2.35 * w;
        rArmX = -2.35 * w;
        lForeX = -0.2;
        rForeX = -0.2;
        lThighX = -0.35 * w;
        rThighX = 0.25 * w;
      } else {
        // Heavy dual-arm slam!
        const s = Math.min(1, (p - 0.42) / 0.45);
        spinePitch = THREE.MathUtils.lerp(-0.22, 0.42, s);
        lArmX = THREE.MathUtils.lerp(-2.35, -0.55, s);
        rArmX = THREE.MathUtils.lerp(-2.35, -0.55, s);
        lForeX = -0.35;
        rForeX = -0.35;
      }
    } else if (actionKind === 'secondary') {
      // Twin thrust / throw pose
      const s = Math.sin(p * Math.PI);
      chestYaw = -0.32 * s;
      rArmX = -1.38 * s - 0.15;
      rForeX = -0.1;
      lArmX = -0.8 * s - 0.1;
      lForeX = -0.5;
    } else if (actionKind === 'telegraph') {
      // Boss ominous roar/charge
      spinePitch = -0.22;
      chestPitch = -0.14;
      headPitch = -0.24;
      lArmX = -1.4;
      rArmX = -1.4;
      lArmZ = 0.55;
      rArmZ = -0.55;
      lForeX = -0.35;
      rForeX = -0.35;
    } else if (comboStep === 3) {
      // Heavy finisher: raise overhead then slam!
      if (p < 0.38) {
        const w = p / 0.38;
        spinePitch = -0.22 * w;
        rArmX = -2.45 * w;
        lArmX = -2.15 * w;
        rForeX = -0.25;
        lForeX = -0.3;
      } else {
        const s = Math.min(1, (p - 0.38) / 0.42);
        spinePitch = THREE.MathUtils.lerp(-0.22, 0.44, s);
        rArmX = THREE.MathUtils.lerp(-2.45, -0.45, s);
        lArmX = THREE.MathUtils.lerp(-2.15, -0.55, s);
        rForeX = -0.35;
        lForeX = -0.45;
      }
    } else if (comboStep === 2) {
      // Left cross / sweeping slash
      const s = Math.sin(p * Math.PI);
      chestYaw = THREE.MathUtils.lerp(-0.52, 0.65, p);
      lArmX = -1.35 * s - 0.25;
      lArmZ = THREE.MathUtils.lerp(0.65, -0.55, p);
      lForeX = -0.25;
      rArmX = -0.45;
      rForeX = -0.75;
    } else {
      // Right jab / quick strike
      const s = Math.sin(p * Math.PI);
      chestYaw = THREE.MathUtils.lerp(0.45, -0.52, p);
      rArmX = -1.42 * s - 0.25;
      rArmZ = THREE.MathUtils.lerp(-0.55, 0.4, p);
      rForeX = -0.2;
      lArmX = -0.42;
      lForeX = -0.72;
    }
  }

  // Apply cleanly onto bound bones relative to rest pose
  applyBoneDelta(rig.bones.spine, spinePitch, spineYaw, 0);
  applyBoneDelta(rig.bones.chest, chestPitch, chestYaw, 0);
  applyBoneDelta(rig.bones.head, headPitch, headYaw, 0);
  applyBoneDelta(rig.bones.leftUpperArm, lArmX, 0, lArmZ);
  applyBoneDelta(rig.bones.rightUpperArm, rArmX, 0, rArmZ);
  applyBoneDelta(rig.bones.leftForeArm, lForeX, 0, 0);
  applyBoneDelta(rig.bones.rightForeArm, rForeX, 0, 0);
  applyBoneDelta(rig.bones.leftThigh, lThighX, 0, 0);
  applyBoneDelta(rig.bones.rightThigh, rThighX, 0, 0);
  applyBoneDelta(rig.bones.leftCalf, lCalfX, 0, 0);
  applyBoneDelta(rig.bones.rightCalf, rCalfX, 0, 0);
}
