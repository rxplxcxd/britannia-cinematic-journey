import { describe, expect, it } from "vitest";
import { CueController } from "../presenter/CueController";
import { getQualityConfig } from "../core/QualityProfile";

describe("CueController presentation rules", () => {
  it("starts at S01-00 and advances exactly one cue per SPACE trigger", () => {
    let now = 1000;
    const ctrl = new CueController({ debounceMs: 300, now: () => now });
    expect(ctrl.snapshot().cue.id).toBe("S01-00");
    expect(ctrl.snapshot().scene.id).toBe("S01");

    expect(ctrl.next()).toBe(true);
    expect(ctrl.snapshot().cue.id).toBe("S01-01");

    now += 400;
    expect(ctrl.next()).toBe(true);
    expect(ctrl.snapshot().cue.id).toBe("S01-02");
  });

  it("prevents accidental double advancement within the debounce window", () => {
    let now = 1000;
    const ctrl = new CueController({ debounceMs: 380, now: () => now });
    expect(ctrl.next()).toBe(true);
    now += 120;
    expect(ctrl.next()).toBe(false);
    expect(ctrl.snapshot().cue.id).toBe("S01-01");

    now += 300;
    expect(ctrl.next()).toBe(true);
    expect(ctrl.snapshot().cue.id).toBe("S01-02");
  });

  it("steps backwards with prev() and restarts the current scene with restartScene()", () => {
    let now = 1000;
    const ctrl = new CueController({ debounceMs: 100, now: () => now });
    ctrl.goToCue("S02-03");
    expect(ctrl.snapshot().cue.id).toBe("S02-03");

    now += 200;
    expect(ctrl.prev()).toBe(true);
    expect(ctrl.snapshot().cue.id).toBe("S02-02");

    now += 200;
    expect(ctrl.restartScene()).toBe(true);
    expect(ctrl.snapshot().cue.id).toBe("S02-01");
  });

  it("configures Scene 05 (Aden) with blood-red ocean preset as confirmed by the user", () => {
    const ctrl = new CueController();
    const s05 = ctrl.getScene("S05");
    expect(s05.title).toBe("More Than Royal Luxury");
    expect(s05.atmosphere.oceanBloodMix).toBe(1);
    expect(s05.atmosphere.oceanWaveHeight).toBeGreaterThan(1.2);
  });

  it("exposes reduced GPU budgets in the Performance laptop profile", () => {
    const high = getQualityConfig("high");
    const perf = getQualityConfig("performance");
    expect(perf.shadows).toBe(false);
    expect(perf.oceanSegments).toBeLessThan(high.oceanSegments);
    expect(perf.particleCount).toBeLessThan(high.particleCount);
  });
});