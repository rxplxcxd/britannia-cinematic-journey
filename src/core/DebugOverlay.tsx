import type {
  CueStateSnapshot,
  PerformanceSnapshot,
  QualityTier,
  SceneDefinition,
  SceneId,
} from "./types";

interface DebugOverlayProps {
  snapshot: CueStateSnapshot;
  scenes: SceneDefinition[];
  perf: PerformanceSnapshot;
  quality: QualityTier;
  muted: boolean;
  shipSource: "placeholder" | "blender-glb";
  shipModelPath: string | null;
  oceanBloodMix: number;
  onQualityChange: (tier: QualityTier) => void;
  onSelectScene: (sceneId: SceneId) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export function DebugOverlay({
  snapshot,
  scenes,
  perf,
  quality,
  muted,
  shipSource,
  shipModelPath,
  oceanBloodMix,
  onQualityChange,
  onSelectScene,
  onToggleMute,
  onClose,
}: DebugOverlayProps) {
  return (
    <aside
      data-ui-panel="true"
      aria-label="Diagnostics and Quality Panel"
      className="britannia-panel fixed right-4 top-4 z-40 w-80 rounded-xl p-4 font-mono text-xs text-foreground shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-border pb-2">
        <span className="uppercase tracking-[0.18em] text-primary">Diagnostics · Phase B</span>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
        >
          Close (D)
        </button>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
        <dt className="text-muted-foreground">FPS / Frame</dt>
        <dd className="text-right">
          {perf.fps} fps ({perf.frameMs} ms)
        </dd>
        <dt className="text-muted-foreground">Draw Calls</dt>
        <dd className="text-right">{perf.drawCalls}</dd>
        <dt className="text-muted-foreground">Triangles</dt>
        <dd className="text-right">{perf.triangles.toLocaleString()}</dd>
        <dt className="text-muted-foreground">Active Cue</dt>
        <dd className="text-right text-primary">
          {snapshot.cue.id} ({snapshot.cueIndex + 1}/{snapshot.totalCues})
        </dd>
        <dt className="text-muted-foreground">Ship Asset</dt>
        <dd className="text-right">
          {shipSource === "blender-glb" ? shipModelPath ?? "GLB" : "Placeholder 3D"}
        </dd>
        <dt className="text-muted-foreground">Ocean Blood Mix</dt>
        <dd className="text-right">{oceanBloodMix.toFixed(2)}</dd>
      </dl>

      <div className="mt-3 border-t border-border pt-3">
        <p className="mb-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
          Quality Profile
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["high", "performance"] as QualityTier[]).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => onQualityChange(tier)}
              className={
                quality === tier
                  ? "rounded bg-primary px-2 py-1.5 text-[11px] font-medium text-primary-foreground"
                  : "rounded border border-border px-2 py-1.5 text-[11px] text-muted-foreground hover:border-primary hover:text-foreground"
              }
            >
              {tier === "high" ? "High Quality" : "Performance"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 border-t border-border pt-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Scene Jump
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            className="rounded border border-border px-2 py-0.5 text-[11px] text-foreground hover:border-primary"
          >
            Audio: {muted ? "Muted" : "On"}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {scenes.map((scene) => {
            const active = scene.id === snapshot.scene.id;
            const isBlood = scene.id === "S05";
            return (
              <button
                key={scene.id}
                type="button"
                title={scene.title}
                onClick={() => onSelectScene(scene.id)}
                className={
                  active
                    ? "rounded bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground"
                    : isBlood
                      ? "rounded border border-destructive/60 bg-destructive/20 px-2 py-1 text-[11px] text-foreground hover:border-destructive"
                      : "rounded border border-border px-2 py-1 text-[11px] text-muted-foreground hover:border-primary hover:text-foreground"
                }
              >
                {scene.id}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}