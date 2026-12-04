import * as THREE from "three";
import gsap from "gsap";
import type { AtmospherePreset, QualityConfig } from "../core/types";
import type { AtmosphereTargets } from "../core/TransitionManager";

/**
 * Deterministic LCG PRNG so particle distribution is identical across runs and SSR-safe.
 */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ParticleSystem implements AtmosphereTargets {
  readonly points: THREE.Points;
  private geometry: THREE.BufferGeometry;
  private readonly material: THREE.PointsMaterial;
  private readonly spriteTexture: THREE.CanvasTexture;
  private speed = 1.0;
  private isStorm = false;

  constructor(initialPreset: AtmospherePreset, quality: QualityConfig) {
    this.speed = initialPreset.particleSpeed;
    this.spriteTexture = this.createSoftDotTexture();
    this.geometry = this.createBuffer(quality.particleCount);
    this.material = new THREE.PointsMaterial({
      color: new THREE.Color(initialPreset.particleColor),
      map: this.spriteTexture,
      size: 0.9,
      transparent: true,
      opacity: initialPreset.particleOpacity * 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = "BRITANNIA_ENV_PARTICLES";
  }

  private createSoftDotTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(0.4, "rgba(255,255,255,0.45)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createBuffer(count: number): THREE.BufferGeometry {
    const rand = mulberry32(19530416); // Launch date of Britannia: 16 April 1953
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 260;
      positions[i * 3 + 1] = 1.2 + rand() * 52;
      positions[i * 3 + 2] = (rand() - 0.5) * 260;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geom;
  }

  setQuality(quality: QualityConfig): void {
    const nextGeo = this.createBuffer(quality.particleCount);
    this.points.geometry = nextGeo;
    this.geometry.dispose();
    this.geometry = nextGeo;
  }

  transitionAtmosphere(
    tl: gsap.core.Timeline,
    preset: AtmospherePreset,
    durationSec: number,
  ): void {
    const c = new THREE.Color(preset.particleColor);
    this.isStorm = preset.oceanBloodMix > 0.5;
    tl.to(this.material.color, { r: c.r, g: c.g, b: c.b, duration: durationSec }, 0);
    tl.to(this.material, { opacity: preset.particleOpacity, duration: durationSec }, 0);
    const speedProxy = { v: this.speed };
    tl.to(
      speedProxy,
      {
        v: preset.particleSpeed,
        duration: durationSec,
        onUpdate: () => {
          this.speed = speedProxy.v;
        },
      },
      0,
    );
  }

  update(dt: number): void {
    const attr = this.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const driftX = (this.isStorm ? -14.0 : -3.2) * this.speed * dt;
    const driftY = (this.isStorm ? -18.0 : 0.35) * this.speed * dt;
    const driftZ = (this.isStorm ? -6.5 : -1.8) * this.speed * dt;

    for (let i = 0; i < arr.length; i += 3) {
      let x = (arr[i] ?? 0) + driftX;
      let y = (arr[i + 1] ?? 0) + driftY;
      let z = (arr[i + 2] ?? 0) + driftZ;

      if (x < -130) x += 260;
      if (z < -130) z += 260;
      if (y < 0.8) y += 52;
      if (y > 54) y -= 52;

      arr[i] = x;
      arr[i + 1] = y;
      arr[i + 2] = z;
    }
    attr.needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.spriteTexture.dispose();
  }
}