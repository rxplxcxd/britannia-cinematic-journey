# Blender 3D Assets (`public/models/`)

This folder receives the Blender-exported `.glb` assets synced from the `britannia-cinematic-presentation` GitHub repository.

## Coordinate System Contract
- **Scale:** `1 unit = 1 meter`
- **Forward (Bow):** `+Z` (Stern `-Z`)
- **Up:** `+Y`
- **Waterline:** `y = 0`
- **Length Overall (LOA):** `~125.7 m`

## Expected Named Anchor Empties (in `britannia_*.glb`)
- `ANCHOR_porthole_01` — Starboard hero porthole portal (Scene 01 -> 02)
- `ANCHOR_hull_track` — Midship hull tracking reference
- `ANCHOR_deck_entry` — Upper royal deck approach
- `ANCHOR_interior_door` — State Apartments entry
- `ANCHOR_bow` — Forward bow crest
- `ANCHOR_stern` — Aft ensign staff

## Activating Blender Models
Once GLB files are committed to `public/models/`, update `public/models/manifest.json` (for example `"shipHigh": "/models/britannia_high.glb"`). `BritanniaLoader` detects them automatically without changing any scene or camera code.