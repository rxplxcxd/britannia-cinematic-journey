import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { AudioEngine } from "../core/AudioEngine";
import { DebugOverlay } from "../core/DebugOverlay";
import { getQualityConfig } from "../core/QualityProfile";
import { SceneManager, type StageOverlayState } from "../core/SceneManager";
import type { CueStateSnapshot, PerformanceSnapshot, QualityTier, SceneId } from "../core/types";
import { CueController } from "../presenter/CueController";
import { attachPresentationInputs } from "../presenter/InputHandler";
import { PresenterGuide } from "../presenter/PresenterGuide";
import { Button } from "./ui/button";
import { Pause, Play } from "lucide-react";

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override render() {
    if (this.state.error) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-background p-6 text-center text-foreground">
          <div className="britannia-panel max-w-md rounded-xl p-6">
            <h1 className="font-display text-2xl text-primary">3D Renderer Unavailable</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {this.state.error.message || "WebGL context could not be initialized."}
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface WorldHostProps {
  cueController: CueController;
  audio: AudioEngine;
  quality: QualityTier;
  onReady: () => void;
  onOverlayChange: (state: StageOverlayState) => void;
  onManagerReady: (manager: SceneManager | null) => void;
}

function BritanniaWorldHost({
  cueController,
  audio,
  quality,
  onReady,
  onOverlayChange,
  onManagerReady,
}: WorldHostProps) {
  const { scene, camera, gl } = useThree();
  const managerRef = useRef<SceneManager | null>(null);
  const readyMarkedRef = useRef(false);
  const initialQualityRef = useRef(quality);

  useEffect(() => {
    const perspectiveCam = camera as THREE.PerspectiveCamera;
    const manager = new SceneManager({
      scene,
      camera: perspectiveCam,
      renderer: gl,
      cueController,
      audio,
      initialQuality: initialQualityRef.current,
      onOverlayChange,
    });
    managerRef.current = manager;
    onManagerReady(manager);

    let cancelled = false;
    void manager.initialize().then(() => {
      if (!cancelled) {
        readyMarkedRef.current = false;
      }
    });

    return () => {
      cancelled = true;
      onManagerReady(null);
      manager.dispose();
      managerRef.current = null;
    };
  }, [scene, camera, gl, cueController, audio, onOverlayChange, onManagerReady]);

  useEffect(() => {
    if (managerRef.current) {
      void managerRef.current.setQuality(quality);
    }
  }, [quality]);

  useFrame((_state, delta) => {
    const mgr = managerRef.current;
    if (!mgr) return;
    mgr.step(delta);
    if (!readyMarkedRef.current && mgr.assetsReady && mgr.shared.shipRoot.children.length > 0) {
      readyMarkedRef.current = true;
      onReady();
    }
  });

  const qualityCfg = getQualityConfig(quality);

  return (
    <Environment resolution={qualityCfg.envResolution} frames={1}>
      <Lightformer
        intensity={1.7}
        color="#9bc0e0"
        position={[0, 18, 0]}
        rotation-x={Math.PI / 2}
        scale={[40, 40, 1]}
      />
      <Lightformer
        intensity={1.3}
        color="#e8c884"
        position={[24, 6, 18]}
        rotation-y={-Math.PI / 3}
        scale={[30, 8, 1]}
      />
      <Lightformer
        intensity={0.9}
        color="#43698c"
        position={[-26, 4, -14]}
        rotation-y={Math.PI / 2}
        scale={[34, 10, 1]}
      />
    </Environment>
  );
}

export function BritanniaStage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<SceneManager | null>(null);
  const cueController = useMemo(() => new CueController(), []);
  const audio = useMemo(() => new AudioEngine(), []);

  const [sceneReady, setSceneReady] = useState(false);
  const [quality, setQuality] = useState<QualityTier>(() => {
    if (import.meta.env.DEV && typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("quality");
      if (q === "performance" || q === "high") return q;
    }
    return "high";
  });
  const [cueSnapshot, setCueSnapshot] = useState<CueStateSnapshot>(() => {
    if (import.meta.env.DEV && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const cueParam = params.get("cue");
      const sceneParam = params.get("scene") as SceneId | null;
      if (cueParam) cueController.goToCue(cueParam);
      else if (sceneParam) cueController.goToScene(sceneParam);
    }
    return cueController.snapshot();
  });
  const [showGuide, setShowGuide] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [showIntroHint, setShowIntroHint] = useState(true);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [overlay, setOverlay] = useState<StageOverlayState>({
    showTitleOverlay: false,
    showFinalSentence: false,
    shipSource: "placeholder",
    shipModelPath: null,
  });
  const [perf, setPerf] = useState<PerformanceSnapshot>({
    fps: 60,
    frameMs: 16.7,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
  });
  const [bloodMix, setBloodMix] = useState(0);
  const [cameraPace,setCameraPace]=useState(1);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handleOverlayChange = useCallback((next: StageOverlayState) => {
    setOverlay(next);
  }, []);

  const handleManagerReady = useCallback((mgr: SceneManager | null) => {
    managerRef.current = mgr;
  }, []);

  useEffect(() => {
    const unsub = cueController.subscribe((ev) => {
      setCueSnapshot(ev.snapshot);
    });
    return () => {
      unsub();
      audio.dispose();
    };
  }, [cueController, audio]);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntroHint(false), 4500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    return attachPresentationInputs(el, {
      cueController,
      audio,
      onToggleGuide: () => setShowGuide((v) => !v),
      onToggleDebug: () => setShowDebug((v) => !v),
      onToggleMute: () => setMuted(audio.toggleMute()),
      onEscape: () => {
        setShowGuide(false);
        setShowDebug(false);
      },
      onInteraction: () => setShowIntroHint(false),
      onTogglePause: () => {
        const mgr = managerRef.current;
        if (!mgr) return;
        const next = !mgr.timeline.isPaused();
        mgr.setPaused(next);
        setPaused(next);
      },
    });
  }, [cueController, audio]);

  // Poll performance metrics only while the hidden debug overlay is open
  useEffect(() => {
    if (!showDebug) return;
    const id = window.setInterval(() => {
      const mgr = managerRef.current;
      if (!mgr) return;
      setPerf(mgr.perfMonitor.snapshot());
      setBloodMix(mgr.ocean.getBloodMix());
    }, 350);
    return () => window.clearInterval(id);
  }, [showDebug]);

  // Dev-only debug bridge & URL deep links (?scene=S05, ?cue=S01-01, ?quality=performance)
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const api = {
      get state() {
        return managerRef.current?.getDebugSnapshot() ?? { ready: false };
      },
      next: () => cueController.next(),
      prev: () => cueController.prev(),
      goToCue: (id: string, instant = true) => {
        const ok = cueController.goToCue(id);
        if (ok && instant && managerRef.current) {
          managerRef.current.timeline.completeImmediately();
        }
        return ok;
      },
      goToScene: (id: SceneId, instant = true) => {
        const ok = cueController.goToScene(id);
        if (ok && instant && managerRef.current) {
          managerRef.current.timeline.completeImmediately();
        }
        return ok;
      },
      completeTransition: () => managerRef.current?.timeline.completeImmediately(),
      seekTransition: (progress: number) => managerRef.current?.timeline.seek(progress),
      pause: (value = true) => {managerRef.current?.setPaused(value);setPaused(value);},
      setQuality: (tier: QualityTier) => setQuality(tier),
      setCameraPace:(value:number)=>{managerRef.current?.setCameraPace(value);setCameraPace(value);},
      cutaway: (side:"port"|"starboard"|null)=>managerRef.current?.shipPresentation?.setCutaway(side),
      explode: (amount:number)=>managerRef.current?.shipPresentation?.setExplode(amount),
      sim: (seconds: number) => {
        const mgr = managerRef.current;
        if (!mgr) return;
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) mgr.step(1 / 60);
      },
      get audio() {
        return audio.getMeters();
      },
    };
    (window as unknown as { __game?: typeof api }).__game = api;
    return () => {
      delete (window as unknown as { __game?: typeof api }).__game;
    };
  }, [cueController, audio]);

  const qualityCfg = getQualityConfig(quality);

  return (
    <main
      ref={stageRef}
      data-scene-ready={sceneReady ? "1" : undefined}
      data-active-cue={cueSnapshot.cue.id}
      data-active-scene={cueSnapshot.scene.id}
      className="relative h-screen w-screen overflow-hidden bg-background"
    >
      <CanvasErrorBoundary>
        <Canvas
          shadows={qualityCfg.shadows}
          dpr={qualityCfg.dpr}
          camera={{ fov: 44, near: 0.025, far: 1400, position: [108, 25, 158] }}
          gl={{
            antialias: qualityCfg.antialias,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
        >
          <BritanniaWorldHost
            cueController={cueController}
            audio={audio}
            quality={quality}
            onReady={handleSceneReady}
            onOverlayChange={handleOverlayChange}
            onManagerReady={handleManagerReady}
          />
        </Canvas>
      </CanvasErrorBoundary>
      {!overlay.showFinalSentence && (
        <div data-ui-panel="true" className="fixed right-4 top-4 z-30">
          <Button variant="ghost" size="icon" title={paused ? "Resume" : "Pause"} aria-label={paused ? "Resume" : "Pause"} onClick={() => {
            const next = !paused; managerRef.current?.setPaused(next); setPaused(next);
          }}>
            {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </Button>
        </div>
      )}

      {/* Subtle cinematic vignette framing — never blocks clicks */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 54%, oklch(0.08 0.02 252 / 62%) 100%)",
        }}
      />

      {/* Scene 01 mist-materializing title (only on cue S01-01) */}
      {overlay.showTitleOverlay && (
        <div className="pointer-events-none fixed inset-x-0 top-[14vh] z-20 flex flex-col items-center px-6 text-center">
          <p className="font-sans text-xs uppercase tracking-[0.42em] text-primary/90">
            HMY Royal Yacht
          </p>
          <h1 className="britannia-title-reveal mt-3 text-6xl font-normal uppercase text-foreground md:text-8xl">
            Britannia
          </h1>
          <p className="mt-4 font-display text-lg italic tracking-[0.22em] text-foreground/80 md:text-2xl">
            1954–1997 · 125.7 m
          </p>
        </div>
      )}

      {/* Scene 08 mandatory final sentence only */}
      {overlay.showFinalSentence && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-8 text-center">
          <p className="britannia-title-reveal max-w-4xl text-4xl font-normal tracking-wide text-foreground md:text-6xl">
            Some ships carry people, others carry history.
          </p>
        </div>
      )}

      {/* Auto-fading initial presenter whisper hint (vanishes after 4.5s or first input) */}
      <div
        aria-hidden={!showIntroHint}
        className={`pointer-events-none fixed bottom-6 inset-x-0 z-20 flex justify-center transition-opacity duration-1000 ${
          showIntroHint ? "opacity-80" : "opacity-0"
        }`}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-foreground/80">
          SPACE / Click Advance · ← Back · H Presenter Guide · D Diagnostics
        </p>
      </div>

      {showGuide && (
        <PresenterGuide
          snapshot={cueSnapshot}
          onClose={() => setShowGuide(false)}
          onPrev={() => cueController.prev()}
          onNext={() => cueController.next()}
          onRestartScene={() => cueController.restartScene()}
        />
      )}

      {showDebug && (
        <>
        <DebugOverlay
          snapshot={cueSnapshot}
          scenes={cueController.getAllScenes()}
          perf={perf}
          quality={quality}
          muted={muted}
          shipSource={overlay.shipSource}
          shipModelPath={overlay.shipModelPath}
          oceanBloodMix={bloodMix}
          onQualityChange={(tier) => setQuality(tier)}
          onSelectScene={(sceneId) => cueController.goToScene(sceneId)}
          onToggleMute={() => setMuted(audio.toggleMute())}
          onClose={() => setShowDebug(false)}
        />
        {import.meta.env.DEV&&<aside data-ui-panel="true" aria-label="Camera pace tuning" className="britannia-panel fixed bottom-4 right-4 z-40 w-72 p-4 text-foreground">
          <label className="text-sm" htmlFor="camera-pace">Camera travel time · {cameraPace.toFixed(1)}×</label>
          <input id="camera-pace" aria-label="Camera travel time" type="range" min=".7" max="2" step=".1" value={cameraPace} className="mt-3 w-full accent-primary" onChange={e=>{const value=Number(e.target.value);setCameraPace(value);managerRef.current?.setCameraPace(value);}}/>
          <Button variant="outline" size="sm" className="mt-2" onClick={()=>void navigator.clipboard.writeText(JSON.stringify({cameraTravelTimeMultiplier:cameraPace}))}>Copy settings</Button>
        </aside>}
        </>
      )}
    </main>
  );
}