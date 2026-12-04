import * as THREE from "three";
import { AssetLoader } from "./AssetLoader";
import { AudioEngine } from "./AudioEngine";
import { CameraController } from "./CameraController";
import { getQualityConfig, PerformanceMonitor } from "./QualityProfile";
import { SharedObjects } from "./SharedObjects";
import { TimelineManager } from "./TimelineManager";
import { TransitionManager } from "./TransitionManager";
import type { CueStateSnapshot, QualityTier } from "./types";
import type { CueChangeEvent, CueController } from "../presenter/CueController";
import { BritanniaLoader } from "../ship/BritanniaLoader";
import { OceanSystem } from "../world/OceanShader";
import { SkyAtmosphere } from "../world/SkyAtmosphere";
import { LightingSystem } from "../world/LightingSystem";
import { ParticleSystem } from "../world/ParticleSystem";
import { resolveCueChoreography } from "../scenes/sceneChoreography";

export interface StageOverlayState {
  showTitleOverlay: boolean;
  showFinalSentence: boolean;
  shipSource: "placeholder" | "blender-glb";
  shipModelPath: string | null;
}

/**
 * Orchestrates all 3D modules in one deterministic per-frame stepper.
 */
export class SceneManager {
  readonly shared = new SharedObjects();
  readonly assetLoader = new AssetLoader();
  readonly timeline = new TimelineManager();
  readonly transitions = new TransitionManager();
  readonly perfMonitor = new PerformanceMonitor();
  readonly audio: AudioEngine;
  readonly cameraController: CameraController;
  readonly shipLoader: BritanniaLoader;
  readonly ocean: OceanSystem;
  readonly sky: SkyAtmosphere;
  readonly lighting: LightingSystem;
  readonly particles: ParticleSystem;

  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly cueController: CueController;
  private readonly onOverlayChange: (state: StageOverlayState) => void;
  private unsubscribeCue: (() => void) | null = null;
  private quality: QualityTier;
  private elapsedSec = 0;
  private buoyancyScale = 1.0;
  private disposed = false;
  private overlayState: StageOverlayState = {
    showTitleOverlay: false,
    showFinalSentence: false,
    shipSource: "placeholder",
    shipModelPath: null,
  };

  constructor(params: {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    cueController: CueController;
    audio: AudioEngine;
    initialQuality: QualityTier;
    onOverlayChange: (state: StageOverlayState) => void;
  }) {
    this.scene = params.scene;
    this.renderer = params.renderer;
    this.cueController = params.cueController;
    this.audio = params.audio;
    this.quality = params.initialQuality;
    this.onOverlayChange = params.onOverlayChange;

    const initialSnap = this.cueController.snapshot();
    const qualityConfig = getQualityConfig(this.quality);

    this.cameraController = new CameraController(params.camera);
    this.shipLoader = new BritanniaLoader(this.assetLoader, this.shared);

    this.ocean = new OceanSystem(initialSnap.scene.atmosphere, qualityConfig);
    this.sky = new SkyAtmosphere(this.scene, initialSnap.scene.atmosphere, qualityConfig);
    this.lighting = new LightingSystem(
      this.renderer,
      initialSnap.scene.atmosphere,
      qualityConfig,
    );
    this.particles = new ParticleSystem(initialSnap.scene.atmosphere, qualityConfig);

    this.transitions.registerTarget(this.ocean);
    this.transitions.registerTarget(this.sky);
    this.transitions.registerTarget(this.lighting);
    this.transitions.registerTarget(this.particles);

    this.scene.add(this.sky.group);
    this.scene.add(this.lighting.group);
    this.scene.add(this.ocean.mesh);
    this.scene.add(this.particles.points);
    this.scene.add(this.shared.shipRoot);

    this.unsubscribeCue = this.cueController.subscribe((event) => {
      this.handleCueChange(event);
    });

    // Synchronously mount placeholder so frame 0 has full ship geometry + anchors immediately
    const syncResult = this.shipLoader.mountPlaceholderSync();
    this.overlayState = {
      ...this.overlayState,
      shipSource: syncResult.source,
      shipModelPath: syncResult.modelPath,
    };
    this.applyCue(initialSnap, true);
  }

  async initialize(): Promise<void> {
    const result = await this.shipLoader.mountShip(this.quality);
    if (this.disposed) return;
    if (result.source !== this.overlayState.shipSource || result.modelPath !== this.overlayState.shipModelPath) {
      this.overlayState = {
        ...this.overlayState,
        shipSource: result.source,
        shipModelPath: result.modelPath,
      };
      this.applyCue(this.cueController.snapshot(), true);
    }
  }

  async setQuality(tier: QualityTier): Promise<void> {
    if (this.quality === tier) return;
    this.quality = tier;
    const cfg = getQualityConfig(tier);
    this.ocean.setQuality(cfg);
    this.sky.setQuality(cfg);
    this.lighting.setQuality(cfg);
    this.particles.setQuality(cfg);
    const result = await this.shipLoader.mountShip(tier);
    if (this.disposed) return;
    this.overlayState = {
      ...this.overlayState,
      shipSource: result.source,
      shipModelPath: result.modelPath,
    };
    this.onOverlayChange(this.overlayState);
  }

  private handleCueChange(event: CueChangeEvent): void {
    if (event.direction === "special") {
      // Special cue (B): gentle spotlight accent pulse without advancing
      this.audio.triggerEvent("ui_chime");
      return;
    }
    this.applyCue(event.snapshot, false);
  }

  applyCue(snapshot: CueStateSnapshot, instant: boolean): void {
    const choreo = resolveCueChoreography(snapshot.cue, snapshot.scene, this.shared);
    const duration = instant ? 0.001 : Math.max(1.2, snapshot.cue.expectedDurationSec);

    this.shared.shipRoot.visible = choreo.shipOpacityVisibility;
    this.buoyancyScale = choreo.buoyancyScale;
    this.audio.triggerEvent(snapshot.cue.soundEvent);

    this.overlayState = {
      ...this.overlayState,
      showTitleOverlay: choreo.showTitleOverlay,
      showFinalSentence: choreo.showFinalSentence,
    };
    this.onOverlayChange(this.overlayState);

    this.timeline.play(
      (tl) => {
        this.transitions.blendAtmosphere(tl, snapshot.scene.atmosphere, duration);
        this.sky.setMistVeil(tl, choreo.mistVeilMultiplier, duration);
        if (instant) {
          this.cameraController.applyPoseInstant(choreo.camera);
        } else {
          this.cameraController.addPoseToTimeline(tl, choreo.camera, duration, choreo.ease, 0);
        }
      },
      {
        onStart: () => this.cueController.setTransitioning(true),
        onComplete: () => this.cueController.setTransitioning(false),
      },
    );
    if (instant) {
      this.timeline.completeImmediately();
      this.cueController.setTransitioning(false);
    }
  }

  step(rawDelta: number): void {
    const dt = Math.min(Math.max(rawDelta, 0), 0.05);
    this.elapsedSec += dt;

    // Heavy, deliberate ship buoyancy (roll + pitch + slight heave)
    const b = this.buoyancyScale;
    this.shared.shipRoot.position.y = Math.sin(this.elapsedSec * 0.52) * 0.22 * b;
    this.shared.shipRoot.rotation.z = Math.sin(this.elapsedSec * 0.44 + 0.6) * 0.014 * b;
    this.shared.shipRoot.rotation.x = Math.cos(this.elapsedSec * 0.36) * 0.007 * b;

    this.ocean.update(this.elapsedSec);
    this.sky.update(this.elapsedSec);
    this.particles.update(dt);
    this.cameraController.update(this.elapsedSec);

    const info = this.renderer.info;
    this.perfMonitor.recordFrame(rawDelta, {
      calls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
    });
  }

  getDebugSnapshot(): Record<string, unknown> {
    const cueSnap = this.cueController.snapshot();
    return {
      elapsedSec: Number(this.elapsedSec.toFixed(2)),
      quality: this.quality,
      sceneId: cueSnap.scene.id,
      sceneTitle: cueSnap.scene.title,
      cueId: cueSnap.cue.id,
      cueIndex: cueSnap.cueIndex,
      totalCues: cueSnap.totalCues,
      timelineActive: this.timeline.isActive(),
      timelineProgress: this.timeline.progress(),
      oceanBloodMix: this.ocean.getBloodMix(),
      shipSource: this.shared.getShipSource(),
      anchors: Array.from(this.shared.anchors.keys()),
      camera: this.cameraController.getState(),
      perf: this.perfMonitor.snapshot(),
      audio: this.audio.getMeters(),
    };
  }

  dispose(): void {
    this.disposed = true;
    if (this.unsubscribeCue) {
      this.unsubscribeCue();
      this.unsubscribeCue = null;
    }
    this.timeline.dispose();
    this.cameraController.dispose();
    this.shipLoader.dispose();
    this.ocean.dispose();
    this.sky.dispose();
    this.lighting.dispose();
    this.particles.dispose();
    this.assetLoader.dispose();
  }
}