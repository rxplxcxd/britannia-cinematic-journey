import * as THREE from "three";
import type {CameraPose,AnchorName} from "../core/types";
import type {SharedObjects} from "../core/SharedObjects";
import {surfaceColor} from "./palette";
import {assemblyExplodeOffset,clockTravel,clockApproach,isRoomCue} from "./shipArticulationRules";
import {phase} from "./signatureRules";

/** v3 room materials/articulations stay attached to the same persistent ship, independent of camera ownership. */
export class ShipPresentation {
  private interiors:THREE.Object3D|undefined;
  private owned:THREE.Material[]=[];
  private textures:THREE.Texture[]=[];
  private originalMaterials=new Map<THREE.Mesh,THREE.Material|THREE.Material[]>();
  private parts:{object:THREE.Object3D;position:THREE.Vector3;rotation:THREE.Quaternion;visible:boolean}[]=[];
  private lights=new THREE.Group();
  private roomLight=new THREE.PointLight();
  private cue="S01-00";
  private progress=1;
  private hour:THREE.Object3D|undefined;
  private minute:THREE.Object3D|undefined;
  private hourRest=new THREE.Quaternion();
  private minuteRest=new THREE.Quaternion();
  private cutaway:"port"|"starboard"|null=null;
  private explode=0;
  private clockTime=0;
  private clockAngle=0;
  private clockEntry=0;
  private doorOpen=0;

  constructor(private shared:SharedObjects) {
    const ship=shared.shipRoot.getObjectByName("Britannia");
    this.interiors=ship?.getObjectByName("GRP_Interior");
    this.lights.name="PERSISTENT_INTERIOR_LIGHTS";
    const ambient=new THREE.HemisphereLight(surfaceColor("lamp"),surfaceColor("timber"),.45);
    this.roomLight.color.copy(surfaceColor("lamp"));this.roomLight.intensity=18;this.roomLight.distance=22;this.roomLight.decay=1.5;
    this.lights.add(ambient,this.roomLight);shared.shipRoot.add(this.lights);
    const weave=this.weaveTexture();this.textures.push(weave);
    const materials=new Map<THREE.Material,THREE.Material>();
    ship?.traverse(object=>{
      if(object.userData["explode_offset"]||object.userData["cutaway_side"]||object.name.startsWith("Door_"))this.parts.push({object,position:object.position.clone(),rotation:object.quaternion.clone(),visible:object.visible});
      if(!(object instanceof THREE.Mesh))return;
      this.originalMaterials.set(object,object.material);
      const transform=(original:THREE.Material)=>{
        const cached=materials.get(original);if(cached)return cached;
        const material=original.clone();materials.set(original,material);this.owned.push(material);
        if(material instanceof THREE.MeshStandardMaterial){
          const name=material.name;
          if(/Fabric|Canvas|Carpet/.test(name)){material.roughness=.95;material.metalness=0;material.bumpMap=weave;material.bumpScale=.025;}
          if(/Mahogany|Wood_Varnish|Parquet/.test(name)){material.roughness=.32;material.envMapIntensity=.65;}
          if(/Brass|Gold/.test(name)){material.metalness=.9;material.roughness=.26;material.envMapIntensity=1.15;}
          if(/Glass/.test(name)){material.metalness=.18;material.roughness=.08;material.envMapIntensity=1.4;}
          if(name==="Window_Glass"){material.transparent=true;material.opacity=.16;material.depthWrite=false;}
          if(name==="Porthole_Glass"){material.transparent=true;material.opacity=.3;material.depthWrite=false;}
          if(/Interior_Wall|Interior_Ceiling/.test(name)){material.roughness=.85;}
        }
        return material;
      };
      object.material=Array.isArray(object.material)?object.material.map(transform):transform(object.material);
    });
    this.hour=ship?.getObjectByName("Clock_Hand_Hour");this.minute=ship?.getObjectByName("Clock_Hand_Minute");
    if(this.hour)this.hourRest.copy(this.hour.quaternion);if(this.minute)this.minuteRest.copy(this.minute.quaternion);
  }
  private weaveTexture() {
    const canvas=document.createElement("canvas");canvas.width=canvas.height=128;const ctx=canvas.getContext("2d");
    if(ctx){ctx.fillStyle=surfaceColor("lamp").getStyle();ctx.fillRect(0,0,128,128);ctx.strokeStyle=surfaceColor("shadow").getStyle();ctx.globalAlpha=.25;
      for(let i=0;i<128;i+=4){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,128);ctx.moveTo(0,i+1);ctx.lineTo(128,i+1);ctx.stroke();}}
    const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(12,12);return texture;
  }
  private anchor(name:AnchorName) {
    if(name==="ANCHOR_chart_table") {
      const map=this.shared.shipRoot.getObjectByName("Map_Surface_ChartTable");
      if(map)return new THREE.Box3().setFromObject(map).getCenter(new THREE.Vector3());
    }
    if(name==="ANCHOR_clock") {
      const clock=this.shared.shipRoot.getObjectByName("Clock_Face");
      if(clock)return new THREE.Box3().setFromObject(clock).getCenter(new THREE.Vector3());
    }
    return this.shared.getAnchorWorldPosition(name);
  }
  prepare(cue:string){this.clockEntry=this.clockAngle;this.cue=cue;this.progress=0;this.setCutaway(null);this.setExplode(0);}
  sample(p:number){this.progress=p;this.doorOpen=isRoomCue(this.cue)?phase(p,0,.35):this.cue==="S07-01"?1-phase(p,.6,1):0;}
  update(dt:number) {
    const inside=isRoomCue(this.cue)&&!(this.cue==="S06-03"&&this.progress>.7)||this.cue==="S05-01"&&this.progress<.38;
    if(this.interiors)this.interiors.visible=inside||this.cutaway!==null||this.explode>0;
    this.lights.visible=inside||this.cutaway!==null;
    const room=this.cue==="S03-02"?"ANCHOR_int_crew_mess":this.cue.startsWith("S04")?"ANCHOR_chart_table":"ANCHOR_int_drawing_room";
    const world=this.anchor(room);
    if(world){this.shared.shipRoot.updateWorldMatrix(true,false);this.roomLight.position.copy(this.shared.shipRoot.worldToLocal(world));this.roomLight.position.y+=1.1;}
    if(inside&&this.cue.startsWith("S03"))this.clockTime+=dt;
    const angle=this.cue==="S06-02"?clockApproach(this.clockEntry,this.progress):this.cue==="S06-03"?0:clockTravel(this.cue,this.progress,this.clockTime);
    this.clockAngle=angle;
    if(this.hour)this.hour.quaternion.copy(this.hourRest).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),angle/12));
    if(this.minute)this.minute.quaternion.copy(this.minuteRest).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),angle));
    for(const part of this.parts)if(part.object.name.startsWith("Door_StateEntrance"))part.object.quaternion.copy(part.rotation).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),(part.object.name.endsWith("Port")?1:-1)*this.doorOpen*Math.PI*.5));
  }
  waypoints(cue:string):CameraPose[]|null {
    const pose=(name:AnchorName,offset:[number,number,number],lookOffset:[number,number,number],fov=56):CameraPose|null=>{
      const a=this.anchor(name);if(!a)return null;
      return {position:[a.x+offset[0],a.y+offset[1],a.z+offset[2]],lookAt:[a.x+lookOffset[0],a.y+lookOffset[1],a.z+lookOffset[2]],fov,swayAmount:0};
    };
    const filter=(nodes:(CameraPose|null)[])=>nodes.filter((n):n is CameraPose=>n!==null);
    if(cue==="S03-01")return filter([
      pose("ANCHOR_interior_door",[16,6,25],[0,0,0]),
      pose("ANCHOR_interior_door",[4,.4,0],[-3,.4,0]),
      pose("ANCHOR_int_vestibule",[1.5,0,0],[0,0,-5]),
      pose("ANCHOR_int_anteroom",[0,0,0],[3.7,0,-5]),
      pose("ANCHOR_int_drawing_room",[3.7,0,2.7],[0,-.3,0]),
      pose("ANCHOR_int_drawing_room",[3.2,0,-.4],[0,-.6,2]),
    ]);
    if(cue==="S03-02")return filter([
      pose("ANCHOR_int_drawing_room",[3.7,0,2.7],[3.7,0,5]),
      pose("ANCHOR_int_anteroom",[0,0,0],[0,0,5]),pose("ANCHOR_int_vestibule",[0,0,0],[0,0,5]),
      pose("ANCHOR_int_dining_room",[3.6,-.1,0],[0,-.5,-5]),pose("ANCHOR_int_dining_room",[3.6,-.1,8],[0,-.3,8]),
      pose("ANCHOR_int_corridor_start",[0,0,0],[0,0,8]),
      pose("ANCHOR_int_corridor_end",[0,0,0],[0,0,8]),pose("ANCHOR_int_crew_mess",[0,0,-3],[0,-.2,3]),
    ]);
    if(cue==="S03-03")return filter([
      pose("ANCHOR_int_corridor_end",[0,0,0],[0,0,-8]),pose("ANCHOR_int_corridor_start",[0,0,0],[0,0,-8]),
      pose("ANCHOR_int_dining_room",[3.6,-.1,8],[0,-.3,-8]),pose("ANCHOR_int_dining_room",[3.6,-.1,0],[0,-.3,-5]),
      pose("ANCHOR_int_vestibule",[0,0,0],[0,0,-7]),pose("ANCHOR_int_anteroom",[0,0,0],[3.7,0,-5]),
      pose("ANCHOR_int_drawing_room",[3.7,0,2.7],[0,-.3,0]),pose("ANCHOR_clock",[0,.02,-1.8],[0,0,0],43),
    ]);
    if(cue==="S06-01")return filter([
      pose("ANCHOR_bow",[-26,8,23],[0,0,0]),pose("ANCHOR_bow",[26,8,23],[0,0,0]),
      pose("ANCHOR_interior_door",[16,6,15],[0,0,0]),pose("ANCHOR_interior_door",[4,.4,0],[-3,.4,0]),
      pose("ANCHOR_int_vestibule",[1.5,0,0],[0,0,-7]),pose("ANCHOR_int_anteroom",[0,0,0],[3.7,0,-5]),
      pose("ANCHOR_int_drawing_room",[3.7,0,2.7],[0,-.3,0]),pose("ANCHOR_clock",[0,.02,-1.8],[0,0,0],43),
    ]);
    if(cue==="S06-02")return filter([pose("ANCHOR_clock",[0,.02,-1.25],[0,0,0],40)]);
    if(cue==="S06-03")return filter([
      pose("ANCHOR_clock",[0,.02,-1.25],[0,0,0],32),
      pose("ANCHOR_int_drawing_room",[3.7,0,2.7],[3.7,0,5]),
      pose("ANCHOR_int_anteroom",[0,0,0],[0,0,7]),
      pose("ANCHOR_int_vestibule",[1.5,0,0],[7,0,0]),
      pose("ANCHOR_interior_door",[4,.4,0],[0,.4,0]),
      pose("ANCHOR_interior_door",[18,8,10],[0,0,0]),
      pose("ANCHOR_bow",[95,60,29],[0,2,-56],34),
    ]);
    if(cue==="S04-01")return filter([
      pose("ANCHOR_int_drawing_room",[3.7,0,2.7],[3.7,0,5]),pose("ANCHOR_int_anteroom",[0,0,0],[0,0,7]),
      pose("ANCHOR_int_vestibule",[1.5,0,0],[7,0,0]),pose("ANCHOR_interior_door",[4,.4,0],[0,.4,0]),
      pose("ANCHOR_interior_door",[12,4,12],[0,2,10]),
      pose("ANCHOR_chart_table",[16,1.5,0],[0,0,0]),pose("ANCHOR_chart_table",[2.1,1.15,.7],[0,0,0],57),
      pose("ANCHOR_chart_table",[.12,1.15,.25],[0,0,0],72),
    ]);
    if(cue==="S07-01")return filter([
      pose("ANCHOR_bow",[95,60,29],[0,2,-56],34),
      pose("ANCHOR_bow",[60,38,50],[0,2,-56],42),
    ]);
    return null;
  }
  setCutaway(side:"port"|"starboard"|null) {
    this.cutaway=side;this.parts.forEach(p=>{if(p.object.userData["cutaway_side"])p.object.visible=side===null||String(p.object.userData["cutaway_side"]).toLowerCase()!==side;});
  }
  setExplode(amount:number){this.explode=Math.max(0,Math.min(1,amount));this.parts.forEach(p=>p.object.position.copy(p.position).add(new THREE.Vector3(...assemblyExplodeOffset(p.object.userData["explode_offset"],this.explode))));}
  getState(){return {rooms:this.interiors?.children.map(c=>c.name)??[],cutaway:this.cutaway,explode:this.explode,clockPresent:!!this.hour&&!!this.minute,clockStopped:this.cue==="S06-03",clockAngle:this.clockAngle,doorOpen:this.doorOpen,clockMinuteQuaternion:this.minute?.quaternion.toArray(),clockMinuteRest:this.minuteRest.toArray(),articulatedParts:this.parts.length};}
  dispose(){this.originalMaterials.forEach((m,o)=>o.material=m);this.parts.forEach(p=>{p.object.position.copy(p.position);p.object.quaternion.copy(p.rotation);p.object.visible=p.visible;});this.lights.removeFromParent();this.owned.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
}