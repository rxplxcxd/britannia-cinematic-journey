# BRITANNIA — Cinematic production requirements and gap audit

Audit date: 4 December 2026. This is a production acceptance register, **not a claim of implementation**.

## Current E production revision — 4 December 2026, after Leon's continuation approval

The tables below remain the original baseline audit; their “missing” and placeholder-model statements are not the current asset inventory. Current manifest uses v3, with rooms retained in both tiers.

- T02 revision: correct rigid portal rotation, 4 mm near plane, zero glass distortion/sheens at the boundary, destination sampling independent of seek history. Desktop/mobile boundary and seek playback verified; no claim of perfect final optical match.
- T03/T04 revision: existing v3 construction retained, camera begins 2.05 m above the drawing and rises with the growing ship; final reveal is closer than the previous 118 m/25 m pose.
- T06/T11: model-derived room routes and hinged state entrance; Drawing Room, Dining Room, corridor/crew, chart house and same physical clock. Clock advances monotonically and slows from its actual entry to original 15:01. Spatial clipping/room lighting still require iterative review; no engine-room asset exists in supplied v3.
- T07/T08: actual Natural Earth ink/land on the physical v3 chart table, animated **two source-supported endpoint links**, port markers and verified counters. The later 02:30 correction removes all flying/expanding chart motion; the camera films the chart in place. No fabricated globe-spanning itinerary. The network ambition remains blocked by complete historical voyage data.
- T09/T10: Natural Earth clipped Aden coastline (stylised elevation), labeled storm/red-water metaphor, rain/lightning, asset-derived launches, representative passengers, selected verified evacuation figures. This is **not** an exact photographic reconstruction or full historical boat inventory.
- T12: Leon's screenshot analyzed in ARCHIVE_IMAGE_ANALYSIS.md; later clean 2157×1618 original and user-supplied MOD/OGL v3 statement enable the **unaltered** archival destination and history-to-present dissolve. Exact exposure date/place/photographer remain unverified; perfect lens/silhouette match is not claimed. No AI repainting or substitution by the unrelated 1958 photograph.
- T13: S06-03 exits the same Drawing Room into the aerial/archive composition; S07-01 inherits that aerial and image opacity while stylised Leith quays/gangway and brighter air develop. Date labels distinguish arrival from opening. Exact Ocean Terminal/Edinburgh surroundings remain missing.
- T14: actual same-root ship translation continues through the final sentence, with wake and no visibility switch. This is a symbolic closing, not a claim that the museum ship currently sails.
- Living sea/clouds continue while presenter pause holds narrative/clock/camera. Recorded sound layers, independently mixed production audio, authentic image quartet, offline delivery and real-device benchmarks remain outside this E revision.

Source evidence: SOURCES.md and ASSET_LICENSES.md. The 39 rule tests pass, including proper rigid portal mapping, entry immutability on seek, cable visibility, concrete historical values and real final ship displacement. All 21 SPACE entries passed on desktop/mobile with a persistent camera and original archive identity. See S03_S08_GATE5.md for visible limitations. No E effect is marked Accepted merely because it is implemented.

**02:30 polish revision:** distance-aware arc-length camera routes, quiet arrival holds, correct hull-track side, doorway/aisle-aware room routes and model-triangle-audited reversible local structural apertures. Physical chart placement remains invariant. 47 tests pass; current visual evidence and remaining acceptance limitations are maintained in [CAMERA_POLISH_REVIEW.md](CAMERA_POLISH_REVIEW.md). Earlier full-flow evidence above belongs to the earlier revision, not automatic acceptance of this one.

## Authority and current checkpoint

- Original master directive, including the approved speech: [MASTER_DIRECTIVE.txt](MASTER_DIRECTIVE.txt), preserved verbatim.
- Approved hybrid production workflow and checkpoint order: [PRODUCTION_PLAN.md](PRODUCTION_PLAN.md), preserved verbatim.
- Original first prototype brief: [PROTOTYPE_BRIEF.md](PROTOTYPE_BRIEF.md), preserved verbatim.
- Leon's latest complete cinematic checklist supplements the master; its 14 transitions and priorities are mapped below.
- The approved checkpoint policy overrides the original instruction to never stop. Phase B has been delivered for review; this audit does not approve C or bypass D's signature-prototype Go/No-Go.
- Scene 05 uses **stylized blood-red water**, overriding the production plan's alternative recommendation. This is a war metaphor, not a claim about historical water or weather.
- The later speech section sets the planning target to **8:40**, preferred **8:30–8:45**, maximum **10:00**. Earlier scene windows remain storyboard estimates pending rehearsal.

## Status vocabulary

**Foundation** = relevant code exists, but the final cinematic effect is incomplete. **Missing** = no implementation of the requested effect found. **Blocked** = needs the named asset, source verification or checkpoint approval. **Accepted** requires visual playback and reset evidence, not just a cue entry, screenshot or passing compilation.

The verified configuration contains 22 cue states: one initial state, 19 spoken-script SPACE cues and two added S01 camera steps (hull tracking and porthole approach). All 22 have camera/atmosphere definitions; that does **not** mean 22 finished narrative animations.

### What actually exists now

**Update after authorized S01/S02 production:** synced Blender v1 is integrated; live physical porthole/yard crossing, model-derived blueprint/frames/plate assembly, mechanical component order, gates/flooding, physical departure, moving wake and shared pause are implemented for Gate 4 review. See [S01_S02_GATE4.md](S01_S02_GATE4.md) for actual geometry, timings, reset evidence and remaining limitations. The original audit below is a dated baseline, not the current S01/S02 implementation state. T01–T05 and SYS01–SYS04 now have real S01/S02 participants; they are **reviewable, not Accepted** until Leon approves the checkpoint. S03–S08 and F/G/H remain unfinished.

- Procedural 3D exterior ship, shared ship root, six named camera anchors and manifest-based GLB replacement.
- Gerstner water with micro-normal detail, approximate sky/light reflection and fixed footprint foam; this is not actual ship reflection or a moving stern wake.
- Shader sky with drifting clouds, layered mist planes plus exponential fog, particles and scene light/atmosphere blends; not true volumetric fog or a complete weather system.
- Exterior GSAP camera moves; Scene 02–08 resolve mostly to exterior camera and atmosphere stubs.
- Manual cue navigation, debounce, scene restart, guide, diagnostics and two quality profiles.
- Synthesized ocean/swell/ticking fallback, master volume/mute and first-interaction audio unlock. Not independent production sound stems.
- Timeline pause/resume methods exist, but no presenter pause action and no shared pause for world animation/audio.
- Final sentence display exists, but the ship is hidden at its final cue; the requested physical departure is missing.

All five model entries in the current manifest are null. The loader currently consumes only the ship entries; merely dropping a shipyard or clock file into the folder will not implement those scenes. There are no production interior, map, Aden, Leith, archive or recorded audio assets in the inspected project. Current tests cover foundation rules, not signature morphs.

## 1. One persistent ship and world

| ID | Requirement | Current state / production dependency |
|---|---|---|
| SH01 | Original, historically informed Blender Britannia; accurate silhouette and proportions, reusable across all chapters | Procedural placeholder; C requires reference-reviewed Blender model |
| SH02 | Red underwater hull, navy hull, gold stripe, white structures, cream funnel; bow/stern, decks, bridge, windows, portholes, railings, masts, boats, propellers and close-up detail | Exterior foundation; C close-up geometry/material review required |
| SH03 | One coordinate frame, component hierarchy, stable anchors and material identity | Foundation: meters, bow +Z, waterline y=0, length approximately 125.7 m; incoming assets must match |
| SH04 | Individually addressable keel, frames, plates, bolts/seams, decks, superstructure and detail groups in assembly order | Missing animation-ready Blender hierarchy; C prepares it, D animates it |
| SH05 | State Drawing Room, State Dining Room, royal rooms, corridors, bridge, engine room and crew areas | Missing; reference-based geometry in E, not painted room images |
| SH06 | Same clock and room in S03/S06; separate hands and stable camera anchors | Missing clock/room assets; C/E handoff |
| SH07 | Shared PBR materials: metal, glass, painted wood, teak, fabric, paper and water; lighting respects geometry | Partial exterior materials; production textures, UVs and material review outstanding |
| SH08 | High/Performance exports, distance-aware LOD and compression with local decoder support | Quality budgets exist; no production LOD assets, distance switching or bundled Draco decoder found |
| SH09 | Consistent ship identity during portal, assembly, archive match, modern harbor and symbolic final departure | Persistent root exists; transition continuity unproven |

## 2. All fourteen transitions

Every row requires defined start, intermediate motion, end, backward navigation, interrupted execution and restart. Camera/lighting/audio must agree on one transition progress; the audience must not see a jump, geometry pop, black loading frame or unrelated crossfade.

| ID / priority / phase | Transition | Required visible result | Current gap |
|---|---|---|---|
| T01 / B / D,F | Emergence | Dark ocean → silhouette → mist separates → model illuminated; title emerges from mist/light, not a text box | Reveal camera, mist/light blend and CSS title foundation; depth-integrated reveal unfinished |
| T02 / A / D | Porthole / glass | Actual framed 3D glass; animated shipyard already visible beyond it; reflection/refraction and depth; continuous crossing, distortion removed at glass plane | Approach only; no portal render, shipyard or plane-crossing logic |
| T03 / A / D | Blueprint to reality | Model-matched technical plan on 3D floor; glowing lines lift into keel and frames, then hull; material evolves from drawing to steel | Missing blueprint, corresponding geometry and morph |
| T04 / A / D | Mechanical assembly | Plates approach hull; seams/welding and bolts connect; decks, structures, rails and masts assemble with weight and mechanical order | Missing modular assembly animation |
| T05 / A / D,E | Departure | Yard doors/environment open; same completed ship moves out; camera follows; water/light/world develop continuously | Exterior camera substitute only; no moving ship or yard |
| T06 / A / E | Exterior to interior | Track hull, align real window/open door and travel into reference-based rooms; spatial occlusion/depth rather than fade | No interior geometry or entrance path |
| T07 / A / E | Map reveal | Navigate room to actual map table; approach map until cartographic world fills frame, room recedes behind its surface | High ocean camera substitute; no room/table/map |
| T08 / A / E | Route morph | First verified route grows, others branch into network; camera follows geography and reaches Aden | No map, route data, line drawing or geographic zoom |
| T09 / A / E,F | Storm transformation | Map sea becomes Aden coast; calm blue changes to blood-red storm; clouds, lighting, wave strength, ship movement and restrained sound synchronize | Blood/wave/light/particle foundation; no spatial map/coast transformation or full weather |
| T10 / A / E | Humanitarian reveal | Respectful evacuation reconstruction with people moving toward ship; verified context and numbers; no invented insignia or fabricated archival scene | Exterior bow-angle substitute only; no evacuation actors/context/data |
| T11 / A / E | Clock return and stop | Leave storm, pass into same room, find same clock; second hand slows, tick grows against quiet world; all hands settle at 15:01 | Slow tick/silence fallback and reduced buoyancy; no physical clock or return path |
| T12 / A / E | Animation to historical reality | Align 3D ship/camera perspective and color to selected licensed historical photo; original recognizable, unaltered photo becomes final frame | No selected photo, rights record or matched 3D composition |
| T13 / A / E | History to present | Authentic photo gives way to spatial reconstruction; camera rises, historical surroundings transform into modern Leith/Edinburgh, same ship connects them | Exterior camera/daylight substitute; no archive/harbor transformation |
| T14 / A / E,F | Final departure | Ship slowly moves out while camera stays; wake/light/waves/ambient animation slow; only mandatory sentence remains, with hold | Camera pullback and abrupt ship visibility change; no real departure |

For T12, compositing the original photo is intentional: it is the historical destination, not a shortcut replacing a spatial transition. Never deform or recolor the original archival asset and call it authentic. T14's sailing-away image is a closing metaphor; it must not suggest the permanently berthed museum currently sails.

## 3. Eight chapters and sixteen principal moments

This two-moment-per-chapter grouping is an editorial tracking breakdown, **not sixteen extra SPACE presses**. Preserve the approved speech cues; internal mechanical stages can be timeline beats within a cue.

| Chapter / provisional window | Principal moments | Transition chain / completion condition |
|---|---|---|
| S01 The Palace Appears / 00:00–00:50 | M01 mist/ship/title emergence; M02 hull tracking and portal crossing | T01 → T02; shipyard visible through glass before crossing |
| S02 The Birth of Britannia / 00:50–01:55 | M03 drawing becomes structure; M04 weighted assembly and launch/departure | T03 → T04 → T05; construction ends with identical master ship |
| S03 A Palace at Sea / 01:55–03:05 | M05 state rooms/royal life; M06 crew/engine cutaway, normally ticking clock and map approach | T06 → T07; genuine connected interiors, first clock motif |
| S04 A Global Ambassador / 03:05–04:20 | M07 first routes; M08 accelerating network/verified statistics and Aden zoom | T08; accurate geography, no invented journeys |
| S05 More Than Royal Luxury / 04:20–05:35 | M09 Aden storm transformation; M10 evacuation and verified context | T09 → T10; dramatic but respectful, blood-red metaphor |
| S06 The Last Voyage / 05:35–06:35 | M11 same clock slows/stops at 15:01; M12 camera matches authentic archive | T11 → T12; emotional stillness and source-checked moment |
| S07 A New Home / 06:35–07:35 | M13 archive/history becomes modern Leith; M14 elevated Edinburgh and visitor attraction | T13; correct arrival/opening dates, recognizable current setting |
| S08 The Legacy / 07:35–08:30 | M15 personal reflection and departure; M16 quiet water and final sentence hold | T14; alone: “Some ships carry people, others carry history.” |

## 4. Living animation requirements

| IDs / priority | Required animation family | Audit / destination |
|---|---|---|
| W01–W03 / B | Small wind waves plus slow swell; believable reflection of ship/sky/lights; moving stern wake and contact foam | Gerstner/micro-normal/sky-light approximation and fixed foam foundation; actual ship reflection/moving wake missing; F |
| W04–W06 / B,C | Small spray, rare subtle fish, heavy roll/pitch/heave, scene-dependent wave strength and weather | Particles/buoyancy/wave presets exist; dedicated spray/fish and production sea tuning missing; F |
| AT01–AT03 / B | Wandering clouds; depth-aware mist layers; god rays and moving sunlight | Cloud/mist/light foundation; rays and deliberate moving light missing; F |
| AT04–AT06 / B,C | Distant birds/gulls, airborne particles, coherent calm-to-storm change | Generic particles and atmosphere blend; birds and integrated weather missing; F |
| AT07–AT08 / B | Lightning illuminates geometry briefly; rain streaks and drifting storm fog | Fast falling dot-particles only; lightning and proper rain missing; E/F |
| SH10–SH12 / B | Moving flags, historically appropriate funnel smoke, gently changing window light | Missing; F; flags/smoke need period references |
| SH13–SH16 / B | Metal/glass light motion, operable doors/portholes, crew silhouettes and hull contact water | Static material/exterior foundation; moving components/crew missing; E/F |
| SH17 / B | Realistic soft shadows and ambient occlusion that survive quality changes | Shadow lighting foundation; dedicated AO and reference visual review missing; F |
| IN01–IN03 / B | Corridor travel, timber reflections, subtle curtain and shadow movement | No interior assets/animation; E/F |
| IN04–IN06 / B | Room lighting, depth/parallax, visible deck connections and animated cutaways | Missing; E; choose cutaway paths that retain ship orientation |
| IN07–IN08 / A,B | Engine mechanical elements, same physical clock and independently animated hands | Missing; E; clock stop is A, engine motion B |

## 5. Infographics, camera and typography

| ID | Acceptance requirement | Current gap |
|---|---|---|
| D01 | Counters count to source-verified values; progress bars fill; numbers/labels reveal gracefully | No production data display |
| D02 | Accurate route lines grow; points pulse; ports appear sequentially; camera moves over real geography | No route/map system |
| D03 | Perspective-aware bars rise from map/floor, timelines develop progressively | Missing; use only where they support speech |
| D04 | Licensed historical details/photos appear at verified geographic points | Missing asset/source register |
| D05 | Infographics leave by intentional transformation, not abrupt disappearance | Missing |
| C01 | Tracking, dolly, orbit, detail zoom and water/deck/aerial elevation changes | Exterior pose/tween foundation; full directed paths unfinished |
| C02 | Porthole/window/door crossings and corridors with foreground/background parallax | Missing |
| C03 | Deliberate focus transfers and controlled depth of field | Missing |
| C04 | Smooth acceleration/braking, no jumps, stable ship orientation, same asset and anchors | Tween foundation; all transition paths need playback proof |
| TX01 | Mist/light/particle title, elegant heading motion and historical year marks | CSS title reveal only; spatial integration/years missing |
| TX02 | Object-attached labels and leader lines; perspective-aware text on map/surfaces | Missing |
| TX03 | Consistent serif/sans typography/easing; minimal text, no occlusion or sudden blocks; final sentence alone | Basic typography/final text foundation; per-camera composition review required |

Data candidates from the approved script are **not newly verified by this audit**: 44 service years; over one million nautical miles; over 600 ports; 135 countries; 968 official visits (696 abroad, 272 British waters); around 220 Yotties; launch 16 April 1953; entry into service 11 January 1954; Aden 450 on 17 January 1986 and 209 two days later; decommissioning 11 December 1997; 15:01; Leith arrival 5 May 1998; public opening 19 October 1998. Record official sources and any corrections before showing them as verified. Route examples must not masquerade as a complete historical itinerary.

## 6. Sound, cue control and delivery

| ID / priority | Requirement | Current gap / phase |
|---|---|---|
| AU01 / B | Quiet independent ocean, wind, waves, birds, creaks, yard mechanics/metal/welding, interior, engine, clock, Aden tension and closing music | Synthesized fallback groups only; licensed local stems missing; F |
| AU02 / B | Each sound has gain/start/stop/fade control; cue-synchronized, speech-safe mix; no streaming; master mute/volume; works silently | Master/unlock foundation; independent stems and shared clock missing; F |
| AU03 / A,B | Clock normal in S03, slows continuously in S06, final understated stop/silence | Fixed-interval tick fallback, not continuous synchronized clock motion; E/F |
| SYS01 / A | Central transition engine coordinating scene entry/exit, shared ship, camera, environment/light/materials, actor animation, data, typography and audio | Current TransitionManager blends atmosphere only; target contract in CINEMATIC_TRANSITION_ENGINE.md; D/E |
| SYS02 / A | Manual SPACE/right/click/tap advance once, left back, R restart; repeated inputs don't skip cues | Foundation; full scene reset/interruption testing still required |
| SYS03 / B | Shared pause/resume for timelines, ambient world and audio; per-scene tests; independent animation start/end state | Timeline method only; complete presenter pause missing; D/E |
| SYS04 / A | Preload upcoming scene before transition; error/fallback without black screen; reset on scene changes and controlled backward jumps | Ship cache/placeholder only; scene dependency preload and reset missing; D/E |
| SYS05 / B | B special cue, H private guide, F fullscreen, ESC controlled exit; guide has current/next cue, facts, speech, timing and pronunciation | Basic controls/guide exist; B chime and ESC overlay-close only, no configured narrative special cue/menu; G |
| SYS06 / A,B | High/Performance retain same essential animation/story; usable weak-GPU fallback and local asset delivery | Lower budgets/error message exist; no narrative-capable non-WebGL fallback; F/H |
| ED01 | Approved English Grade-10 speech with source-documented corrections and exactly matching cue order | Original speech preserved; final rehearsal documents missing; A/G |
| ED02 | Word count, speech time, pauses, animation overlaps and audience buffer; actual timed rehearsal, no double counting | Missing; G; extra S01 steps need timing integration |
| ED03 | Printable full script, cheat sheet, pronunciation guide, half–one A4 handout, automatically counted ≤10-word note card | Missing; G |
| ED04 | At least four visual images, with sources/rights recorded; no fabricated archive or full speech on screen | Production licensed images missing; A/E/G |
| DEL01 | Sources/references/license register; reproducible Blender scripts and previews; legal repository assets | Missing production registers/assets; A/C |
| DEL02 | Static GitHub Pages build, correct base paths/fonts/audio/models/decoder URLs; published URL tested | Not deployed; H; root-relative loader paths still need base-path handling |
| DEL03 | Offline after first asset caching, installable package/local instructions; test with network disabled | Missing; H; preserve TanStack Start and implement its static deployment strategy |
| QA01 | Every cue and transition played forward/back/restart, keyboard-only, touch, pause, late loads, quality change and resource cleanup | Foundation unit tests only; D through H |
| QA02 | Ordinary-school-laptop measurements, stable framerate, responsive input, geometry/texture/shader budgets, no leaks | Quality profiles/monitor foundation; actual laptop validation outstanding; F/H |
| QA03 | Honest gate report: geometry, working animation, screenshots/video, weaknesses, improvements/retest, limitations and final URL | This audit corrects scope claims; each future gate requires new evidence |

## 7. Production acceptance policy

1. Deliver A effects before polishing C details; B improves coherence, not feature count. Do not silently drop B/C requirements: defer them explicitly to their phase.
2. For each effect record asset/source dependencies, entry state, exit state, cue timing, reverse/reset behavior and both quality-tier behavior.
3. Test pure rules with concrete values where applicable; then inspect visible start/middle/end. A screenshot alone cannot prove motion or reset.
4. Use the real asset/cue path, not a demo substitute, for gate acceptance. Mark any missing asset as blocked rather than “complete.”
5. Recheck camera framing and text at desktop/mobile sizes, errors/requests, interrupted loads and memory cleanup.
6. Real GPU appearance, sound, feel and laptop framerate require device review. Sandbox evidence must not be presented as those measurements.
7. Final acceptance requires all eight chapters, no critical placeholder, all signature transitions, educational materials, legal sources/assets, offline operation and tested deployment.

## Next checkpoint

Phase C: receive and review the original Blender ship, modular assembly hierarchy, glass/portal anchors and quality exports. Phase D then proves S01/S02 **end-to-end**, including T02–T05, before full production. The audit and engine specification are complete; those visual effects are not implemented by this documentation update.