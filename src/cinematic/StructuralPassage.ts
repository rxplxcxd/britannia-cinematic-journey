import * as THREE from "three";
import type {CameraRoute} from "../core/CameraRoute";
import {passageRadius} from "./cameraTravelRules";
import {surfaceColor} from "./palette";

/** Model-triangle obstruction audit; reversible local irises, never whole-ship invisibility. */
export class StructuralPassage {
  private meshes:{mesh:THREE.Mesh;original:THREE.Material|THREE.Material[];owned:THREE.Material[];box:THREE.Box3}[]=[];
  private crossings:{point:THREE.Vector3;distance:number;part:string}[]=[];
  private openings={value:Array.from({length:4},()=>new THREE.Vector4(0,0,0,0))};
  private rim={value:surfaceColor("brass")};
  private route:CameraRoute|null=null;
  private ray=new THREE.Raycaster();
  constructor(root:THREE.Object3D){
    root.updateWorldMatrix(true,true);
    root.traverse(obj=>{
      if(!(obj instanceof THREE.Mesh)||! /^(Hull_Block|House_|Partitions_|Ceiling_|Deck_|Floor_|CrewMess_Lining|Sliding_Screens)/.test(obj.name))return;
      const original=obj.material;
      const owned=(Array.isArray(original)?original:[original]).map(source=>{
        const mat=source.clone(),prior=source.onBeforeCompile.bind(mat),key=source.customProgramCacheKey();
        mat.side=THREE.DoubleSide;
        mat.onBeforeCompile=(shader:Parameters<THREE.Material["onBeforeCompile"]>[0],renderer:THREE.WebGLRenderer)=>{
          prior(shader,renderer);
          shader.uniforms['uPassages']=this.openings;shader.uniforms['uPassageRim']=this.rim;
          shader.vertexShader="varying vec3 vPassageWorld;\n"+shader.vertexShader;
          shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','vPassageWorld = (modelMatrix * vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
          shader.fragmentShader="varying vec3 vPassageWorld; uniform vec4 uPassages[4]; uniform vec3 uPassageRim;\n"+shader.fragmentShader;
          shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
            float passageEdge = 1.0;
            for(int i=0;i<4;i++) { if(uPassages[i].w>0.001){
              float edge = distance(vPassageWorld,uPassages[i].xyz)-uPassages[i].w;
              if(edge<0.0) discard;
              passageEdge=min(passageEdge,smoothstep(0.0,0.07,edge));
            }}
          `).replace('#include <opaque_fragment>','outgoingLight = mix(uPassageRim * 0.6, outgoingLight, passageEdge);\n#include <opaque_fragment>');
        };
        mat.customProgramCacheKey=()=>key+"/structural-iris-v1";
        return mat;
      });
      obj.material=Array.isArray(original)?owned:owned[0]??original;
      this.meshes.push({mesh:obj,original,owned,box:new THREE.Box3().setFromObject(obj)});
    });
  }
  prepare(route:CameraRoute|null){
    this.route=route;this.crossings=[];this.openings.value.forEach(v=>v.w=0);
    if(!route)return;
    for(const item of this.meshes){item.mesh.updateWorldMatrix(true,false);item.box.setFromObject(item.mesh);}
    const segments=Math.max(2,Math.ceil(route.length/1.2));
    for(let i=0;i<segments;i++){
      const a=route.curve.getPointAt(i/segments),b=route.curve.getPointAt((i+1)/segments);
      const delta=b.clone().sub(a),length=delta.length();if(length<1e-6)continue;
      this.ray.set(a,delta.normalize());this.ray.near=0;this.ray.far=length;
      for(const item of this.meshes){
        if(!this.ray.ray.intersectsBox(item.box))continue;
        for(const hit of this.ray.intersectObject(item.mesh,false)){
          const distance=route.length*i/segments+hit.distance;
          if(this.crossings.some(c=>Math.abs(c.distance-distance)<1.4))continue;
          this.crossings.push({point:hit.point.clone(),distance,part:item.mesh.name});
        }
      }
    }
    this.crossings.sort((a,b)=>a.distance-b.distance);
  }
  sample(progress:number,settled=false){
    if(settled){this.openings.value.forEach(v=>v.w=0);return;}
    const distance=(this.route?.length??0)*Math.max(0,Math.min(1,progress));
    // Caller supplies spatial route progress, not raw cue time.
    const active=this.crossings.filter(c=>Math.abs(c.distance-distance)<4).sort((a,b)=>Math.abs(a.distance-distance)-Math.abs(b.distance-distance)).slice(0,4);
    this.openings.value.forEach((v,i)=>{const c=active[i];if(c)v.set(c.point.x,c.point.y,c.point.z,passageRadius(c.distance-distance));else v.w=0;});
  }
  getState(){return {crossings:this.crossings.map(c=>({part:c.part,distance:Number(c.distance.toFixed(2)),point:c.point.toArray()})),active:this.openings.value.filter(v=>v.w>0).length,policy:"local structural iris on the same camera"};}
  dispose(){this.meshes.forEach(m=>{m.mesh.material=m.original;m.owned.forEach(mat=>mat.dispose());});this.meshes=[];}
}