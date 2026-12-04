import {describe,it,expect} from "vitest";
import {chapterState,clipGeographicRing,DOCUMENTED_LINKS,HISTORICAL_FACTS,legacyDistance,projectMap} from "../cinematic/narrativeRules";
describe("historical narrative participants",()=>{
  it("keeps nautical miles and official visit categories distinct",()=>{expect(HISTORICAL_FACTS.nauticalMiles).toBe(1087623);expect(HISTORICAL_FACTS.officialVisits).toBe(968);expect(HISTORICAL_FACTS.overseasVisits+HISTORICAL_FACTS.homeVisits).toBe(968);});
  it("shows the two selected Aden lifts without presenting their sum as an operation total",()=>{expect(HISTORICAL_FACTS.adenFirst).toBe(450);expect(HISTORICAL_FACTS.adenSecond).toBe(209);expect(Object.keys(HISTORICAL_FACTS)).not.toContain("adenTotal");});
  it("uses documented links only, not a fabricated world itinerary",()=>{expect(DOCUMENTED_LINKS).toHaveLength(2);expect(DOCUMENTED_LINKS[0]?.from).toBe("aden");expect(DOCUMENTED_LINKS[1]?.label).toContain("under tow");});
  it("projects east right and north toward the far side of the chart",()=>{expect(projectMap(180,90)).toEqual([1.6,-.8]);expect(projectMap(0,0)).toEqual([0,-0]);});
  it("clips actual coastline to bounds without out-of-range vertices",()=>{const points=clipGeographicRing([[-2,-2],[2,-2],[2,2],[-2,2]],[-1,-1,1,1]);expect(points).toHaveLength(4);for(const [x,y] of points){expect(Math.abs(x)).toBe(1);expect(Math.abs(y)).toBe(1);}});
  it("keeps the ship moving into the final sentence rather than hiding it",()=>{expect(legacyDistance("S08-01",0)).toBe(0);expect(legacyDistance("S08-01",1)).toBe(260);expect(legacyDistance("S08-02",0)).toBe(260);expect(legacyDistance("S08-02",1)).toBe(410);});
  it("resets map/coast/rescue/harbor actors deterministically",()=>{expect(chapterState("S05-02",1).rescue).toBe(1);expect(chapterState("S01-00",0)).toEqual({map:0,coast:0,harbor:0,rescue:0,routes:0,statistics:0});});
});