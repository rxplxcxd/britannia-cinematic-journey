import {clamp01,smooth} from "./signatureRules";

export const CAMERA_PACE={interior:2.4,exterior:9,arrivalHold:1.8,moveFraction:.88} as const;
export const MINIMUM_CUE_DURATION:Record<string,number>={"S01-01":9,"S01-02":18,"S01-03":7,"S02-01":14,"S02-02":30,"S02-03":24,"S05-02":9,"S06-02":8,"S07-01":12,"S08-01":30,"S08-02":20};
export function minimumCueDuration(cue:string,requested:number){return Math.max(requested,MINIMUM_CUE_DURATION[cue]??7);}
/** Calm travel, with a settled end composition; presenter still chooses the next cue. */
export function travelProgress(progress:number){return smooth(clamp01(progress)/CAMERA_PACE.moveFraction);}
export function travelDuration(length:number,requested:number,interior:boolean){
  return Math.max(requested,length*1.5/(interior?CAMERA_PACE.interior:CAMERA_PACE.exterior)/CAMERA_PACE.moveFraction+CAMERA_PACE.arrivalHold);
}
/** Fixed paper dimensions throughout route/statistic/Aden focus cues. No flying table. */
export function chartPlacement(){return {scale:1,height:0};}
/** Passage iris opens ahead of a structural crossing and shuts behind the same lens. */
export function passageRadius(distance:number){return 2.1*(1-smooth((Math.abs(distance)-.8)/3.2));}