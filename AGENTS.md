<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project Architecture & Verification Hooks (Britannia)

- **Master Ship Coordinate System:** `1 unit = 1 meter`, bow points `+Z`, stern `-Z`, waterline `y = 0`, LOA `~125.7 m`. Both `src/ship/BritanniaPlaceholder.ts` and incoming Blender GLB models (`public/models/`) follow this exact frame and expose named anchor empties (`ANCHOR_porthole_01`, `ANCHOR_hull_track`, `ANCHOR_deck_entry`, `ANCHOR_interior_door`, `ANCHOR_bow`, `ANCHOR_stern`).
- **Blender Asset Drop-In Contract:** `src/ship/BritanniaLoader.ts` reads `public/models/manifest.json` so missing GLB files never cause 404 network errors; setting `"shipHigh"` / `"shipPerformance"` in `manifest.json` swaps the placeholder transparently.
- **Single Per-Frame Stepper:** `src/core/SceneManager.ts` owns all per-frame animation (`ocean`, `sky`, `particles`, `cameraController`, ship buoyancy, `perfMonitor`) inside one R3F `useFrame` hook; React state only switches UI overlays and quality tiers.
- **Pure-TS Cue State Machine:** `src/presenter/CueController.ts` imports neither React nor Three.js so presentation cue rules stay covered by `src/test/cue-controller.test.ts`.
- **Dev Verification Hooks:** `src/routes/index.tsx` uses `ssr: false`; `[data-scene-ready="1"]` waits for manifest/ship initialization. Dev `window.__game` exposes `state` (including signature actors), `next()`, `prev()`, `goToCue(id, instant)`, `goToScene(id, instant)`, `completeTransition()`, `seekTransition(progress)`, `pause(value)`, `setQuality(tier)`, `sim(seconds)` (world and timeline), and `audio`; URL deep links support `?cue=S01-01`, `?scene=S05`, and `?quality=performance`.
- **Production traceability:** Keep the verbatim master directive, prototype brief and approved plan in `docs/`; update `docs/CINEMATIC_REQUIREMENTS.md` and root `roadmap.md` when completing production work, because cue declarations and exterior camera substitutes are not evidence of finished narrative effects.
- **Transition implementation boundary:** SceneManager owns the stepper and SignatureDirector samples S01/S02 actors through its one TimelineManager timeline; GSAP's timeline stays paused from the global ticker and advances via step(), so pause, seek and simulation share progress. Other families in `docs/CINEMATIC_TRANSITION_ENGINE.md` remain target specifications.
- **Model-derived signature actors:** Build drawing edges, hull plate bands and structural sections from the loaded ship under its persistent root; restore original hull meshes once settled and rebuild actors only when the manifest asset changes, so Blender refinements preserve geometry and same-URL quality switches preserve progress.
- **Live portal ownership:** PortholePortal renders a separate yard scene into a physical glass disk from a transformed source camera inside SceneManager's existing step; at the glass boundary transfer the same yard group into the main scene, so the aperture has parallax without a second presentation loop.
- **Construction materials and surfaces:** Clone assembly-mutated model materials, dispose owned derivatives, and resolve generated surface colors/textures from CSS cinema tokens; never mutate cached GLTF materials or reframe imported ship coordinates.
- **Persistent camera director:** CameraController alone writes the active camera; beginCue captures the actual displayed position/quaternion and logical lens, scene producers sample destination paths, and only initialization/explicit resets use instant poses, because cues must never restart the camera. The portal's auxiliary render camera remains a transformed view, not an active presentation camera.
- **v3 assembly contract:** Use original Hull_Block groups for curved steel assembly, mesh extras for staged parts and exact source-clipped Blender plank derivatives; do not repartition an already modular hull, because that multiplies draws and obscures the asset contract.
- **v3 rooms and articulations:** ShipPresentation owns cloned interior materials, room lighting and original-rest clock/part controls under the master root; retain GRP_Interior in both quality tiers and use dev __game.cutaway(side)/explode(amount) for reversible inspection, because external-only LOD must not delete narrative rooms.
- **Narrative participants:** NarrativeDirector samples chart/coast/rescue/quays/final motion on SceneManager's existing timeline; pure narrativeRules holds sourced values and documented endpoint links, because named cues must animate real actors without invented voyages or a second frame loop.
- **Reversible portal sampling:** The +X aperture uses a proper rigid Y rotation (local +Z maps to destination -X); near plane is 4 mm and glass treatment tends to zero at crossing. Sample the destination pose without mutating cue entry, because repeated seek/back must reproduce the live portal perspective.
- **Archive provenance gate:** Only licensed clean originals become archival destinations; retain user-supplied provenance separately from independently verified evidence. A 1958 image belongs to its dated map node, not a 1997 transition.
- **Camera route audit:** CameraRoute samples arc-length paths and quaternion orientation with distance-aware duration/arrival holds; StructuralPassage audits actual model triangles and opens reversible local irises ahead of unavoidable crossings, so the same camera never silently clips solid structure. Exterior side changes round the bow. Dev D panel and __game.setCameraPace tune travel duration for subsequent cues.
- **Physical chart binding:** NarrativeDirector derives chart position/scale from the loaded table and retains them throughout S04/S05; only ink/routes/statistics animate, so cartography cannot fly through the roof.
