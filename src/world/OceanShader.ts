import * as THREE from "three";
import gsap from "gsap";
import type { AtmospherePreset, QualityConfig } from "../core/types";
import type { AtmosphereTargets } from "../core/TransitionManager";

const OCEAN_VERTEX_SHADER = /* glsl */ `
#include <common>
#include <fog_pars_vertex>

uniform float uTime;
uniform float uWaveHeight;
uniform float uChoppiness;
uniform float uSpeed;
uniform float uDockMode;
uniform float uFlood;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying float vCrest;

vec3 gerstnerWave(vec2 pos, vec2 dir, float steepness, float wavelength, float speed, float time, inout vec3 tangent, inout vec3 binormal) {
  float k = 6.2831853 / wavelength;
  float c = sqrt(9.8 / k) * speed;
  vec2 d = normalize(dir);
  float f = k * (dot(d, pos) - c * time);
  float a = steepness / k;

  tangent += vec3(
    -d.x * d.x * (steepness * sin(f)),
    d.x * (steepness * cos(f)),
    -d.x * d.y * (steepness * sin(f))
  );
  binormal += vec3(
    -d.x * d.y * (steepness * sin(f)),
    d.y * (steepness * cos(f)),
    -d.y * d.y * (steepness * sin(f))
  );

  return vec3(
    d.x * (a * cos(f)),
    a * sin(f),
    d.y * (a * cos(f))
  );
}

void main() {
  vec4 worldInitial = modelMatrix * vec4(position, 1.0);
  vec2 xz = worldInitial.xz;
  float distFade = 1.0 - smoothstep(140.0, 460.0, length(xz));
  float hScale = uWaveHeight * (0.35 + 0.65 * distFade);
  float chop = uChoppiness;
  float t = uTime * uSpeed;

  vec3 tangent = vec3(1.0, 0.0, 0.0);
  vec3 binormal = vec3(0.0, 0.0, 1.0);
  vec3 disp = vec3(0.0);

  disp += gerstnerWave(xz, vec2(0.86, 0.51), 0.14 * chop, 42.0, 1.0, t, tangent, binormal);
  disp += gerstnerWave(xz, vec2(-0.55, 0.83), 0.11 * chop, 27.0, 1.15, t, tangent, binormal);
  disp += gerstnerWave(xz, vec2(0.24, -0.97), 0.08 * chop, 16.5, 1.3, t, tangent, binormal);
  disp += gerstnerWave(xz, vec2(-0.92, -0.39), 0.06 * chop, 9.8, 1.45, t, tangent, binormal);

  disp.y *= hScale;
  vec3 displacedWorld = worldInitial.xyz + disp;
  if (uDockMode > 0.5 && abs(worldInitial.x) < 17.2 && worldInitial.z > -85.0 && worldInitial.z < 87.0) {
    displacedWorld.y += mix(-5.1, 0.0, uFlood);
  }
  vWorldPos = displacedWorld;
  vNormal = normalize(cross(binormal, tangent));
  vCrest = clamp((disp.y / max(0.35, hScale)) * 0.5 + 0.5, 0.0, 1.0);

  vec4 mvPosition = viewMatrix * vec4(displacedWorld, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
#include <common>
#include <fog_pars_fragment>

uniform float uTime;
uniform float uSpeed;
uniform vec3 uDeepColor;
uniform vec3 uShallowColor;
uniform vec3 uFoamColor;
uniform vec3 uSkyHorizon;
uniform vec3 uKeyColor;
uniform vec3 uKeyDir;
uniform float uBloodMix;
uniform vec3 uShipPosition;
uniform float uWake;
uniform float uDockMode;
uniform float uFlood;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying float vCrest;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * valueNoise(p);
    p = p * 2.04 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

void main() {
  if (uDockMode > 0.5 && uFlood < 0.001 && abs(vWorldPos.x) < 17.2 && vWorldPos.z > -85.0 && vWorldPos.z < 87.0) discard;
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float t = uTime * uSpeed * 0.45;

  // Micro-wave normal detail
  vec2 uvA = vWorldPos.xz * 0.18 + vec2(t * 0.9, -t * 0.6);
  vec2 uvB = vWorldPos.xz * 0.42 + vec2(-t * 0.7, t * 1.1);
  float nA = fbm(uvA);
  float nB = fbm(uvB);
  vec3 microNormal = normalize(vec3((nA - 0.5) * 0.28, 1.0, (nB - 0.5) * 0.28));
  vec3 N = normalize(mix(vNormal, microNormal, 0.42));

  // Fresnel reflection
  float ndotv = clamp(dot(N, viewDir), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 4.0);

  // Water body color + subsurface crest scattering
  vec3 waterBody = mix(uDeepColor, uShallowColor, clamp(vCrest * 0.8 + nA * 0.25, 0.0, 1.0));

  // Stylized blood-red veins and ominous crimson sheen when Scene 05 uBloodMix > 0
  if (uBloodMix > 0.001) {
    float vein = smoothstep(0.36, 0.72, fbm(vWorldPos.xz * 0.09 + vec2(t * 0.3, t * 0.2)));
    vec3 darkClot = vec3(0.09, 0.006, 0.01);
    vec3 crimsonGlow = vec3(0.46, 0.03, 0.04);
    vec3 bloodBody = mix(darkClot, crimsonGlow, clamp(vein * 0.65 + vCrest * 0.55, 0.0, 1.0));
    waterBody = mix(waterBody, bloodBody, uBloodMix);
  }

  // Sky reflection
  vec3 reflColor = mix(uSkyHorizon * 0.75, uKeyColor * 0.65, fresnel);
  vec3 color = mix(waterBody, reflColor, clamp(fresnel * 0.85, 0.0, 0.88));

  // Moon / Sun specular highlight (clamped for HDR / half-float safety)
  vec3 L = normalize(uKeyDir);
  vec3 H = normalize(L + viewDir);
  float ndoth = max(dot(N, H), 0.0);
  float spec = pow(ndoth, 110.0) * 1.45 + pow(ndoth, 24.0) * 0.22;
  color += uKeyColor * min(spec, 2.2);

  // Subtle ship wake / hull-contact foam ring around Britannia footprint (LOA ~126m, beam ~17m)
  vec2 relativeShip = vWorldPos.xz - uShipPosition.xz;
  vec2 wakeCoord = vec2(relativeShip.x / 10.2, relativeShip.y / 64.5);
  float hullDist = length(wakeCoord);
  float hullFoam = smoothstep(1.24, 0.96, hullDist) * smoothstep(0.74, 0.96, hullDist) * (0.45 + 0.55 * nB);

  // Wave crest foam
  float crestFoam = smoothstep(0.72, 0.96, vCrest + (nB - 0.5) * 0.25) * 0.42;
  float foamMask = clamp(hullFoam * 0.58 + crestFoam, 0.0, 0.75);
  float trail = -relativeShip.y - 61.0;
  float trailWidth = 2.5 + max(0.0, trail) * 0.12;
  float sternWake = exp(-pow(relativeShip.x / trailWidth, 2.0)) * exp(-max(0.0, trail) / 85.0) * smoothstep(0.0, 7.0, trail) * (0.3 + nB * 0.7);
  foamMask = clamp(foamMask + sternWake * uWake * 0.6, 0.0, 0.85);
  color = mix(color, uFoamColor, foamMask);

  gl_FragColor = vec4(color, 1.0);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class OceanSystem implements AtmosphereTargets {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.ShaderMaterial;
  private geometry: THREE.PlaneGeometry;

  constructor(initialPreset: AtmospherePreset, quality: QualityConfig) {
    this.geometry = new THREE.PlaneGeometry(1100, 1100, quality.oceanSegments, quality.oceanSegments);
    this.geometry.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERTEX_SHADER,
      fragmentShader: OCEAN_FRAGMENT_SHADER,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uWaveHeight: { value: initialPreset.oceanWaveHeight },
          uChoppiness: { value: initialPreset.oceanChoppiness },
          uSpeed: { value: initialPreset.oceanSpeed },
          uDeepColor: { value: new THREE.Color(initialPreset.oceanDeep) },
          uShallowColor: { value: new THREE.Color(initialPreset.oceanShallow) },
          uFoamColor: { value: new THREE.Color(initialPreset.oceanFoam) },
          uSkyHorizon: { value: new THREE.Color(initialPreset.skyHorizon) },
          uKeyColor: { value: new THREE.Color(initialPreset.keyLightColor) },
          uKeyDir: {
            value: new THREE.Vector3(...initialPreset.keyLightPosition).normalize(),
          },
          uBloodMix: { value: initialPreset.oceanBloodMix },
          uShipPosition: { value: new THREE.Vector3() },
          uWake: { value: 0 },
          uDockMode: { value: 0 },
          uFlood: { value: 0 },
        },
      ]),
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.name = "BRITANNIA_OCEAN";
    this.mesh.position.y = 0;
    this.mesh.receiveShadow = true;
  }

  setQuality(quality: QualityConfig): void {
    const nextGeo = new THREE.PlaneGeometry(1100, 1100, quality.oceanSegments, quality.oceanSegments);
    nextGeo.rotateX(-Math.PI / 2);
    this.mesh.geometry = nextGeo;
    this.geometry.dispose();
    this.geometry = nextGeo;
  }

  transitionAtmosphere(
    tl: gsap.core.Timeline,
    preset: AtmospherePreset,
    durationSec: number,
  ): void {
    const u = this.material.uniforms;
    const deep = new THREE.Color(preset.oceanDeep);
    const shallow = new THREE.Color(preset.oceanShallow);
    const foam = new THREE.Color(preset.oceanFoam);
    const skyH = new THREE.Color(preset.skyHorizon);
    const keyC = new THREE.Color(preset.keyLightColor);
    const keyD = new THREE.Vector3(...preset.keyLightPosition).normalize();

    tl.to(u["uWaveHeight"]!, { value: preset.oceanWaveHeight, duration: durationSec }, 0);
    tl.to(u["uChoppiness"]!, { value: preset.oceanChoppiness, duration: durationSec }, 0);
    tl.to(u["uSpeed"]!, { value: preset.oceanSpeed, duration: durationSec }, 0);
    tl.to(u["uBloodMix"]!, { value: preset.oceanBloodMix, duration: durationSec }, 0);
    tl.to(u["uDeepColor"]!.value, { r: deep.r, g: deep.g, b: deep.b, duration: durationSec }, 0);
    tl.to(
      u["uShallowColor"]!.value,
      { r: shallow.r, g: shallow.g, b: shallow.b, duration: durationSec },
      0,
    );
    tl.to(u["uFoamColor"]!.value, { r: foam.r, g: foam.g, b: foam.b, duration: durationSec }, 0);
    tl.to(u["uSkyHorizon"]!.value, { r: skyH.r, g: skyH.g, b: skyH.b, duration: durationSec }, 0);
    tl.to(u["uKeyColor"]!.value, { r: keyC.r, g: keyC.g, b: keyC.b, duration: durationSec }, 0);
    tl.to(u["uKeyDir"]!.value, { x: keyD.x, y: keyD.y, z: keyD.z, duration: durationSec }, 0);
  }

  update(elapsedSec: number): void {
    const uTime = this.material.uniforms["uTime"];
    if (uTime) uTime.value = elapsedSec;
  }

  setShipMotion(position: THREE.Vector3, wake: number): void {
    const ship = this.material.uniforms["uShipPosition"];
    const wakeUniform = this.material.uniforms["uWake"];
    if (ship) (ship.value as THREE.Vector3).copy(position);
    if (wakeUniform) wakeUniform.value = wake;
  }

  setDock(active: boolean, flood = 0): void {
    const dock = this.material.uniforms["uDockMode"], water = this.material.uniforms["uFlood"];
    if (dock) dock.value = active ? 1 : 0;
    if (water) water.value = flood;
  }

  getBloodMix(): number {
    return Number((this.material.uniforms["uBloodMix"]?.value ?? 0).toFixed(3));
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}