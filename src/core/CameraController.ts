import * as THREE from "three";
import gsap from "gsap";
import type { CameraPose } from "./types";

export class CameraController {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly basePosition = new THREE.Vector3(78, 17, 138);
  private readonly baseLookAt = new THREE.Vector3(0, 6, 8);
  private readonly currentLookAt = new THREE.Vector3(0, 6, 8);
  private swayAmount = 0.65;
  private activeTweens: gsap.core.Tween[] = [];

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.applyPoseInstant({
      position: [78, 17, 138],
      lookAt: [0, 6, 8],
      fov: 42,
      swayAmount: 0.65,
    });
  }

  applyPoseInstant(pose: CameraPose): void {
    this.killTweens();
    this.basePosition.set(pose.position[0], pose.position[1], pose.position[2]);
    this.baseLookAt.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
    this.swayAmount = pose.swayAmount ?? 0.45;
    this.camera.fov = this.responsiveFov(pose.fov);
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.basePosition);
    this.camera.lookAt(this.baseLookAt);
  }

  private responsiveFov(fov: number): number {
    return Math.min(110, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * Math.max(1, 1.25 / this.camera.aspect))));
  }

  getPose(): CameraPose {
    return {position: [this.basePosition.x, this.basePosition.y, this.basePosition.z], lookAt: [this.baseLookAt.x, this.baseLookAt.y, this.baseLookAt.z], fov: this.camera.fov, swayAmount: this.swayAmount};
  }

  addPoseToTimeline(
    tl: gsap.core.Timeline,
    pose: CameraPose,
    durationSec: number,
    ease = "power2.inOut",
    positionLabel: gsap.Position = 0,
  ): void {
    const targetSway = pose.swayAmount ?? 0.45;
    const swayProxy = { value: this.swayAmount };
    const fovProxy = { value: this.camera.fov };

    tl.to(
      this.basePosition,
      {
        x: pose.position[0],
        y: pose.position[1],
        z: pose.position[2],
        duration: durationSec,
        ease,
      },
      positionLabel,
    );
    tl.to(
      this.baseLookAt,
      {
        x: pose.lookAt[0],
        y: pose.lookAt[1],
        z: pose.lookAt[2],
        duration: durationSec,
        ease,
      },
      positionLabel,
    );
    tl.to(
      fovProxy,
      {
        value: this.responsiveFov(pose.fov),
        duration: durationSec,
        ease,
        onUpdate: () => {
          this.camera.fov = fovProxy.value;
          this.camera.updateProjectionMatrix();
        },
      },
      positionLabel,
    );
    tl.to(
      swayProxy,
      {
        value: targetSway,
        duration: durationSec,
        ease: "sine.inOut",
        onUpdate: () => {
          this.swayAmount = swayProxy.value;
        },
      },
      positionLabel,
    );
  }

  update(elapsedSec: number): void {
    const s = this.swayAmount;
    const swayX = Math.sin(elapsedSec * 0.41) * 0.55 * s;
    const swayY = Math.cos(elapsedSec * 0.63) * 0.34 * s;
    const swayZ = Math.sin(elapsedSec * 0.29 + 1.1) * 0.35 * s;

    this.camera.position.set(
      this.basePosition.x + swayX,
      Math.max(1.2, this.basePosition.y + swayY),
      this.basePosition.z + swayZ,
    );
    this.currentLookAt.set(
      this.baseLookAt.x + swayX * 0.12,
      this.baseLookAt.y + swayY * 0.14,
      this.baseLookAt.z,
    );
    this.camera.lookAt(this.currentLookAt);
  }

  getState(): { position: number[]; lookAt: number[]; fov: number } {
    return {
      position: [
        Number(this.camera.position.x.toFixed(2)),
        Number(this.camera.position.y.toFixed(2)),
        Number(this.camera.position.z.toFixed(2)),
      ],
      lookAt: [
        Number(this.baseLookAt.x.toFixed(2)),
        Number(this.baseLookAt.y.toFixed(2)),
        Number(this.baseLookAt.z.toFixed(2)),
      ],
      fov: Number(this.camera.fov.toFixed(1)),
    };
  }

  private killTweens(): void {
    for (const tween of this.activeTweens) {
      tween.kill();
    }
    this.activeTweens = [];
  }

  dispose(): void {
    this.killTweens();
  }
}