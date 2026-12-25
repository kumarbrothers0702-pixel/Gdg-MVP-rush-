import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildAvengersCompoundArena } from '../scene/buildArena';
import { buildUltronCitadelArena } from '../scene/buildUltronArena';
import { buildCosmicFractureArena } from '../scene/buildCosmicArena';
import { buildCastleDoomArena } from '../scene/buildDoomArena';
import { buildHeroSelectionHangar } from '../scene/buildHangarArena';
import { buildTowerSiegeArena } from '../scene/buildTowerSiegeArena';
import { buildHeroTrio } from '../scene/buildHeroes';
import { createSunsetSkyTexture } from '../scene/textures';
import { createCosmicSkyTexture } from '../scene/extraArenaTextures';
import { createStormyDoomSkyTexture } from '../scene/doomPalaceTextures';
import { createHangarSunsetSkyTexture } from '../scene/hangarTextures';
import { createSiegeSunsetSkyTexture } from '../scene/towerSiegeTextures';
import {
  ARENAS,
  type ArenaId,
  type CameraPresetId,
  type HeroFormationId,
  type LightingMoodId,
} from '../scene/presets';

interface ArenaViewportProps {
  arenaId: ArenaId;
  presetId: CameraPresetId;
  moodId: LightingMoodId;
  formation: HeroFormationId;
  autoOrbit: boolean;
  showHeroes: boolean;
  resetSignal: number;
  onUserOrbit?: () => void;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface ActiveArenaHandle {
  id: ArenaId;
  group: THREE.Group;
  update: (elapsed: number, delta: number, effectMult: number, ringMult: number) => void;
  dispose: () => void;
  skyTex: THREE.CanvasTexture | null;
}

export function ArenaViewport({
  arenaId,
  presetId,
  moodId,
  formation,
  autoOrbit,
  showHeroes,
  resetSignal,
  onUserOrbit,
}: ArenaViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextError, setContextError] = useState<string | null>(null);

  const stateRef = useRef({
    arenaId,
    presetId,
    moodId,
    formation,
    autoOrbit,
    showHeroes,
    resetSignal,
    transitionActive: false,
    onUserOrbit,
  });

  useEffect(() => {
    const prev = stateRef.current;
    const shouldGlide =
      prev.arenaId !== arenaId || prev.presetId !== presetId || prev.resetSignal !== resetSignal;
    stateRef.current.arenaId = arenaId;
    stateRef.current.presetId = presetId;
    stateRef.current.moodId = moodId;
    stateRef.current.formation = formation;
    stateRef.current.autoOrbit = autoOrbit;
    stateRef.current.showHeroes = showHeroes;
    stateRef.current.resetSignal = resetSignal;
    stateRef.current.onUserOrbit = onUserOrbit;
    if (shouldGlide) {
      stateRef.current.transitionActive = true;
    }
  }, [arenaId, presetId, moodId, formation, autoOrbit, showHeroes, resetSignal, onUserOrbit]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextError('WebGL is unavailable in this browser context.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextError('Graphics context paused. Reload to restore the 3D arena.');
    };
    const onContextRestored = () => {
      setContextError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const initialArenaCfg = ARENAS.find((a) => a.id === stateRef.current.arenaId) || ARENAS[0];
    const initialMood =
      initialArenaCfg.moods.find((m) => m.id === stateRef.current.moodId) ||
      initialArenaCfg.moods[0];
    scene.fog = new THREE.FogExp2(initialMood.fogColor, initialMood.fogDensity);
    scene.background = new THREE.Color(initialMood.fogColor);

    // Reusable sky dome mesh (swaps texture per arena)
    const skyGeo = new THREE.SphereGeometry(140, 32, 24);
    const skyMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      color: 0xffffff,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Mandatory studio environment reflection map (PMREM RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    const initialPreset =
      initialArenaCfg.presets.find((p) => p.id === stateRef.current.presetId) ||
      initialArenaCfg.presets[0];
    const camera = new THREE.PerspectiveCamera(
      initialPreset.fov,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      260,
    );
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.minPolarAngle = 0.12;
    controls.minDistance = 3.2;
    controls.maxDistance = 38;
    controls.autoRotateSpeed = 0.65;
    controls.autoRotate = !isSoftwareGl && stateRef.current.autoOrbit;
    controls.update();

    const handleControlStart = () => {
      stateRef.current.transitionActive = false;
      stateRef.current.onUserOrbit?.();
    };
    controls.addEventListener('start', handleControlStart);

    // 3-Point Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialMood.hemiSky,
      initialMood.hemiGround,
      initialMood.hemiIntensity,
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialMood.sunColor, initialMood.sunIntensity);
    sunLight.position.set(...initialMood.sunPosition);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    const d = 22;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(initialMood.rimColor, initialMood.rimIntensity);
    rimLight.position.set(-10, 7, 14);
    scene.add(rimLight);

    const heroSpot = new THREE.PointLight(0xffe8cc, 14, 18, 1.4);
    heroSpot.position.set(0, 6.2, 4.2);
    scene.add(heroSpot);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const heroes = buildHeroTrio();
    scene.add(heroes.group);

    let activeArena: ActiveArenaHandle | null = null;

    const mountArena = (id: ArenaId) => {
      if (activeArena) {
        scene.remove(activeArena.group);
        activeArena.dispose();
        if (activeArena.skyTex) activeArena.skyTex.dispose();
        activeArena = null;
      }

      if (id === 'siege') {
        const built = buildTowerSiegeArena(maxAnisotropy);
        const skyTex = createSiegeSunsetSkyTexture();
        skyMat.map = skyTex;
        skyMat.needsUpdate = true;
        skyDome.visible = true;
        // Align blazing sunset disk (u=0.56) right behind the right-side Chrysler/Manhattan skyline
        skyDome.rotation.y = Math.PI * 0.3;
        scene.add(built.group);
        activeArena = {
          id,
          group: built.group,
          update: built.update,
          dispose: built.dispose,
          skyTex,
        };
      } else if (id === 'hangar') {
        const built = buildHeroSelectionHangar(maxAnisotropy);
        const skyTex = createHangarSunsetSkyTexture();
        skyMat.map = skyTex;
        skyMat.needsUpdate = true;
        skyDome.visible = true;
        // Align sunset solar disk (u=0.455) right behind & beside Avengers Tower (x=3.4, z=-29)
        skyDome.rotation.y = Math.PI * 0.49;
        scene.add(built.group);
        activeArena = {
          id,
          group: built.group,
          update: built.update,
          dispose: built.dispose,
          skyTex,
        };
      } else if (id === 'compound') {
        const built = buildAvengersCompoundArena(maxAnisotropy);
        const skyTex = createSunsetSkyTexture();
        skyMat.map = skyTex;
        skyMat.needsUpdate = true;
        skyDome.visible = true;
        skyDome.rotation.y = Math.PI * 0.16;
        scene.add(built.group);
        activeArena = {
          id,
          group: built.group,
          update: built.update,
          dispose: built.dispose,
          skyTex,
        };
      } else if (id === 'ultron') {
        const built = buildUltronCitadelArena(maxAnisotropy);
        skyMat.map = null;
        skyMat.needsUpdate = true;
        skyDome.visible = false;
        scene.add(built.group);
        activeArena = {
          id,
          group: built.group,
          update: built.update,
          dispose: built.dispose,
          skyTex: null,
        };
      } else if (id === 'titan') {
        const built = buildCosmicFractureArena(maxAnisotropy);
        const skyTex = createCosmicSkyTexture();
        skyMat.map = skyTex;
        skyMat.needsUpdate = true;
        skyDome.visible = true;
        skyDome.rotation.y = Math.PI * 0.04;
        scene.add(built.group);
        activeArena = {
          id,
          group: built.group,
          update: built.update,
          dispose: built.dispose,
          skyTex,
        };
      } else {
        const built = buildCastleDoomArena(maxAnisotropy);
        const skyTex = createStormyDoomSkyTexture();
        skyMat.map = skyTex;
        skyMat.needsUpdate = true;
        skyDome.visible = true;
        skyDome.rotation.y = 0;
        scene.add(built.group);
        activeArena = {
          id,
          group: built.group,
          update: built.update,
          dispose: built.dispose,
          skyTex,
        };
      }
    };

    const applyMood = (aId: ArenaId, mId: LightingMoodId) => {
      const cfg = ARENAS.find((a) => a.id === aId) || ARENAS[0];
      const mood = cfg.moods.find((m) => m.id === mId) || cfg.moods[0];
      renderer.toneMappingExposure = mood.exposure;
      (scene.fog as THREE.FogExp2).color.setHex(mood.fogColor);
      (scene.fog as THREE.FogExp2).density = mood.fogDensity;
      (scene.background as THREE.Color).setHex(mood.fogColor);
      sunLight.color.setHex(mood.sunColor);
      sunLight.intensity = mood.sunIntensity;
      sunLight.position.set(...mood.sunPosition);
      hemiLight.color.setHex(mood.hemiSky);
      hemiLight.groundColor.setHex(mood.hemiGround);
      hemiLight.intensity = mood.hemiIntensity;
      rimLight.color.setHex(mood.rimColor);
      rimLight.intensity = mood.rimIntensity;
      skyMat.color.setHex(mood.skyTint);
      return mood;
    };

    mountArena(stateRef.current.arenaId);
    let currentMood = applyMood(stateRef.current.arenaId, stateRef.current.moodId);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let elapsed = 0;
    let appliedArenaId: ArenaId = stateRef.current.arenaId;
    let appliedMoodId: LightingMoodId = stateRef.current.moodId;
    let appliedFormation: HeroFormationId = stateRef.current.formation;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += delta;

      const cur = stateRef.current;

      if (appliedArenaId !== cur.arenaId) {
        appliedArenaId = cur.arenaId;
        mountArena(cur.arenaId);
        currentMood = applyMood(cur.arenaId, cur.moodId);
        appliedMoodId = cur.moodId;
      } else if (appliedMoodId !== cur.moodId) {
        appliedMoodId = cur.moodId;
        currentMood = applyMood(cur.arenaId, cur.moodId);
      }

      if (appliedFormation !== cur.formation) {
        appliedFormation = cur.formation;
        heroes.setFormation(cur.formation);
      }

      heroes.group.visible = cur.showHeroes;
      controls.autoRotate = !isSoftwareGl && cur.autoOrbit && !cur.transitionActive;

      if (cur.transitionActive) {
        const cfg = ARENAS.find((a) => a.id === cur.arenaId) || ARENAS[0];
        const preset = cfg.presets.find((p) => p.id === cur.presetId) || cfg.presets[0];
        _targetPos.set(...preset.position);
        _targetLook.set(...preset.target);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 5.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 5.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 5.2, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.8, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.8, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.8, delta);

        camera.fov = THREE.MathUtils.damp(camera.fov, preset.fov, 5.0, delta);
        camera.updateProjectionMatrix();

        if (
          camera.position.distanceTo(_targetPos) < 0.04 &&
          controls.target.distanceTo(_targetLook) < 0.03
        ) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          cur.transitionActive = false;
        }
      }

      controls.update();
      activeArena?.update(elapsed, delta, currentMood.effectIntensity, currentMood.ringEmissive);
      heroes.update(elapsed, delta);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (activeArena) {
        activeArena.dispose();
        if (activeArena.skyTex) activeArena.skyTex.dispose();
      }
      heroes.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextError) {
    return (
      <div className="relative h-full w-full flex items-center justify-center bg-[#0d0f14] text-slate-200 p-6">
        <div className="max-w-md text-center space-y-4">
          <img
            src="/assets/arenas/arena_avengers_compound.png"
            alt="Arena preview"
            className="w-full rounded-lg border border-white/10"
          />
          <p className="text-sm text-slate-300">{contextError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
