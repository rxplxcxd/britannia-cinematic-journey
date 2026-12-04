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
import { SignatureDirector } from "../cinematic/SignatureDirector";
import { ShipPresentation } from "../cinematic/ShipPresentation";
import {isRoomCue} from "../cinematic/shipArticulationRules";
import {NarrativeDirector} from "../cinematic/NarrativeDirector";
import {ArchiveMoment} from "../cinematic/ArchiveMoment";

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
  readonly signature: SignatureDirector;
  readonly narrative: NarrativeDirector;
  readonly archive: ArchiveMoment;
  assetsReady = false;
  private assemblyAsset: THREE.Group | undefined;
  private blueprint:number[]|undefined;
  shipPresentation:ShipPresentation|null=null;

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
    this.signature = new SignatureDirector(this.scene, params.camera, this.shared, this.cameraController, this.ocean, this.sky, this.audio);
    this.narrative = new NarrativeDirector(this.scene,this.shared);
    this.archive = new ArchiveMoment(this.scene,params.camera,this.shared);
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
    const manifest=await this.assetLoader.loadManifest();
    if(manifest?.models.assembly) {
      try {this.assemblyAsset=(await this.assetLoader.loadGLB(manifest.models.assembly)).scene;}
      catch(error) {console.warn("[Britannia] Assembly asset unavailable; retaining baseline construction",error);}
    }
    if(this.disposed)return;
    if(manifest?.models.blueprint) {
      try {const response=await fetch(manifest.models.blueprint);if(response.ok){
        const drawing=await response.json() as {layers?:Record<string,number[]>};
        this.blueprint=Object.values(drawing.layers??{}).flat();
      }}catch(error){console.warn("[Britannia] Blueprint fallback",error);}
    }
    this.shipPresentation=new ShipPresentation(this.shared);
    this.signature.rebuildShip(this.assemblyAsset,this.blueprint);
    this.narrative.rebuildShip();
    this.archive.rebuildShip();
    this.shipPresentation.prepare(this.cueController.snapshot().cue.id);
    this.assetsReady = true;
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
    const oldPath = this.shared.getShipSource().modelPath;
    const result = await this.shipLoader.mountShip(tier);
    if (this.disposed) return;
    if (oldPath !== result.modelPath) {
      const pose=this.cameraController.getPose();
      this.shipPresentation?.dispose();
      this.shipPresentation=new ShipPresentation(this.shared);
      this.signature.rebuildShip(this.assemblyAsset,this.blueprint);
      this.narrative.rebuildShip();
      this.archive.rebuildShip();
      this.narrative.sample(this.timeline.progress());
      this.signature.sample(this.timeline.progress());
      this.shipPresentation.prepare(this.cueController.snapshot().cue.id);
      this.shipPresentation.sample(this.timeline.progress());
      this.cameraController.applyPoseInstant(pose);
    }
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
    this.applyCue(event.snapshot, false, event.direction);
  }

  applyCue(snapshot: CueStateSnapshot, instant: boolean, direction = "forward"): void {
    this.timeline.killActive();
    this.cameraController.beginCue(snapshot.cue.id);
    const choreo = resolveCueChoreography(snapshot.cue, snapshot.scene, this.shared);
    if (!this.signature.handles(snapshot.cue.id)) {
      const z = this.shared.shipRoot.position.z;
      choreo.camera.position[2] += z;
      choreo.camera.lookAt[2] += z;
    }
    const duration = instant ? 0.001 : Math.max(1.2, snapshot.cue.expectedDurationSec);

    this.shared.shipRoot.visible = true;
    this.buoyancyScale = choreo.buoyancyScale;
    this.audio.triggerEvent(snapshot.cue.soundEvent);
    this.signature.prepare(snapshot.cue.id, instant, direction);
    this.shipPresentation?.prepare(snapshot.cue.id);
    this.narrative.prepare(snapshot.cue.id,instant);
    this.archive.prepare(snapshot.cue.id);
    const signatureCue = this.signature.handles(snapshot.cue.id);

    this.overlayState = {
      ...this.overlayState,
      showTitleOverlay: !signatureCue && choreo.showTitleOverlay,
      showFinalSentence: choreo.showFinalSentence,
    };
    this.onOverlayChange(this.overlayState);

    this.timeline.play(
      (tl) => {
        this.transitions.blendAtmosphere(tl, snapshot.scene.atmosphere, duration);
        this.sky.setMistVeil(tl, choreo.mistVeilMultiplier, duration);
        if (snapshot.cue.id === "S01-01") tl.to(this.sky.fog, {density: 0.0038, duration}, 0);
        if (signatureCue) {
          const progress = {value: instant ? 1 : 0};
          tl.to(progress, {value: 1, duration, ease: "none", onUpdate: () => this.signature.sample(progress.value)}, 0);
        } else if (instant) {
          const path=this.shipPresentation?.waypoints(snapshot.cue.id);
          this.cameraController.applyPoseInstant(this.narrative.cameraPose(snapshot.cue.id,1)??path?.at(-1)??choreo.camera);
        } else if(this.narrative.cameraPose(snapshot.cue.id,0)) {
          const progress={p:0};tl.to(progress,{p:1,duration,ease:"none",onUpdate:()=>{
            const pose=this.narrative.cameraPose(snapshot.cue.id,progress.p);
            if(pose)this.cameraController.samplePath(pose,progress.p);
          }},0);
        } else {
          const path=this.shipPresentation?.waypoints(snapshot.cue.id);
          if(path?.length)this.cameraController.addWaypointsToTimeline(tl,path,duration);
          else this.cameraController.addPoseToTimeline(tl, choreo.camera, duration, choreo.ease, 0);
        }
        const roomProgress={p:0};tl.to(roomProgress,{p:1,duration,ease:"none",onUpdate:()=>{this.shipPresentation?.sample(roomProgress.p);this.signature.sampleEnvironment(roomProgress.p);this.narrative.sample(roomProgress.p);this.archive.sample(roomProgress.p);}},0);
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
    const paused = this.timeline.isPaused();
    // Presenter pause holds narrative/clock/camera, not the living sea and clouds.
    this.elapsedSec += dt;
    if (!paused) this.timeline.step(dt);

    // Heavy, deliberate ship buoyancy (roll + pitch + slight heave)
    const signature = this.signature.handles(this.cueController.snapshot().cue.id);
    const cueId = this.cueController.snapshot().cue.id;
    const b = isRoomCue(cueId)||cueId.startsWith("S04")||cueId.startsWith("S07")||signature && (cueId.startsWith("S02") || cueId === "S01-03" || cueId === "S01-02") ? 0 : this.buoyancyScale;
    this.shared.shipRoot.position.y = Math.sin(this.elapsedSec * 0.52) * 0.22 * b;
    this.shared.shipRoot.rotation.z = Math.sin(this.elapsedSec * 0.44 + 0.6) * 0.014 * b;
    this.shared.shipRoot.rotation.x = Math.cos(this.elapsedSec * 0.36) * 0.007 * b;

    this.ocean.update(this.elapsedSec);
    this.sky.update(this.elapsedSec);
    if (!paused) this.particles.update(dt);
    this.cameraController.update(this.elapsedSec);
    if (!paused) this.signature.update(this.elapsedSec);
    this.shipPresentation?.update(paused?0:dt);
    this.narrative.update(this.elapsedSec);
    this.archive.update(this.elapsedSec);
    const room=isRoomCue(cueId)&&!(cueId==="S06-03"&&this.timeline.progress()>.7)||cueId==="S04-02"&&this.timeline.progress()<.35;
    const environmentScale=room?1-THREE.MathUtils.smoothstep(this.timeline.progress(),0.1,0.65):1;
    this.lighting.group.traverse(object=>{if(object instanceof THREE.Light){
      if(object.userData["roomBaseIntensity"]===undefined)object.userData["roomBaseIntensity"]=object.intensity;
      if(room)object.intensity=Number(object.userData["roomBaseIntensity"])*environmentScale;
      else if(object.intensity===0)object.intensity=Number(object.userData["roomBaseIntensity"]);
    }});
    this.signature.render(this.renderer, this.quality);
    if (cueId !== "S02-03") this.ocean.setShipMotion(this.shared.shipRoot.position,cueId.startsWith("S08")?.35:0);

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
      paused: this.timeline.isPaused(),
      signature: this.signature.getState(),
      shipPresentation:this.shipPresentation?.getState(),
      narrative:this.narrative.getState(),
      archive:this.archive.getState(),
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
    this.signature.dispose();
    this.narrative.dispose();
    this.archive.dispose();
    this.shipPresentation?.dispose();
    this.shipLoader.dispose();
    this.ocean.dispose();
    this.sky.dispose();
    this.lighting.dispose();
    this.particles.dispose();
    this.assetLoader.dispose();
  }

  setPaused(paused: boolean): void {
    this.timeline.setPaused(paused);
    this.audio.setPaused(paused);
  }
}