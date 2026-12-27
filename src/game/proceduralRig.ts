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
  | 'leftHand'
  | 'rightHand'
  | 'leftThigh'
  | 'rightThigh'
  | 'leftCalf'
  | 'rightCalf'
  | 'leftFoot'
  | 'rightFoot';

interface BoundBone {
  node: THREE.Object3D;
  restQuat: THREE.Quaternion;
  parentWorldInv: THREE.Quaternion;
  parentWorld: THREE.Quaternion;
  boneAxisLocal?: THREE.Vector3;
}

export interface ProceduralRig {
  root: THREE.Object3D;
  bones: Partial<Record<BoneKey, BoundBone>>;
  boneCount: number;
  hipRestY: number;
}

export type ProceduralActionKind =
  | 'none'
  | 'primary'
  | 'secondary'
  | 'special'
  | 'throw'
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
  inArena?: boolean;
}

const SKIP_RE = /(twist|hlp|helper|ref_|_end|end_|ik_|ctrl|fx|_fx|socket|attach|weapon|prop|cloth|cape|skirt|hair|finger|thumb|index|middle|ring|pinky|toe|eye|jaw|tongue|brow|lip|cheek|nose|corrective|roll|(?<![a-z])ear(?![a-z]))/i;

const BONE_PATTERNS: Record<BoneKey, RegExp[]> = {
  hips: [/^bip\d*\s*pelvis/i, /^bip_pelvis/i, /mixamorig.*hips/i, /^pelvis/i, /^hips/i, /^root_m/i],
  spine: [/mixamorig.*spine$/i, /mixamorig.*spine_\d+$/i, /^bip\d*\s*spine$/i, /^bip\d*\s*spine_\d+$/i, /^bip_spine_0/i, /^spine_0?1/i, /^spine1_m/i, /^spine$/i],
  chest: [/mixamorig.*spine2/i, /mixamorig.*spine1/i, /^bip\d*\s*spine[12]/i, /^bip_spine_[23]/i, /^spine_0?[34]/i, /^spine2_m/i, /^chest/i],
  head: [/mixamorig.*head$/i, /mixamorig.*head_\d+$/i, /^bip\d*\s*head/i, /^bip_head/i, /^head_m/i, /^head$/i, /^head_\d+$/i],
  leftUpperArm: [/mixamorig.*leftarm/i, /^bip\d*\s*l\s*upperarm/i, /^bip_upperarm_l/i, /^upperarm_l/i, /^leftarm/i, /^shoulder_l/i, /^arm_l/i, /^l_upperarm/i],
  rightUpperArm: [/mixamorig.*rightarm/i, /^bip\d*\s*r\s*upperarm/i, /^bip_upperarm_r/i, /^upperarm_r/i, /^rightarm/i, /^shoulder_r/i, /^arm_r/i, /^r_upperarm/i],
  leftForeArm: [/mixamorig.*leftforearm/i, /^bip\d*\s*l\s*forearm/i, /^bip_lowerarm_l/i, /^lowerarm_l/i, /^leftforearm/i, /^elbow_l/i, /^forearm_l/i, /^l_forearm/i],
  rightForeArm: [/mixamorig.*rightforearm/i, /^bip\d*\s*r\s*forearm/i, /^bip_lowerarm_r/i, /^lowerarm_r/i, /^rightforearm/i, /^elbow_r/i, /^forearm_r/i, /^r_forearm/i],
  leftHand: [/mixamorig.*lefthand/i, /^bip\d*\s*l\s*hand/i, /^bip_hand_l/i, /^hand_l/i, /^lefthand/i, /^wrist_l/i, /^l_hand/i],
  rightHand: [/mixamorig.*righthand/i, /^bip\d*\s*r\s*hand/i, /^bip_hand_r/i, /^hand_r/i, /^righthand/i, /^wrist_r/i, /^r_hand/i],
  leftThigh: [/mixamorig.*leftupleg/i, /^bip\d*\s*l\s*thigh/i, /^bip_hip_l/i, /^thigh_l/i, /^leftupleg/i, /^hip_l/i, /^l_thigh/i],
  rightThigh: [/mixamorig.*rightupleg/i, /^bip\d*\s*r\s*thigh/i, /^bip_hip_r/i, /^thigh_r/i, /^rightupleg/i, /^hip_r/i, /^r_thigh/i],
  leftCalf: [/mixamorig.*leftleg/i, /^bip\d*\s*l\s*calf/i, /^bip_knee_l/i, /^calf_l/i, /^leftleg/i, /^knee_l/i, /^l_calf/i],
  rightCalf: [/mixamorig.*rightleg/i, /^bip\d*\s*r\s*calf/i, /^bip_knee_r/i, /^calf_r/i, /^rightleg/i, /^knee_r/i, /^r_calf/i],
  leftFoot: [/mixamorig.*leftfoot/i, /^bip\d*\s*l\s*foot/i, /^bip_foot_l/i, /^foot_l/i, /^leftfoot/i, /^ankle_l/i, /^l_foot/i],
  rightFoot: [/mixamorig.*rightfoot/i, /^bip\d*\s*r\s*foot/i, /^bip_foot_r/i, /^foot_r/i, /^rightfoot/i, /^ankle_r/i, /^r_foot/i],
};

function cleanBoneName(raw: string): string {
  return raw.replace(/_\d+$/, '').trim();
}

const _euler = new THREE.Euler();
const _deltaModelQuat = new THREE.Quaternion();
const _tmpQuat = new THREE.Quaternion();
const _tmpQuat2 = new THREE.Quaternion();
const _modelRootWorldQuat = new THREE.Quaternion();
const _modelRootWorldInv = new THREE.Quaternion();
const _liveParentRootQuat = new THREE.Quaternion();
const _boneWorldQuat = new THREE.Quaternion();
const _refDir = new THREE.Vector3();
const _desiredDir = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();

function computeBoneAxisLocal(parent: BoundBone | undefined, child: BoundBone | undefined): void {
  if (!parent || !child) return;
  parent.node.getWorldPosition(_vA);
  child.node.getWorldPosition(_vB);
  _vB.sub(_vA);
  if (_vB.lengthSq() < 1e-6) return;
  _vB.normalize();
  parent.node.getWorldQuaternion(_boneWorldQuat).invert();
  parent.boneAxisLocal = _vB.clone().applyQuaternion(_boneWorldQuat).normalize();
}

/**
 * Inspects a cloned GLB scene graph once and binds standard humanoid/biped bones
 * plus exact rest-axis vectors for T-pose/A-pose-agnostic limb aiming.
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

  // Compute exact bone-local length directions so T-pose (Mixamo) and A-pose (Unreal/Fortnite)
  // aim identically in character space (+Z forward, +Y up, +X left, -X right).
  computeBoneAxisLocal(bones.leftUpperArm, bones.leftForeArm);
  computeBoneAxisLocal(bones.rightUpperArm, bones.rightForeArm);
  computeBoneAxisLocal(bones.leftForeArm, bones.leftHand);
  computeBoneAxisLocal(bones.rightForeArm, bones.rightHand);
  computeBoneAxisLocal(bones.leftThigh, bones.leftCalf);
  computeBoneAxisLocal(bones.rightThigh, bones.rightCalf);
  computeBoneAxisLocal(bones.leftCalf, bones.leftFoot);
  computeBoneAxisLocal(bones.rightCalf, bones.rightFoot);

  return {
    root,
    bones,
    boneCount,
    hipRestY: bones.hips ? bones.hips.node.position.y : 0,
  };
}

/**
 * Applies a rotation delta specified in model/character space.
 */
function applyBoneDelta(
  bound: BoundBone | undefined,
  rx: number,
  ry: number,
  rz: number,
  alpha = 0.65
): void {
  if (!bound) return;
  _euler.set(rx, ry, rz, 'YXZ');
  _deltaModelQuat.setFromEuler(_euler);
  _tmpQuat
    .copy(bound.parentWorldInv)
    .multiply(_deltaModelQuat)
    .multiply(bound.parentWorld)
    .multiply(bound.restQuat);
  bound.node.quaternion.slerp(_tmpQuat, alpha);
}

/**
 * Aims a limb bone directly toward a desired direction vector in CHARACTER space
 * (+Z = forward toward target, +Y = up, +X = character's left, -X = character's right).
 * Works cleanly on BOTH T-pose (Mixamo) and A-pose (Unreal/Fortnite) skeletons!
 */
function aimBoneDir(
  rig: ProceduralRig,
  bound: BoundBone | undefined,
  dx: number,
  dy: number,
  dz: number,
  alpha = 0.72
): void {
  if (!bound || !bound.boneAxisLocal || !bound.node.parent) return;
  _desiredDir.set(dx, dy, dz).normalize();

  // Compute live parent orientation relative to character root (includes spine twist & parent limb angle)
  rig.root.getWorldQuaternion(_modelRootWorldQuat);
  _modelRootWorldInv.copy(_modelRootWorldQuat).invert();
  bound.node.parent.updateWorldMatrix(true, false);
  bound.node.parent.getWorldQuaternion(_liveParentRootQuat);
  _liveParentRootQuat.premultiply(_modelRootWorldInv);

  // Starting reference orientation preserves natural anatomical twist around the limb axis
  _tmpQuat.copy(_liveParentRootQuat).multiply(bound.restQuat);
  _refDir.copy(bound.boneAxisLocal).applyQuaternion(_tmpQuat).normalize();
  _deltaModelQuat.setFromUnitVectors(_refDir, _desiredDir);

  // Target world-in-root orientation -> convert back into parent-local quaternion
  _tmpQuat2.copy(_deltaModelQuat).multiply(_tmpQuat);
  _tmpQuat.copy(_liveParentRootQuat).invert().multiply(_tmpQuat2);
  bound.node.quaternion.slerp(_tmpQuat, alpha);
  bound.node.updateMatrixWorld(false);
}

function relaxBone(bound: BoundBone | undefined, alpha = 0.25): void {
  if (!bound) return;
  bound.node.quaternion.slerp(bound.restQuat, alpha);
}

function relaxHeroAll(rig: ProceduralRig, alpha = 0.35): void {
  relaxBone(rig.bones.spine, alpha);
  relaxBone(rig.bones.chest, alpha);
  relaxBone(rig.bones.head, alpha);
  relaxBone(rig.bones.leftUpperArm, alpha);
  relaxBone(rig.bones.rightUpperArm, alpha);
  relaxBone(rig.bones.leftForeArm, alpha);
  relaxBone(rig.bones.rightForeArm, alpha);
  relaxBone(rig.bones.leftThigh, alpha);
  relaxBone(rig.bones.rightThigh, alpha);
  relaxBone(rig.bones.leftCalf, alpha);
  relaxBone(rig.bones.rightCalf, alpha);
  relaxBone(rig.bones.leftFoot, alpha);
  relaxBone(rig.bones.rightFoot, alpha);
}

function relaxHeroLegs(rig: ProceduralRig, alpha = 0.45): void {
  relaxBone(rig.bones.leftThigh, alpha);
  relaxBone(rig.bones.rightThigh, alpha);
  relaxBone(rig.bones.leftCalf, alpha);
  relaxBone(rig.bones.rightCalf, alpha);
  relaxBone(rig.bones.leftFoot, alpha);
  relaxBone(rig.bones.rightFoot, alpha);
}

/**
 * Locked iconic Iron Man hover legs — left leg slightly raised/bent forward,
 * right leg cleanly extended down. Never twists, flips, or runs leg combos.
 */
function applyIronManHoverLegs(rig: ProceduralRig, alpha = 0.5): void {
  aimBoneDir(rig, rig.bones.leftThigh, 0.06, -0.92, 0.38, alpha);
  aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.97, -0.22, alpha);
  relaxBone(rig.bones.leftFoot, alpha);
  aimBoneDir(rig, rig.bones.rightThigh, -0.05, -0.99, -0.04, alpha);
  aimBoneDir(rig, rig.bones.rightCalf, -0.03, -0.99, -0.08, alpha);
  relaxBone(rig.bones.rightFoot, alpha);
}

/**
 * Clean natural forward-and-back walking stride for Captain America & Thor.
 */
function applyNaturalWalkLegs(
  rig: ProceduralRig,
  stride: number,
  liftL: number,
  liftR: number,
  alpha = 0.62
): void {
  aimBoneDir(rig, rig.bones.leftThigh, 0.06, -0.9, stride * 0.42, alpha);
  aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.95, -0.08 - liftL * 0.32, alpha);
  relaxBone(rig.bones.leftFoot, alpha * 0.6);
  aimBoneDir(rig, rig.bones.rightThigh, -0.06, -0.9, -stride * 0.42, alpha);
  aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.95, -0.08 - liftR * 0.32, alpha);
  relaxBone(rig.bones.rightFoot, alpha * 0.6);
}

function aimHeroLimbs(
  rig: ProceduralRig,
  slotId: string,
  pose: ProceduralPoseInput,
  p: number
): boolean {
  const { time, moving, cycle, attackTimer, comboStep, actionKind, blocking, dodging, inArena } = pose;
  const stride = moving ? Math.sin(cycle) : 0;
  const liftL = moving ? Math.max(0, Math.sin(cycle + 0.8)) : 0;
  const liftR = moving ? Math.max(0, Math.sin(cycle + Math.PI + 0.8)) : 0;

  if (slotId === 'ironman') {
    // Always lock Iron Man's legs to the clean slight-raise hover pose inside & outside the arena
    applyIronManHoverLegs(rig, 0.55);

    if (!inArena) {
      // Outside the game (Title / Hangar / Viewer): calm floating pose, no leg/arm twisting
      const bob = Math.sin(time * 2.1) * 0.035;
      applyBoneDelta(rig.bones.spine, 0.02 + bob, 0, 0, 0.45);
      applyBoneDelta(rig.bones.chest, 0.02, 0, 0, 0.45);
      applyBoneDelta(rig.bones.head, -0.02, 0, 0, 0.45);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.36, -0.9, 0.12, 0.45);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.22, -0.82, 0.42, 0.45);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.36, -0.9, 0.12, 0.45);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.22, -0.82, 0.42, 0.45);
      return true;
    }

    if (dodging) {
      applyBoneDelta(rig.bones.spine, 0.2, 0, 0, 0.6);
      applyBoneDelta(rig.bones.chest, 0.12, 0, 0, 0.6);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.35, -0.58, -0.72, 0.7);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.25, -0.58, -0.75, 0.7);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.35, -0.58, -0.72, 0.7);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.25, -0.58, -0.75, 0.7);
      return true;
    }

    if (attackTimer > 0 && actionKind === 'primary') {
      if (comboStep === 1) {
        // Click 1: RIGHT hand raises straight forward to shoot repulsor; left arm balances back
        const snap = Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
        applyBoneDelta(rig.bones.spine, 0.04, 0.14 * snap, 0, 0.75);
        applyBoneDelta(rig.bones.chest, 0.03, 0.24 * snap, 0, 0.78);
        applyBoneDelta(rig.bones.head, -0.04, -0.22 * snap, 0, 0.75);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.06, 0.1, 1.0, 0.88);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.02, 0.08, 1.0, 0.92);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.48, -0.62, -0.28, 0.78);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.32, -0.3, 0.62, 0.78);
      } else if (comboStep === 2) {
        // Click 2: LEFT hand shoots straight forward; RIGHT elbow bends back in counter-recoil
        const snap = Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
        applyBoneDelta(rig.bones.spine, 0.05, -0.16 * snap, 0, 0.75);
        applyBoneDelta(rig.bones.chest, 0.03, -0.26 * snap, 0, 0.78);
        applyBoneDelta(rig.bones.head, -0.04, 0.22 * snap, 0, 0.75);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.06, 0.1, 1.0, 0.88);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.02, 0.08, 1.0, 0.92);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.56, -0.4, -0.64, 0.82);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.3, 0.34, 0.76, 0.86);
      } else {
        // Click 3: BOTH hands thrust straight forward for dual-palm repulsor finisher
        const recoil = p > 0.5 ? (p - 0.5) * 0.16 : 0;
        applyBoneDelta(rig.bones.spine, -0.07 - recoil, 0, 0, 0.8);
        applyBoneDelta(rig.bones.chest, -0.05, 0, 0, 0.8);
        applyBoneDelta(rig.bones.head, 0.07, 0, 0, 0.78);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.12, 0.12 + recoil, 1.0, 0.92);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.06, 0.12 + recoil, 1.0, 0.95);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.12, 0.12 + recoil, 1.0, 0.92);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.06, 0.12 + recoil, 1.0, 0.95);
      }
      return true;
    }

    if (attackTimer > 0 && (actionKind === 'secondary' || actionKind === 'special')) {
      applyBoneDelta(rig.bones.spine, -0.08, 0, 0, 0.78);
      applyBoneDelta(rig.bones.chest, -0.06, 0, 0, 0.78);
      applyBoneDelta(rig.bones.head, 0.06, 0, 0, 0.75);
      if (actionKind === 'special') {
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.62, 0.06, 0.68, 0.85);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.42, 0.12, 0.85, 0.85);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.62, 0.06, 0.68, 0.85);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.42, 0.12, 0.85, 0.85);
      } else {
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.18, 0.14, 0.96, 0.88);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.1, 0.14, 0.98, 0.9);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.18, 0.14, 0.96, 0.88);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.1, 0.14, 0.98, 0.9);
      }
      return true;
    }

    const bob = Math.sin(time * 2.4) * 0.04;
    applyBoneDelta(rig.bones.spine, moving ? 0.14 : 0.02 + bob, 0, 0, 0.52);
    applyBoneDelta(rig.bones.chest, moving ? 0.08 : 0.02, 0, 0, 0.52);
    applyBoneDelta(rig.bones.head, moving ? -0.12 : -0.02, 0, 0, 0.52);
    if (moving) {
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.42, -0.78, -0.42, 0.55);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.34, -0.68, -0.58, 0.55);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.42, -0.78, -0.42, 0.55);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.34, -0.68, -0.58, 0.55);
    } else {
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.4, -0.86 + bob, 0.18, 0.45);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.28, -0.68 + bob, 0.56, 0.45);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.4, -0.86 - bob, 0.18, 0.45);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.28, -0.68 - bob, 0.56, 0.45);
    }
    return true;
  }

  // Outside the arena (Title / Hangar / Character aesthetic viewer):
  // Captain America & Thor stay completely still and normal as before!
  if (!inArena && (slotId === 'captain' || slotId === 'thor')) {
    relaxHeroAll(rig, 0.4);
    return true;
  }

  if (slotId === 'captain') {
    if (blocking) {
      applyBoneDelta(rig.bones.spine, 0.1, -0.16, 0, 0.7);
      applyBoneDelta(rig.bones.chest, 0.06, -0.18, 0, 0.7);
      applyBoneDelta(rig.bones.head, -0.08, 0.28, 0, 0.68);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.24, 0.12, 0.92, 0.85);
      aimBoneDir(rig, rig.bones.leftForeArm, -0.54, 0.2, 0.74, 0.88);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.42, -0.48, 0.38, 0.68);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.12, 0.16, 0.92, 0.68);
      aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.92, 0.34, 0.6);
      aimBoneDir(rig, rig.bones.leftCalf, 0.06, -0.96, -0.22, 0.6);
      aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.92, -0.34, 0.6);
      aimBoneDir(rig, rig.bones.rightCalf, -0.06, -0.94, -0.28, 0.6);
      return true;
    }

    if (attackTimer > 0 && (actionKind === 'throw' || actionKind === 'secondary')) {
      if (p < 0.36) {
        const w = p / 0.36;
        applyBoneDelta(rig.bones.spine, 0.04, 0.42 * w, 0, 0.8);
        applyBoneDelta(rig.bones.chest, 0.04, 0.54 * w, 0, 0.82);
        applyBoneDelta(rig.bones.head, -0.04, -0.42 * w, 0, 0.8);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.88, 0.14, -0.36, 0.84);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.7, 0.16, 0.6, 0.86);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.42, -0.28, 0.7, 0.72);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.1, 0.1, 0.92, 0.72);
        aimBoneDir(rig, rig.bones.leftThigh, 0.08, -0.93, -0.32, 0.65);
        aimBoneDir(rig, rig.bones.leftCalf, 0.05, -0.96, -0.22, 0.65);
        aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.92, 0.36, 0.65);
        aimBoneDir(rig, rig.bones.rightCalf, -0.05, -0.96, -0.2, 0.65);
      } else {
        applyBoneDelta(rig.bones.spine, 0.14, -0.34, 0, 0.82);
        applyBoneDelta(rig.bones.chest, 0.1, -0.42, 0, 0.84);
        applyBoneDelta(rig.bones.head, -0.1, 0.34, 0, 0.8);
        aimBoneDir(rig, rig.bones.leftUpperArm, -0.12, 0.18, 0.96, 0.9);
        aimBoneDir(rig, rig.bones.leftForeArm, -0.2, 0.16, 0.94, 0.92);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.52, -0.45, -0.46, 0.76);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.36, -0.2, 0.65, 0.72);
        aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.88, 0.44, 0.7);
        aimBoneDir(rig, rig.bones.leftCalf, 0.05, -0.98, -0.14, 0.7);
        aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.9, -0.4, 0.7);
        aimBoneDir(rig, rig.bones.rightCalf, -0.05, -0.94, -0.28, 0.7);
      }
      return true;
    }

    if (attackTimer > 0 && actionKind === 'primary') {
      if (comboStep === 1) {
        // Close combat step 1: Shield bash punch + natural forward left step
        applyBoneDelta(rig.bones.spine, 0.12, -0.2, 0, 0.78);
        applyBoneDelta(rig.bones.chest, 0.08, -0.28, 0, 0.8);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.08, 0.12, 0.98, 0.9);
        aimBoneDir(rig, rig.bones.leftForeArm, -0.16, 0.15, 0.96, 0.92);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.48, -0.5, -0.3, 0.75);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.15, 0.12, 0.9, 0.75);
        aimBoneDir(rig, rig.bones.leftThigh, 0.08, -0.86, 0.48, 0.7);
        aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.98, -0.14, 0.7);
        aimBoneDir(rig, rig.bones.rightThigh, -0.08, -0.9, -0.38, 0.7);
        aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.94, -0.26, 0.7);
      } else if (comboStep === 2) {
        // Close combat step 2: Right cross + opposite right leg step/kick drive
        applyBoneDelta(rig.bones.spine, 0.14, 0.24, 0, 0.8);
        applyBoneDelta(rig.bones.chest, 0.1, 0.36, 0, 0.82);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.04, 0.12, 0.99, 0.9);
        aimBoneDir(rig, rig.bones.rightForeArm, 0.04, 0.12, 0.98, 0.92);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.48, -0.24, 0.52, 0.76);
        aimBoneDir(rig, rig.bones.leftForeArm, -0.16, 0.22, 0.88, 0.8);
        aimBoneDir(rig, rig.bones.rightThigh, -0.08, -0.82, 0.56, 0.72);
        aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.98, -0.12, 0.72);
        aimBoneDir(rig, rig.bones.leftThigh, 0.08, -0.92, -0.36, 0.72);
        aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.94, -0.26, 0.72);
      } else {
        // Close combat step 3: Shield Slam + crisp forward front kick / planted finisher
        if (p < 0.45) {
          applyBoneDelta(rig.bones.spine, -0.12, -0.14, 0, 0.78);
          aimBoneDir(rig, rig.bones.leftUpperArm, 0.32, 0.82, 0.38, 0.85);
          aimBoneDir(rig, rig.bones.leftForeArm, 0.12, 0.88, 0.35, 0.86);
          aimBoneDir(rig, rig.bones.rightUpperArm, -0.5, 0.28, -0.4, 0.76);
          aimBoneDir(rig, rig.bones.rightForeArm, -0.26, 0.48, 0.45, 0.76);
          aimBoneDir(rig, rig.bones.rightThigh, -0.08, -0.78, 0.6, 0.72);
          aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.94, -0.28, 0.72);
          aimBoneDir(rig, rig.bones.leftThigh, 0.08, -0.96, -0.22, 0.72);
          aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.98, -0.14, 0.72);
        } else {
          applyBoneDelta(rig.bones.spine, 0.24, 0.2, 0, 0.82);
          aimBoneDir(rig, rig.bones.leftUpperArm, 0.12, -0.36, 0.9, 0.88);
          aimBoneDir(rig, rig.bones.leftForeArm, -0.08, -0.3, 0.92, 0.9);
          aimBoneDir(rig, rig.bones.rightUpperArm, -0.5, -0.25, -0.6, 0.76);
          aimBoneDir(rig, rig.bones.rightForeArm, -0.3, -0.1, 0.65, 0.76);
          aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.84, 0.52, 0.74);
          aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.98, -0.12, 0.74);
          aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.88, -0.44, 0.74);
          aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.94, -0.28, 0.74);
        }
      }
      return true;
    }

    if (attackTimer > 0 && actionKind === 'special') {
      applyBoneDelta(rig.bones.spine, 0.22, Math.sin(p * Math.PI * 2) * 0.34, 0, 0.8);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.22, -0.3, 0.9, 0.86);
      aimBoneDir(rig, rig.bones.leftForeArm, -0.14, -0.2, 0.94, 0.86);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.48, -0.2, 0.62, 0.78);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.18, 0.1, 0.88, 0.78);
      aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.86, 0.46, 0.7);
      aimBoneDir(rig, rig.bones.leftCalf, 0.05, -0.98, -0.16, 0.7);
      aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.9, -0.4, 0.7);
      aimBoneDir(rig, rig.bones.rightCalf, -0.05, -0.94, -0.28, 0.7);
      return true;
    }

    applyBoneDelta(rig.bones.spine, moving ? 0.1 : 0.03, moving ? -stride * 0.1 : -0.1, 0, 0.45);
    applyBoneDelta(rig.bones.chest, moving ? 0.06 : 0.02, moving ? -stride * 0.12 : -0.12, 0, 0.45);
    if (moving) {
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.34, -0.7, 0.28 - stride * 0.36, 0.58);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.08, -0.18, 0.92, 0.58);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.32, -0.76, stride * 0.48, 0.58);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.14, -0.2, 0.88, 0.58);
      applyNaturalWalkLegs(rig, stride, liftL, liftR, 0.62);
    } else {
      const b = Math.sin(time * 2.4) * 0.035;
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.38, -0.78 + b, 0.38, 0.45);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.06, -0.18 + b, 0.92, 0.45);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.34, -0.84 - b, 0.26, 0.45);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.12, -0.26 - b, 0.88, 0.45);
      relaxHeroLegs(rig, 0.45);
    }
    return true;
  }

  if (slotId === 'thor') {
    if (attackTimer > 0 && (actionKind === 'throw' || actionKind === 'secondary')) {
      if (p < 0.36) {
        applyBoneDelta(rig.bones.spine, -0.1, -0.4, 0, 0.8);
        applyBoneDelta(rig.bones.chest, -0.06, -0.52, 0, 0.82);
        applyBoneDelta(rig.bones.head, 0.06, 0.4, 0, 0.78);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.6, 0.6, -0.42, 0.86);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.4, 0.8, -0.26, 0.86);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.52, -0.14, 0.68, 0.74);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.24, 0.08, 0.9, 0.74);
        aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.9, 0.4, 0.68);
        aimBoneDir(rig, rig.bones.leftCalf, 0.05, -0.96, -0.22, 0.68);
        aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.92, -0.34, 0.68);
        aimBoneDir(rig, rig.bones.rightCalf, -0.05, -0.94, -0.26, 0.68);
      } else {
        applyBoneDelta(rig.bones.spine, 0.14, 0.32, 0, 0.82);
        applyBoneDelta(rig.bones.chest, 0.1, 0.4, 0, 0.84);
        applyBoneDelta(rig.bones.head, -0.1, -0.32, 0, 0.8);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.06, 0.18, 0.98, 0.9);
        aimBoneDir(rig, rig.bones.rightForeArm, 0.02, 0.16, 0.98, 0.92);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.52, -0.44, -0.44, 0.76);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.24, -0.12, 0.8, 0.76);
        aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.88, 0.44, 0.7);
        aimBoneDir(rig, rig.bones.rightCalf, -0.05, -0.98, -0.16, 0.7);
        aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.9, -0.4, 0.7);
        aimBoneDir(rig, rig.bones.leftCalf, 0.05, -0.94, -0.28, 0.7);
      }
      return true;
    }

    if (attackTimer > 0 && actionKind === 'primary') {
      if (comboStep === 1) {
        const sw = Math.sin(p * Math.PI);
        applyBoneDelta(rig.bones.spine, 0.12, THREE.MathUtils.lerp(-0.38, 0.4, p), 0, 0.8);
        applyBoneDelta(rig.bones.chest, 0.08, THREE.MathUtils.lerp(-0.46, 0.48, p), 0, 0.82);
        aimBoneDir(rig, rig.bones.rightUpperArm, THREE.MathUtils.lerp(-0.82, 0.4, p), 0.12, 0.65 + sw * 0.28, 0.88);
        aimBoneDir(rig, rig.bones.rightForeArm, THREE.MathUtils.lerp(-0.52, 0.5, p), 0.08, 0.82, 0.9);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.52, -0.35, -0.24, 0.74);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.28, 0.1, 0.84, 0.74);
        aimBoneDir(rig, rig.bones.leftThigh, 0.08, -0.86, 0.48, 0.7);
        aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.98, -0.14, 0.7);
        aimBoneDir(rig, rig.bones.rightThigh, -0.08, -0.9, -0.38, 0.7);
        aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.94, -0.26, 0.7);
      } else if (comboStep === 2) {
        applyBoneDelta(rig.bones.spine, 0.12, THREE.MathUtils.lerp(0.4, -0.4, p), 0, 0.8);
        applyBoneDelta(rig.bones.chest, 0.08, THREE.MathUtils.lerp(0.48, -0.48, p), 0, 0.82);
        aimBoneDir(rig, rig.bones.rightUpperArm, THREE.MathUtils.lerp(0.4, -0.84, p), 0.18, 0.76, 0.88);
        aimBoneDir(rig, rig.bones.rightForeArm, THREE.MathUtils.lerp(0.52, -0.6, p), 0.16, 0.8, 0.9);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.4, -0.18, 0.7, 0.74);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.1, 0.1, 0.92, 0.74);
        aimBoneDir(rig, rig.bones.rightThigh, -0.08, -0.82, 0.56, 0.72);
        aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.98, -0.14, 0.72);
        aimBoneDir(rig, rig.bones.leftThigh, 0.08, -0.92, -0.36, 0.72);
        aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.94, -0.26, 0.72);
      } else {
        if (p < 0.45) {
          applyBoneDelta(rig.bones.spine, -0.16, 0, 0, 0.8);
          applyBoneDelta(rig.bones.chest, -0.12, 0, 0, 0.8);
          aimBoneDir(rig, rig.bones.rightUpperArm, -0.18, 0.94, 0.24, 0.88);
          aimBoneDir(rig, rig.bones.rightForeArm, -0.1, 0.96, 0.14, 0.9);
          aimBoneDir(rig, rig.bones.leftUpperArm, 0.18, 0.9, 0.28, 0.86);
          aimBoneDir(rig, rig.bones.leftForeArm, 0.1, 0.92, 0.22, 0.86);
          aimBoneDir(rig, rig.bones.rightThigh, -0.08, -0.78, 0.58, 0.72);
          aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.94, -0.26, 0.72);
          aimBoneDir(rig, rig.bones.leftThigh, 0.08, -0.96, -0.22, 0.72);
          aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.98, -0.14, 0.72);
        } else {
          applyBoneDelta(rig.bones.spine, 0.26, 0, 0, 0.84);
          applyBoneDelta(rig.bones.chest, 0.18, 0, 0, 0.84);
          aimBoneDir(rig, rig.bones.rightUpperArm, -0.1, -0.4, 0.88, 0.9);
          aimBoneDir(rig, rig.bones.rightForeArm, -0.06, -0.28, 0.94, 0.92);
          aimBoneDir(rig, rig.bones.leftUpperArm, 0.18, -0.38, 0.86, 0.86);
          aimBoneDir(rig, rig.bones.leftForeArm, 0.08, -0.26, 0.94, 0.86);
          aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.84, 0.5, 0.74);
          aimBoneDir(rig, rig.bones.leftCalf, 0.04, -0.98, -0.14, 0.74);
          aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.88, -0.42, 0.74);
          aimBoneDir(rig, rig.bones.rightCalf, -0.04, -0.94, -0.28, 0.74);
        }
      }
      return true;
    }

    if (attackTimer > 0 && actionKind === 'special') {
      if (p < 0.45) {
        applyBoneDelta(rig.bones.spine, -0.2, 0, 0, 0.8);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.18, 0.94, 0.16, 0.88);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.1, 0.96, 0.12, 0.9);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.52, 0.42, 0.44, 0.8);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.32, 0.62, 0.52, 0.8);
      } else {
        applyBoneDelta(rig.bones.spine, 0.28, 0, 0, 0.84);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.12, -0.38, 0.9, 0.9);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.08, -0.28, 0.94, 0.9);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.4, -0.24, 0.78, 0.8);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.18, -0.1, 0.9, 0.8);
      }
      aimBoneDir(rig, rig.bones.leftThigh, 0.1, -0.86, 0.46, 0.7);
      aimBoneDir(rig, rig.bones.leftCalf, 0.05, -0.98, -0.16, 0.7);
      aimBoneDir(rig, rig.bones.rightThigh, -0.1, -0.9, -0.4, 0.7);
      aimBoneDir(rig, rig.bones.rightCalf, -0.05, -0.94, -0.28, 0.7);
      return true;
    }

    applyBoneDelta(rig.bones.spine, moving ? 0.1 : 0.03, moving ? -stride * 0.1 : 0.06, 0, 0.45);
    applyBoneDelta(rig.bones.chest, moving ? 0.06 : 0.02, moving ? -stride * 0.12 : 0.08, 0, 0.45);
    if (moving) {
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.36, -0.74, stride * 0.48, 0.58);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.16, -0.3, 0.84, 0.58);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.4, -0.72, -stride * 0.4 + 0.22, 0.58);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.14, -0.24, 0.9, 0.58);
      applyNaturalWalkLegs(rig, stride, liftL, liftR, 0.62);
    } else {
      const b = Math.sin(time * 2.2) * 0.035;
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.38, -0.78 + b, 0.32, 0.45);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.16, -0.28 + b, 0.86, 0.45);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.38, -0.84 - b, 0.2, 0.45);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.18, -0.52 - b, 0.72, 0.45);
      relaxHeroLegs(rig, 0.45);
    }
    return true;
  }

  if (slotId === 'vision') {
    // Same hover leg pose as Iron Man
    applyIronManHoverLegs(rig, 0.55);

    if (!inArena) {
      const bob = Math.sin(time * 2.0) * 0.035;
      applyBoneDelta(rig.bones.spine, 0.02 + bob, 0, 0, 0.45);
      applyBoneDelta(rig.bones.chest, 0.02, 0, 0, 0.45);
      applyBoneDelta(rig.bones.head, -0.02, 0, 0, 0.45);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.34, -0.86, 0.22, 0.45);
      aimBoneDir(rig, rig.bones.leftForeArm, -0.18, -0.45, 0.78, 0.45);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.34, -0.86, 0.22, 0.45);
      aimBoneDir(rig, rig.bones.rightForeArm, 0.18, -0.45, 0.78, 0.45);
      return true;
    }

    if (dodging) {
      applyBoneDelta(rig.bones.spine, 0.22, 0, 0, 0.65);
      applyBoneDelta(rig.bones.chest, 0.14, 0, 0, 0.65);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.32, -0.52, -0.78, 0.72);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.24, -0.52, -0.8, 0.72);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.32, -0.52, -0.78, 0.72);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.24, -0.52, -0.8, 0.72);
      return true;
    }

    // 3-hit Mind Stone Head Beam combo: hands & head focus (not palm repulsors)
    if (attackTimer > 0 && actionKind === 'primary') {
      if (comboStep === 1) {
        // Focus 1: Head & torso snap forward; both arms sweep back & open in levitation focus
        applyBoneDelta(rig.bones.spine, 0.12, 0, 0, 0.8);
        applyBoneDelta(rig.bones.chest, 0.1, 0, 0, 0.8);
        applyBoneDelta(rig.bones.head, -0.06, 0, 0, 0.85);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.62, -0.42, -0.56, 0.84);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.44, -0.28, -0.72, 0.84);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.62, -0.42, -0.56, 0.84);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.44, -0.28, -0.72, 0.84);
      } else if (comboStep === 2) {
        // Focus 2: Right hand channels near temple/chest; left arm balances out
        applyBoneDelta(rig.bones.spine, 0.1, -0.14, 0, 0.8);
        applyBoneDelta(rig.bones.chest, 0.08, -0.18, 0, 0.82);
        applyBoneDelta(rig.bones.head, -0.04, 0.16, 0, 0.85);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.32, 0.24, 0.82, 0.88);
        aimBoneDir(rig, rig.bones.rightForeArm, 0.42, 0.72, 0.44, 0.9);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.68, -0.35, -0.42, 0.8);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.46, -0.18, -0.68, 0.8);
      } else {
        // Focus 3: Solar Mind Finisher — cruciform wide-open arms + forward head beam surge
        applyBoneDelta(rig.bones.spine, -0.08, 0, 0, 0.82);
        applyBoneDelta(rig.bones.chest, -0.06, 0, 0, 0.82);
        applyBoneDelta(rig.bones.head, 0.12, 0, 0, 0.88);
        aimBoneDir(rig, rig.bones.leftUpperArm, 0.92, 0.24, -0.18, 0.9);
        aimBoneDir(rig, rig.bones.leftForeArm, 0.88, 0.3, 0.16, 0.9);
        aimBoneDir(rig, rig.bones.rightUpperArm, -0.92, 0.24, -0.18, 0.9);
        aimBoneDir(rig, rig.bones.rightForeArm, -0.88, 0.3, 0.16, 0.9);
      }
      return true;
    }

    // Solar Boomerang Charge: Superman-style forward fist charge
    if (attackTimer > 0 && (actionKind === 'throw' || actionKind === 'secondary')) {
      applyBoneDelta(rig.bones.spine, 0.28, 0.12, 0, 0.84);
      applyBoneDelta(rig.bones.chest, 0.18, 0.16, 0, 0.84);
      applyBoneDelta(rig.bones.head, -0.24, -0.12, 0, 0.85);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.06, 0.18, 0.98, 0.92);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.02, 0.16, 0.98, 0.94);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.36, -0.58, -0.7, 0.82);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.24, -0.48, -0.82, 0.82);
      return true;
    }

    // Phase-Through Rush: aerodynamic intangible pass-through pose
    if (attackTimer > 0 && actionKind === 'special') {
      applyBoneDelta(rig.bones.spine, 0.32, 0, 0, 0.85);
      applyBoneDelta(rig.bones.chest, 0.2, 0, 0, 0.85);
      applyBoneDelta(rig.bones.head, -0.26, 0, 0, 0.85);
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.28, -0.46, -0.84, 0.88);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.18, -0.38, -0.9, 0.88);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.28, -0.46, -0.84, 0.88);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.18, -0.38, -0.9, 0.88);
      return true;
    }

    // Hover idle / flight movement
    const bob = Math.sin(time * 2.2) * 0.04;
    applyBoneDelta(rig.bones.spine, moving ? 0.16 : 0.02 + bob, 0, 0, 0.52);
    applyBoneDelta(rig.bones.chest, moving ? 0.1 : 0.02, 0, 0, 0.52);
    applyBoneDelta(rig.bones.head, moving ? -0.14 : -0.02, 0, 0, 0.52);
    if (moving) {
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.36, -0.72, -0.56, 0.58);
      aimBoneDir(rig, rig.bones.leftForeArm, 0.28, -0.6, -0.7, 0.58);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.36, -0.72, -0.56, 0.58);
      aimBoneDir(rig, rig.bones.rightForeArm, -0.28, -0.6, -0.7, 0.58);
    } else {
      aimBoneDir(rig, rig.bones.leftUpperArm, 0.34, -0.82 + bob, 0.26, 0.48);
      aimBoneDir(rig, rig.bones.leftForeArm, -0.16, -0.36 + bob, 0.84, 0.48);
      aimBoneDir(rig, rig.bones.rightUpperArm, -0.34, -0.82 - bob, 0.26, 0.48);
      aimBoneDir(rig, rig.bones.rightForeArm, 0.16, -0.36 - bob, 0.84, 0.48);
    }
    return true;
  }

  return false;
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

  const isHoverHero = slotId === 'ironman' || slotId === 'vision';

  if (dodging) {
    targetBodyPitch = 0.42;
    targetBodyY = isHoverHero ? 0.5 : 0.14;
    targetBodyZ = 0.25;
  } else if (blocking) {
    targetBodyY = -0.05;
    targetBodyPitch = -0.08;
  } else if (attackTimer > 0 && actionKind !== 'none') {
    if (actionKind === 'gauntlet_power') {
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
      const s = Math.sin(p * Math.PI);
      targetBodyYaw = -0.34 * s;
      targetBodyPitch = 0.06 * s;
      targetBodyZ = -0.14 * s + (p < 0.25 ? 0.2 * (p / 0.25) : 0);
      targetBodyY = 0.06 * s;
    } else if (actionKind === 'doom_magic') {
      const s = Math.sin(p * Math.PI);
      targetBodyY = 0.24 + 0.22 * s;
      targetBodyYaw = THREE.MathUtils.lerp(-0.38, 0.42, p);
      targetBodyPitch = p < 0.35 ? -0.14 * (p / 0.35) : 0.16 * s;
      targetBodyZ = 0.22 * s;
    } else if (actionKind === 'doom_summon') {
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
    } else if (actionKind === 'throw') {
      const arc = Math.sin(p * Math.PI);
      targetBodyYaw =
        slotId === 'captain'
          ? THREE.MathUtils.lerp(0.32, -0.45, p)
          : THREE.MathUtils.lerp(-0.38, 0.45, p);
      targetBodyPitch = p < 0.35 ? -0.12 : 0.18 * arc;
      targetBodyZ = arc * 0.42;
      targetBodyY = arc * 0.12;
    } else if (actionKind === 'special') {
      if (slotId === 'ironman') {
        targetBodyY = 0.42 + Math.sin(p * Math.PI) * 0.2;
        targetBodyPitch = -0.1 * Math.sin(p * Math.PI);
        targetBodyZ = -0.18 * Math.sin(p * Math.PI);
      } else if (slotId === 'vision') {
        targetBodyY = 0.48 + Math.sin(p * Math.PI) * 0.18;
        targetBodyPitch = 0.28 * Math.sin(p * Math.PI);
      } else if (p < 0.42) {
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
      if (slotId === 'ironman') {
        const arc = Math.sin(p * Math.PI);
        targetBodyY = 0.46 + arc * 0.14;
        targetBodyPitch = -0.08 * arc;
        targetBodyZ = -0.16 * arc;
      } else {
        const arc = Math.sin(p * Math.PI);
        targetBodyY = p < 0.45 ? arc * 0.56 : 0;
        targetBodyPitch = p < 0.42 ? -0.2 * arc : 0.28 * Math.sin(((p - 0.42) / 0.58) * Math.PI);
        targetBodyZ = arc * 0.52;
      }
    } else if (comboStep === 2) {
      const arc = Math.sin(p * Math.PI);
      targetBodyY = slotId === 'ironman' ? 0.38 + arc * 0.1 : 0;
      targetBodyYaw = THREE.MathUtils.lerp(-0.34, 0.42, p);
      targetBodyRoll = -0.1 * arc;
      targetBodyZ = slotId === 'ironman' ? -0.08 * arc : arc * 0.38;
      targetBodyPitch = slotId === 'ironman' ? -0.04 : 0.14 * arc;
    } else {
      const arc = Math.sin(p * Math.PI);
      targetBodyY = slotId === 'ironman' ? 0.38 + arc * 0.1 : 0;
      targetBodyYaw = THREE.MathUtils.lerp(0.32, -0.38, p);
      targetBodyRoll = 0.08 * arc;
      targetBodyZ = slotId === 'ironman' ? -0.08 * arc : arc * 0.34;
      targetBodyPitch = slotId === 'ironman' ? -0.04 : 0.12 * arc;
    }
  } else if (moving) {
    targetBodyY =
      isHoverHero && !hasEmbeddedAnim
        ? 0.42 + Math.sin(time * 4.2) * 0.1
        : slotId === 'doom'
          ? 0.22 + Math.sin(time * 3.2) * 0.08
          : Math.abs(Math.sin(cycle)) * 0.09 * speedScale;
    targetBodyPitch = isHoverHero && !hasEmbeddedAnim ? 0.22 : slotId === 'doom' ? 0.15 : 0.11;
    targetBodyRoll = Math.sin(cycle) * (slotId === 'doom' ? 0.05 : 0.035);
  } else if (isHoverHero && !hasEmbeddedAnim) {
    // Hover heroes float cleanly off the arena floor with gentle thruster/levitation bob!
    targetBodyY = 0.36 + Math.sin(time * 2.4) * 0.09;
    targetBodyYaw = Math.sin(time * 0.85) * 0.06;
    targetBodyRoll = Math.sin(time * 1.4) * 0.03;
  } else if (slotId === 'doom') {
    targetBodyY = 0.18 + Math.sin(time * 2.1) * 0.09;
    targetBodyYaw = Math.sin(time * 0.9) * 0.08;
    targetBodyRoll = Math.sin(time * 1.3) * 0.03;
  } else if (slotId === 'thanos') {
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

  // Use exact vector-aimed IK-like bone orientation for our custom heroes!
  if (!isBoss && (slotId === 'ironman' || slotId === 'captain' || slotId === 'thor' || slotId === 'vision')) {
    if (aimHeroLimbs(rig, slotId, pose, p)) {
      return;
    }
  }

  // --- 2. Skeletal Bone Pose Targets for bosses & fallback rigs ---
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
        const w = p / 0.42;
        spinePitch = -0.22 * w;
        lArmX = -2.35 * w;
        rArmX = -2.35 * w;
        lForeX = -0.2;
        rForeX = -0.2;
        lThighX = -0.35 * w;
        rThighX = 0.25 * w;
      } else {
        const s = Math.min(1, (p - 0.42) / 0.45);
        spinePitch = THREE.MathUtils.lerp(-0.22, 0.42, s);
        lArmX = THREE.MathUtils.lerp(-2.35, -0.55, s);
        rArmX = THREE.MathUtils.lerp(-2.35, -0.55, s);
        lForeX = -0.35;
        rForeX = -0.35;
      }
    } else if (actionKind === 'secondary' || actionKind === 'throw') {
      const s = Math.sin(p * Math.PI);
      chestYaw = -0.32 * s;
      rArmX = -1.38 * s - 0.15;
      rForeX = -0.1;
      lArmX = -0.8 * s - 0.1;
      lForeX = -0.5;
    } else if (actionKind === 'telegraph') {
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
      const s = Math.sin(p * Math.PI);
      chestYaw = THREE.MathUtils.lerp(-0.52, 0.65, p);
      lArmX = -1.35 * s - 0.25;
      lArmZ = THREE.MathUtils.lerp(0.65, -0.55, p);
      lForeX = -0.25;
      rArmX = -0.45;
      rForeX = -0.75;
    } else {
      const s = Math.sin(p * Math.PI);
      chestYaw = THREE.MathUtils.lerp(0.45, -0.52, p);
      rArmX = -1.42 * s - 0.25;
      rArmZ = THREE.MathUtils.lerp(-0.55, 0.4, p);
      rForeX = -0.2;
      lArmX = -0.42;
      lForeX = -0.72;
    }
  }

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
