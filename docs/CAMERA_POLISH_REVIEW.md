# Camera and animation polish — 4 December 2026

Leon’s 02:30 visual feedback: the physical chart must not fly through the roof, travel must allow time to admire Britannia, and unavoidable structural passages must be deliberately staged on one continuous camera.

## Changes in this revision

- Removed the chart’s 105×/145× expansion and 65 m/95 m vertical lift. All map cues retain the actual v3 table position, quaternion and 0.708 scale derived from its 2.3 m paper surface. Ink, selected route lines, markers, statistics and the dated photograph animate on that table.
- Kept interior rooms and lighting active throughout S04. Chart camera stays below the ceiling fixture; labels are laid flat on the paper rather than camera-facing sprites.
- Introduced an immutable CameraRoute: arc-length sampling, inherited entry quaternion, quaternion interpolation, distance-aware duration and a final 12% quiet arrival. Interior travel targets 2.4 m/s rather than assigning 3 seconds to dozens of metres. Exterior travel targets 9 m/s, with a smooth ease budget rather than instantaneous acceleration.
- Minimum cue durations: hull track 4.4 → 18 s, aperture approach 3.4 → 7 s, portal/blueprint 7.5 → 14 s, assembly 22 → 30 s, yard departure 14 → 24 s, final departure 4.8 → 30 s, final sentence travel 3.5 → 20 s. These are measured timing changes, not a claim about perceived speed on a physical device.
- Corrected hull-tracking anchor side: the track previously inherited a -X anchor while the portal sits on +X, causing an unnecessary hull shortcut. It now follows the aperture side.
- Reauthored room paths around the ante-room openings, dining-room aisle and state entrance. Clock return no longer repeats an outside-door trip when already inside. Exterior side changes travel around the bow, not through the ship.
- StructuralPassage audits actual loaded-model triangles along the route. For unavoidable deck/partition crossings, a local circular aperture opens ahead of the lens and closes behind it. It retains surrounding structure and a subtle brass edge instead of hiding the whole hull, switching cameras or hard-cutting. Opening/reset uses the same route progress and SceneManager stepper. This is cinematic geometry treatment, not free-roaming physics or a historical claim of moving walls.
- The v3 model, original archive photograph, material-specific assembly, clock, sourced data, water and all existing chapter participants are preserved.
- Dev-only D diagnostics include a travel-time multiplier and Copy settings; changes affect subsequent cues. `__game.setCameraPace(value)` offers the same adjustment for device feedback.

## Verification

- 48 tests pass in 11 files: exact inherited camera entries, distance-sampled routes, narrow-corridor overshoot, arrival hold, chart placement, concrete timing values, real model-triangle obstruction detection, harmless bypass routes, reversible wall openings, assembly/cable lifecycle, clock, historical facts and cue inputs.
- Build signal: OK after the lamp/label refinement; no manual build or typecheck substituted for the preview signal.
- Desktop/mobile table screenshots initially exposed a fixture occupying the final camera view. Camera height was lowered and labels corrected before the final sequence pass.
- Full real-manifest walkthrough passed all 21 SPACE entries at 1280×800 Performance, with four sampled states per cue, unchanged active-camera identity/inherited entry, physical chart invariance, pace adjustment, back/reset and no page errors. High 390×844 chart framing also passed with no failed requests or page errors.
- A subsequent focused actual-model S03 passage check confirmed shader compilation, visible crossing and closure at arrival. Reduced interior spline tangents removed six unnecessary partition intersections on that route (11 → 5). Final departure stays on the same side to remove a redundant bow circumnavigation; the earlier full walkthrough predates those last two adjustments.
- The sampled whole sequence before the final route corrections totaled 602 seconds, excluding presenter holds. This is deliberately slower but exceeds the original 8:30–8:45 target; narration rehearsal and selective tuning remain required. Performance snapshots reached 220 draws and use software rendering, not certified laptop performance.

## Remaining acceptance boundaries

The browser cannot establish real-GPU appearance, speaker sound, physical touch feel or laptop frame rate. On the intended laptop, open the preview, use SPACE through S03/S04/S05, P to pause, and D to compare quality and adjust camera travel time; copy any changed timing setting back for rehearsal tuning.

Local apertures intentionally treat currently unavoidable structure crossings, not every furniture edge. Room texture richness, exact archive silhouette matching, complete route evidence, the missing engine-room model, reference-reviewed Edinburgh scenery, production audio and final speech rehearsal remain earlier production gates; none is certified by these camera fixes. The entire film’s timings must be rehearsed with speech before the 8:30–8:45 target is accepted.

Skill used: **3d-game**.