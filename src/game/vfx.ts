import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
  color: THREE.Color;
}

interface RingSlot {
  active: boolean;
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface BeamSlot {
  active: boolean;
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

const _dummy = new THREE.Object3D();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();

/**
 * Object-pooled VFX manager for smooth performance on 8 GB college laptops.
 * Uses InstancedMesh for burst sparks/debris and pre-allocated shockwave rings & beams.
 */
export class VFXManager {
  public readonly group = new THREE.Group();
  private particles: ParticleSlot[] = [];
  private particleMesh: THREE.InstancedMesh;
  private maxParticles = 240;

  private rings: RingSlot[] = [];
  private ringGeo: THREE.RingGeometry;

  private beams: BeamSlot[] = [];
  private beamGeo: THREE.CylinderGeometry;

  constructor(maxParticles = 240) {
    this.maxParticles = maxParticles;
    const pGeo = new THREE.OctahedronGeometry(0.16, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, maxParticles);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < maxParticles; i++) {
      this.particleMesh.setMatrixAt(i, _zeroMat);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 1,
        gravity: 14,
        color: new THREE.Color(0xffffff),
      });
    }
    this.group.add(this.particleMesh);

    this.ringGeo = new THREE.RingGeometry(0.76, 1.0, 36);
    this.ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 5;
      this.group.add(mesh);
      this.rings.push({
        active: false,
        mesh,
        life: 0,
        maxLife: 0.5,
        startScale: 0.5,
        endScale: 6,
      });
    }

    this.beamGeo = new THREE.CylinderGeometry(0.18, 0.24, 1, 8, 1, true);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.beamGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 6;
      this.group.add(mesh);
      this.beams.push({
        active: false,
        mesh,
        life: 0,
        maxLife: 0.2,
      });
    }
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count = 14,
    speed = 7.5,
    scale = 1.0,
    gravity = 14
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.maxParticles && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const theta = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.vx = Math.cos(theta) * spd;
      p.vy = (0.35 + Math.random() * 0.85) * speed * 0.65;
      p.vz = Math.sin(theta) * spd;
      p.maxLife = 0.28 + Math.random() * 0.34;
      p.life = p.maxLife;
      p.scale = scale * (0.65 + Math.random() * 0.8);
      p.gravity = gravity;
      p.color.setHex(colorHex);
      this.particleMesh.setColorAt(i, p.color);
      spawned++;
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  public spawnShockwave(
    x: number,
    z: number,
    colorHex: number,
    startRadius: number,
    endRadius: number,
    duration = 0.45,
    y = 0.08
  ): void {
    const slot = this.rings.find((r) => !r.active) ?? this.rings[0];
    slot.active = true;
    slot.life = duration;
    slot.maxLife = duration;
    slot.startScale = startRadius;
    slot.endScale = endRadius;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(startRadius);
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.92;
    slot.mesh.visible = true;
  }

  public spawnBeam(
    from: THREE.Vector3,
    to: THREE.Vector3,
    colorHex: number,
    radius = 0.3,
    duration = 0.22
  ): void {
    const slot = this.beams.find((b) => !b.active) ?? this.beams[0];
    slot.active = true;
    slot.life = duration;
    slot.maxLife = duration;
    _dir.subVectors(to, from);
    const len = Math.max(0.2, _dir.length());
    _mid.addVectors(from, to).multiplyScalar(0.5);
    slot.mesh.position.copy(_mid);
    slot.mesh.scale.set(radius, len, radius);
    _dir.normalize();
    slot.mesh.quaternion.setFromUnitVectors(_up, _dir);
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.95;
    slot.mesh.visible = true;
  }

  public update(dt: number): void {
    let anyParticleDirty = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticleDirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.particleMesh.setMatrixAt(i, _zeroMat);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.08) {
        p.y = 0.08;
        p.vy *= -0.35;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }
      const ratio = p.life / p.maxLife;
      const s = p.scale * ratio;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 8, p.life * 5, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyParticleDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const easeOut = 1 - Math.pow(1 - t, 2.4);
      const scale = r.startScale + (r.endScale - r.startScale) * easeOut;
      r.mesh.scale.setScalar(scale);
      const mat = r.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.85;
    }

    for (const b of this.beams) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      const t = b.life / b.maxLife;
      const mat = b.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = t * 0.92;
      b.mesh.scale.x *= 0.96;
      b.mesh.scale.z *= 0.96;
    }
  }

  public clear(): void {
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles[i].active = false;
      this.particleMesh.setMatrixAt(i, _zeroMat);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    for (const r of this.rings) {
      r.active = false;
      r.mesh.visible = false;
    }
    for (const b of this.beams) {
      b.active = false;
      b.mesh.visible = false;
    }
  }

  public dispose(): void {
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.ringGeo.dispose();
    this.rings.forEach((r) => (r.mesh.material as THREE.Material).dispose());
    this.beamGeo.dispose();
    this.beams.forEach((b) => (b.mesh.material as THREE.Material).dispose());
  }
}
