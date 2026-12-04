import {describe,it,expect} from "vitest";
import {constructionState,departureState,throughGlass,partWindow,GLASS_CROSSING,DEPARTURE_DISTANCE} from "../cinematic/signatureRules";

describe("Britannia signature sequence",()=>{
  it("opens the working drawing with no finished ship",()=>{
    expect(constructionState(0)).toEqual({progress:0,lines:0,steel:0,plates:0,decks:0,details:0,plan:1});
  });
  it("lifts lines and steel before plates, decks and masts",()=>{
    const state=constructionState(0.23);
    expect(state.lines).toBe(1);expect(state.steel).toBeGreaterThan(0);expect(state.plates).toBe(0);expect(state.decks).toBe(0);expect(state.details).toBe(0);
    expect(partWindow("Deck_Main")[0]).toBe(0.55);expect(partWindow("Mast_Fore")[0]).toBe(0.82);
  });
  it("ends construction with all parts completed and drawing removed",()=>{
    expect(constructionState(1)).toEqual({progress:1,lines:1,steel:1,plates:1,decks:1,details:1,plan:0});
    expect(partWindow("Propeller_Starboard",150)[1]).toBeLessThan(1);
  });
  it("opens the gates and floods before Britannia moves",()=>{
    const state=departureState(0.28);expect(state.gate).toBe(1);expect(state.flood).toBe(1);expect(state.distance).toBe(0);
  });
  it("moves the actual ship clear of the drydock at departure completion",()=>{
    expect(DEPARTURE_DISTANCE).toBe(190);expect(departureState(1).distance).toBe(190);
    expect(departureState(1).distance-125.7/2).toBeGreaterThan(86);
  });
  it("maps both physical sides through the same portal plane without a perspective discontinuity",()=>{
    expect(GLASS_CROSSING).toBe(0.32);
    expect(throughGlass([8,4.6,20],[8,4.6,20],1)).toEqual([-0,10,108]);
    expect(throughGlass([9,4.6,20],[8,4.6,20],1)).toEqual([-0,10,109]);
    expect(throughGlass([-9,4.6,20],[-8,4.6,20],-1)).toEqual([0,10,109]);
    expect(throughGlass([8,4.6,21],[8,4.6,20],1)).toEqual([-1,10,108]);
  });
  it("resets construction and departure exactly after a completed run",()=>{
    constructionState(1);departureState(1);
    expect(constructionState(0).plan).toBe(1);expect(constructionState(0).plates).toBe(0);
    expect(departureState(0)).toEqual({gate:0,flood:0,distance:0,wake:0});
  });
  it("the portal mapping is a rotation, not a mirrored coordinate frame",()=>{
    for(const side of [-1,1]){
      const origin=throughGlass([0,0,0],[0,0,0],side);
      const axes=([[1,0,0],[0,1,0],[0,0,1]] as [number,number,number][]).map(p=>throughGlass(p,[0,0,0],side).map((n,i)=>n-(origin[i]??0)));
      const a=axes[0],b=axes[1],c=axes[2];if(!a||!b||!c)throw new Error("Missing basis");
      const determinant=(a[0]??0)*((b[1]??0)*(c[2]??0)-(b[2]??0)*(c[1]??0))-(a[1]??0)*((b[0]??0)*(c[2]??0)-(b[2]??0)*(c[0]??0))+(a[2]??0)*((b[0]??0)*(c[1]??0)-(b[1]??0)*(c[0]??0));
      expect(determinant).toBe(1);
    }
  });
});