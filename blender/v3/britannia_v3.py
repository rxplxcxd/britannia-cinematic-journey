"""Royal Yacht Britannia v3 - build + export.  run: python britannia_v3.py <out_dir>"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import *
import hull, exterior, interior

def cut_hole(obj_name, center, size):
    ob = bpy.data.objects.get(obj_name)
    if not ob: print("no hole target", obj_name); return
    cb = bmesh.new(); add_box(cb, center, size); cutter = new_obj("_cut", cb, [], None, smooth=False)
    mod = ob.modifiers.new("hole", 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cutter; mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier="hole"); bpy.data.objects.remove(cutter)

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    init_materials()
    root = group("Britannia", None, model="HMY Britannia (1953) v3", units="metres",
                 source="Shepheard, 'H.M. Yacht Britannia', Institution of Naval Architects 1954; Royal Yacht Britannia Trust; Wikimedia Commons photographs")
    Gh, blocks = hull.build_hull(root)
    hull.build_portholes(root, blocks)
    hull.build_ground_tackle(root)
    hull.build_propulsion(root)
    Gs, H = exterior.build_superstructure(root)
    exterior.build_railings(root, H)
    exterior.build_funnel(root, H)
    exterior.build_masts(root, H)
    exterior.build_boats(root, H)
    exterior.build_deck_furniture(root)
    interior.build_interior(root, H)
    hull.build_blueprint(root)
    yA, yB = Y(0.160), Y(0.160) - (RA - UD)/0.18*0.26
    for nm in ("Deck_Shelter", "Ceiling_UpperDeck", "Floor_RoyalApartments"):
        cut_hole(nm, (0, (yA+yB)/2 - 0.6, SD), (1.7, abs(yA-yB)*0.55, 2.0))
    for nm, loc in {
        "ANCHOR_hull_track":       (-13.0, Y(0.62), 4.4),
        "ANCHOR_hull_track_start": (-14.0, Y(0.15), 3.0),
        "ANCHOR_hull_track_end":   (-12.0, Y(0.66), 4.5),
        "ANCHOR_bridge":           (0.0, Y(0.715), BD+1.65),
        "ANCHOR_funnel":           (0.0, Y(0.4975), SD+2.55+7.5),
        "ANCHOR_bow":              (0.0, Y(1.0), top_z(1.0)),
        "ANCHOR_stern":            (0.0, Y(0.0), top_z(0.0)),
    }.items():
        empty_at(nm, loc, root)
    for ob in bpy.data.objects:
        if ob.type != 'MESH': continue
        bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]; c = sum(bb, Vector())/8
        grp = ob.get("assembly_group", "")
        up = {"hull": 0, "decks": 4, "superstructure": 7, "glass": 7, "interior": 6, "funnel": 14, "masts": 18,
              "rigging": 18, "boats": 10, "railings": 9, "equipment": 5, "propulsion": -6, "details": 3, "lights": 12, "furniture": 8}.get(grp, 4)
        side = math.copysign(min(1.0, abs(c.x)/6.0), c.x) * (6 if grp in ("boats", "superstructure", "glass") else 3)
        ob["explode_offset"] = [round(side, 2), float(up), round(-c.y*0.08, 2)]
        ob["bbox_center"] = [round(c.x, 2), round(c.z, 2), round(-c.y, 2)]
    return root

def dump_blueprint(path):
    """Blueprint line geometry as JSON segments in glTF space (x, y_up, z_bow) for THREE.LineSegments."""
    out = {}
    e = bpy.data.objects.get("GRP_Blueprint")
    for ob in e.children_recursive:
        if ob.type != 'MESH': continue
        mw = ob.matrix_world; segs = []
        for ed in ob.data.edges:
            for vi in ed.vertices:
                v = mw @ ob.data.vertices[vi].co; segs += [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]
        out[ob.name] = segs
    json.dump({"units": "m", "space": "glTF Y-up, bow +Z, port +X", "layers": out}, open(path, "w"))
    print("BLUEPRINT", path, {k: len(v)//6 for k, v in out.items()})

def export(path, exclude_groups=()):
    hidden = []
    for g in exclude_groups:
        e = bpy.data.objects.get(g)
        if e: hidden += [e] + list(e.children_recursive)
    bpy.ops.object.select_all(action='SELECT')
    for ob in hidden: ob.select_set(False)
    kw = dict(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_extras=True, use_selection=True,
              export_image_format='JPEG')
    try: bpy.ops.export_scene.gltf(**kw, export_loose_edges=True)
    except TypeError: bpy.ops.export_scene.gltf(**kw)
    print("EXPORTED", path, os.path.getsize(path))

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/work/out'
    os.makedirs(out, exist_ok=True)
    build()
    tris = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    print("OBJECTS", len([o for o in bpy.data.objects if o.type == 'MESH']), "TRIS", tris)
    bpy.ops.wm.save_as_mainfile(filepath=f"{out}/britannia_v3.blend")
    dump_blueprint(f"{out}/britannia_v3_blueprint.json")
    export(f"{out}/britannia_v3.glb", exclude_groups=("GRP_Blueprint",))
    export(f"{out}/britannia_v3_exterior.glb", exclude_groups=("GRP_Interior", "GRP_Blueprint"))
