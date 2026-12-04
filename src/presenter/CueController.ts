import cuesData from "../config/cues.json";
import scenesData from "../config/scenes.json";
import type {
  CueDefinition,
  CueStateSnapshot,
  SceneDefinition,
  SceneId,
} from "../core/types";

export type CueDirection = "forward" | "backward" | "jump" | "restart" | "special";

export interface CueChangeEvent {
  snapshot: CueStateSnapshot;
  direction: CueDirection;
}

type CueListener = (event: CueChangeEvent) => void;

export const DEFAULT_DEBOUNCE_MS = 380;

export class CueController {
  private readonly cues: CueDefinition[];
  private readonly scenes: Map<SceneId, SceneDefinition>;
  private readonly debounceMs: number;
  private readonly nowFn: () => number;
  private cueIndex = 0;
  private lastStepTimestamp = -Infinity;
  private transitioning = false;
  private specialCueCount = 0;
  private listeners = new Set<CueListener>();

  constructor(options?: {
    cues?: CueDefinition[];
    scenes?: SceneDefinition[];
    debounceMs?: number;
    now?: () => number;
  }) {
    this.cues = options?.cues ?? (cuesData as CueDefinition[]);
    const sceneList = options?.scenes ?? (scenesData as SceneDefinition[]);
    this.scenes = new Map(sceneList.map((scene) => [scene.id, scene]));
    this.debounceMs = options?.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    this.nowFn = options?.now ?? (() => Date.now());

    if (this.cues.length === 0) {
      throw new Error("CueController requires at least one cue definition.");
    }
  }

  subscribe(listener: CueListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setTransitioning(active: boolean): void {
    this.transitioning = active;
  }

  getAllCues(): readonly CueDefinition[] {
    return this.cues;
  }

  getAllScenes(): SceneDefinition[] {
    return Array.from(this.scenes.values());
  }

  getScene(sceneId: SceneId): SceneDefinition {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error(`Unknown scene id: ${sceneId}`);
    }
    return scene;
  }

  snapshot(): CueStateSnapshot {
    const cue = this.cues[this.cueIndex];
    if (!cue) throw new Error("Current cue is unavailable");
    const previousCue = this.cueIndex > 0 ? (this.cues[this.cueIndex - 1] ?? null) : null;
    const nextCue =
      this.cueIndex < this.cues.length - 1 ? (this.cues[this.cueIndex + 1] ?? null) : null;
    return {
      cueIndex: this.cueIndex,
      totalCues: this.cues.length,
      cue,
      previousCue,
      nextCue,
      scene: this.getScene(cue.sceneId),
      isTransitioning: this.transitioning,
      specialCueCount: this.specialCueCount,
    };
  }

  next(): boolean {
    const now = this.nowFn();
    if (now - this.lastStepTimestamp < this.debounceMs) return false;
    const current = this.cues[this.cueIndex];
    if (!current) return false;
    if (this.transitioning && current.mustFinishBeforeNext) return false;
    if (this.cueIndex >= this.cues.length - 1) return false;

    this.lastStepTimestamp = now;
    this.cueIndex += 1;
    this.emit("forward");
    return true;
  }

  prev(): boolean {
    const now = this.nowFn();
    if (now - this.lastStepTimestamp < this.debounceMs) return false;
    if (this.cueIndex <= 0) return false;

    this.lastStepTimestamp = now;
    this.cueIndex -= 1;
    this.emit("backward");
    return true;
  }

  goToCue(cueId: string): boolean {
    const idx = this.cues.findIndex((c) => c.id.toUpperCase() === cueId.toUpperCase());
    if (idx < 0) return false;
    this.lastStepTimestamp = this.nowFn();
    this.cueIndex = idx;
    this.emit("jump");
    return true;
  }

  goToScene(sceneId: SceneId): boolean {
    const idx = this.cues.findIndex((c) => c.sceneId === sceneId);
    if (idx < 0) return false;
    this.lastStepTimestamp = this.nowFn();
    this.cueIndex = idx;
    this.emit("jump");
    return true;
  }

  restartScene(): boolean {
    const current = this.cues[this.cueIndex];
    if (!current) return false;
    const firstIdx = this.cues.findIndex((c) => c.sceneId === current.sceneId);
    if (firstIdx < 0) return false;
    this.lastStepTimestamp = this.nowFn();
    this.cueIndex = firstIdx;
    this.emit("restart");
    return true;
  }

  triggerSpecialCue(): void {
    const now = this.nowFn();
    if (now - this.lastStepTimestamp < this.debounceMs) return;
    this.lastStepTimestamp = now;
    this.specialCueCount += 1;
    this.emit("special");
  }

  private emit(direction: CueDirection): void {
    const event: CueChangeEvent = {
      snapshot: this.snapshot(),
      direction,
    };
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}