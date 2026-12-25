import * as THREE from 'three';
import {
  createDoomHeraldryBannerTexture,
  createDoomMagicalScriptOverlayTexture,
  createDoomPalaceFloorTextures,
  createPalaceMasonryTexture,
} from './doomPalaceTextures';
import { createEmeraldFlameTexture } from './extraArenaTextures';
import { createSoftGlowTexture } from './textures';
import type { ExtraArenaBuildResult } from './buildUltronArena';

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

/**
 * Curved Gothic stone colonnade arch span with molded voussoir opening & projecting parapet
 */
function buildGothicArchSpan(
  stoneMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  width = 3.2,
  height = 5.2,
): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const hole = new THREE.Path();
  const r = width * 0.34;
  hole.moveTo(-r, 0);
  hole.lineTo(-r, height * 0.56);
  hole.absarc(0, height * 0.56, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    curveSegments: 18,
  });
  geo.translate(0, 0, -0.525);
  const arch = new THREE.Mesh(geo, stoneMat);
  arch.castShadow = true;
  arch.receiveShadow = true;
  g.add(arch);

  // Molded cornice parapet & lower stone plinth base
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.42, 1.38), darkMat);
  cornice.position.y = height + 0.22;
  g.add(cornice);

  const railCap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.24, 1.18), stoneMat);
  railCap.position.y = height + 0.52;
  g.add(railCap);

  const footing = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.55, 1.32), darkMat);
  footing.position.y = 0.25;
  g.add(footing);

  return g;
}

/**
 * Hero flanking emerald brazier lantern tower with crenelated gothic crown & heraldry banner
 */
function buildLanternTower(
  stoneMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  bannerTex: THREE.Texture,
  scriptOverlayTex: THREE.CanvasTexture,
  flameMat: THREE.MeshBasicMaterial,
  heightScale = 1.0,
): { group: THREE.Group; light: THREE.PointLight; flames: THREE.Mesh[] } {
  const g = new THREE.Group();

  // Heavy lower stone pier carrying the heraldry banner
  const lowerH = 5.6 * heightScale;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 3.2), darkMat);
  plinth.position.y = 0.45;
  g.add(plinth);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.65, lowerH, 2.65), stoneMat);
  shaft.position.y = 0.9 + lowerH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Banner facing the arena center (exact cropped Latverian crest + glowing Doom magical words!)
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 4.4 * heightScale),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.78, side: THREE.DoubleSide }),
  );
  banner.position.set(0, 0.9 + lowerH * 0.52, 1.38);
  g.add(banner);

  const scriptOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 4.42 * heightScale),
    new THREE.MeshBasicMaterial({
      map: scriptOverlayTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  scriptOverlay.position.set(0, 0.9 + lowerH * 0.52, 1.405);
  g.add(scriptOverlay);

  // Projecting lantern ledge
  const ledgeY = 0.9 + lowerH + 0.25;
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.55, 3.18), darkMat);
  ledge.position.y = ledgeY;
  g.add(ledge);

  // Tall glowing emerald translucent lantern chamber
  const chamberH = 3.4 * heightScale;
  const chamberY = ledgeY + 0.28 + chamberH / 2;
  const lanternCore = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, chamberH, 1.85),
    new THREE.MeshBasicMaterial({
      color: 0x3eff8a,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  lanternCore.position.y = chamberY;
  g.add(lanternCore);

  // Stone corner mullions framing lantern chamber
  for (const [cx, cz] of [
    [-0.98, -0.98],
    [0.98, -0.98],
    [-0.98, 0.98],
    [0.98, 0.98],
  ]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.46, chamberH + 0.2, 0.46), darkMat);
    mullion.position.set(cx, chamberY, cz);
    g.add(mullion);
  }

  // Roaring emerald flames inside lantern
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.85, chamberH * 0.92), flameMat);
  f1.position.y = chamberY - 0.15;
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.85, chamberH * 0.92), flameMat);
  f2.position.y = chamberY - 0.15;
  f2.rotation.y = Math.PI / 2;
  g.add(f1, f2);

  // Crenelated gothic battlement crown with corner merlon pinnacles
  const crownY = ledgeY + 0.28 + chamberH + 0.28;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.65, 3.05), darkMat);
  crown.position.y = crownY;
  g.add(crown);

  for (const [mx, mz] of [
    [-1.18, -1.18],
    [1.18, -1.18],
    [-1.18, 1.18],
    [1.18, 1.18],
    [0, 1.18],
    [0, -1.18],
  ]) {
    const merlon = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, mx === 0 ? 0.68 : 1.05, 0.58),
      stoneMat,
    );
    merlon.position.set(mx, crownY + (mx === 0 ? 0.55 : 0.72), mz);
    g.add(merlon);
  }

  const light = new THREE.PointLight(0x3aff8a, 24, 24, 1.45);
  light.position.set(0, chamberY, 0.9);
  g.add(light);

  return { group: g, light, flames: [f1, f2] };
}

/**
 * Helper to create a detailed gothic castle spire / steeple ("stupa")
 */
function buildGothicSpire(
  stoneMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  emeraldWinMat: THREE.MeshBasicMaterial,
  radius: number,
  bodyH: number,
  roofH: number,
  withWindow = true,
): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius, bodyH, 8), stoneMat);
  shaft.position.y = bodyH / 2;
  g.add(shaft);

  const corbel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 0.88, 0.9, 8), darkMat);
  corbel.position.y = bodyH + 0.3;
  g.add(corbel);

  const steeple = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.08, roofH, 8), darkMat);
  steeple.position.y = bodyH + 0.6 + roofH / 2;
  g.add(steeple);

  // Needle finial atop spire
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.2, 6), darkMat);
  finial.position.y = bodyH + 0.6 + roofH + 0.9;
  g.add(finial);

  if (withWindow) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.45, bodyH * 0.22, radius * 1.85), emeraldWinMat);
    win.position.y = bodyH * 0.66;
    g.add(win);
  }
  return g;
}

/**
 * Build a jagged branching lightning bolt group (core white-green tube + softer outer emerald halo!)
 */
function createForkedLightning(
  pts: Array<[number, number, number]>,
  branches: Array<Array<[number, number, number]>>,
  radius = 0.24,
): { group: THREE.Group; coreMats: THREE.MeshBasicMaterial[]; haloMats: THREE.MeshBasicMaterial[] } {
  const group = new THREE.Group();
  const coreMats: THREE.MeshBasicMaterial[] = [];
  const haloMats: THREE.MeshBasicMaterial[] = [];

  const addStrand = (coords: Array<[number, number, number]>, r: number) => {
    const vectors = coords.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(vectors);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xe6ffee,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x3eff88,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r, 5, false), coreMat));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r * 3.1, 6, false), haloMat));
    coreMats.push(coreMat);
    haloMats.push(haloMat);
  };

  addStrand(pts, radius);
  branches.forEach((b) => addStrand(b, radius * 0.56));

  return { group, coreMats, haloMats };
}

export function buildCastleDoomArena(maxAnisotropy: number): ExtraArenaBuildResult {
  const group = new THREE.Group();
  const rand = mulberry32(202509);
  const disposables: Array<{ dispose: () => void }> = [];

  const floorTex = createDoomPalaceFloorTextures(maxAnisotropy);
  const masonryTex = createPalaceMasonryTexture(maxAnisotropy);
  const fallbackDoomTex = createDoomHeraldryBannerTexture('doom', maxAnisotropy);
  const leftScriptTex = createDoomMagicalScriptOverlayTexture('left', maxAnisotropy);
  const rightScriptTex = createDoomMagicalScriptOverlayTexture('right', maxAnisotropy);
  const centerScriptTex = createDoomMagicalScriptOverlayTexture('center', maxAnisotropy);
  const flameTex = createEmeraldFlameTexture();
  const mistTex = createSoftGlowTexture('rgba(90, 232, 148, 0.44)', 'rgba(26, 118, 72, 0.18)');

  // Load exact high-detail crops extracted directly from image_e59adb0e.png
  const texLoader = new THREE.TextureLoader();
  const configureExactTex = (path: string, flipX = false) => {
    const t = texLoader.load(path);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    if (flipX) {
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = -1;
      t.offset.x = 1;
    }
    return t;
  };
  const exactDoomMainTex = configureExactTex('/assets/arenas/details/doom_main_banner.png');
  const exactLeftCrestTex = configureExactTex('/assets/arenas/details/doom_left_banner.png');
  const exactRightCrestTex = configureExactTex('/assets/arenas/details/doom_right_banner.png');
  const exactCastleArcTex = configureExactTex('/assets/arenas/details/doom_castle_clean_arc.png', true);

  disposables.push(
    floorTex.map,
    floorTex.emissiveMap,
    floorTex.roughnessMap,
    floorTex.bumpMap,
    masonryTex,
    fallbackDoomTex,
    leftScriptTex,
    rightScriptTex,
    centerScriptTex,
    exactDoomMainTex,
    exactLeftCrestTex,
    exactRightCrestTex,
    exactCastleArcTex,
    flameTex,
    mistTex,
  );

  const stoneMat = new THREE.MeshStandardMaterial({
    map: masonryTex,
    color: 0x5c6f69,
    roughness: 0.86,
    metalness: 0.1,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    map: masonryTex,
    color: 0x26312e,
    roughness: 0.9,
    metalness: 0.12,
  });
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x162220,
    roughness: 0.96,
    metalness: 0.04,
  });
  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7effad,
    emissive: new THREE.Color(0x24e86a),
    emissiveIntensity: 2.25,
    roughness: 0.18,
    metalness: 0.55,
  });
  const emeraldWinMat = new THREE.MeshBasicMaterial({ color: 0x6bffa0 });
  const flameMat = new THREE.MeshBasicMaterial({
    map: flameTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  // 1. EXPANSIVE CHASM GROUND & WET COURTYARD ARENA (framed strictly around the colonnade pillars!)
  const chasmFloor = new THREE.Mesh(
    new THREE.CircleGeometry(120, 48),
    new THREE.MeshStandardMaterial({ color: 0x0b1613, roughness: 0.98, metalness: 0.04 }),
  );
  chasmFloor.rotation.x = -Math.PI / 2;
  chasmFloor.position.y = -0.75;
  group.add(chasmFloor);

  const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    emissive: new THREE.Color(0x4dff90),
    emissiveMap: floorTex.emissiveMap,
    emissiveIntensity: 2.0,
    roughnessMap: floorTex.roughnessMap,
    bumpMap: floorTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.42,
    metalness: 0.28,
  });
  const arenaTop = new THREE.Mesh(new THREE.CircleGeometry(9.85, 72), floorMaterial);
  arenaTop.rotation.x = -Math.PI / 2;
  arenaTop.receiveShadow = true;
  group.add(arenaTop);

  // Heavy circular beveled stone rim apron
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(10.15, 11.1, 0.85, 72), darkStoneMat);
  apron.position.y = -0.44;
  group.add(apron);

  // Raised 3D emerald glowing concentric rings
  const ringMats: THREE.MeshStandardMaterial[] = [];
  for (const [r, tube] of [
    [8.52, 0.075],
    [7.28, 0.052],
    [3.88, 0.05],
    [2.54, 0.038],
  ]) {
    const rm = emeraldGlowMat.clone();
    ringMats.push(rm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 96), rm);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.016;
    group.add(ring);
  }

  // BOLD 3D EXTRUDED MAGICAL RUNE SCRIPTS circling inside the outer rune track (r = 7.9)!
  const runeShapes: THREE.Mesh[] = [];
  const glyphCount = 36;
  const glyphGeo = new THREE.BoxGeometry(0.14, 0.065, 0.48);
  const glyphInst = new THREE.InstancedMesh(glyphGeo, emeraldGlowMat, glyphCount * 2);
  const dummy = new THREE.Object3D();
  let gIdx = 0;
  for (let i = 0; i < glyphCount; i++) {
    const a = (i / glyphCount) * Math.PI * 2;
    const gx = Math.cos(a) * 7.9;
    const gz = Math.sin(a) * 7.9;
    // Main stroke of magical rune glyph
    dummy.position.set(gx, 0.032, gz);
    dummy.rotation.set(0, -a + Math.PI / 2 + (i % 3 === 0 ? 0.35 : -0.2), 0);
    dummy.scale.set(1, 1, i % 2 === 0 ? 1.15 : 0.85);
    dummy.updateMatrix();
    glyphInst.setMatrixAt(gIdx++, dummy.matrix);

    // Crossbar accent stroke forming bold 3D ancient script characters
    dummy.position.set(gx + Math.cos(a) * 0.06, 0.036, gz + Math.sin(a) * 0.06);
    dummy.rotation.set(0, -a + (i % 2 === 0 ? 0.6 : -0.5), 0);
    dummy.scale.set(0.8, 1, 0.68);
    dummy.updateMatrix();
    glyphInst.setMatrixAt(gIdx++, dummy.matrix);
  }
  glyphInst.count = gIdx;
  glyphInst.instanceMatrix.needsUpdate = true;
  glyphInst.computeBoundingSphere();
  group.add(glyphInst);
  void runeShapes;

  // Low jagged dark foreground framing stones
  const fgStoneGeo = new THREE.DodecahedronGeometry(0.95, 0);
  const fgStones = new THREE.InstancedMesh(fgStoneGeo, darkStoneMat, 32);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const isFront = Math.sin(a) > 0.6 && Math.abs(Math.cos(a)) < 0.44;
    const r = 10.6 + rand() * 1.4;
    const h = isFront ? 0.25 : 0.42 + rand() * 0.55;
    dummy.position.set(Math.cos(a) * r, -0.1 + h * 0.25, Math.sin(a) * r);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(0.75 + rand() * 0.9, h, 0.7 + rand() * 0.8);
    dummy.updateMatrix();
    fgStones.setMatrixAt(i, dummy.matrix);
  }
  fgStones.instanceMatrix.needsUpdate = true;
  fgStones.computeBoundingSphere();
  group.add(fgStones);

  // Rear Wide 5-Step Stone Staircase (12 o'clock) with glowing emerald magic riser accents!
  for (let i = 0; i < 5; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(6.8 - i * 0.22, 0.28, 0.85), stoneMat);
    step.position.set(0, 0.14 + i * 0.22, -10.0 - i * 0.72);
    step.receiveShadow = true;
    group.add(step);

    const riserGlow = new THREE.Mesh(
      new THREE.BoxGeometry(5.6 - i * 0.2, 0.045, 0.06),
      emeraldGlowMat,
    );
    riserGlow.position.set(0, 0.14 + i * 0.22, -9.57 - i * 0.72);
    group.add(riserGlow);
  }
  // Carved flanking parapet blocks at top of stairs carrying glowing emerald sconces
  for (const sx of [-4.4, 4.4]) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 1.45), darkStoneMat);
    block.position.set(sx, 0.68, -11.4);
    group.add(block);
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.42), emeraldWinMat);
    sconce.position.set(sx, 1.56, -11.4);
    group.add(sconce);
  }

  // 2. CURVED GOTHIC STONE COLONNADE ARCHES (exact symmetrical amphitheater flanking left & right!)
  const archAngles = [
    // Left flank viaduct sweeping from midground forward
    -2.54, -2.76, -2.98, 3.07, 2.85,
    // Right flank viaduct sweeping symmetrically
    -0.6, -0.38, -0.16, 0.08, 0.3,
  ];
  for (const a of archAngles) {
    const span = buildGothicArchSpan(stoneMat, darkStoneMat, 3.3, 5.2);
    span.position.set(Math.cos(a) * 14.2, -0.25, Math.sin(a) * 14.2);
    span.rotation.y = -a + Math.PI / 2;
    group.add(span);
  }

  // 3. FOUR GREEN-FLAME BRAZIER LANTERN TOWERS (exact cropped crests + glowing magical words of Doom!)
  const towerLights: THREE.PointLight[] = [];
  const allFlames: THREE.Mesh[] = [];

  const leftHeroTower = buildLanternTower(stoneMat, darkStoneMat, exactLeftCrestTex, leftScriptTex, flameMat, 1.0);
  leftHeroTower.group.position.set(-10.5, -0.25, -6.2);
  leftHeroTower.group.rotation.y = 0.64;
  group.add(leftHeroTower.group);
  towerLights.push(leftHeroTower.light);
  allFlames.push(...leftHeroTower.flames);

  const rightHeroTower = buildLanternTower(stoneMat, darkStoneMat, exactRightCrestTex, rightScriptTex, flameMat, 1.0);
  rightHeroTower.group.position.set(10.5, -0.25, -6.2);
  rightHeroTower.group.rotation.y = -0.64;
  group.add(rightHeroTower.group);
  towerLights.push(rightHeroTower.light);
  allFlames.push(...rightHeroTower.flames);

  // Mid-back flanking inner chasm pillars bearing exact Doom hooded mask + "DOOM REIGNS" magical incantation!
  const leftInnerPillar = buildLanternTower(stoneMat, darkStoneMat, exactDoomMainTex, centerScriptTex, flameMat, 0.72);
  leftInnerPillar.group.position.set(-6.9, -0.5, -13.2);
  leftInnerPillar.group.rotation.y = 0.32;
  group.add(leftInnerPillar.group);
  towerLights.push(leftInnerPillar.light);
  allFlames.push(...leftInnerPillar.flames);

  const rightInnerPillar = buildLanternTower(stoneMat, darkStoneMat, exactDoomMainTex, centerScriptTex, flameMat, 0.72);
  rightInnerPillar.group.position.set(6.9, -0.5, -13.2);
  rightInnerPillar.group.rotation.y = -0.32;
  group.add(rightInnerPillar.group);
  towerLights.push(rightInnerPillar.light);
  allFlames.push(...rightInnerPillar.flames);

  // Subtle base glowing green flames nestled around colonnade foot & chasm edge
  for (const [fx, fz, sc] of [
    [-12.8, -4.6, 1.2],
    [12.8, -4.6, 1.2],
    [-8.6, -12.8, 1.35],
    [8.6, -12.8, 1.35],
    [-4.4, -11.4, 0.75],
    [4.4, -11.4, 0.75],
  ]) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * sc, 2.2 * sc), flameMat);
    fl.position.set(fx, 0.7 * sc + (sc < 1 ? 1.3 : 0), fz);
    group.add(fl);
    allFlames.push(fl);
  }

  // 4. EXACT REFERENCE CASTLE DOOM CURVED PANORAMIC MATTE + DISTANT 3D MOUNTAIN HORIZON
  // Un-mirrored arc centered precisely so Doom's hooded face & cathedral spire sit dead center at x=0!
  const castleArcLen = 1.66;
  const castleArcStart = Math.PI - 0.405 * castleArcLen;
  const castleArcGeo = new THREE.CylinderGeometry(
    28.5,
    28.5,
    25.2,
    48,
    1,
    true,
    castleArcStart,
    castleArcLen,
  );
  const castleArcMat = new THREE.MeshBasicMaterial({
    map: exactCastleArcTex,
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.BackSide,
    color: new THREE.Color(0xd2f5df),
  });
  const castleArcMesh = new THREE.Mesh(castleArcGeo, castleArcMat);
  castleArcMesh.position.set(0, 11.8, 0);
  castleArcMesh.renderOrder = -1;
  group.add(castleArcMesh);

  // Far flanking 3D dark jagged mountain ridges wrapping around side & rear horizons for 360° orbit depth
  const peaks: Array<[number, number, number, number, number, number]> = [
    [-46, 5, -24, 22, 22, 0.16],
    [46, 5, -24, 22, 22, -0.16],
    [-58, 4, 8, 24, 20, 0.22],
    [58, 4, 8, 24, 20, -0.22],
    [-36, 4, 38, 22, 18, 0.15],
    [36, 4, 38, 22, 18, -0.15],
    [0, 5, 48, 26, 20, 0],
  ];
  for (const [mx, my, mz, mr, mh, rz] of peaks) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), mountainMat);
    peak.position.set(mx, my, mz);
    peak.rotation.z = rz;
    group.add(peak);
  }

  // Grounded rear emerald spire beacon lights echoing Castle Doom's exact fortress rim lighting
  for (const [bx, by, bz] of [
    [-8.5, 11.5, -25.5],
    [-4.8, 16.5, -26.2],
    [0, 18.8, -26.8],
    [4.8, 16.5, -26.2],
    [8.5, 11.5, -25.5],
  ]) {
    const beacon = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: 0x52ff96,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    beacon.position.set(bx, by, bz);
    beacon.scale.set(5.5, 5.5, 1);
    group.add(beacon);
  }
  void buildGothicSpire;

  // 5. DRAMATIC FORKED EMERALD THUNDER LIGHTNING BOLTS tearing past both flanks of the palace!
  const boltLeft = createForkedLightning(
    [
      [-16, 34, -27],
      [-12.8, 27.5, -26.5],
      [-10.2, 22.8, -26.5],
      [-7.8, 18.2, -26],
      [-6.2, 13.0, -26],
    ],
    [
      [
        [-12.8, 27.5, -26.5],
        [-16.5, 24.0, -27],
        [-19, 20.5, -27],
      ],
      [
        [-10.2, 22.8, -26.5],
        [-13.5, 19.2, -26.5],
      ],
      [
        [-7.8, 18.2, -26],
        [-4.8, 16.0, -26],
      ],
    ],
    0.2,
  );
  const boltRight = createForkedLightning(
    [
      [18.5, 33, -27.5],
      [14.8, 26.8, -27],
      [12.2, 22.5, -26.5],
      [9.2, 18.0, -26],
      [7.0, 12.8, -26],
    ],
    [
      [
        [14.8, 26.8, -27],
        [18.2, 22.8, -27.5],
        [20.2, 19.0, -27.5],
      ],
      [
        [12.2, 22.5, -26.5],
        [15.2, 18.0, -26.5],
      ],
    ],
    0.2,
  );
  group.add(boltLeft.group, boltRight.group);

  const thunderLight = new THREE.PointLight(0x7effad, 0, 95, 0.9);
  thunderLight.position.set(0, 30, -28);
  group.add(thunderLight);

  // 6. LOW BILLOWING EMERALD CHASM MIST right behind the stone staircase
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(16 + i * 2, 7.2), mistMat);
    mp.position.set((i - 2.5) * 4.5, 2.2 + (i % 2) * 1.1, -15.5 - (i % 3) * 3.5);
    group.add(mp);
  }

  const update = (elapsed: number, _delta: number, effectMult: number, ringMult: number) => {
    // DRAMATIC THUNDERING surges emerald lightning across the exact painted Castle Doom & courtyard!
    const cL = elapsed % 4.1;
    const flashL = cL < 0.14 ? 1.0 : cL > 0.22 && cL < 0.31 ? 0.78 : cL > 0.38 && cL < 0.45 ? 0.45 : 0.12;
    const cR = (elapsed + 2.05) % 4.6;
    const flashR = cR < 0.14 ? 1.0 : cR > 0.23 && cR < 0.32 ? 0.72 : 0.11;
    const stormPeak = Math.max(flashL, flashR);

    boltLeft.coreMats.forEach((m) => (m.opacity = flashL * 1.0 * Math.min(1.25, effectMult)));
    boltLeft.haloMats.forEach((m) => (m.opacity = flashL * 0.44 * Math.min(1.25, effectMult)));
    boltRight.coreMats.forEach((m) => (m.opacity = flashR * 1.0 * Math.min(1.25, effectMult)));
    boltRight.haloMats.forEach((m) => (m.opacity = flashR * 0.44 * Math.min(1.25, effectMult)));

    // Dynamic lightning illumination washing across Castle Doom and wet floor puddles
    thunderLight.intensity = stormPeak * 68 * effectMult;
    const lit = 0.86 + stormPeak * 0.32 * Math.min(1.3, effectMult);
    castleArcMat.color.setRGB(lit * 0.85, lit * 1.04, lit * 0.92);

    // Steady atmospheric flicker inside the green brazier lanterns
    towerLights.forEach((l, idx) => {
      l.intensity = 22 * (0.9 + Math.sin(elapsed * 5.2 + idx * 1.7) * 0.1) * effectMult;
    });
    allFlames.forEach((fl, idx) => {
      fl.scale.set(1 + Math.sin(elapsed * 4.5 + idx) * 0.05, 0.94 + Math.cos(elapsed * 5.8 + idx) * 0.09, 1);
    });

    // Subtle arcane floor script glow pulse
    floorMaterial.emissiveIntensity = ringMult * (0.96 + Math.sin(elapsed * 1.3) * 0.04 + stormPeak * 0.08);
    ringMats.forEach((m) => (m.emissiveIntensity = ringMult * (1.04 + stormPeak * 0.06)));
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      const m = (obj as THREE.Mesh).material;
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else if (m) m.dispose();
    });
  };

  return { group, update, dispose };
}
