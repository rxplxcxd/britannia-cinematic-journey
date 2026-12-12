import * as THREE from "three";
import original from "../assets/britannia_1997_original.jpeg.asset.json";
import {phase} from "./signatureRules";
import {surfaceCss,surfaceColor} from "./palette";
import type {SharedObjects} from "../core/SharedObjects";
import {publicAsset} from "../lib/public-asset";

/** Deliberate archival destination: original pixels, no recoloring, image warp or invented photo. */
export class ArchiveMoment {
  readonly group=new THREE.Group();
  readonly escorts=new THREE.Group();
  private material=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false});
  private picture=new THREE.Mesh(new THREE.PlaneGeometry(2157/1618*3,3),this.material);
  private credit:THREE.Sprite;
  private creditMaterial:THREE.SpriteMaterial;
  private textures:THREE.Texture[]=[];
  private ready=false;
  private opacity=0;
  private initialOpacity=0;
  private cue="";
  private p=0;
  private boats:THREE.Group[]=[];
  private disposed=false;
  constructor(scene:THREE.Scene,private camera:THREE.PerspectiveCamera,private shared:SharedObjects){
    this.group.name="UNALTERED_CROWN_ARCHIVE_DESTINATION";this.picture.renderOrder=900;
    const canvas=document.createElement("canvas");canvas.width=2000;canvas.height=160;const ctx=canvas.getContext("2d");
    if(ctx){ctx.fillStyle=surfaceCss("lamp");ctx.shadowColor=surfaceCss("shadow");ctx.shadowBlur=9;ctx.font="52px Georgia";ctx.textAlign="center";
      ctx.fillText("© Crown Copyright 1997 · UK Ministry of Defence · OGL v3.0",1000,65);
      ctx.font="42px Georgia";ctx.fillText("Photographer unknown · Hampshire Prints",1000,128);}
    const creditTexture=new THREE.CanvasTexture(canvas);creditTexture.colorSpace=THREE.SRGBColorSpace;this.textures.push(creditTexture);
    this.creditMaterial=new THREE.SpriteMaterial({map:creditTexture,transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false});
    this.credit=new THREE.Sprite(this.creditMaterial);this.credit.renderOrder=901;
    this.group.add(this.picture,this.credit);scene.add(this.group,this.escorts);this.group.visible=this.escorts.visible=false;
    new THREE.TextureLoader().load(original.url,texture=>{
      if(this.disposed){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;this.textures.push(texture);this.material.map=texture;this.material.needsUpdate=true;this.ready=true;
    });
  }
  rebuildShip(){
    this.escorts.clear();this.boats=[];
    const group=this.shared.shipRoot.getObjectByName("GRP_Boats");
    const source=group?.children.find(child=>/Launch|Motor|Boat/.test(child.name)&&!child.name.includes("Falls"));
    if(!source)return;
    const positions=[[-28,36],[-37,10],[-29,-26],[25,25],[31,-8],[38,-48],[-13,105],[26,97],[-55,72]];
    for(const pair of positions){const x=pair[0],z=pair[1];if(x===undefined||z===undefined)continue;
      const boat=new THREE.Group(),clone=source.clone(true);boat.add(clone);
      const bounds=new THREE.Box3().setFromObject(boat),size=bounds.getSize(new THREE.Vector3());clone.position.sub(bounds.getCenter(new THREE.Vector3()));
      boat.scale.setScalar(5/Math.max(size.x,size.z,1));boat.position.set(x,.7,z);boat.userData["baseZ"]=z;
      this.boats.push(boat);this.escorts.add(boat);
    }
  }
  prepare(cue:string){this.initialOpacity=this.opacity;this.cue=cue;this.p=0;}
  sample(p:number){
    this.p=p;
    this.opacity=this.cue==="S06-03"?phase(p,.78,.98):this.cue==="S07-01"?this.initialOpacity*(1-phase(p,.08,.38)):this.initialOpacity*(1-phase(p,0,.2));
    this.material.opacity=this.opacity;this.creditMaterial.opacity=this.opacity;
    this.group.visible=this.ready&&this.opacity>.001;
    this.escorts.visible=this.cue==="S06-03"&&p>.48&&this.opacity<.999||this.cue==="S07-01"&&p<.45;
    this.escorts.position.z=this.shared.shipRoot.position.z;
  }
  update(time:number){
    // Compose the authentic 4:3 original inside the viewport, preserving every source pixel.
    const distance=2,visibleHeight=2*Math.tan(THREE.MathUtils.degToRad(this.camera.fov)/2)*distance;
    const visibleWidth=visibleHeight*this.camera.aspect,scale=Math.min(visibleWidth/(2157/1618*3),visibleHeight/3);
    this.group.position.copy(this.camera.position);this.group.quaternion.copy(this.camera.quaternion);
    this.picture.position.set(0,0,-distance);this.picture.scale.setScalar(scale);
    this.credit.position.set(0,-visibleHeight*.46,-1.98);this.credit.scale.set(visibleWidth*.95,visibleWidth*.076,1);
    this.boats.forEach((boat,i)=>{boat.position.y=.7+Math.sin(time*.8+i)*.14;boat.rotation.z=Math.sin(time*.7+i)*.03;});
  }
  getState(){return {ready:this.ready,opacity:this.opacity,originalUnaltered:true,source:"Hampshire Prints",license:"Crown Copyright 1997 · MOD · OGL v3.0 (user-supplied)",escortReconstruction:this.boats.length};}
  dispose(){this.disposed=true;this.group.removeFromParent();this.escorts.removeFromParent();this.picture.geometry.dispose();this.material.dispose();this.creditMaterial.dispose();this.textures.forEach(t=>t.dispose());}
}