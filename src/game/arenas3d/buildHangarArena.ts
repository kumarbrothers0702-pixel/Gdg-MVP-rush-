import * as THREE from 'three';
import type { ExtraArenaBuildResult } from './buildUltronArena';
import {
  createHangarBannerTexture,
  createHangarConsoleScreenTexture,
  createHangarDeckTextures,
  createHangarTurntableTextures,
  createHoloGlobeTexture,
  createSelectHeroSignTexture,
  createTowerLogoTexture,
  createVerticalDataStripTexture,
} from './hangarTextures';
import { createSoftGlowTexture } from './textures';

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

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createSwallowtailBannerGeometry(w: number, h: number, notchDepth: number): THREE.PlaneGeometry {
  const segX = 6;
  const segY = 12;
  const geo = new THREE.PlaneGeometry(w, h, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const normX = Math.abs(x) / (w * 0.5); // 0 center, 1 edges
    const tFromTop = (h * 0.5 - y) / h; // 0 top, 1 bottom
    // Taper gently at the bottom to a sharp pointed heraldic pennant matching the reference
    if (tFromTop > 0.72) {
      const p = (tFromTop - 0.72) / 0.28;
      // Pointed V-tip descending cleanly down the center
      const newY = y - (1 - normX) * notchDepth * p;
      pos.setY(i, newY);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildHeroSelectionHangar(maxAnisotropy: number): ExtraArenaBuildResult {
  const group = new THREE.Group();
  const rand = mulberry32(2028);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // --- Shared procedural textures ---
  const turntableTex = createHangarTurntableTextures(maxAnisotropy);
  trackTex(turntableTex.map);
  trackTex(turntableTex.emissiveMap);
  trackTex(turntableTex.roughnessMap);
  trackTex(turntableTex.bumpMap);

  const deckTex = createHangarDeckTextures(maxAnisotropy);
  trackTex(deckTex.map);
  trackTex(deckTex.roughnessMap);

  const bannerTex = trackTex(createHangarBannerTexture(maxAnisotropy));
  const selectSignTex = trackTex(createSelectHeroSignTexture(maxAnisotropy));
  const globeTex = trackTex(createHoloGlobeTexture(maxAnisotropy));
  const screenSuitTex = trackTex(createHangarConsoleScreenTexture('suit', maxAnisotropy));
  const screenVehicleTex = trackTex(createHangarConsoleScreenTexture('vehicle', maxAnisotropy));
  const screenKeyboardTex = trackTex(createHangarConsoleScreenTexture('keyboard', maxAnisotropy));
  const towerLogoTex = trackTex(createTowerLogoTexture());
  const dataStripTex = trackTex(createVerticalDataStripTexture());
  const glowTex = trackTex(createSoftGlowTexture('rgba(255, 255, 255, 1)', 'rgba(220, 238, 255, 0.45)'));

  // --- Shared PBR materials ---
  const darkArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e242e,
      metalness: 0.78,
      roughness: 0.38,
    }),
  );

  const midSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x384150,
      metalness: 0.84,
      roughness: 0.3,
    }),
  );

  const brushedTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c687a,
      metalness: 0.9,
      roughness: 0.24,
    }),
  );

  const wallDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x151922,
      metalness: 0.7,
      roughness: 0.48,
    }),
  );

  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x70e0ff,
      emissive: 0x20b8ff,
      emissiveIntensity: 2.3,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const whiteCyanLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6f8ff,
      emissive: 0x9de6ff,
      emissiveIntensity: 2.6,
      roughness: 0.15,
      metalness: 0.05,
    }),
  );

  const amberGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc066,
      emissive: 0xff7b1c,
      emissiveIntensity: 2.4,
      roughness: 0.22,
      metalness: 0.1,
    }),
  );

  const crimsonGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5961,
      emissive: 0xf51c27,
      emissiveIntensity: 2.3,
      roughness: 0.22,
      metalness: 0.1,
    }),
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9fd8ff,
      metalness: 0.05,
      roughness: 0.06,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2d8ee,
      metalness: 0.08,
      roughness: 0.08,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const deckY = -0.14;

  // =========================================================================
  // 1. OUTER HANGAR FLOOR & CENTRAL CYAN AVENGERS "A" TURNTABLE (heroes at y=0)
  // =========================================================================
  const outerFloor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(14.8, 15.2, 0.24, 64)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: deckTex.map,
        roughnessMap: deckTex.roughnessMap,
        metalness: 0.72,
        roughness: 0.34,
      }),
    ),
  );
  outerFloor.position.y = deckY - 0.12;
  outerFloor.receiveShadow = true;
  group.add(outerFloor);

  // Subtle floor radial seam ring framing the turntable pit
  const pitRim = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(5.85, 6.28, 64)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x262d38,
        metalness: 0.85,
        roughness: 0.3,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
  );
  pitRim.rotation.x = -Math.PI / 2;
  pitRim.position.y = deckY + 0.008;
  pitRim.receiveShadow = true;
  group.add(pitRim);

  // Central hero turntable deck — top surface sits EXACTLY at y = 0 for hero feet
  const turntableMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: turntableTex.map,
      emissive: new THREE.Color(0x56d4ff),
      emissiveMap: turntableTex.emissiveMap,
      emissiveIntensity: 2.0,
      roughnessMap: turntableTex.roughnessMap,
      bumpMap: turntableTex.bumpMap,
      bumpScale: 0.025,
      metalness: 0.76,
      roughness: 0.26,
    }),
  );

  const turntableDisk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.65, 4.78, 0.14, 64)),
    [darkArmorMat, turntableMat, darkArmorMat],
  );
  turntableDisk.position.y = -0.07;
  turntableDisk.receiveShadow = true;
  group.add(turntableDisk);

  // Stepped outer beveled metallic collar sloping from y = -0.01 (r=4.74) down to deckY (r=5.82)
  const collarProfile = [
    new THREE.Vector2(4.68, -0.015),
    new THREE.Vector2(4.84, -0.015),
    new THREE.Vector2(5.1, -0.065),
    new THREE.Vector2(5.58, -0.075),
    new THREE.Vector2(5.84, deckY),
    new THREE.Vector2(4.68, deckY),
  ];
  const collarGeo = trackGeo(new THREE.LatheGeometry(collarProfile, 64));
  const collarMesh = new THREE.Mesh(collarGeo, midSteelMat);
  collarMesh.receiveShadow = true;
  collarMesh.castShadow = true;
  group.add(collarMesh);

  // Subtle physical cyan halo ring right on outer turntable rim
  const outerCyanRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.78, 0.032, 10, 72)),
    cyanGlowMat,
  );
  outerCyanRing.rotation.x = Math.PI / 2;
  outerCyanRing.position.y = -0.01;
  group.add(outerCyanRing);

  // 8 Amber-orange glowing bar vents embedded around the beveled collar + outer cyan floor slots
  const amberVentGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.042, 0.16));
  const ventFrameGeo = trackGeo(new THREE.BoxGeometry(1.26, 0.045, 0.24));
  const outerCyanSlotGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.025, 0.12));

  for (let i = 0; i < 8; i++) {
    const angle = Math.PI / 8 + (i * Math.PI) / 4;
    const vx = Math.sin(angle) * 5.28;
    const vz = Math.cos(angle) * 5.28;

    const frame = new THREE.Mesh(ventFrameGeo, darkArmorMat);
    frame.position.set(vx, -0.078, vz);
    frame.rotation.y = angle;
    frame.rotation.x = 0.08;
    group.add(frame);

    const bar = new THREE.Mesh(amberVentGeo, amberGlowMat);
    bar.position.set(vx, -0.064, vz);
    bar.rotation.y = angle;
    bar.rotation.x = 0.08;
    group.add(bar);

    // Outer recessed cyan floor accent strip between amber vents
    const cAngle = (i * Math.PI) / 4;
    const cx = Math.sin(cAngle) * 6.08;
    const cz = Math.cos(cAngle) * 6.08;
    const cBar = new THREE.Mesh(outerCyanSlotGeo, cyanGlowMat);
    cBar.position.set(cx, deckY + 0.012, cz);
    cBar.rotation.y = cAngle;
    group.add(cBar);
  }

  // Foreground Left & Right armored curbs with glowing CRIMSON horizontal strips & cyan slots
  for (const side of [-1, 1]) {
    const curb = new THREE.Group();
    curb.position.set(side * 5.35, deckY, 6.45);
    curb.rotation.y = side * -0.58;

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.34, 0.72)), darkArmorMat);
    base.position.set(0, 0.17, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    curb.add(base);

    const bevelCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.46, 0.1, 0.56)), brushedTrimMat);
    bevelCap.position.set(0, 0.36, 0);
    curb.add(bevelCap);

    // Crimson glowing side accent facing center/viewer
    const redStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.24, 0.065, 0.05)),
      crimsonGlowMat,
    );
    redStrip.position.set(0, 0.24, -0.365);
    curb.add(redStrip);

    // Recessed cyan light slot embedded in the floor just inside the curb
    const floorSlot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.4, 0.024, 0.18)),
      cyanGlowMat,
    );
    floorSlot.position.set(side * -0.2, 0.012, -0.92);
    curb.add(floorSlot);

    group.add(curb);
  }

  // =========================================================================
  // 2. CURVED PANORAMIC OBSERVATION WINDOW, MULLIONS & TWIN FLOOR BOLLARDS
  // =========================================================================
  const winR = 9.9;
  const winHalfAngle = THREE.MathUtils.degToRad(56); // 112° sweeping sunset bay

  // Curved lower window sill bulkhead (y = deckY..1.05)
  const sillArcGeo = trackGeo(
    new THREE.CylinderGeometry(winR + 0.15, winR + 0.15, 1.18, 36, 1, true, Math.PI - winHalfAngle, winHalfAngle * 2),
  );
  const sillInner = new THREE.Mesh(
    sillArcGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e242f,
        metalness: 0.78,
        roughness: 0.34,
        side: THREE.BackSide,
      }),
    ),
  );
  sillInner.position.y = deckY + 0.59;
  group.add(sillInner);

  // Curved lower sill top ledge
  const sillLedge = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(winR, 0.18, 8, 36, winHalfAngle * 2)),
    midSteelMat,
  );
  sillLedge.rotation.x = Math.PI / 2;
  sillLedge.rotation.z = Math.PI * 1.5 - winHalfAngle;
  sillLedge.position.y = deckY + 1.18;
  group.add(sillLedge);

  // Curved upper window header fascia (y = 5.95..7.9)
  const headerArcGeo = trackGeo(
    new THREE.CylinderGeometry(winR + 0.15, winR + 0.15, 2.2, 36, 1, true, Math.PI - winHalfAngle, winHalfAngle * 2),
  );
  const headerInner = new THREE.Mesh(
    headerArcGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x161b24,
        metalness: 0.75,
        roughness: 0.4,
        side: THREE.BackSide,
      }),
    ),
  );
  headerInner.position.y = 7.05;
  group.add(headerInner);

  // Subtle curved bottom trim strip on upper header
  const headerLip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(winR - 0.06, 0.14, 8, 36, winHalfAngle * 2)),
    midSteelMat,
  );
  headerLip.rotation.x = Math.PI / 2;
  headerLip.rotation.z = Math.PI * 1.5 - winHalfAngle;
  headerLip.position.y = 5.98;
  group.add(headerLip);

  // Panoramic curved tinted glass sheet
  const glassPaneGeo = trackGeo(
    new THREE.CylinderGeometry(winR + 0.08, winR + 0.08, 4.95, 36, 1, true, Math.PI - winHalfAngle, winHalfAngle * 2),
  );
  const windowPane = new THREE.Mesh(glassPaneGeo, windowGlassMat);
  windowPane.position.y = 3.5;
  windowPane.renderOrder = 2;
  group.add(windowPane);

  // 5 slanted armored steel mullions dividing the panoramic view into 4 sleek glass bays
  const mullionAngles = [-54, -29, -10.5, 10.5, 29, 54].map((deg) => THREE.MathUtils.degToRad(deg));
  mullionAngles.forEach((ang, idx) => {
    const isOuter = idx === 0 || idx === mullionAngles.length - 1;
    const isInner = idx === 2 || idx === 3;
    const mx = Math.sin(ang) * (winR - 0.06);
    const mz = -Math.cos(ang) * (winR - 0.06);

    const mullion = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          isOuter ? 0.65 : isInner ? 0.24 : 0.28,
          5.35,
          isOuter ? 0.85 : 0.38,
        ),
      ),
      isOuter ? wallDarkMat : darkArmorMat,
    );
    mullion.position.set(mx, 3.55, mz);
    mullion.rotation.y = -ang;
    // Slight inward futuristic trapezoidal cant matching the reference image
    if (!isOuter) {
      mullion.rotation.z = ang < 0 ? -0.11 : 0.11;
    }
    mullion.castShadow = true;
    group.add(mullion);
  });

  // Twin armored floor spotlight / generator bollards near the window sill (with amber vertical vents!)
  for (const side of [-1, 1]) {
    const bollard = new THREE.Group();
    bollard.position.set(side * 3.0, deckY, -8.55);
    bollard.rotation.y = side * 0.28;

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 1.15, 0.72)), darkArmorMat);
    body.position.y = 0.58;
    body.castShadow = true;
    bollard.add(body);

    const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.28, 0.58)), midSteelMat);
    hood.position.y = 1.24;
    bollard.add(hood);

    // Three vertical amber vents facing into the hangar
    for (let v = -1; v <= 1; v++) {
      const vent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.36, 0.05)), amberGlowMat);
      vent.position.set(v * 0.16, 0.52, 0.37);
      bollard.add(vent);
    }

    // Small warm orange glow sprite on the floor right around bollard
    const pool = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xff8a2b,
          transparent: true,
          opacity: 0.32,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    pool.position.set(0, 0.45, 0.45);
    pool.scale.set(2.4, 1.8, 1);
    bollard.add(pool);

    group.add(bollard);
  }

  // =========================================================================
  // 3. ENCLOSED 360° HANGAR BULKHEAD WALLS & REAR BLAST DOORS
  // =========================================================================
  // Split left/right/rear enclosure around the window opening
  const backArcStart = THREE.MathUtils.degToRad(55);
  const backArcLen = Math.PI * 2 - winHalfAngle * 2;
  const enclosureWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(10.8, 10.8, 9.0, 48, 1, true, Math.PI + winHalfAngle, backArcLen)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x131720,
        metalness: 0.72,
        roughness: 0.45,
        side: THREE.BackSide,
      }),
    ),
  );
  enclosureWall.position.y = 4.2;
  group.add(enclosureWall);

  // Structural vertical armored ribs encircling the hangar interior walls (skipping the window bay)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    // Skip angles inside the front window cone (-56° .. +56° around -Z, where a=PI is -Z)
    const diffFromWin = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)));
    if (diffFromWin < backArcStart) continue;

    const rx = Math.sin(a) * 10.45;
    const rz = Math.cos(a) * 10.45;
    const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 8.6, 0.78)), darkArmorMat);
    rib.position.set(rx, 4.15, rz);
    rib.rotation.y = a;
    group.add(rib);

    // Subtle vertical cyan accent bar on rear bulkhead pillars
    if (Math.cos(a) > 0.35 && i % 2 === 0) {
      const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 4.2, 0.08)), cyanGlowMat);
      strip.position.set(Math.sin(a) * 10.02, 2.9, Math.cos(a) * 10.02);
      strip.rotation.y = a;
      group.add(strip);
    }
  }

  // Rear Hangar Blast Door detail assembly (at z = +10.2) for polished Reverse view
  const rearDoorGroup = new THREE.Group();
  rearDoorGroup.position.set(0, deckY, 10.25);
  const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 6.2, 0.5)), midSteelMat);
  doorFrame.position.y = 3.1;
  rearDoorGroup.add(doorFrame);
  for (const s of [-1, 1]) {
    const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 5.4, 0.58)), darkArmorMat);
    leaf.position.set(s * 1.56, 2.75, -0.05);
    rearDoorGroup.add(leaf);
    const doorAmber = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.8, 0.08)), amberGlowMat);
    doorAmber.position.set(s * 0.25, 2.8, -0.36);
    rearDoorGroup.add(doorAmber);
  }
  const doorHeaderGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.12, 0.12)), cyanGlowMat);
  doorHeaderGlow.position.set(0, 5.85, -0.32);
  rearDoorGroup.add(doorHeaderGlow);
  group.add(rearDoorGroup);

  // Diagonal glowing AMBER wall sconces high on far-left & far-right bulkheads
  for (const side of [-1, 1]) {
    const sconce = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.14, 0.12)), amberGlowMat);
    sconce.position.set(side * 9.55, 6.18, -3.55);
    sconce.rotation.y = side * (Math.PI / 2 - 0.34);
    sconce.rotation.z = side * -0.14;
    group.add(sconce);

    const sconceHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.25, 0.26, 0.16)), darkArmorMat);
    sconceHousing.position.set(side * 9.63, 6.18, -3.55);
    sconceHousing.rotation.y = side * (Math.PI / 2 - 0.34);
    sconceHousing.rotation.z = side * -0.14;
    group.add(sconceHousing);
  }

  // Far-left vertical telemetry data strip panel (seen in top-left wall edge of reference)
  const leftDataStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.75, 3.8)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: dataStripTex,
        transparent: true,
        opacity: 0.9,
      }),
    ),
  );
  leftDataStrip.position.set(-9.82, 5.35, -3.15);
  leftDataStrip.rotation.y = Math.PI * 0.42;
  group.add(leftDataStrip);

  // =========================================================================
  // 4. CEILING: STEPPED TURBINE SKYLIGHT, AMBER RING, CYAN COVE ARCS & DOWNLIGHTS
  // =========================================================================
  const ceilingSlab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.4, 11.4, 0.6, 48)),
    wallDarkMat,
  );
  ceilingSlab.position.y = 8.45;
  group.add(ceilingSlab);

  // Outer armored turbine housing ring
  const turbineOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.65, 0.48, 12, 64)),
    darkArmorMat,
  );
  turbineOuter.rotation.x = Math.PI / 2;
  turbineOuter.position.y = 7.75;
  group.add(turbineOuter);

  const turbineMid = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.75, 0.3, 12, 64)),
    midSteelMat,
  );
  turbineMid.rotation.x = Math.PI / 2;
  turbineMid.position.y = 7.62;
  group.add(turbineMid);

  // 12 segmented glowing AMBER-ORANGE turbine ring light arcs
  for (let i = 0; i < 12; i++) {
    const startAngle = (i / 12) * Math.PI * 2 + 0.05;
    const arcLen = (Math.PI * 2) / 12 - 0.1;
    const seg = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(3.85, 0.11, 8, 10, arcLen)),
      amberGlowMat,
    );
    seg.rotation.x = Math.PI / 2;
    seg.rotation.z = startAngle;
    seg.position.y = 7.36;
    group.add(seg);

    // Radial dark steel structural strut
    const spokeA = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.24, 1.4)), darkArmorMat);
    spoke.position.set(Math.sin(spokeA) * 4.2, 7.65, Math.cos(spokeA) * 4.2);
    spoke.rotation.y = spokeA;
    group.add(spoke);
  }

  // Bright white-cyan central overhead skylight disk
  const centralSkylight = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.35, 2.35, 0.12, 48)),
    whiteCyanLightMat,
  );
  centralSkylight.position.y = 7.55;
  group.add(centralSkylight);

  const skylightTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.45, 0.14, 10, 48)),
    darkArmorMat,
  );
  skylightTrim.rotation.x = Math.PI / 2;
  skylightTrim.position.y = 7.5;
  group.add(skylightTrim);

  // Curved cyan ceiling cove arc strips flanking left & right upper ceiling
  for (const side of [-1, 1]) {
    const coveArc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(8.9, 0.14, 8, 28, Math.PI * 0.44)),
      cyanGlowMat,
    );
    coveArc.rotation.x = Math.PI / 2;
    coveArc.rotation.z = side === -1 ? Math.PI * 0.78 : -Math.PI * 0.22;
    coveArc.position.y = 7.75;
    group.add(coveArc);
  }

  // 4 Recessed square cyan ceiling downlights flanking the turbine ring
  for (const [lx, lz] of [
    [-5.05, -5.5],
    [5.05, -5.5],
    [-5.05, 4.8],
    [5.05, 4.8],
  ]) {
    const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.12, 0.72)), darkArmorMat);
    housing.position.set(lx, 8.08, lz);
    group.add(housing);
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.06, 0.48)), cyanGlowMat);
    panel.position.set(lx, 8.02, lz);
    group.add(panel);
  }

  // =========================================================================
  // 5. TALL CRIMSON AVENGERS "A" BANNERS & FLOATING "SELECT YOUR HERO" SIGN
  // =========================================================================
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.85,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
  );
  const bannerMeshes: THREE.Mesh[] = [];
  const bannerBaseGeo = trackGeo(createSwallowtailBannerGeometry(1.52, 3.65, 0.68));

  for (const side of [-1, 1]) {
    const bg = new THREE.Group();
    bg.position.set(side * 5.75, 7.15, -6.95);
    bg.rotation.y = side * -0.32;

    const hangerBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.82, 12)), brushedTrimMat);
    hangerBar.rotation.z = Math.PI / 2;
    bg.add(hangerBar);

    const cloth = new THREE.Mesh(bannerBaseGeo, bannerMat);
    cloth.position.y = -1.85;
    bg.add(cloth);
    bannerMeshes.push(cloth);

    group.add(bg);
  }

  // Floating Hexagonal "SELECT YOUR HERO" futuristic sign
  const signGroup = new THREE.Group();
  signGroup.position.set(0, 5.28, -6.15);

  const signBackplate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.5, 1.16, 0.14)),
    darkArmorMat,
  );
  signBackplate.position.z = -0.09;
  signGroup.add(signBackplate);

  const signFaceMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: selectSignTex,
      transparent: true,
      depthWrite: true,
    }),
  );
  const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.35, 1.58)), signFaceMat);
  signFace.renderOrder = 3;
  signGroup.add(signFace);

  // Subtle back-glow bar echoing the crimson & amber edge accents
  const signAmberRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.06, 0.08)), amberGlowMat);
  signAmberRim.position.set(0, -0.52, -0.04);
  signGroup.add(signAmberRim);

  for (const s of [-1, 1]) {
    const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 8)), midSteelMat);
    strut.position.set(s * 1.9, 1.65, -0.14);
    signGroup.add(strut);
  }
  group.add(signGroup);

  // =========================================================================
  // 6. LEFT CORNER: HOLOGRAPHIC EARTH GLOBE, DUAL-MONITOR DESK & PODIUM
  // =========================================================================
  const globeGroup = new THREE.Group();
  globeGroup.position.set(-8.05, 4.25, -4.1);
  globeGroup.rotation.y = Math.PI * 0.28;

  const globeCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.08, 36, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0a4a7c,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    ),
  );
  globeCore.renderOrder = 3;
  globeGroup.add(globeCore);

  const globeShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.14, 36, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: globeTex,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  globeShell.renderOrder = 4;
  globeGroup.add(globeShell);

  const globeHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x2cc8ff,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  globeHalo.scale.set(6.4, 6.4, 1);
  globeGroup.add(globeHalo);

  // Orbital holographic bracket rings spinning around the globe
  const holoRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x6ce0ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const orbRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.44, 0.025, 8, 64)), holoRingMat);
  orbRing1.rotation.set(0.32, 0.4, 0.15);
  globeGroup.add(orbRing1);

  const orbRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.58, 0.018, 8, 64, Math.PI * 1.45)), holoRingMat);
  orbRing2.rotation.set(-0.68, 0.25, 0.9);
  globeGroup.add(orbRing2);

  group.add(globeGroup);

  // Long dark metallic tactical console table w/ twin glowing cyan blueprint monitors
  const consoleDesk = new THREE.Group();
  consoleDesk.position.set(-7.15, deckY, -1.6);
  consoleDesk.rotation.y = Math.PI * 0.36;

  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.16, 1.38)), midSteelMat);
  deskTop.position.y = 1.18;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  consoleDesk.add(deskTop);

  for (const s of [-1.65, 1.65]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 1.12, 1.05)), darkArmorMat);
    leg.position.set(s, 0.56, 0);
    leg.castShadow = true;
    consoleDesk.add(leg);
  }

  const underStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.055, 0.06)), cyanGlowMat);
  underStrip.position.set(0, 0.12, 0.56);
  consoleDesk.add(underStrip);

  const frontLipStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.15, 0.04, 0.05)), cyanGlowMat);
  frontLipStrip.position.set(0, 1.14, 0.7);
  consoleDesk.add(frontLipStrip);

  // Two wide cyan monitors side-by-side (suit schematic & vehicle/jet schematic)
  const monConfigs: Array<{ x: number; rotY: number; tex: THREE.CanvasTexture }> = [
    { x: -1.04, rotY: 0.1, tex: screenSuitTex },
    { x: 1.04, rotY: -0.08, tex: screenVehicleTex },
  ];
  monConfigs.forEach(({ x, rotY, tex }) => {
    const mon = new THREE.Group();
    mon.position.set(x, 1.88, -0.08);
    mon.rotation.y = rotY;

    const stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.62, 0.14)), darkArmorMat);
    stand.position.set(0, -0.42, -0.05);
    mon.add(stand);

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 1.14, 0.08)), darkArmorMat);
    mon.add(frame);

    const scr = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.76, 1.02)),
      trackMat(new THREE.MeshBasicMaterial({ map: tex })),
    );
    scr.position.z = 0.046;
    mon.add(scr);

    consoleDesk.add(mon);
  });
  group.add(consoleDesk);

  // Foreground-left angled workstation podium with illuminated keyboard screen
  const podium = new THREE.Group();
  podium.position.set(-7.9, deckY, 2.35);
  podium.rotation.y = Math.PI * 0.42;

  const podBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.06, 1.15)), darkArmorMat);
  podBase.position.y = 0.53;
  podBase.castShadow = true;
  podium.add(podBase);

  const podGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.05, 0.06)), cyanGlowMat);
  podGlow.position.set(0, 0.09, 0.585);
  podium.add(podGlow);

  const podTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.14, 1.24)), midSteelMat);
  podTop.position.set(0, 1.12, 0.04);
  podTop.rotation.x = 0.24;
  podium.add(podTop);

  const podScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.68, 0.96)),
    trackMat(new THREE.MeshBasicMaterial({ map: screenKeyboardTex })),
  );
  podScreen.position.set(0, 1.21, 0.06);
  podScreen.rotation.x = -Math.PI / 2 + 0.24;
  podium.add(podScreen);

  const podDisplay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.56, 0.88)),
    trackMat(new THREE.MeshBasicMaterial({ map: screenSuitTex, transparent: true, opacity: 0.92 })),
  );
  podDisplay.position.set(0, 1.66, -0.45);
  podDisplay.rotation.x = -0.18;
  podium.add(podDisplay);

  const podDisplayFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.64, 0.96, 0.07)), darkArmorMat);
  podDisplayFrame.position.set(0, 1.65, -0.49);
  podDisplayFrame.rotation.x = -0.18;
  podium.add(podDisplayFrame);

  group.add(podium);

  // =========================================================================
  // 7. RIGHT CORNER: 3 ILLUMINATED RELIC DISPLAY CASES (Arc Reactor, Shield, Mjolnir)
  // =========================================================================
  const alcoveBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 5.2, 8.6)), wallDarkMat);
  alcoveBack.position.set(9.4, deckY + 2.6, -1.6);
  alcoveBack.rotation.y = 0.08;
  group.add(alcoveBack);

  const alcoveHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.45, 8.8)), darkArmorMat);
  alcoveHeader.position.set(8.8, deckY + 4.95, -1.6);
  alcoveHeader.rotation.y = 0.08;
  group.add(alcoveHeader);

  // Overhead horizontal amber trim & armored pipe conduit along the alcove cornice
  const alcoveAmber = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 7.6)), amberGlowMat);
  alcoveAmber.position.set(7.68, deckY + 4.86, -1.6);
  alcoveAmber.rotation.y = 0.08;
  group.add(alcoveAmber);

  for (let p = 0; p < 2; p++) {
    const pipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 8.2, 12)), brushedTrimMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.rotation.z = -0.08;
    pipe.position.set(8.3 + p * 0.34, deckY + 5.26 + p * 0.16, -1.6);
    group.add(pipe);
  }

  // Case builder helper
  const relicObjects: THREE.Object3D[] = [];
  const createDisplayCase = (x: number, z: number, rotY: number) => {
    const c = new THREE.Group();
    c.position.set(x, deckY, z);
    c.rotation.y = rotY;

    // Lower armored base plinth
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.72, 1.38)), darkArmorMat);
    base.position.y = 0.36;
    base.castShadow = true;
    base.receiveShadow = true;
    c.add(base);

    // Amber glowing floor strip right at bottom front of each display case
    const amberStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.065, 0.06)), amberGlowMat);
    amberStrip.position.set(0, 0.09, 0.7);
    c.add(amberStrip);

    // Inner glowing cyan base floor plate
    const floorGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.05, 1.16)), cyanGlowMat);
    floorGlow.position.set(0, 0.73, 0);
    c.add(floorGlow);

    // Upper armored cap + white-cyan LED bar
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.02, 0.36, 1.44)), darkArmorMat);
    cap.position.y = 4.18;
    c.add(cap);
    const ledBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.06, 0.12)), whiteCyanLightMat);
    ledBar.position.set(0, 3.98, 0.3);
    c.add(ledBar);

    // 4 Corner steel frame posts with subtle vertical cyan inner edges
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 3.32, 0.11)), midSteelMat);
        post.position.set(sx * 0.9, 2.38, sz * 0.61);
        c.add(post);
      }
      const vGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 3.16, 0.032)), cyanGlowMat);
      vGlow.position.set(sx * 0.83, 2.38, -0.54);
      c.add(vGlow);
    }

    // Back dark glass panel & clear front/side display glass
    const backWall = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.72, 3.22)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0b1622,
          emissive: 0x0a2b4a,
          emissiveIntensity: 0.75,
          roughness: 0.3,
          metalness: 0.7,
        }),
      ),
    );
    backWall.position.set(0, 2.36, -0.57);
    c.add(backWall);

    const glassFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.72, 3.2)), glassMat);
    glassFront.position.set(0, 2.36, 0.61);
    glassFront.renderOrder = 4;
    c.add(glassFront);

    for (const s of [-1, 1]) {
      const sideG = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.14, 3.2)), glassMat);
      sideG.position.set(s * 0.9, 2.36, 0);
      sideG.rotation.y = Math.PI / 2;
      sideG.renderOrder = 4;
      c.add(sideG);
    }

    // Subtle interior illumination sprite
    const interiorGlow = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0x4ccbff,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    interiorGlow.position.set(0, 2.25, -0.2);
    interiorGlow.scale.set(2.8, 3.8, 1);
    c.add(interiorGlow);

    group.add(c);
    return c;
  };

  // --- Case 1 (Back-Right): Iron Man Arc Reactor ---
  const caseArc = createDisplayCase(7.35, -4.35, -Math.PI * 0.42);
  const arcPivot = new THREE.Group();
  arcPivot.position.set(0, 2.35, 0);

  const arcOuterRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.085, 16, 36)), brushedTrimMat);
  arcPivot.add(arcOuterRing);

  const arcInnerGlow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.048, 12, 36)), whiteCyanLightMat);
  arcPivot.add(arcInnerGlow);

  // 10 radial copper/dark-steel electromagnetic coils
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const coil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.2, 0.14)), midSteelMat);
    coil.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0.02);
    coil.rotation.z = a;
    arcPivot.add(coil);
  }

  // Iconic inverted glowing cyan triangular core
  const triShape = new THREE.Shape();
  triShape.moveTo(0, -0.34);
  triShape.lineTo(0.32, 0.22);
  triShape.lineTo(-0.32, 0.22);
  triShape.closePath();
  const triGeo = trackGeo(new THREE.ExtrudeGeometry(triShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }));
  triGeo.center();
  const triCore = new THREE.Mesh(triGeo, whiteCyanLightMat);
  triCore.position.z = 0.04;
  arcPivot.add(triCore);

  caseArc.add(arcPivot);
  relicObjects.push(arcPivot);

  // --- Case 2 (Middle-Right): Captain America Vibranium Shield ---
  const caseShield = createDisplayCase(7.72, -1.62, -Math.PI * 0.48);
  const shieldPivot = new THREE.Group();
  shieldPivot.position.set(0, 2.38, 0.05);

  const redShieldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb81924, metalness: 0.78, roughness: 0.22 }));
  const silverShieldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.92, roughness: 0.18 }));
  const blueShieldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16428c, metalness: 0.78, roughness: 0.22 }));

  const sLayers: Array<[number, number, THREE.Material]> = [
    [0.84, 0.05, redShieldMat],
    [0.67, 0.065, silverShieldMat],
    [0.5, 0.08, redShieldMat],
    [0.34, 0.095, blueShieldMat],
  ];
  sLayers.forEach(([r, d, m]) => {
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, d, 40)), m);
    disc.rotation.x = Math.PI / 2;
    shieldPivot.add(disc);
  });

  // Raised 3D 5-pointed star emblem
  const starGeo = trackGeo(
    new THREE.ExtrudeGeometry(createStarShape(0.3, 0.12), {
      depth: 0.045,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.015,
    }),
  );
  starGeo.center();
  const starMesh = new THREE.Mesh(starGeo, silverShieldMat);
  starMesh.position.z = 0.062;
  shieldPivot.add(starMesh);

  caseShield.add(shieldPivot);
  relicObjects.push(shieldPivot);

  // --- Case 3 (Front-Right): Thor's Mjolnir on Tiered Pedestal ---
  const caseHammer = createDisplayCase(7.92, 1.15, -Math.PI * 0.54);
  const mjolnirPedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.85, 0.68)), midSteelMat);
  mjolnirPedestal.position.set(0, 1.15, 0);
  caseHammer.add(mjolnirPedestal);

  const mjolnirGroup = new THREE.Group();
  mjolnirGroup.position.set(0, 2.55, 0);

  // Leather wrapped handle + pommel cap
  const leatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.78, metalness: 0.12 }));
  const uruMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.92, roughness: 0.24 }));

  const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.092, 1.38, 16)), leatherMat);
  handle.position.y = -0.35;
  mjolnirGroup.add(handle);

  // Grip wraps / silver rings
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.094, 0.016, 8, 16)), uruMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.82 + i * 0.16;
    mjolnirGroup.add(ring);
  }
  const pommel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.1, 0.16, 16)), uruMat);
  pommel.position.y = -1.04;
  mjolnirGroup.add(pommel);

  // Beveled Uru Hammer Head
  const headGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.64, 0.64));
  const head = new THREE.Mesh(headGeo, uruMat);
  head.position.y = 0.42;
  mjolnirGroup.add(head);

  for (const s of [-1, 1]) {
    const capFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.56, 0.56)), brushedTrimMat);
    capFace.position.set(s * 0.6, 0.42, 0);
    mjolnirGroup.add(capFace);
  }
  const topKnob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 0.09, 12)), brushedTrimMat);
  topKnob.position.y = 0.77;
  mjolnirGroup.add(topKnob);

  caseHammer.add(mjolnirGroup);
  relicObjects.push(mjolnirGroup);

  // =========================================================================
  // 8. 3D SUNSET METROPOLIS SKYLINE & AVENGERS TOWER OUTSIDE THE WINDOW
  // =========================================================================
  const cityGroup = new THREE.Group();
  cityGroup.position.set(0, -4.6, 0);

  // Atmospheric city deck plane below skyline
  const cityGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(140, 80)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x1a1c28,
        fog: true,
      }),
    ),
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, -0.5, -36);
  cityGroup.add(cityGround);

  // Hero AVENGERS TOWER (right-of-center behind the panoramic window!)
  const tower = new THREE.Group();
  tower.position.set(3.4, 0, -29.0);

  const towerBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262e3d,
      metalness: 0.85,
      roughness: 0.28,
    }),
  );
  const towerGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b4d68,
      emissive: 0x233857,
      emissiveIntensity: 0.8,
      metalness: 0.9,
      roughness: 0.15,
    }),
  );

  // Rounded multi-tier campus podium base
  const podium1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.9, 2.8, 12)), towerBodyMat);
  podium1.position.y = 1.4;
  tower.add(podium1);
  const podium2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.6, 1.8, 12)), towerGlassMat);
  podium2.position.y = 3.6;
  tower.add(podium2);

  // Tapered main core shaft
  const coreShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 2.75, 13.5, 6)), towerGlassMat);
  coreShaft.position.y = 7.6;
  tower.add(coreShaft);

  // Flanking angled structural buttress fins
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 12.2, 1.4)), towerBodyMat);
    fin.position.set(s * 2.05, 6.9, 0.2);
    fin.rotation.z = s * 0.14;
    tower.add(fin);

    // Glowing vertical ice-blue structural edge seam
    const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 11.4, 0.14)), whiteCyanLightMat);
    seam.position.set(s * 1.45, 7.2, 1.15);
    seam.rotation.z = s * 0.12;
    tower.add(seam);
  }

  // Upper landing deck & needle antenna spire
  const spireDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.55, 2.4)), towerBodyMat);
  spireDeck.position.set(0, 14.3, 0);
  tower.add(spireDeck);

  const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.28, 5.2, 8)), brushedTrimMat);
  spire.position.set(0, 17.0, 0);
  tower.add(spire);

  // Glowing cyan AVENGERS "A" crest on front face of Avengers Tower
  const towerCrest = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.6, 2.6)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: towerLogoTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  towerCrest.position.set(0, 9.2, 2.15);
  tower.add(towerCrest);

  // Warm sunset rim glow behind base of tower
  const towerWarmHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffa652,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  towerWarmHalo.position.set(6.5, 8.2, -5.0);
  towerWarmHalo.scale.set(22, 14, 1);
  tower.add(towerWarmHalo);

  cityGroup.add(tower);

  // Surrounding panoramic skyscraper silhouettes (InstancedMesh + lit windows)
  const bldgCount = 34;
  const bldgGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const bldgMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d2331,
      metalness: 0.65,
      roughness: 0.45,
    }),
  );
  const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < bldgCount; i++) {
    const spreadX = -32 + (i / (bldgCount - 1)) * 64 + (rand() - 0.5) * 2.2;
    // Leave clean air corridor around Avengers Tower
    const nearTower = Math.abs(spreadX - 3.4) < 5.0;
    const zPos = nearTower ? -41 - rand() * 8 : -22 - rand() * 20;
    const w = 1.6 + rand() * 3.0;
    const d = 1.6 + rand() * 2.8;
    const h = nearTower ? 3.5 + rand() * 4.5 : 3.2 + rand() * 9.8;
    dummy.position.set(spreadX, h * 0.5, zPos);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, (rand() - 0.5) * 0.25, 0);
    dummy.updateMatrix();
    bldgInst.setMatrixAt(i, dummy.matrix);
  }
  bldgInst.instanceMatrix.needsUpdate = true;
  bldgInst.computeBoundingSphere();
  cityGroup.add(bldgInst);

  // Tiny warm lit skyline window strips on foreground skyscrapers
  const winCount = 85;
  const winGeo = trackGeo(new THREE.PlaneGeometry(0.45, 0.14));
  const winMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffc478,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const winInst = new THREE.InstancedMesh(winGeo, winMat, winCount);
  for (let i = 0; i < winCount; i++) {
    const x = -28 + rand() * 56;
    if (Math.abs(x - 3.4) < 3.0) {
      dummy.position.set(x, -10, -40);
    } else {
      dummy.position.set(x, 1.5 + rand() * 6.5, -20.2 - rand() * 11.5);
    }
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.7 + rand() * 1.1, 0.8 + rand() * 0.7, 1);
    dummy.updateMatrix();
    winInst.setMatrixAt(i, dummy.matrix);
  }
  winInst.instanceMatrix.needsUpdate = true;
  winInst.computeBoundingSphere();
  cityGroup.add(winInst);

  group.add(cityGroup);

  // =========================================================================
  // 9. SUBTLE FLOATING HANGAR AIR DUST MOTES
  // =========================================================================
  const moteCount = 70;
  const motePos = new Float32Array(moteCount * 3);
  const moteBaseY = new Float32Array(moteCount);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1.4 + rand() * 7.6;
    motePos[i * 3] = Math.sin(a) * r;
    const y = 0.5 + rand() * 6.2;
    motePos[i * 3 + 1] = y;
    moteBaseY[i] = y;
    motePos[i * 3 + 2] = Math.cos(a) * r - 1.0;
    motePhase[i] = rand() * Math.PI * 2;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.14,
      map: glowTex,
      color: 0xdff5ff,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  // Local accent PointLights for grounded sunset & neon reflections on turntable
  const cyanLeftLight = new THREE.PointLight(0x36baff, 16, 16, 1.5);
  cyanLeftLight.position.set(-6.2, 4.0, -3.5);
  group.add(cyanLeftLight);

  const cyanRightLight = new THREE.PointLight(0x45c8ff, 12, 14, 1.6);
  cyanRightLight.position.set(6.2, 3.2, -1.5);
  group.add(cyanRightLight);

  const sunsetWindowLight = new THREE.PointLight(0xffa452, 22, 24, 1.3);
  sunsetWindowLight.position.set(2.5, 4.2, -11.5);
  group.add(sunsetWindowLight);

  // =========================================================================
  // 10. ANIMATION UPDATE & CLEAN DISPOSAL
  // =========================================================================
  const update = (elapsed: number, delta: number, effectMult: number, ringMult: number) => {
    // Smooth rotating holographic Earth globe + orbital brackets
    globeShell.rotation.y += delta * 0.24;
    orbRing1.rotation.z = elapsed * 0.22;
    orbRing2.rotation.y = -elapsed * 0.3;

    // Gentle living hover / display turn on the 3 hero relics
    relicObjects.forEach((obj, idx) => {
      const baseY = idx === 0 ? 2.35 : idx === 1 ? 2.38 : 2.55;
      obj.position.y = baseY + Math.sin(elapsed * 1.45 + idx * 1.7) * 0.045;
      obj.rotation.y = Math.sin(elapsed * 0.55 + idx * 1.1) * (idx === 2 ? 0.16 : 0.22);
    });

    // Subtle air-vent banner sway
    bannerMeshes.forEach((mesh, idx) => {
      mesh.rotation.x = Math.sin(elapsed * 0.9 + idx * 1.4) * 0.032;
      mesh.rotation.z = Math.cos(elapsed * 0.65 + idx * 1.1) * 0.015;
    });

    // Breathing glow intensities matched to lighting mood multipliers
    const pulse = 0.92 + Math.sin(elapsed * 2.1) * 0.08;
    turntableMat.emissiveIntensity = ringMult * pulse;
    cyanGlowMat.emissiveIntensity = ringMult * 1.08 * pulse;
    amberGlowMat.emissiveIntensity = (1.9 + 0.5 * effectMult) * (0.94 + Math.sin(elapsed * 1.7) * 0.06);
    crimsonGlowMat.emissiveIntensity = (1.95 + 0.45 * effectMult) * (0.9 + Math.sin(elapsed * 2.5) * 0.1);
    signFaceMat.opacity = 0.95 + Math.sin(elapsed * 2.8) * 0.05;

    // Gently drifting dust motes
    const arr = moteGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < moteCount; i++) {
      arr[i * 3 + 1] = moteBaseY[i] + Math.sin(elapsed * 0.55 + motePhase[i]) * 0.22;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // Soft ambient accent flicker
    sunsetWindowLight.intensity = 19 + 5 * effectMult + Math.sin(elapsed * 0.8) * 1.2;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, update, dispose };
}
