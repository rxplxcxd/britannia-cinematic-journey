import {clamp01,phase} from "./signatureRules";

/** Only source-checked values and documented links; these are not a complete voyage itinerary. */
export const HISTORICAL_FACTS={nauticalMiles:1087623,officialVisits:968,overseasVisits:696,homeVisits:272,countries:135,portsMinimum:600,adenFirst:450,adenSecond:209} as const;
export const DOCUMENTED_PORTS=[
  {id:"portsmouth",label:"Portsmouth",lon:-1.108,lat:50.797},
  {id:"leith",label:"Leith",lon:-3.175,lat:55.989},
  {id:"malta",label:"Malta · 1954",lon:14.514,lat:35.898},
  {id:"ijmuiden",label:"IJmuiden · 1958",lon:4.59,lat:52.46},
  {id:"aden",label:"Aden area · 1986",lon:45.04,lat:12.76},
  {id:"djibouti",label:"Djibouti",lon:43.145,lat:11.6},
] as const;
export const DOCUMENTED_LINKS=[
  {from:"aden",to:"djibouti",label:"Evacuation · January 1986"},
  {from:"portsmouth",to:"leith",label:"Final relocation under tow · 1998"},
] as const;
export function projectMap(lon:number,lat:number,width=3.2):[number,number]{return [lon/360*width,-lat/360*width];}
export function legacyDistance(cue:string,p:number){return cue==="S08-01"?260*phase(p,.1,1):cue==="S08-02"?260+150*phase(p,0,1):0;}
export function chapterState(cue:string,p:number){
  const v=clamp01(p);
  return {map:cue==="S04-01"?phase(v,.45,1):cue.startsWith("S04")?1:cue==="S05-01"?1-phase(v,.15,.72):0,
    coast:cue==="S05-01"?phase(v,.2,.85):cue==="S05-02"?1:0,
    harbor:cue==="S07-01"?phase(v,.1,.85):cue==="S07-02"?1:cue==="S08-01"?1-phase(v,0,.6):0,
    rescue:cue==="S05-02"?phase(v,.12,.8):0,
    routes:cue==="S04-02"?phase(v,.1,.95):cue==="S04-03"?1:0,
    statistics:cue==="S04-03"?phase(v,.12,.85):0};
}
/** Sutherland-Hodgman geographic rectangle clip, preserving actual coastline vertices. */
export function clipGeographicRing(ring:number[][],bounds:[number,number,number,number]):[number,number][] {
  let points=ring.filter(p=>typeof p[0]==="number"&&typeof p[1]==="number").map(p=>[p[0]??0,p[1]??0] as [number,number]);
  for(const [axis,limit,greater] of [[0,bounds[0],true],[0,bounds[2],false],[1,bounds[1],true],[1,bounds[3],false]] as const){
    const output:[number,number][]=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];if(!a||!b)continue;
      const av=a[axis],bv=b[axis],ain=greater?av>=limit:av<=limit,bin=greater?bv>=limit:bv<=limit;
      if(ain)output.push(a);
      if(ain!==bin){const t=(limit-av)/(bv-av);const hit:[number,number]=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];hit[axis]=limit;output.push(hit);}
    }
    points=output;
  }
  return points;
}