import * as THREE from "three";
import type { CameraPose, CueDefinition, SceneDefinition } from "../core/types";
import type { SharedObjects } from "../core/SharedObjects";

export interface CueChoreography {
  camera: CameraPose;
  mistVeilMultiplier: number;
  shipOpacityVisibility: boolean;
  showTitleOverlay: boolean;
  showFinalSentence: boolean;
  buoyancyScale: number;
  ease: string;
}

/**
 * Resolves cinematic camera & stage parameters for every cue in cues.json.
 * Scene 01 is fully choreographed for Phase B (wide dark ocean -> mist reveal
 * -> hull tracking shot -> starboard brass porthole approach at ANCHOR_porthole_01).
 * Scenes 02–08 provide working foundation camera & atmosphere states ready to be
 * populated with Blender assets & signature transitions in Phases D and E.
 */
export function resolveCueChoreography(
  cue: CueDefinition,
  scene: SceneDefinition,
  shared: SharedObjects,
): CueChoreography {
  const porthole = shared.getAnchorWorldPosition("ANCHOR_porthole_01") ?? new THREE.Vector3(-8.4, 3.4, 7.0);
  const hullTrack = shared.getAnchorWorldPosition("ANCHOR_hull_track") ?? new THREE.Vector3(-10.5, 4.4, 16.0);
  const bow = shared.getAnchorWorldPosition("ANCHOR_bow") ?? new THREE.Vector3(0, 8.9, 63.2);

  switch (cue.animationId) {
    // SCENE 01 – THE PALACE APPEARS (Full Foundation Choreography)
    case "s01_dark_ocean":
      return {
        camera: {
          position: [-108, 18, 148],
          lookAt: [0, 7, 14],
          fov: 44,
          swayAmount: 0.72,
        },
        mistVeilMultiplier: 1.35,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 1.0,
        ease: "power2.inOut",
      };

    case "s01_reveal_ship":
      return {
        camera: {
          position: [-66, 15.5, 86],
          lookAt: [0, 8.5, 6],
          fov: 38,
          swayAmount: 0.45,
        },
        mistVeilMultiplier: 0.55,
        shipOpacityVisibility: true,
        showTitleOverlay: true,
        showFinalSentence: false,
        buoyancyScale: 1.0,
        ease: "power3.inOut",
      };

    case "s01_hull_track":
      return {
        camera: {
          position: [hullTrack.x - 16.5, hullTrack.y + 3.2, hullTrack.z + 24],
          lookAt: [hullTrack.x + 6, hullTrack.y + 1.5, hullTrack.z - 14],
          fov: 34,
          swayAmount: 0.28,
        },
        mistVeilMultiplier: 0.35,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.85,
        ease: "power2.inOut",
      };

    case "s01_porthole_approach":
      return {
        camera: {
          position: [porthole.x - 4.4, porthole.y + 0.15, porthole.z + 0.35],
          lookAt: [porthole.x + 0.8, porthole.y, porthole.z],
          fov: 32,
          swayAmount: 0.08,
        },
        mistVeilMultiplier: 0.12,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.35,
        ease: "power3.inOut",
      };

    // SCENE 02 – THE BIRTH OF BRITANNIA (Foundation stub for Phase D)
    case "s02_blueprint_appear":
      return {
        camera: { position: [-54, 42, 46], lookAt: [0, 6, 0], fov: 40, swayAmount: 0.2 },
        mistVeilMultiplier: 0.35,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.2,
        ease: "power2.inOut",
      };
    case "s02_construction_begin":
      return {
        camera: { position: [42, 11, 78], lookAt: [0, 8, 8], fov: 36, swayAmount: 0.25 },
        mistVeilMultiplier: 0.28,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.3,
        ease: "power2.inOut",
      };
    case "s02_shipyard_open":
      return {
        camera: { position: [-78, 16, 68], lookAt: [0, 9, 0], fov: 38, swayAmount: 0.4 },
        mistVeilMultiplier: 0.35,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.75,
        ease: "power2.inOut",
      };

    // SCENE 03 – A PALACE AT SEA (Foundation stub for Phase E)
    case "s03_state_apartments":
      return {
        camera: { position: [-38, 14, -18], lookAt: [0, 9.5, -14], fov: 36, swayAmount: 0.28 },
        mistVeilMultiplier: 0.2,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.65,
        ease: "power2.inOut",
      };
    case "s03_crew_engine":
      return {
        camera: { position: [34, 8, -42], lookAt: [0, 5.5, -18], fov: 38, swayAmount: 0.32 },
        mistVeilMultiplier: 0.25,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.7,
        ease: "power2.inOut",
      };
    case "s03_clock_intro":
      return {
        camera: { position: [-26, 13.5, 4], lookAt: [0, 10.5, -6], fov: 34, swayAmount: 0.18 },
        mistVeilMultiplier: 0.18,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.5,
        ease: "power2.inOut",
      };

    // SCENE 04 – A GLOBAL AMBASSADOR (Foundation stub for Phase E)
    case "s04_map_entry":
      return {
        camera: { position: [-18, 84, 72], lookAt: [0, 4, 0], fov: 44, swayAmount: 0.22 },
        mistVeilMultiplier: 0.2,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.85,
        ease: "power2.inOut",
      };
    case "s04_routes_start":
    case "s04_routes_accelerate":
      return {
        camera: { position: [72, 54, 62], lookAt: [0, 6, 0], fov: 42, swayAmount: 0.3 },
        mistVeilMultiplier: 0.22,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.9,
        ease: "power2.inOut",
      };

    // SCENE 05 – MORE THAN ROYAL LUXURY (Aden Blood-Red Sea & Storm)
    case "s05_aden_storm":
      return {
        camera: { position: [-58, 12.5, 84], lookAt: [0, 8, 10], fov: 40, swayAmount: 1.05 },
        mistVeilMultiplier: 0.9,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 2.15,
        ease: "power3.inOut",
      };
    case "s05_evacuation_figures":
      return {
        camera: {
          position: [-34, 9.2, bow.z + 24],
          lookAt: [0, 9.5, 12],
          fov: 36,
          swayAmount: 1.15,
        },
        mistVeilMultiplier: 0.85,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 2.35,
        ease: "power2.inOut",
      };

    // SCENE 06 – THE LAST VOYAGE (Clock 15:01)
    case "s06_return_clock":
    case "s06_clock_slow":
      return {
        camera: { position: [-44, 11.5, -26], lookAt: [0, 9, -8], fov: 35, swayAmount: 0.16 },
        mistVeilMultiplier: 0.55,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.35,
        ease: "power2.inOut",
      };
    case "s06_clock_stop_1501":
      return {
        camera: { position: [-72, 13, -52], lookAt: [0, 8, -4], fov: 36, swayAmount: 0.0 },
        mistVeilMultiplier: 0.4,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.0,
        ease: "power3.out",
      };

    // SCENE 07 – A NEW HOME (Leith, Edinburgh)
    case "s07_leith_reveal":
      return {
        camera: { position: [68, 17, 56], lookAt: [0, 9, 0], fov: 40, swayAmount: 0.25 },
        mistVeilMultiplier: 0.2,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.35,
        ease: "power2.inOut",
      };
    case "s07_edinburgh_aerial":
      return {
        camera: { position: [96, 48, -44], lookAt: [0, 6, 4], fov: 42, swayAmount: 0.22 },
        mistVeilMultiplier: 0.18,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.3,
        ease: "power2.inOut",
      };

    // SCENE 08 – THE LEGACY
    case "s08_final_departure":
      return {
        camera: { position: [-94, 18, -118], lookAt: [0, 8, 8], fov: 40, swayAmount: 0.3 },
        mistVeilMultiplier: 0.72,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 0.55,
        ease: "power2.inOut",
      };
    case "s08_final_sentence":
      return {
        camera: { position: [-140, 24, -185], lookAt: [0, 6, 12], fov: 44, swayAmount: 0.2 },
        mistVeilMultiplier: 1.0,
        shipOpacityVisibility: false,
        showTitleOverlay: false,
        showFinalSentence: true,
        buoyancyScale: 0.4,
        ease: "power2.inOut",
      };

    default:
      return {
        camera: { position: [-72, 16, 92], lookAt: [0, 8, 0], fov: 40, swayAmount: 0.45 },
        mistVeilMultiplier: scene.atmosphere.mistOpacity,
        shipOpacityVisibility: true,
        showTitleOverlay: false,
        showFinalSentence: false,
        buoyancyScale: 1.0,
        ease: "power2.inOut",
      };
  }
}