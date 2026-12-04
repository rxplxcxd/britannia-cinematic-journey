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
- **Dev Verification Hooks:** `src/routes/index.tsx` uses `ssr: false`; `[data-scene-ready="1"]` signals the first rendered frame with the ship mounted. In dev builds, `window.__game` exposes `state`, `next()`, `prev()`, `goToCue(id, instant)`, `goToScene(id, instant)`, `completeTransition()`, `setQuality(tier)`, `sim(seconds)`, and `audio`; URL deep links support `?cue=S01-01`, `?scene=S05`, and `?quality=performance`.
- **Production traceability:** Keep the verbatim master directive, prototype brief and approved plan in `docs/`; update `docs/CINEMATIC_REQUIREMENTS.md` and root `roadmap.md` when completing production work, because cue declarations and exterior camera substitutes are not evidence of finished narrative effects.
- **Transition implementation boundary:** Extend the existing SceneManager/TimelineManager/TransitionManager ownership using the contract in `docs/CINEMATIC_TRANSITION_ENGINE.md`, rather than add a competing frame loop or duplicate ship, because all participants need coordinated progress and reset; that document is a target specification, not an implemented engine.
