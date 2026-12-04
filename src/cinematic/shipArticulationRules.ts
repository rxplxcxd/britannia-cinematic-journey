import {clamp01} from "./signatureRules";
/** The recurring clock's stopped hands are exactly the original v3 15:01 pose. */
export function clockTravel(cue:string,progress:number,time:number) {
  if(cue==="S06-03")return 0;
  if(cue==="S06-02")return progress>=1?0:-((1-clamp01(progress))**3)*0.2;
  return time*Math.PI/1800;
}
export function clockApproach(start:number,progress:number){return start*((1-clamp01(progress))**3);}
export function isRoomCue(cue:string){return cue.startsWith("S03")||cue.startsWith("S06")||cue.startsWith("S04");}
export function assemblyExplodeOffset(value:unknown,amount:number):[number,number,number] {
  if(amount<=0)return [0,0,0];
  const v=Array.isArray(value)?value:[];
  return [0,1,2].map(i=>(typeof v[i]==="number"?v[i]:0)*clamp01(amount)) as [number,number,number];
}