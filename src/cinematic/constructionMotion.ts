import { clamp01, mixPoint, phase, type Point3 } from "./signatureRules";

export type AssemblyKind = "steel" | "wood" | "support" | "rail" | "frame" | "glass" | "structure" | "mast";
/** v3 part groups are asset metadata, not a new coordinate system. All stages settle before reveal. */
export function v3PartWindow(name:string,group:unknown,level:unknown):[number,number] {
  if(group==="decks")return name==="Deck_Main"?[0.46,0.55]:level==="shelter"?[0.58,0.65]:[0.65,0.73];
  if(group==="superstructure")return level==="shelter"?[0.58,0.69]:level==="bridge"?[0.72,0.82]:[0.65,0.76];
  if(group==="funnel")return [0.76,0.86];
  if(group==="masts")return [0.82,0.92];
  if(group==="interior")return [0.75,0.88];
  if(group==="propulsion")return [0.38,0.54];
  if(group==="hull")return [0.5,0.64];
  if(group==="boats")return [0.86,0.97];
  return [0.84,0.98];
}
export function cubic(a: Point3, b: Point3, c: Point3, d: Point3, value: number): Point3 {
  const p=clamp01(value),q=1-p;
  return [0,1,2].map(i => {
    const ai=a[i]??0,bi=b[i]??0,ci=c[i]??0,di=d[i]??0;
    return q*q*q*ai+3*q*q*p*bi+3*q*p*p*ci+p*p*p*di;
  }) as Point3;
}

export function materialWindow(kind: AssemblyKind, spread: number, level = 0): [number,number] {
  const s=clamp01(spread);
  switch(kind) {
    case "steel":return [0.24+s*0.14,0.45+s*0.14];
    case "wood":return [0.55+level*0.075+s*0.075,0.68+level*0.075+s*0.075];
    case "support":return [0.83+s*0.07,0.9+s*0.055];
    case "rail":return [0.87+s*0.04,0.94+s*0.035];
    case "frame":return [0.69+level*0.04+s*0.035,0.8+level*0.04+s*0.035];
    case "glass":return [0.77+level*0.04+s*0.025,0.85+level*0.04+s*0.025];
    case "mast":return [0.8+s*0.04,0.88+s*0.04];
    default:return [0.61+level*0.07+s*0.03,0.71+level*0.07+s*0.03];
  }
}

/** Flexible existing stays/shrouds, not invented sailing rig: endpoints settle to the source asset exactly. */
export function cablePoint(a: Point3,b: Point3,t: number,progress: number,seed = 0): Point3 {
  const p=clamp01(progress),u=clamp01(t),rest=mixPoint(a,b,u);
  if(p===1)return rest;
  const bend=Math.sin(Math.PI*u),release=1-p;
  const length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const arc=Math.min(10,length*0.16)*release;
  const flutter=Math.sin(u*Math.PI*3+seed+p*7)*release*release*0.45;
  return [rest[0]+bend*(arc*Math.cos(seed)+flutter),rest[1]+bend*(arc*0.6+flutter),rest[2]+bend*(arc*Math.sin(seed)+flutter)];
}

export const CONSTRUCTION_CAMERAS = [
  {at:0,position:[12,-2.8,76] as Point3,lookAt:[0,-4.4,24] as Point3,fov:48},
  {at:0.22,position:[15,3.5,73] as Point3,lookAt:[0,1,22] as Point3,fov:52},
  {at:0.48,position:[24,8,79] as Point3,lookAt:[0,8,14] as Point3,fov:54},
  {at:0.73,position:[30,15,86] as Point3,lookAt:[0,13,12] as Point3,fov:53},
  {at:0.9,position:[37,22,99] as Point3,lookAt:[0,17,10] as Point3,fov:50},
  {at:1,position:[42,22,106] as Point3,lookAt:[0,15,8] as Point3,fov:46},
] as const;

/** C1-continuous Hermite camera spline; tracks remain inside the drydock entrance sightline. */
export function constructionCamera(progress: number) {
  const p=clamp01(progress);
  let index=0;
  while(index<CONSTRUCTION_CAMERAS.length-2 && p>(CONSTRUCTION_CAMERAS[index+1]?.at??1))index++;
  const a=CONSTRUCTION_CAMERAS[index],b=CONSTRUCTION_CAMERAS[index+1];
  if(!a||!b)return CONSTRUCTION_CAMERAS[0];
  const u=(p-a.at)/(b.at-a.at),u2=u*u,u3=u2*u;
  const before=CONSTRUCTION_CAMERAS[Math.max(0,index-1)]??a;
  const after=CONSTRUCTION_CAMERAS[Math.min(CONSTRUCTION_CAMERAS.length-1,index+2)]??b;
  const interpolate=(field:"position"|"lookAt"):Point3=>[0,1,2].map(i=>{
    const av=a[field][i]??0,bv=b[field][i]??0;
    const ma=(bv-(before[field][i]??0))/(b.at-before.at)*(b.at-a.at);
    const mb=((after[field][i]??0)-av)/(after.at-a.at)*(b.at-a.at);
    return (2*u3-3*u2+1)*av+(u3-2*u2+u)*ma+(-2*u3+3*u2)*bv+(u3-u2)*mb;
  }) as Point3;
  return {position:interpolate("position"),lookAt:interpolate("lookAt"),fov:a.fov+(b.fov-a.fov)*phase(u,0,1)};
}