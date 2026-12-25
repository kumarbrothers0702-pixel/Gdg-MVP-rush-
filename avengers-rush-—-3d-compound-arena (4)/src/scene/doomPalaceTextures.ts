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

export interface DoomFloorTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * High-detail wet dark slate courtyard floor with bold emerald magical script rings
 */
export function createDoomPalaceFloorTextures(maxAnisotropy: number): DoomFloorTextureSet {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const rand = mulberry32(1962);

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
  rCtx.fillStyle = '#5c5c5c'; // damp stone sheen catching green lightning
  rCtx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Dark wet weathered slate base gradient
  const bg = cCtx.createRadialGradient(cx, cy, 24, cx, cy, size * 0.52);
  bg.addColorStop(0, '#3e4d48');
  bg.addColorStop(0.38, '#2b3633');
  bg.addColorStop(0.74, '#1b2321');
  bg.addColorStop(1, '#101615');
  cCtx.fillStyle = bg;
  cCtx.fillRect(0, 0, size, size);

  // Stone block mottling
  for (let i = 0; i < 420; i++) {
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * (size * 0.49);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const rw = 16 + rand() * 52;
    cCtx.fillStyle =
      rand() > 0.4
        ? `rgba(42, 64, 56, ${0.08 + rand() * 0.14})`
        : `rgba(18, 22, 22, ${0.12 + rand() * 0.16})`;
    cCtx.beginPath();
    cCtx.ellipse(x, y, rw, rw * (0.4 + rand() * 0.65), rand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Concentric carved stone slab grooves
  [124, 198, 276, 366, 444, 488].forEach((r) => {
    cCtx.strokeStyle = 'rgba(8, 12, 11, 0.88)';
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

  // Radial flagstone joints
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 2 === 0 ? 124 : 276;
    cCtx.strokeStyle = 'rgba(8, 12, 11, 0.78)';
    cCtx.lineWidth = i % 2 === 0 ? 5 : 3;
    cCtx.beginPath();
    cCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    cCtx.lineTo(cx + Math.cos(a) * 494, cy + Math.sin(a) * 494);
    cCtx.stroke();
  }

  // Damp reflective puddles
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 95 + rand() * 340;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const pg = rCtx.createRadialGradient(x, y, 6, x, y, 76);
    pg.addColorStop(0, 'rgba(26, 26, 26, 0.7)');
    pg.addColorStop(1, 'rgba(110, 110, 110, 0)');
    rCtx.fillStyle = pg;
    rCtx.beginPath();
    rCtx.arc(x, y, 82, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Ambient emerald spill along arcane tracks
  for (const [rad, width, alpha] of [
    [442, 46, 0.25],
    [366, 36, 0.22],
    [200, 28, 0.2],
  ]) {
    const sg = cCtx.createRadialGradient(cx, cy, rad - width, cx, cy, rad + width);
    sg.addColorStop(0, 'rgba(56, 255, 130, 0)');
    sg.addColorStop(0.5, `rgba(74, 255, 146, ${alpha})`);
    sg.addColorStop(1, 'rgba(56, 255, 130, 0)');
    cCtx.strokeStyle = sg;
    cCtx.lineWidth = width * 2;
    cCtx.beginPath();
    cCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    cCtx.stroke();
  }

  // Crisp glowing emerald arcane concentric circles
  for (const [rad, w, hex] of [
    [442, 11, '#78ffa8'],
    [376, 8, '#4eff90'],
    [202, 7, '#64ff9e'],
    [132, 5, '#96ffbe'],
  ] as const) {
    eCtx.save();
    eCtx.shadowColor = '#28ff78';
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

    rCtx.strokeStyle = '#181818';
    rCtx.lineWidth = w + 10;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // BOLD GLOWING MAGICAL SCRIPT RUNES encircling the entire rune track (r = 409)
  eCtx.save();
  eCtx.strokeStyle = '#88ffb2';
  eCtx.fillStyle = '#a8ffcb';
  eCtx.lineWidth = 4.5;
  eCtx.shadowColor = '#28ff78';
  eCtx.shadowBlur = 14;
  cCtx.strokeStyle = '#7dffac';
  cCtx.lineWidth = 3.5;

  const runeCount = 40;
  for (let i = 0; i < runeCount; i++) {
    const a = (i / runeCount) * Math.PI * 2;
    const rx = cx + Math.cos(a) * 409;
    const ry = cy + Math.sin(a) * 409;
    const variant = i % 6;

    for (const ctx of [eCtx, cCtx]) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      if (variant === 0) {
        ctx.moveTo(-8, -14);
        ctx.lineTo(0, 14);
        ctx.lineTo(8, -14);
        ctx.moveTo(-6, -2);
        ctx.lineTo(6, -2);
      } else if (variant === 1) {
        ctx.moveTo(0, -15);
        ctx.lineTo(0, 15);
        ctx.moveTo(0, -15);
        ctx.lineTo(9, -6);
        ctx.moveTo(0, -2);
        ctx.lineTo(-9, 8);
      } else if (variant === 2) {
        ctx.moveTo(-8, -12);
        ctx.lineTo(8, -12);
        ctx.lineTo(-8, 12);
        ctx.lineTo(8, 12);
      } else if (variant === 3) {
        ctx.moveTo(0, -15);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 15);
        ctx.lineTo(-9, 0);
        ctx.closePath();
      } else if (variant === 4) {
        ctx.moveTo(-8, -14);
        ctx.lineTo(-8, 14);
        ctx.moveTo(-8, -10);
        ctx.lineTo(8, -2);
        ctx.lineTo(-8, 8);
      } else {
        ctx.moveTo(-7, -14);
        ctx.lineTo(7, -14);
        ctx.moveTo(0, -14);
        ctx.lineTo(0, 14);
        ctx.moveTo(-7, 6);
        ctx.lineTo(7, 14);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  eCtx.restore();

  // Center diamond-star arcane seal
  for (const ctx of [eCtx, cCtx]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = ctx === eCtx ? '#8affb4' : '#78ffa8';
    ctx.lineWidth = 4;
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 4);
      ctx.strokeRect(-56, -56, 112, 112);
      ctx.restore();
    }
    ctx.restore();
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
 * Ornate Royal Latverian Banner — main Doom hooded skull crest OR unique side heraldry!
 */
export function createDoomHeraldryBannerTexture(
  kind: 'doom' | 'crestLeft' | 'crestRight' | 'crown',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0e3c24');
  g.addColorStop(0.5, '#195a36');
  g.addColorStop(1, '#082415');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Ornate antique gold swallowtail banner trim border
  ctx.strokeStyle = '#c8aa58';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(14, 14);
  ctx.lineTo(w - 14, 14);
  ctx.lineTo(w - 14, h - 68);
  ctx.lineTo(w / 2, h - 18);
  ctx.lineTo(14, h - 68);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(200, 170, 88, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, w - 52, h - 110);

  if (kind === 'doom') {
    // Iconic Hooded Doctor Doom Mask Crest matching image_e59adb0e.png
    ctx.save();
    ctx.translate(w / 2, h * 0.44);
    ctx.scale(1.5, 1.5);

    // Outer hood silhouette shield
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
    ctx.fillStyle = '#ddd7be';
    ctx.fill();

    // Inner recessed dark hood cavity
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(34, -26);
    ctx.lineTo(30, 38);
    ctx.lineTo(0, 56);
    ctx.lineTo(-30, 38);
    ctx.lineTo(-34, -26);
    ctx.closePath();
    ctx.fillStyle = '#0d291a';
    ctx.fill();

    // Sculpted faceplate skull
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(24, -24);
    ctx.lineTo(20, 26);
    ctx.lineTo(0, 44);
    ctx.lineTo(-20, 26);
    ctx.lineTo(-24, -24);
    ctx.closePath();
    ctx.fillStyle = '#ddd7be';
    ctx.fill();

    // Deep menacing eyes
    ctx.fillStyle = '#0d291a';
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.lineTo(-4, -6);
    ctx.lineTo(-7, 6);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -12);
    ctx.lineTo(4, -6);
    ctx.lineTo(7, 6);
    ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();

    // Nasal cavity
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(5, 13);
    ctx.lineTo(-5, 13);
    ctx.closePath();
    ctx.fill();

    // Mouth grille slits
    ctx.fillRect(-12, 20, 24, 15);
    ctx.fillStyle = '#ddd7be';
    for (let x = -8; x <= 8; x += 5) {
      ctx.fillRect(x, 21, 2.2, 13);
    }
    ctx.restore();
  } else if (kind === 'crown') {
    // Upper keep glowing emerald sovereign emblem
    ctx.save();
    ctx.translate(w / 2, h * 0.48);
    ctx.strokeStyle = '#92ffba';
    ctx.fillStyle = '#d4c373';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-58, 30);
    ctx.lineTo(-48, -32);
    ctx.lineTo(-16, 4);
    ctx.lineTo(0, -52);
    ctx.lineTo(16, 4);
    ctx.lineTo(48, -32);
    ctx.lineTo(58, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Flanking pillar heraldic crest circles
    ctx.save();
    ctx.translate(w / 2, h * 0.44);
    ctx.strokeStyle = '#c8aa58';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#c8aa58';
    ctx.beginPath();
    if (kind === 'crestLeft') {
      // Stylized dragon/raven wing sigil
      ctx.moveTo(0, -42);
      ctx.lineTo(36, 18);
      ctx.lineTo(8, 8);
      ctx.lineTo(16, 42);
      ctx.lineTo(-12, 12);
      ctx.lineTo(-36, 26);
      ctx.closePath();
    } else {
      // Stylized sovereign crescent/blade sigil
      ctx.moveTo(0, -46);
      ctx.lineTo(14, 10);
      ctx.lineTo(36, -6);
      ctx.lineTo(10, 44);
      ctx.lineTo(-10, 44);
      ctx.lineTo(-36, -6);
      ctx.lineTo(-14, 10);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Transparent high-res magical Doom incantation & rune script overlay for Latverian banners
 */
export function createDoomMagicalScriptOverlayTexture(
  variant: 'left' | 'right' | 'center',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Ornate antique gold outer border trim framing the real cropped crest
  ctx.strokeStyle = 'rgba(218, 186, 98, 0.9)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Glowing emerald vertical Latverian rune margins
  ctx.save();
  ctx.fillStyle = '#88ffb6';
  ctx.shadowColor = '#24ff70';
  ctx.shadowBlur = 12;
  ctx.font = '700 18px "Oxanium", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const leftRunes = ['ᛒ', 'ᚱ', 'ᛞ', 'ᛟ', 'ᛟ', 'ᛗ', 'ᛊ', 'ᛚ', 'ᚨ', 'ᛏ', 'ᚹ'];
  const rightRunes = ['ᛗ', 'ᚨ', 'ᚷ', 'ᚢ', 'ᛊ', 'ᚱ', 'ᛖ', 'ᛪ', 'ᛞ', 'ᛟ', 'ᛗ'];
  for (let i = 0; i < leftRunes.length; i++) {
    const y = 52 + i * 38;
    ctx.fillText(leftRunes[i], 26, y);
    ctx.fillText(rightRunes[i], w - 26, y);
  }
  ctx.restore();

  // Real bold magical words of Doom emblazoned cleanly across top & bottom banner bands
  const topWord = variant === 'left' ? 'LATVERIA' : variant === 'right' ? 'ARCANUM' : 'VICTOR VON';
  const bottomWord = variant === 'center' ? 'DOOM REIGNS' : 'ALL IS DOOM';

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Dark translucent ribbon band for crisp readability
  ctx.fillStyle = 'rgba(6, 26, 16, 0.72)';
  ctx.fillRect(16, 18, w - 32, 42);
  ctx.fillRect(16, h - 88, w - 32, 62);

  // Glowing gold/emerald top word
  ctx.font = '700 26px "Oxanium", Georgia, serif';
  ctx.fillStyle = '#e8d084';
  ctx.shadowColor = '#3cff88';
  ctx.shadowBlur = 10;
  ctx.fillText(topWord, w / 2, 40);

  // Bold bottom magical motto
  ctx.font = '700 24px "Oxanium", Georgia, serif';
  ctx.fillStyle = '#a6ffc8';
  ctx.shadowColor = '#1dff6e';
  ctx.shadowBlur = 14;
  ctx.fillText(bottomWord, w / 2, h - 62);

  // Subtle arcane subtitle runes
  ctx.font = '600 13px "Oxanium", monospace';
  ctx.fillStyle = 'rgba(224, 198, 120, 0.92)';
  ctx.shadowBlur = 4;
  ctx.fillText('✦ ᛞᛟᛟᛗ · ᚱᛖᛪ ✦', w / 2, h - 38);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Heavy damp gothic castle masonry with arched stonework texture
 */
export function createPalaceMasonryTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const rand = mulberry32(4242);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242e2c';
  ctx.fillRect(0, 0, w, h);

  const rowH = 28;
  for (let y = 0; y < h; y += rowH) {
    const off = (y / rowH) % 2 === 0 ? 0 : 28;
    for (let x = -32; x < w + 32; x += 56) {
      const s = 30 + Math.floor(rand() * 24);
      ctx.fillStyle = `rgb(${s}, ${s + 7}, ${s + 6})`;
      ctx.fillRect(x + off + 2, y + 2, 52, rowH - 4);
    }
  }
  // Vertical damp soot & moss weathering
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle =
      rand() > 0.5
        ? `rgba(28, 72, 48, ${0.12 + rand() * 0.16})`
        : `rgba(8, 12, 12, ${0.15 + rand() * 0.22})`;
    ctx.fillRect(rand() * w, rand() * h, 6 + rand() * 18, 42 + rand() * 140);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Dramatic stormy emerald sky with turbulent clouds behind Castle Doom
 */
export function createStormyDoomSkyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const rand = mulberry32(9919);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#071512');
  g.addColorStop(0.24, '#122924');
  g.addColorStop(0.45, '#244d41');
  g.addColorStop(0.56, '#1f493b');
  g.addColorStop(0.75, '#0a1916');
  g.addColorStop(1.0, '#040a08');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Heavy billowing storm clouds
  for (let i = 0; i < 110; i++) {
    const cx = rand() * w;
    const cy = h * (0.05 + rand() * 0.44);
    const rx = 55 + rand() * 165;
    const glow = rand() > 0.72;
    const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    cg.addColorStop(
      0,
      glow
        ? `rgba(82, 224, 142, ${0.09 + rand() * 0.14})`
        : `rgba(14, 30, 27, ${0.26 + rand() * 0.34})`,
    );
    cg.addColorStop(1, 'rgba(8, 18, 16, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  }

  // Intense storm horizon emerald cloud backglow centered behind castle spires
  const glowCenter = ctx.createRadialGradient(w * 0.5, h * 0.36, 12, w * 0.5, h * 0.36, 260);
  glowCenter.addColorStop(0, 'rgba(104, 245, 162, 0.28)');
  glowCenter.addColorStop(0.5, 'rgba(38, 140, 88, 0.14)');
  glowCenter.addColorStop(1, 'rgba(10, 32, 24, 0)');
  ctx.fillStyle = glowCenter;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}
