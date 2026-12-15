import * as THREE from "three";
import {atlasLandGeometry} from "./atlasGeometry";
import {animatedFactValue,DOCUMENTED_LINKS,DOCUMENTED_PORTS,HISTORICAL_FACTS,projectMap,threadReveal} from "./narrativeRules";
import {grainTexture,surfaceColor,surfaceCss} from "./palette";
import {phase} from "./signatureRules";

/** Geographic ink, physical red threads and animated statistics remain on the v3 chart table. */
export class CartographicWorld {
  readonly group=new THREE.Group();
  private geometries:THREE.BufferGeometry[]=[];
  private materials:THREE.Material[]=[];
  private textures:THREE.Texture[]=[];
  private routes:THREE.Mesh[]=[];
  private markers:THREE.Mesh[]=[];
  private labels:THREE.Mesh[]=[];
  private stats:THREE.Mesh;
  private statsCanvas:HTMLCanvasElement;
  private statsTexture:THREE.CanvasTexture;
  private statsStep=-1;
  private statsMaterial:THREE.MeshBasicMaterial;
  private caption:THREE.Mesh;
  private photo:THREE.Mesh;
  private photoMaterial:THREE.MeshBasicMaterial;
  private photoReady=false;
  constructor(photoUrl:string){
    this.group.name="PHYSICAL_NATURAL_EARTH_CHART";
    const paper=grainTexture("lamp","paper");this.textures.push(paper);
    const mat=new THREE.MeshStandardMaterial({map:paper,roughness:.92});this.materials.push(mat);
    const board=new THREE.Mesh(this.own(new THREE.BoxGeometry(3.25,.018,1.65)),mat);board.position.y=-.018;this.group.add(board);
    const landMat=new THREE.MeshStandardMaterial({color:surfaceColor("concrete"),roughness:.88,metalness:.04});this.materials.push(landMat);
    const land=new THREE.Mesh(this.own(atlasLandGeometry()),landMat);this.group.add(land);
    const gridPoints:THREE.Vector3[]=[];
    for(let lon=-180;lon<=180;lon+=30){const x=projectMap(lon,0)[0];gridPoints.push(new THREE.Vector3(x,.004,-.8),new THREE.Vector3(x,.004,.8));}
    for(let lat=-90;lat<=90;lat+=30){const z=projectMap(0,lat)[1];gridPoints.push(new THREE.Vector3(-1.6,.004,z),new THREE.Vector3(1.6,.004,z));}
    const gridMat=new THREE.LineBasicMaterial({color:surfaceColor("ink"),transparent:true,opacity:.18});this.materials.push(gridMat);
    this.group.add(new THREE.LineSegments(this.own(new THREE.BufferGeometry().setFromPoints(gridPoints)),gridMat));
    const markerGeo=this.own(new THREE.CylinderGeometry(.015,.015,.035,12));
    const markerMat=new THREE.MeshBasicMaterial({color:surfaceColor("route"),toneMapped:false});this.materials.push(markerMat);
    for(const port of DOCUMENTED_PORTS){
      const [x,z]=projectMap(port.lon,port.lat);
      const marker=new THREE.Mesh(markerGeo,markerMat);marker.position.set(x,.035,z);this.markers.push(marker);this.group.add(marker);
      const label=this.label(port.label);label.position.set(x,.03,z);label.scale.set(.31,.055,1);this.labels.push(label);this.group.add(label);
    }
    for(const link of DOCUMENTED_LINKS){
      const a=DOCUMENTED_PORTS.find(port=>port.id===link.from),b=DOCUMENTED_PORTS.find(port=>port.id===link.to);if(!a||!b)continue;
      const [ax,az]=projectMap(a.lon,a.lat),[bx,bz]=projectMap(b.lon,b.lat);
      const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(ax,.04,az),new THREE.Vector3(ax,.16,az),new THREE.Vector3(bx,.16,bz),new THREE.Vector3(bx,.04,bz));
      const lineMat=new THREE.MeshBasicMaterial({color:surfaceColor("route"),toneMapped:false});this.materials.push(lineMat);
      // A real low-poly cord, not a barely visible one-pixel line.
      const line=new THREE.Mesh(this.own(new THREE.TubeGeometry(curve,80,.009,5,false)),lineMat);this.routes.push(line);this.group.add(line);
    }
    this.caption=this.label("2 DOCUMENTED LINKS");this.caption.position.set(0,.025,.72);this.caption.scale.set(1.35,.065,1);this.group.add(this.caption);
    this.statsCanvas=document.createElement("canvas");this.statsCanvas.width=1400;this.statsCanvas.height=220;
    this.statsTexture=new THREE.CanvasTexture(this.statsCanvas);this.statsTexture.colorSpace=THREE.SRGBColorSpace;this.textures.push(this.statsTexture);
    this.statsMaterial=new THREE.MeshBasicMaterial({map:this.statsTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide});this.materials.push(this.statsMaterial);
    this.stats=new THREE.Mesh(this.own(new THREE.PlaneGeometry(2.6,.4)),this.statsMaterial);this.stats.rotation.x=-Math.PI/2;this.stats.position.set(0,.08,.5);this.group.add(this.stats);
    this.photoMaterial=new THREE.MeshBasicMaterial({transparent:true,opacity:0,side:THREE.DoubleSide});this.materials.push(this.photoMaterial);
    this.photo=new THREE.Mesh(this.own(new THREE.PlaneGeometry(.58,.39)),this.photoMaterial);this.photo.position.set(-1.13,.025,-.48);this.photo.rotation.x=-Math.PI/2;this.group.add(this.photo);
    new THREE.TextureLoader().load(photoUrl,texture=>{texture.colorSpace=THREE.SRGBColorSpace;this.textures.push(texture);this.photoMaterial.map=texture;this.photoMaterial.needsUpdate=true;this.photoReady=true;});
  }
  private own<T extends THREE.BufferGeometry>(geo:T){this.geometries.push(geo);return geo;}
  private label(text:string){
    const canvas=document.createElement("canvas");canvas.width=1400;canvas.height=128;const ctx=canvas.getContext("2d");
    if(ctx){ctx.fillStyle=surfaceCss("shadow");ctx.font="44px Georgia";ctx.textAlign="center";ctx.fillText(text,700,78);}
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;this.textures.push(texture);
    const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide});this.materials.push(material);
    const label=new THREE.Mesh(this.own(new THREE.PlaneGeometry(1,1)),material);label.rotation.x=-Math.PI/2;return label;
  }
  sample(cue:string,p:number){
    this.routes.forEach((line,i)=>{
      const reveal=threadReveal(cue,p,i),count=line.geometry.index?.count??line.geometry.attributes["position"]?.count??0;
      line.visible=reveal>.001;line.geometry.setDrawRange(0,Math.floor(count*reveal/6)*6);
    });
    this.markers.forEach((marker,i)=>{const v=phase(cue==="S04-01"?p:1,.35+i*.055,.58+i*.055);marker.scale.setScalar(v);});
    this.labels.forEach((label,i)=>{
      const reveal=cue==="S04-01"?0:cue==="S04-02"?phase(p,.12+i*.045,.38+i*.045):1;
      label.visible=reveal>.001;label.position.y=.03+.045*(1-reveal);
      (label.material as THREE.MeshBasicMaterial).opacity=reveal;
    });
    this.caption.visible=cue==="S04-02"&&p>.08;
    (this.caption.material as THREE.MeshBasicMaterial).opacity=phase(p,.08,.3);
    const progress=cue==="S04-03"?phase(p,.12,.85):0;
    this.stats.visible=progress>0;this.statsMaterial.opacity=phase(progress,0,.2);this.stats.position.y=.08+.05*(1-phase(progress,0,.3));
    const step=Math.floor(progress*100);
    if(step!==this.statsStep){this.statsStep=step;const ctx=this.statsCanvas.getContext("2d");if(ctx){ctx.clearRect(0,0,1400,220);ctx.fillStyle=surfaceCss("lamp");ctx.fillRect(0,0,1400,220);ctx.fillStyle=surfaceCss("shadow");ctx.textAlign="center";
      ctx.font="68px Georgia";ctx.fillText(`${animatedFactValue(HISTORICAL_FACTS.officialVisits,progress)} OFFICIAL VISITS`,700,78);
      ctx.font="36px Georgia";ctx.fillText(`${animatedFactValue(HISTORICAL_FACTS.nauticalMiles,progress).toLocaleString("en-GB")} NAUTICAL MILES  ·  ${animatedFactValue(HISTORICAL_FACTS.countries,progress)} COUNTRIES`,700,140);
      ctx.font="30px Georgia";ctx.fillText(`${animatedFactValue(HISTORICAL_FACTS.portsMinimum,progress)}+ PORTS`,700,196);this.statsTexture.needsUpdate=true;}}
    this.photo.visible=this.photoReady&&cue==="S04-03";this.photoMaterial.opacity=phase(p,.3,.75);
  }
  getState(){return {geographicSource:"Natural Earth · public domain",documentedLinks:this.routes.length,routeDrawCounts:this.routes.map(r=>r.geometry.drawRange.count),threadStyle:"red-cord",photo1958Ready:this.photoReady};}
  dispose(){this.group.removeFromParent();this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());this.textures.forEach(t=>t.dispose());}
}
