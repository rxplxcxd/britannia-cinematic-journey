import * as THREE from "three";
import { cablePoint } from "./constructionMotion";
import { phase, type Point3 } from "./signatureRules";

type Cable={a:Point3;b:Point3;vertices:number[];t:number[];offset:THREE.Vector3[];seed:number};
/** Uses disconnected cable cylinders already present in Blender. No added sails, stays or attachment locations. */
export class FlexibleRigging {
  private geometry:THREE.BufferGeometry;
  private rest:THREE.BufferGeometry;
  private cables:Cable[]=[];
  private position:THREE.BufferAttribute|THREE.InterleavedBufferAttribute;
  private progress=-1;
  constructor(private mesh:THREE.Mesh) {
    this.rest=mesh.geometry;this.geometry=subdivideCableSkin(mesh.geometry);mesh.geometry=this.geometry;
    this.position=this.geometry.getAttribute("position");
    const index=this.geometry.index,parent=Array.from({length:this.position.count},(_,i)=>i);
    const find=(i:number):number=>{const next=parent[i];if(next===undefined||next===i)return i;return parent[i]=find(next);};
    const union=(a:number,b:number)=>{parent[find(a)]=find(b);};
    const count=index?.count??this.position.count;
    for(let i=0;i<count;i+=3){const a=index?.getX(i)??i,b=index?.getX(i+1)??i+1,c=index?.getX(i+2)??i+2;union(a,b);union(b,c);}
    const groups=new Map<number,number[]>();
    for(let i=0;i<this.position.count;i++){const id=find(i),group=groups.get(id)??[];group.push(i);groups.set(id,group);}
    const point=(i:number)=>new THREE.Vector3().fromBufferAttribute(this.position,i);
    for(const vertices of groups.values()) {
      const first=vertices[0];if(first===undefined)continue;
      let a=point(first),b=a.clone(),distance=0;
      for(const i of vertices){const p=point(i),d=p.distanceToSquared(a);if(d>distance){distance=d;b=p;}}
      distance=0;for(const i of vertices){const p=point(i),d=p.distanceToSquared(b);if(d>distance){distance=d;a=p;}}
      const direction=b.clone().sub(a),length=direction.length();if(length<0.2)continue;direction.normalize();
      const center=new THREE.Vector3();vertices.forEach(i=>center.add(point(i)));center.divideScalar(vertices.length);
      let low=Infinity,high=-Infinity;vertices.forEach(i=>{const projection=point(i).sub(center).dot(direction);low=Math.min(low,projection);high=Math.max(high,projection);});
      a=center.clone().addScaledVector(direction,low);b=center.clone().addScaledVector(direction,high);
      const span=b.clone().sub(a),len2=span.lengthSq();
      const t:number[]=[],offset:THREE.Vector3[]=[];
      for(const i of vertices){const p=point(i),u=Math.max(0,Math.min(1,p.clone().sub(a).dot(span)/len2));t.push(u);offset.push(p.sub(a.clone().lerp(b,u)));}
      this.cables.push({a:a.toArray() as Point3,b:b.toArray() as Point3,vertices,t,offset,seed:this.cables.length*1.71});
    }
    mesh.frustumCulled=false;
  }
  sample(progress:number) {
    // The assembly module pass may set visibility again even at an unchanged progress.
    this.mesh.visible=progress>0.87;
    if(progress===this.progress)return;
    this.progress=progress;
    if(progress>=0.995) {
      this.mesh.geometry=this.rest;this.mesh.castShadow=true;return;
    }
    this.mesh.geometry=this.geometry;
    this.mesh.castShadow=progress>=1;
    for(const [order,cable] of this.cables.entries()) {
      const p=phase(progress,0.88+order/Math.max(1,this.cables.length)*0.035,0.965+order/Math.max(1,this.cables.length)*0.03);
      for(let j=0;j<cable.vertices.length;j++) {
        const i=cable.vertices[j],u=cable.t[j],offset=cable.offset[j];if(i===undefined||u===undefined||!offset)continue;
        const point=cablePoint(cable.a,cable.b,u,p,cable.seed);
        this.position.setXYZ(i,point[0]+offset.x,point[1]+offset.y,point[2]+offset.z);
      }
    }
    this.position.needsUpdate=true;
    if(progress>0.87)this.geometry.computeVertexNormals();
  }
  getState(){return {cables:this.cables.length,tight:this.progress>=0.995,sourceEndpoints:true};}
  dispose(){this.mesh.geometry=this.rest;this.geometry.dispose();}
}

/** Add skin rings to the exact original cylinders so the cable can bend between its endpoints. */
function subdivideCableSkin(source:THREE.BufferGeometry):THREE.BufferGeometry {
  const pos=source.getAttribute("position"),normal=source.getAttribute("normal"),index=source.index;
  const coordinates=new Map<string,number>(),positions:number[]=[],normals:number[]=[],indices:number[]=[];
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  const na=new THREE.Vector3(),nb=new THREE.Vector3(),nc=new THREE.Vector3();
  const vertex=(u:number,v:number)=>{
    const point=a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v);
    const n=na.clone().multiplyScalar(1-u-v).addScaledVector(nb,u).addScaledVector(nc,v).normalize();
    const key=point.toArray().map(x=>x.toFixed(5)).join(',');let id=coordinates.get(key);
    if(id===undefined){id=positions.length/3;coordinates.set(key,id);positions.push(...point.toArray());normals.push(...n.toArray());}
    return id;
  };
  const divisions=4,count=index?.count??pos.count;
  for(let i=0;i<count;i+=3) {
    const ia=index?.getX(i)??i,ib=index?.getX(i+1)??i+1,ic=index?.getX(i+2)??i+2;
    a.fromBufferAttribute(pos,ia);b.fromBufferAttribute(pos,ib);c.fromBufferAttribute(pos,ic);
    if(normal){na.fromBufferAttribute(normal,ia);nb.fromBufferAttribute(normal,ib);nc.fromBufferAttribute(normal,ic);}
    for(let u=0;u<divisions;u++)for(let v=0;v<divisions-u;v++){
      indices.push(vertex(u/divisions,v/divisions),vertex((u+1)/divisions,v/divisions),vertex(u/divisions,(v+1)/divisions));
      if(u+v<divisions-1)indices.push(vertex((u+1)/divisions,v/divisions),vertex((u+1)/divisions,(v+1)/divisions),vertex(u/divisions,(v+1)/divisions));
    }
  }
  return new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(positions,3)).setAttribute("normal",new THREE.Float32BufferAttribute(normals,3)).setIndex(indices);
}