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

function drawAvengersCenterA(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeStyle: string,
  fillStyle: string,
  lineWidth: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = radius / 100;
  ctx.scale(s, s);

  // Outer broken A circle
  ctx.beginPath();
  ctx.arc(0, 0, 76, Math.PI * 0.44, Math.PI * 1.94, false);
  ctx.strokeStyle = fillStyle;
  ctx.lineWidth = 14;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 76, Math.PI * 0.44, Math.PI * 1.94, false);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  // Sharp Avengers A body
  ctx.beginPath();
  ctx.moveTo(10, -88);
  ctx.lineTo(34, -88);
  ctx.lineTo(34, 48);
  ctx.lineTo(12, 48);
  ctx.lineTo(12, -26);
  ctx.lineTo(-36, 86);
  ctx.lineTo(-64, 86);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.stroke();

  // Arrow crossbar
  ctx.beginPath();
  ctx.moveTo(-14, 16);
  ctx.lineTo(34, 16);
  ctx.lineTo(54, 34);
  ctx.lineTo(34, 52);
  ctx.lineTo(-14, 52);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.stroke();

  // Detached lower-right tip chevron
  ctx.beginPath();
  ctx.moveTo(12, 58);
  ctx.lineTo(42, 58);
  ctx.lineTo(12, 86);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export interface UltronLabFloorTextures {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createUltronLabFloorTextures(maxAnisotropy: number): UltronLabFloorTextures {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(2015);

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
  rCtx.fillStyle = '#4c4c4c'; // brushed glossy steel catching pod glow!
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Dark gunmetal radial sheen
  const bg = cCtx.createRadialGradient(cx, cy, 24, cx, cy, size * 0.52);
  bg.addColorStop(0, '#464b54');
  bg.addColorStop(0.32, '#343a44');
  bg.addColorStop(0.68, '#232830');
  bg.addColorStop(1, '#12151a');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, size, size);

  // Brushed concentric steel micro-streaks
  for (let i = 0; i < 240; i++) {
    const r = 36 + rand() * 455;
    cCtx.strokeStyle = rand() > 0.5 ? 'rgba(130, 145, 165, 0.08)' : 'rgba(10, 12, 16, 0.14)';
    cCtx.lineWidth = 1.5 + rand() * 3.5;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, rand() * Math.PI * 2, rand() * Math.PI * 2 + 1.2);
    cCtx.stroke();
  }

  // Heavy radial mechanical floor seams + rivets
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r0 = i % 2 === 0 ? 155 : 226;
    cCtx.strokeStyle = '#090b0f';
    cCtx.lineWidth = i % 2 === 0 ? 5 : 3;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    cCtx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    cCtx.stroke();

    bCtx.strokeStyle = '#1f1f1f';
    bCtx.lineWidth = i % 2 === 0 ? 6 : 3.5;
    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    bCtx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    bCtx.stroke();

    // Small steel rivet dots along seams
    for (let rr = r0 + 28; rr < 470; rr += 46) {
      const rx = cx + Math.cos(a + 0.025) * rr;
      const ry = cy + Math.sin(a + 0.025) * rr;
      cCtx.fillStyle = '#5c6573';
      cCtx.beginPath();
      cCtx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  // Subtle industrial caution chevron arc band near outer rim (exact reference detail!)
  cCtx.save();
  cCtx.beginPath();
  cCtx.arc(cx, cy, 488, 0, Math.PI * 2);
  cCtx.strokeStyle = '#141518';
  cCtx.lineWidth = 18;
  cCtx.stroke();
  for (let i = 0; i < 64; i++) {
    const a0 = (i / 64) * Math.PI * 2;
    const a1 = a0 + 0.045;
    cCtx.beginPath();
    cCtx.arc(cx, cy, 488, a0, a1);
    cCtx.strokeStyle = i % 2 === 0 ? 'rgba(205, 148, 38, 0.55)' : 'rgba(22, 22, 26, 0.9)';
    cCtx.lineWidth = 12;
    cCtx.stroke();
  }
  cCtx.restore();

  // Concentric recessed dark grooves
  [168, 220, 326, 392, 466].forEach((r) => {
    cCtx.strokeStyle = '#090b0e';
    cCtx.lineWidth = 7;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = '#1d1d1d';
    bCtx.lineWidth = 8;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  });

  // Glowing crimson concentric energy rings
  const ringDefs: Array<[number, number, string, boolean]> = [
    [452, 16, '#ff3540', true],
    [418, 5, '#e82530', false],
    [326, 6, '#ff454f', true],
    [172, 12, '#ff2f3c', false],
    [152, 5, '#ff737a', false],
  ];
  for (const [rad, w, hex, seg] of ringDefs) {
    eCtx.save();
    eCtx.shadowColor = '#ff1c24';
    eCtx.shadowBlur = 24;
    eCtx.strokeStyle = hex;
    eCtx.lineWidth = w;
    cCtx.strokeStyle = hex;
    cCtx.lineWidth = w * 0.85;
    if (seg) {
      for (let s = 0; s < 16; s++) {
        const a0 = (s / 16) * Math.PI * 2 + 0.03;
        const a1 = ((s + 1) / 16) * Math.PI * 2 - 0.04;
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

  // Iconic GLOWING RED AVENGERS "A" EMBLEM dead center!
  eCtx.save();
  eCtx.shadowColor = '#ff1a28';
  eCtx.shadowBlur = 28;
  drawAvengersCenterA(eCtx, cx, cy, 118, '#ff757c', '#ff2e3a', 4);
  eCtx.restore();
  drawAvengersCenterA(cCtx, cx, cy, 118, '#ff8e94', '#e02834', 4);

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

/**
 * Bold crisp Ultron skull banner directly echoing image_57347ff2.png
 */
export function createUltronLabBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rand = mulberry32(8882);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#6e1015');
  g.addColorStop(0.45, '#9d1920');
  g.addColorStop(1, '#4d0a0f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle fabric creases & weave
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(18, 6, 8, 0.14)' : 'rgba(220, 48, 52, 0.08)';
    ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 14, 50 + rand() * 140);
  }

  // Twin darker border stripes
  ctx.strokeStyle = 'rgba(28, 6, 8, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 10, w - 28, h - 20);
  ctx.strokeStyle = 'rgba(240, 210, 200, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 20, w - 48, h - 40);

  // Bold stark off-white Ultron skull with thick black outline
  ctx.save();
  ctx.translate(w / 2, h * 0.46);
  ctx.scale(1.28, 1.28);
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(44, -44);
  ctx.lineTo(46, 12);
  ctx.lineTo(24, 56);
  ctx.lineTo(0, 68);
  ctx.lineTo(-24, 56);
  ctx.lineTo(-46, 12);
  ctx.lineTo(-44, -44);
  ctx.closePath();
  ctx.fillStyle = '#e5dfd8';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#12080a';
  ctx.stroke();

  // Sharp angry eyes
  ctx.fillStyle = '#12080a';
  ctx.beginPath();
  ctx.moveTo(-34, -14);
  ctx.lineTo(-8, -4);
  ctx.lineTo(-14, 8);
  ctx.lineTo(-32, 0);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(34, -14);
  ctx.lineTo(8, -4);
  ctx.lineTo(14, 8);
  ctx.lineTo(32, 0);
  ctx.closePath();
  ctx.fill();

  // Hollow roaring maw
  ctx.beginPath();
  ctx.moveTo(-16, 18);
  ctx.lineTo(0, 12);
  ctx.lineTo(16, 18);
  ctx.lineTo(14, 48);
  ctx.lineTo(0, 56);
  ctx.lineTo(-14, 48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * High-tech holographic diagnostic screen texture (blue or amber-red theme!)
 */
export function createHoloScreenTexture(
  theme: 'cyan' | 'amber',
  seed: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const accent = theme === 'cyan' ? '#58c9ff' : '#ff8c42';
  const dim = theme === 'cyan' ? 'rgba(88, 201, 255, 0.25)' : 'rgba(255, 140, 66, 0.28)';

  ctx.fillStyle = theme === 'cyan' ? '#091522' : '#1c0f0e';
  ctx.fillRect(0, 0, w, h);

  // Fine grid background
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Top header bar
  ctx.fillStyle = dim;
  ctx.fillRect(20, 20, w - 40, 28);
  ctx.fillStyle = accent;
  ctx.fillRect(28, 29, 120, 10);
  ctx.fillRect(w - 92, 29, 54, 10);

  // Left circular schematic radar dial
  const dx = 135;
  const dy = 175;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(dx, dy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dx, dy, 48, 0.4, Math.PI * 1.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dx, dy, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(dx - 88, dy);
  ctx.lineTo(dx + 88, dy);
  ctx.moveTo(dx, dy - 88);
  ctx.lineTo(dx, dy + 88);
  ctx.stroke();

  // Right data bars & waveform readout
  for (let i = 0; i < 9; i++) {
    const bw = 45 + rand() * 160;
    ctx.fillStyle = i % 3 === 0 ? accent : dim;
    ctx.fillRect(245, 76 + i * 22, bw, 10);
  }

  // Bottom horizontal signal graph
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 245; x <= 472; x += 12) {
    const y = 278 + Math.sin(x * 0.08 + seed) * 14 + (rand() - 0.5) * 6;
    if (x === 245) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#d48d24';
  for (let x = -h; x < w + h; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + 24, h);
    ctx.lineTo(x + 24 + h, 0);
    ctx.lineTo(x + h, 0);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDetailedUltronWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const rand = mulberry32(9912);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1a1e26';
  ctx.fillRect(0, 0, w, h);

  // Heavy layered bunker armor panels
  for (let y = 0; y < h; y += 64) {
    ctx.fillStyle = '#252b36';
    ctx.fillRect(0, y, w, 12);
    ctx.fillStyle = '#0d1015';
    ctx.fillRect(0, y + 12, w, 6);
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = '#2b3240';
      ctx.fillRect(x, y, 8, 64);
      ctx.fillStyle = '#11141a';
      ctx.fillRect(x + 14, y + 24, 42, 30);
      // Horizontal vent slits
      for (let vy = 28; vy < 52; vy += 6) {
        ctx.fillStyle = 'rgba(200, 120, 95, 0.08)';
        ctx.fillRect(x + 18, y + vy, 34, 2);
      }
      if (rand() > 0.72) {
        ctx.fillStyle = 'rgba(255, 65, 55, 0.45)';
        ctx.fillRect(x + 22, y + 20, 10, 3);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Soft swirling floor cryo-mist texture
 */
export function createCryoMistTexture(): THREE.CanvasTexture {
  const size = 256;
  const rand = mulberry32(3031);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  for (let i = 0; i < 16; i++) {
    const x = 64 + rand() * 128;
    const y = 76 + rand() * 104;
    const r = 45 + rand() * 55;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(180, 198, 224, 0.16)');
    g.addColorStop(0.55, 'rgba(130, 148, 178, 0.08)');
    g.addColorStop(1, 'rgba(80, 95, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
