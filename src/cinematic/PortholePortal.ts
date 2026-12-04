import * as THREE from "three";
import { throughGlass, type Point3 } from "./signatureRules";
import { surfaceColor } from "./palette";
import type { SharedObjects } from "../core/SharedObjects";

/** Live, perspective-correct render through a physical aperture. No image overlay or independent frame loop. */
export class PortholePortal {
  readonly group = new THREE.Group();
  readonly camera = new THREE.PerspectiveCamera(32,1,0.004,1400);
  private target = new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType});
  private material: THREE.ShaderMaterial;
  private geometries: THREE.BufferGeometry[]=[];
  private materials: THREE.Material[]=[];
  private anchor: Point3 = [8.4,4.6,20];
  private side = 1;
  private enabled = false;
  private size = new THREE.Vector2();
  private look = new THREE.Vector3();

  constructor(private shared: SharedObjects, private destination: THREE.Scene) {
    this.group.name="TRUE_3D_PORTHOLE_PORTAL";
    this.material=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,
      uniforms:{uPortal:{value:this.target.texture},uTint:{value:surfaceColor("ink")},uDistortion:{value:0.008},uReflect:{value:surfaceColor("sky")},uGlass:{value:1}},
      vertexShader:`varying vec4 vClip; varying vec2 vUv; void main(){ vUv=uv; vClip=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=vClip; }`,
      fragmentShader:`uniform sampler2D uPortal;uniform vec3 uTint;uniform vec3 uReflect;uniform float uDistortion;uniform float uGlass;varying vec4 vClip;varying vec2 vUv;void main(){vec2 uv=vClip.xy/vClip.w*0.5+0.5;vec2 q=(vUv-0.5)*2.0;float r=dot(q,q);uv+=q*r*uDistortion*uGlass;vec3 col=texture2D(uPortal,clamp(uv,0.001,0.999)).rgb;float rim=smoothstep(0.35,1.0,r);float sheen=pow(max(0.0,1.0-abs(q.x+q.y*0.55-0.4)),24.0);col=mix(col,uReflect,rim*0.13*uGlass)+uTint*sheen*0.045*uGlass;gl_FragColor=vec4(col,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    });
    this.materials.push(this.material);
    const disk=new THREE.Mesh(this.own(new THREE.CircleGeometry(0.274,64)),this.material);
    disk.rotation.y=Math.PI/2;disk.renderOrder=4;this.group.add(disk);
    const brass=new THREE.MeshStandardMaterial({color:surfaceColor("brass"),metalness:0.85,roughness:0.23});this.materials.push(brass);
    const ring=new THREE.Mesh(this.own(new THREE.TorusGeometry(0.294,0.038,12,64)),brass);ring.rotation.y=Math.PI/2;ring.position.x=0.012;this.group.add(ring);
    const recess=new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.306,0.306,0.12,64,1,true)),brass);recess.rotation.z=Math.PI/2;recess.position.x=-0.055;this.group.add(recess);
    for(let i=0;i<8;i++) {
      const bolt=new THREE.Mesh(this.own(new THREE.SphereGeometry(0.018,6,4)),brass);
      bolt.position.set(0.043,Math.cos(i*Math.PI/4)*0.295,Math.sin(i*Math.PI/4)*0.295);this.group.add(bolt);
    }
    this.shared.shipRoot.add(this.group);this.group.visible=false;
    this.refreshAnchor();
  }
  private own<T extends THREE.BufferGeometry>(g:T):T {this.geometries.push(g);return g;}
  refreshAnchor() {
    const anchor=this.shared.anchors.get("ANCHOR_porthole_01");
    if(anchor) {
      this.shared.shipRoot.updateWorldMatrix(true,true);
      const point=this.shared.shipRoot.worldToLocal(anchor.getWorldPosition(new THREE.Vector3()));
      this.side=point.x<0?-1:1;
      this.anchor=[point.x+this.side*0.11,point.y,point.z];
      this.group.position.set(...this.anchor);
      this.group.rotation.y=this.side===1?0:Math.PI;
    }
  }
  getAnchor():Point3 {return [...this.anchor];}
  getSide() {return this.side;}
  setEnabled(value:boolean) {this.enabled=value;this.group.visible=value;}
  render(renderer:THREE.WebGLRenderer, source:THREE.PerspectiveCamera, quality:"high"|"performance", environment:THREE.Texture|null) {
    if(!this.enabled) return;
    renderer.getDrawingBufferSize(this.size);
    const cap=quality==="high"?1024:512;
    const factor=Math.min(1,cap/Math.max(this.size.x,this.size.y));
    const w=Math.max(1,Math.round(this.size.x*factor)),h=Math.max(1,Math.round(this.size.y*factor));
    if(this.target.width!==w||this.target.height!==h) this.target.setSize(w,h);
    this.shared.shipRoot.updateWorldMatrix(true,true);
    const anchorWorld=this.group.getWorldPosition(new THREE.Vector3());
    const worldAnchor:Point3=[anchorWorld.x,anchorWorld.y,anchorWorld.z];
    const position:Point3=[source.position.x,source.position.y,source.position.z];
    const glass=this.material.uniforms["uGlass"];
    if(glass)glass.value=THREE.MathUtils.smoothstep(Math.abs(position[0]-worldAnchor[0]),0.025,0.3);
    this.camera.position.set(...throughGlass(position,worldAnchor,this.side));
    source.getWorldDirection(this.look);
    const target:Point3=[position[0]+this.look.x,position[1]+this.look.y,position[2]+this.look.z];
    this.camera.lookAt(new THREE.Vector3(...throughGlass(target,worldAnchor,this.side)));
    this.camera.fov=source.fov;this.camera.aspect=source.aspect;this.camera.updateProjectionMatrix();
    this.destination.environment=environment;
    const previous=renderer.getRenderTarget(),autoClear=renderer.autoClear;
    const shadowUpdate=renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate=false;
    renderer.autoClear=true;renderer.setRenderTarget(this.target);renderer.clear();renderer.render(this.destination,this.camera);
    renderer.setRenderTarget(previous);renderer.autoClear=autoClear;renderer.shadowMap.autoUpdate=shadowUpdate;
  }
  dispose() {this.group.removeFromParent();this.target.dispose();this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());}
}