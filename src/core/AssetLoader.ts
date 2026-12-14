import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { publicAsset } from "../lib/public-asset";

export interface ModelManifest {
  version: number;
  models: {
    shipHigh: string | null;
    shipPerformance: string | null;
    porthole: string | null;
    shipyard: string | null;
    clock: string | null;
    assembly?: string | null;
    blueprint?: string | null;
  };
}

export class AssetLoader {
  private readonly gltfLoader: GLTFLoader;
  private readonly dracoLoader: DRACOLoader;
  private readonly cache = new Map<string, GLTF>();
  private manifestPromise: Promise<ModelManifest | null> | null = null;

  constructor() {
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(publicAsset("/draco/"));
    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  async loadManifest(): Promise<ModelManifest | null> {
    if (!this.manifestPromise) {
      this.manifestPromise = fetch(publicAsset("/models/manifest.json"))
        .then((res) => (res.ok ? (res.json() as Promise<ModelManifest>) : null))
        .then((m) => {
          if (m) for (const key of Object.keys(m.models) as (keyof ModelManifest["models"])[]) { const v = m.models[key]; if (typeof v === "string") m.models[key] = publicAsset(v); }
          return m;
        })
        .catch(() => null);
    }
    return this.manifestPromise;
  }

  async loadGLB(url: string): Promise<GLTF> {
    const cached = this.cache.get(url);
    if (cached) return cached;

    const gltf = await new Promise<GLTF>((resolve, reject) => {
      this.gltfLoader.load(url, resolve, undefined, reject);
    });
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    this.cache.set(url, gltf);
    return gltf;
  }

  dispose(): void {
    this.dracoLoader.dispose();
    this.cache.clear();
  }
}