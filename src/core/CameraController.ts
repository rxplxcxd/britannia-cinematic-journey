import * as THREE from "three";
import type gsap from "gsap";
import type { CameraPose } from "./types";
import { smooth } from "../cinematic/signatureRules";
import {CameraRoute} from "./CameraRoute";

/** The only writer of the persistent active camera. Cue producers supply paths, never own cameras. */
export class CameraController {
  private basePosition=new THREE.Vector3();
  private baseLookAt=new THREE.Vector3();
  private orientation=new THREE.Quaternion();
  private logicalFov=44;
  private swayAmount=0;
  private entry:CameraPose;
  private entryQuaternion=new THREE.Quaternion();
  private priorQuaternion=new THREE.Quaternion();
  private targetQuaternion=new THREE.Quaternion();
  private lookMatrix=new THREE.Matrix4();
  private up=new THREE.Vector3(0,1,0);
  private pathKey="initial";
  private entryCount=0;

  constructor(private camera:THREE.PerspectiveCamera) {
    // The aperture must cover the frame before the near plane cuts away its glass.
    this.camera.near=0.004;
    this.entry={position:camera.position.toArray() as [number,number,number],lookAt:[0,9,4],fov:camera.fov,swayAmount:0};
    this.applyPoseInstant(this.entry);
  }

  private responsiveFov(fov:number) {return Math.min(110,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(fov)/2)*Math.max(1,1.25/this.camera.aspect))));}

  applyPoseInstant(pose:CameraPose) {
    this.basePosition.set(...pose.position);this.baseLookAt.set(...pose.lookAt);this.logicalFov=pose.fov;this.swayAmount=pose.swayAmount??0;
    this.lookMatrix.lookAt(this.basePosition,this.baseLookAt,this.up);this.orientation.setFromRotationMatrix(this.lookMatrix);
    this.camera.position.copy(this.basePosition);this.camera.quaternion.copy(this.orientation);
    this.camera.fov=this.responsiveFov(this.logicalFov);this.camera.updateProjectionMatrix();
  }

  /** Capture the actual displayed camera, including any ambient sway, once per cue. */
  beginCue(key:string) {
    const direction=new THREE.Vector3();this.camera.getWorldDirection(direction);
    const distance=Math.max(1,this.basePosition.distanceTo(this.baseLookAt));
    const look=this.camera.position.clone().addScaledVector(direction,distance);
    this.entry={position:this.camera.position.toArray() as [number,number,number],lookAt:look.toArray() as [number,number,number],fov:this.logicalFov,swayAmount:this.swayAmount};
    this.entryQuaternion.copy(this.camera.quaternion);this.pathKey=key;this.entryCount++;
    this.basePosition.copy(this.camera.position);this.baseLookAt.copy(look);this.orientation.copy(this.entryQuaternion);
  }

  /** Smooth cubic lead-in from actual entry to scene-authored spline; exact position/quaternion at p=0. */
  samplePath(destination:CameraPose,progress:number,instant=false,bridgeUntil=0.2) {
    if(instant){this.applyPoseInstant(destination);return;}
    const blend=smooth(progress/bridgeUntil);
    const start=new THREE.Vector3(...this.entry.position),end=new THREE.Vector3(...destination.position);
    this.basePosition.copy(start).lerp(end,blend);
    this.baseLookAt.set(...this.entry.lookAt).lerp(new THREE.Vector3(...destination.lookAt),blend);
    this.logicalFov=this.entry.fov+(destination.fov-this.entry.fov)*blend;
    this.swayAmount=(this.entry.swayAmount??0)+((destination.swayAmount??0)-(this.entry.swayAmount??0))*blend;
    this.lookMatrix.lookAt(this.basePosition,this.baseLookAt,this.up);this.targetQuaternion.setFromRotationMatrix(this.lookMatrix);
    this.orientation.copy(this.entryQuaternion).slerp(this.targetQuaternion,blend);
    this.camera.position.copy(this.basePosition);this.camera.quaternion.copy(this.orientation);
    this.camera.fov=this.responsiveFov(this.logicalFov);this.camera.updateProjectionMatrix();
  }

  /** Portal is a rigid coordinate mapping of the same camera, not a new camera entry. */
  rebaseEntry(position:[number,number,number],lookAt:[number,number,number]) {
    this.entry={...this.entry,position,lookAt};
    this.lookMatrix.lookAt(new THREE.Vector3(...position),new THREE.Vector3(...lookAt),this.up);this.entryQuaternion.setFromRotationMatrix(this.lookMatrix);
  }

  /** A spatial portal maps an already sampled world pose; never recapture or mutate cue entry on seek. */
  sampleWorldPose(pose:CameraPose) {
    this.basePosition.set(...pose.position);this.baseLookAt.set(...pose.lookAt);
    this.logicalFov=pose.fov;this.swayAmount=pose.swayAmount??0;
    this.lookMatrix.lookAt(this.basePosition,this.baseLookAt,this.up);
    this.orientation.setFromRotationMatrix(this.lookMatrix);
  }

  getPose():CameraPose{return {position:this.basePosition.toArray() as [number,number,number],lookAt:this.baseLookAt.toArray() as [number,number,number],fov:this.logicalFov,swayAmount:this.swayAmount};}

  createRoute(destinations:CameraPose[],duration:number,interior:boolean){return new CameraRoute(this.entry,this.entryQuaternion,destinations,duration,interior);}
  sampleRoute(route:CameraRoute,progress:number){
    const sample=route.sample(progress);this.sampleWorldPose(sample.pose);
    this.orientation.copy(sample.rotation);
  }

  addPoseToTimeline(tl:gsap.core.Timeline,pose:CameraPose,durationSec:number,ease="power2.inOut",positionLabel:gsap.Position=0) {
    const source=this.entry;
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(...source.position),new THREE.Vector3(...source.position).lerp(new THREE.Vector3(...pose.position),0.33),new THREE.Vector3(...source.position).lerp(new THREE.Vector3(...pose.position),0.66),new THREE.Vector3(...pose.position));
    const state={progress:0};
    tl.to(state,{progress:1,duration:durationSec,ease,onUpdate:()=>{
      const p=state.progress,pos=curve.getPoint(p),target=new THREE.Vector3(...source.lookAt).lerp(new THREE.Vector3(...pose.lookAt),p);
      this.samplePath({position:pos.toArray() as [number,number,number],lookAt:target.toArray() as [number,number,number],fov:source.fov+(pose.fov-source.fov)*p,swayAmount:0},p,false,0.001);
    }},positionLabel);
  }

  addWaypointsToTimeline(tl:gsap.core.Timeline,waypoints:CameraPose[],duration:number) {
    const nodes=[this.entry,...waypoints];
    const curve=new THREE.CatmullRomCurve3(nodes.map(p=>new THREE.Vector3(...p.position)),false,"centripetal",0.5);
    const state={p:0};
    tl.to(state,{p:1,duration,ease:"sine.inOut",onUpdate:()=>{
      const pos=curve.getPoint(state.p),index=Math.min(nodes.length-2,Math.floor(state.p*(nodes.length-1)));
      const a=nodes[index],b=nodes[index+1];if(!a||!b)return;
      const u=smooth(state.p*(nodes.length-1)-index);
      const look=new THREE.Vector3(...a.lookAt).lerp(new THREE.Vector3(...b.lookAt),u);
      this.samplePath({position:pos.toArray() as [number,number,number],lookAt:look.toArray() as [number,number,number],fov:a.fov+(b.fov-a.fov)*u,swayAmount:0},state.p,false,0.04);
    }},0);
  }

  update(time:number) {
    this.priorQuaternion.copy(this.camera.quaternion);
    const s=this.swayAmount;
    this.camera.position.copy(this.basePosition).add(new THREE.Vector3(Math.sin(time*0.41)*0.55*s,Math.cos(time*0.63)*0.34*s,Math.sin(time*0.29+1.1)*0.35*s));
    this.camera.quaternion.copy(this.orientation);
    const fov=this.responsiveFov(this.logicalFov);
    if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}
  }

  getState(){return {position:this.camera.position.toArray().map(n=>Number(n.toFixed(4))),lookAt:this.baseLookAt.toArray().map(n=>Number(n.toFixed(4))),quaternion:this.camera.quaternion.toArray(),fov:Number(this.camera.fov.toFixed(2)),cameraId:this.camera.uuid,pathKey:this.pathKey,entryCount:this.entryCount,entry:this.entry,rotationStep:this.priorQuaternion.angleTo(this.camera.quaternion)};}
  dispose() {}
}