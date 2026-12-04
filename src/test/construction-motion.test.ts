import {describe,it,expect} from "vitest";
import {cablePoint,constructionCamera,cubic,materialWindow} from "../cinematic/constructionMotion";

describe("material-aware Britannia refinement",()=>{
  it("starts near the drydock floor and rises with the growing ship into a closer reveal",()=>{
    expect(constructionCamera(0).position).toEqual([12,-2.8,76]);
    expect(constructionCamera(0.48).position[1]).toBe(8);
    expect(constructionCamera(0.48).position[2]).toBe(79);
    expect(constructionCamera(1).position).toEqual([42,22,106]);
  });
  it("camera remains outside hull and inside the entrance sightline throughout construction",()=>{
    for(let i=0;i<=100;i++) {
      const pose=constructionCamera(i/100);
      expect(pose.position[2]).toBeGreaterThan(70);
      expect(Math.abs(pose.position[0])).toBeLessThanOrEqual(49);
      expect(pose.position[1]).toBeGreaterThanOrEqual(-2.8);
    }
  });
  it("steel and planks have distinct assembly windows, supports precede rails",()=>{
    expect(materialWindow("steel",0)).toEqual([0.24,0.45]);
    expect(materialWindow("wood",0)).toEqual([0.55,0.68]);
    expect(materialWindow("support",0)[0]).toBeLessThan(materialWindow("rail",0)[0]);
    expect(materialWindow("frame",0)[1]).toBeLessThan(materialWindow("glass",0)[1]);
  });
  it("curved approach ends at the exact attachment position",()=>{
    expect(cubic([10,4,3],[7,8,2],[1,2,0],[0,0,0],0)).toEqual([10,4,3]);
    expect(cubic([10,4,3],[7,8,2],[1,2,0],[0,0,0],1)).toEqual([0,0,0]);
    expect(cubic([10,4,3],[7,8,2],[1,2,0],[0,0,0],0.5)[1]).toBeGreaterThan(2);
  });
  it("existing rigging flexes between unchanged endpoints and tightens to source rest shape",()=>{
    const a:[number,number,number]=[0,31.5,17],b:[number,number,number]=[6.2,12.55,19];
    expect(cablePoint(a,b,0,0.3)).toEqual(a);expect(cablePoint(a,b,1,1)).toEqual(b);
    expect(cablePoint(a,b,0.5,1)).toEqual([3.1,22.025,18]);
    expect(cablePoint(a,b,0.5,0.2)[1]).toBeGreaterThan(22.025);
  });
});