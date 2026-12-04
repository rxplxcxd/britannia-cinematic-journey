# S03–S08 production review — Gate 5 revision

4 December 2026. Leon authorized proceeding beyond S01/S02 while requiring further continuity and scale correction. **This is a reviewable production revision, not final acceptance of the complete master brief.**

## Implemented participants

- **S01/S02 correction:** proper non-mirrored aperture rotation, 4 mm near plane, glass effects fade at the boundary, no cue-entry mutation on seek. Near-floor blueprint composition rises with v3 construction; model-derived assembly stays intact. Rigging visibility is reapplied even when the assembly pass re-enables modules.
- **S03:** v3 drawing/dining/crew rooms, corridors and state-entrance articulation on the shared ship. Same physical clock advances monotonically. No procedural replacement of the supplied room geometry.
- **S04:** Natural Earth geographic land on the physical v3 chart table, progressively drawn source-supported links, dated port markers, counters with source-checked values, unaltered 1958 IJmuiden photograph at its historic node. The 02:30 camera-polish revision removes the raised/expanded chart world. Two verified schematic links do not represent the complete global voyage network.
- **S05:** geographically clipped Aden coast with explicitly stylized elevation, red-water/weather metaphor, rain/lightning, v3-derived launch silhouettes and representative passengers, selected 450/209 evacuation figures. No invented insignia or casualty total.
- **S06:** same clock slows from its actual entry angle to supplied 15:01 rest; camera exits the room into a bow three-quarter aerial before the unaltered supplied Crown/MOD/OGL original develops. Attribution stays visible. The original is not cropped, recolored, AI-animated or confused with the 1958 image.
- **S07:** archive opacity and camera are inherited, original photo gives way to the same ship and stylized Leith quays/gangway under brighter light. Arrival and visitor opening have separate dates.
- **S08:** same ship moves 260 m during departure and another 150 m through the closing cue; moving wake follows. Final sentence is alone; ship visibility never switches off.

## Architecture and reset

Later camera corrections and their separate visual review are recorded in [CAMERA_POLISH_REVIEW.md](CAMERA_POLISH_REVIEW.md); the earlier evidence register below remains dated evidence, not final acceptance of every transition.

No Canvas replacement, new active camera, React frame state or competing render loop. CameraController remains the sole active-camera writer; NarrativeDirector and ArchiveMoment are sampled on the existing paused GSAP timeline. SceneManager updates ocean/cloud ambience while presenter pause holds narrative progress, camera and clock. Actors retain entry visibility for overlap; reset to S01 returns map/coast/rescue/quays/archive to zero.

## Evidence register

- **39 tests** across camera, aperture proper rotation, actual-entry immutability, construction spline/material windows, cable visibility, clock continuity, visit/mileage units, selected Aden lifts, geographic clipping, final real ship displacement, cue controls and routing.
- Full 19-destination manifest/v3 render inspection completed at 1280×800 Performance with no page errors; this exposed distant Aden framing and chart contrast/caption issues, which were revised rather than accepted.
- The portal boundary images showed the same yard perspective but an extra flattened drawing layer and open-sea background at the handoff; these were removed before the final sequence check.
- Full 21-advance desktop **1280×800 Performance** and mobile **390×844 High** check passed (`scripts/verify-cinematic-flow.py`): SPACE entries, persistent camera UUID, exact position/quaternion inheritance, portal seek, archival opacity, real final motion, left/click and actor reset. No page errors. Runs used the real manifest/v3 assets and supplied original photo, not a demo substitute.
- Archive inspection then exposed a steeper reconstructed ship diagonal than the source image (0.71 vs approximately 0.43). The matched destination was revised toward the measured 0.40 diagonal and exterior lighting restored before photo development; targeted visual recheck follows this revision. Original source pixels and exact aspect remain unchanged.
- Targeted recheck of the revised blend and fully developed original completed at 1280×800; original identity/opacity remained correct, no errors or failed asset requests in the desktop/mobile harness. Angle is closer but projected ship size and landmarks still differ: this is a matched-direction archival dissolve, **not a perfect silhouette morph**.
- Settled full-flow samples: Performance **14–220 draw calls**, maximum **93,604 triangles**; High **11–369 draws**, maximum **160,548 triangles**. Software-rendered frame rates are not device measurements; budgets still need optimization before ordinary-laptop certification.

## Not complete / acceptance dependencies

- The uploaded archival photo's Crown/MOD/OGL statement was supplied by Leon. Exact exposure date/place/photographer and seller-to-MOD provenance have not been independently confirmed. Pixel-perfect photo/3D lens and silhouette match remains a visual refinement task.
- An authentic complete itinerary is needed before the requested larger historic route network can be drawn. No invented links are used to make it appear complete.
- The supplied v3 has no engine-room module; reduced technical/crew staging does not prove an engine interior.
- Leith is contextual quay infrastructure, not a complete reference-reviewed Ocean Terminal/Edinburgh skyline.
- Physical room-path collision/occlusion, archive matching, coherent map-to-coast material morphing and close model texture work need another visible review. These are not marked Accepted.
- Recorded audio/stem mixing, full micro-animation families, four authentic image requirement, educational/rehearsal deliverables, offline/static publication and actual laptop/browser-device benchmarks remain F/G/H.
- Sandbox Chromium uses software rendering. Its fps is not a laptop benchmark. Real GPU appearance, sound and physical input feel cannot be checked here: use the preview on the intended laptop, SPACE through all chapters, P to pause, M for sound, then compare Performance/High.

Skill shaping the implementation and verification: **3d-game**.