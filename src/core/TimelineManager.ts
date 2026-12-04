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
    if (this.paused) {
      tl.pause();
    }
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
    if (!this.activeTimeline) return;
    if (paused) this.activeTimeline.pause();
    else this.activeTimeline.resume();
  }

  isPaused(): boolean {
    return this.paused;
  }

  isActive(): boolean {
    return this.activeTimeline?.isActive() ?? false;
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