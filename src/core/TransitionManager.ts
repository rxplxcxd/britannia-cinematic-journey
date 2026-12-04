import gsap from "gsap";
import type { AtmospherePreset } from "./types";

export interface AtmosphereTargets {
  transitionAtmosphere: (
    tl: gsap.core.Timeline,
    preset: AtmospherePreset,
    durationSec: number,
  ) => void;
}

/**
 * Coordinates continuous cinematic transitions across scenes:
 * lighting, sky, ocean uniforms, fog density, and ship visibility continuity.
 */
export class TransitionManager {
  private readonly targets: AtmosphereTargets[] = [];

  registerTarget(target: AtmosphereTargets): void {
    this.targets.push(target);
  }

  blendAtmosphere(
    tl: gsap.core.Timeline,
    preset: AtmospherePreset,
    durationSec: number,
  ): void {
    for (const target of this.targets) {
      target.transitionAtmosphere(tl, preset, durationSec);
    }
  }
}