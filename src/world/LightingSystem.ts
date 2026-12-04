import * as THREE from "three";
import gsap from "gsap";
import type { AtmospherePreset, QualityConfig } from "../core/types";
import type { AtmosphereTargets } from "../core/TransitionManager";

export class LightingSystem implements AtmosphereTargets {
  readonly group = new THREE.Group();
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly warmDeckFill: THREE.PointLight;
  private readonly renderer: THREE.WebGLRenderer;

  constructor(
    renderer: THREE.WebGLRenderer,
    initialPreset: AtmospherePreset,
    quality: QualityConfig,
  ) {
    this.renderer = renderer;
    this.group.name = "BRITANNIA_LIGHTING";

    this.keyLight = new THREE.DirectionalLight(
      initialPreset.keyLightColor,
      initialPreset.keyLightIntensity,
    );
    this.keyLight.position.set(...initialPreset.keyLightPosition);
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 280;
    this.keyLight.shadow.camera.left = -85;
    this.keyLight.shadow.camera.right = 85;
    this.keyLight.shadow.camera.top = 65;
    this.keyLight.shadow.camera.bottom = -45;
    this.keyLight.shadow.bias = -0.0005;
    this.group.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight(
      initialPreset.hemiSkyColor,
      initialPreset.hemiGroundColor,
      initialPreset.hemiIntensity,
    );
    this.group.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(
      initialPreset.rimLightColor,
      initialPreset.rimLightIntensity,
    );
    this.rimLight.position.set(-90, 32, -85);
    this.group.add(this.rimLight);

    this.warmDeckFill = new THREE.PointLight("#ffd69c", 16, 48, 1.5);
    this.warmDeckFill.position.set(-14, 11, 4);
    this.group.add(this.warmDeckFill);

    this.setQuality(quality);
    this.renderer.toneMappingExposure = initialPreset.exposure;
  }

  setQuality(quality: QualityConfig): void {
    this.keyLight.castShadow = quality.shadows;
    this.keyLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    if (this.keyLight.shadow.map) {
      this.keyLight.shadow.map.dispose();
      this.keyLight.shadow.map = null;
    }
  }

  transitionAtmosphere(
    tl: gsap.core.Timeline,
    preset: AtmospherePreset,
    durationSec: number,
  ): void {
    const keyC = new THREE.Color(preset.keyLightColor);
    const hemiSky = new THREE.Color(preset.hemiSkyColor);
    const hemiGnd = new THREE.Color(preset.hemiGroundColor);
    const rimC = new THREE.Color(preset.rimLightColor);

    tl.to(this.keyLight.color, { r: keyC.r, g: keyC.g, b: keyC.b, duration: durationSec }, 0);
    tl.to(this.keyLight, { intensity: preset.keyLightIntensity, duration: durationSec }, 0);
    tl.to(
      this.keyLight.position,
      {
        x: preset.keyLightPosition[0],
        y: preset.keyLightPosition[1],
        z: preset.keyLightPosition[2],
        duration: durationSec,
      },
      0,
    );

    tl.to(
      this.hemiLight.color,
      { r: hemiSky.r, g: hemiSky.g, b: hemiSky.b, duration: durationSec },
      0,
    );
    tl.to(
      this.hemiLight.groundColor,
      { r: hemiGnd.r, g: hemiGnd.g, b: hemiGnd.b, duration: durationSec },
      0,
    );
    tl.to(this.hemiLight, { intensity: preset.hemiIntensity, duration: durationSec }, 0);

    tl.to(this.rimLight.color, { r: rimC.r, g: rimC.g, b: rimC.b, duration: durationSec }, 0);
    tl.to(this.rimLight, { intensity: preset.rimLightIntensity, duration: durationSec }, 0);
    tl.to(this.renderer, { toneMappingExposure: preset.exposure, duration: durationSec }, 0);
  }

  dispose(): void {
    if (this.keyLight.shadow.map) {
      this.keyLight.shadow.map.dispose();
    }
  }
}