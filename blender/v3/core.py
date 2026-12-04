"""
Royal Yacht Britannia v3 - core: materials, geometry helpers, hull lines.
Source data: Sir Victor Shepheard, 'H.M. Yacht Britannia', Institution of Naval Architects, 1954 (Table I).
Blender: Z-up, bow toward -Y, +X = PORT, -X = STARBOARD. glTF export: Y-up, bow +Z.
"""
import bpy, bmesh, math
from mathutils import Vector, Matrix

FT = 0.3048
L = 412.25*FT            # 125.65 LOA
HB = 55.0*FT/2           # 8.38 max half-breadth
T = 15.625*FT            # 4.76 mean draught
TEX = '/tmp/work/tex/'

def Y(s):  return L/2 - s*L          # s: 0 stern tip .. 1 bow tip
def S(y):  return (L/2 - y)/L

# ------------------------------------------------------------------ deck levels (m above waterline)
UD   = 5.25    # upper deck (state apartments floor), flat inside houses
SD   = 8.60    # shelter deck (roof of upper-deck houses)
RA   = SD+0.61 # royal apartments floor, 2 ft above shelter deck (INA paper)
RAT  = RA+2.95 # roof of royal apartments
BD   = SD+2.80 # bridge deck (roof of forward shelter-deck house / wheelhouse)
BT   = BD+2.65 # roof of bridge (compass platform)

# ------------------------------------------------------------------ materials
M = {}
def _bsdf(m):
    m.use_nodes = True
    return m.node_tree.nodes.get("Principled BSDF")
def mat(name, color, metal=0.0, rough=0.5, emit=None, estr=1.0, alpha=1.0, coat=0.0, tex=None, tile=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    b = _bsdf(m)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if coat and "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.08
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = estr
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
            try: setattr(m, attr, val)
            except Exception: pass
    if tex:
        nt = m.node_tree; img = bpy.data.images.load(TEX+tex, check_existing=True)
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = img
        nt.links.new(n.outputs['Color'], b.inputs['Base Color'])
    return m
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(((x+0.055)/1.055)**2.4 if x > 0.04045 else x/12.92 for x in c)

def init_materials():
    M['navy']    = mat('Hull_Navy',      srgb('#0f1830'), 0.0, 0.22, coat=0.6)   # six coats of paint, mirror finish
    M['red']     = mat('Hull_Red',       srgb('#7a1d1b'), 0.0, 0.55)
    M['gold']    = mat('Gold_Leaf',      srgb('#d8ac52'), 1.0, 0.22)             # 24-carat gold leaf line
    M['white']   = mat('Paint_White',    srgb('#f2efe7'), 0.0, 0.32)
    M['white_i'] = mat('Bulwark_Inner',  srgb('#e9e5da'), 0.0, 0.45)
    M['buff']    = mat('Funnel_Buff',    srgb('#d6c191'), 0.0, 0.38)
    M['mastbuff']= mat('Mast_Buff',      srgb('#cdb685'), 0.0, 0.42)
    M['black']   = mat('Paint_Black',    srgb('#121212'), 0.0, 0.5)
    M['grey']    = mat('Deck_Grey',      srgb('#6d7175'), 0.2, 0.6)
    M['teak']    = mat('Deck_Teak',      (1, 1, 1), 0.0, 0.72, tex='teak.jpg')
    M['glass']   = mat('Window_Glass',   srgb('#1c2a36'), 0.0, 0.04, alpha=0.32)
    M['glass_d'] = mat('Porthole_Glass', srgb('#18222c'), 0.1, 0.05)
    M['brass']   = mat('Brass',          srgb('#b98a3e'), 1.0, 0.28)
    M['chrome']  = mat('Chrome',         srgb('#c8ccd0'), 1.0, 0.15)
    M['steel']   = mat('Steel',          srgb('#7f8387'), 0.85, 0.4)
    M['chain']   = mat('Chain_Iron',     srgb('#2a2a2a'), 0.7, 0.55)
    M['varnish'] = mat('Wood_Varnish',   srgb('#7a4a22'), 0.0, 0.25, coat=0.5)
    M['mahog']   = mat('Mahogany',       (1, 1, 1), 0.0, 0.3, coat=0.4, tex='mahogany.jpg')
    M['parquet'] = mat('Parquet',        (1, 1, 1), 0.0, 0.35, tex='parquet.jpg')
    M['carpet_b']= mat('Carpet_Blue',    (1, 1, 1), 0.0, 0.95, tex='carpet_blue.jpg')
    M['carpet_r']= mat('Carpet_Rose',    (1, 1, 1), 0.0, 0.95, tex='carpet_rose.jpg')
    M['carpet_g']= mat('Carpet_Green',   (1, 1, 1), 0.0, 0.95, tex='carpet_green.jpg')
    M['wall']    = mat('Interior_Wall',  srgb('#efe9dc'), 0.0, 0.6)
    M['wall_g']  = mat('Interior_Wall_Green', srgb('#c9d1bf'), 0.0, 0.6)
    M['ceiling'] = mat('Interior_Ceiling', srgb('#f6f3ec'), 0.0, 0.7)
    M['fabric_c']= mat('Fabric_Chintz',  srgb('#d9c7a6'), 0.0, 0.85)
    M['fabric_r']= mat('Fabric_Red',     srgb('#8a2d2a'), 0.0, 0.8)
    M['fabric_b']= mat('Fabric_Blue',    srgb('#2d3f63'), 0.0, 0.8)
    M['rattan']  = mat('Rattan',         srgb('#b8935c'), 0.0, 0.7)
    M['lino']    = mat('Crew_Lino',      srgb('#3d4c5c'), 0.0, 0.6)
    M['crewwall']= mat('Crew_Paint',     srgb('#d5d3c8'), 0.0, 0.55)
    M['piano']   = mat('Piano_Black',    srgb('#0b0b0b'), 0.0, 0.12, coat=1.0)
    M['lamp']    = mat('Lamp_Warm',      srgb('#fff1d0'), 0.0, 0.4, emit=srgb('#ffdca0'), estr=6.0)
    M['nav_r']   = mat('NavLight_Red',   srgb('#ff2a1a'), 0.0, 0.3, emit=srgb('#ff2a1a'), estr=8.0)
    M['nav_g']   = mat('NavLight_Green', srgb('#14ff5a'), 0.0, 0.3, emit=srgb('#14ff5a'), estr=8.0)
    M['nav_w']   = mat('NavLight_White', srgb('#ffffff'), 0.0, 0.3, emit=srgb('#fff6e0'), estr=8.0)
    M['map']     = mat('Map_Surface',    srgb('#d8cfb4'), 0.0, 0.8)
    M['clockface']=mat('Clock_Face',     srgb('#f4efe2'), 0.0, 0.5)
    M['rope']    = mat('Rope_Manila',    srgb('#a8916a'), 0.0, 0.9)
    M['canvas']  = mat('Canvas_Grey',    srgb('#b9b6ab'), 0.0, 0.9)
    M['rigging'] = mat('Rigging_Wire',   srgb('#262626'), 0.6, 0.5)
    M['blueprint']=mat('Blueprint_Line', srgb('#8fd3ff'), 0.0, 0.5, emit=srgb('#8fd3ff'), estr=2.0)

# ------------------------------------------------------------------ object helpers
COL = None
def group(name, parent=None, **props):
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    if parent: e.parent = parent
    for k, v in props.items(): e[k] = v
    return e

def box_uv(bm, tile=1.0):
    # top faces: planks run fore-aft (texture x along ship y)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            u, v = ((c.y, c.x) if ax == 2 else (c.y, c.z) if ax == 0 else (c.x, c.z))
            l[uv].uv = (u/tile, v/tile)

def new_obj(name, bm, mats, parent=None, smooth=True, uv_tile=None, **props):
    if uv_tile:
        bm.normal_update(); box_uv(bm, uv_tile)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if parent: ob.parent = parent
    if smooth:
        for p in me.polygons: p.use_smooth = True
        try: ob.data.set_sharp_from_angle(angle=math.radians(40))
        except Exception: pass
    for k, v in props.items(): ob[k] = v
    return ob

def add_box(bm, c, size, rot_z=0.0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=r['verts'])
    if rot_z: bmesh.ops.rotate(bm, verts=r['verts'], matrix=Matrix.Rotation(rot_z, 3, 'Z'))
    bmesh.ops.translate(bm, vec=Vector(c), verts=r['verts'])
    return r['verts']

def add_cyl(bm, p0, p1, r0, r1=None, seg=12, cap=True):
    r1 = r0 if r1 is None else r1
    p0, p1 = Vector(p0), Vector(p1); ax = p1-p0
    res = bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r0, radius2=r1, depth=max(ax.length, 1e-4))
    q = ax.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((p0+p1)/2) @ q, verts=res['verts'])
    return res['verts']

def add_sphere(bm, c, r, scale=(1, 1, 1), seg=12, rings=8):
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=res['verts'])
    bmesh.ops.translate(bm, vec=Vector(c), verts=res['verts'])
    return res['verts']

def add_torus(bm, c, R, r, axis='Y', seg=10, rseg=6):
    verts = []; rings = []
    for i in range(seg):
        a = 2*math.pi*i/seg; ring = []
        for j in range(rseg):
            b = 2*math.pi*j/rseg
            p = Vector(((R + r*math.cos(b))*math.cos(a), (R + r*math.cos(b))*math.sin(a), r*math.sin(b)))
            ring.append(bm.verts.new(p))
        rings.append(ring)
    for i in range(seg):
        for j in range(rseg):
            bm.faces.new((rings[i][j], rings[(i+1)%seg][j], rings[(i+1)%seg][(j+1)%rseg], rings[i][(j+1)%rseg]))
    vs = [v for r_ in rings for v in r_]
    if axis == 'X': bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(math.pi/2, 3, 'Y'))
    if axis == 'Y': bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(math.pi/2, 3, 'X'))
    bmesh.ops.translate(bm, vec=Vector(c), verts=vs)
    return vs

def add_tube(bm, pts, r, seg=6):
    for a, b in zip(pts, pts[1:]):
        if (Vector(b)-Vector(a)).length > 1e-4: add_cyl(bm, a, b, r, r, seg, cap=False)

def solid(name, mats, parent, fn, smooth=True, uv_tile=None, **props):
    bm = bmesh.new(); fn(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_obj(name, bm, mats, parent, smooth, uv_tile, **props)

def empty_at(name, loc, parent, **props):
    e = group(name, parent, **props); e.location = loc; return e

# ------------------------------------------------------------------ hull lines (from INA Table I)
def half_beam(s):
    if s < 0.10:   # cruiser stern: elliptical in plan
        t = s/0.10; return max(0.03, HB*math.sqrt(max(0.0, 1-(1-t)**2)))
    if s > 0.55:   # fine clipper bow
        t = (s-0.55)/0.45; return HB*max(0.0, 1 - t**1.9)
    return HB
def deck_z(s):     # upper deck at side: 32'6" moulded mid, 33'10" at AP, 40'4" at FP  (minus draught)
    return 5.15 + 2.9*max(0, s-0.50)**2/0.25 + 0.5*max(0, 0.3-s)**2/0.09
def bulwark_h(s):  # 3'6" amidships rising to 6'0" at the bow
    return 1.07 + 0.76*min(1, max(0, (s-0.75)/0.22))**1.5
def top_z(s): return deck_z(s) + bulwark_h(s)
STEM_S0 = 0.955
def keel_z(s):
    H = top_z(1.0) + T
    if s > STEM_S0:   # clipper stem: steep at forefoot, sweeping forward at the head (no forefoot cut-up)
        t = (s-STEM_S0)/(1-STEM_S0); return -T + H*t**0.556
    if s < 0.11:      # cruiser stern rises to just above the waterline
        t = (0.11-s)/0.11; return -T + (T+1.0)*t**0.6
    return -T
def fullness(s):
    if s > 0.5: return max(1.15, 5.0 - 3.9*((s-0.5)/0.5)**0.8)
    if s < 0.25: return max(1.7, 5.0 - 3.3*((0.25-s)/0.25)**0.9)
    return 5.0
def section_hb(s, z):
    K, D = keel_z(s), top_z(s)
    if D - K < 1e-3: return 0.0
    t = min(1, max(0, (z-K)/(D-K)))
    p = fullness(s)
    g = (1 - (1-t)**p)**(1/p)
    return half_beam(s)*g
