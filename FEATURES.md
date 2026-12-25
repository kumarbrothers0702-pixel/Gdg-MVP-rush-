# Avengers Rush — Features Guide

Complete catalog of every playable feature, mechanic, character, transformation, and tool built into **Avengers Rush**.

---

## 1. Core Boss-Rush Campaign (Under 5 Minutes)

- **Hard Time Limit:** `285 seconds` (4:45). Reaching `0:00` triggers a clear defeat state.
- **Four-Stage Escalation (`STAGE_ORDER`):**
  1. **Loki** *(God of Mischief — Shattered Midtown Plaza)* — Solo battle with Chitauri raiders and emerald illusion decoys (real Loki glows subtly gold; decoys shatter in one hit).
  2. **Ultron** *(Prime Automaton — Orbital Foundry Core)* — Solo battle with Sentry Drones and a destructible kinetic barrier dome (`shieldDome`).
  3. **Thanos** *(The Mad Titan — Fractured Titan Ridge)* — Solo battle with Outriders, expanding Power Slam shockwave rings, and gravity vortex hazards.
  4. **Doctor Doom** *(Sovereign of the Rift — Latverian Rift Citadel)* — **Multiverse Fracture cinematic** triggers, and an **autonomous AI Avenger companion arrives**. Doom cannot be killed solo when Dual Resonance is active.
- **Back Navigation:** Clean **Back** buttons are available on both the **Change Hero** (`select`) screen and **Character aesthetic** viewer (`viewer`) to return immediately.

---

## 2. Novel Gameplay Mechanics

### Combat Memory (Adaptive Companion Selection)
- Tracks player movement distance, melee vs. ranged ratio, special usage rate, dodge frequency/direction, blocking ratio, and damage taken rate during solo encounters.
- Profiles the player into a combat archetype and selects the complementary AI companion role (`protector`, `breaker`, `striker`, or `vanguard`) for the Doctor Doom battle.

### Dual Resonance (Doom Team-Up Mechanic)
- Doom's multiverse armor deflects solo lethal damage.
- Coordinate with the autonomous utility-based AI ally to destroy emerald **arcane pylons** or trigger **Dual Resonance (`E`)**, shattering Doom's shield and opening a damage window for decisive cooperative strikes.

### Adaptive Doom
- Doom monitors player tendencies and triggers adaptive countermeasures (e.g., `projectile_ward`, `area_denial`, `dodge_trap`, `ability_disrupt`) to keep the final fight dynamic.

---

## 3. Mid-Fight Power-Up & Alternate-Skin Transformations (50% HP Surge)

- **Automatic Boss Transformation:** When **Loki**, **Ultron**, **Thanos**, or **Doctor Doom** drops to **≤ 50% HP** for the first time, they summon a massive energy surge (hitstop, shockwave, particle burst, camera shake, banner) and swap live to their `_alt.glb` alternate skin if installed:
  - **Loki:** Base Loki → **Magic Supremacy Loki** (`loki_alt.glb`)
  - **Ultron:** Base Ultron → **Upgraded Ultron Pack** (`ultron_alt.glb`)
  - **Thanos:** Base Thanos → ready for **Alt Skin Thanos** (`thanos_alt.glb`)
  - **Doctor Doom:** Base Doom → ready for **Alt Skin Doom** (`doom_alt.glb`)
- **Simultaneous Hero Power-Up Boost:** During the surge, the player's hero unlocks a power-up state:
  - Restores **+32% Max HP** and refills energy/resource to **100%**.
  - Grants **+28% damage boost** (`heroPowerupDamageMult = 1.28`) for the rest of the encounter.
  - Swaps live to the hero's alternate skin if available — e.g. **Unworthy Thor → King Thor** (`thor_alt.glb`).

---

## 4. Special Mini-Battles (Launched from `Character aesthetic` → `Special`)

These standalone bonus encounters keep the core 4-stage competition boss rush untouched while letting players experience custom crossover and MCU-inspired events:

### Thor vs. Godzilla (`gojira`)
- **Hero:** Thor (starts as **Unworthy Thor**, awakens **King Thor** at 50% boss HP).
- **Boss:** **Godzilla** (`gojira.glb`, scaled to `4.9` height) in a storm-flooded blue-lit arena.
- **Attacks:** Triple-beam **Atomic Breath** volleys and massive expanding seismic shockwave rings.
- **Twist:** At **50% HP**, Godzilla overcharges Atomic Breath while Thor awakens **King Thor** with full surge heal and +28% damage.

### Ragnarok: Thor vs. Hela → Surtur Destroys Asgard (`ragnarok`)
- **Phase 1 — Hela:** Thor battles **Hela** (`hela.glb`) inside an emerald Asgardian rift arena with Nightsword volleys and ground spike hazards.
- **Phase 2 — Surtur Awakens (≤ 35% Hela HP):**
  - Dramatic lighting shift turns the sky and fog into a blazing orange/crimson Ragnarok apocalypse.
  - **Surtur** (`surtur.glb`, towering `5.15` height) erupts into the arena with a massive shockwave, replacing Hela.
  - Fires blazing Twilight Sword hazard zones and wide fire rings while **Thor awakens King Thor** (`thor_alt.glb`) for the finale.

---

## 5. `Character aesthetic` 3D Studio Viewer

- **Studio Lighting:** Three.js `RoomEnvironment` PMREM + balanced 3-point key/fill/rim studio rig + brushed metallic turntable plinth.
- **Interactive Controls:** `OrbitControls` (drag to orbit, scroll to zoom, right-drag to pan), Auto-Rotate toggle, Reset View, collapsible bottom dock leaving the center viewport unobstructed.
- **Three Segregated Roster Tabs:**
  - **Villains:** Loki, Ultron, Thanos, Doctor Doom
  - **Heroes:** Iron Man, Captain America, Thor
  - **Special:** Godzilla, Hela, Surtur
- **Base / Alt Skin Switcher:** Shows `Base Skin` / `Alt Skin` buttons for characters with transformations (e.g., **Unworthy Thor / King Thor**, **Loki / Magic Supremacy**, **Ultron / Upgraded Pack**, **Thanos / Alt Skin**).
- **Live `.glb` Upload & Drag-and-Drop:** Top-right **Upload .glb Model** button + window-wide drag-and-drop loads local `.glb`/`.gltf` files via `URL.createObjectURL(file)`, auto-centers, grounds at `Y=0`, normalizes height per character, plays embedded animations via `THREE.AnimationMixer` (with clip selector & play/pause), and equips the model live in combat.
- **Direct Launch Buttons:** Context-aware button launches `Play as {Hero}`, `Fight {Villain}`, `Thor vs. Godzilla`, or `Play Ragnarok`.

---

## 6. Permanent 3D Model Pipeline & Compatibility

- **Zero-404 Auto-Discovery (`vite.config.ts`):** Virtual module `virtual:bundled-models` scans `public/models/{heroes,villains,special}/` at build/server start and only loads files that actually exist on disk.
- **Alt-Skin Convention:** Any `<slot>_alt.glb` dropped into the matching subfolder automatically registers as that character's mid-fight transformation skin with zero code edits.
- **Local Draco Decoder (`DRACOLoader`):** Bundled locally under `public/draco/gltf/` so Draco-compressed models (`doom.glb`, `ironman.glb`, `captain.glb`, `thor.glb`, `thor_alt.glb`, `loki_alt.glb`, `ultron_alt.glb`, `thanos.glb`, `gojira.glb`) decode offline with zero CDN dependencies.
- **Legacy Specular-Glossiness Plugin (`KHR_materials_pbrSpecularGlossiness`):** Custom lightweight `GLTFLoader` plugin maps `diffuseTexture`, `diffuseFactor`, and `glossinessFactor` to `MeshStandardMaterial` so `thanos.glb` renders with full 4K textures inside Three.js `0.188.0`.
- **Skinned Rig Cloning:** Uses `SkeletonUtils.clone` so uploaded/bundled skinned rigs work independently across the showcase turntable, studio viewer, and live combat.

---

## 7. Playable Heroes, Controls, Audio & Developer Tools

- **Heroes:** Iron Man (`Arc Energy`), Captain America (`Stamina`, holds `RMB` to block), Thor (`Storm Charge`).
- **Controls:** `WASD` move · Mouse aim · `LMB` primary · `RMB` secondary/block · `Space` dodge · `Q` special · `E` Dual Resonance.
- **Procedural Audio:** Web Audio API synthesizer (`src/game/audio.ts`) with mute toggle.
- **Graphics Quality:** `Low` / `Medium` / `High` switcher + automatic software WebGL fallback detection.
- **Dev Inspector (`` ` `` backtick):** Live config sliders, AI utility decision readout, Combat Memory profile, and instant stage jump buttons.
- **Automated Verification (`tests/run-tests.ts`):** 7 invariant tests validating solo companion ban, 285s timeout defeat, player HP defeat, Doom solo-damage lock, Dual Resonance win lock, Combat Memory profiling, and Utility AI decision prioritization.

---

## 8. Procedural Skeletal Combo Motion & Practice Arena

- **Original Figures & Textures Preserved:** Every `.glb` model keeps its exact original geometry, skeleton, and textures — no mesh swaps or emissive white-outs.
- **Universal Skeletal Animator (`src/game/proceduralRig.ts`):** Binds Mixamo, Unreal/Fortnite, Biped, Source (`bip_`), and AdvancedSkeleton bones automatically with parent-world-quaternion compensation so characters breathe, sway, stride with knee bends, dodge, block, roar, and perform dynamic attacks instead of standing stiff.
  - Characters with full embedded combat animations (`loki.glb`, `ultron.glb`, `gojira.glb`) keep their native clips layered with whole-body combat motion.
  - `thanos.glb` skips its lone `'Loser'` gag clip so the combat rig drives him authentically in fights and Practice.
- **3-Hit Combo Chain:** Primary attack (`LMB`) chains `Jab → Cross → Heavy Finisher Slam` with a `1.38×` damage bonus on the finisher.
- **Dedicated `Practice` Arena:**
  - Open from the **Title screen** (`Practice`) or directly inside **Character aesthetic** (`Practice`).
  - Switch between **Iron Man**, **Captain America**, and **Thor** (with **Base / Alt Skin** toggle, e.g., **Unworthy Thor ↔ King Thor**).
  - Switch sparring targets across **Loki**, **Ultron**, **Thanos**, **Doctor Doom**, **Godzilla**, **Hela**, and **Surtur** with infinite regenerating HP and no 285s match timer.
  - Toggle **`Auto-Spar`**, inspect live combo count / damage / move chain, or trigger one-click **`Run 3-Hit Combo`**, **`Test Special (Q)`**, **`Reset Combo`**, and each villain's signature move buttons (**`Stone Attack` / `Power Surge`** for Thanos, **`Dark Magic` / `Rift Eruption`** for Doctor Doom, **`Atomic Breath` / `Atomic Roar`** for Godzilla, **`Nightsword` / `Spire`** for Hela, **`Sword Slam` / `Apocalypse`** for Surtur).
- **Signature Villain Skeletal Attacks & Hand VFX:**
  - **Thanos:** Poised Infinity Gauntlet idle stance with ambient shimmer; alternates between **Power Stone Slam** (overhead gauntlet raise → ground smash + violet energy pillar/shockwave + Reality Vortex special) and **Mind Stone Beam** (planted forward gauntlet thrust firing a golden psychic beam).
  - **Doctor Doom:** Levitating sorcerer hover idle with black-and-emerald hand sparks; performs **Black & Green Arcane Volley** (sweeping dual-palm cast launching an obsidian shadow orb flanked by emerald bolts and beams) and **Dark Rift Eruption** (ritual skyward levitation summoning black-and-emerald rift pillars).
  - **Hela / Surtur / Godzilla:** Dedicated `sword_sweep` cleaves and chest-heaving `roar` animations synced to their Nightsword volleys, Twilight Sword slams, and Atomic Breath beams.

---

## 9. Integrated High-Detail 3D Arenas (`src/game/arenas3d/`)

- **Opening Title Screen — Avengers Tower Siege:** Curved Avengers Tower, glowing blue **A** battle pad flush at `y = 0`, ruined overpass, Chrysler skyline, sunset sky dome, and pulsing alien mothership beam.
- **Select Hero — Avengers Selection Hangar:** Smooth camera transition into the Hangar with the glowing cyan **A** turntable, spinning holo globe, consoles, 3 hero relic cases, and sunset Avengers Tower out the curved window. Clicking **Back** glides smoothly back to **Tower Siege**.
- **Boss & Practice Arenas (Scaled `2.02×` to preserve full `ARENA_RADIUS = 19.5` circular combat space):**
  - **Loki → Avengers Compound Ruin** (shattered `A` monument, burning rubble, rising embers, hovering Quinjet, sunset skyline).
  - **Ultron → Ultron Citadel Core** (robotic manipulator arms, pulsing crimson 5-ring core beam, holographic displays, procedural skull banners).
  - **Thanos → Cosmic Fracture** (floating cratered planet, broken orbital arch, drifting asteroids, cosmic nebula sky dome).
  - **Doctor Doom → Castle Doom Courtyard** (full 3D multi-spire gothic Castle Doom fortress, glowing green brazier towers, forked emerald thunder lightning, stormy sky dome).
  - **Godzilla / Hela / Surtur** keep their dedicated legacy special event arenas unchanged.
- **Zero-404 Procedural Assets:** Every arena uses 100% procedural Three.js geometry and `CanvasTexture` PBR maps with matched lighting moods, horizon fog, sky domes (`camera.far = 1200`), and per-frame animations.

---

## 10. Interactive 3D Views, Real Weapons, Vector-Aimed Hero Combos & Combo View

- **Interactive 3D Title & Select Hero Views:** Both the opening **Tower Siege** title screen and the **Avengers Selection Hangar** support full `OrbitControls` (drag to rotate, scroll to zoom) with gentle auto-rotation that yields immediately on drag.
- **Character-Matched Backdrops in `Character aesthetic`:** Viewing any hero, villain, or special boss places them inside their matching 3D arena (Avengers Hangar for heroes, Avengers Compound for Loki, Ultron Citadel Core for Ultron, Cosmic Fracture for Thanos, Castle Doom Courtyard for Doctor Doom, and dedicated special backdrops for Godzilla/Hela/Surtur).
- **Real Weapon Models (`public/models/weapons/`):**
  - **Captain America** carries `captain_shield.glb` mounted to his left forearm with world-scale compensation.
  - **King Thor (`thor_alt.glb`)** swaps his built-in weapon mesh for `stormbreaker.glb` in his right hand.
- **Hulkbuster Alt Skin & Updated Thanos:** Added `ironman_alt.glb` (**Hulkbuster**) and updated `thanos.glb` with full Draco + WebP + SpecGloss texture fidelity.
- **Vector-Aimed Arm, Elbow, Hand & Leg Combos:**
  - **Iron Man:** Hover stance with thruster boot puffs; 3-click combo shoots repulsor blasts directly from live hand bone positions (**Right Hand** → **Left Hand with right elbow bent back** → **Dual-Hand Blast**).
  - **Captain America:** 3-click shield lunge, right cross, and shield slam with leg lunges and knee bends; **Double-click `LMB` / `RMB`** (or Practice **`Throw Shield`**) boomerangs his spinning shield to the villain and back into his hand.
  - **Thor / King Thor:** 3-click cleave, backhand slash, and overhead thunder slam with leg lunges; **Double-click `LMB` / `RMB`** (or Practice **`Throw Stormbreaker` / `Throw Hammer`**) boomerangs his spinning weapon out and back.
- **Practice `Combo View`:** Zooms the camera onto the active hero with free orbit dragging so you can inspect every arm, elbow, hand, and leg pose up close while testing combos or throws.
