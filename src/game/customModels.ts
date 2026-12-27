import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { HEROES } from './heroes';
import { ArticulatedCharacter } from './models';
import { bindProceduralRig } from './proceduralRig';
import {
  CharacterCategory,
  CharacterSlotId,
  HeroId,
  ModelVariant,
  SpecialBossId,
  StageId,
} from './types';
import { VILLAINS } from './villains';

export const VILLAIN_SLOTS: StageId[] = ['loki', 'ultron', 'thanos', 'doom'];
export const HERO_SLOTS: HeroId[] = ['ironman', 'captain', 'thor'];
export const PRACTICE_HERO_SLOTS: HeroId[] = ['ironman', 'captain', 'thor', 'vision'];
export const SPECIAL_SLOTS: SpecialBossId[] = ['gojira', 'hela', 'surtur'];

export function isHeroSlot(slotId: CharacterSlotId): slotId is HeroId {
  return slotId === 'ironman' || slotId === 'captain' || slotId === 'thor' || slotId === 'vision';
}

export function isSpecialSlot(slotId: CharacterSlotId): slotId is SpecialBossId {
  return slotId === 'gojira' || slotId === 'hela' || slotId === 'surtur';
}

export function getSlotCategory(slotId: CharacterSlotId): CharacterCategory {
  if (isHeroSlot(slotId)) return 'heroes';
  if (isSpecialSlot(slotId)) return 'special';
  return 'villains';
}

export function getSlotDisplayName(slotId: CharacterSlotId): string {
  if (isHeroSlot(slotId)) return HEROES[slotId].name;
  if (slotId === 'gojira') return 'Godzilla';
  if (slotId === 'hela') return 'Hela';
  if (slotId === 'surtur') return 'Surtur';
  return VILLAINS[slotId].name;
}

export function getSlotVariantLabel(slotId: CharacterSlotId, variant: ModelVariant): string {
  if (variant === 'base') {
    if (slotId === 'thor') return 'Unworthy Thor';
    return 'Base Skin';
  }
  switch (slotId) {
    case 'ironman':
      return 'Hulkbuster';
    case 'thor':
      return 'King Thor';
    case 'loki':
      return 'Magic Supremacy';
    case 'ultron':
      return 'Upgraded Pack';
    case 'thanos':
      return 'Alt Skin';
    default:
      return 'Power-Up Skin';
  }
}

export function getSlotTargetHeight(slotId: CharacterSlotId): number {
  switch (slotId) {
    case 'loki':
      return 2.35;
    case 'hela':
      return 2.48;
    case 'ultron':
      return 2.7;
    case 'doom':
      return 2.95;
    case 'thanos':
      return 3.25;
    case 'gojira':
      return 4.9;
    case 'surtur':
      return 5.15;
    default:
      return 2.18;
  }
}

export function getSlotAccentHex(slotId: CharacterSlotId): number {
  switch (slotId) {
    case 'ironman':
      return 0xf59e0b;
    case 'captain':
      return 0x3b82f6;
    case 'thor':
      return 0x38bdf8;
    case 'vision':
      return 0xeab308;
    case 'loki':
      return 0x10b981;
    case 'ultron':
      return 0xef4444;
    case 'thanos':
      return 0xa855f7;
    case 'doom':
      return 0x22c55e;
    case 'gojira':
      return 0x38bdf8;
    case 'hela':
      return 0x10b981;
    case 'surtur':
      return 0xf97316;
  }
}

export interface CustomGLBAsset {
  slotId: CharacterSlotId;
  variant: ModelVariant;
  kind: 'hero' | 'villain' | 'special';
  fileName: string;
  objectUrl: string;
  isObjectUrl: boolean;
  root: THREE.Group;
  animations: THREE.AnimationClip[];
  meshCount: number;
  triangleCount: number;
  normalizedHeight: number;
  boundingRadius: number;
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

let sharedDracoLoader: DRACOLoader | null = null;

function getSharedDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('/draco/gltf/');
  }
  return sharedDracoLoader;
}

/**
 * Lightweight compatibility plugin for KHR_materials_pbrSpecularGlossiness (removed from modern
 * Three.js GLTFLoader). Converts diffuseTexture/diffuseFactor/glossinessFactor to MeshStandardMaterial
 * so legacy models like thanos.glb render with full textures instead of failing to parse.
 */
function registerSpecGlossFallback(loader: GLTFLoader): void {
  loader.register((parser) => ({
    name: 'KHR_materials_pbrSpecularGlossiness',
    getMaterialType: () => THREE.MeshStandardMaterial,
    extendMaterialParams: (
      materialIndex: number,
      materialParams: Record<string, unknown>
    ): Promise<unknown> => {
      const matDef = (
        parser.json as {
          materials?: Array<{
            extensions?: {
              KHR_materials_pbrSpecularGlossiness?: {
                diffuseFactor?: number[];
                glossinessFactor?: number;
                diffuseTexture?: { index: number };
                specularGlossinessTexture?: { index: number };
              };
            };
          }>;
        }
      ).materials?.[materialIndex];
      const ext = matDef?.extensions?.KHR_materials_pbrSpecularGlossiness;
      if (!ext) return Promise.resolve();

      const pending: Promise<unknown>[] = [];
      if (Array.isArray(ext.diffuseFactor) && ext.diffuseFactor.length >= 3) {
        const [r, g, b, a = 1] = ext.diffuseFactor;
        materialParams.color = new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
        if (a < 1) {
          materialParams.opacity = a;
        }
      }
      const gloss = typeof ext.glossinessFactor === 'number' ? ext.glossinessFactor : 0.4;
      materialParams.metalness = 0.25;
      materialParams.roughness = THREE.MathUtils.clamp(1.0 - gloss * 0.65, 0.28, 0.9);

      if (ext.diffuseTexture) {
        pending.push(parser.assignTexture(materialParams, 'map', ext.diffuseTexture, THREE.SRGBColorSpace));
      }
      return pending.length > 0 ? Promise.all(pending) : Promise.resolve();
    },
  }));
}

function loadGLBFromSource(
  url: string,
  fileName: string,
  isObjectUrl: boolean,
  slotId: CharacterSlotId,
  variant: ModelVariant,
  targetHeight: number,
  enableShadows: boolean
): Promise<CustomGLBAsset> {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getSharedDracoLoader());
  registerSpecGlossFallback(loader);

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        try {
          const source = gltf.scene;
          const wrapper = new THREE.Group();
          wrapper.add(source);

          let meshCount = 0;
          let triangleCount = 0;

          source.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              meshCount += 1;
              if (mesh.geometry) {
                if (mesh.geometry.index) {
                  triangleCount += Math.round(mesh.geometry.index.count / 3);
                } else if (mesh.geometry.attributes.position) {
                  triangleCount += Math.round(mesh.geometry.attributes.position.count / 3);
                }
              }
              mesh.castShadow = enableShadows;
              mesh.receiveShadow = enableShadows;

              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((mat) => {
                if (mat && 'envMapIntensity' in mat) {
                  (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.15;
                }
              });
            }
          });

          // Measure raw bounds and normalize height + center + ground at Y = 0
          wrapper.updateMatrixWorld(true);
          const rawBox = new THREE.Box3().setFromObject(source);
          const rawSize = new THREE.Vector3();
          rawBox.getSize(rawSize);

          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
          const scale = maxDim > 0.0001 ? targetHeight / (rawSize.y > 0.001 ? rawSize.y : maxDim) : 1;
          source.scale.multiplyScalar(scale);

          wrapper.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(source);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);

          source.position.x -= scaledCenter.x;
          source.position.z -= scaledCenter.z;
          source.position.y -= scaledBox.min.y;

          wrapper.updateMatrixWorld(true);
          const finalBox = new THREE.Box3().setFromObject(wrapper);
          const finalSize = new THREE.Vector3();
          finalBox.getSize(finalSize);
          const finalSphere = new THREE.Sphere();
          finalBox.getBoundingSphere(finalSphere);

          if (slotId === 'vision') {
            autoRigStaticHumanoid(wrapper, finalSize.y, enableShadows);
          }

          resolve({
            slotId,
            variant,
            kind: getSlotCategory(slotId) === 'heroes' ? 'hero' : isSpecialSlot(slotId) ? 'special' : 'villain',
            fileName,
            objectUrl: url,
            isObjectUrl,
            root: wrapper,
            animations: gltf.animations ?? [],
            meshCount,
            triangleCount,
            normalizedHeight: finalSize.y,
            boundingRadius: Math.max(0.9, finalSphere.radius),
          });
        } catch (err) {
          if (isObjectUrl) URL.revokeObjectURL(url);
          reject(err);
        }
      },
      undefined,
      (error) => {
        if (isObjectUrl) URL.revokeObjectURL(url);
        reject(error);
      }
    );
  });
}

/**
 * Converts a static unrigged humanoid GLB (e.g., vision.glb) into a 16-bone SkinnedMesh
 * in normalized character space (+Y up, +Z forward, +X left, -X right) so bindProceduralRig
 * drives its head, torso, arms, hands, and legs cleanly.
 */
function autoRigStaticHumanoid(wrapper: THREE.Group, height: number, enableShadows: boolean): void {
  let hasSkinned = false;
  const staticMeshes: THREE.Mesh[] = [];
  wrapper.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) hasSkinned = true;
    else if ((obj as THREE.Mesh).isMesh) staticMeshes.push(obj as THREE.Mesh);
  });
  if (hasSkinned || staticMeshes.length === 0) return;

  const H = Math.max(0.5, height);
  const mkBone = (name: string, x: number, y: number, z: number, parent?: THREE.Bone): THREE.Bone => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    return b;
  };

  // 16-bone Mixamo-named hierarchy
  const hips = mkBone('Hips', 0, 0.52 * H, 0);
  const spine = mkBone('Spine', 0, 0.1 * H, 0, hips);
  const chest = mkBone('Spine2', 0, 0.14 * H, 0, spine);
  const head = mkBone('Head', 0, 0.14 * H, 0, chest);

  const lArm = mkBone('LeftArm', 0.105 * H, 0.045 * H, 0, chest);
  const lFore = mkBone('LeftForeArm', 0.125 * H, -0.095 * H, 0, lArm);
  const lHand = mkBone('LeftHand', 0.105 * H, -0.085 * H, 0, lFore);

  const rArm = mkBone('RightArm', -0.105 * H, 0.045 * H, 0, chest);
  const rFore = mkBone('RightForeArm', -0.125 * H, -0.095 * H, 0, rArm);
  const rHand = mkBone('RightHand', -0.105 * H, -0.085 * H, 0, rFore);

  const lThigh = mkBone('LeftUpLeg', 0.065 * H, -0.03 * H, 0, hips);
  const lCalf = mkBone('LeftLeg', 0, -0.22 * H, 0, lThigh);
  const lFoot = mkBone('LeftFoot', 0, -0.22 * H, 0, lCalf);

  const rThigh = mkBone('RightUpLeg', -0.065 * H, -0.03 * H, 0, hips);
  const rCalf = mkBone('RightLeg', 0, -0.22 * H, 0, rThigh);
  const rFoot = mkBone('RightFoot', 0, -0.22 * H, 0, rCalf);

  const bones = [
    hips, spine, chest, head,
    lArm, lFore, lHand,
    rArm, rFore, rHand,
    lThigh, lCalf, lFoot,
    rThigh, rCalf, rFoot,
  ];
  // Bone indices: 0 hips, 1 spine, 2 chest, 3 head, 4 lArm, 5 lFore, 6 lHand,
  // 7 rArm, 8 rFore, 9 rHand, 10 lThigh, 11 lCalf, 12 lFoot, 13 rThigh, 14 rCalf, 15 rFoot

  wrapper.updateMatrixWorld(true);
  const wrapperInv = new THREE.Matrix4().copy(wrapper.matrixWorld).invert();

  const riggedGroup = new THREE.Group();
  riggedGroup.add(hips);
  hips.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  for (const srcMesh of staticMeshes) {
    const geo = srcMesh.geometry.clone();
    const toLocal = new THREE.Matrix4().multiplyMatrices(wrapperInv, srcMesh.matrixWorld);
    geo.applyMatrix4(toLocal);

    const pos = geo.attributes.position;
    const count = pos.count;
    const skinIndices = new Uint16Array(count * 4);
    const skinWeights = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const absX = Math.abs(vx);

      let b0 = 0;
      let b1 = 0;
      let w0 = 1;
      let w1 = 0;

      if (vy >= 0.85 * H) {
        b0 = 3; // Head
        if (vy < 0.88 * H) {
          b1 = 2; // Chest blend at neck
          w0 = (vy - 0.85 * H) / (0.03 * H);
          w1 = 1 - w0;
        }
      } else if (vy >= 0.56 * H && absX >= 0.105 * H) {
        // Left (+X) vs Right (-X) arm
        const isLeft = vx > 0;
        if (absX < 0.22 * H) {
          b0 = isLeft ? 4 : 7; // UpperArm
          b1 = 2; // Chest shoulder blend
          const t = Math.min(1, (absX - 0.105 * H) / (0.05 * H));
          w0 = 0.4 + 0.6 * t;
          w1 = 1 - w0;
        } else if (absX < 0.33 * H) {
          b0 = isLeft ? 5 : 8; // ForeArm
          b1 = isLeft ? 4 : 7;
          w0 = 0.85;
          w1 = 0.15;
        } else {
          b0 = isLeft ? 6 : 9; // Hand
          b1 = isLeft ? 5 : 8;
          w0 = 0.88;
          w1 = 0.12;
        }
      } else if (vy >= 0.51 * H) {
        // Torso (hips -> spine -> chest)
        if (vy >= 0.72 * H) {
          b0 = 2;
          b1 = 1;
          w0 = 0.85;
          w1 = 0.15;
        } else if (vy >= 0.60 * H) {
          b0 = 1;
          b1 = 2;
          w0 = 0.75;
          w1 = 0.25;
        } else {
          b0 = 0;
          b1 = 1;
          w0 = 0.7;
          w1 = 0.3;
        }
      } else {
        // Legs: Left (+X) vs Right (-X)
        const isLeft = vx >= 0;
        if (vy >= 0.28 * H) {
          b0 = isLeft ? 10 : 13; // Thigh
          b1 = vy > 0.46 * H ? 0 : isLeft ? 11 : 14;
          w0 = vy > 0.46 * H ? 0.75 : 0.9;
          w1 = 1 - w0;
        } else if (vy >= 0.08 * H) {
          b0 = isLeft ? 11 : 14; // Calf
          b1 = isLeft ? 10 : 13;
          w0 = 0.88;
          w1 = 0.12;
        } else {
          b0 = isLeft ? 12 : 15; // Foot
          b1 = isLeft ? 11 : 14;
          w0 = 0.88;
          w1 = 0.12;
        }
      }

      const o = i * 4;
      skinIndices[o] = b0;
      skinIndices[o + 1] = b1;
      skinWeights[o] = w0;
      skinWeights[o + 1] = w1;
    }

    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    const skinned = new THREE.SkinnedMesh(geo, srcMesh.material);
    skinned.castShadow = enableShadows;
    skinned.receiveShadow = enableShadows;
    skinned.bind(skeleton);
    riggedGroup.add(skinned);
  }

  wrapper.clear();
  wrapper.add(riggedGroup);
}

/**
 * Loads a local .glb (or .gltf) File via URL.createObjectURL(file) and GLTFLoader.
 * Centers X/Z on the origin, grounds bottom-center flush at Y=0, and scales to targetHeight.
 */
export function loadGLBFromFile(
  file: File,
  slotId: CharacterSlotId = 'ironman',
  targetHeight = getSlotTargetHeight(slotId),
  enableShadows = true,
  variant: ModelVariant = 'base'
): Promise<CustomGLBAsset> {
  const objectUrl = URL.createObjectURL(file);
  return loadGLBFromSource(objectUrl, file.name, true, slotId, variant, targetHeight, enableShadows);
}

/**
 * Loads a bundled permanent .glb/.gltf model from public/models/ by URL.
 */
export function loadGLBFromUrl(
  url: string,
  fileName: string,
  slotId: CharacterSlotId,
  targetHeight = getSlotTargetHeight(slotId),
  enableShadows = true,
  variant: ModelVariant = 'base'
): Promise<CustomGLBAsset> {
  return loadGLBFromSource(url, fileName, false, slotId, variant, targetHeight, enableShadows);
}

/**
 * Builds an ArticulatedCharacter-compatible rig backed by an uploaded GLB asset.
 * Uses SkeletonUtils.clone so SkinnedMeshes and embedded animations work independently
 * in the hero showcase, live combat, and viewer simultaneously.
 */
export function buildCustomCharacterRig(
  asset: CustomGLBAsset,
  contactShadowTex: THREE.Texture,
  runeRingTex: THREE.Texture
): ArticulatedCharacter {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();

  const cloned = cloneSkinned(asset.root) as THREE.Group;
  body.add(cloned);
  root.add(body);

  const primaryMaterials: THREE.MeshStandardMaterial[] = [];
  const baseEmissives: number[] = [];
  const seenMats = new Set<THREE.Material>();

  cloned.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial && !seenMats.has(mat)) {
          seenMats.add(mat);
          const clonedMat = mat.clone();
          if (Array.isArray(m.material)) {
            const idx = m.material.indexOf(mat);
            if (idx >= 0) m.material[idx] = clonedMat;
          } else {
            m.material = clonedMat;
          }
          primaryMaterials.push(clonedMat);
          baseEmissives.push(clonedMat.emissiveIntensity ?? 0);
        }
      });
    }
  });

  // Play embedded GLB animations automatically if present (skip gag clip 'Loser' on Thanos so combat rig drives him!)
  const realClips = asset.animations.filter((c) => !/^loser$/i.test(c.name.trim()));
  let mixer: THREE.AnimationMixer | undefined;
  let hasRealEmbeddedAnim = false;
  if (realClips.length > 0) {
    mixer = new THREE.AnimationMixer(cloned);
    const clip = realClips[0];
    const action = mixer.clipAction(clip);
    action.reset().play();
    hasRealEmbeddedAnim = true;
  }

  // Bind universal skeleton bones for live procedural idle, stride, and combo motions
  const proceduralRig = bindProceduralRig(cloned);

  // Locate exact hand bones for firing Iron Man repulsors and attaching real weapon GLBs
  let leftHandBone: THREE.Object3D | undefined;
  let rightHandBone: THREE.Object3D | undefined;
  cloned.traverse((obj) => {
    const n = obj.name || '';
    if (!leftHandBone && /^(mixamorig.*lefthand|hand_l)(_\d+)?$/i.test(n)) {
      leftHandBone = obj;
    }
    if (!rightHandBone && /^(mixamorig.*righthand|hand_r)(_\d+)?$/i.test(n)) {
      rightHandBone = obj;
    }
  });

  // On King Thor (thor_alt), hide the built-in weapon mesh so the pulled Stormbreaker GLB replaces it
  if (asset.slotId === 'thor' && asset.variant === 'alt') {
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && /weapon_0$/i.test(obj.name || '')) {
        obj.visible = false;
      }
    });
  }

  // Subtle floor ring sized to match heroes vs bosses vs kaiju/Surtur for spatial readability
  const isBoss = asset.kind !== 'hero';
  const ringSize =
    asset.slotId === 'gojira' || asset.slotId === 'surtur'
      ? 5.6
      : asset.slotId === 'thanos'
        ? 3.8
        : asset.slotId === 'doom'
          ? 3.5
          : isBoss
            ? 3.05
            : 2.15;
  const auraColor = getSlotAccentHex(asset.slotId);
  const auraMat = new THREE.MeshBasicMaterial({
    map: runeRingTex,
    color: auraColor,
    transparent: true,
    opacity: isBoss ? 0.44 : 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auraGeo = new THREE.PlaneGeometry(ringSize, ringSize);
  auraGeo.rotateX(-Math.PI / 2);
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.position.y = 0.04;
  auraRing.renderOrder = 2;
  root.add(auraRing);

  const shadowRadius =
    asset.slotId === 'gojira' || asset.slotId === 'surtur'
      ? 2.75
      : asset.slotId === 'thanos'
        ? 1.8
        : asset.slotId === 'doom'
          ? 1.6
          : isBoss
            ? 1.4
            : 0.98;
  const contactShadow = makeContactShadow(contactShadowTex, shadowRadius);
  root.add(contactShadow);

  // Preserve kinetic barrier and Dual Resonance armor lock visuals for custom Ultron & Doom rigs
  let shieldDome: THREE.Mesh | undefined;
  if (asset.slotId === 'ultron') {
    const domeGeo = new THREE.SphereGeometry(2.15, 22, 16);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.24,
      wireframe: true,
      depthWrite: false,
    });
    shieldDome = new THREE.Mesh(domeGeo, domeMat);
    shieldDome.position.y = 1.65;
    shieldDome.visible = false;
    root.add(shieldDome);
  } else if (asset.slotId === 'doom') {
    const domeGeo = new THREE.IcosahedronGeometry(2.55, 1);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.26,
      wireframe: true,
      depthWrite: false,
    });
    shieldDome = new THREE.Mesh(domeGeo, domeMat);
    shieldDome.position.y = 1.85;
    shieldDome.visible = false;
    root.add(shieldDome);
  }

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shieldDome,
    auraRing,
    contactShadow,
    primaryMaterials,
    hitFlashTimer: 0,
    baseEmissives,
    mixer,
    proceduralRig,
    hasRealEmbeddedAnim,
    isCustom: true,
    leftHandBone,
    rightHandBone,
    slotId: asset.slotId,
    variant: asset.variant,
  };
}

export interface WeaponTemplates {
  shield: THREE.Group | null;
  stormbreaker: THREE.Group | null;
}

/**
 * Loads a standalone weapon .glb (shield or Stormbreaker) using the shared Draco loader,
 * normalizing its size to targetSize and centering it cleanly for hand attachment & spinning throws.
 */
export function loadWeaponGLB(
  url: string,
  targetSize: number,
  mode: 'shield' | 'axe',
  enableShadows = true
): Promise<THREE.Group> {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getSharedDracoLoader());
  registerSpecGlossFallback(loader);

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        try {
          const source = gltf.scene;
          const wrapper = new THREE.Group();
          wrapper.add(source);

          source.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = enableShadows;
              mesh.receiveShadow = enableShadows;
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((mat) => {
                if (mat && 'envMapIntensity' in mat) {
                  (mat as THREE.MeshStandardMaterial).envMapIntensity = 1.25;
                }
              });
            }
          });

          wrapper.updateMatrixWorld(true);
          const rawBox = new THREE.Box3().setFromObject(source);
          const rawSize = new THREE.Vector3();
          rawBox.getSize(rawSize);
          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
          const scale = maxDim > 0.0001 ? targetSize / maxDim : 1;
          source.scale.multiplyScalar(scale);

          wrapper.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(source);
          const center = new THREE.Vector3();
          scaledBox.getCenter(center);

          if (mode === 'shield') {
            // Center shield disc squarely at (0,0,0) with face normal on +Z
            source.position.sub(center);
          } else {
            // Center Stormbreaker shaft horizontally and place grip near (0,0,0) with axe head along +Y
            source.position.x -= center.x;
            source.position.z -= center.z;
            source.position.y -= scaledBox.min.y + (scaledBox.max.y - scaledBox.min.y) * 0.34;
          }

          resolve(wrapper);
        } catch (err) {
          reject(err);
        }
      },
      undefined,
      (err) => reject(err)
    );
  });
}

function getWorldScaleInverse(obj: THREE.Object3D): THREE.Vector3 {
  const ws = new THREE.Vector3(1, 1, 1);
  obj.updateWorldMatrix(true, false);
  obj.getWorldScale(ws);
  return new THREE.Vector3(
    ws.x > 0.0001 ? 1 / ws.x : 1,
    ws.y > 0.0001 ? 1 / ws.y : 1,
    ws.z > 0.0001 ? 1 / ws.z : 1
  );
}

/**
 * Attaches Captain America's shield GLB to his left forearm/hand or King Thor's
 * Stormbreaker GLB to his right hand. Safe to call multiple times (idempotent).
 */
export function attachWeaponsToCharacter(
  char: ArticulatedCharacter,
  weapons: WeaponTemplates
): void {
  if (!char.isCustom || char.attachedWeapon) return;
  const slot = char.slotId;

  if (slot === 'captain' && weapons.shield) {
    let mount: THREE.Object3D | undefined;
    char.root.traverse((obj) => {
      if (!mount && /^(lowerarm_l|mixamorig.*leftforearm)(_\d+)?$/i.test(obj.name || '')) {
        mount = obj;
      }
    });
    mount = mount ?? char.leftHandBone;
    if (!mount) return;

    const prevRootRot = char.root.rotation.y;
    const prevRootPos = char.root.position.clone();
    char.root.position.set(0, 0, 0);
    char.root.rotation.set(0, 0, 0);
    char.root.updateMatrixWorld(true);

    const holder = new THREE.Group();
    holder.name = 'attached_captain_shield';
    const shieldClone = weapons.shield.clone(true);
    holder.add(shieldClone);

    // Compute world-space basis relative to mount so shield always sits flush outside the left forearm
    const mountWorldQuat = new THREE.Quaternion();
    mount.getWorldQuaternion(mountWorldQuat);
    const invMount = mountWorldQuat.clone().invert();
    const invScale = getWorldScaleInverse(mount);

    // Orient shield face normal outward along left-forward diagonal (-X, 0.1, +Z) in character space
    const targetNormal = new THREE.Vector3(-0.78, 0.08, 0.62).normalize();
    const shieldWorldQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      targetNormal
    );
    holder.quaternion.copy(invMount).multiply(shieldWorldQuat);
    holder.scale.copy(invScale);

    // Offset slightly outward from forearm center toward wrist
    const offsetWorld = new THREE.Vector3(-0.14, -0.02, 0.08);
    if (char.leftHandBone) {
      const mPos = new THREE.Vector3();
      const hPos = new THREE.Vector3();
      mount.getWorldPosition(mPos);
      char.leftHandBone.getWorldPosition(hPos);
      const mid = mPos.lerp(hPos, 0.62);
      mid.add(offsetWorld);
      holder.position.copy(mount.worldToLocal(mid));
    } else {
      holder.position.set(0, 0.15, 0.08).multiply(invScale);
    }

    mount.add(holder);
    char.attachedWeapon = holder;

    char.root.position.copy(prevRootPos);
    char.root.rotation.y = prevRootRot;
    char.root.updateMatrixWorld(true);
  } else if (slot === 'thor' && char.variant === 'alt' && weapons.stormbreaker) {
    // Ensure built-in King Thor weapon mesh is hidden
    char.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && /weapon_0$/i.test(obj.name || '')) {
        obj.visible = false;
      }
    });

    const mount = char.rightHandBone;
    if (!mount) return;

    const prevRootRot = char.root.rotation.y;
    const prevRootPos = char.root.position.clone();
    char.root.position.set(0, 0, 0);
    char.root.rotation.set(0, 0, 0);
    char.root.updateMatrixWorld(true);

    const holder = new THREE.Group();
    holder.name = 'attached_stormbreaker';
    const axeClone = weapons.stormbreaker.clone(true);
    holder.add(axeClone);

    const mountWorldQuat = new THREE.Quaternion();
    mount.getWorldQuaternion(mountWorldQuat);
    const invMount = mountWorldQuat.clone().invert();
    const invScale = getWorldScaleInverse(mount);

    // Point Stormbreaker handle forward-up in character space, blade facing outward
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 0.44, 0.25, -0.18, 'YXZ'));
    holder.quaternion.copy(invMount).multiply(q);
    holder.scale.copy(invScale);
    mount.add(holder);
    char.attachedWeapon = holder;

    char.root.position.copy(prevRootPos);
    char.root.rotation.y = prevRootRot;
    char.root.updateMatrixWorld(true);
  }
}

export const buildCustomHeroRig = buildCustomCharacterRig;

export function disposeGLBAsset(asset: CustomGLBAsset): void {
  if (asset.isObjectUrl) {
    URL.revokeObjectURL(asset.objectUrl);
  }
  const seenTex = new Set<THREE.Texture>();
  asset.root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => {
        if (!mat) return;
        Object.values(mat).forEach((val) => {
          if (val instanceof THREE.Texture && !seenTex.has(val)) {
            seenTex.add(val);
            val.dispose();
          }
        });
        mat.dispose();
      });
    }
  });
}
