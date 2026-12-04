import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {FlexibleRigging} from "../cinematic/FlexibleRigging";
describe("existing rigging lifecycle",()=>{
  it("keeps cables hidden before their assembly stage even when the module pass re-enables them",()=>{
    const geometry=new THREE.CylinderGeometry(.03,.03,5,6),material=new THREE.MeshStandardMaterial();
    const mesh=new THREE.Mesh(geometry,material),rigging=new FlexibleRigging(mesh);
    rigging.sample(0);expect(mesh.visible).toBe(false);
    mesh.visible=true;rigging.sample(0);expect(mesh.visible).toBe(false);
    rigging.sample(1);expect(mesh.visible).toBe(true);expect(mesh.geometry).toBe(geometry);
    rigging.dispose();geometry.dispose();material.dispose();
  });
});