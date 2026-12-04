import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { grainTexture, surfaceColor, surfaceCss } from "./palette";

/** An original, historically inspired working drydock, not a claim of archival reconstruction. */
export class Shipyard {
  readonly group = new THREE.Group();
  readonly portalWorld = new THREE.Scene();
  readonly gates: THREE.Group[] = [];
  readonly trolley = new THREE.Group();
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];
  private batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private hook: THREE.Group;
  private gateOpen = 0;

  constructor() {
    this.group.name = "CLYDEBANK_INSPIRED_DRYDOCK";
    this.portalWorld.background = surfaceColor("sky");
    this.portalWorld.fog = new THREE.FogExp2(surfaceColor("sky"), 0.0028);
    const concrete = this.material("concrete", "concrete", 10, 30);
    const brick = this.material("brick", "brick", 5, 3);
    const steel = this.material("steel");
    const timber = this.material("timber", "timber", 2, 8);
    const dark = this.material("shadow");
    const lamp = new THREE.MeshStandardMaterial({color: surfaceColor("lamp"), emissive: surfaceColor("lamp"), emissiveIntensity: 1.2}); this.materials.push(lamp);
    // 126-m hull sits over the slipway floor; high quays flank, rather than occlude, the model.
    this.box([34, 0.7, 168], [0, -5.6, 0], concrete);
    for (const side of [-1, 1]) {
      this.box([50, 10, 200], [side * 42, -0.8, -8], concrete);
      this.box([1.2, 9.2, 168], [side * 17.8, -0.6, 0], concrete);
      this.box([1.6, 0.4, 180], [side * 18, 4.1, -5], steel);
      for (let z = -80; z <= 76; z += 12) {
        this.box([0.9, 0.25, 6], [side * 11.8, -5.12, z], timber);
        this.box([1.2, 0.8, 1.2], [side * 20, 4.7, z], steel);
        for (let y = -4; y < 4; y += 0.8) this.box([0.65, 0.08, 0.3], [side * 17.1, y, z + 4], steel);
      }
      // Working galleries with brick foundations, corrugated roof and repeated windows.
      this.box([24, 13, 116], [side * 46, 10.5, -18], brick);
      this.box([25.5, 0.8, 120], [side * 46, 17.5, -18], steel);
      for (let z = -72; z <= 38; z += 7) {
        this.box([0.1, 3.5, 4.5], [side * 33.85, 12, z], dark);
        for (let y = 10.5; y < 14.6; y += 1.1) this.box([0.16, 0.1, 4.5], [side * 33.7, y, z], steel);
        this.box([0.2, 3.5, 0.1], [side * 33.7, 12, z], steel);
      }
      // A gantry assembled from visibly connected structural members.
      for (let z = -58; z <= 48; z += 53) {
        for (const x of [side * 24, side * 27]) this.box([0.6, 42, 0.6], [x, 25, z], steel);
        for (let y = 6; y < 45; y += 6) {
          this.beam([side * 24, y, z], [side * 27, y + 6, z], 0.24, steel);
          this.beam([side * 27, y, z], [side * 24, y + 6, z], 0.24, steel);
        }
        this.box([54, 1.2, 1.2], [0, 46, z], steel);
        this.box([54, 0.6, 0.6], [0, 48.4, z], steel);
        for (let x = -24; x < 24; x += 6) this.beam([x, 46, z], [x + 6, 48.4, z], 0.3, steel);
        this.box([2, 0.25, 2], [side * 22, 28, z], lamp);
      }
      // Distant industrial context, in the same 3D world rather than a flat backdrop.
      this.box([26, 11, 80], [side * 94, 5, -46], brick);
      this.box([28, 0.7, 82], [side * 94, 11, -46], steel);
      this.box([3.4, 32, 3.4], [side * 88, 20, -102], brick);
    }
    for (let z = -65; z <= 60; z += 7) this.box([0.6, 0.25, 2.5], [0, -5.12, z], timber);
    // Rails along the floor tell the audience how the launch path is connected to the sea.
    for (const x of [-5, 5]) this.box([0.18, 0.12, 174], [x, -5.12, 0], steel);
    this.flushBatches();

    for (const side of [-1, 1]) {
      const gate = new THREE.Group(); gate.position.set(side * 17, 0, 86);
      const leaf = new THREE.Mesh(this.own(new THREE.BoxGeometry(17, 8.2, 0.9)), steel);
      leaf.position.set(-side * 8.5, 0, 0); leaf.castShadow = leaf.receiveShadow = true; gate.add(leaf);
      for (let y = -3; y <= 3; y += 1.5) {
        const beam = new THREE.Mesh(this.own(new THREE.BoxGeometry(16.5, 0.24, 0.32)), dark);
        beam.position.set(-side * 8.5, y, -0.6); gate.add(beam);
      }
      this.gates.push(gate); this.group.add(gate);
    }
    const carriage = new THREE.Mesh(this.own(new THREE.BoxGeometry(5, 2.2, 4)), steel); this.trolley.add(carriage);
    this.hook = new THREE.Group();
    const cable = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.075, 0.075, 16, 6)), dark); cable.position.y = -8;
    const hook = new THREE.Mesh(this.own(new THREE.TorusGeometry(0.6, 0.16, 6, 12, Math.PI * 1.6)), steel); hook.position.y = -16;
    this.hook.add(cable, hook); this.trolley.add(this.hook); this.group.add(this.trolley);
    this.trolley.position.set(0, 46, -58);

    const labelCanvas = document.createElement("canvas"); labelCanvas.width = 1024; labelCanvas.height = 256;
    const context = labelCanvas.getContext("2d");
    if (context) {
      context.fillStyle = surfaceCss("shadow"); context.fillRect(0, 0, 1024, 256);
      context.fillStyle = surfaceCss("lamp");context.font = "54px Georgia";context.textAlign = "center";context.fillText("CLYDEBANK",512,110);
      context.font = "23px monospace";context.fillText("THE BIRTH OF BRITANNIA",512,165);
    }
    const signTexture = new THREE.CanvasTexture(labelCanvas); signTexture.colorSpace = THREE.SRGBColorSpace;this.textures.push(signTexture);
    const signMat = new THREE.MeshStandardMaterial({map:signTexture,roughness:0.8}); this.materials.push(signMat);
    const sign = new THREE.Mesh(this.own(new THREE.PlaneGeometry(19,4.75)),signMat);sign.position.set(0,12,-85); this.group.add(sign);
    const hemi = new THREE.HemisphereLight(surfaceColor("sky"), surfaceColor("concrete"), 1.45);
    const sun = new THREE.DirectionalLight(surfaceColor("lamp"), 3.4); sun.position.set(-54, 85, 42);
    const fill = new THREE.DirectionalLight(surfaceColor("ink"), 0.8);fill.position.set(70,24,-45);
    this.group.add(hemi, sun, fill);
    this.portalWorld.add(this.group);
  }

  private own<T extends THREE.BufferGeometry>(geometry: T): T {this.geometries.push(geometry);return geometry;}
  private material(role: Parameters<typeof surfaceColor>[0], textureKind?: Parameters<typeof grainTexture>[1], rx=1, ry=1) {
    const texture = textureKind ? grainTexture(role, textureKind) : null;
    if (texture) {texture.repeat.set(rx, ry);this.textures.push(texture);}
    const mat = new THREE.MeshStandardMaterial({color: texture ? new THREE.Color(1,1,1) : surfaceColor(role), roughness: role === "steel" ? 0.5 : 0.9, metalness: role === "steel" ? 0.65 : 0, ...(texture ? {map: texture} : {})});
    this.materials.push(mat);return mat;
  }
  private box(size: [number,number,number], position: [number,number,number], material: THREE.Material) {
    const geometry = new THREE.BoxGeometry(...size);geometry.translate(...position);
    const batch = this.batches.get(material) ?? [];batch.push(geometry);this.batches.set(material,batch);
  }
  private beam(a: [number,number,number], b: [number,number,number], width: number, material: THREE.Material) {
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const geometry=new THREE.BoxGeometry(width,start.distanceTo(end),width);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),end.clone().sub(start).normalize()));geometry.translate(...start.add(end).multiplyScalar(0.5).toArray());
    const batch=this.batches.get(material)??[];batch.push(geometry);this.batches.set(material,batch);
  }
  private flushBatches() {
    for (const [material, geometries] of this.batches) {
      const merged=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());
      if (merged) {const mesh=new THREE.Mesh(this.own(merged),material);mesh.castShadow=mesh.receiveShadow=true;this.group.add(mesh);}
    }
    this.batches.clear();
  }
  setGate(progress: number) {this.gateOpen=progress;this.gates.forEach((gate,i)=>{gate.rotation.y=(i===0?-1:1)*progress*Math.PI*0.52;});}
  update(time: number, assembly: number) {
    this.trolley.position.x=Math.sin(time*0.12)*9;
    this.hook.rotation.z=Math.sin(time*0.38)*0.018;
    this.hook.scale.y=1+Math.sin(assembly*Math.PI)*0.18;
  }
  getState() {return {gateOpen:this.gateOpen};}
  dispose() {this.group.removeFromParent();this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
}