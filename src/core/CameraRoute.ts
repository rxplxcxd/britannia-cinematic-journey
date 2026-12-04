import * as THREE from "three";
import type {CameraPose} from "./types";
import {travelDuration,travelProgress} from "../cinematic/cameraTravelRules";

/** Immutable, distance-parameterized choreography sampled by the global director only. */
export class CameraRoute {
  readonly curve:THREE.CatmullRomCurve3;
  readonly length:number;
  readonly duration:number;
  private nodes:CameraPose[];
  private rotations:THREE.Quaternion[];
  constructor(entry:CameraPose,rotation:THREE.Quaternion,destinations:CameraPose[],requested:number,interior:boolean){
    this.nodes=[entry,...destinations];
    if(this.nodes.length<2)this.nodes.push(entry);
    // Small tangents inside narrow passages prevent long adjacent legs bowing into cabin walls.
    this.curve=new THREE.CatmullRomCurve3(this.nodes.map(n=>new THREE.Vector3(...n.position)),false,interior?"catmullrom":"centripetal",interior?.06:.5);
    this.curve.arcLengthDivisions=500;this.length=this.curve.getLength();
    this.duration=travelDuration(this.length,requested,interior);
    this.rotations=this.nodes.map((node,i)=>i===0?rotation.clone():new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...node.position),new THREE.Vector3(...node.lookAt),new THREE.Vector3(0,1,0))));
  }
  sample(progress:number){
    const u=travelProgress(progress),t=this.length<1e-6?u:this.curve.getUtoTmapping(u,0);
    const index=Math.min(this.nodes.length-2,Math.floor(t*(this.nodes.length-1)));
    const a=this.nodes[index]??this.nodes[0],b=this.nodes[index+1]??a;
    if(!a||!b)throw new Error("Camera route has no entry");
    const f=t*(this.nodes.length-1)-index;
    const q=(this.rotations[index]??new THREE.Quaternion()).clone().slerp(this.rotations[index+1]??new THREE.Quaternion(),f);
    const position=this.curve.getPoint(t);
    const lookAt=position.clone().add(new THREE.Vector3(0,0,-1).applyQuaternion(q).multiplyScalar(Math.max(1,new THREE.Vector3(...b.position).distanceTo(new THREE.Vector3(...b.lookAt)))));
    return {pose:{position:position.toArray() as [number,number,number],lookAt:lookAt.toArray() as [number,number,number],fov:a.fov+(b.fov-a.fov)*f,swayAmount:0},rotation:q};
  }
}