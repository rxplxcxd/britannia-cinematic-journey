# Cinematic Transition Engine — implementation contract

Status: **S01/S02 implementation delivered for Gate 4 review; later families remain specifications**. Leon authorized signature production on 4 December 2026 using the synced Blender v1. Actual scope and limitations: [S01_S02_GATE4.md](S01_S02_GATE4.md). Final acceptance requirements: [CINEMATIC_REQUIREMENTS.md](CINEMATIC_REQUIREMENTS.md).

## Current implementation versus target

`SceneManager` remains the single per-frame owner. `TimelineManager` now advances its one paused GSAP timeline from that stepper, including dev simulation and shared pause. `SignatureDirector` samples S01/S02 model-derived assembly, portal crossing, yard gates and ship travel; `TransitionManager` retains atmosphere participants. Portal, blueprint/assembly and departure are implemented for review; archive matching and later scene actors are not. Web Audio context pause is shared; independent production sound transport remains outstanding.

## One authoritative state

Each cue/transition must describe its complete stable entry and exit state:

- Active source/destination scene and preloaded asset readiness.
- Persistent ship transform, component assembly/material state, visibility and world anchors.
- Camera path, orientation/target, lens, focus and any glass-plane crossing.
- Ocean/wake, sky/fog/weather, lighting/exposure and shadows.
- Interior/crew/clock/engine/map-route/statistic actor states.
- Title/labels/archive compositing state and accessible audience text.
- Sound stems, transport position, gains and envelopes.
- Ambient simulation clock, transition progress and presenter input lock.

Discrete transitions must choose a documented boundary (for example, crossing glass) rather than independently changing visibility on cue arrival. Keep narration manual: a finished timeline waits at its stable exit state until the next cue.

## Lifecycle

```text
request cue
  → validate source/target and required assets
  → preload while preserving the currently visible world
  → capture current state / resolve deterministic entry
  → prepare participants
  → play one shared timeline and simulation clock
  → apply complete stable exit state
  → acknowledge completion and release cue lock
```

Participant responsibilities are prepare, sample/apply progress, settle, reset and dispose. Names are a proposed contract, not existing APIs. Participants never create their own presentation timers or independent GSAP timelines. Camera, material/geometry, atmosphere, text and audio use the same progress and cue completion acknowledgment.

- **Pause:** freeze timeline, ambient simulation and sound transport/envelopes together; resume without a leap. Muting is not pausing.
- **Forward:** begin from current authoritative state; don't silently restart a partially completed camera path.
- **Back:** reverse when safe, otherwise restore the previous complete deterministic state and its assets. Avoid reversing one-way audio while pretending the rest is reversed.
- **Restart/jump:** cancel old timeline and sounds, clean temporary render targets/objects, restore target cue's full state, then run entry. Partial assembly, routes, weather and clock state must not leak.
- **Interruption:** do not allow old asynchronous preload callbacks or completion handlers to overwrite a newer cue; use request identity/cancellation.
- **Failure:** preserve current rendered world with retry/fallback; do not begin a transition with unavailable destination assets or show black frames.
- **Quality switch:** replace rendering detail only; retain progress, ship identity, actor transforms, cue semantics and essential animation. Change only at a safe state if an asset swap cannot preserve them.
- **Simulation:** retain one fixed-order stepper. GSAP and ambient simulation need a common controllable clock for pause, deterministic seek and dev `sim()`; current `sim()` only steps world simulation, not GSAP/audio.

## Transition-specific participants

| Family | Necessary synchronized responsibilities |
|---|---|
| Emergence | Mist/light progression, ship reveal, title spatial materialization, camera and swell |
| Porthole | Real 3D glass and frame; separate shipyard world rendered through aperture; continuous camera, reflection/refraction, crossing-plane switch and resources |
| Blueprint/assembly | Blueprint generated from same ship geometry; corresponding construction lines; keel/frames/plate/deck ordering, material evolution, welding/bolts and weighted trajectories |
| Yard/departure/interior | Yard gates, ship travel, dynamic wake, camera follow, real entrance, interior visibility/occlusion and ambience |
| Map/routes/Aden | Real map surface and geographic data, line draw ranges, markers/counters, camera map traversal, coast/water/weather transformation and restrained tension |
| Clock | Same clock instance/room and anchors; separate hands, continuous slowing, exact 15:01 settled state, synchronized tick and silence |
| Archive/present | Licensed original photo, calibrated perspective/ship silhouette and compositing; exit into modern harbor while retaining ship continuity |
| Finale | Actual ship displacement, stationary camera hold, wake/ambient deceleration, labels disappear intentionally, final sentence alone |

## Blender and source handoff

Before C acceptance, agree and validate one manifest/hierarchy contract for: both ship quality variants, individual assembly groups with rest transforms/order, blueprint correspondence, real porthole glass plane, interior entrance anchors, same clock/hands, map surface, yard gates and scene environments. These are **new requirements to deliver**, not names the existing loader magically supports.

Both quality tiers use the same meter/+Z/y=0 frame, stable anchor positions and actor semantics. The exact clock/interior/map/component names must be coordinated with actual Blender exports before code depends on them. Preserve existing anchors; extend their typed registry deliberately. Validate bounds, hierarchy, UV/material assignments, normals and compression locally before enabling paths in the manifest.

Historical route data and archive photos require source and license records before scene integration. Archive camera calibration depends on the selected real photo; do not invent a placeholder image and call that transition finished.

## Implementation phases and gate evidence

- **C:** reviewed model exports, assembly groups/rest transforms, anchors and material/hierarchy contract; no full-scene acceptance yet.
- **D:** lifecycle/state/participant foundation exercised by emergence → real porthole → blueprint → mechanical assembly → yard departure. Test pause, finish, interruption, back, restart, late/failed loads and both tiers, with visible start/middle/end evidence.
- **E:** add real interior/map/Aden/clock/archive/Leith/final actors to the same engine; test every spoken cue and controlled jumps.
- **F:** weather/wake/reflections, ambient life, light/focus, independently controlled licensed sound and micro-animation polish.
- **G/H:** speech-timing integration, rehearsal, full walkthrough, device performance, offline and static publication validation.

No effect may be marked Accepted until its required assets, meaningful visible motion, deterministic end/reset and real user-flow evidence exist. The current atmosphere-only manager remains Foundation until D produces that evidence.