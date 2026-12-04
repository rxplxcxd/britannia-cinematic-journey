import * as THREE from "three";
import type {CameraPose} from "../core/types";
import type {SharedObjects} from "../core/SharedObjects";
import {CartographicWorld} from "./CartographicWorld";
import {atlasLandGeometry} from "./atlasGeometry";
import {chapterState,legacyDistance,projectMap} from "./narrativeRules";
import {phase,smooth} from "./signatureRules";
import {grainTexture,surfaceColor,surfaceCss} from "./palette";
import photo1958 from "../assets/britannia_1958.jpg.asset.json";

/** S03–08 actors coexist in the same scene, sampled by SceneManager's paused GSAP clock. */
export class NarrativeDirector {
  readonly map=new CartographicWorld(photo1958.url);
  readonly coast=new THREE.Group();
  readonly harbor=new THREE.Group();
  readonly rescue=new THREE.Group();
  private caption:THREE.Sprite;
  private captionTexture:THREE.CanvasTexture;
  private captionCanvas:HTMLCanvasElement;
  private captionKey="";
  private geometries:THREE.BufferGeometry[]=[];
  private materials:THREE.Material[]=[];
  private textures:THREE.Texture[]=[];
  private rain:THREE.LineSegments;
  private lightning=new THREE.PointLight(surfaceColor("lamp"),0,600,1);
  private people:THREE.InstancedMesh;
  private boatGroups:THREE.Group[]=[];
  private cue="S01-00";
  private progress=1;
  private originZ=0;
  private departureBase=0;
  private initial={map:0,coast:0,harbor:0,rescue:0};
  private displayed={map:0,coast:0,harbor:0,rescue:0};
  private chartOrigin=new THREE.Vector3(0,15,0);
  private chartLocal=new THREE.Vector3();
  private chartScale=.75;
  private mapScale=1;
  private mapHeight=0;
  private entryScale=1;
  private entryHeight=0;
  private state=chapterState("S01-00",1);
  constructor(private scene:THREE.Scene,private shared:SharedObjects){
    scene.add(this.map.group,this.coast,this.harbor,this.rescue,this.lightning);
    this.coast.name="NATURAL_EARTH_ADEN_COAST_RECONSTRUCTION";this.harbor.name="STYLISED_LEITH_QUAYS";this.rescue.name="REPRESENTATIVE_EVACUATION_RECONSTRUCTION";
    const terrain=grainTexture("concrete","concrete");terrain.repeat.set(40,40);this.textures.push(terrain);
    const terrainMat=new THREE.MeshStandardMaterial({color:surfaceColor("concrete"),map:terrain,roughness:.97});this.materials.push(terrainMat);
    const land=new THREE.Mesh(this.own(atlasLandGeometry(true)),terrainMat);land.receiveShadow=true;this.coast.add(land);
    const quayMat=new THREE.MeshStandardMaterial({color:surfaceColor("concrete"),map:terrain,roughness:.88});this.materials.push(quayMat);
    const wood=grainTexture("timber","timber");wood.repeat.set(4,12);this.textures.push(wood);
    const walkwayMat=new THREE.MeshStandardMaterial({color:surfaceColor("timber"),map:wood,roughness:.65});this.materials.push(walkwayMat);
    // Infrastructure only: no invented Edinburgh landmark or claim of an exact terminal reconstruction.
    const quay=new THREE.Mesh(this.own(new THREE.BoxGeometry(110,5,250)),quayMat);quay.position.set(82,-.5,-10);quay.receiveShadow=true;this.harbor.add(quay);
    const pier=new THREE.Mesh(this.own(new THREE.BoxGeometry(12,2,140)),walkwayMat);pier.position.set(22,1,-5);this.harbor.add(pier);
    const gangway=new THREE.Mesh(this.own(new THREE.BoxGeometry(17,.3,2.4)),walkwayMat);gangway.position.set(16,5,-14);gangway.rotation.z=.16;this.harbor.add(gangway);
    const fixturesMat=new THREE.MeshStandardMaterial({color:surfaceColor("steel"),metalness:.7,roughness:.42});this.materials.push(fixturesMat);
    const fixtures=new THREE.InstancedMesh(this.own(new THREE.CylinderGeometry(.35,.45,1.1,10)),fixturesMat,18);this.harbor.add(fixtures);
    const dummy=new THREE.Object3D();for(let i=0;i<18;i++){dummy.position.set(29,2.4,-120+i*14);dummy.updateMatrix();fixtures.setMatrixAt(i,dummy.matrix);}
    const personMat=new THREE.MeshStandardMaterial({color:surfaceColor("shadow"),roughness:1});this.materials.push(personMat);
    this.people=new THREE.InstancedMesh(this.own(new THREE.CapsuleGeometry(.2,.75,2,6)),personMat,24);this.rescue.add(this.people);
    this.captionCanvas=document.createElement("canvas");this.captionCanvas.width=1800;this.captionCanvas.height=280;
    this.captionTexture=new THREE.CanvasTexture(this.captionCanvas);this.captionTexture.colorSpace=THREE.SRGBColorSpace;this.textures.push(this.captionTexture);
    const captionMat=new THREE.SpriteMaterial({map:this.captionTexture,transparent:true,depthWrite:false,fog:false});this.materials.push(captionMat);
    this.caption=new THREE.Sprite(captionMat);scene.add(this.caption);
    const rainPoints:THREE.Vector3[]=[];
    for(let i=0;i<180;i++){const x=Math.sin(i*7.12)*95,y=(i*17.7)%65,z=Math.cos(i*2.71)*110;rainPoints.push(new THREE.Vector3(x,y,z),new THREE.Vector3(x-.12,y-1.7,z));}
    const rainMat=new THREE.LineBasicMaterial({color:surfaceColor("foam"),transparent:true,opacity:.14,depthWrite:false});this.materials.push(rainMat);
    this.rain=new THREE.LineSegments(this.own(new THREE.BufferGeometry().setFromPoints(rainPoints)),rainMat);scene.add(this.rain);
    this.coast.visible=this.harbor.visible=this.rescue.visible=this.map.group.visible=this.rain.visible=this.caption.visible=false;
  }
  private own<T extends THREE.BufferGeometry>(geo:T){this.geometries.push(geo);return geo;}
  rebuildShip(){
    const table=this.shared.shipRoot.getObjectByName("Map_Surface_ChartTable");
    this.shared.shipRoot.updateWorldMatrix(true,true);
    if(table){const bounds=new THREE.Box3().setFromObject(table);this.chartOrigin.copy(bounds.getCenter(new THREE.Vector3()));this.chartOrigin.y=bounds.max.y+.025;this.chartLocal.copy(this.shared.shipRoot.worldToLocal(this.chartOrigin.clone()));this.chartScale=Math.min(bounds.getSize(new THREE.Vector3()).x/3.25,.8);}
    this.rescue.clear();this.rescue.add(this.people);this.boatGroups=[];
    const source=this.shared.shipRoot.getObjectByName("GRP_Boats");
    const boat=source?.children.find(child=>/Launch|Motor|Boat/.test(child.name)&&!child.name.includes("Falls"));
    if(boat){
      for(let i=0;i<2;i++){
        const group=new THREE.Group(),clone=boat.clone(true);group.add(clone);
        const box=new THREE.Box3().setFromObject(group);clone.position.sub(box.getCenter(new THREE.Vector3()));
        const size=box.getSize(new THREE.Vector3());group.scale.setScalar(8/Math.max(size.x,size.z,1));
        group.position.set(-25-i*14,1,-8+i*18);this.boatGroups.push(group);this.rescue.add(group);
      }
    }
  }
  prepare(cue:string,instant:boolean){
    const previous=this.cue;this.cue=cue;this.progress=instant?1:0;
    this.initial={...this.displayed};this.entryScale=this.mapScale;this.entryHeight=this.mapHeight;
    if(!cue.startsWith("S08")){this.originZ=this.shared.shipRoot.position.z;this.departureBase=this.originZ;}
    else if(!previous.startsWith("S08"))this.departureBase=this.shared.shipRoot.position.z;
    if(cue.startsWith("S01")||cue.startsWith("S02")){this.mapScale=1;this.mapHeight=0;this.departureBase=0;}
    this.shared.shipRoot.updateWorldMatrix(true,false);this.chartOrigin.copy(this.shared.shipRoot.localToWorld(this.chartLocal.clone()));
    this.sample(this.progress,instant);
  }
  sample(p:number,instant=false){
    this.progress=p;this.state=chapterState(this.cue,p);
    const targets=chapterState(this.cue,1),blend=instant?1:smooth(p);
    for(const key of ["map","coast","harbor","rescue"] as const)this.displayed[key]=this.initial[key]+(targets[key]-this.initial[key])*blend;
    // Visibility is preserved through entry; actors overlap while their materials / height evolve.
    this.map.group.visible=this.displayed.map>.001||this.cue.startsWith("S04");
    this.coast.visible=this.displayed.coast>.001;this.coast.position.set(0,-20*(1-this.displayed.coast),this.originZ);
    this.harbor.visible=this.displayed.harbor>.001;this.harbor.position.set(0,-8*(1-this.displayed.harbor),this.originZ);
    this.rescue.visible=this.displayed.rescue>.001;this.rescue.position.z=this.originZ;
    if(this.cue==="S04-02"){
      this.mapScale=this.entryScale+(105-this.entryScale)*phase(p,.04,.85);
      this.mapHeight=this.entryHeight+(65-this.entryHeight)*phase(p,.04,.85);
    }else if(this.cue==="S04-03"){this.mapScale=105;this.mapHeight=65;}
    else if(this.cue==="S05-01"){
      this.mapScale=this.entryScale+(145-this.entryScale)*phase(p,0,.45);
      this.mapHeight=this.entryHeight+(95-this.entryHeight)*phase(p,0,.45);
    }else if(this.cue==="S04-01"){this.mapScale=1;this.mapHeight=0;}
    this.map.group.position.copy(this.chartOrigin).add(new THREE.Vector3(0,this.mapHeight,0));
    this.map.group.scale.setScalar(Math.max(.001,this.chartScale*this.mapScale*this.displayed.map));
    this.map.sample(this.cue,p);
    this.rain.visible=this.cue.startsWith("S05");this.rain.position.z=this.originZ;
    if(this.cue.startsWith("S08"))this.shared.shipRoot.position.z=this.departureBase+legacyDistance(this.cue,p);
    const dummy=new THREE.Object3D();
    for(let i=0;i<24;i++){
      const t=phase(p,.1+(i%8)*.03,.72+(i%8)*.03);
      dummy.position.set(-25-(i%2)*14+(i%4)*.48,1.7,-8+(i%2)*18+Math.floor(i/4)*.43);
      if(this.cue==="S05-02")dummy.position.x+=t*8;
      dummy.scale.setScalar(this.displayed.rescue);dummy.updateMatrix();this.people.setMatrixAt(i,dummy.matrix);
    }
    this.people.instanceMatrix.needsUpdate=true;
    this.updateCaption();
  }
  cameraPose(cue:string,p:number):CameraPose|null{
    const center=this.chartOrigin.clone();
    if(cue==="S04-02"||cue==="S04-03"){
      const progress=cue==="S04-03"?1:phase(p,.04,.85);
      const height=65*progress,scale=this.chartScale*(1+104*progress);
      const orbit=cue==="S04-03"?p*.32:0;
      return {position:[center.x+scale*(.08+orbit),center.y+height+scale*2.5,center.z+scale*.5],lookAt:[center.x,center.y+height,center.z],fov:48,swayAmount:0};
    }
    if(cue==="S05-01"){
      const [ax,az]=projectMap(45.04,12.76),scale=this.chartScale*105;
      const focus=phase(p,0,.46),exit=phase(p,.46,1);
      const mapTarget=new THREE.Vector3(center.x+ax*scale,center.y+65,center.z+az*scale);
      const destination=new THREE.Vector3(-38,11,this.originZ+96);
      const camera=new THREE.Vector3(center.x,center.y+65+scale*2.5,center.z+scale*.5).lerp(mapTarget.clone().add(new THREE.Vector3(0,25,25)),focus).lerp(destination,exit);
      const look=center.clone().add(new THREE.Vector3(0,65,0)).lerp(mapTarget,focus).lerp(new THREE.Vector3(0,9,this.originZ+5),exit);
      return {position:camera.toArray() as [number,number,number],lookAt:look.toArray() as [number,number,number],fov:48-8*exit,swayAmount:0};
    }
    return null;
  }
  private updateCaption(){
    let title="",subtitle="",foot="";
    if(this.cue==="S05-01"){title="ADEN · JANUARY 1986";subtitle="Beyond royal ceremony";foot="Geographic reconstruction · storm and red water are visual metaphors";}
    if(this.cue==="S05-02"){title="450 evacuated · 17 January";subtitle="209 more · 19 January";foot="Selected lifts, not the final total · Hansard, 21 January 1986";}
    if(this.cue==="S07-01"){title="LEITH · EDINBURGH";subtitle="A new home · 5 May 1998";foot="Stylised harbor reconstruction";}
    if(this.cue==="S07-02"){title="A PALACE OPEN TO EVERYONE";subtitle="Opened to visitors · 19 October 1998";foot="Royal Yacht Britannia Trust";}
    const key=title+subtitle;
    if(key!==this.captionKey){this.captionKey=key;const ctx=this.captionCanvas.getContext("2d");if(ctx){ctx.clearRect(0,0,1800,280);ctx.textAlign="center";ctx.shadowColor=surfaceCss("shadow");ctx.shadowBlur=12;ctx.fillStyle=surfaceCss("lamp");ctx.font="58px Georgia";ctx.fillText(title,900,75);ctx.font="42px Georgia";ctx.fillText(subtitle,900,142);ctx.font="26px Georgia";ctx.fillText(foot,900,208);this.captionTexture.needsUpdate=true;}}
    this.caption.visible=!!title&&this.progress>.25;
    this.caption.scale.set(88,13.7,1);this.caption.position.set(0,this.cue.startsWith("S07")?49:36,this.originZ+15);
  }
  update(time:number){
    this.rain.position.y=-(time*18)%36;
    const flash=this.cue.startsWith("S05")?Math.max(0,Math.sin(time*1.17)-.995)*650:0;
    this.lightning.position.set(-90,55,this.originZ-100);this.lightning.intensity=flash;
    this.boatGroups.forEach((boat,i)=>{boat.position.y=1+Math.sin(time*.65+i)*.22;boat.rotation.z=Math.sin(time*.45+i)*.045;});
  }
  getState(){return {cueId:this.cue,progress:this.progress,actors:{...this.displayed},map:this.map.getState(),mapScale:this.mapScale,chartOrigin:this.chartOrigin.toArray(),coastSource:"Natural Earth 1:50m · stylised elevation",rescueBoats:this.boatGroups.length,representativePeople:24,archive1997Ready:false,finalDistance:this.shared.shipRoot.position.z-this.departureBase};}
  dispose(){this.map.dispose();for(const obj of [this.coast,this.harbor,this.rescue,this.rain,this.caption,this.lightning])obj.removeFromParent();this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
}