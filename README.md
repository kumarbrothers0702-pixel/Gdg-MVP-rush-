# Avengers Rush — 3D Boss-Rush Prototype

A fast-paced 3D web superhero boss-rush prototype where one Avenger fights **Loki**, **Ultron**, and **Thanos** solo across distinct arenas before an **autonomous AI companion** arrives to help defeat **Doctor Doom** through **Dual Resonance** teamwork — all under **4 minutes 45 seconds (285s)**.

## Quick Start

```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

Run automated game-rule tests:
```bash
npx tsx tests/run-tests.ts
```

## Controls

- **WASD / Arrow Keys**: Move
- **Mouse**: Aim direction
- **Left Click (LMB)**: Primary attack (hold for continuous fire/swings)
- **Right Click (RMB)**: Secondary ability (Captain America: hold to block 80% damage, tap to throw ricochet shield)
- **Space**: Dodge (with brief invulnerability window)
- **Q**: Special ability (Unibeam / Shockwave Slam / Thunderfall)
- **E**: Dual Resonance / Cooperative Strike (breaks Doom pylons & triggers synchronized bursts)
- **P / Esc**: Pause
- **`` ` `` (Backtick) or bottom-right `Dev` button**: Open developer-only testing panel & live AI Inspector

## Architecture Overview

Gameplay logic is strictly decoupled from React UI and rendering:

- `src/game/types.ts` — Shared data-driven interfaces for heroes, villains, telemetry, AI, and UI snapshots.
- `src/game/config.ts` — Default tuning values, arena dimensions, and the hard `285s` timer cap.
- `src/game/heroes.ts` — Distinct mechanics for **Iron Man**, **Captain America**, and **Thor**, plus complementary AI companion selection.
- `src/game/villains.ts` — Encounter definitions for **Loki**, **Ultron**, **Thanos**, and **Doctor Doom**.
- `src/game/matchState.ts` — Pure rule validator enforcing solo-only stages, timeout defeat, and Doom's cooperative lethal-damage lock.
- `src/game/combatMemory.ts` — Real-time player combat telemetry collector and archetype profiler.
- `src/game/companionAI.ts` — Genuine utility-based autonomous AI evaluating 10 competing tactical actions each tick.
- `src/game/audio.ts` — 100% original procedural Web Audio API synthesizer.
- `src/game/textures.ts` — Procedural Canvas PBR textures (`SRGBColorSpace`, anisotropy) with zero external file dependencies.
- `src/game/models.ts` — Composite articulated 3D procedural heroes, bosses, minions, and arcane pylons.
- `src/game/arenas.ts` — Four distinct 3D arenas with extended horizons, atmospheric fog, instanced landmarks, and animated props.
- `src/game/vfx.ts` — Object-pooled `InstancedMesh` particles, shockwaves, and energy beams.
- `src/game/engine.ts` — Main Three.js game loop, physics/collision, camera damping, hit-stop, input, and throttled UI snapshot emitter.
- `src/components/` — `TitleAndSelect.tsx`, `GameHUD.tsx`, `EndScreen.tsx`, `DevInspector.tsx`.

## Reused Technologies & Licenses

| Technology | Purpose | License |
| --- | --- | --- |
| Three.js | 3D WebGL renderer, PBR lighting, `RoomEnvironment`, `InstancedMesh` | MIT |
| React 19 | Declarative UI overlays (HUD, selection, summary, dev inspector) | MIT |
| TypeScript | Strict modular architecture and type safety | Apache-2.0 |
| Vite | Fast development server and production bundler | MIT |
| Tailwind CSS | Utility-first UI styling | MIT |
| Lucide React | Minimal affordance icons (audio, pause, restart, dev toggle) | ISC |

*Note on external repositories:* External Git cloning is not performed inside the sandbox environment; established techniques (utility AI scoring, object pooling, finite-state boss phases, procedural PBR textures, and Web Audio synthesis) are implemented cleanly in TypeScript with zero unhosted asset URLs or copyrighted material.

## Experimental Novelty Systems (Toggleable in Dev Inspector)

1. **Combat Memory**: Tracks player distance, ranged/melee ratio, dodge direction/frequency, defensive habits, and damage taken during solo fights. Selects a matching complementary AI hero and biases its utility weights (`protector`, `breaker`, `striker`, `vanguard`).
2. **Dual Resonance**: Doctor Doom's Multiverse Armor deflects solo attacks and prevents lethal blows (`validateDoomDamage`). Players and the AI ally must disable the 3 arcane pylons or trigger synchronized `E` pulses to open a **Dual Resonance** window and score the required cooperative strikes.
3. **Adaptive Doom**: Periodically shifts between readable countermeasures (**Projectile Ward**, **Area Denial**, **Dodge-Direction Trap**, **Arcane Disrupt**) based on real observed player telemetry.

## Competition Rule Compliance

- Under 5 minutes (strictly capped at **285 seconds / 4:45**, timeout triggers Defeat)
- Understandable within 20 seconds (minimal live objective prompt + readable arenas & floor telegraphs)
- All pre-Doom villains (Loki, Ultron, Thanos) are from the Avengers movies and fought **solo**
- AI companion joins **only** during Doctor Doom and makes independent utility-scored decisions
- Doctor Doom **cannot** be defeated without cooperative Dual Resonance teamwork
- Original procedural 3D art and original Web Audio API sound effects (no external copyrighted assets)
- Automated logic tests verify core invariants

## Developer Extension Guide

- **Add a new Hero**: Add a `HeroId` entry in `src/game/types.ts`, define stats/abilities in `src/game/heroes.ts`, and add its procedural silhouette branch in `src/game/models.ts`.
- **Replace Procedural Models with GLTF**: Swap `buildHeroModel` / `buildBossModel` in `src/game/models.ts` to return the same `ArticulatedCharacter` interface.
- **Tune Novelty Experiments**: Open the Developer Inspector (`` ` ``) to toggle Combat Memory, Dual Resonance, and Adaptive Doom independently, or jump directly to any boss stage for live judging demos.

## Known Limitations & Next Iteration Priorities

1. **Procedural Geometry vs. Rigged Meshes**: Characters use stylized articulated procedural geometry; future iteration can load custom sculpted `.glb` models with skeletal animation clips.
2. **Doombot Minions & Environmental Hazards**: Expanding Doom's arena with sweeping laser walls and destructible cover pillars would elevate verticality.
3. **Mobile Virtual Joysticks**: Touch buttons exist for abilities, while movement currently targets desktop WASD + mouse.
4. **Expanded Villains**: Black Order mini-elites (Ebony Maw, Proxima Midnight, Corvus Glaive, Cull Obsidian) can be slotted into the Thanos stage using the existing `MinionEntity` system.
