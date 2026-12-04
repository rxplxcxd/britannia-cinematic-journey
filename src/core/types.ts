export type SceneId = "S01" | "S02" | "S03" | "S04" | "S05" | "S06" | "S07" | "S08";

export type QualityTier = "high" | "performance";

export type SoundEventId =
  | "ocean_calm"
  | "ocean_pass"
  | "reveal_swell"
  | "porthole_whoosh"
  | "shipyard_ambience"
  | "shipyard_clank"
  | "interior_soft"
  | "engine_hum"
  | "clock_tick"
  | "clock_slow"
  | "ui_chime"
  | "storm_swell"
  | "silence";

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface AtmospherePreset {
  skyZenith: string;
  skyHorizon: string;
  skyGlow: string;
  fogColor: string;
  fogDensity: number;
  oceanDeep: string;
  oceanShallow: string;
  oceanFoam: string;
  oceanWaveHeight: number;
  oceanChoppiness: number;
  oceanSpeed: number;
  oceanBloodMix: number;
  keyLightColor: string;
  keyLightIntensity: number;
  keyLightPosition: [number, number, number];
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimLightColor: string;
  rimLightIntensity: number;
  particleColor: string;
  particleOpacity: number;
  particleSpeed: number;
  mistOpacity: number;
  exposure: number;
}

export interface SceneDefinition {
  id: SceneId;
  number: number;
  title: string;
  targetRange: string;
  status: "foundation" | "stub" | "complete";
  atmosphere: AtmospherePreset;
}

export interface CueDefinition {
  id: string;
  sceneId: SceneId;
  triggerKey: "INIT" | "SPACE" | "B";
  label: string;
  speechTrigger: string;
  animationId: string;
  expectedDurationSec: number;
  pauseSec: number;
  soundEvent: SoundEventId;
  nextState: string;
  mustFinishBeforeNext: boolean;
  pronunciationHints: string[];
}

export interface CameraPose {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  swayAmount?: number;
}

export interface QualityConfig {
  tier: QualityTier;
  label: string;
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  oceanSegments: number;
  particleCount: number;
  mistLayers: number;
  antialias: boolean;
  envResolution: number;
}

export type AnchorName =
  | "ANCHOR_porthole_01"
  | "ANCHOR_hull_track"
  | "ANCHOR_hull_track_start"
  | "ANCHOR_hull_track_end"
  | "ANCHOR_bridge"
  | "ANCHOR_funnel"
  | "ANCHOR_deck_entry"
  | "ANCHOR_interior_door"
  | "ANCHOR_bow"
  | "ANCHOR_stern"
  | "ANCHOR_chart_table" | "ANCHOR_clock" | "ANCHOR_window_drawing_room"
  | "ANCHOR_int_anteroom" | "ANCHOR_int_bridge" | "ANCHOR_int_corridor_end" | "ANCHOR_int_corridor_start"
  | "ANCHOR_int_crew_mess" | "ANCHOR_int_dining_room" | "ANCHOR_int_drawing_room" | "ANCHOR_int_royal_corridor"
  | "ANCHOR_int_sun_lounge" | "ANCHOR_int_vestibule" | "ANCHOR_int_wheelhouse";

export interface PerformanceSnapshot {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

export interface CueStateSnapshot {
  cueIndex: number;
  totalCues: number;
  cue: CueDefinition;
  previousCue: CueDefinition | null;
  nextCue: CueDefinition | null;
  scene: SceneDefinition;
  isTransitioning: boolean;
  specialCueCount: number;
}

export interface AudioMeters {
  peak: number;
  rms: number;
  muted: boolean;
  unlocked: boolean;
  volume: number;
}