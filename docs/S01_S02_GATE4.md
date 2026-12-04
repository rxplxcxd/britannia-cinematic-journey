# S01/S02 — Gate 4 review

4 December 2026. Authorized by Leon: build S01/S02 now against the synced Blender v1, while Blender refinement continues separately. **Implemented for review; not user-accepted or device-certified.**

**Later revision:** Leon approved proceeding to E at 01:53 UTC. v3 is now active. The porthole mapping has been corrected to a proper rigid rotation with a 4 mm near plane and reversible sampling; construction now begins close to the dock floor and rises with the ship. Presenter pause holds narrative/camera/clock while sea/cloud ambience continues. The v1-specific evidence below is preserved as the original gate report, not a description of the latest asset inventory. Current E status is in CINEMATIC_REQUIREMENTS.md.

## Actual geometry and motion

- Synced `britannia_high.glb`: 1.08 MB, 40,259 triangles, 38 meshes, nine actual anchors; no embedded animation clips. Runtime retains its meter/+Z/waterline frame without renormalizing.
- Real brass aperture, recess and bolts at the supplied porthole anchor. A live second-world render uses the source camera's transformed position, direction, lens and aspect. Only the physical disk shows it; no circular screen overlay or still image. Mild lens distortion/reflection disappears when the glass plane is crossed.
- Original 3D working drydock: textured floor/quays, brick working galleries, windows, rails, timber supports, connected gantries, animated carriage/cable and two hinged lock leaves. Historically inspired visual reconstruction, not a surveyed John Brown yard.
- Blueprint is generated from actual model edges on a physical working sheet, explicitly labelled model-derived reconstruction, not an authentic archival document.
- Drawing lines lift into the same shape; cross-section-derived frames and keel become steel; hull triangles are partitioned into weighted plate bands without changing their final coordinates. Shafts/propellers, decks, superstructures, bridge/funnel, masts, rigging/boats/windows/rails follow in mechanical order. Seams/fasteners and synchronized welding particles/quiet synthetic clanks support assembly.
- Complete assembly switches seamlessly back to the original hull meshes, reducing settled exterior draw calls. No stand-in ship replaces the supplied Blender geometry.
- Drydock floods, gates open before travel, the master ship physically moves 190 m along +Z, a moving stern wake follows, and the camera tracks into open water. Subsequent exterior foundation cameras inherit the departure offset rather than teleporting the ship back.
- Scene 1 title exists on a spatial sprite; mist, lighting and camera evolve under the central timeline.

## Cue and lifecycle contract

Original cue count/order remains 22. S02 timings are 7.5 s (portal/drawing), 22 s (construction), 14 s (departure). These run during manual narration, then hold. SPACE/click next, left back, R restart; P or the pause icon freezes timeline, world animation and Web Audio context. Back restores the previous full stable cue; restart reconstructs entry; rapid advance cannot skip a locked signature cue. Quality switches using the same manifest URL do not reload or reset assembly progress.

`TimelineManager` is paused from GSAP's global ticker and advanced only from the existing SceneManager stepper. Dev `sim()` therefore advances transitions as well as world motion; `seekTransition(p)` samples the actual timeline. No new R3F loop or parallel ship is introduced.

## Verification

Pure-rule tests cover drawing entry, frame/plate/deck ordering, final construction state, gates/flood-before-motion, actual departure clearance, glass transforms and reset. Timeline tests cover pause/resume, cancellation and deterministic seek/completion. Existing cue and routing tests also run.

Browser review used the real manifest-loaded Blender model, visible before/after glass crossing, frames, moving plates, decks, completed ship, gates, departure and reset. High-tier 1280×800 and Performance-tier 390×844 keyboard flows passed: SPACE through the full sequence, icon pause with simulation clock freeze, quality switch without progress reset, left-back and R-restart. No page errors or failed asset requests. Sixteen tests passed across four files. Settled exterior is approximately 50 draw calls; transient plate assembly is higher, reduced by coarser exact-geometry bands.

## Remaining limitations / next checkpoint

- Gate 4 awaits Leon's visual Go/No-Go. No S03–08 signature production is authorized by this handoff.
- Blueprint/yard are original explanatory reconstructions; final source and historical reference acceptance remain Gate 1 work.
- User-supplied Blender geometry still governs historical silhouette, detail, windows and rigging. Separate high/performance assets and reference-reviewed final model remain external Blender refinement.
- Glass uses a deliberately subtle optical shader, not full ray-traced refraction/reflection. Water still approximates sky/light reflection, not a reflected ship render.
- Current sound remains synthesized fallback, including assembly clanks; independently sourced recorded stems and production sound mixing remain F. Master mute/volume and shared pause work; independent per-sound controls are not finished.
- Real-GPU appearance, ordinary-laptop framerate, physical input feel and audible sound cannot be certified in the software-rendered sandbox. Open the preview, advance through S01/S02 with SPACE, pause with P and test M on the intended presentation laptop.
- School script timing needs rehearsal against the longer assembly sequence. Offline/static deployment remains H.

Skill used: **3d-game**.