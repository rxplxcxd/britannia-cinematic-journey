"""
Royal Yacht Britannia - procedural Blender model (v1)
Coordinate convention (after glTF export, Y-up): 1 unit = 1 m, bow -> +Z, waterline y = 0.
In Blender (Z-up) we model with bow toward -Y so the glTF exporter maps it to +Z.
Reference dims: LOA 125.75 m, beam 16.78 m, draught ~4.6 m, mainmast ~37 m above keel.
"""
import bpy, bmesh, math
from mathutils import Vector, Matrix

L = 125.75; HB = 8.39; DRAUGHT = 4.6
def Y(s):  # s: 0 = stern, 1 = bow  ->  blender y (bow at -Y)
    return L/2 - s*L

# ---------------------------------------------------------------- materials
def mat(name, color, metal=0.0, rough=0.5, emit=None, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = 1.0
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    return m
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(((x+0.055)/1.055)**2.4 if x > 0.04045 else x/12.92 for x in c)

M = {}
def init_materials():
    M['navy']   = mat('Hull_Navy',   srgb('#101a33'), 0.0, 0.28)
    M['red']    = mat('Hull_Red',    srgb('#7a1c1a'), 0.0, 0.55)
    M['gold']   = mat('Gold_Leaf',   srgb('#d4a84b'), 1.0, 0.25)
    M['white']  = mat('Paint_White', srgb('#f1eee6'), 0.0, 0.35)
    M['buff']   = mat('Funnel_Buff', srgb('#d9c49a'), 0.0, 0.4)
    M['black']  = mat('Paint_Black', srgb('#111111'), 0.0, 0.5)
    M['teak']   = mat('Deck_Teak',   srgb('#9a7650'), 0.0, 0.7)
    M['glass']  = mat('Window_Glass',srgb('#141c26'), 0.2, 0.05)
    M['brass']  = mat('Brass',       srgb('#b8893c'), 1.0, 0.3)
    M['varnish']= mat('Wood_Varnish',srgb('#6b3f1f'), 0.0, 0.3)
    M['steel']  = mat('Steel_Grey',  srgb('#8a8d90'), 0.8, 0.4)
    M['mast']   = mat('Mast_Buff',   srgb('#cbb68a'), 0.0, 0.45)

def new_obj(name, bm, mats, parent=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if parent: ob.parent = parent
    for p in me.polygons: p.use_smooth = True
    return ob

# ---------------------------------------------------------------- hull lines
def half_beam(s):
    if s < 0.10:   # cruiser stern: rounded in plan
        t = s/0.10; return HB*(0.55 + 0.45*math.sqrt(max(0, 1-(1-t)**2)))
    if s > 0.55:   # fine clipper bow
        t = (s-0.55)/0.45; return HB*max(0.0, 1 - t**1.9)
    return HB
def deck_z(s):     # sheer line (main deck edge above waterline)
    return 7.0 + 3.4*max(0, s-0.50)**2/0.25 + 0.8*max(0, 0.3-s)**2/0.09
def keel_z(s):
    if s > 0.80:   # strongly raked clipper stem / cut-away forefoot
        t = (s-0.80)/0.20; return -DRAUGHT + (deck_z(1.0)+DRAUGHT)*t**1.25
    if s < 0.07:   # stern overhang rises
        t = (0.07-s)/0.07; return -DRAUGHT + (DRAUGHT+1.2)*t**1.3
    return -DRAUGHT
def fullness(s):   # section exponent: high = boxy midship, low = V ends
    if s > 0.5: return max(1.15, 5.0 - 3.9*((s-0.5)/0.5)**0.8)
    if s < 0.25: return max(1.6, 5.0 - 3.4*((0.25-s)/0.25)**0.9)
    return 5.0
def section_hb(s, z):
    K, D = keel_z(s), deck_z(s)
    if D - K < 1e-3: return 0.0
    t = min(1, max(0, (z-K)/(D-K)))
    p = fullness(s)
    g = (1 - (1-t)**p)**(1/p)
    flare = 1.0 + 0.08*max(0, s-0.6)/0.4*t   # bow flare widens upper sections
    return half_beam(s) * g * min(1.0, flare) if s > 0.6 else half_beam(s)*g

# hull rows: absolute features so paint lines are crisp
STRIPE_TOP, STRIPE_BOT = 0.95, 1.10   # gold line depth below deck edge
BOOT = 0.35                            # red up to slightly above waterline
def row_heights(s):
    K, D = keel_z(s), deck_z(s)
    zs = [K + (min(-0.3, D) - K)*i/8 for i in range(9)]  # bottom
    zs += [0.0, BOOT, BOOT+0.02]
    zs += [BOOT + (D-STRIPE_BOT-BOOT)*i/5 for i in range(1, 6)]
    zs += [D-STRIPE_BOT+0.001, D-STRIPE_TOP, D-STRIPE_TOP+0.001, D-0.4, D]
    out = []
    for z in zs:
        z = min(max(z, K), D)
        if not out or z > out[-1] + 1e-4: out.append(z)
        else: out.append(out[-1] + 1e-4)
    return out

def build_hull(root):
    NS = 160
    bm = bmesh.new()
    rows = None; grid_p, grid_s = [], []
    stations = [i/NS for i in range(NS+1)]
    for s in stations:
        zs = row_heights(s); rows = len(zs)
        colp, cols = [], []
        for z in zs:
            hb = section_hb(s, z)
            colp.append(bm.verts.new((hb, Y(s), z)))
            cols.append(bm.verts.new((-hb, Y(s), z)))
        grid_p.append(colp); grid_s.append(cols)
    def matidx(s, z0, z1):
        D = deck_z(s); zc = (z0+z1)/2
        if zc < BOOT: return 1
        if D-STRIPE_BOT < zc < D-STRIPE_TOP: return 2
        return 0
    for i in range(NS):
        for j in range(rows-1):
            for g, flip in ((grid_p, False), (grid_s, True)):
                a, b, c, d = g[i][j], g[i+1][j], g[i+1][j+1], g[i][j+1]
                f = bm.faces.new((a, d, c, b) if not flip else (a, b, c, d))
                f.material_index = matidx(stations[i], a.co.z, d.co.z)
        # keel seam
        f = bm.faces.new((grid_p[i][0], grid_p[i+1][0], grid_s[i+1][0], grid_s[i][0]))
        f.material_index = 1
    # transom cap at stern
    ring = [v for v in grid_p[0]] + [v for v in reversed(grid_s[0])]
    f = bm.faces.new(ring); f.material_index = 0
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj("Hull", bm, [M['navy'], M['red'], M['gold']], root)
    ob.data.set_sharp_from_angle(angle=math.radians(50))
    return ob

def build_main_deck(root):
    NS = 160; bm = bmesh.new(); prev = None
    for i in range(NS+1):
        s = i/NS; D = deck_z(s); hb = max(section_hb(s, D) - 0.05, 0.001)
        a = bm.verts.new((hb, Y(s), D)); b = bm.verts.new((-hb, Y(s), D))
        if prev: bm.faces.new((prev[0], prev[1], b, a))
        prev = (a, b)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    return new_obj("Deck_Main", bm, [M['teak']], root)

def build_bulwark(root):
    """White-topped solid bulwark on the forecastle (s 0.72-1.0) - Britannia has a solid bow bulwark."""
    bm = bmesh.new(); NS = 60; H = 1.05; prevo = previ = None
    for side in (1, -1):
        prevo = None
        for i in range(NS+1):
            s = 0.70 + 0.30*i/NS; D = deck_z(s); hb = section_hb(s, D)
            o0 = bm.verts.new((side*hb, Y(s), D)); o1 = bm.verts.new((side*hb, Y(s), D+H))
            if prevo: 
                f = bm.faces.new((prevo[0], prevo[1], o1, o0) if side > 0 else (prevo[0], o0, o1, prevo[1]))
            prevo = (o0, o1)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.12)
    return new_obj("Bulwark_Bow", bm, [M['navy']], root)

# ---------------------------------------------------------------- superstructure helpers
def rounded_box(name, s0, s1, w, z0, h, mats, root, front_round=True, aft_round=True, taper=0.0):
    """Deck house from s0 (aft) to s1 (fore), width w, base z0, height h; rounded ends in plan."""
    bm = bmesh.new()
    y0, y1 = Y(s0), Y(s1)
    r = w/2; outline = []
    n = 10
    # fore end (toward -Y)
    for k in range(n+1):
        a = math.pi*k/n
        if front_round: outline.append((r*math.cos(a), y1 + r*0.6 - r*0.6*math.sin(a)))
        else: outline.append((r*math.cos(a), y1))
    for k in range(n+1):
        a = math.pi + math.pi*k/n
        if aft_round: outline.append((r*math.cos(a), y0 - r*0.35 - r*0.35*math.sin(a) ))
        else: outline.append((r*math.cos(a), y0))
    # dedupe straight cases
    pts = []
    for p in outline:
        if not pts or (Vector(p)-Vector(pts[-1])).length > 1e-3: pts.append(p)
    bot = [bm.verts.new((x, y, z0)) for x, y in pts]
    top = [bm.verts.new((x*(1-taper), y, z0+h)) for x, y in pts]
    n2 = len(pts)
    for i in range(n2):
        bm.faces.new((bot[i], bot[(i+1)%n2], top[(i+1)%n2], top[i]))
    bm.faces.new(top); bm.faces.new(list(reversed(bot)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_obj(name, bm, mats, root)

def cyl(name, p0, p1, r0, r1, seg, mats, root, cap=True):
    bm = bmesh.new()
    p0, p1 = Vector(p0), Vector(p1); ax = (p1-p0); Ln = ax.length
    q = ax.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    res = bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r0, radius2=r1, depth=Ln)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((p0+p1)/2) @ q, verts=bm.verts)
    return new_obj(name, bm, mats, root)

def window_row(bm, s0, s1, side_x_fn, z, w, h, spacing, depth=0.04):
    s = s0
    while s <= s1:
        y = Y(s); x = side_x_fn(s)
        for sx in (1, -1):
            c = Vector((sx*(x+depth), y, z))
            v = [bm.verts.new(c + Vector((0, dy, dz))) for dy, dz in ((-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2))]
            f = bm.faces.new(v if sx < 0 else list(reversed(v)))
        s += spacing / L

# ---------------------------------------------------------------- build
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    init_materials()
    root = bpy.data.objects.new("Britannia", None); bpy.context.collection.objects.link(root)

    build_hull(root); build_main_deck(root)

    # Superstructure tiers (heights above waterline). Main deck ~7.0 m midships.
    D = 7.05
    T1 = rounded_box("Superstructure_ShelterDeck", 0.06, 0.76, 13.6, D-0.05, 2.7, [M['white']], root, taper=0.0)
    T1d = rounded_box("Deck_Shelter", 0.055, 0.765, 14.2, D+2.65, 0.12, [M['teak']], root)
    T2 = rounded_box("Superstructure_UpperDeck", 0.13, 0.735, 12.4, D+2.77, 2.6, [M['white']], root)
    T2d = rounded_box("Deck_Upper", 0.125, 0.74, 13.0, D+5.37, 0.12, [M['teak']], root)
    BR = rounded_box("Bridge", 0.665, 0.73, 11.0, D+5.49, 2.5, [M['white']], root, aft_round=False)
    BRw = rounded_box("Bridge_Wings", 0.69, 0.71, 16.0, D+5.49, 1.1, [M['white']], root, front_round=False, aft_round=False)
    BRt = rounded_box("Bridge_Top", 0.663, 0.732, 11.4, D+7.99, 0.15, [M['white']], root, aft_round=False)
    VER = rounded_box("Verandah_Deck", 0.03, 0.13, 11.5, D+2.77, 1.1, [M['white']], root, front_round=False)

    # Windows
    bm = bmesh.new()
    window_row(bm, 0.09, 0.73, lambda s: 6.8, D+1.35, 1.1, 0.75, 2.6)
    window_row(bm, 0.16, 0.70, lambda s: 6.2, D+4.0, 1.2, 0.85, 2.4)
    new_obj("Windows_Superstructure", bm, [M['glass']], root)
    bm = bmesh.new()  # bridge front windows
    for k in range(9):
        a = math.pi*(0.2 + 0.6*k/8); r = 5.5
        c = Vector((r*math.cos(a), Y(0.73) + r*0.6 - r*0.6*math.sin(a) - 0.05, D+7.0))
        nrm = Vector((math.cos(a), -math.sin(a), 0)).normalized()
        t = nrm.cross(Vector((0, 0, 1)))
        v = [bm.verts.new(c + nrm*0.04 + t*dx + Vector((0, 0, dz))) for dx, dz in ((-0.55, -0.5), (0.55, -0.5), (0.55, 0.5), (-0.55, 0.5))]
        bm.faces.new(v)
    new_obj("Windows_Bridge", bm, [M['glass']], root)

    # Portholes on hull (two rows) - brass rim + glass
    bm = bmesh.new(); anchors = []
    def add_porthole(s, z, side):
        hb = section_hb(s, z) + 0.01
        c = Vector((side*hb, Y(s), z)); n = Vector((side, 0, 0))
        r = 0.22
        res = bmesh.ops.create_circle(bm, cap_ends=True, segments=16, radius=r)
        bmesh.ops.rotate(bm, verts=res['verts'], matrix=Matrix.Rotation(math.radians(90*side), 3, 'Y'))
        bmesh.ops.translate(bm, verts=res['verts'], vec=c + n*0.015)
        for f in {f for v in res['verts'] for f in v.link_faces}: f.material_index = 1
        ring = bmesh.ops.create_cone(bm, cap_ends=False, segments=16, radius1=r+0.06, radius2=r+0.04, depth=0.06)
        bmesh.ops.rotate(bm, verts=ring['verts'], matrix=Matrix.Rotation(math.radians(90), 3, 'Y'))
        bmesh.ops.translate(bm, verts=ring['verts'], vec=c + n*0.02)
    s = 0.13
    while s < 0.86:
        for side in (1, -1):
            add_porthole(s, 4.6, side)
            if 0.2 < s < 0.8: add_porthole(s, 2.9, side)
        s += 2.2/L
    po = new_obj("Portholes", bm, [M['brass'], M['glass']], root)

    # Hero porthole for the cinematic transition (separate, larger detail), starboard
    hs, hz = 0.66, 4.6
    e = bpy.data.objects.new("ANCHOR_porthole_01", None); e.parent = root
    e.location = (section_hb(hs, hz) + 0.05, Y(hs), hz); bpy.context.collection.objects.link(e)

    # Funnel - oval, raked aft, buff with black top
    bm = bmesh.new(); fs = 0.49; fz0 = D+5.4; H = 5.6; rake = math.radians(7)
    nseg = 28; rings = []
    for k in range(7):
        t = k/6; z = fz0 + H*t; dy = math.tan(rake)*H*t
        sc = 1.0 - 0.06*t
        ring = [bm.verts.new((2.4*sc*math.cos(a), Y(fs) + dy + 4.1*sc*math.sin(a), z)) for a in [2*math.pi*i/nseg for i in range(nseg)]]
        rings.append(ring)
    for k in range(6):
        for i in range(nseg):
            f = bm.faces.new((rings[k][i], rings[k][(i+1)%nseg], rings[k+1][(i+1)%nseg], rings[k+1][i]))
            f.material_index = 1 if k >= 5 else 0
    cap = bm.faces.new(rings[-1]); cap.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    new_obj("Funnel", bm, [M['buff'], M['black']], root)

    # Masts (fore, main, mizzen) - tapered, raked aft
    def mast(name, s, top, base_z, r=0.28):
        rake = math.radians(4)
        p0 = (0, Y(s), base_z); p1 = (0, Y(s) + math.tan(rake)*(top-base_z), top)
        cyl(name, p0, p1, r, r*0.35, 12, [M['mast']], root)
        yz = base_z + (top-base_z)*0.62
        cyl(name+"_Yard", (-3.2, Y(s)+math.tan(rake)*(yz-base_z), yz), (3.2, Y(s)+math.tan(rake)*(yz-base_z), yz), 0.08, 0.08, 8, [M['mast']], root)
    mast("Mast_Fore", 0.64, 31.5, D+5.4)
    mast("Mast_Main", 0.37, 36.0, D+5.4, 0.32)
    mast("Mast_Mizzen", 0.17, 29.0, D+5.4, 0.25)

    # Boats on upper deck (two each side)
    for k, (s, side) in enumerate([(0.42, 1), (0.42, -1), (0.56, 1), (0.56, -1)]):
        bm = bmesh.new()
        res = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0)
        bmesh.ops.scale(bm, vec=(1.15, 4.0, 1.1), verts=bm.verts)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, 0, 0.0), plane_no=(0, 0, 1), clear_outer=True)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(side*5.6, Y(s), D+7.6))
        new_obj(f"Boat_{k+1}", bm, [M['white'] if k>1 else M['navy']], root)

    # Railings: stanchions + 3 rails along main deck edge, shelter deck and upper deck
    bm = bmesh.new()
    def rail_line(pts, h=1.0):
        # stanchions every ~1.6 m
        acc = 0
        for i in range(len(pts)):
            if i == 0 or acc >= 1.6:
                p = Vector(pts[i])
                r = bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=0.025, radius2=0.025, depth=h)
                bmesh.ops.translate(bm, verts=r['verts'], vec=p + Vector((0, 0, h/2))); acc = 0
            if i: acc += (Vector(pts[i])-Vector(pts[i-1])).length
        for hh in (h, h*0.66, h*0.33):
            for i in range(len(pts)-1):
                a = Vector(pts[i]) + Vector((0, 0, hh)); b = Vector(pts[i+1]) + Vector((0, 0, hh))
                ax = b-a
                if ax.length < 1e-4: continue
                r = bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=0.02, radius2=0.02, depth=ax.length)
                q = ax.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
                bmesh.ops.transform(bm, matrix=Matrix.Translation((a+b)/2) @ q, verts=r['verts'])
    for side in (1, -1):
        rail_line([(side*(section_hb(s, deck_z(s))-0.08), Y(s), deck_z(s)) for s in [0.01 + 0.985*i/160 for i in range(161)]])
        rail_line([(side*7.0, Y(s), D+2.77) for s in [0.06 + 0.70*i/70 for i in range(71)]])
        rail_line([(side*6.4, Y(s), D+5.49) for s in [0.13 + 0.53*i/60 for i in range(61)]])
    new_obj("Railings", bm, [M['white']], root)

    # Propellers (2) + rudder
    for side in (1, -1):
        cyl(f"Shaft_{'S' if side>0 else 'P'}", (side*3.2, Y(0.20), -3.6), (side*3.2, Y(0.075), -3.9), 0.18, 0.18, 10, [M['steel']], root)
        bm = bmesh.new()
        for b in range(4):
            a = b*math.pi/2
            res = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=1)
            bmesh.ops.scale(bm, vec=(0.12, 0.45, 1.1), verts=res['verts'])
            bmesh.ops.translate(bm, vec=(0, 0, 1.0), verts=res['verts'])
            bmesh.ops.rotate(bm, verts=res['verts'], matrix=Matrix.Rotation(a, 3, 'Y'))
        bmesh.ops.translate(bm, verts=bm.verts, vec=(side*3.2, Y(0.07), -3.9))
        new_obj(f"Propeller_{'S' if side>0 else 'P'}", bm, [M['brass']], root)
    rounded_box("Rudder", 0.035, 0.06, 0.4, -4.2, 3.8, [M['red']], root, front_round=False, aft_round=False)


    # ---- v2 details: rigging, davits, bridge details, flagstaffs
    bm = bmesh.new()
    def line(a, b, r=0.025):
        a, b = Vector(a), Vector(b); ax = b-a
        res = bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=r, radius2=r, depth=ax.length)
        q = ax.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((a+b)/2) @ q, verts=res['verts'])
    rk = math.tan(math.radians(4))
    def mtop(s, top, base): return (0, Y(s) + rk*(top-base), top)
    fore, main, miz = mtop(0.64, 31.5, D+5.4), mtop(0.37, 36.0, D+5.4), mtop(0.17, 29.0, D+5.4)
    line(fore, (0, Y(0.995), deck_z(0.995)+0.8))           # forestay to stem
    line((0, fore[1], fore[2]-1.0), (0, main[1], main[2]-5))  # triatic stays
    line((0, main[1], main[2]-1.0), (0, miz[1], miz[2]-1))
    line(miz, (0, Y(0.01), deck_z(0.01)+1.0))              # backstay to stern
    for side in (1, -1):                                   # shrouds
        for top, s in ((fore, 0.64), (main, 0.37), (miz, 0.17)):
            for ds in (-0.012, 0.012):
                line((0, top[1], top[2]-top[2]*0.25), (side*6.2, Y(s+ds), D+5.5), 0.02)
    # dressing lines (signal halyards) along yards
    new_obj("Rigging", bm, [M['black']], root)

    # davits for the boats
    bm = bmesh.new()
    for s, side in [(0.42, 1), (0.42, -1), (0.56, 1), (0.56, -1)]:
        for ds in (-2.6/L, 2.6/L):
            y = Y(s+ds); base = Vector((side*5.4, y, D+5.49))
            pts = [base + Vector((side*0.25*math.sin(math.pi*t*0.6), 0, 3.0*t)) for t in [i/6 for i in range(7)]]
            for a, b in zip(pts, pts[1:]): line(a, b, 0.09)
    new_obj("Davits", bm, [M['white']], root)

    # bridge: front visor band + roof instruments + compass platform
    rounded_box("Bridge_Visor", 0.728, 0.735, 11.2, D+7.55, 0.18, [M['brass']], root, aft_round=False, front_round=False)
    cyl("Compass_Binnacle", (0, Y(0.70), D+8.14), (0, Y(0.70), D+9.0), 0.35, 0.3, 12, [M['brass']], root)
    cyl("Flagstaff_Jack", (0, Y(0.985), deck_z(0.985)), (0, Y(0.99), deck_z(0.985)+5.0), 0.06, 0.03, 6, [M['varnish']], root)
    cyl("Flagstaff_Ensign", (0, Y(0.015), deck_z(0.015)), (0, Y(0.005), deck_z(0.015)+6.0), 0.07, 0.03, 6, [M['varnish']], root)
    # anchors at hawse pipes
    for side in (1, -1):
        s0 = 0.93; z0 = deck_z(s0) - 2.2
        cyl(f"Anchor_{'S' if side>0 else 'P'}", (side*(section_hb(s0, z0)+0.1), Y(s0), z0+0.6), (side*(section_hb(s0, z0)+0.1), Y(s0), z0-1.2), 0.18, 0.12, 8, [M['black']], root)
    # Anchors for camera choreography
    for name, loc in {
        "ANCHOR_hull_track_start": (14, Y(0.15), 3.0),
        "ANCHOR_hull_track_end":   (12, Y(0.66), 4.5),
        "ANCHOR_deck_entry":       (6.8, Y(0.40), D+1.3),
        "ANCHOR_interior_door":    (6.9, Y(0.30), D+1.2),
        "ANCHOR_bridge":           (0, Y(0.70), D+7.0),
        "ANCHOR_funnel":           (0, Y(0.49), D+11),
        "ANCHOR_bow":              (0, Y(1.0), deck_z(1.0)),
        "ANCHOR_stern":            (0, Y(0.0), deck_z(0.0)),
    }.items():
        e = bpy.data.objects.new(name, None); e.location = loc; e.parent = root
        bpy.context.collection.objects.link(e)
    return root

if __name__ == "__main__":
    import sys
    out = sys.argv[-1] if sys.argv[-1].endswith('.glb') else '/mnt/scratchpad/britannia.glb'
    build()
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True)
    print("EXPORTED", out)
