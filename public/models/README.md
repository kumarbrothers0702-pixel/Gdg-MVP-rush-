# Permanent 3D Models (`public/models/`)

Place your `.glb` (or `.gltf`) character models inside this folder using these exact filenames:

## Heroes
- `ironman.glb`
- `captain.glb`
- `thor.glb`

## Villains
- `loki.glb`
- `ultron.glb`
- `thanos.glb`
- `doom.glb`

Once committed/pushed to GitHub and rebuilt, the app automatically detects and loads every model present in this folder on startup (no code changes needed). Any missing slot falls back to the built-in procedural 3D character.
