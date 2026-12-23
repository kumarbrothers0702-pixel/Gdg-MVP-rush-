import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { HEROES } from './heroes';
import { ArticulatedCharacter } from './models';
import { CharacterSlotId, HeroId, StageId } from './types';
import { VILLAINS } from './villains';

export const VILLAIN_SLOTS: StageId[] = ['loki', 'ultron', 'thanos', 'doom'];
export const HERO_SLOTS: HeroId[] = ['ironman', 'captain', 'thor'];

export function isHeroSlot(slotId: CharacterSlotId): slotId is HeroId {
  return slotId === 'ironman' || slotId === 'captain' || slotId === 'thor';
}

export function getSlotDisplayName(slotId: CharacterSlotId): string {
  return isHeroSlot(slotId) ? HEROES[slotId].name : VILLAINS[slotId].name;
}

export function getSlotTargetHeight(slotId: CharacterSlotId): number {
  switch (slotId) {
    case 'loki':
      return 2.35;
    case 'ultron':
      return 2.7;
    case 'doom':
      return 2.95;
    case 'thanos':
      return 3.25;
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
    case 'loki':
      return 0x10b981;
    case 'ultron':
      return 0xef4444;
    case 'thanos':
      return 0xa855f7;
    case 'doom':
      return 0x22c55e;
  }
}

export interface CustomGLBAsset {
  slotId: CharacterSlotId;
  kind: 'hero' | 'villain';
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

function loadGLBFromSource(
  url: string,
  fileName: string,
  isObjectUrl: boolean,
  slotId: CharacterSlotId,
  targetHeight: number,
  enableShadows: boolean
): Promise<CustomGLBAsset> {
  const loader = new GLTFLoader();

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

          resolve({
            slotId,
            kind: isHeroSlot(slotId) ? 'hero' : 'villain',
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
 * Loads a local .glb (or .gltf) File via URL.createObjectURL(file) and GLTFLoader.
 * Centers X/Z on the origin, grounds bottom-center flush at Y=0, and scales to targetHeight.
 */
export function loadGLBFromFile(
  file: File,
  slotId: CharacterSlotId = 'ironman',
  targetHeight = getSlotTargetHeight(slotId),
  enableShadows = true
): Promise<CustomGLBAsset> {
  const objectUrl = URL.createObjectURL(file);
  return loadGLBFromSource(objectUrl, file.name, true, slotId, targetHeight, enableShadows);
}

/**
 * Loads a bundled permanent .glb/.gltf model from public/models/ by URL.
 */
export function loadGLBFromUrl(
  url: string,
  fileName: string,
  slotId: CharacterSlotId,
  targetHeight = getSlotTargetHeight(slotId),
  enableShadows = true
): Promise<CustomGLBAsset> {
  return loadGLBFromSource(url, fileName, false, slotId, targetHeight, enableShadows);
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

  // Play embedded GLB animations automatically if present
  let mixer: THREE.AnimationMixer | undefined;
  if (asset.animations.length > 0) {
    mixer = new THREE.AnimationMixer(cloned);
    const clip = asset.animations[0];
    const action = mixer.clipAction(clip);
    action.reset().play();
  }

  // Subtle floor ring sized to match heroes vs bosses for spatial readability
  const isBoss = asset.kind === 'villain';
  const ringSize =
    asset.slotId === 'thanos' ? 3.8 : asset.slotId === 'doom' ? 3.5 : isBoss ? 3.05 : 2.15;
  const auraColor = getSlotAccentHex(asset.slotId);
  const auraMat = new THREE.MeshBasicMaterial({
    map: runeRingTex,
    color: auraColor,
    transparent: true,
    opacity: isBoss ? 0.42 : 0.34,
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
    asset.slotId === 'thanos' ? 1.8 : asset.slotId === 'doom' ? 1.6 : isBoss ? 1.4 : 0.98;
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
    isCustom: true,
  };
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
