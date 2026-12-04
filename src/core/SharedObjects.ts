import * as THREE from "three";
import type { AnchorName } from "./types";

/**
 * Persistent Master Coordinate System for HMY Royal Yacht Britannia:
 * - 1 unit = 1 meter
 * - Bow points along +Z, Stern along -Z
 * - Starboard = -X (when facing +Z from stern: +X is port, -X is starboard;
 *   Wait: in right-handed Y-up coordinates, looking toward +Z, +X is LEFT (port)
 *   and -X is RIGHT (starboard).)
 * - Waterline sits at y = 0
 */
export const SHIP_DIMENSIONS = {
  lengthMeters: 125.7,
  beamMeters: 16.8,
  draftMeters: 4.9,
  freeboardMidMeters: 5.4,
  waterlineY: 0,
} as const;

export type ShipAssetSource = "placeholder" | "blender-glb";

export class SharedObjects {
  readonly shipRoot = new THREE.Group();
  readonly anchors = new Map<AnchorName, THREE.Object3D>();
  private shipSource: ShipAssetSource = "placeholder";
  private shipModelPath: string | null = null;

  constructor() {
    this.shipRoot.name = "BRITANNIA_MASTER_ROOT";
  }

  setShipSource(source: ShipAssetSource, modelPath: string | null): void {
    this.shipSource = source;
    this.shipModelPath = modelPath;
  }

  getShipSource(): { source: ShipAssetSource; modelPath: string | null } {
    return { source: this.shipSource, modelPath: this.shipModelPath };
  }

  registerAnchor(name: AnchorName, obj: THREE.Object3D): void {
    this.anchors.set(name, obj);
  }

  getAnchorWorldPosition(name: AnchorName, out = new THREE.Vector3()): THREE.Vector3 | null {
    const anchor = this.anchors.get(name);
    if (!anchor) return null;
    anchor.updateWorldMatrix(true, false);
    return anchor.getWorldPosition(out);
  }

  clearAnchors(): void {
    this.anchors.clear();
  }
}