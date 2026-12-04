import * as THREE from "three";
import type { AssetLoader } from "../core/AssetLoader";
import type { SharedObjects } from "../core/SharedObjects";
import type { AnchorName, QualityTier } from "../core/types";
import { buildBritanniaPlaceholder } from "./BritanniaPlaceholder";

const EXPECTED_ANCHORS: AnchorName[] = [
  "ANCHOR_porthole_01",
  "ANCHOR_hull_track",
  "ANCHOR_hull_track_start",
  "ANCHOR_hull_track_end",
  "ANCHOR_bridge",
  "ANCHOR_funnel",
  "ANCHOR_deck_entry",
  "ANCHOR_interior_door",
  "ANCHOR_bow",
  "ANCHOR_stern",
  "ANCHOR_chart_table", "ANCHOR_clock", "ANCHOR_window_drawing_room",
  "ANCHOR_int_anteroom", "ANCHOR_int_bridge", "ANCHOR_int_corridor_end", "ANCHOR_int_corridor_start",
  "ANCHOR_int_crew_mess", "ANCHOR_int_dining_room", "ANCHOR_int_drawing_room", "ANCHOR_int_royal_corridor",
  "ANCHOR_int_sun_lounge", "ANCHOR_int_vestibule", "ANCHOR_int_wheelhouse",
];

export interface ShipLoadResult {
  source: "placeholder" | "blender-glb";
  modelPath: string | null;
  anchorCount: number;
}

/**
 * Loads HMY Royal Yacht Britannia into SharedObjects.shipRoot.
 * Automatically uses Blender GLB exports once listed in public/models/manifest.json;
 * otherwise mounts the historically proportioned procedural placeholder in the exact
 * same master coordinate system (1 unit = 1 m, bow +Z, waterline y = 0).
 */
export class BritanniaLoader {
  private readonly assetLoader: AssetLoader;
  private readonly shared: SharedObjects;
  private currentCleanup: (() => void) | null = null;
  private mountedPath: string | null = null;
  private requestId = 0;

  constructor(assetLoader: AssetLoader, shared: SharedObjects) {
    this.assetLoader = assetLoader;
    this.shared = shared;
  }

  mountPlaceholderSync(): ShipLoadResult {
    this.unmountCurrent();
    const placeholder = buildBritanniaPlaceholder();
    this.shared.shipRoot.add(placeholder.group);
    this.shared.setShipSource("placeholder", null);
    for (const [name, anchor] of placeholder.anchors) {
      this.shared.registerAnchor(name, anchor);
    }
    this.currentCleanup = () => {
      this.shared.shipRoot.remove(placeholder.group);
      placeholder.dispose();
    };
    return {
      source: "placeholder",
      modelPath: null,
      anchorCount: this.shared.anchors.size,
    };
  }

  async mountShip(quality: QualityTier): Promise<ShipLoadResult> {
    const requestId = ++this.requestId;
    const manifest = await this.assetLoader.loadManifest();
    const preferredUrl =
      quality === "performance"
        ? (manifest?.models.shipPerformance ?? manifest?.models.shipHigh ?? null)
        : (manifest?.models.shipHigh ?? manifest?.models.shipPerformance ?? null);

    if (preferredUrl) {
      if (preferredUrl === this.mountedPath) return {source: "blender-glb", modelPath: preferredUrl, anchorCount: this.shared.anchors.size};
      try {
        const gltf = await this.assetLoader.loadGLB(preferredUrl);
        const full = preferredUrl===manifest?.models.shipPerformance&&manifest.models.shipHigh&&manifest.models.shipHigh!==preferredUrl
          ?await this.assetLoader.loadGLB(manifest.models.shipHigh):null;
        if (requestId !== this.requestId) return { ...this.shared.getShipSource(), anchorCount: this.shared.anchors.size };
        this.unmountCurrent();
        const clone = gltf.scene.clone(true);
        const interiors=full?.scene.getObjectByName("GRP_Interior");
        const ship=clone.getObjectByName("Britannia");
        if(interiors&&ship&&!ship.getObjectByName("GRP_Interior"))ship.add(interiors.clone(true));
        clone.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
        clone.name = "BRITANNIA_BLENDER_MODEL";
        this.shared.shipRoot.add(clone);
        this.shared.setShipSource("blender-glb", preferredUrl);
        this.mountedPath = preferredUrl;
        this.extractAnchorsFromHierarchy(clone);
        this.currentCleanup = () => {
          this.shared.shipRoot.remove(clone);
        };
        return {
          source: "blender-glb",
          modelPath: preferredUrl,
          anchorCount: this.shared.anchors.size,
        };
      } catch (err) {
        console.warn("[BritanniaLoader] GLB load failed, using placeholder:", err);
      }
    }

    if (this.shared.shipRoot.children.length === 0) {
      return this.mountPlaceholderSync();
    }
    return {
      source: "placeholder",
      modelPath: null,
      anchorCount: this.shared.anchors.size,
    };
  }

  private extractAnchorsFromHierarchy(root: THREE.Object3D): void {
    this.shared.clearAnchors();
    for (const anchorName of EXPECTED_ANCHORS) {
      const found = root.getObjectByName(anchorName);
      if (found) {
        this.shared.registerAnchor(anchorName, found);
      }
    }
  }

  private unmountCurrent(): void {
    if (this.currentCleanup) {
      this.currentCleanup();
      this.currentCleanup = null;
    }
    this.shared.clearAnchors();
  }

  dispose(): void {
    this.requestId++;
    this.unmountCurrent();
  }
}