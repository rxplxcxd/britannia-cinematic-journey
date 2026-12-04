import {describe,it,expect} from "vitest";
import {chartPlacement,travelProgress,travelDuration,passageRadius,minimumCueDuration} from "../cinematic/cameraTravelRules";
import {CameraRoute} from "../core/CameraRoute";
import * as THREE from "three";
describe("deliberate camera travel",()=>{
  it("keeps the map on the table throughout every map cue",()=>{expect(chartPlacement()).toEqual({scale:1,height:0});});
  it("allows time to admire the ship and settles before the cue ends",()=>{expect(travelProgress(.88)).toBe(1);expect(travelProgress(1)).toBe(1);expect(travelDuration(120,3.2,false)).toBeGreaterThan(24);});
  it("slows interior routes more than exterior routes",()=>{expect(travelDuration(30,3,true)).toBeGreaterThan(travelDuration(30,3,false));});
  it("slows the hull track, portal and final departure rather than retaining racing timings",()=>{expect(minimumCueDuration("S01-02",4.4)).toBe(18);expect(minimumCueDuration("S02-01",7.5)).toBe(14);expect(minimumCueDuration("S08-01",4.8)).toBe(30);});
  it("opens ahead of a wall crossing and restores the wall behind the lens",()=>{expect(passageRadius(0)).toBe(2.1);expect(passageRadius(2)).toBeGreaterThan(0);expect(passageRadius(4)).toBe(0);expect(passageRadius(-4)).toBe(0);});
  it("inherits the exact entry and uses distance rather than waypoint count",()=>{
    const route=new CameraRoute({position:[0,0,0],lookAt:[0,0,-1],fov:44},new THREE.Quaternion(),[{position:[0,0,1],lookAt:[0,0,-1],fov:44},{position:[0,0,80],lookAt:[0,0,-1],fov:44}],3,false);
    expect(route.sample(0).pose.position).toEqual([0,0,0]);expect(route.sample(1).pose.position[2]).toBeCloseTo(80);expect(route.sample(.44).pose.position[2]).toBeCloseTo(40,0);
  });
  it("keeps narrow corridor splines from bowing into the surrounding cabins",()=>{
    const route=new CameraRoute({position:[3.6,7,-30],lookAt:[0,7,-20],fov:44},new THREE.Quaternion(),[{position:[0,7,-23],lookAt:[0,7,10],fov:44},{position:[0,7,14],lookAt:[0,7,24],fov:44},{position:[0,4,36],lookAt:[0,4,40],fov:44}],8,true);
    for(let i=0;i<100;i++){const pos=route.curve.getPoint(i/100);if(pos.z>-20&&pos.z<12)expect(Math.abs(pos.x)).toBeLessThan(.2);}
  });
});