import * as THREE from "three";
import {feature} from "topojson-client";
import type {Topology,GeometryCollection} from "topojson-specification";
import worldData from "world-atlas/land-110m.json";
import coastData from "world-atlas/land-50m.json";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {ADEN_COAST,clipGeographicRing,projectMap} from "./narrativeRules";

function rings(data:unknown):number[][][]{
  const topology=data as Topology<{land:GeometryCollection}>;
  const result=feature(topology,topology.objects.land);
  const features="features" in result?result.features:[result];
  const output:number[][][]=[];
  for(const item of features){const geom=item.geometry;
    if(geom?.type==="Polygon"){const ring=geom.coordinates[0];if(ring)output.push(ring);}
    if(geom?.type==="MultiPolygon")for(const polygon of geom.coordinates){const ring=polygon[0];if(ring)output.push(ring);}
  }
  return output;
}
export function atlasLandGeometry(coast=false):THREE.BufferGeometry{
  const geometries:THREE.BufferGeometry[]=[];
  for(const source of rings(coast?coastData:worldData)){
    const ring=coast?clipGeographicRing(source,[42,11,46,14.5]):source;
    if(ring.length<3)continue;
    const points=ring.map(p=>coast?new THREE.Vector2(((p[0]??45.04)-45.04)*400,((p[1]??12.76)-12.76)*400):new THREE.Vector2(...projectMap(p[0]??0,-(p[1]??0))));
    const shape=new THREE.Shape(points);
    const geo=new THREE.ExtrudeGeometry(shape,{depth:coast?ADEN_COAST.depth:.014,bevelEnabled:false,steps:1});
    geo.rotateX(-Math.PI/2);geometries.push(geo);
  }
  const merged=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());
  return merged??new THREE.BufferGeometry();
}