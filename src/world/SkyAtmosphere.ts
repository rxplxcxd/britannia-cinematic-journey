import * as THREE from "three";
import gsap from "gsap";
import type { AtmospherePreset, QualityConfig } from "../core/types";
import type { AtmosphereTargets } from "../core/TransitionManager";

const SKY_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldDirection;
void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldDirection = normalize(worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uZenithColor;
uniform vec3 uHorizonColor;
uniform vec3 uGlowColor;
uniform vec3 uFogColor;
uniform vec3 uSunDir;
uniform float uTime;

varying vec3 vWorldDirection;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec3 dir = normalize(vWorldDirection);
  float h = clamp(dir.y, 0.0, 1.0);

  // Gradient from deep horizon mist to upper zenith
  vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.62));

  // Horizon atmospheric glow band
  float horizonBand = exp(-abs(dir.y) * 6.5);
  col += uGlowColor * horizonBand * 0.48;

  // Directional moon/sun atmospheric halo
  vec3 sunDir = normalize(uSunDir);
  float sunDot = max(dot(dir, sunDir), 0.0);
  col += uGlowColor * pow(sunDot, 14.0) * 0.38;

  // Drifting high cloud veil
  if (dir.y > 0.02) {
    vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.6 + vec2(uTime * 0.008, uTime * 0.003);
    float c = noise(cloudUv) * 0.65 + noise(cloudUv * 2.3 + 4.1) * 0.35;
    float cloudMask = smoothstep(0.46, 0.82, c) * smoothstep(0.02, 0.22, dir.y) * (1.0 - smoothstep(0.55, 0.95, dir.y));
    col = mix(col, mix(uHorizonColor, uGlowColor, 0.35) * 1.15, cloudMask * 0.36);
  }

  // Seamlessly weld lower sky band to scene fog so no hard horizon seam appears
  float fogWeld = 1.0 - smoothstep(-0.02, 0.16, dir.y);
  col = mix(col, uFogColor, fogWeld * 0.95);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function createMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    const data = img.data;
    for (let y = 0; y < 256; y++) {
      const ny = (y / 255) * 2 - 1;
      for (let x = 0; x < 256; x++) {
        const nx = (x / 255) * 2 - 1;
        // Strictly circular smooth Gaussian falloff that hits 0 before the edges
        const r = Math.sqrt(nx * nx + ny * ny);
        const edgeFade = Math.max(0, 1 - Math.min(1, r / 0.92));
        const wisp = 0.8 + 0.2 * Math.sin(nx * 5.2 + ny * 2.1) * Math.cos(ny * 4.3 - nx * 1.7);
        const alpha = Math.pow(edgeFade, 2.4) * wisp * 0.42;
        const idx = (y * 256 + x) * 4;
        data[idx] = 212;
        data[idx + 1] = 228;
        data[idx + 2] = 242;
        data[idx + 3] = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class SkyAtmosphere implements AtmosphereTargets {
  readonly group = new THREE.Group();
  readonly fog: THREE.FogExp2;
  private readonly skyGeo: THREE.SphereGeometry;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly mistGroup = new THREE.Group();
  private readonly mistTexture: THREE.CanvasTexture;
  private readonly mistMaterial: THREE.MeshBasicMaterial;
  private readonly mistPlanes: THREE.Mesh[] = [];
  private readonly mistGeo: THREE.PlaneGeometry;
  private readonly scene: THREE.Scene;
  private mistOpacityMultiplier = 1.0;
  private baseMistOpacity: number;

  constructor(scene: THREE.Scene, initialPreset: AtmospherePreset, quality: QualityConfig) {
    this.scene = scene;
    this.baseMistOpacity = initialPreset.mistOpacity;
    this.fog = new THREE.FogExp2(initialPreset.fogColor, initialPreset.fogDensity);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(initialPreset.fogColor);

    this.skyGeo = new THREE.SphereGeometry(960, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color(initialPreset.skyZenith) },
        uHorizonColor: { value: new THREE.Color(initialPreset.skyHorizon) },
        uGlowColor: { value: new THREE.Color(initialPreset.skyGlow) },
        uFogColor: { value: new THREE.Color(initialPreset.fogColor) },
        uSunDir: { value: new THREE.Vector3(...initialPreset.keyLightPosition).normalize() },
        uTime: { value: 0 },
      },
    });
    const skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
    skyMesh.name = "BRITANNIA_SKY_DOME";
    this.group.add(skyMesh);

    // Layered volumetric-feeling sea mist curtains near the waterline
    this.mistTexture = createMistTexture();
    this.mistGeo = new THREE.PlaneGeometry(165, 62);
    this.mistMaterial = new THREE.MeshBasicMaterial({
      map: this.mistTexture,
      color: new THREE.Color(initialPreset.fogColor).lerp(new THREE.Color("#b4cde0"), 0.52),
      transparent: true,
      opacity: initialPreset.mistOpacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.buildMistLayers(quality.mistLayers);
    this.group.add(this.mistGroup);
  }

  private buildMistLayers(count: number): void {
    for (const mesh of this.mistPlanes) {
      this.mistGroup.remove(mesh);
    }
    this.mistPlanes.length = 0;

    const placements: Array<[number, number, number, number]> = [
      [-34, 9.5, 42, 0.24],
      [22, 11, 24, -0.18],
      [-48, 8.5, -18, 0.14],
      [40, 12, -32, -0.28],
      [-18, 7.5, 68, 0.08],
    ];
    const activeCount = Math.min(count, placements.length);
    for (let i = 0; i < activeCount; i++) {
      const [x, y, z, rotY] = placements[i]!;
      const plane = new THREE.Mesh(this.mistGeo, this.mistMaterial);
      plane.position.set(x, y, z);
      plane.rotation.y = rotY;
      plane.userData["baseX"] = x;
      plane.userData["phase"] = i * 1.4;
      this.mistPlanes.push(plane);
      this.mistGroup.add(plane);
    }
  }

  setQuality(quality: QualityConfig): void {
    this.buildMistLayers(quality.mistLayers);
  }

  setMistVeil(tl: gsap.core.Timeline, multiplier: number, durationSec: number): void {
    const proxy = { value: this.mistOpacityMultiplier };
    tl.to(
      proxy,
      {
        value: multiplier,
        duration: durationSec,
        onUpdate: () => {
          this.mistOpacityMultiplier = proxy.value;
          this.mistMaterial.opacity = this.baseMistOpacity * this.mistOpacityMultiplier;
        },
      },
      0,
    );
  }

  transitionAtmosphere(
    tl: gsap.core.Timeline,
    preset: AtmospherePreset,
    durationSec: number,
  ): void {
    const zenith = new THREE.Color(preset.skyZenith);
    const horizon = new THREE.Color(preset.skyHorizon);
    const glow = new THREE.Color(preset.skyGlow);
    const fogCol = new THREE.Color(preset.fogColor);
    const mistTint = fogCol.clone().lerp(new THREE.Color(preset.particleColor), 0.45);
    const sunD = new THREE.Vector3(...preset.keyLightPosition).normalize();
    const u = this.skyMat.uniforms;

    tl.to(u["uZenithColor"]!.value, { r: zenith.r, g: zenith.g, b: zenith.b, duration: durationSec }, 0);
    tl.to(u["uHorizonColor"]!.value, { r: horizon.r, g: horizon.g, b: horizon.b, duration: durationSec }, 0);
    tl.to(u["uGlowColor"]!.value, { r: glow.r, g: glow.g, b: glow.b, duration: durationSec }, 0);
    tl.to(u["uFogColor"]!.value, { r: fogCol.r, g: fogCol.g, b: fogCol.b, duration: durationSec }, 0);
    tl.to(u["uSunDir"]!.value, { x: sunD.x, y: sunD.y, z: sunD.z, duration: durationSec }, 0);

    tl.to(this.fog.color, { r: fogCol.r, g: fogCol.g, b: fogCol.b, duration: durationSec }, 0);
    tl.to(this.fog, { density: preset.fogDensity, duration: durationSec }, 0);
    if (this.scene.background instanceof THREE.Color) {
      tl.to(
        this.scene.background,
        { r: fogCol.r, g: fogCol.g, b: fogCol.b, duration: durationSec },
        0,
      );
    }

    tl.to(
      this.mistMaterial.color,
      { r: mistTint.r, g: mistTint.g, b: mistTint.b, duration: durationSec },
      0,
    );
    const mistProxy = { base: this.baseMistOpacity };
    tl.to(
      mistProxy,
      {
        base: preset.mistOpacity,
        duration: durationSec,
        onUpdate: () => {
          this.baseMistOpacity = mistProxy.base;
          this.mistMaterial.opacity = this.baseMistOpacity * this.mistOpacityMultiplier;
        },
      },
      0,
    );
  }

  update(elapsedSec: number): void {
    const uTime = this.skyMat.uniforms["uTime"];
    if (uTime) uTime.value = elapsedSec;
    for (const plane of this.mistPlanes) {
      const baseX = (plane.userData["baseX"] as number | undefined) ?? 0;
      const phase = (plane.userData["phase"] as number | undefined) ?? 0;
      plane.position.x = baseX + Math.sin(elapsedSec * 0.08 + phase) * 14;
    }
  }

  dispose(): void {
    this.skyGeo.dispose();
    this.skyMat.dispose();
    this.mistGeo.dispose();
    this.mistTexture.dispose();
    this.mistMaterial.dispose();
  }
}