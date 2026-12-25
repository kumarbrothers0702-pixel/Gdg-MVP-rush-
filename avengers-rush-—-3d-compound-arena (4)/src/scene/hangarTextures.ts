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
  ctx.lineWidth = 13;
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
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    ctx.stroke();
  }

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
  if (lineWidth > 0) ctx.stroke();

  // Detached lower-right arrow chevron
  ctx.beginPath();
  ctx.moveTo(12, 58);
  ctx.lineTo(42, 58);
  ctx.lineTo(12, 86);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (lineWidth > 0) ctx.stroke();

  ctx.restore();
}

export interface HangarFloorTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * Glossy brushed gunmetal circular hero turntable with glowing electric-cyan Avengers "A"
 */
export function createHangarTurntableTextures(maxAnisotropy: number): HangarFloorTextureSet {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(3105);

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
  rCtx.fillStyle = '#383838'; // mirror-brushed anodized deck catching sunset & neon reflections!
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Dark cool slate-titanium radial sheen
  const bg = cCtx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.52);
  bg.addColorStop(0, '#3a4b5e');
  bg.addColorStop(0.32, '#27313d');
  bg.addColorStop(0.68, '#1a1f28');
  bg.addColorStop(1, '#101319');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, size, size);

  // Brushed circular lathe streaks
  for (let i = 0; i < 240; i++) {
    const r = 40 + rand() * 440;
    cCtx.strokeStyle = rand() > 0.5 ? 'rgba(130, 175, 220, 0.08)' : 'rgba(10, 12, 18, 0.16)';
    cCtx.lineWidth = 1.5 + rand() * 3;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, rand() * Math.PI * 2, rand() * Math.PI * 2 + 1.4);
    cCtx.stroke();
  }

  // Radial panel seams & corner rivets
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    cCtx.strokeStyle = '#090c12';
    cCtx.lineWidth = 5;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * 192, cy + Math.sin(a) * 192);
    cCtx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    cCtx.stroke();

    bCtx.strokeStyle = '#1f1f1f';
    bCtx.lineWidth = 6;
    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(a) * 192, cy + Math.sin(a) * 192);
    bCtx.lineTo(cx + Math.cos(a) * 498, cy + Math.sin(a) * 498);
    bCtx.stroke();
  }

  // Concentric precision recessed grooves
  [218, 362, 412, 476].forEach((r) => {
    cCtx.strokeStyle = '#0a0d14';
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

  // Glowing electric cyan concentric halo rings
  for (const [rad, w, hex] of [
    [442, 16, '#62d4ff'],
    [396, 8, '#36baff'],
    [224, 6, '#7ae0ff'],
  ] as const) {
    eCtx.save();
    eCtx.shadowColor = '#1eb6ff';
    eCtx.shadowBlur = 26;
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

    rCtx.strokeStyle = '#141414';
    rCtx.lineWidth = w + 10;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Iconic GLOWING ELECTRIC-CYAN AVENGERS "A" EMBLEM right at dead center
  eCtx.save();
  eCtx.shadowColor = '#1eb6ff';
  eCtx.shadowBlur = 32;
  drawAvengersEmblem(eCtx, cx, cy, 178, '#7ae2ff', '#d4f6ff', 3);
  eCtx.restore();
  drawAvengersEmblem(cCtx, cx, cy, 178, '#72dcff', '#dcf8ff', 4);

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
 * Outer dark paneled reflective steel hangar floor texture
 */
export function createHangarDeckTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = mulberry32(4411);

  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#3c3c3c';
  rCtx.fillRect(0, 0, size, size);

  cCtx.fillStyle = '#1b2029';
  cCtx.fillRect(0, 0, size, size);

  // Heavy industrial floor panel grid
  const cell = 128;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const shade = 24 + Math.floor(rand() * 14);
      cCtx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 12})`;
      cCtx.fillRect(x + 3, y + 3, cell - 6, cell - 6);

      cCtx.strokeStyle = '#0d1016';
      cCtx.lineWidth = 4;
      cCtx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);

      const rs = 42 + Math.floor(rand() * 44);
      rCtx.fillStyle = `rgb(${rs}, ${rs}, ${rs})`;
      rCtx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

/**
 * Rich crimson swallowtail Avengers "A" banner (matching left & right upper walls!)
 */
export function createHangarBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rand = mulberry32(911);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#681118');
  g.addColorStop(0.5, '#991b24');
  g.addColorStop(1, '#4a0c10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Fine cloth folds
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(18, 6, 8, 0.14)' : 'rgba(220, 62, 68, 0.08)';
    ctx.fillRect(rand() * w, 0, 6 + rand() * 14, h);
  }

  // Dark border trim following banner sides
  ctx.strokeStyle = 'rgba(24, 6, 8, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 10, w - 24, h - 20);
  ctx.strokeStyle = 'rgba(235, 200, 175, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 22, w - 48, h - 44);

  // Crisp off-white Avengers A crest centered
  drawAvengersEmblem(ctx, w / 2, h * 0.45, 92, '#eadfd0', '#2b0b0e', 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Floating holographic "SELECT YOUR HERO" futuristic banner sign
 */
export function createSelectHeroSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Dark beveled hexagonal metallic housing
  ctx.beginPath();
  ctx.moveTo(86, 36);
  ctx.lineTo(w - 86, 36);
  ctx.lineTo(w - 18, h / 2);
  ctx.lineTo(w - 86, h - 36);
  ctx.lineTo(86, h - 36);
  ctx.lineTo(18, h / 2);
  ctx.closePath();

  const bg = ctx.createLinearGradient(0, 36, 0, h - 36);
  bg.addColorStop(0, '#2a2f3a');
  bg.addColorStop(0.28, '#14171f');
  bg.addColorStop(0.75, '#0f1218');
  bg.addColorStop(1, '#252933');
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.lineWidth = 10;
  ctx.strokeStyle = '#5c6472';
  ctx.stroke();

  // Inner dark recessed bezel
  ctx.beginPath();
  ctx.moveTo(106, 56);
  ctx.lineTo(w - 106, 56);
  ctx.lineTo(w - 44, h / 2);
  ctx.lineTo(w - 106, h - 56);
  ctx.lineTo(106, h - 56);
  ctx.lineTo(44, h / 2);
  ctx.closePath();
  ctx.fillStyle = '#0e1118';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2e3440';
  ctx.stroke();

  // Glowing crimson chevron edge accents (left & right corners!)
  ctx.save();
  ctx.shadowColor = '#ff222c';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = '#ff3842';
  ctx.lineWidth = 9;
  // Left chevron
  ctx.beginPath();
  ctx.moveTo(128, 72);
  ctx.lineTo(64, h / 2);
  ctx.lineTo(128, h - 72);
  ctx.stroke();
  // Right chevron
  ctx.beginPath();
  ctx.moveTo(w - 128, 72);
  ctx.lineTo(w - 64, h / 2);
  ctx.lineTo(w - 128, h - 72);
  ctx.stroke();
  ctx.restore();

  // Glowing amber bottom center bar
  ctx.save();
  ctx.shadowColor = '#ff9824';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffb84d';
  ctx.fillRect(w / 2 - 140, h - 54, 280, 10);
  ctx.restore();

  // Crisp futuristic italic bold title: SELECT YOUR HERO
  ctx.save();
  ctx.font = 'italic 700 84px "Oxanium", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.25)';
  ctx.shadowBlur = 14;
  const tg = ctx.createLinearGradient(0, h / 2 - 40, 0, h / 2 + 40);
  tg.addColorStop(0, '#ffffff');
  tg.addColorStop(0.55, '#eef2f7');
  tg.addColorStop(1, '#aeb8c6');
  ctx.fillStyle = tg;
  ctx.fillText('SELECT YOUR HERO', w / 2, h / 2 + 2);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Glowing cyan holographic Earth wireframe globe texture with Americas, Europe, Africa & grid
 */
export function createHoloGlobeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Faint deep translucent ocean glow
  ctx.fillStyle = 'rgba(24, 108, 175, 0.16)';
  ctx.fillRect(0, 0, w, h);

  // Fine latitude/longitude wireframe graticule
  ctx.strokeStyle = 'rgba(72, 196, 255, 0.42)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += w / 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += h / 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Stylized glowing continent polygons (North America, South America, Europe, Africa, Asia)
  const continents: Array<Array<[number, number]>> = [
    // North America
    [[0.12, 0.14], [0.27, 0.12], [0.33, 0.24], [0.27, 0.36], [0.22, 0.45], [0.16, 0.38], [0.1, 0.25]],
    // Greenland
    [[0.34, 0.08], [0.41, 0.08], [0.39, 0.18], [0.33, 0.16]],
    // South America
    [[0.26, 0.48], [0.34, 0.52], [0.36, 0.64], [0.31, 0.84], [0.26, 0.78], [0.24, 0.6]],
    // Europe
    [[0.46, 0.16], [0.58, 0.15], [0.6, 0.28], [0.52, 0.31], [0.45, 0.27]],
    // Africa
    [[0.46, 0.34], [0.58, 0.33], [0.64, 0.44], [0.59, 0.68], [0.53, 0.74], [0.49, 0.56], [0.44, 0.44]],
    // Asia
    [[0.59, 0.14], [0.85, 0.15], [0.88, 0.34], [0.76, 0.44], [0.66, 0.38], [0.6, 0.28]],
    // Australia
    [[0.78, 0.62], [0.87, 0.61], [0.88, 0.72], [0.79, 0.73]],
  ];

  ctx.save();
  ctx.shadowColor = '#2cc8ff';
  ctx.shadowBlur = 12;
  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * w, py * h);
      else ctx.lineTo(px * w, py * h);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(72, 206, 255, 0.48)';
    ctx.fill();
    ctx.strokeStyle = '#9ee8ff';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  });
  ctx.restore();

  // Sparkling city node dots inside continents
  const rand = mulberry32(7733);
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const y = h * (0.14 + rand() * 0.62);
    ctx.fillStyle = `rgba(190, 245, 255, ${0.45 + rand() * 0.55})`;
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Crisp blue wireframe tactical monitor screen (suit schematics, globe radar, console readout)
 */
export function createHangarConsoleScreenTexture(
  variant: 'suit' | 'vehicle' | 'keyboard',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const rand = mulberry32(variant === 'suit' ? 11 : variant === 'vehicle' ? 22 : 33);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#071422';
  ctx.fillRect(0, 0, w, h);

  // Subtle cyan blueprint grid
  ctx.strokeStyle = 'rgba(78, 198, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#52cbff';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  if (variant === 'keyboard') {
    // Sleek illuminated cyan virtual keyboard rows + status bars
    ctx.fillStyle = 'rgba(82, 203, 255, 0.25)';
    ctx.fillRect(24, 24, 180, 120);
    ctx.fillRect(220, 24, 268, 120);
    ctx.strokeStyle = '#80e2ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(114, 84, 38, 0, Math.PI * 2);
    ctx.stroke();
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 12; c++) {
        ctx.fillStyle = rand() > 0.2 ? 'rgba(98, 214, 255, 0.58)' : '#e6f9ff';
        ctx.fillRect(28 + c * 38, 168 + r * 30, 30, 22);
      }
    }
  } else {
    // Schematic target circles & HUD boxes
    ctx.strokeStyle = '#8be4ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 26, 232, 210);
    ctx.beginPath();
    if (variant === 'suit') {
      // Helmet/arc schematic wireframe
      ctx.arc(140, 124, 58, 0, Math.PI * 2);
      ctx.moveTo(82, 124);
      ctx.lineTo(198, 124);
      ctx.moveTo(140, 66);
      ctx.lineTo(140, 182);
    } else {
      // Jet/reactor schematic wireframe
      ctx.moveTo(140, 62);
      ctx.lineTo(222, 178);
      ctx.lineTo(140, 148);
      ctx.lineTo(58, 178);
      ctx.closePath();
    }
    ctx.stroke();

    // Right column readouts & signal bars
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#6ad4ff' : 'rgba(82, 203, 255, 0.34)';
      ctx.fillRect(278, 30 + i * 24, 65 + rand() * 145, 12);
    }
    ctx.strokeStyle = '#62d4ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 24; x <= 488; x += 14) {
      const y = 276 + Math.sin(x * 0.06) * 14 + (rand() - 0.5) * 6;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Dramatic twilight-sunset panoramic city sky dome visible through the hangar observation window!
 */
export function createHangarSunsetSkyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const rand = mulberry32(6060);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0.0, '#1f2c4a');
  sky.addColorStop(0.24, '#36456b');
  sky.addColorStop(0.4, '#7a637d');
  sky.addColorStop(0.49, '#e09a5c');
  sky.addColorStop(0.54, '#ffd080');
  sky.addColorStop(0.6, '#725152');
  sky.addColorStop(0.75, '#1e202c');
  sky.addColorStop(1.0, '#0d1016');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Solar golden sunset burst right of center behind the Avengers Tower skyline
  const sunX = w * 0.455;
  const sunY = h * 0.485;
  const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  sg.addColorStop(0.0, 'rgba(255, 250, 224, 0.98)');
  sg.addColorStop(0.16, 'rgba(255, 206, 118, 0.92)');
  sg.addColorStop(0.45, 'rgba(242, 136, 68, 0.48)');
  sg.addColorStop(1.0, 'rgba(130, 68, 62, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, h);

  // Streaking peach/lavender sunset cloud decks
  for (let i = 0; i < 82; i++) {
    const cx = rand() * w;
    const cy = h * (0.12 + rand() * 0.36);
    const rx = 50 + rand() * 145;
    const ry = 8 + rand() * 20;
    const dist = Math.abs(cx - sunX) / w;
    const warm = Math.max(0, 1 - dist * 2.8);
    const r = Math.floor(82 + warm * 168);
    const g = Math.floor(80 + warm * 116);
    const b = Math.floor(114 + warm * 38);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    cg.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.24 + rand() * 0.28})`);
    cg.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = cg;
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

/**
 * Avengers Tower glowing "A" facade badge texture for the central skyscraper outside the window
 */
export function createTowerLogoTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.shadowColor = '#28c6ff';
  ctx.shadowBlur = 24;
  drawAvengersEmblem(ctx, size / 2, size / 2, 92, '#7ce6ff', '#e8fbff', 3);
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Subtle vertical telemetry data strip texture for far-left hangar wall corner
 */
export function createVerticalDataStripTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 512;
  const rand = mulberry32(808);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#071422';
  ctx.fillRect(0, 0, w, h);
  for (let y = 12; y < h - 12; y += 16) {
    if (rand() > 0.25) {
      ctx.fillStyle = rand() > 0.4 ? '#52cbff' : '#d8f6ff';
      ctx.fillRect(10, y, 16 + rand() * 32, 7);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
