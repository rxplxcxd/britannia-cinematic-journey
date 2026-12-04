"""Derive assembly-only teak planks from the synced GLB; never rebuild/overwrite Britannia.
Run: python3 blender/prepare_construction.py public/models/britannia_high.glb public/models/britannia_assembly.glb
Requires bpy. Source coordinates/materials are preserved; planks are clipped to exact source triangles.
"""
import bpy, sys, math, json, hashlib
from pathlib import Path
from mathutils import Vector

def clip(poly, axis, bound, keep_above):
    result=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        ain=(a[axis]>=bound) if keep_above else (a[axis]<=bound)
        bin=(b[axis]>=bound) if keep_above else (b[axis]<=bound)
        if ain: result.append(a)
        if ain!=bin:
            t=(bound-a[axis])/(b[axis]-a[axis]);result.append(a.lerp(b,t))
    return result

source=Path(sys.argv[-2]);target=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source.resolve()))
decks=[o for o in bpy.context.scene.objects if o.type=='MESH' and (o.name in ('Deck_Main','Deck_Shelter','Deck_Upper') or (o.get('assembly_group')=='decks' and any('Teak' in m.name for m in o.data.materials if m)))]
output=[]; counts={}
for deck in decks:
    mesh=deck.data;mesh.calc_loop_triangles();cells={}
    for triangle in mesh.loop_triangles:
        if triangle.normal.z<0.6:continue
        poly=[deck.matrix_world @ mesh.vertices[i].co for i in triangle.vertices]
        xmin,xmax=min(p.x for p in poly),max(p.x for p in poly)
        ymin,ymax=min(p.y for p in poly),max(p.y for p in poly)
        for xi in range(math.floor(xmin/.24),math.floor(xmax/.24)+1):
            for yi in range(math.floor(ymin/3.0),math.floor(ymax/3.0)+1):
                part=poly
                for axis,bound,above in [(0,xi*.24+.002,True),(0,(xi+1)*.24-.002,False),(1,yi*3.0+.003,True),(1,(yi+1)*3.0-.003,False)]:
                    part=clip(part,axis,bound,above)
                    if len(part)<3:break
                if len(part)>=3:cells.setdefault((xi,yi),[]).append(part)
    verts=[];faces=[]
    for patches in cells.values():
        weld={}
        for poly in patches:
            ids=[]
            for p in poly:
                key=tuple(round(float(v),6) for v in p)
                if key not in weld:weld[key]=len(verts);verts.append(tuple(p))
                ids.append(weld[key])
            faces.append(ids)
    derived=bpy.data.meshes.new('ClippedTeak_'+deck.name);derived.from_pydata(verts,[],faces);derived.update()
    material=deck.data.materials[0].copy();material.name='Assembly_Teak_'+deck.name
    nodes=material.node_tree.nodes;links=material.node_tree.links;bsdf=nodes.get('Principled BSDF')
    coord=nodes.new('ShaderNodeTexCoord');noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=18
    mapping=nodes.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(24,0.8,3)
    links.new(coord.outputs['Generated'],mapping.inputs[0]);links.new(mapping.outputs['Vector'],noise.inputs['Vector'])
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.12; bump.inputs['Distance'].default_value=.012
    links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    derived.materials.append(material)
    obj=bpy.data.objects.new('ASSEMBLY_PLANKS_'+deck.name,derived);bpy.context.collection.objects.link(obj)
    output.append(obj);counts[deck.name]=len(cells)
bpy.ops.object.select_all(action='DESELECT')
for obj in output:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(target.resolve()),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT')
record={'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'plankWidthMeters':.24,'plankLengthMeters':3.0,'teakThicknessHistoricalMeters':.0508,'plankCounts':counts,'note':'Visual plank subdivisions clipped to source weather-deck surfaces, not archival plank layout.'}
target.with_suffix('.json').write_text(json.dumps(record,indent=2))
print('DERIVED',counts,str(target))