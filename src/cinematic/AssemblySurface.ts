import * as THREE from "three";
import { materialWindow, type AssemblyKind } from "./constructionMotion";

type Patch = {material:THREE.MeshStandardMaterial;previous:THREE.MeshStandardMaterial["onBeforeCompile"]; key:THREE.MeshStandardMaterial["customProgramCacheKey"]};
/** Per-island spline/rotation on GPU: one draw per material, not one per plank/railing/window. */
export class AssemblySurface {
  readonly progress={value:1};
  private patches:Patch[]=[];
  constructor(readonly mesh:THREE.Mesh,kind:AssemblyKind,level=0,planks=false) {
    const geometry=mesh.geometry.clone();mesh.geometry=geometry;
    const pos=geometry.getAttribute("position"),index=geometry.index;
    const parent=Array.from({length:pos.count},(_,i)=>i);
    const find=(i:number):number=>{while(parent[i]!==i){const next=parent[i];if(next===undefined)break;const nextNext=parent[next];if(nextNext!==undefined)parent[i]=nextNext;i=next;}return i;};
    const union=(a:number,b:number)=>{const ra=find(a),rb=find(b);parent[ra]=rb;};
    // Weld duplicate seam vertices logically (never alter the source geometry).
    const coordinates=new Map<string,number>();
    for(let i=0;i<pos.count;i++) {
      const key=`${pos.getX(i).toFixed(5)},${pos.getY(i).toFixed(5)},${pos.getZ(i).toFixed(5)}`;
      const prior=coordinates.get(key);if(prior!==undefined)union(i,prior);else coordinates.set(key,i);
    }
    const count=index?.count??pos.count;
    for(let i=0;i<count;i+=3){const a=index?.getX(i)??i,b=index?.getX(i+1)??i+1,c=index?.getX(i+2)??i+2;union(a,b);union(b,c);}
    const islands=new Map<number, {box:THREE.Box3;vertices:number[]}>();
    for(let i=0;i<pos.count;i++) {
      const id=find(i);let island=islands.get(id);
      if(!island){island={box:new THREE.Box3(),vertices:[]};islands.set(id,island);}
      island.box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos,i));island.vertices.push(i);
    }
    const pivots=new Float32Array(pos.count*3),windows=new Float32Array(pos.count*2),kinds=new Float32Array(pos.count),seeds=new Float32Array(pos.count);
    let order=0;
    for(const island of islands.values()) {
      const pivot=island.box.getCenter(new THREE.Vector3()),size=island.box.getSize(new THREE.Vector3());
      const localKind=kind==="rail"&&size.y>Math.max(size.x,size.z)*1.7?"support":kind;
      const spread=(pivot.z+63)/126;
      const window=materialWindow(localKind,spread,level);
      const code=localKind==="wood"?1:localKind==="support"?2:localKind==="rail"?3:localKind==="frame"?4:localKind==="glass"?5:0;
      for(const i of island.vertices){pivots.set(pivot.toArray(),i*3);windows.set(window,i*2);kinds[i]=code;seeds[i]=(order*0.61803398875)%1;}
      order++;
    }
    geometry.setAttribute("aAssemblyPivot",new THREE.BufferAttribute(pivots,3));geometry.setAttribute("aAssemblyWindow",new THREE.BufferAttribute(windows,2));
    geometry.setAttribute("aAssemblyKind",new THREE.BufferAttribute(kinds,1));geometry.setAttribute("aAssemblySeed",new THREE.BufferAttribute(seeds,1));
    this.islands=order;
    const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    for(const material of mats) {
      if(!(material instanceof THREE.MeshStandardMaterial))continue;
      const previous=material.onBeforeCompile,key=material.customProgramCacheKey;
      this.patches.push({material,previous,key});
      material.customProgramCacheKey=()=>`britannia-assembly-surface-${planks}`;
      material.onBeforeCompile=shader=>{
        shader.uniforms["uAssemblyProgress"]=this.progress;
        shader.vertexShader=`attribute vec3 aAssemblyPivot;attribute vec2 aAssemblyWindow;attribute float aAssemblyKind;attribute float aAssemblySeed;uniform float uAssemblyProgress;varying float vAssemblyVisible;varying float vAssemblyLock;\n${shader.vertexShader}`;
        const variables=`float raw=clamp((uAssemblyProgress-aAssemblyWindow.x)/(aAssemblyWindow.y-aAssemblyWindow.x),0.0,1.0);float p=raw*raw*(3.0-2.0*raw);float q=1.0-p;float side=aAssemblyPivot.x<0.0?-1.0:1.0;float seed=aAssemblySeed*6.283185;float kind=aAssemblyKind;float ang=(kind==1.0?1.1:kind==4.0?1.7:kind==3.0?0.6:0.35)*q*q*sin(seed+0.7);float cs=cos(ang),sn=sin(ang);mat3 turn=mat3(cs,0.0,-sn,0.0,1.0,0.0,sn,0.0,cs);`;
        shader.vertexShader=shader.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>\n${variables}\nobjectNormal=turn*objectNormal;`);
        shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>\nvec3 offset;\nif(kind==1.0){offset=vec3(side*8.0*q,5.0*q+sin(3.141592*p)*2.5,cos(seed)*7.0*q);}\nelse if(kind==2.0){offset=vec3(side*2.5*q,4.0*q,2.0*q*sin(seed));}\nelse if(kind==3.0){offset=vec3(side*5.0*q,2.0*q+sin(p*3.141592)*1.5,3.0*q*cos(seed));}\nelse {offset=vec3(side*4.0*q,1.2*q+sin(p*3.141592)*1.8,cos(seed)*3.0*q);}\ntransformed=turn*(transformed-aAssemblyPivot)+aAssemblyPivot+offset;vAssemblyVisible=raw>0.001?1.0:0.0;vAssemblyLock=smoothstep(0.72,1.0,raw);`);
        shader.fragmentShader=`varying float vAssemblyVisible;varying float vAssemblyLock;\n${shader.fragmentShader}`;
        shader.fragmentShader=shader.fragmentShader.replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\nif(vAssemblyVisible<0.5)discard;");
        if(!planks)shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=0.55+0.45*vAssemblyLock;");
      };
      material.needsUpdate=true;
    }
    // Generous static bounds for trajectories; prevents arriving components vanishing at camera edges.
    geometry.computeBoundingSphere();if(geometry.boundingSphere)geometry.boundingSphere.radius+=18;
    mesh.frustumCulled=false;
    // Deformed pieces do not cast incorrect undeformed shadows; original settles with shadows restored.
    this.originalShadow=mesh.castShadow;
  }
  readonly islands:number;
  private originalShadow:boolean;
  sample(progress:number){this.progress.value=progress;this.mesh.castShadow=progress>=0.995&&this.originalShadow;}
  dispose(){this.patches.forEach(p=>{p.material.onBeforeCompile=p.previous;p.material.customProgramCacheKey=p.key;p.material.needsUpdate=true;});this.mesh.geometry.dispose();}
}