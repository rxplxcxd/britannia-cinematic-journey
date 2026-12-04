import {describe,it,expect} from "vitest";
import * as THREE from "three";
import gsap from "gsap";
import {CameraController} from "../core/CameraController";

describe("persistent global camera",()=>{
  it("inherits actual position and quaternion at each cue, including interruption",()=>{
    const camera=new THREE.PerspectiveCamera(42,1.6,0.1,4000);camera.position.set(78,17,138);
    const director=new CameraController(camera);
    for(let scene=1;scene<=8;scene++) {
      const before=camera.position.clone(),rotation=camera.quaternion.clone(),id=camera.uuid;
      director.beginCue(`S0${scene}`);
      const end={position:[scene*20,12,scene*31] as [number,number,number],lookAt:[0,8,scene*30] as [number,number,number],fov:44};
      director.samplePath(end,0);director.update(0);
      expect(camera.position.distanceTo(before)).toBeLessThan(1e-9);
      expect(camera.quaternion.angleTo(rotation)).toBeLessThan(1e-7);expect(camera.uuid).toBe(id);
      director.samplePath(end,0.14);director.update(0);
    }
  });
  it("ordinary destinations have exact inherited entry and final pose on the shared paused timeline",()=>{
    const camera=new THREE.PerspectiveCamera(42,1.6);camera.position.set(24,12,90);
    const director=new CameraController(camera);director.beginCue("S03-01");
    const before=camera.position.clone();const tl=gsap.timeline({paused:true});
    director.addPoseToTimeline(tl,{position:[12,9,200],lookAt:[0,10,190],fov:50},4);
    expect(camera.position.distanceTo(before)).toBe(0);
    tl.progress(1);director.update(0);
    expect(camera.position.toArray()).toEqual([12,9,200]);tl.kill();
  });
  it("explicit reset is the only operation allowed to teleport to a start pose",()=>{
    const camera=new THREE.PerspectiveCamera(42,1.6);const director=new CameraController(camera);
    director.applyPoseInstant({position:[108,25,158],lookAt:[0,9,4],fov:44});
    expect(camera.position.toArray()).toEqual([108,25,158]);
  });
  it("portal destination samples never overwrite the original cue entry, so seeking back is exact",()=>{
    const camera=new THREE.PerspectiveCamera(32,1.6);const director=new CameraController(camera);
    director.applyPoseInstant({position:[9,3.7,20],lookAt:[7,3.7,20],fov:32});director.beginCue("S02-01");
    const before=camera.position.clone(),rotation=camera.quaternion.clone();
    director.sampleWorldPose({position:[0,10,108],lookAt:[0,10,107],fov:32});director.update(0);
    director.sampleWorldPose({position:[12,-2.8,76],lookAt:[0,-4.4,24],fov:48});director.update(0);
    director.samplePath({position:[8.018,3.7,20],lookAt:[7,3.7,20],fov:32},0);director.update(0);
    expect(camera.position.distanceTo(before)).toBeLessThan(1e-9);expect(camera.quaternion.angleTo(rotation)).toBeLessThan(1e-7);
    expect(camera.near).toBe(.004);
  });
});