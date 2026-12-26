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

function drawAvengersEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fillStyle: string | CanvasGradient,
  strokeStyle: string,
  lineWidth: number,
  withRing = true,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = radius / 100;
  ctx.scale(s, s);

  if (withRing) {
    ctx.beginPath();
    ctx.arc(0, 0, 74, Math.PI * 0.44, Math.PI * 1.94, false);
    ctx.lineWidth = 13;
    ctx.strokeStyle = fillStyle;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 74, Math.PI * 0.44, Math.PI * 1.94, false);
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    ctx.stroke();
  }

  // Stylized A shape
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

  // Horizontal arrow crossbar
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

  // Detached lower-right chevron slice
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

export interface ArenaFloorTextures {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createArenaFloorTextures(maxAnisotropy: number): ArenaFloorTextures {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(4217);

  // Albedo canvas
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  // Emissive canvas
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const eCtx = emissiveCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Roughness canvas (darker = shinier, lighter = rougher)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#b0b0b0';
  rCtx.fillRect(0, 0, size, size);

  // Bump canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Base weathered steel-concrete radial gradient
  const baseGrad = cCtx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  baseGrad.addColorStop(0, '#5a5c60');
  baseGrad.addColorStop(0.32, '#47494e');
  baseGrad.addColorStop(0.68, '#36373b');
  baseGrad.addColorStop(1, '#252427');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  // Subtle concrete/metal panel grain & blotches
  for (let i = 0; i < 650; i++) {
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * (size * 0.49);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const w = 12 + rand() * 58;
    const h = 8 + rand() * 44;
    const shade = 45 + Math.floor(rand() * 45);
    cCtx.fillStyle = `rgba(${shade}, ${shade - 1}, ${shade + 2}, ${0.04 + rand() * 0.08})`;
    cCtx.beginPath();
    cCtx.ellipse(x, y, w, h, rand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();

    const rShade = Math.floor(110 + rand() * 95);
    rCtx.fillStyle = `rgba(${rShade}, ${rShade}, ${rShade}, 0.16)`;
    rCtx.beginPath();
    rCtx.ellipse(x, y, w * 0.9, h * 0.9, rand() * Math.PI, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Wet/polished sunset sheen patches reflecting amber light
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 110 + rand() * 290;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const g = rCtx.createRadialGradient(x, y, 5, x, y, 70 + rand() * 60);
    g.addColorStop(0, 'rgba(38, 38, 38, 0.55)');
    g.addColorStop(1, 'rgba(150, 150, 150, 0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(x, y, 130, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Radial panel seams (12 major, 24 outer sub-seams)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 2 === 0 ? 156 : 292;
    const outer = 486;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    cCtx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    cCtx.strokeStyle = i % 2 === 0 ? 'rgba(14, 15, 18, 0.85)' : 'rgba(20, 21, 24, 0.55)';
    cCtx.lineWidth = i % 2 === 0 ? 4 : 2.5;
    cCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    bCtx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    bCtx.strokeStyle = '#262626';
    bCtx.lineWidth = i % 2 === 0 ? 5 : 3;
    bCtx.stroke();
  }

  // Concentric structural dark grooves
  const darkGrooves = [165, 224, 294, 388, 438, 474];
  darkGrooves.forEach((r, idx) => {
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.strokeStyle = 'rgba(16, 16, 20, 0.8)';
    cCtx.lineWidth = idx === 2 || idx === 4 ? 7 : 4;
    cCtx.stroke();

    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.strokeStyle = '#222222';
    bCtx.lineWidth = idx === 2 || idx === 4 ? 8 : 5;
    bCtx.stroke();
  });

  // Cracks and battle scars across concrete plates
  for (let i = 0; i < 42; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 110 + rand() * 350;
    let x = cx + Math.cos(a) * rad;
    let y = cy + Math.sin(a) * rad;
    let dir = rand() * Math.PI * 2;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    const segs = 3 + Math.floor(rand() * 5);
    for (let s = 0; s < segs; s++) {
      dir += (rand() - 0.5) * 1.1;
      const len = 10 + rand() * 28;
      x += Math.cos(dir) * len;
      y += Math.sin(dir) * len;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.strokeStyle = `rgba(18, 16, 15, ${0.35 + rand() * 0.4})`;
    cCtx.lineWidth = 1.2 + rand() * 2;
    cCtx.stroke();
    bCtx.strokeStyle = '#1d1d1d';
    bCtx.lineWidth = 2.5;
    bCtx.stroke();
  }

  // Subtle warm golden recessed ring ambient spill on albedo
  const spillRings: Array<[number, number, number]> = [
    [454, 44, 0.24],
    [416, 30, 0.16],
    [224, 34, 0.18],
    [156, 26, 0.2],
  ];
  for (const [rad, width, alpha] of spillRings) {
    const g = cCtx.createRadialGradient(cx, cy, rad - width, cx, cy, rad + width);
    g.addColorStop(0, 'rgba(255, 178, 72, 0)');
    g.addColorStop(0.5, `rgba(255, 186, 88, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 178, 72, 0)');
    cCtx.strokeStyle = g;
    cCtx.lineWidth = width * 2;
    cCtx.beginPath();
    cCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    cCtx.stroke();
  }

  // Bright golden glowing concentric rings (emissive + crisp albedo)
  const glowRings: Array<[number, number, string]> = [
    [456, 10, '#ffcb74'],
    [420, 6, '#f6a742'],
    [224, 8, '#ffca72'],
    [156, 6, '#ffdc96'],
  ];
  for (const [rad, w, hex] of glowRings) {
    eCtx.save();
    eCtx.shadowColor = '#ff9824';
    eCtx.shadowBlur = 22;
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

    rCtx.strokeStyle = '#1f1f1f';
    rCtx.lineWidth = w + 6;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Segmented arc ticks around outer-middle ring for mechanical precision
  for (let i = 0; i < 48; i++) {
    if (i % 4 === 0) continue;
    const a = (i / 48) * Math.PI * 2;
    const r0 = 426;
    const r1 = 446;
    eCtx.beginPath();
    eCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    eCtx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    eCtx.strokeStyle = i % 2 === 0 ? 'rgba(255, 198, 108, 0.72)' : 'rgba(240, 146, 52, 0.38)';
    eCtx.lineWidth = i % 2 === 0 ? 3 : 2;
    eCtx.stroke();
  }

  // Brushed central steel medallion behind the "A"
  const centerDisc = cCtx.createRadialGradient(cx, cy, 10, cx, cy, 146);
  centerDisc.addColorStop(0, '#6a6864');
  centerDisc.addColorStop(0.7, '#4c4b4e');
  centerDisc.addColorStop(1, '#313236');
  cCtx.fillStyle = centerDisc;
  cCtx.beginPath();
  cCtx.arc(cx, cy, 148, 0, Math.PI * 2);
  cCtx.fill();

  // Sharp beveled metallic-white/gold Avengers "A" emblem inlaid flat in center
  drawAvengersEmblem(cCtx, cx, cy, 134, '#e7e1d4', '#1d1c1e', 5, true);
  drawAvengersEmblem(eCtx, cx, cy, 134, 'rgba(255, 224, 168, 0.55)', 'rgba(255, 190, 96, 0.15)', 3, true);

  // Subtle metallic highlight border around central A
  bCtx.fillStyle = '#d4d4d4';
  drawAvengersEmblem(bCtx, cx, cy, 134, '#d4d4d4', '#1a1a1a', 5, true);

  // Warm rim glow ring framing outer center medallion
  eCtx.beginPath();
  eCtx.arc(cx, cy, 149, 0, Math.PI * 2);
  eCtx.strokeStyle = '#ffdf9e';
  eCtx.lineWidth = 4;
  eCtx.stroke();

  // Subtle dust/scorch drift over top of edges (keeps center crisp)
  for (let i = 0; i < 120; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 360 + rand() * 145;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, 28 + rand() * 35);
    g.addColorStop(0, 'rgba(22, 18, 16, 0.42)');
    g.addColorStop(1, 'rgba(22, 18, 16, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, 60, 0, Math.PI * 2);
    cCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap, roughnessMap, bumpMap };
}

export interface ConcreteTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createConcreteTextures(maxAnisotropy: number, seed = 99): ConcreteTextures {
  const size = 512;
  const rand = mulberry32(seed);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#4e4b4c';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle weathered concrete mottling
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 38;
    const v = 42 + Math.floor(rand() * 58);
    cCtx.fillStyle = `rgba(${v + 4}, ${v}, ${v - 2}, ${0.12 + rand() * 0.14})`;
    cCtx.beginPath();
    cCtx.ellipse(x, y, r, r * (0.5 + rand() * 0.8), rand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();

    const bv = 70 + Math.floor(rand() * 110);
    bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.18)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Structural panel horizontal formwork seams
  for (let y = 64; y < size; y += 128) {
    cCtx.fillStyle = 'rgba(20, 18, 18, 0.45)';
    cCtx.fillRect(0, y, size, 3);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, y, size, 4);
  }

  // Sharp battle cracks
  for (let i = 0; i < 18; i++) {
    let x = rand() * size;
    let y = rand() * size;
    let ang = rand() * Math.PI * 2;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      ang += (rand() - 0.5) * 1.1;
      x += Math.cos(ang) * (12 + rand() * 26);
      y += Math.sin(ang) * (12 + rand() * 26);
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.strokeStyle = 'rgba(15, 14, 15, 0.65)';
    cCtx.lineWidth = 2;
    cCtx.stroke();
    bCtx.strokeStyle = '#181818';
    bCtx.lineWidth = 3;
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rand = mulberry32(771);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep crimson weathered cloth gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#5a161a');
  grad.addColorStop(0.5, '#7c1f22');
  grad.addColorStop(1, '#3e0e11');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle fabric streaks & soot
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle =
      rand() > 0.5 ? `rgba(18, 12, 12, ${0.08 + rand() * 0.14})` : `rgba(160, 48, 42, ${0.04 + rand() * 0.08})`;
    ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 24, 30 + rand() * 140);
  }

  // Dark weathered trim border
  ctx.strokeStyle = 'rgba(20, 14, 15, 0.8)';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(218, 198, 165, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Crisp off-white Avengers A insignia centered
  drawAvengersEmblem(ctx, w / 2, h * 0.48, 86, '#efe7d8', '#2a1214', 4, true);

  // Cut slightly tattered notch at bottom center for alpha silhouette
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBuildingFacadeTexture(maxAnisotropy: number, seed: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#38383f';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical sunset haze gradient on building body
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#444650');
  bg.addColorStop(0.65, '#353136');
  bg.addColorStop(1, '#2a2220');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Floor slab ledges
  const rows = 14;
  const cols = 6;
  const cellW = (w - 28) / cols;
  const cellH = (h - 32) / rows;
  for (let r = 0; r < rows; r++) {
    const y = 16 + r * cellH;
    ctx.fillStyle = 'rgba(20, 20, 24, 0.55)';
    ctx.fillRect(0, y + cellH - 6, w, 4);
    for (let c = 0; c < cols; c++) {
      const x = 14 + c * cellW;
      const broken = rand();
      if (broken < 0.25) {
        // blown out window cavity with occasional warm fire bounce
        ctx.fillStyle = rand() < 0.14 ? '#9e5d2c' : '#14151a';
      } else if (broken < 0.85) {
        ctx.fillStyle = '#1f232c';
      } else {
        // warm sunset reflection in intact window pane
        ctx.fillStyle = '#9a714a';
      }
      ctx.fillRect(x + 4, y + 4, cellW - 8, cellH - 12);
    }
  }

  // Dark smoke soot rising from blown windows
  for (let i = 0; i < 12; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 40 + rand() * 45);
    g.addColorStop(0, 'rgba(12, 10, 12, 0.6)');
    g.addColorStop(1, 'rgba(12, 10, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 80, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSunsetSkyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const rand = mulberry32(2026);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base moody slate-to-amber vertical sunset gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0.0, '#222b3e');
  skyGrad.addColorStop(0.24, '#3d4759');
  skyGrad.addColorStop(0.39, '#7a6f75');
  skyGrad.addColorStop(0.47, '#d99a64');
  skyGrad.addColorStop(0.52, '#f5ba70');
  skyGrad.addColorStop(0.57, '#8d5b3e');
  skyGrad.addColorStop(0.7, '#342c2d');
  skyGrad.addColorStop(1.0, '#18161a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Bright sunset glow disk placed behind the right-side skyline (u ~ 0.68 matches looking toward -Z right)
  const sunX = w * 0.715;
  const sunY = h * 0.468;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
  sunGlow.addColorStop(0.0, 'rgba(255, 248, 224, 0.98)');
  sunGlow.addColorStop(0.14, 'rgba(255, 210, 128, 0.92)');
  sunGlow.addColorStop(0.4, 'rgba(245, 146, 72, 0.5)');
  sunGlow.addColorStop(0.78, 'rgba(180, 96, 62, 0.14)');
  sunGlow.addColorStop(1.0, 'rgba(120, 72, 58, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Billowing sunlit sunset cloud decks across upper/mid sky
  for (let i = 0; i < 85; i++) {
    const cx = rand() * w;
    const cy = h * (0.12 + rand() * 0.36);
    const rx = 55 + rand() * 145;
    const ry = 10 + rand() * 28;
    const distToSun = Math.abs(cx - sunX) / w;
    const nearSun = Math.max(0, 1 - distToSun * 3.1);

    const r = Math.floor(84 + nearSun * 165);
    const g = Math.floor(78 + nearSun * 116);
    const b = Math.floor(92 + nearSun * 46);
    const cloudGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cloudGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.22 + rand() * 0.28})`);
    cloudGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dark upper-edge cloud undersides for dramatic contrast
  for (let i = 0; i < 36; i++) {
    const cx = rand() * w;
    const cy = h * (0.06 + rand() * 0.24);
    const rx = 70 + rand() * 160;
    const ry = 14 + rand() * 24;
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, rx);
    grad.addColorStop(0, 'rgba(32, 37, 52, 0.34)');
    grad.addColorStop(1, 'rgba(32, 37, 52, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

export function createSoftGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.38, midRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createFlameTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.72, 6, w * 0.5, h * 0.58, h * 0.44);
  grad.addColorStop(0, 'rgba(255, 250, 200, 0.96)');
  grad.addColorStop(0.28, 'rgba(255, 168, 48, 0.85)');
  grad.addColorStop(0.62, 'rgba(220, 68, 16, 0.42)');
  grad.addColorStop(1, 'rgba(120, 20, 5, 0)');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.08);
  ctx.bezierCurveTo(w * 0.82, h * 0.42, w * 0.92, h * 0.84, w * 0.5, h * 0.95);
  ctx.bezierCurveTo(w * 0.08, h * 0.84, w * 0.18, h * 0.42, w * 0.5, h * 0.08);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
