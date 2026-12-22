import * as THREE from 'three';

export interface ArenaTextureSet {
  lokiGround: THREE.CanvasTexture;
  ultronGround: THREE.CanvasTexture;
  thanosGround: THREE.CanvasTexture;
  doomGround: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  metalBrushed: THREE.CanvasTexture;
  runeRing: THREE.CanvasTexture;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeat: number,
  anisotropy: number,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ArenaTextureSet {
  // 1. Loki: Urban Manhattan stone/asphalt plaza with subtle grid cracks
  const [lokiC, lctx] = makeCanvas(512);
  lctx.fillStyle = '#333b48';
  lctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 28);
    lctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    lctx.fillRect(x, y, 2, 2);
  }
  lctx.strokeStyle = 'rgba(18, 22, 30, 0.72)';
  lctx.lineWidth = 4;
  for (let p = 0; p <= 512; p += 128) {
    lctx.beginPath();
    lctx.moveTo(p, 0);
    lctx.lineTo(p, 512);
    lctx.stroke();
    lctx.beginPath();
    lctx.moveTo(0, p);
    lctx.lineTo(512, p);
    lctx.stroke();
  }
  lctx.strokeStyle = 'rgba(110, 140, 165, 0.18)';
  lctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    lctx.beginPath();
    lctx.moveTo(x, y);
    lctx.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 90);
    lctx.stroke();
  }

  // 2. Ultron: Brushed industrial steel deck plating with rivets & hazard trim
  const [uC, uctx] = makeCanvas(512);
  uctx.fillStyle = '#2d323c';
  uctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    const lum = 38 + Math.floor(Math.random() * 14);
    uctx.fillStyle = `rgba(${lum + 8},${lum + 10},${lum + 16},0.45)`;
    uctx.fillRect(0, y, 512, 1);
  }
  uctx.strokeStyle = 'rgba(12, 14, 18, 0.9)';
  uctx.lineWidth = 5;
  for (let p = 0; p <= 512; p += 128) {
    uctx.strokeRect(p, 0, 128, 128);
    uctx.strokeRect(p, 128, 128, 128);
    uctx.strokeRect(p, 256, 128, 128);
    uctx.strokeRect(p, 384, 128, 128);
  }
  uctx.fillStyle = '#5c6675';
  for (let y = 12; y < 512; y += 128) {
    for (let x = 12; x < 512; x += 128) {
      uctx.fillRect(x, y, 5, 5);
      uctx.fillRect(x + 98, y, 5, 5);
      uctx.fillRect(x, y + 98, 5, 5);
      uctx.fillRect(x + 98, y + 98, 5, 5);
    }
  }
  uctx.strokeStyle = 'rgba(234, 88, 12, 0.25)';
  uctx.lineWidth = 3;
  uctx.strokeRect(64, 64, 384, 384);

  // 3. Thanos: Warm cosmic basalt/obsidian cracked battlefield
  const [tC, tctx] = makeCanvas(512);
  tctx.fillStyle = '#362d38';
  tctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 46 + Math.floor(Math.random() * 34);
    tctx.fillStyle = `rgb(${r + 12},${r - 2},${r + 10})`;
    tctx.fillRect(x, y, 3, 2);
  }
  tctx.strokeStyle = 'rgba(180, 120, 90, 0.28)';
  tctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    tctx.beginPath();
    tctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (Math.random() - 0.5) * 65;
      y += (Math.random() - 0.5) * 65;
      tctx.lineTo(x, y);
    }
    tctx.stroke();
  }

  // 4. Doom: Latverian dark steel fortress stone inlaid with emerald arcane seams
  const [dC, dctx] = makeCanvas(512);
  dctx.fillStyle = '#1e2824';
  dctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 26 + Math.floor(Math.random() * 20);
    dctx.fillStyle = `rgb(${v},${v + 12},${v + 8})`;
    dctx.fillRect(x, y, 2, 2);
  }
  dctx.strokeStyle = 'rgba(34, 197, 94, 0.34)';
  dctx.lineWidth = 3;
  for (let p = 0; p <= 512; p += 128) {
    dctx.beginPath();
    dctx.moveTo(p, 0);
    dctx.lineTo(p, 512);
    dctx.stroke();
    dctx.beginPath();
    dctx.moveTo(0, p);
    dctx.lineTo(512, p);
    dctx.stroke();
  }
  dctx.strokeStyle = 'rgba(16, 185, 129, 0.16)';
  dctx.lineWidth = 10;
  dctx.strokeRect(24, 24, 464, 464);

  // 5. Soft radial contact shadow blob
  const [sC, sctx] = makeCanvas(128);
  const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 6. Subtle brushed metal texture
  const [mC, mctx] = makeCanvas(256);
  mctx.fillStyle = '#9aa3ad';
  mctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 140 + Math.floor(Math.random() * 28);
    mctx.fillStyle = `rgb(${shade},${shade},${shade + 4})`;
    mctx.fillRect(0, y, 256, 1);
  }
  const metalBrushed = finalizeTexture(mC, 1, maxAnisotropy, false);

  // 7. Arcane / resonance geometric floor ring
  const [rC, rctx] = makeCanvas(512);
  rctx.clearRect(0, 0, 512, 512);
  rctx.strokeStyle = 'rgba(255,255,255,0.95)';
  rctx.lineWidth = 7;
  rctx.beginPath();
  rctx.arc(256, 256, 224, 0, Math.PI * 2);
  rctx.stroke();
  rctx.lineWidth = 3;
  rctx.beginPath();
  rctx.arc(256, 256, 186, 0, Math.PI * 2);
  rctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x1 = 256 + Math.cos(a) * 186;
    const y1 = 256 + Math.sin(a) * 186;
    const a2 = ((i + 2) / 6) * Math.PI * 2;
    const x2 = 256 + Math.cos(a2) * 186;
    const y2 = 256 + Math.sin(a2) * 186;
    rctx.beginPath();
    rctx.moveTo(x1, y1);
    rctx.lineTo(x2, y2);
    rctx.stroke();
  }
  const runeRing = new THREE.CanvasTexture(rC);
  runeRing.colorSpace = THREE.SRGBColorSpace;

  return {
    lokiGround: finalizeTexture(lokiC, 8, maxAnisotropy),
    ultronGround: finalizeTexture(uC, 9, maxAnisotropy),
    thanosGround: finalizeTexture(tC, 7, maxAnisotropy),
    doomGround: finalizeTexture(dC, 8, maxAnisotropy),
    contactShadow,
    metalBrushed,
    runeRing,
  };
}

export function disposeTextures(set: ArenaTextureSet): void {
  Object.values(set).forEach((t) => t.dispose());
}
