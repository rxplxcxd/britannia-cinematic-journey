import {clamp01,smooth} from "./signatureRules";

export const CAMERA_PACE={interior:4.8,exterior:15,arrivalHold:.9,moveFraction:.9} as const;
/** Beauty shots breathe; short connective moves no longer inflate the speech. */
export const MINIMUM_CUE_DURATION:Record<string,number>={
  "S01-01":7,"S01-02":10,"S01-03":4.5,
  "S02-01":6,"S02-02":18,"S02-03":12,
  "S03-01":5,"S03-02":4,"S03-03":4,
  "S04-01":4.5,"S04-02":5.5,"S04-03":5.5,
  "S05-01":6.5,"S05-02":5.5,
  "S06-01":4,"S06-02":4.5,"S06-03":6,
  "S07-01":5,"S07-02":5,
  "S08-01":16,"S08-02":8,
};
export function minimumCueDuration(cue:string,requested:number){return Math.max(requested,MINIMUM_CUE_DURATION[cue]??4.5);}
/** Brisk connections with a short settled end composition; the presenter still chooses the next cue. */
export function travelProgress(progress:number){return smooth(clamp01(progress)/CAMERA_PACE.moveFraction);}
export function travelDuration(length:number,requested:number,interior:boolean){
  return Math.max(requested,length*1.08/(interior?CAMERA_PACE.interior:CAMERA_PACE.exterior)/CAMERA_PACE.moveFraction+CAMERA_PACE.arrivalHold);
}
/** Fixed paper dimensions throughout route/statistic/Aden focus cues. No flying table. */
export function chartPlacement(){return {scale:1,height:0};}
/** Passage iris opens ahead of a structural crossing and shuts behind the same lens. */
export function passageRadius(distance:number){return 2.1*(1-smooth((Math.abs(distance)-.8)/3.2));}