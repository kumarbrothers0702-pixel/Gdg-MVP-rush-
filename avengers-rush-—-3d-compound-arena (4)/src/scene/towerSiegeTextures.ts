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
  fillStyle: string,
  strokeStyle: string,
  lineWidth: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = radius / 100;
  ctx.scale(s, s);

  // Outer broken A circle
  ctx.beginPath();
  ctx.arc(0, 0, 74, Math.PI * 0.44, Math.PI * 1.94, false);
  ctx.strokeStyle = fillStyle;
  ctx.lineWidth = 14;
  ctx.stroke();

  if (lineWidth > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 74, Math.PI * 0.44, Math.PI * 1.94, false);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  // Stylized slanted A
  ctx.beginPath();
  ctx.moveTo(10, -90);
  ctx.lineTo(35, -90);
  ctx.lineTo(35, 50);
  ctx.lineTo(12, 50);
  ctx.lineTo(12, -26);
  ctx.lineTo(-37, 86);
  ctx.lineTo(-65, 86);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    ctx.stroke();
  }

  // Arrow crossbar
  ctx.beginPath();
  ctx.moveTo(-14, 15);
  ctx.lineTo(35, 15);
  ctx.lineTo(56, 33);
  ctx.lineTo(35, 51);
  ctx.lineTo(-14, 51);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (lineWidth > 0) ctx.stroke();

  // Detached lower-right arrow chevron
  ctx.beginPath();
  ctx.moveTo(12, 58);
  ctx.lineTo(44, 58);
  ctx.lineTo(12, 88);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (lineWidth > 0) ctx.stroke();

  ctx.restore();
}

export interface SiegePadTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * Battle-worn glossy circular Avengers "A" helipad with glowing segmented blue ring,
 * outer radial steel vent trench grating, scorches, and slick sunset/fire puddles.
 */
export function createSiegePadTextures(maxAnisotropy: number): SiegePadTextureSet {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(9021);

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
  rCtx.fillStyle = '#5a5a5a';
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Dark gunmetal radial base
  const bg = cCtx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.52);
  bg.addColorStop(0, '#3a424d');
  bg.addColorStop(0.38, '#282d35');
  bg.addColorStop(0.72, '#1d2128');
  bg.addColorStop(1, '#12151a');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, size, size);

  // Slick wet puddles & soot variation for catching golden sunset & blue ring reflections
  for (let i = 0; i < 60; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 26 + rand() * 88;
    const isWet = rand() > 0.4;
    const grad = rCtx.createRadialGradient(px, py, 0, px, py, pr);
    if (isWet) {
      grad.addColorStop(0, 'rgba(20,20,20,0.68)');
      grad.addColorStop(1, 'rgba(20,20,20,0)');
    } else {
      grad.addColorStop(0, 'rgba(185,185,185,0.48)');
      grad.addColorStop(1, 'rgba(185,185,185,0)');
    }
    rCtx.fillStyle = grad;
    rCtx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  }

  // Battle scorch & dust smudges
  for (let i = 0; i < 45; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = 110 + rand() * 390;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    const pr = 18 + rand() * 64;
    const sg = cCtx.createRadialGradient(px, py, 0, px, py, pr);
    sg.addColorStop(0, rand() > 0.35 ? 'rgba(10,12,15,0.42)' : 'rgba(110,82,58,0.18)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = sg;
    cCtx.beginPath();
    cCtx.arc(px, py, pr, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Outer radial slotted steel grate trench (r = 398..484)
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * 408;
    const y1 = cy + Math.sin(a) * 408;
    const x2 = cx + Math.cos(a) * 482;
    const y2 = cy + Math.sin(a) * 482;
    cCtx.strokeStyle = i % 2 === 0 ? '#090b0f' : '#313742';
    cCtx.lineWidth = i % 2 === 0 ? 7 : 3;
    cCtx.beginPath();
    cCtx.moveTo(x1, y1);
    cCtx.lineTo(x2, y2);
    cCtx.stroke();

    bCtx.strokeStyle = i % 2 === 0 ? '#202020' : '#a8a8a8';
    bCtx.lineWidth = i % 2 === 0 ? 8 : 3;
    bCtx.beginPath();
    bCtx.moveTo(x1, y1);
    bCtx.lineTo(x2, y2);
    bCtx.stroke();
  }

  // Inner concentric structural plate grooves
  [185, 290, 326, 378, 404, 488].forEach((r) => {
    cCtx.strokeStyle = '#0c0f14';
    cCtx.lineWidth = r === 378 || r === 404 ? 10 : 5;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.strokeStyle = '#181818';
    bCtx.lineWidth = 7;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  });

  // Radial panel seams (16 segments)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    cCtx.strokeStyle = '#0e1117';
    cCtx.lineWidth = i % 4 === 0 ? 6 : 3;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185);
    cCtx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    cCtx.stroke();

    bCtx.strokeStyle = '#252525';
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185);
    bCtx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    bCtx.stroke();

    // Small steel rivet highlights beside seams
    for (const rr of [215, 265, 392]) {
      const ra = a + 0.035;
      cCtx.fillStyle = '#5c6674';
      cCtx.beginPath();
      cCtx.arc(cx + Math.cos(ra) * rr, cy + Math.sin(ra) * rr, 2.8, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  // Iconic SEGMENTED GLOWING ELECTRIC-BLUE RING (r = 344..364)
  const segments = 12;
  for (let i = 0; i < segments; i++) {
    const start = (i / segments) * Math.PI * 2 + 0.045;
    const end = ((i + 1) / segments) * Math.PI * 2 - 0.045;

    eCtx.save();
    eCtx.shadowColor = '#1e8cff';
    eCtx.shadowBlur = 24;
    eCtx.strokeStyle = '#3cb4ff';
    eCtx.lineWidth = 22;
    eCtx.beginPath();
    eCtx.arc(cx, cy, 353, start, end);
    eCtx.stroke();

    eCtx.strokeStyle = '#b8ebff';
    eCtx.lineWidth = 7;
    eCtx.beginPath();
    eCtx.arc(cx, cy, 353, start, end);
    eCtx.stroke();
    eCtx.restore();

    cCtx.strokeStyle = '#32a8ff';
    cCtx.lineWidth = 22;
    cCtx.beginPath();
    cCtx.arc(cx, cy, 353, start, end);
    cCtx.stroke();

    cCtx.strokeStyle = '#b8edff';
    cCtx.lineWidth = 7;
    cCtx.beginPath();
    cCtx.arc(cx, cy, 353, start, end);
    cCtx.stroke();

    // Smooth glossy blue glass casing
    rCtx.strokeStyle = '#181818';
    rCtx.lineWidth = 26;
    rCtx.beginPath();
    rCtx.arc(cx, cy, 353, start, end);
    rCtx.stroke();
  }

  // Thin secondary outer electric-blue accent ticks
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.16;
    eCtx.strokeStyle = '#1f9aff';
    eCtx.lineWidth = 5;
    eCtx.beginPath();
    eCtx.arc(cx, cy, 391, a, a + 0.34);
    eCtx.stroke();

    cCtx.strokeStyle = '#2ca0ff';
    cCtx.lineWidth = 5;
    cCtx.beginPath();
    cCtx.arc(cx, cy, 391, a, a + 0.34);
    cCtx.stroke();
  }

  // Crisp bright WHITE/SILVER metallic Avengers "A" emblem right at the center!
  cCtx.save();
  // Subtle dark engraved drop border around the white A
  drawAvengersEmblem(cCtx, cx, cy, 178, '#0c0f15', '#0c0f15', 14);
  // Bright brushed-silver white emblem
  drawAvengersEmblem(cCtx, cx, cy, 168, '#d4dde8', '#8d9aab', 3);
  cCtx.restore();

  // Slight luminous blue-white edge sheen on the white A
  drawAvengersEmblem(eCtx, cx, cy, 168, 'rgba(130, 175, 220, 0.25)', 'rgba(100, 160, 230, 0.35)', 2);

  // Scratches across the white A for authentic battle wear
  for (let i = 0; i < 36; i++) {
    const x1 = cx + (rand() - 0.5) * 320;
    const y1 = cy + (rand() - 0.5) * 320;
    const ang = rand() * Math.PI * 2;
    const len = 10 + rand() * 36;
    cCtx.strokeStyle = rand() > 0.5 ? 'rgba(20,24,30,0.28)' : 'rgba(220,232,245,0.2)';
    cCtx.lineWidth = 1.2 + rand() * 1.4;
    cCtx.beginPath();
    cCtx.moveTo(x1, y1);
    cCtx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    cCtx.stroke();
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

/**
 * Wet scorched concrete & riveted steel plaza floor surrounding the main battle pad
 */
export function createSiegeOuterPlazaTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = mulberry32(4173);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#25262b';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#707070';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Tiled concrete & dark steel slabs
  const cell = 128;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const shade = 30 + Math.floor(rand() * 18);
      cCtx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 5})`;
      cCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

      cCtx.strokeStyle = '#111317';
      cCtx.lineWidth = 4;
      cCtx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
      bCtx.strokeStyle = '#202020';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
    }
  }

  // Wet puddles catching sunset reflections
  for (let i = 0; i < 28; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 22 + rand() * 58;
    const g = rCtx.createRadialGradient(px, py, 0, px, py, pr);
    g.addColorStop(0, 'rgba(18,18,18,0.8)');
    g.addColorStop(1, 'rgba(18,18,18,0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(px, py, pr, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fracture cracks
  for (let i = 0; i < 24; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.strokeStyle = 'rgba(10,11,14,0.75)';
    bCtx.strokeStyle = 'rgba(20,20,20,0.8)';
    cCtx.lineWidth = 1.6;
    bCtx.lineWidth = 2.0;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 42;
      y += (rand() - 0.5) * 42;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 9);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 9);
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 9);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap, bumpMap };
}

/**
 * Avengers Tower curved curtain wall: warm amber-gold lit upper offices + cool reflective dark steel mullions
 */
export function createTowerFacadeTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 1024;
  const rand = mulberry32(2012);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const bg = cCtx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#141923');
  bg.addColorStop(0.6, '#1a202c');
  bg.addColorStop(1, '#10141c');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, w, h);

  const cols = 10;
  const rows = 26;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cw + 4;
      const py = r * rh + 5;
      const pw = cw - 8;
      const ph = rh - 10;

      // Upper & mid-left warm golden office glow behind the Gold "A" logo
      const inWarmZone = r >= 1 && r <= 15 && c >= 1 && c <= 7;
      const litChance = inWarmZone ? 0.56 : 0.16;
      const roll = rand();
      if (roll < litChance) {
        const bright = 0.55 + rand() * 0.45;
        const fill = inWarmZone
          ? `rgb(${Math.round(235 * bright)}, ${Math.round(168 * bright)}, ${Math.round(80 * bright)})`
          : `rgb(${Math.round(115 * bright)}, ${Math.round(170 * bright)}, ${Math.round(220 * bright)})`;
        cCtx.fillStyle = fill;
        cCtx.fillRect(px, py, pw, ph);

        eCtx.fillStyle = fill;
        eCtx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
      } else {
        // Reflective cool steel sunset glass pane
        const g = cCtx.createLinearGradient(px, py, px + pw, py + ph);
        g.addColorStop(0, '#2a3748');
        g.addColorStop(0.5, '#19222e');
        g.addColorStop(1, '#3d3336');
        cCtx.fillStyle = g;
        cCtx.fillRect(px, py, pw, ph);
      }
    }
  }

  // Heavy horizontal floor spandrels & vertical steel mullions
  for (let r = 0; r <= rows; r++) {
    cCtx.fillStyle = r % 5 === 0 ? '#2f3542' : '#12161f';
    cCtx.fillRect(0, r * rh - 3, w, r % 5 === 0 ? 10 : 6);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, r * rh - 3, w, r % 5 === 0 ? 10 : 6);
  }
  for (let c = 0; c <= cols; c++) {
    cCtx.fillStyle = '#1b202b';
    cCtx.fillRect(c * cw - 2.5, 0, 5, h);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(c * cw - 2.5, 0, 5, h);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap };
}

/**
 * Glowing electric-blue glass lobby entrance tucked under Avengers Tower's cantilevered canopy
 */
export function createTowerLobbyTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;

  const bg = cCtx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a3a66');
  bg.addColorStop(0.28, '#1775c4');
  bg.addColorStop(0.6, '#0c2c4d');
  bg.addColorStop(1, '#081829');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Glowing cyan lobby transom sign bar at top
  const bar = cCtx.createLinearGradient(20, 0, w - 20, 0);
  bar.addColorStop(0, '#0a65b8');
  bar.addColorStop(0.5, '#6ce0ff');
  bar.addColorStop(1, '#0a65b8');
  cCtx.fillStyle = bar;
  cCtx.fillRect(16, 18, w - 32, 30);
  eCtx.fillStyle = bar;
  eCtx.fillRect(16, 18, w - 32, 30);

  // Bright cyan interior glass panes
  for (let i = 0; i < 6; i++) {
    const px = 22 + i * 79;
    const g = cCtx.createLinearGradient(px, 64, px, h - 10);
    g.addColorStop(0, '#58c8ff');
    g.addColorStop(0.35, '#197ad1');
    g.addColorStop(1, '#0b223d');
    cCtx.fillStyle = g;
    cCtx.fillRect(px, 64, 68, h - 74);

    eCtx.fillStyle = i === 2 || i === 3 ? '#6edcff' : '#1b7dd4';
    eCtx.fillRect(px + 4, 68, 60, h - 98);
  }

  // Dark steel mullions & horizontal door bar
  cCtx.fillStyle = '#141922';
  eCtx.fillStyle = '#000000';
  cCtx.fillRect(0, 145, w, 10);
  eCtx.fillRect(0, 145, w, 10);
  for (let i = 0; i <= 6; i++) {
    cCtx.fillRect(16 + i * 79 - 4, 56, 8, h - 56);
    eCtx.fillRect(16 + i * 79 - 4, 56, 8, h - 56);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap };
}

/**
 * Crisp hanging crimson heraldic Avengers banner with stitched bronze-gold border trim & white "A"
 */
export function createSiegeBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const rand = mulberry32(7731);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#4f0c14');
  grad.addColorStop(0.24, '#8d1822');
  grad.addColorStop(0.5, '#a81e28');
  grad.addColorStop(0.76, '#7c141d');
  grad.addColorStop(1, '#430910');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Woven cloth vertical fold shading
  for (let i = 0; i < 6; i++) {
    const fx = 60 + i * 76;
    const fg = ctx.createLinearGradient(fx - 26, 0, fx + 26, 0);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.5, i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,140,120,0.09)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(fx - 26, 0, 52, h);
  }

  // Subtle fabric weave
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,210,190,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 18 + rand() * 60);
  }

  // Vertical bronze-gold trim edges
  ctx.fillStyle = '#c49658';
  ctx.fillRect(20, 0, 12, h);
  ctx.fillRect(w - 32, 0, 12, h);
  ctx.fillStyle = '#5a3918';
  ctx.fillRect(36, 0, 4, h);
  ctx.fillRect(w - 40, 0, 4, h);

  // Pointed chevron trim along bottom V-tip
  ctx.strokeStyle = '#d4a668';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(26, h * 0.78);
  ctx.lineTo(w / 2, h * 0.96);
  ctx.lineTo(w - 26, h * 0.78);
  ctx.stroke();

  // Sharp white Avengers "A" emblem
  drawAvengersEmblem(ctx, w / 2, h * 0.36, 132, '#f2eee9', '#3b0910', 3);

  // Battle soot & ember scorching near bottom edge
  const soot = ctx.createLinearGradient(0, h * 0.62, 0, h);
  soot.addColorStop(0, 'rgba(15,8,8,0)');
  soot.addColorStop(0.7, 'rgba(18,10,8,0.28)');
  soot.addColorStop(1, 'rgba(12,6,6,0.62)');
  ctx.fillStyle = soot;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Scorched weathered concrete for ruined highway overpass & jersey barriers
 */
export function createDamagedConcreteTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = mulberry32(5519);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#5c5856';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 34;
    const dark = rand() > 0.45;
    cCtx.fillStyle = dark ? 'rgba(32,28,28,0.24)' : 'rgba(124,118,110,0.2)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = dark ? 'rgba(55,55,55,0.28)' : 'rgba(180,180,180,0.24)';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Vertical rain & soot drip streaks
  for (let i = 0; i < 40; i++) {
    const sx = rand() * size;
    const sh = 90 + rand() * 260;
    const g = cCtx.createLinearGradient(sx, 0, sx, sh);
    g.addColorStop(0, 'rgba(20,18,22,0.45)');
    g.addColorStop(1, 'rgba(20,18,22,0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(sx, 0, 4 + rand() * 14, sh);
  }

  // Concrete formwork panel seams
  cCtx.strokeStyle = 'rgba(25,22,22,0.5)';
  cCtx.lineWidth = 3;
  for (let y = 128; y < size; y += 128) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(size, y);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Manhattan skyscraper window facade with warm sunset-lit glass & silhouetted mullions
 */
export function createSkyscraperWindowTexture(
  seed: number,
  warmFactor: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rand = mulberry32(seed);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#3a3440');
  baseGrad.addColorStop(0.55, '#2b2833');
  baseGrad.addColorStop(1, '#1d1c24');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  const cols = 10;
  const rows = 28;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = rand() < 0.24 + warmFactor * 0.25;
      if (lit) {
        ctx.fillStyle =
          rand() < 0.72
            ? `rgba(255, ${175 + Math.floor(rand() * 55)}, ${105 + Math.floor(rand() * 50)}, ${0.42 + rand() * 0.45})`
            : `rgba(180, 198, 224, ${0.32 + rand() * 0.3})`;
      } else {
        ctx.fillStyle = 'rgba(26, 26, 36, 0.55)';
      }
      ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Iconic Art Deco scalloped triangular sunburst texture for the Chrysler Building crown
 */
export function createChryslerCrownTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const metal = ctx.createLinearGradient(0, 0, w, h);
  metal.addColorStop(0, '#c8d0dc');
  metal.addColorStop(0.5, '#686e7a');
  metal.addColorStop(1, '#d8b48c');
  ctx.fillStyle = metal;
  ctx.fillRect(0, 0, w, h);

  // Repeating tiered sunburst triangular Art Deco arches
  for (let tier = 0; tier < 6; tier++) {
    const ty = 48 + tier * 76;
    const count = 8 + tier * 2;
    const step = w / count;

    ctx.fillStyle = '#2d313a';
    ctx.fillRect(0, ty + 48, w, 10);

    for (let i = 0; i < count; i++) {
      const cx = i * step + step * 0.5;
      // Glowing warm-white triangular window
      ctx.beginPath();
      ctx.moveTo(cx, ty + 4);
      ctx.lineTo(cx - step * 0.28, ty + 42);
      ctx.lineTo(cx + step * 0.28, ty + 42);
      ctx.closePath();
      ctx.fillStyle = '#ffe6bd';
      ctx.fill();
      ctx.strokeStyle = '#3c404a';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Sunburst rib line
      ctx.strokeStyle = '#e8edf5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, ty - 10);
      ctx.lineTo(cx, ty + 4);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Dramatic full-sphere equirectangular golden-hour sunset sky matching image_aa5ac669.png:
 * deep slate-indigo/violet storm clouds above, rose-lavender mid clouds, blazing golden sunset right of center!
 */
export function createSiegeSunsetSkyTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const rand = mulberry32(8842);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#2e354d');
  grad.addColorStop(0.24, '#4b4b69');
  grad.addColorStop(0.38, '#8c728a');
  grad.addColorStop(0.47, '#d99882');
  grad.addColorStop(0.52, '#ffbe6e');
  grad.addColorStop(0.56, '#b8837c');
  grad.addColorStop(0.65, '#3b3342');
  grad.addColorStop(1.0, '#181921');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Blazing golden-orange sunset glow positioned right behind the Manhattan/Chrysler skyline
  const sunX = w * 0.56;
  const sunY = h * 0.495;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 440);
  sunGlow.addColorStop(0.0, 'rgba(255, 245, 200, 0.96)');
  sunGlow.addColorStop(0.18, 'rgba(255, 192, 108, 0.85)');
  sunGlow.addColorStop(0.45, 'rgba(235, 130, 88, 0.45)');
  sunGlow.addColorStop(1.0, 'rgba(120, 75, 95, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Dramatic backlit storm cloud bands (dark indigo tops, warm peach-gold undersides)
  for (let i = 0; i < 85; i++) {
    const cx = rand() * w;
    const cy = h * (0.08 + rand() * 0.4);
    const rx = 80 + rand() * 240;
    const ry = 18 + rand() * 52;
    const distSun = Math.abs(cx - sunX) / (w * 0.5);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);

    // Underside warm glow facing the sunset
    const uGrad = ctx.createRadialGradient(0, rx * 0.25, rx * 0.08, 0, 0, rx);
    const warmA = Math.max(0.08, 0.42 - distSun * 0.28);
    uGrad.addColorStop(0, `rgba(255, 198, 138, ${warmA.toFixed(2)})`);
    uGrad.addColorStop(0.55, `rgba(176, 126, 138, ${(warmA * 0.65).toFixed(2)})`);
    uGrad.addColorStop(1, 'rgba(100, 80, 110, 0)');
    ctx.fillStyle = uGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();

    // Cool bruised slate-violet cloud body
    const bGrad = ctx.createRadialGradient(0, -rx * 0.14, rx * 0.06, 0, -rx * 0.08, rx * 0.88);
    bGrad.addColorStop(0, 'rgba(66, 68, 96, 0.54)');
    bGrad.addColorStop(0.65, 'rgba(84, 80, 108, 0.28)');
    bGrad.addColorStop(1, 'rgba(60, 62, 90, 0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(0, -rx * 0.08, rx * 0.88, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Shimmering vertical electric-blue tractor / repulsor beam texture descending from the mothership
 */
export function createMothershipBeamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rand = mulberry32(3199);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Horizontal core beam intensity
  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0.0, 'rgba(60, 140, 255, 0)');
  hGrad.addColorStop(0.22, 'rgba(90, 165, 255, 0.35)');
  hGrad.addColorStop(0.5, 'rgba(180, 232, 255, 0.92)');
  hGrad.addColorStop(0.78, 'rgba(90, 165, 255, 0.35)');
  hGrad.addColorStop(1.0, 'rgba(60, 140, 255, 0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);

  // Vertical energy streaks inside the beam
  for (let i = 0; i < 38; i++) {
    const sx = w * (0.18 + rand() * 0.64);
    const sw = 2 + rand() * 8;
    const g = ctx.createLinearGradient(sx, 0, sx, h);
    g.addColorStop(0, 'rgba(235, 248, 255, 0.9)');
    g.addColorStop(0.55, 'rgba(120, 192, 255, 0.45)');
    g.addColorStop(1, 'rgba(80, 140, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, sw, h);
  }

  // Soft fade near bottom so it melts cleanly behind the skyline
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0.0, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.55, 'rgba(255,255,255,0.72)');
  vMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Rolling orange-yellow battle fire plume sprite texture
 */
export function createSiegeFireTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rand = mulberry32(6012);
  // Wide orange base glow
  const outer = ctx.createRadialGradient(size * 0.5, size * 0.68, 10, size * 0.5, size * 0.58, size * 0.44);
  outer.addColorStop(0, 'rgba(255, 242, 175, 1)');
  outer.addColorStop(0.28, 'rgba(255, 165, 42, 0.92)');
  outer.addColorStop(0.62, 'rgba(225, 76, 16, 0.48)');
  outer.addColorStop(1, 'rgba(180, 32, 8, 0)');
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, size, size);

  // Rising bright flame tongues
  for (let i = 0; i < 16; i++) {
    const bx = size * (0.28 + rand() * 0.44);
    const topY = size * (0.08 + rand() * 0.42);
    const bw = 18 + rand() * 34;
    const fg = ctx.createLinearGradient(bx, size * 0.85, bx, topY);
    fg.addColorStop(0, 'rgba(255, 246, 190, 0.85)');
    fg.addColorStop(0.42, 'rgba(255, 148, 30, 0.72)');
    fg.addColorStop(1, 'rgba(220, 50, 10, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(bx - bw, size * 0.82);
    ctx.quadraticCurveTo(bx - bw * 0.3, (topY + size * 0.82) * 0.5, bx + (rand() - 0.5) * 18, topY);
    ctx.quadraticCurveTo(bx + bw * 0.35, (topY + size * 0.82) * 0.5, bx + bw, size * 0.82);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Cool lavender-grey backlit billowing battlefield smoke puff
 */
export function createSiegeSmokeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rand = mulberry32(7290);
  for (let i = 0; i < 14; i++) {
    const cx = size * (0.32 + rand() * 0.36);
    const cy = size * (0.32 + rand() * 0.36);
    const r = 42 + rand() * 58;
    const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    const warm = rand() > 0.65;
    g.addColorStop(0, warm ? 'rgba(162, 138, 152, 0.44)' : 'rgba(128, 136, 160, 0.46)');
    g.addColorStop(0.55, 'rgba(92, 92, 114, 0.24)');
    g.addColorStop(1, 'rgba(70, 70, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Battle-damaged Manhattan skyscraper window facade with shattered blacked-out holes,
 * vertical soot streaks above impact scars, and glowing orange interior fires.
 */
export function createDamagedSkyscraperTexture(
  seed: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const rand = mulberry32(seed);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const baseGrad = cCtx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, '#3e3946');
  baseGrad.addColorStop(0.5, '#2b2833');
  baseGrad.addColorStop(1, '#1a1921');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, w, h);

  const cols = 10;
  const rows = 28;
  const cw = w / cols;
  const rh = h / rows;

  // Pick 1–2 battle-damaged fire floor bands
  const fireRow1 = 5 + Math.floor(rand() * 8);
  const fireRow2 = 16 + Math.floor(rand() * 7);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cw + 3;
      const py = r * rh + 3;
      const pw = cw - 6;
      const ph = rh - 6;

      const nearFire =
        (Math.abs(r - fireRow1) <= 1 && rand() < 0.45) ||
        (Math.abs(r - fireRow2) <= 1 && rand() < 0.32);

      if (nearFire) {
        const bright = 0.72 + rand() * 0.28;
        const fill = `rgb(${Math.round(255 * bright)}, ${Math.round(135 * bright)}, ${Math.round(35 * bright)})`;
        cCtx.fillStyle = fill;
        cCtx.fillRect(px, py, pw, ph);
        eCtx.fillStyle = fill;
        eCtx.fillRect(px, py, pw, ph);
      } else if (rand() < 0.16) {
        // Shattered dark blown-out office window
        cCtx.fillStyle = '#090a0e';
        cCtx.fillRect(px, py, pw, ph);
      } else if (rand() < 0.34) {
        // Warm sunset reflection / dim emergency office light
        const warm = rand() < 0.72;
        const fill = warm
          ? `rgba(255, ${178 + Math.floor(rand() * 52)}, ${105 + Math.floor(rand() * 48)}, ${0.42 + rand() * 0.38})`
          : `rgba(145, 185, 228, ${0.32 + rand() * 0.28})`;
        cCtx.fillStyle = fill;
        cCtx.fillRect(px, py, pw, ph);
        if (rand() < 0.55) {
          eCtx.fillStyle = warm ? 'rgba(220, 145, 70, 0.55)' : 'rgba(110, 155, 205, 0.35)';
          eCtx.fillRect(px, py, pw, ph);
        }
      } else {
        cCtx.fillStyle = 'rgba(28, 30, 40, 0.7)';
        cCtx.fillRect(px, py, pw, ph);
      }
    }
  }

  // Heavy structural spandrels & vertical mullions
  cCtx.fillStyle = '#181a24';
  eCtx.fillStyle = '#000000';
  for (let r = 0; r <= rows; r += 4) {
    cCtx.fillRect(0, r * rh - 2, w, 4);
    eCtx.fillRect(0, r * rh - 2, w, 4);
  }
  for (let c = 0; c <= cols; c += 2) {
    cCtx.fillRect(c * cw - 1.5, 0, 3, h);
    eCtx.fillRect(c * cw - 1.5, 0, 3, h);
  }

  // Vertical black soot blast plumes streaking upward from the fire rows
  for (const fr of [fireRow1, fireRow2]) {
    const sx = w * (0.2 + rand() * 0.6);
    const sy = fr * rh;
    const sg = cCtx.createLinearGradient(sx, sy, sx, Math.max(0, sy - 95));
    sg.addColorStop(0, 'rgba(12, 10, 14, 0.62)');
    sg.addColorStop(1, 'rgba(12, 10, 14, 0)');
    cCtx.fillStyle = sg;
    cCtx.fillRect(sx - 34, Math.max(0, sy - 95), 68, Math.min(sy, 95));
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = maxAnisotropy;

  return { map, emissiveMap };
}

/**
 * Swirling compact war rift portal texture (blazing golden-amber spark ring + dark cosmic ember vortex)
 */
export function createWarPortalTexture(): THREE.CanvasTexture {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(4299);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Dark fiery-indigo swirling inner abyss
  const core = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.41);
  core.addColorStop(0.0, 'rgba(14, 8, 28, 0.96)');
  core.addColorStop(0.45, 'rgba(48, 18, 62, 0.88)');
  core.addColorStop(0.76, 'rgba(180, 62, 18, 0.82)');
  core.addColorStop(0.9, 'rgba(255, 168, 42, 0.95)');
  core.addColorStop(1.0, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
  ctx.fill();

  // Spiraling inner vortex filaments
  for (let i = 0; i < 42; i++) {
    const startAng = (i / 42) * Math.PI * 2;
    const isWarm = rand() > 0.35;
    ctx.strokeStyle = isWarm
      ? `rgba(255, ${150 + Math.floor(rand() * 85)}, 55, ${0.28 + rand() * 0.4})`
      : `rgba(130, 175, 255, ${0.24 + rand() * 0.32})`;
    ctx.lineWidth = 2 + rand() * 5;
    ctx.beginPath();
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const r = size * (0.06 + t * 0.33);
      const a = startAng + t * 1.65;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Blazing fiery golden-white outer spark ring
  const ring = ctx.createRadialGradient(cx, cy, size * 0.31, cx, cy, size * 0.46);
  ring.addColorStop(0.0, 'rgba(255, 130, 20, 0)');
  ring.addColorStop(0.45, 'rgba(255, 198, 72, 0.92)');
  ring.addColorStop(0.65, 'rgba(255, 248, 210, 1.0)');
  ring.addColorStop(0.84, 'rgba(255, 118, 18, 0.72)');
  ring.addColorStop(1.0, 'rgba(255, 80, 10, 0)');
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // Radial flying sling-ring sparks around rim
  for (let i = 0; i < 85; i++) {
    const a = rand() * Math.PI * 2;
    const r0 = size * (0.37 + rand() * 0.05);
    const len = 10 + rand() * 28;
    ctx.strokeStyle = rand() > 0.3 ? 'rgba(255, 224, 128, 0.92)' : 'rgba(255, 132, 32, 0.85)';
    ctx.lineWidth = 1.5 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a + 0.22) * (r0 + len), cy + Math.sin(a + 0.22) * (r0 + len));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

