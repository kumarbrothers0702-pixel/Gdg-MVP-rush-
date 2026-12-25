import * as THREE from 'three';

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

function drawUltronMask(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  strokeStyle: string,
  fillStyle: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer angular helmet silhouette
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(42, -48);
  ctx.lineTo(48, 8);
  ctx.lineTo(28, 52);
  ctx.lineTo(0, 70);
  ctx.lineTo(-28, 52);
  ctx.lineTo(-48, 8);
  ctx.lineTo(-42, -48);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = strokeStyle;
  ctx.stroke();

  // Brow cheek vents
  ctx.strokeStyle = '#19080b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-36, -6);
  ctx.lineTo(-10, 4);
  ctx.moveTo(36, -6);
  ctx.lineTo(10, 4);
  ctx.stroke();

  // Menacing eye slits
  ctx.fillStyle = '#19080b';
  ctx.beginPath();
  ctx.moveTo(-32, -16);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-14, 2);
  ctx.lineTo(-30, -4);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(32, -16);
  ctx.lineTo(10, -8);
  ctx.lineTo(14, 2);
  ctx.lineTo(30, -4);
  ctx.closePath();
  ctx.fill();

  // Hollow angular mouth maw
  ctx.beginPath();
  ctx.moveTo(-16, 18);
  ctx.lineTo(0, 12);
  ctx.lineTo(16, 18);
  ctx.lineTo(14, 46);
  ctx.lineTo(0, 56);
  ctx.lineTo(-14, 46);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawDoomMask(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string,
  darkColor: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Hooded cloak shield frame
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(48, -42);
  ctx.lineTo(54, 18);
  ctx.lineTo(26, 62);
  ctx.lineTo(0, 74);
  ctx.lineTo(-26, 62);
  ctx.lineTo(-54, 18);
  ctx.lineTo(-48, -42);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Recessed hood shadow cavity
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(34, -26);
  ctx.lineTo(30, 38);
  ctx.lineTo(0, 56);
  ctx.lineTo(-30, 38);
  ctx.lineTo(-34, -26);
  ctx.closePath();
  ctx.fillStyle = darkColor;
  ctx.fill();

  // Armored mask faceplate
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(22, -26);
  ctx.lineTo(20, 26);
  ctx.lineTo(0, 44);
  ctx.lineTo(-20, 26);
  ctx.lineTo(-22, -26);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  // Deep eye sockets
  ctx.fillStyle = darkColor;
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.lineTo(-4, -8);
  ctx.lineTo(-6, 4);
  ctx.lineTo(-17, 0);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(18, -12);
  ctx.lineTo(4, -8);
  ctx.lineTo(6, 4);
  ctx.lineTo(17, 0);
  ctx.closePath();
  ctx.fill();

  // Vertical mouth grille slats
  ctx.fillRect(-11, 18, 22, 16);
  ctx.fillStyle = color;
  for (let x = -7; x <= 7; x += 5) {
    ctx.fillRect(x, 19, 2.2, 14);
  }

  ctx.restore();
}

export interface FloorTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/* ============================================================================
 * 1. ULTRON CITADEL CORE TEXTURES
 * ============================================================================ */

export function createUltronFloorTextures(maxAnisotropy: number): FloorTextureSet {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(9001);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#525252'; // glossy brushed industrial metal
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Dark gunmetal radial base
  const grad = cCtx.createRadialGradient(cx, cy, 30, cx, cy, size * 0.52);
  grad.addColorStop(0, '#3a404a');
  grad.addColorStop(0.35, '#2b3038');
  grad.addColorStop(0.75, '#1b1f25');
  grad.addColorStop(1, '#101216');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  // Brushed metallic concentric grain + panel tint variation
  for (let i = 0; i < 180; i++) {
    const r = 40 + rand() * 440;
    cCtx.strokeStyle = rand() > 0.5 ? 'rgba(95, 110, 128, 0.08)' : 'rgba(12, 14, 18, 0.14)';
    cCtx.lineWidth = 2 + rand() * 4;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, rand() * Math.PI * 2, rand() * Math.PI * 2 + 1.4);
    cCtx.stroke();
  }

  // Heavy radial panel seams
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 2 === 0 ? 96 : 210;
    cCtx.strokeStyle = i % 2 === 0 ? '#0c0e12' : 'rgba(14, 16, 20, 0.65)';
    cCtx.lineWidth = i % 2 === 0 ? 5 : 2.5;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    cCtx.lineTo(cx + Math.cos(a) * 490, cy + Math.sin(a) * 490);
    cCtx.stroke();

    bCtx.strokeStyle = '#222222';
    bCtx.lineWidth = i % 2 === 0 ? 6 : 3;
    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    bCtx.lineTo(cx + Math.cos(a) * 490, cy + Math.sin(a) * 490);
    bCtx.stroke();
  }

  // Dark recessed circular tracks
  [128, 198, 286, 392, 444, 478].forEach((r) => {
    cCtx.strokeStyle = '#090b0f';
    cCtx.lineWidth = 8;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = '#1b1b1b';
    bCtx.lineWidth = 9;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  });

  // Glowing crimson energy rings (outer segmented arc + crisp inner rings)
  const glowRings: Array<[number, number, string, boolean]> = [
    [458, 12, '#ff3540', true],
    [418, 6, '#e02430', false],
    [252, 8, '#ff3b45', true],
    [136, 7, '#ff4d52', false],
  ];
  for (const [rad, w, hex, segmented] of glowRings) {
    eCtx.save();
    eCtx.shadowColor = '#ff1c24';
    eCtx.shadowBlur = 24;
    eCtx.strokeStyle = hex;
    eCtx.lineWidth = w;
    cCtx.strokeStyle = hex;
    cCtx.lineWidth = w * 0.85;
    if (segmented) {
      for (let s = 0; s < 12; s++) {
        const a0 = (s / 12) * Math.PI * 2 + 0.04;
        const a1 = ((s + 1) / 12) * Math.PI * 2 - 0.05;
        eCtx.beginPath();
        eCtx.arc(cx, cy, rad, a0, a1);
        eCtx.stroke();
        cCtx.beginPath();
        cCtx.arc(cx, cy, rad, a0, a1);
        cCtx.stroke();
      }
    } else {
      eCtx.beginPath();
      eCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      eCtx.stroke();
      cCtx.beginPath();
      cCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      cCtx.stroke();
    }
    eCtx.restore();

    rCtx.strokeStyle = '#181818';
    rCtx.lineWidth = w + 10;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Subtle crimson geometric center emblem
  eCtx.save();
  eCtx.translate(cx, cy);
  eCtx.strokeStyle = 'rgba(255, 48, 56, 0.72)';
  eCtx.lineWidth = 4;
  eCtx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * 68;
    const y = Math.sin(a) * 68;
    if (i === 0) eCtx.moveTo(x, y);
    else eCtx.lineTo(x, y);
  }
  eCtx.closePath();
  eCtx.stroke();
  eCtx.restore();

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap, roughnessMap, bumpMap };
}

export function createUltronBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rand = mulberry32(4404);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5e0f15');
  g.addColorStop(0.5, '#8c1720');
  g.addColorStop(1, '#3b090d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle fabric wear
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(15, 6, 8, 0.16)' : 'rgba(200, 45, 50, 0.08)';
    ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 18, 40 + rand() * 120);
  }

  ctx.strokeStyle = 'rgba(20, 8, 10, 0.8)';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(230, 195, 190, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  drawUltronMask(ctx, w / 2, h * 0.46, 1.15, '#19080b', '#d9d0cc');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createUltronWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2029';
  ctx.fillRect(0, 0, w, h);

  // Heavy industrial horizontal structural ribs
  for (let y = 0; y < h; y += 64) {
    ctx.fillStyle = '#252c38';
    ctx.fillRect(0, y, w, 14);
    ctx.fillStyle = '#11151b';
    ctx.fillRect(0, y + 14, w, 6);
  }
  // Vertical riveted bays
  for (let x = 0; x < w; x += 64) {
    ctx.fillStyle = '#2d3544';
    ctx.fillRect(x, 0, 8, h);
    ctx.fillStyle = '#0e1117';
    ctx.fillRect(x + 8, 0, 4, h);
  }
  // Subtle recessed cool vent louvers
  for (let y = 26; y < h; y += 64) {
    for (let x = 20; x < w; x += 64) {
      ctx.fillStyle = '#12161d';
      ctx.fillRect(x, y, 36, 26);
      ctx.fillStyle = 'rgba(130, 175, 220, 0.14)';
      ctx.fillRect(x + 2, y + 4, 32, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/* ============================================================================
 * 2. COSMIC FRACTURE (TITAN) TEXTURES
 * ============================================================================ */

export function createTitanFloorTextures(maxAnisotropy: number): FloorTextureSet {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(31415);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#8b8b8b';
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Violet-tinted dark stone radial gradient
  const grad = cCtx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  grad.addColorStop(0, '#5a4e68');
  grad.addColorStop(0.4, '#3d344a');
  grad.addColorStop(0.75, '#292233');
  grad.addColorStop(1, '#18141f');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  // Cracked stone blotches & purple cosmic bounce
  for (let i = 0; i < 420; i++) {
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * (size * 0.49);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const rw = 16 + rand() * 54;
    cCtx.fillStyle =
      rand() > 0.35
        ? `rgba(74, 58, 96, ${0.08 + rand() * 0.14})`
        : `rgba(180, 128, 84, ${0.05 + rand() * 0.08})`;
    cCtx.beginPath();
    cCtx.ellipse(x, y, rw, rw * (0.4 + rand() * 0.7), rand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Concentric stone slab seams
  [148, 224, 308, 396, 466].forEach((r) => {
    cCtx.strokeStyle = 'rgba(14, 10, 20, 0.8)';
    cCtx.lineWidth = 6;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = '#202020';
    bCtx.lineWidth = 7;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  });

  // Radial ancient temple tile divisions
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    cCtx.strokeStyle = 'rgba(16, 12, 22, 0.72)';
    cCtx.lineWidth = i % 4 === 0 ? 6 : 3;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * 148, cy + Math.sin(a) * 148);
    cCtx.lineTo(cx + Math.cos(a) * 488, cy + Math.sin(a) * 488);
    cCtx.stroke();
  }

  // Radiant golden-amber concentric energy rings matching bottom-left reference
  const glowRings: Array<[number, number, string]> = [
    [452, 12, '#ffd07d'],
    [422, 5, '#f0a642'],
    [224, 8, '#ffca72'],
    [146, 5, '#ffe19e'],
  ];
  for (const [rad, w, hex] of glowRings) {
    eCtx.save();
    eCtx.shadowColor = '#ffa133';
    eCtx.shadowBlur = 24;
    eCtx.strokeStyle = hex;
    eCtx.lineWidth = w;
    eCtx.beginPath();
    eCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    eCtx.stroke();
    eCtx.restore();

    cCtx.strokeStyle = hex;
    cCtx.lineWidth = w * 0.85;
    cCtx.beginPath();
    cCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    cCtx.stroke();

    rCtx.strokeStyle = '#202020';
    rCtx.lineWidth = w + 10;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Subtle carved cracks
  for (let i = 0; i < 45; i++) {
    let x = cx + (rand() - 0.5) * 760;
    let y = cy + (rand() - 0.5) * 760;
    let dir = rand() * Math.PI * 2;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      dir += (rand() - 0.5) * 1.1;
      x += Math.cos(dir) * (12 + rand() * 24);
      y += Math.sin(dir) * (12 + rand() * 24);
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.strokeStyle = 'rgba(12, 8, 18, 0.55)';
    cCtx.lineWidth = 2;
    cCtx.stroke();
    bCtx.strokeStyle = '#181818';
    bCtx.lineWidth = 3;
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap, roughnessMap, bumpMap };
}

export function createCosmicSkyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const rand = mulberry32(8080);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#0a0714');
  g.addColorStop(0.28, '#1e1036');
  g.addColorStop(0.48, '#3f1b5e');
  g.addColorStop(0.62, '#221332');
  g.addColorStop(1.0, '#0c0814');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Vivid diagonal magenta-violet nebula cloud plume rising behind the broken orbital arch
  for (let i = 0; i < 95; i++) {
    const cx = w * (0.35 + rand() * 0.45);
    const cy = h * (0.14 + rand() * 0.4);
    const rx = 50 + rand() * 140;
    const isBright = rand() > 0.55;
    const col = isBright
      ? `rgba(218, 102, 232, ${0.09 + rand() * 0.16})`
      : `rgba(126, 48, 198, ${0.12 + rand() * 0.22})`;
    const ng = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    ng.addColorStop(0, col);
    ng.addColorStop(1, 'rgba(30, 12, 50, 0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous pinkish-white cosmic rift core right inside the broken arch sightline
  const core = ctx.createRadialGradient(w * 0.5, h * 0.41, 8, w * 0.5, h * 0.41, 165);
  core.addColorStop(0, 'rgba(255, 224, 250, 0.92)');
  core.addColorStop(0.28, 'rgba(216, 108, 240, 0.58)');
  core.addColorStop(0.7, 'rgba(116, 38, 178, 0.18)');
  core.addColorStop(1, 'rgba(40, 14, 70, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, w, h);

  // Crisp starfield across the entire cosmos
  for (let i = 0; i < 560; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.65;
    const r = 0.6 + rand() * 1.6;
    const alpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = `rgba(245, 236, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

export function createPlanetTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const rand = mulberry32(5512);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#4d3a68');
  g.addColorStop(0.45, '#2b203a');
  g.addColorStop(1, '#191124');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Swirling dusky planetary bands
  for (let y = 0; y < h; y += 6) {
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(128, 92, 162, ${0.06 + rand() * 0.14})`
        : `rgba(24, 16, 36, ${0.08 + rand() * 0.16})`;
    ctx.fillRect(0, y, w, 4 + rand() * 10);
  }

  // Impact craters across surface
  for (let i = 0; i < 65; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 4 + rand() * 20;
    ctx.fillStyle = 'rgba(20, 12, 30, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(195, 138, 224, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, r, Math.PI * 0.85, Math.PI * 1.9);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
 * 3. CASTLE DOOM COURTYARD TEXTURES
 * ============================================================================ */

export function createDoomFloorTextures(maxAnisotropy: number): FloorTextureSet {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(6661);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#6e6e6e'; // damp reflective wet stone
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const grad = cCtx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  grad.addColorStop(0, '#364440');
  grad.addColorStop(0.45, '#252f2d');
  grad.addColorStop(0.8, '#19201f');
  grad.addColorStop(1, '#101514');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  // Flagstone radial rings & block joints
  [126, 200, 278, 356, 434, 480].forEach((r) => {
    cCtx.strokeStyle = 'rgba(10, 14, 13, 0.85)';
    cCtx.lineWidth = 6;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = '#1f1f1f';
    bCtx.lineWidth = 7;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    cCtx.strokeStyle = 'rgba(10, 14, 13, 0.72)';
    cCtx.lineWidth = 4;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * 126, cy + Math.sin(a) * 126);
    cCtx.lineTo(cx + Math.cos(a) * 488, cy + Math.sin(a) * 488);
    cCtx.stroke();
  }

  // Wet damp mossy patches
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 100 + rand() * 320;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const p = rCtx.createRadialGradient(x, y, 5, x, y, 80);
    p.addColorStop(0, 'rgba(30, 30, 30, 0.65)');
    p.addColorStop(1, 'rgba(120, 120, 120, 0)');
    rCtx.fillStyle = p;
    rCtx.beginPath();
    rCtx.arc(x, y, 85, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Glowing emerald-green arcane concentric rings + etched rune glyphs
  const rings: Array<[number, number, string]> = [
    [452, 10, '#62ff96'],
    [396, 6, '#38e878'],
    [224, 8, '#5bff94'],
    [136, 5, '#8effb2'],
  ];
  for (const [rad, w, hex] of rings) {
    eCtx.save();
    eCtx.shadowColor = '#22e068';
    eCtx.shadowBlur = 24;
    eCtx.strokeStyle = hex;
    eCtx.lineWidth = w;
    eCtx.beginPath();
    eCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    eCtx.stroke();
    eCtx.restore();

    cCtx.strokeStyle = hex;
    cCtx.lineWidth = w * 0.8;
    cCtx.beginPath();
    cCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    cCtx.stroke();
  }

  // Etched arcane runes between r=396 and r=452
  eCtx.save();
  eCtx.strokeStyle = '#6bff9e';
  eCtx.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 424;
    const ry = cy + Math.sin(a) * 424;
    eCtx.save();
    eCtx.translate(rx, ry);
    eCtx.rotate(a + Math.PI / 2);
    eCtx.beginPath();
    eCtx.moveTo(-7, -10);
    eCtx.lineTo(0, 10);
    eCtx.lineTo(7, -6);
    if (i % 2 === 0) {
      eCtx.moveTo(-6, 0);
      eCtx.lineTo(6, 0);
    }
    eCtx.stroke();
    eCtx.restore();
  }
  eCtx.restore();

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap, roughnessMap, bumpMap };
}

export function createDoomBannerTexture(maxAnisotropy: number, withMask = true): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0f3622');
  g.addColorStop(0.5, '#195434');
  g.addColorStop(1, '#092114');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Ornate muted gold Latverian border trim
  ctx.strokeStyle = '#c2a656';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(20, 48, 30, 0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  if (withMask) {
    drawDoomMask(ctx, w / 2, h * 0.44, 1.38, '#d4d0ba', '#0e281b');
  } else {
    // Minor emerald arcane rune sigil for flanking side banners
    ctx.strokeStyle = '#8ef5a8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w / 2, h * 0.3);
    ctx.lineTo(w / 2, h * 0.65);
    ctx.moveTo(w * 0.35, h * 0.42);
    ctx.lineTo(w * 0.65, h * 0.42);
    ctx.moveTo(w * 0.38, h * 0.56);
    ctx.lineTo(w * 0.62, h * 0.48);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDoomSkyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const rand = mulberry32(1919);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#071411');
  g.addColorStop(0.28, '#132824');
  g.addColorStop(0.46, '#23473c');
  g.addColorStop(0.56, '#1c4034');
  g.addColorStop(0.75, '#0b1815');
  g.addColorStop(1.0, '#050b09');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Turbulent emerald-tinted storm clouds
  for (let i = 0; i < 90; i++) {
    const cx = rand() * w;
    const cy = h * (0.08 + rand() * 0.42);
    const rx = 60 + rand() * 165;
    const glow = rand() > 0.72;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(
      0,
      glow ? `rgba(74, 212, 128, ${0.08 + rand() * 0.14})` : `rgba(18, 36, 32, ${0.22 + rand() * 0.3})`,
    );
    cg.addColorStop(1, 'rgba(10, 20, 18, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

export function createGothicStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const rand = mulberry32(7272);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2e3836';
  ctx.fillRect(0, 0, w, h);

  const rowH = 32;
  for (let y = 0; y < h; y += rowH) {
    const offset = (y / rowH) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < w + 32; x += 64) {
      const shade = 38 + Math.floor(rand() * 24);
      ctx.fillStyle = `rgb(${shade}, ${shade + 7}, ${shade + 5})`;
      ctx.fillRect(x + offset + 2, y + 2, 60, rowH - 4);
    }
  }
  // Damp vertical moss streaks
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(38, 86, 56, ${0.08 + rand() * 0.16})`;
    ctx.fillRect(rand() * w, rand() * h, 6 + rand() * 16, 36 + rand() * 96);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createEmeraldFlameTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.72, 6, w * 0.5, h * 0.56, h * 0.46);
  grad.addColorStop(0, 'rgba(220, 255, 232, 0.96)');
  grad.addColorStop(0.28, 'rgba(72, 255, 134, 0.85)');
  grad.addColorStop(0.64, 'rgba(18, 175, 86, 0.42)');
  grad.addColorStop(1, 'rgba(6, 70, 32, 0)');

  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.06);
  ctx.bezierCurveTo(w * 0.84, h * 0.44, w * 0.92, h * 0.84, w * 0.5, h * 0.95);
  ctx.bezierCurveTo(w * 0.08, h * 0.84, w * 0.16, h * 0.44, w * 0.5, h * 0.06);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
