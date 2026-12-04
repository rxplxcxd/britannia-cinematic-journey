import type { CueStateSnapshot } from "../core/types";

interface PresenterGuideProps {
  snapshot: CueStateSnapshot;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRestartScene: () => void;
}

export function PresenterGuide({
  snapshot,
  onClose,
  onPrev,
  onNext,
  onRestartScene,
}: PresenterGuideProps) {
  const { scene, cue, nextCue, cueIndex, totalCues } = snapshot;

  return (
    <aside
      data-ui-panel="true"
      aria-label="Private Presenter Guide"
      className="britannia-panel fixed bottom-5 left-5 right-5 z-40 max-w-2xl rounded-xl p-5 text-foreground shadow-2xl md:right-auto"
    >
      <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
            Private Presenter Guide · Scene 0{scene.number} ({scene.targetRange})
          </p>
          <h2 className="mt-1 font-display text-2xl font-medium tracking-wide text-foreground">
            {scene.title}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded border border-border px-2 py-0.5 font-mono text-xs text-primary">
            {cue.id} ({cueIndex + 1}/{totalCues})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
          >
            Hide (H)
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-3 text-sm">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Current Cue · {cue.label}
          </p>
          <p className="mt-1 text-foreground/95">{cue.speechTrigger}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Visual: {cue.nextState} · Est. {cue.expectedDurationSec.toFixed(1)}s
            {cue.pauseSec > 0 ? ` · Planned pause: ${cue.pauseSec}s` : ""}
          </p>
        </div>

        {cue.pronunciationHints.length > 0 && (
          <p className="rounded bg-secondary/70 px-3 py-1.5 font-mono text-xs text-primary">
            Pronunciation: {cue.pronunciationHints.join(" · ")}
          </p>
        )}

        <div className="rounded-lg border border-border/70 bg-secondary/50 px-3 py-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Next Cue
          </p>
          <p className="mt-0.5 text-xs text-foreground">
            {nextCue
              ? `[${nextCue.id}] ${nextCue.label} (${nextCue.triggerKey})`
              : "End of presentation — hold final sentence."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onPrev}
              className="rounded border border-border px-2.5 py-1 text-xs text-foreground hover:border-primary"
            >
              Prev (←)
            </button>
            <button
              type="button"
              onClick={onNext}
              className="rounded bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              Next (SPACE)
            </button>
            <button
              type="button"
              onClick={onRestartScene}
              className="rounded border border-border px-2.5 py-1 text-xs text-foreground hover:border-primary"
            >
              Restart Scene (R)
            </button>
          </div>
          <p className="font-mono text-[11px] text-muted-foreground">
            F Fullscreen · M Mute · B Special · D Debug · ESC Close
          </p>
        </div>
      </div>
    </aside>
  );
}