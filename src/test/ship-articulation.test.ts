import {describe,it,expect} from "vitest";
import {clockTravel,clockApproach,isRoomCue,assemblyExplodeOffset} from "../cinematic/shipArticulationRules";
import {v3PartWindow} from "../cinematic/constructionMotion";
describe("v3 presentation rules",()=>{
  it("the recurring clock stops exactly at the supplied 15:01 pose in S06-03",()=>{
    expect(clockTravel("S06-03",0,0)).toBe(0);expect(clockTravel("S06-03",1,120)).toBe(0);
    expect(clockTravel("S06-02",0,10)).toBe(-.2);expect(clockTravel("S06-02",1,10)).toBe(0);
  });
  it("full interiors stay available for all room chapters and chart entry",()=>{
    expect(isRoomCue("S03-01")).toBe(true);expect(isRoomCue("S06-03")).toBe(true);expect(isRoomCue("S04-01")).toBe(true);expect(isRoomCue("S02-02")).toBe(false);
  });
  it("the minute hand advances monotonically and slows from its actual entry without jumping",()=>{
    expect(clockTravel("S03-03",1,60)).toBeCloseTo(Math.PI/30);
    expect(clockApproach(.073,0)).toBe(.073);expect(clockApproach(.073,1)).toBe(0);
    expect(clockApproach(.073,.5)).toBeLessThan(clockApproach(.073,.4));
  });
  it("exploded views restore exact local positions at reset",()=>{
    expect(assemblyExplodeOffset([2,6,-3],.5)).toEqual([1,3,-1.5]);expect(assemblyExplodeOffset([2,6,-3],0)).toEqual([0,0,0]);
  });
  it("v3 funnel, masts and interiors have distinct assembly stages completing before reveal",()=>{
    expect(v3PartWindow("Funnel","funnel","funnel")).toEqual([.76,.86]);expect(v3PartWindow("Mast_Fore","masts","mast")).toEqual([.82,.92]);
    expect(v3PartWindow("Clock_Case","interior","upper")).toEqual([.75,.88]);
  });
});