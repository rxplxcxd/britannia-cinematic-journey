import {describe,it,expect,vi} from "vitest";
import * as THREE from "three";
import {StructuralPassage} from "../cinematic/StructuralPassage";
import {CameraRoute} from "../core/CameraRoute";
vi.mock("../cinematic/palette",()=>({surfaceColor:()=>new THREE.Color()}));
describe("model-derived structural passages",()=>{
  it("detects a real wall along the route, opens at the crossing and restores its source material",()=>{
    const root=new THREE.Group(),material=new THREE.MeshStandardMaterial();
    const wall=new THREE.Mesh(new THREE.BoxGeometry(10,10,.2),material);wall.name="Partitions_UpperDeck";wall.position.z=5;root.add(wall);
    const passage=new StructuralPassage(root);
    const route=new CameraRoute({position:[0,0,0],lookAt:[0,0,10],fov:44},new THREE.Quaternion(),[{position:[0,0,10],lookAt:[0,0,20],fov:44}],8,true);
    passage.prepare(route);expect(passage.getState().crossings.length).toBeGreaterThan(0);
    expect(passage.getState().crossings[0]?.part).toBe("Partitions_UpperDeck");
    passage.sample(.5);expect(passage.getState().active).toBeGreaterThan(0);
    passage.sample(1);expect(passage.getState().active).toBe(0);
    passage.sample(.5,true);expect(passage.getState().active).toBe(0);
    passage.prepare(null);expect(passage.getState().crossings).toHaveLength(0);
    passage.dispose();expect(wall.material).toBe(material);wall.geometry.dispose();material.dispose();
  });
  it("does not open walls when the authored route goes alongside instead of through them",()=>{
    const root=new THREE.Group(),wall=new THREE.Mesh(new THREE.BoxGeometry(10,10,.2),new THREE.MeshStandardMaterial());wall.name="Hull_Block_01";wall.position.z=5;root.add(wall);
    const passage=new StructuralPassage(root),route=new CameraRoute({position:[12,0,0],lookAt:[0,0,5],fov:44},new THREE.Quaternion(),[{position:[12,0,10],lookAt:[0,0,5],fov:44}],8,false);
    passage.prepare(route);expect(passage.getState().crossings).toHaveLength(0);passage.dispose();wall.geometry.dispose();(wall.material as THREE.Material).dispose();
  });
});