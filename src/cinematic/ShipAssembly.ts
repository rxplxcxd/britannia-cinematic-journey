import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BLUEPRINT_FLOOR, constructionState, partWindow, phase } from "./signatureRules";
import { surfaceColor, grainTexture, surfaceCss } from "./palette";
import { AssemblySurface } from "./AssemblySurface";
import { FlexibleRigging } from "./FlexibleRigging";
import { cubic, v3PartWindow } from "./constructionMotion";

type Module = { object: THREE.Object3D; rest: THREE.Vector3; rotation:THREE.Quaternion; pivot:THREE.Vector3; start: number; end: number; offset: THREE.Vector3; materials: {material: THREE.MeshStandardMaterial; color: THREE.Color; metal: number; rough: number; map:THREE.Texture|null}[] };

/** Derives both drawing and assembly plates from the supplied ship, never substitutes a second hull. */
export class ShipAssembly {
  readonly group = new THREE.Group();
  readonly plan = new THREE.Group();
  readonly lines = new THREE.Group();
  readonly steel = new THREE.Group();
  private modules: Module[] = [];
  private originals: {object: THREE.Object3D; visible: boolean}[] = [];
  private ownedGeometries = new Set<THREE.BufferGeometry>();
  private ownedMaterials = new Set<THREE.Material>();
  private textures: THREE.Texture[] = [];
  private wireMaterial: THREE.LineBasicMaterial;
  private drawingMaterial: THREE.MeshStandardMaterial;
  private sparks: THREE.Points;
  private sparkMaterial: THREE.PointsMaterial;
  private progress = 1;
  private steelColor: THREE.Color;
  private seams = new THREE.Group();
  private bolts: THREE.InstancedMesh | null = null;
  private surfaces:AssemblySurface[]=[];
  private cables:FlexibleRigging[]=[];
  private surfaceMeshes=new Set<THREE.Object3D>();
  private woodColor:THREE.Color;
  private woodMap:THREE.CanvasTexture;
  private originalGeometry=new Map<THREE.Mesh,THREE.BufferGeometry>();
  private planks:THREE.Group|null=null;
  private joinLight=new THREE.PointLight();
  private angle=new THREE.Quaternion();
  private point=new THREE.Vector3();

  constructor(private root: THREE.Group, plankAsset?:THREE.Group, blueprint?:number[]) {
    this.steelColor = surfaceColor("steel");
    this.woodColor=surfaceColor("timber");this.woodMap=grainTexture("timber","timber");this.textures.push(this.woodMap);
    this.group.name = "MODEL_DERIVED_CONSTRUCTION";
    this.lines.name = "BLUEPRINT_LINES_RISE";
    this.steel.name = "KEEL_AND_FRAMES";
    this.root.updateWorldMatrix(true, true);
    const inverse = this.root.matrixWorld.clone().invert();
    const source = root.getObjectByName("Britannia") ?? root.children[0];
    this.wireMaterial = new THREE.LineBasicMaterial({color: surfaceColor("ink"), transparent: true, opacity: 0.8});
    this.ownedMaterials.add(this.wireMaterial);
    const hullGeometries: THREE.BufferGeometry[] = [];
    const drawingSegments: number[] = [];

    source?.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const transform = inverse.clone().multiply(object.matrixWorld);
      const geo = object.geometry.clone().applyMatrix4(transform);
      const edges = new THREE.EdgesGeometry(geo, 24);
      const attribute = edges.getAttribute("position");
      for (let i = 0; i < attribute.count; i++) drawingSegments.push(attribute.getX(i), attribute.getY(i), attribute.getZ(i));
      edges.dispose();
      if (object.name.startsWith("Hull") || object.parent?.name === "Hull") {
        hullGeometries.push(geo);
        if(!source?.getObjectByName("GRP_Hull"))this.splitHull(geo, object.material);
        this.originals.push({object,visible:object.visible});
      } else geo.dispose();
    });
    if(source?.getObjectByName("GRP_Hull")) {
      for(const object of source.getObjectByName("GRP_Hull")?.children??[]) {
        if(!object.name.startsWith("Hull_Block"))continue;
        const z=Number(object.userData["bbox_center"]?.[2]??0),delay=Math.abs(z)/63*.17;
        this.modules.push(this.module(object,.24+delay,.48+delay,new THREE.Vector3(Math.sin(z)>0?12:-12,5,Math.sin(z)*9)));
      }
    }
    this.lines.add(new THREE.LineSegments(this.geometry(new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(drawingSegments,3))),this.wireMaterial));
    if (source) {
      let order = 0;
      const parts:THREE.Object3D[]=[];
      const collect=(object:THREE.Object3D)=>{
        if(object.name.startsWith("Hull")||object.name.startsWith("ANCHOR"))return;
        if(object.userData["assembly_group"]&&object.userData["deck_level"]){parts.push(object);return;}
        if(object instanceof THREE.Mesh){parts.push(object);return;}
        object.children.forEach(collect);
      };
      source.children.forEach(collect);
      for (const object of parts) {
        if (object.name.startsWith("ANCHOR")) continue;
        if (object.name === "Hull") {this.originals.push({object, visible: object.visible}); object.visible = false; continue;}
        if (!(object instanceof THREE.Mesh) && !object.children.some(c => c instanceof THREE.Mesh)) continue;
        const [start, end] = object.userData["assembly_group"]?v3PartWindow(object.name,object.userData["assembly_group"],object.userData["deck_level"]):partWindow(object.name, order++);
        const module=this.module(object, start, end, new THREE.Vector3(0, /Mast/.test(object.name) ? 12 : 6, 0));
        this.modules.push(module);
        if(/Rail|Window|Porthole/.test(object.name)) {
          object.traverse(obj=>{
            if(!(obj instanceof THREE.Mesh))return;
            const mat=Array.isArray(obj.material)?obj.material[0]:obj.material;
            const kind=/Rail/.test(object.name)?"rail":mat?.name.includes("Glass")?"glass":"frame";
            const level=object.name.includes("Bridge")?2:object.name.includes("Porthole")?0:1;
            this.originalGeometry.set(obj,obj.geometry);
            this.surfaces.push(new AssemblySurface(obj,kind,level));
          });
          this.surfaceMeshes.add(object);
        }
        if(object.name==="Rigging"||object.name.startsWith("Falls_")) {
          object.traverse(obj=>{if(obj instanceof THREE.Mesh)this.cables.push(new FlexibleRigging(obj));});
          this.surfaceMeshes.add(object);
        }
      }
    }
    this.buildFrames(hullGeometries);
    hullGeometries.forEach(g => g.dispose());
    if(plankAsset) {
      const planks=plankAsset.clone(true);planks.name="BLENDER_DERIVED_TEAK_PLANKS";
      planks.traverse(obj=>{
        if(!(obj instanceof THREE.Mesh))return;
        const original=Array.isArray(obj.material)?obj.material[0]:obj.material;
        const mat=original instanceof THREE.MeshStandardMaterial?original.clone():new THREE.MeshStandardMaterial();
        mat.map=this.woodMap;mat.color.copy(this.woodColor);mat.metalness=0;mat.roughness=0.7;mat.side=THREE.DoubleSide;obj.material=mat;this.ownedMaterials.add(mat);
        const level=obj.name.includes("Shelter")?1:obj.name.includes("Upper")||obj.name.includes("Bridge")?2:0;
        this.surfaces.push(new AssemblySurface(obj,"wood",level,true));
        this.surfaceMeshes.add(obj);
        obj.position.y=0.012;
      });
      this.group.add(planks);this.planks=planks;
    }

    const texture = this.drawPlan(blueprint?.length?blueprint:drawingSegments);
    this.textures.push(texture);
    this.drawingMaterial = new THREE.MeshStandardMaterial({map: texture, roughness: 0.9, transparent: true, side: THREE.DoubleSide});
    this.ownedMaterials.add(this.drawingMaterial);
    const board = new THREE.Mesh(this.geometry(new THREE.BoxGeometry(38, 0.1, 138)), new THREE.MeshStandardMaterial({color: surfaceColor("timber"), roughness: 0.8}));
    this.ownedMaterials.add(board.material); board.position.y = BLUEPRINT_FLOOR - 0.1;
    const drawing = new THREE.Mesh(this.geometry(new THREE.PlaneGeometry(36, 134)), this.drawingMaterial);
    drawing.rotation.x = -Math.PI / 2; drawing.position.y = BLUEPRINT_FLOOR;
    this.plan.add(board, drawing);
    this.sparkMaterial = new THREE.PointsMaterial({color: surfaceColor("lamp"), size: 0.18, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
    this.ownedMaterials.add(this.sparkMaterial);
    this.sparks = new THREE.Points(this.geometry(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(120 * 3), 3))), this.sparkMaterial);
    this.buildFasteners();
    this.group.add(this.lines, this.steel, this.plan, this.sparks, this.seams);
    this.joinLight.color.copy(surfaceColor("lamp"));this.joinLight.distance=22;this.joinLight.intensity=0;this.group.add(this.joinLight);
    this.root.add(this.group);
    this.sample(1, false);
  }

  private geometry<T extends THREE.BufferGeometry>(geo: T): T { this.ownedGeometries.add(geo); return geo; }

  private module(object: THREE.Object3D, start: number, end: number, offset: THREE.Vector3): Module {
    const materials: Module["materials"] = [];
    object.traverse(obj => {
      if (!(obj instanceof THREE.Mesh)) return;
      const originals = Array.isArray(obj.material) ? obj.material : [obj.material];
      const clones = originals.map(mat => {
        const clone = mat.clone(); this.ownedMaterials.add(clone);
        if (clone instanceof THREE.MeshStandardMaterial) materials.push({material: clone, color: clone.color.clone(), metal: clone.metalness, rough: clone.roughness,map:clone.map});
        return clone;
      });
      obj.userData["assemblyOriginalMaterial"] = obj.material;
      obj.material = Array.isArray(obj.material) ? clones : (clones[0] ?? obj.material);
    });
    const box=new THREE.Box3().setFromObject(object),worldPivot=box.getCenter(new THREE.Vector3());
    const pivot=object.worldToLocal(worldPivot);
    object.quaternion.normalize();
    return {object, rest: object.position.clone(), rotation:object.quaternion.clone(), pivot, start, end, offset, materials};
  }

  private splitHull(geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[]) {
    const pos = geometry.getAttribute("position"), normal = geometry.getAttribute("normal"), index = geometry.index;
    const count = index?.count ?? pos.count;
    const buckets = new Map<string, {position: number[]; normal: number[]; z: number; side: number}>();
    for (let i = 0; i < count; i += 3) {
      const ids = [index?.getX(i) ?? i, index?.getX(i + 1) ?? i + 1, index?.getX(i + 2) ?? i + 2];
      const z = ids.reduce((v, id) => v + pos.getZ(id), 0) / 3;
      const side = ids.reduce((v, id) => v + pos.getX(id), 0) < 0 ? -1 : 1;
      const bucketId = `${Math.floor((z + 63) / 21)}:${side}`;
      let bucket = buckets.get(bucketId);
      if (!bucket) {bucket = {position: [], normal: [], z, side}; buckets.set(bucketId, bucket);}
      for (const id of ids) {
        bucket.position.push(pos.getX(id), pos.getY(id), pos.getZ(id));
        bucket.normal.push(normal?.getX(id) ?? 0, normal?.getY(id) ?? 1, normal?.getZ(id) ?? 0);
      }
    }
    for (const bucket of buckets.values()) {
      const geo = this.geometry(new THREE.BufferGeometry());
      geo.setAttribute("position", new THREE.Float32BufferAttribute(bucket.position, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(bucket.normal, 3));
      const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = `HULL_PLATE_${bucket.z.toFixed(1)}_${bucket.side}`;
      this.group.add(mesh);
      // Plate bands assemble from keel amidships towards both ends, never change final vertex positions.
      const delay = Math.abs(bucket.z) / 63 * 0.17;
      this.modules.push(this.module(mesh, 0.24 + delay, 0.48 + delay, new THREE.Vector3(bucket.side * (9+Math.abs(bucket.z)%5), 3.5+Math.abs(bucket.z)%3, Math.sin(bucket.z)*8)));
    }
  }

  private buildFrames(hulls: THREE.BufferGeometry[]) {
    const sections: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let z = -54; z <= 54; z += 6) for (const geo of hulls) {
      const pos = geo.getAttribute("position"), index = geo.index;
      const count = index?.count ?? pos.count;
      for (let i = 0; i < count; i += 3) {
        const intersections: THREE.Vector3[] = [];
        const ids = [index?.getX(i) ?? i, index?.getX(i + 1) ?? i + 1, index?.getX(i + 2) ?? i + 2];
        for (let j = 0; j < 3; j++) {
          const ia = ids[j], ib = ids[(j + 1) % 3]; if (ia === undefined || ib === undefined) continue;
          a.fromBufferAttribute(pos, ia); b.fromBufferAttribute(pos, ib);
          if ((a.z < z && b.z >= z) || (b.z < z && a.z >= z)) intersections.push(a.clone().lerp(b, (z - a.z) / (b.z - a.z)));
        }
        if (intersections.length === 2) for (const point of intersections) sections.push(point.x * 0.988, point.y, point.z);
      }
    }
    const ribs = new THREE.LineSegments(this.geometry(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(sections, 3))), this.wireMaterial);
    this.lines.add(ribs);
    const beams: THREE.BufferGeometry[] = [];
    for (let i = 0; i < sections.length; i += 6) {
      a.set(sections[i] ?? 0, sections[i + 1] ?? 0, sections[i + 2] ?? 0);
      b.set(sections[i + 3] ?? 0, sections[i + 4] ?? 0, sections[i + 5] ?? 0);
      const length = a.distanceTo(b); if (length < 0.05) continue;
      const beam = new THREE.CylinderGeometry(0.075, 0.075, length, 4);
      beam.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
      beam.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); beams.push(beam);
    }
    const joined = mergeGeometries(beams);
    beams.forEach(g => g.dispose());
    const mat = new THREE.MeshStandardMaterial({color: surfaceColor("steel"), metalness: 0.72, roughness: 0.4}); this.ownedMaterials.add(mat);
    if (joined) this.steel.add(new THREE.Mesh(this.geometry(joined), mat));
    const keel = new THREE.Mesh(this.geometry(new THREE.BoxGeometry(0.45, 0.45, 117)), mat); keel.position.y = -4.3; this.steel.add(keel);
  }

  private drawPlan(segments: number[]): THREE.CanvasTexture {
    const texture = grainTexture("paper", "paper");
    const canvas = texture.image as HTMLCanvasElement;
    canvas.width = 1024; canvas.height = 2048;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = surfaceCss("paper"); ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = surfaceCss("ink"); ctx.globalAlpha = 0.15; ctx.lineWidth = 1;
      for (let x = 20; x < 1024; x += 32) {ctx.beginPath();ctx.moveTo(x, 20);ctx.lineTo(x, 2028);ctx.stroke();}
      for (let y = 20; y < 2048; y += 32) {ctx.beginPath();ctx.moveTo(20, y);ctx.lineTo(1004, y);ctx.stroke();}
      ctx.globalAlpha = 0.85; ctx.lineWidth = 1.25;
      ctx.strokeRect(20, 20, 984, 2008);
      const plot = (x: number, z: number) => [512 + x * 20, 1024 - z * 14.3];
      ctx.beginPath();
      for (let i = 0; i < segments.length; i += 6) {
        const [x1, y1] = plot(segments[i] ?? 0, segments[i + 2] ?? 0);
        const [x2, y2] = plot(segments[i + 3] ?? 0, segments[i + 5] ?? 0);
        ctx.moveTo(x1 ?? 0, y1 ?? 0); ctx.lineTo(x2 ?? 0, y2 ?? 0);
      }
      ctx.stroke(); ctx.fillStyle = surfaceCss("ink"); ctx.globalAlpha = 1;
      ctx.font = "32px Georgia"; ctx.fillText("ROYAL YACHT BRITANNIA", 65, 74);
      ctx.font = "16px monospace"; ctx.fillText("GENERAL ARRANGEMENT · MODEL-DERIVED RECONSTRUCTION", 65, 108);
      ctx.fillText("BOW", 730, 192);ctx.fillText("STERN", 730, 1920);
      ctx.font = "22px monospace";ctx.fillText("125.7 m · LOA", 730, 2000);
      ctx.beginPath();ctx.moveTo(815,124);ctx.lineTo(815,1924);ctx.moveTo(800,124);ctx.lineTo(830,124);ctx.moveTo(800,1924);ctx.lineTo(830,1924);ctx.stroke();
    }
    texture.needsUpdate = true; return texture;
  }

  private buildFasteners() {
    const positions: number[] = [];
    for (const module of this.modules) {
      if (!module.object.name.startsWith("HULL_PLATE") || !(module.object instanceof THREE.Mesh)) continue;
      const edges = new THREE.EdgesGeometry(module.object.geometry, 38);
      const attribute = edges.getAttribute("position");
      for (let i = 0; i < attribute.count; i++) positions.push(attribute.getX(i) * 1.0015, attribute.getY(i), attribute.getZ(i));
      edges.dispose();
    }
    const seamMat = new THREE.LineBasicMaterial({color:this.steelColor,transparent:true,opacity:0.32});this.ownedMaterials.add(seamMat);
    const geometry = this.geometry(new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(positions,3)));
    this.seams.add(new THREE.LineSegments(geometry,seamMat));
    const boltMat = new THREE.MeshStandardMaterial({color:this.steelColor,metalness:0.8,roughness:0.4});this.ownedMaterials.add(boltMat);
    this.bolts = new THREE.InstancedMesh(this.geometry(new THREE.SphereGeometry(0.035,4,3)),boltMat,96);
    const dummy=new THREE.Object3D();
    for(let i=0;i<96;i++) {
      const j=Math.floor(i/96*Math.max(1,positions.length/3))*3;
      dummy.position.set(positions[j]??0,positions[j+1]??0,positions[j+2]??0);dummy.updateMatrix();this.bolts.setMatrixAt(i,dummy.matrix);
    }
    this.seams.add(this.bolts);
  }

  sample(progress: number, active: boolean) {
    this.progress = progress;
    const state = constructionState(progress);
    this.group.visible = active;
    for (const item of this.modules) {
      const p = active ? phase(progress, item.start, item.end) : 1;
      item.object.visible = p > 0.001;
      const specialized=this.surfaceMeshes.has(item.object);
      if(specialized) {
        item.object.visible=true;item.object.position.copy(item.rest);item.object.quaternion.copy(item.rotation);
      } else {
        const name=item.object.name;
        const steel=name.startsWith("HULL_PLATE")||name.startsWith("Hull_Block");
        const seed=item.pivot.z*0.11+item.pivot.x;
        const offset=item.offset.toArray() as [number,number,number];
        const side=item.pivot.x<0?-1:1;
        const c1:[number,number,number]=[offset[0]*0.75+side*2,offset[1]+3,offset[2]*0.6];
        const c2:[number,number,number]=[side*(steel?1.5:0.6),1.1,Math.sin(seed)];
        const travel=cubic(offset,c1,c2,[0,0,0],p);
        const angle=(steel?0.35:/Mast/.test(name)?0.22:/Funnel/.test(name)?0.28:0.16)*Math.sin(seed+1)*(1-p)*(1-p);
        this.angle.setFromEuler(new THREE.Euler(angle*0.4,angle,angle*0.25));
        item.object.quaternion.copy(item.rotation).multiply(this.angle);
        // Rotate about each actual section center, never the ship origin.
        this.point.copy(item.pivot).applyQuaternion(item.rotation);
        item.object.position.copy(item.rest).add(this.point);
        this.point.copy(item.pivot).applyQuaternion(item.object.quaternion);
        item.object.position.sub(this.point).add(new THREE.Vector3(...travel));
      }
      for (const entry of item.materials) {
        const finish = active ? phase(progress, item.end - 0.04, item.end + 0.06) : 1;
        const wood=entry.material.name.includes("Teak");
        entry.material.color.copy(wood?entry.color:this.steelColor).lerp(entry.color, finish);
        entry.material.metalness = wood?0:0.65 + (entry.metal - 0.65) * finish;
        entry.material.roughness = wood?0.7:0.45 + (entry.rough - 0.45) * finish;
        if(wood&&this.planks&&!String(entry.material.name).includes("Varnish")) {
          // Structural deck forms first; model-clipped teak arrives over it then returns to original surface.
          entry.material.color.copy(active&&progress<0.999?this.steelColor:entry.color);
          entry.material.map=active&&progress<0.999?null:entry.map;
        }
      }
    }
    this.surfaces.forEach(surface=>surface.sample(active?progress:1));
    this.cables.forEach(cable=>cable.sample(active?progress:1));
    if(this.planks) {
      this.planks.visible=active&&progress>0.54&&progress<0.999;
      this.planks.children.forEach(child=>{const level=child.name.includes("Shelter")?1:child.name.includes("Upper")?2:0;child.visible=progress>0.55+level*0.075;});
    }
    // Hull plates are in the construction group but must also draw in exterior shots.
    this.group.visible = true;
    const fullHull = !active || progress >= 0.7;
    this.originals.forEach(item => {item.object.visible = fullHull||!!this.root.getObjectByName("GRP_Hull");});
    for (const item of this.modules) if (item.object.name.startsWith("HULL_PLATE") && fullHull) item.object.visible = false;
    this.lines.visible = active && progress > 0.005 && progress < 0.66;
    this.lines.scale.y = Math.max(0.002, state.lines);
    this.lines.position.y = BLUEPRINT_FLOOR * (1 - state.lines);
    this.wireMaterial.opacity = 0.65 * (1 - phase(progress, 0.3, 0.66));
    this.steel.visible = active && state.steel > 0.01 && progress < 0.7;
    this.steel.scale.y = Math.max(0.001, state.steel);
    this.steel.position.y = BLUEPRINT_FLOOR * (1 - state.steel);
    this.plan.visible = active && state.plan > 0.001;
    this.drawingMaterial.opacity = state.plan;
    this.sparks.visible = active && progress > 0.25 && progress < 0.67;
    this.seams.visible = active && progress > 0.5 && progress < 0.87;
    if(this.bolts)this.bolts.count=Math.floor(96*phase(progress,0.5,0.68));
  }

  update(time: number) {
    this.joinLight.intensity=this.sparks.visible?(12+Math.sin(time*29)*5):0;
    const z = (this.progress - 0.25) / 0.42 * 108 - 54;
    this.joinLight.position.set(Math.sin(time*3)>0?8:-8,-1.1,z);
    if (!this.sparks.visible) return;
    const attribute = this.sparks.geometry.getAttribute("position");
    for (let i = 0; i < attribute.count; i++) {
      const p = (time * 3 + i * 0.071) % 1;
      attribute.setXYZ(i, (i % 2 ? -1 : 1) * (7.9 + Math.sin(i * 7.3) * p * 1.2), -1.1 + p * 1.4 - p * p * 3, z + Math.cos(i * 4.1) * p * 1.1);
    }
    attribute.needsUpdate = true; this.sparkMaterial.opacity = 0.55 + Math.sin(time * 31) * 0.15;
  }

  getState() { return {progress: this.progress, plates: this.modules.filter(m => m.object.name.startsWith("HULL_PLATE")||m.object.name.startsWith("Hull_Block")).length, settled: this.modules.every(m => m.object.position.distanceTo(m.rest) < 0.001&&m.object.quaternion.angleTo(m.rotation)<0.001), unsettled:this.modules.filter(m=>m.object.position.distanceTo(m.rest)>=.001||m.object.quaternion.angleTo(m.rotation)>=.001).map(m=>({name:m.object.name,positionDelta:m.object.position.distanceTo(m.rest),angle:m.object.quaternion.angleTo(m.rotation),start:m.start,end:m.end})),planVisible: this.plan.visible,individualSurfaceIslands:this.surfaces.reduce((n,s)=>n+s.islands,0),rigging:this.cables.map(c=>c.getState()),blenderPlanks:!!this.planks}; }

  dispose() {
    this.surfaces.forEach(s=>s.dispose());this.cables.forEach(c=>c.dispose());
    this.originalGeometry.forEach((geometry,mesh)=>{mesh.geometry=geometry;});
    for (const module of this.modules) {
      module.object.position.copy(module.rest);module.object.quaternion.copy(module.rotation); module.object.visible = true;
      module.object.traverse(obj => {if (obj instanceof THREE.Mesh && obj.userData["assemblyOriginalMaterial"]) { obj.material = obj.userData["assemblyOriginalMaterial"] as THREE.Material; delete obj.userData["assemblyOriginalMaterial"]; }});
    }
    this.originals.forEach(item => {item.object.visible = item.visible;});
    this.root.remove(this.group);
    this.ownedGeometries.forEach(g => g.dispose()); this.ownedMaterials.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose());
  }
}
