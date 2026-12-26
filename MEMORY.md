# Avengers Rush — Project Memory & Change Log (`MEMORY.md`)

Chronological record of all code changes, model organization, GitHub push/pull sync steps, technical fixes, and future extension hooks.

---

## 1. Repository & Sync History (Push / Pull Log)

1. **Initial Prototype Build**
   - Full playable 3D **Avengers Rush** boss-rush prototype built in React 19, TypeScript, Vite, Tailwind CSS v4, Three.js (`0.188.0`), and Web Audio API.
   - Core modules created under `src/game/` (`types`, `config`, `heroes`, `villains`, `matchState`, `combatMemory`, `companionAI`, `audio`, `textures`, `vfx`, `models`, `arenas`, `engine`) and UI overlays under `src/components/` (`TitleAndSelect`, `GameHUD`, `EndScreen`, `DevInspector`).
   - Verified with `tests/run-tests.ts` (7/7 passing), `compile_applet`, and `lint_applet`.

2. **Studio 3D Character Viewer & Local `.glb` Drop**
   - Added `src/game/customModels.ts` and `src/components/ModelViewerOverlay.tsx`.
   - Added Three.js `RoomEnvironment` PMREM + 3-point studio lighting + `OrbitControls` + top-right **Upload .glb Model** button + window-wide drag-and-drop.
   - Loaded local `.glb` files via `URL.createObjectURL(file)` and `GLTFLoader`, auto-centered/grounded/scaled, played embedded animations via `THREE.AnimationMixer`, and swapped live into combat using `SkeletonUtils.clone`.

3. **Villain Section & `Character aesthetic` Rename**
   - Generalized custom model slots from `HeroId` to `CharacterSlotId` (`HeroId | StageId`).
   - Added **Villains** tab (`Loki`, `Ultron`, `Thanos`, `Doctor Doom`) alongside **Heroes** (`Iron Man`, `Captain America`, `Thor`).
   - Renamed `"3D Viewer"` / `"3D Character Viewer"` to **`Character aesthetic`**.
   - Preserved `shieldDome` wireframes for custom Ultron and Doctor Doom rigs and guarded stagger bobbing on grounded custom GLB rigs.
   - Updated `jumpToStage` to exit studio viewer cleanly when launching a villain fight directly.
   - Displayed GitHub sync action button (`aistudio-actions`).

4. **Permanent `public/models/` Folder & Auto-Discovery Pipeline**
   - Created `public/models/README.md` so GitHub tracks the `public/models/` directory.
   - Added `discover-public-models` Vite virtual module plugin (`virtual:bundled-models`) in `vite.config.ts` and type declaration in `src/vite-env.d.ts`.
   - Added `loadGLBFromUrl` + `isObjectUrl` flag in `src/game/customModels.ts` and `loadBundledModels()` in `src/game/engine.ts` for zero-404 startup loading.
   - Pushed changes to GitHub repository: `github.com/kumarbrothers0702-pixel/Gdg-MVP-rush-`.

5. **GitHub Commit `"All villan model pushed"` (`4c0b71c`) & Pull Investigation**
   - User committed `Loki.glb`, `Ultron.glb`, `doom.glb`, and `thanos.glb` to `public/models/` on GitHub.
   - Synced back into AI Studio: `Loki.glb` (4.9 MB), `Ultron.glb` (4.4 MB), and `doom.glb` (3.9 MB) arrived; initial `thanos.glb` did not sync into the workspace (exceeded ~5 MB sync limit).
   - **Critical Fix #1 — Draco Compression (`doom.glb`):** GLB header inspection showed `doom.glb` required `KHR_draco_mesh_compression`. Copied Three.js's local glTF Draco decoder (`draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js` — 746 KB total) into `public/draco/gltf/` and attached `DRACOLoader` to `GLTFLoader`. Restarted dev server so all three models loaded cleanly.
   - Surfaced bundled model errors via `console.error` + viewer error banner instead of silently catching.

6. **Expanded Roster Pull & Folder Segregation**
   - User pulled 10 additional models into `public/models/`:
     - `captain_america.glb` (1.3 MB, Draco + WebP)
     - `gojira.glb` (1.5 MB, 1 anim, Draco + WebP)
     - `hela_textured_rigged.glb` (1.4 MB)
     - `iron-man.glb` (4.7 MB, Draco + WebP)
     - `king_thor (1).glb` (2.9 MB, Draco + WebP)
     - `loki_magic_supremacy (1).glb` (261 KB, Draco + WebP)
     - `surtur_rigged.glb` (572 KB)
     - `thanos_4k_retextured (1).glb` (3.1 MB, 1 anim, Draco + WebP + `KHR_materials_pbrSpecularGlossiness`)
     - `thor_unworthy_thor (1).glb` (2.9 MB, Draco + WebP)
     - `ultron_pack (1).glb` (7.3 MB, Draco + WebP)
   - **Segregated & renamed** all 13 `.glb` files into clean subfolders:
     - `public/models/heroes/`: `ironman.glb`, `captain.glb`, `thor.glb` (Unworthy), `thor_alt.glb` (King Thor)
     - `public/models/villains/`: `loki.glb`, `loki_alt.glb` (Magic Supremacy), `ultron.glb`, `ultron_alt.glb` (Upgraded Pack), `thanos.glb`, `doom.glb`
     - `public/models/special/`: `gojira.glb`, `hela.glb`, `surtur.glb`
   - **Critical Fix #2 — `KHR_materials_pbrSpecularGlossiness` (`thanos.glb`):** Added a lightweight `GLTFLoader.register` plugin (`registerSpecGlossFallback`) in `src/game/customModels.ts` mapping `diffuseTexture`, `diffuseFactor`, and `glossinessFactor` to `MeshStandardMaterial` so `thanos.glb` renders properly in Three.js `0.188.0`.
   - Updated `vite.config.ts` `discover-public-models` plugin to recursively scan `heroes/`, `villains/`, and `special/` and detect `_alt` variant skins automatically.
   - Added **50% HP mid-fight alternate-skin surge transformations** (boss alt skin + hero power-up heal/refill/+28% damage + `Unworthy Thor → King Thor`).
   - Added **Special mini-battles**: **Thor vs. Godzilla (`gojira`)** and **Ragnarok (`ragnarok`: Thor vs. Hela → Surtur destroys Asgard at 35% Hela HP)**.
   - Updated `Character aesthetic` overlay with **Villains | Heroes | Special** tabs, base/alt skin switcher, and direct launch buttons.

7. **Hero Selection Back Button & Documentation (`FEATURES.md` / `MEMORY.md`)**
   - Added `returnToTitle()` on `AvengersRushEngine` (`src/game/engine.ts`).
   - Added **Back** button inside the **Change Hero** (`mode === 'select'`) dock (`src/components/TitleAndSelect.tsx`, wired in `src/App.tsx`).
   - Created `FEATURES.md` (complete feature catalog) and `MEMORY.md` (this full project log).

8. **White-Out Character Hit-Flash Fix**
   - **Root Cause:** `updateHitFlash()` in `src/game/engine.ts` overwrote `m.emissive.setHex(0xffffff)` on hit without restoring the original emissive color afterward. Because glTF `.glb` materials commonly ship with `emissiveIntensity = 1.0` and black emissive color, taking a single hit turned textured models (e.g. Surtur, Thor) solid white permanently.
   - **Fix:** Removed material emissive mutation completely from `updateHitFlash()` so characters never white out; hit feedback remains crisp via VFX bursts, camera shake, audio, and health bars.

9. **Procedural Skeletal Combo Animator & `Practice` Arena**
   - Added `src/game/proceduralRig.ts` to bind Mixamo, Unreal/Fortnite, Biped, Source, and AdvancedSkeleton rigs without touching geometry or textures, driving idle breathing, stride with knee bends, 3-hit combos (`Jab → Cross → Heavy Finisher Slam`), secondary thrust/guard, dodge lunges, special slams, and boss telegraph roars.
   - Updated `src/game/customModels.ts` to skip auto-playing Thanos's lone `'Loser'` clip so the procedural combat rig drives Thanos cleanly.
   - Added `'practice'` phase, 3-hit combo state (`1.38×` finisher bonus), and full Practice API in `src/game/engine.ts` (`openPractice`, `setPracticeHero`, `setPracticeTarget`, `setPracticeAutoSpar`, `runPracticeCombo`, `triggerPracticeSpecial`, `resetPracticeCombo`).
   - Created `src/components/PracticeOverlay.tsx` and linked **Practice** entry points on both the **Title screen** (`src/components/TitleAndSelect.tsx`) and **Character aesthetic** viewer (`src/components/ModelViewerOverlay.tsx`) via `src/App.tsx`.

10. **Signature Villain Motions & Attacks (Thanos Stones & Doctor Doom Black/Green Magic)**
    - Extended `src/game/proceduralRig.ts` with `gauntlet_power`, `gauntlet_mind`, `doom_magic`, `doom_summon`, `sword_sweep`, and `roar` actions plus menacing idle stances (Thanos poised Infinity Gauntlet sway, Doctor Doom mystic levitating hover).
    - Replaced inline attack firing in `src/game/engine.ts` with `executeBossAttack()` and `updateBossAmbientFx()` so **Thanos** alternates between **Power Stone Slam** (violet pillar/shockwave/vortex) and **Mind Stone Beam** (golden gauntlet beam), **Doctor Doom** casts **Black & Green Arcane Volley** (obsidian shadow orb + emerald beams/sparks) and **Dark Rift Eruption**, and **Hela**, **Surtur**, **Godzilla**, **Loki**, and **Ultron** each have synced moves and VFX.
    - Added `triggerPracticeBossAttack(isSpecial)` and dynamic move buttons in `src/components/PracticeOverlay.tsx` (wired in `src/App.tsx`) to preview every villain's signature attacks on demand inside **Practice**.

11. **3D Environment Integration (`avengers-rush-—-3d-compound-arena (4)`)**
    - Copied all 6 high-detail procedural arena builders + 6 texture modules verbatim into `src/game/arenas3d/` (`buildTowerSiegeArena`, `buildHangarArena`, `buildArena`, `buildUltronArena`, `buildCosmicArena`, `buildDoomArena`).
    - Removed missing `/assets/arenas/details/*.png` loads in `buildUltronArena.ts` (uses procedural `bannerTex`) and `buildDoomArena.ts` (uses procedural `fallbackDoomTex` and full 3D `buildGothicSpire` fortress skyline with dynamic emerald lightning window flash) for zero 404s.
    - Updated `src/game/arenas.ts` to scale all 4 combat arenas (`Compound`/Loki, `Ultron`, `Cosmic`/Thanos, `Doom`) by **`2.02×`** so their `9.85`-radius decks match `ARENA_RADIUS = 19.5` flush at `y = 0`, attach exact sky domes per arena, and preserve legacy arenas for `gojira`, `hela`, and `surtur`.
    - Updated `src/game/engine.ts` (`camera.far = 1200`, `loadArena(theme, useLegacy)`, `restoreArenaLighting()` with exact `toneMappingExposure` + `keyPosition`, per-frame `currentArena.update()`, Title → **Tower Siege**, Select Hero → **Hangar** with smooth camera glide, Back → **Tower Siege**, dynamic room swapping inside **Practice**).

12. **Interactive 3D Views, Arena Backdrops, Real Weapons, Vector-Aimed Hero Combos & Practice Combo View**
    - Enabled `OrbitControls` on Title (**Tower Siege**) and Select Hero (**Hangar**) with gentle auto-rotate that yields when dragged, and replaced the dark `Character aesthetic` studio floor with each character's matching 3D arena backdrop via `applyViewerArenaBackdrop(slotId)`.
    - Integrated newly pulled `.glb` models: `public/models/heroes/ironman_alt.glb` (**Hulkbuster**), updated `public/models/villains/thanos.glb` (3.0 MB), `public/models/weapons/captain_shield.glb`, and `public/models/weapons/stormbreaker.glb` (loaded via `loadWeaponGLB` and attached with world-scale compensation via `attachWeaponsToCharacter`).
    - Upgraded `src/game/proceduralRig.ts` with `aimBoneDir` (`setFromUnitVectors`) for true T-pose (Mixamo) and A-pose (Unreal/Fortnite) arm, elbow, hand, thigh, and knee animation: **Iron Man** hover stance + thruster puffs + 1-2-3 hand-origin repulsor combo (`Right → Left w/ elbow recoil → Dual`), **Captain America** shield combo + lunges + spinning shield boomerang throw, **Thor / King Thor** Stormbreaker/hammer combo + lunges + spinning boomerang throw.
    - Added **Practice `Combo View`** toggle and **`Throw Shield` / `Throw Stormbreaker` / `Throw Hammer`** quick-test button in `src/components/PracticeOverlay.tsx` (wired in `src/App.tsx`).

---

## 2. Current `public/models/` File Map (16 Active `.glb` Models)

```text
public/models/
├── README.md
├── heroes/
│   ├── captain.glb          (1.3 MB — Draco + WebP)
│   ├── ironman.glb          (4.7 MB — Draco + WebP)
│   ├── ironman_alt.glb      (2.3 MB — Hulkbuster, 50 animations)
│   ├── thor.glb             (2.9 MB — Unworthy Thor, Draco + WebP)
│   └── thor_alt.glb         (2.9 MB — King Thor mid-fight power-up, Draco + WebP)
├── villains/
│   ├── doom.glb             (3.9 MB — Draco + WebP)
│   ├── loki.glb             (4.9 MB — 50 animations)
│   ├── loki_alt.glb         (261 KB — Magic Supremacy 50% HP surge, Draco + WebP)
│   ├── thanos.glb           (3.0 MB — updated pull, Draco + WebP + SpecGloss fallback)
│   ├── ultron.glb           (4.4 MB — 50 animations)
│   └── ultron_alt.glb       (7.3 MB — Upgraded Pack 50% HP surge, Draco + WebP)
├── special/
│   ├── gojira.glb           (1.5 MB — Godzilla, 1 anim, Draco + WebP)
│   ├── hela.glb             (1.4 MB — Hela, Ragnarok Phase 1)
│   └── surtur.glb           (572 KB — Surtur, Ragnarok Phase 2)
└── weapons/
    ├── captain_shield.glb   (381 KB — Captain America's shield, mounted + boomerang throw)
    └── stormbreaker.glb     (712 KB — King Thor's Stormbreaker, mounted + boomerang throw)
```

---

## 3. Ready-to-Drop Future Alternate Skins (Zero Code Needed)

Dropping any of these into the corresponding folder will automatically unlock its alt-skin preview button and 50% HP mid-fight swap on next build/restart:
- `public/models/villains/thanos_alt.glb` (second Thanos skin!)
- `public/models/villains/doom_alt.glb` (second Doctor Doom skin)
- `public/models/heroes/captain_alt.glb` (upgraded Captain America suit)

---

## 4. Key Architecture Files

- `vite.config.ts` — `discover-public-models` virtual module plugin (`virtual:bundled-models`) + `copy-unbundled-src-assets`.
- `src/vite-env.d.ts` — TypeScript declaration for `BundledModelEntry` and `BUNDLED_MODELS`.
- `src/game/types.ts` — `HeroId`, `StageId`, `SpecialBossId`, `SpecialEventId`, `ModelVariant`, `CharacterSlotId`, `CharacterCategory`, `GameUISnapshot`.
- `src/game/customModels.ts` — Local `DRACOLoader`, `registerSpecGlossFallback`, `loadGLBFromFile`, `loadGLBFromUrl`, `buildCustomCharacterRig`, `disposeGLBAsset`, heights, accent colors, variant labels.
- `src/game/engine.ts` — Main Three.js engine, studio viewer, `loadBundledModels()`, `returnToTitle()`, `triggerHeroPowerUp()`, `triggerBossAltTransformation()`, `triggerSurturRagnarokPhase()`, `startSpecialEvent()`.
- `src/components/TitleAndSelect.tsx` — Title screen & Change Hero dock (with **Back** button and **Character aesthetic** button).
- `src/components/ModelViewerOverlay.tsx` — Studio viewer UI (**Villains | Heroes | Special** tabs, base/alt skin toggle, animation player, upload, launch buttons).
- `src/App.tsx` — React host wiring engine snapshots, drag-and-drop uploads, and overlays.
- `public/draco/gltf/` — Offline Draco decoder files (`draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js`).
- `tests/run-tests.ts` — Automated competition & AI invariant test suite (7/7 passing).
