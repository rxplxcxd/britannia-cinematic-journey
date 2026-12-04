import * as THREE from "three";
import type { SharedObjects } from "../core/SharedObjects";
import type { CameraController } from "../core/CameraController";
import type { CameraPose, QualityTier } from "../core/types";
import type { OceanSystem } from "../world/OceanShader";
import type { SkyAtmosphere } from "../world/SkyAtmosphere";
import type { AudioEngine } from "../core/AudioEngine";
import { ShipAssembly } from "./ShipAssembly";
import { Shipyard } from "./Shipyard";
import { PortholePortal } from "./PortholePortal";
import { departureState, GLASS_CROSSING, mixPoint, phase, smooth, throughGlass, type Point3 } from "./signatureRules";
import { surfaceCss } from "./palette";
import { constructionCamera, cubic } from "./constructionMotion";

export class SignatureDirector {
  readonly yard = new Shipyard();
  readonly portal: PortholePortal;
  assembly: ShipAssembly | null = null;
  private preview: THREE.Group | null = null;
  private previewMaterials: THREE.Material[] = [];
  private cueId = "S01-00";
  private progress = 1;
  private startPose: CameraPose;
  private yardActive = false;
  private portalEntry = false;
  private title: THREE.Sprite;
  private titleTexture: THREE.CanvasTexture;
  private titleMaterial: THREE.SpriteMaterial;
  private lastImpact = -1;
  private instant = false;
  private departingYard=false;

  constructor(private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private shared: SharedObjects, private controller: CameraController, private ocean: OceanSystem, private sky: SkyAtmosphere, private audio: AudioEngine) {
    this.startPose = controller.getPose();
    this.portal = new PortholePortal(shared, this.yard.portalWorld);
    const skyDome = sky.group.children[0];
    if (skyDome) this.yard.portalWorld.add(skyDome.clone());
    const canvas = document.createElement("canvas"); canvas.width = 1600; canvas.height = 400;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = surfaceCss("ink"); ctx.textAlign = "center";
      ctx.font = "32px Georgia"; ctx.fillText("HMY ROYAL YACHT", 800, 70);
      ctx.font = "150px Georgia"; ctx.fillText("BRITANNIA", 800, 230);
      ctx.font = "italic 42px Georgia"; ctx.fillText("A Cinematic Journey", 800, 320);
    }
    this.titleTexture = new THREE.CanvasTexture(canvas); this.titleTexture.colorSpace = THREE.SRGBColorSpace;
    this.titleMaterial = new THREE.SpriteMaterial({map:this.titleTexture, transparent:true, opacity:0, depthWrite:false, fog:false});
    this.title = new THREE.Sprite(this.titleMaterial); this.title.scale.set(92,23,1);this.title.position.set(0,48,-8);this.scene.add(this.title);
  }

  rebuildShip(plankAsset?:THREE.Group,blueprint?:number[]) {
    this.assembly?.dispose();
    this.preview?.removeFromParent(); this.previewMaterials.forEach(m=>m.dispose());this.previewMaterials=[];
    this.assembly = new ShipAssembly(this.shared.shipRoot,plankAsset,blueprint);
    this.preview = this.assembly.plan.clone(true);
    this.preview.traverse(obj=>{if(obj instanceof THREE.Mesh){const mat=(obj.material as THREE.Material).clone(); if("opacity" in mat)mat.opacity=1;obj.material=mat;this.previewMaterials.push(mat);}});
    this.yard.group.add(this.preview);this.portal.refreshAnchor();
  }

  handles(cueId: string) { return cueId.startsWith("S01") || cueId.startsWith("S02"); }

  prepare(cueId: string, instant: boolean, direction = "forward") {
    const previous = this.cueId;
    this.startPose=this.controller.getPose();
    this.portalEntry=cueId==="S02-01"&&!instant&&direction==="forward"&&previous.startsWith("S01");
    this.instant=instant;
    this.departingYard=previous==="S02-03"&&!this.handles(cueId);
    this.cueId=cueId;this.progress=instant?1:0;this.lastImpact=-1;
    const retainedDistance = this.handles(cueId) ? 0 : this.shared.shipRoot.position.z;
    this.shared.shipRoot.position.set(0,0,retainedDistance);this.shared.shipRoot.rotation.set(0,0,0);this.shared.shipRoot.visible=true;
    if (!this.handles(cueId)) {
      if(!this.departingYard)this.setWorld(false);
      this.portal.setEnabled(false);this.assembly?.sample(1,false);this.title.visible=false;
      this.ocean.setDock(this.departingYard,1);return;
    }
    this.sample(this.progress);
  }

  private setWorld(yard: boolean) {
    this.yardActive=yard;
    if(yard) {
      if(this.yard.group.parent!==this.scene)this.scene.add(this.yard.group);
      this.scene.fog=this.yard.portalWorld.fog;
      if(this.preview)this.preview.visible=false;
    } else {
      if(this.yard.group.parent!==this.yard.portalWorld)this.yard.portalWorld.add(this.yard.group);
      this.scene.fog=this.sky.fog;
      if(this.preview)this.preview.visible=true;
    }
    this.sky.group.visible=true;
  }

  private pose(position: Point3, lookAt: Point3, fov = 42, localProgress=this.progress) {
    this.controller.samplePath({position,lookAt,fov,swayAmount:0},localProgress,this.instant);
  }
  private move(end: CameraPose, progress: number) {
    const p=smooth(progress);
    this.pose(mixPoint(this.startPose.position,end.position,p),mixPoint(this.startPose.lookAt,end.lookAt,p),this.startPose.fov+(end.fov-this.startPose.fov)*p);
  }

  sample(progress: number) {
    this.progress=progress;
    if(!this.handles(this.cueId))return;
    const anchor=this.portal.getAnchor(),side=this.portal.getSide();
    this.title.visible=this.cueId==="S01-01";
    this.titleMaterial.opacity=phase(progress,0.12,0.85);
    this.title.position.y=46+(1-phase(progress,0.05,1))*3;
    this.shared.shipRoot.position.z=0;
    if(this.cueId.startsWith("S01")) {
      this.setWorld(false);this.ocean.setDock(false);this.yard.setGate(0);this.assembly?.sample(1,false);
      this.portal.setEnabled(this.cueId==="S01-02"||this.cueId==="S01-03");
      if(this.cueId==="S01-00")this.pose([108,25,158],[0,9,4],44);
      if(this.cueId==="S01-01")this.move({position:[82*side,28,118],lookAt:[0,14,0],fov:42},progress);
      if(this.cueId==="S01-02") {
        const track=this.shared.anchors.get("ANCHOR_hull_track_start");
        const start:Point3=track?[side*(Math.abs(track.position.x)+7),track.position.y+3,track.position.z-16]:[side*21,8,-52];
        if(progress<0.48) this.move({position:start,lookAt:[0,8,-12],fov:42},progress/0.48);
        else {
          const p=smooth((progress-0.48)/0.52);
          this.pose(mixPoint(start,[anchor[0]+side*5,anchor[1]+1.1,anchor[2]-9],p),mixPoint([0,8,-12],[anchor[0]-side*0.2,anchor[1],anchor[2]+3],p),42-8*p);
        }
      }
      if(this.cueId==="S01-03") this.move({position:[anchor[0]+side*0.92,anchor[1],anchor[2]],lookAt:[anchor[0]-side,anchor[1],anchor[2]],fov:32},progress);
      this.ocean.mesh.visible=true;return;
    }
    if(this.cueId==="S02-01") {
      this.ocean.mesh.visible=false;
      const crossed=!this.portalEntry||progress>=GLASS_CROSSING;
      this.setWorld(crossed);this.portal.setEnabled(!crossed);
      this.assembly?.sample(crossed?0:1,crossed);this.ocean.setDock(crossed,0);this.yard.setGate(0);
      if(!crossed) {
        const p=progress/GLASS_CROSSING;
        const end:Point3=[anchor[0]+side*0.018,anchor[1],anchor[2]];
        this.pose(mixPoint(this.startPose.position,end,p),mixPoint(this.startPose.lookAt,[anchor[0]-side,anchor[1],anchor[2]],p),32,p);
      } else {
        const q=this.portalEntry?(progress-GLASS_CROSSING)/(1-GLASS_CROSSING):progress;
        const entry=throughGlass([anchor[0]+side*0.018,anchor[1],anchor[2]],anchor,side);
        // The same rigid rotation as the live render. Pure sampling makes crossing reversible.
        const p=smooth(q);
        const position=cubic(entry,[0,18,82],[12,16,75],[12,-2.8,76],p);
        const lookAt=mixPoint([0,10,107.018],[0,-4.4,24],p);
        if(this.portalEntry&&!this.instant)this.controller.sampleWorldPose({position,lookAt,fov:32+16*p,swayAmount:0});
        else this.pose(position,lookAt,32+16*p);
      }
      return;
    }
    this.setWorld(true);this.portal.setEnabled(false);this.title.visible=false;
    if(this.cueId==="S02-02") {
      this.ocean.mesh.visible=false;
      this.assembly?.sample(progress,true);this.ocean.setDock(true,0);this.yard.setGate(0);
      // Lower and orbit around the rising structure, keeping keel and mast construction in frame.
      const camera=constructionCamera(progress);
      this.pose(camera.position,camera.lookAt,camera.fov);
      const impact=Math.floor(phase(progress,0.26,0.66)*8);
      if(impact!==this.lastImpact&&progress>0.26&&progress<0.66){this.audio.triggerEvent("shipyard_clank");this.lastImpact=impact;}
      return;
    }
    if(this.cueId==="S02-03") {
      this.ocean.mesh.visible=true;
      const state=departureState(progress);
      this.assembly?.sample(1,true);this.yard.setGate(state.gate);this.ocean.setDock(true,state.flood);
      this.shared.shipRoot.position.z=state.distance;
      this.ocean.setShipMotion(this.shared.shipRoot.position,state.wake);
      const p=smooth(progress);
      this.pose(mixPoint([42,22,106],[70,25,298],p),[0,13,state.distance],46-4*p);
    }
  }

  update(time: number) {
    if(!this.handles(this.cueId)) return;
    this.assembly?.update(time);this.yard.update(time,this.cueId==="S02-02"?this.progress:0);
  }
  sampleEnvironment(progress:number) {
    if(!this.handles(this.cueId)) {
      this.ocean.mesh.visible=true;
      const inside=this.cueId.startsWith("S03")||this.cueId.startsWith("S06")||this.cueId==="S04-01";
      this.yard.group.traverse(o=>{if(o instanceof THREE.Light){
        if(o.userData["baseIntensity"]===undefined)o.userData["baseIntensity"]=o.intensity;
        o.intensity=Number(o.userData["baseIntensity"])*(inside?1-smooth(progress):1);
      }});
    }
  }
  render(renderer:THREE.WebGLRenderer,quality:QualityTier) {this.portal.render(renderer,this.camera,quality,this.scene.environment);}
  getState() {return {cueId:this.cueId,progress:this.progress,world:this.yardActive?"shipyard":"ocean",glassCrossing:GLASS_CROSSING,assembly:this.assembly?.getState(),yard:this.yard.getState(),shipPosition:this.shared.shipRoot.position.toArray()};}
  dispose() {this.portal.dispose();this.assembly?.dispose();this.previewMaterials.forEach(m=>m.dispose());this.yard.dispose();this.title.removeFromParent();this.titleMaterial.dispose();this.titleTexture.dispose();}
}