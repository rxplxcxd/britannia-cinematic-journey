import gsap from "gsap";

export class TimelineManager {
  private activeTimeline: gsap.core.Timeline | null = null;
  private paused = false;

  play(
    build: (tl: gsap.core.Timeline) => void,
    options?: {
      onStart?: () => void;
      onComplete?: () => void;
    },
  ): gsap.core.Timeline {
    this.killActive();
    const tl = gsap.timeline({
      paused: true,
      defaults: { ease: "power2.inOut" },
      onStart: () => {
        options?.onStart?.();
      },
      onComplete: () => {
        options?.onComplete?.();
      },
    });
    build(tl);
    this.activeTimeline = tl;
    options?.onStart?.();
    return tl;
  }

  killActive(): void {
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  /** The SceneManager clock is authoritative, including deterministic dev simulation. */
  step(delta: number): void {
    if (this.paused || !this.activeTimeline) return;
    const tl = this.activeTimeline;
    tl.totalTime(Math.min(tl.duration(), tl.totalTime() + delta), false);
  }

  seek(progress: number): void {
    this.activeTimeline?.totalProgress(Math.max(0, Math.min(1, progress)), false);
  }

  isPaused(): boolean {
    return this.paused;
  }

  isActive(): boolean {
    return this.activeTimeline ? this.activeTimeline.totalProgress() < 1 : false;
  }

  progress(): number {
    return this.activeTimeline ? Number(this.activeTimeline.progress().toFixed(3)) : 1;
  }

  completeImmediately(): void {
    if (this.activeTimeline) {
      this.activeTimeline.progress(1);
    }
  }

  dispose(): void {
    this.killActive();
  }
}