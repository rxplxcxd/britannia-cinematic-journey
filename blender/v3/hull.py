from core import *

STRIPE_TOP, STRIPE_BOT = 0.30, 0.42   # gold line below the sheer line
BOOT = 0.35
def row_heights(s):
    K, D = keel_z(s), top_z(s)
    zs = [K + (min(-0.3, D) - K)*i/8 for i in range(9)]
    zs += [0.0, BOOT, BOOT+0.02]
    zs += [BOOT + (D-STRIPE_BOT-BOOT)*i/6 for i in range(1, 7)]
    zs += [D-STRIPE_BOT+0.001, D-STRIPE_TOP, D-STRIPE_TOP+0.001, D-0.08, D]
    out = []
    for z in zs:
        z = min(max(z, K), D)
        if not out or z > out[-1] + 1e-4: out.append(z)
        else: out.append(out[-1] + 1e-4)
    return out

NS = 200
BLOCKS = [0.0, 0.08, 0.18, 0.28, 0.38, 0.48, 0.58, 0.68, 0.78, 0.88, 1.0]

def hull_block(i0, i1, name, parent, order):
    bm = bmesh.new(); gp, gs = [], []; st = [i/NS for i in range(i0, i1+1)]
    for s in st:
        cp, cs = [], []
        for z in row_heights(s):
            hb = section_hb(s, z)
            cp.append(bm.verts.new((hb, Y(s), z))); cs.append(bm.verts.new((-hb, Y(s), z)))
        gp.append(cp); gs.append(cs)
    rows = len(gp[0])
    def midx(s, z0, z1):
        zc = (z0+z1)/2; D = top_z(s)
        if zc < BOOT: return 1
        if D-STRIPE_BOT < zc < D-STRIPE_TOP: return 2
        return 0
    for i in range(len(st)-1):
        for j in range(rows-1):
            for g, flip in ((gp, False), (gs, True)):
                a, b, c, d = g[i][j], g[i+1][j], g[i+1][j+1], g[i][j+1]
                if len({a.co.to_tuple(5), b.co.to_tuple(5), c.co.to_tuple(5), d.co.to_tuple(5)}) < 3: continue
                try: f = bm.faces.new((a, d, c, b) if not flip else (a, b, c, d))
                except ValueError: continue
                f.material_index = midx(st[i], a.co.z, d.co.z)
        try:
            f = bm.faces.new((gp[i][0], gp[i+1][0], gs[i+1][0], gs[i][0])); f.material_index = 1
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # make sure normals point outward (x sign)
    for f in bm.faces:
        c = f.calc_center_median()
        if abs(c.x) > 0.3 and f.normal.x*c.x < 0: f.normal_flip()
    return new_obj(name, bm, [M['navy'], M['red'], M['gold']], parent,
                   assembly_group="hull", assembly_order=order, deck_level="hull")

def build_hull(root):
    G = group("GRP_Hull", root, assembly_group="hull")
    blocks = []
    for k in range(len(BLOCKS)-1):
        i0, i1 = round(BLOCKS[k]*NS), round(BLOCKS[k+1]*NS)
        blocks.append(hull_block(i0, i1, f"Hull_Block_{k+1:02d}", G, 10+k))
    # weather deck (upper deck) and inner bulwark skin + varnished cap rail
    bm = bmesh.new(); prev = None
    for i in range(NS+1):
        s = i/NS; D = deck_z(s); hb = max(section_hb(s, D) - 0.14, 0.001)
        a = bm.verts.new((hb, Y(s), D)); b = bm.verts.new((-hb, Y(s), D))
        if prev: bm.faces.new((prev[0], prev[1], b, a))
        prev = (a, b)
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    new_obj("Deck_Main", bm, [M['teak']], G, uv_tile=2.1, assembly_group="decks", assembly_order=30, deck_level="upper")
    bm = bmesh.new(); bmc = bmesh.new()
    for side in (1, -1):
        prev = prevc = None
        for i in range(NS+1):
            s = i/NS; D = deck_z(s); Tt = top_z(s)
            if half_beam(s) < 0.3: prev = prevc = None; continue
            hi = max(section_hb(s, Tt) - 0.14, 0.01); ho = section_hb(s, Tt)
            v = (bm.verts.new((side*hi, Y(s), D)), bm.verts.new((side*hi, Y(s), Tt)))
            c = (bmc.verts.new((side*(hi-0.04), Y(s), Tt)), bmc.verts.new((side*(ho+0.02), Y(s), Tt)),
                 bmc.verts.new((side*(ho+0.02), Y(s), Tt+0.07)), bmc.verts.new((side*(hi-0.04), Y(s), Tt+0.07)))
            if prev:
                bm.faces.new((prev[0], v[0], v[1], prev[1]))
                for k in range(4):
                    bmc.faces.new((prevc[k], c[k], c[(k+1)%4], prevc[(k+1)%4]))
            prev, prevc = v, c
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        c = f.calc_center_median()
        if f.normal.x*c.x > 0: f.normal_flip()   # inner skin faces inboard
    new_obj("Bulwark_Inner", bm, [M['white_i']], G, assembly_group="hull", assembly_order=31, deck_level="upper")
    bmesh.ops.recalc_face_normals(bmc, faces=bmc.faces)
    new_obj("Bulwark_CapRail", bmc, [M['varnish']], G, assembly_group="hull", assembly_order=32, deck_level="upper")
    return G, blocks

def hull_normal(s, z, side):
    ds = 0.002
    dy = (section_hb(s+ds, z) - section_hb(s-ds, z)) / (Y(s+ds) - Y(s-ds))
    return Vector((side, -dy*side, 0)).normalized()

HERO = (0.66, 3.7, 1)   # s, z, side(+X = port)
def build_portholes(root, blocks):
    G = group("GRP_Portholes", root, assembly_group="details")
    bm = bmesh.new()
    def porthole(s, z, side, r=0.2):
        hb = section_hb(s, z)
        if hb < 0.5: return
        n = hull_normal(s, z, side); c = Vector((side*hb, Y(s), z))
        q = n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        g = bmesh.ops.create_circle(bm, cap_ends=True, segments=16, radius=r)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(c + n*0.012) @ q, verts=g['verts'])
        for f in {f for v in g['verts'] for f in v.link_faces}: f.material_index = 1
        ring = bmesh.ops.create_cone(bm, cap_ends=False, segments=16, radius1=r+0.07, radius2=r+0.045, depth=0.05)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(c + n*0.02) @ q, verts=ring['verts'])
    for row_z, s0, s1 in ((3.75, 0.075, 0.935), (1.6, 0.42, 0.90)):
        s = s0
        while s < s1:
            for side in (1, -1):
                if side == HERO[2] and abs(s-HERO[0]) < 1.2/L and abs(row_z-HERO[1]) < 0.3: continue
                porthole(s, row_z, side)
            s += 2.2/L
    new_obj("Portholes", bm, [M['brass'], M['glass_d']], G, assembly_group="details", assembly_order=60, deck_level="hull")

    # ---- hero porthole: real opening through the hull plating, thick brass frame, hinged glass
    s, z, side = HERO; hb = section_hb(s, z); n = hull_normal(s, z, side)
    c = Vector((side*hb, Y(s), z)); q = n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    blk = next(b for k, b in enumerate(blocks) if BLOCKS[k] <= s < BLOCKS[k+1])
    cb = bmesh.new(); add_cyl(cb, c - n*0.6, c + n*0.6, 0.23, 0.23, 24)
    cutter = new_obj("_cut_hero", cb, [], None)
    mod = blk.modifiers.new("hole", 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cutter; mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = blk; bpy.ops.object.modifier_apply(modifier="hole")
    bpy.data.objects.remove(cutter)
    def frame(bm):
        add_torus(bm, (0, 0, 0), 0.30, 0.07, axis='Z', seg=32, rseg=8)                      # outer bezel
        add_cyl(bm, (0, 0, -0.35), (0, 0, 0.02), 0.25, 0.25, 32, cap=False)               # sleeve through plating
        for k in range(8):                                                             # bolt heads
            a = 2*math.pi*k/8; add_sphere(bm, (0.30*math.cos(a), 0.30*math.sin(a), 0.07), 0.028, seg=8, rings=4)
    fr = solid("Porthole_Hero_Frame", [M['brass']], G, frame, assembly_group="details", deck_level="hull", hero=True)
    fr.matrix_world = Matrix.Translation(c + n*0.03) @ q
    # glass in hinged rim; origin on hinge (forward edge), opens around local Y axis
    hinge_local = Vector((0, -0.26, 0.10))
    def glass(bm):
        g = bmesh.ops.create_circle(bm, cap_ends=True, segments=32, radius=0.22)
        bmesh.ops.translate(bm, vec=-hinge_local, verts=g['verts'])
    gl = solid("Porthole_Hero_Glass", [M['glass']], G, glass, assembly_group="details", hero=True,
               note="origin = hinge; rotate about local X to swing open")
    def rim(bm):
        v = add_torus(bm, (0, 0, 0), 0.235, 0.03, axis='Z', seg=32, rseg=6)
        bmesh.ops.translate(bm, vec=-hinge_local, verts=v)
        add_cyl(bm, (-0.05, 0, 0), (0.05, 0, 0), 0.035, 0.035, 8)     # hinge knuckle at origin
    rm = solid("Porthole_Hero_GlassRim", [M['brass']], gl, rim, assembly_group="details", hero=True)
    gl.matrix_world = Matrix.Translation(c + n*0.12) @ q @ Matrix.Translation(hinge_local)
    empty_at("ANCHOR_porthole_01", c + n*0.15, root)

def stockless_anchor(bm, c, side, n):
    # Admiralty pattern stockless bower anchor (60 cwt) seated in a recessed pocket
    add_box(bm, c + Vector((0, 0, 0.45)), (0.18, 0.22, 1.5))                 # shank
    add_cyl(bm, c + Vector((0, 0, 1.25)), c + Vector((0, 0, 1.45)), 0.14, 0.14, 8)   # shackle
    add_box(bm, c + Vector((0, 0, -0.35)), (0.34, 0.9, 0.3))                 # crown
    for d in (-1, 1):                                                     # flukes
        vs = add_box(bm, c + Vector((0, d*0.45, -0.05)), (0.22, 0.32, 0.75))
        bmesh.ops.rotate(bm, verts=vs, cent=c + Vector((0, d*0.45, -0.35)), matrix=Matrix.Rotation(-d*0.35, 3, 'X'))

def build_ground_tackle(root):
    G = group("GRP_DeckEquipment", root, assembly_group="equipment")
    s0 = 0.925
    for side, nm in ((1, "Port"), (-1, "Starboard")):
        z0 = top_z(s0) - 2.2; hb = section_hb(s0, z0)
        n = hull_normal(s0, z0, side)
        def pocket(bm, hb=hb, z0=z0):
            vs = add_box(bm, (0, 0, 0), (0.08, 1.4, 2.2))
            for v in vs: v.co.x += side*(hb-0.02)
            bmesh.ops.translate(bm, vec=(0, Y(s0), z0+0.3), verts=vs)
        solid(f"Anchor_Pocket_{nm}", [M['black']], G, pocket, smooth=False, assembly_group="equipment", assembly_order=70, deck_level="hull")
        def anc(bm, hb=hb, z0=z0):
            stockless_anchor(bm, Vector((side*(hb+0.12), Y(s0), z0)), side, n)
        solid(f"Anchor_{nm}", [M['black']], G, anc, smooth=False, assembly_group="equipment", assembly_order=71, deck_level="hull")
        # stud-link cable: hawse pipe -> cable holder -> navel pipe
        def chain(bm):
            pts = [Vector((side*1.7, Y(0.935), deck_z(0.935)+0.05)), Vector((side*1.05, Y(0.895), deck_z(0.895)+0.55)),
                   Vector((side*0.95, Y(0.872), deck_z(0.872)+0.05))]
            k = 0
            for a, b in zip(pts, pts[1:]):
                d = b-a; nlinks = int(d.length/0.19)
                for i in range(nlinks):
                    p = a + d*(i+0.5)/nlinks
                    vs = add_torus(bm, (0, 0, 0), 0.085, 0.022, axis='Z', seg=8, rseg=4)
                    bmesh.ops.scale(bm, vec=(0.65, 1.0, 1.0), verts=vs)
                    rot = d.normalized().to_track_quat('Y', 'Z').to_matrix().to_4x4() @ Matrix.Rotation((k % 2)*math.pi/2, 4, 'Y')
                    bmesh.ops.transform(bm, matrix=Matrix.Translation(p) @ rot, verts=vs); k += 1
        solid(f"Anchor_Cable_{nm}", [M['chain']], G, chain, assembly_group="equipment", assembly_order=72, deck_level="upper")
        # cable holder / capstan head (twin-headed capstan, INA paper)
        def cap(bm):
            z = deck_z(0.895)
            add_cyl(bm, (side*1.05, Y(0.895), z), (side*1.05, Y(0.895), z+0.35), 0.75, 0.7, 24)
            add_cyl(bm, (side*1.05, Y(0.895), z+0.35), (side*1.05, Y(0.895), z+0.75), 0.42, 0.5, 20)
            add_cyl(bm, (side*1.05, Y(0.895), z+0.75), (side*1.05, Y(0.895), z+0.82), 0.55, 0.55, 20)
        solid(f"Capstan_Fwd_{nm}", [M['black']], G, cap, assembly_group="equipment", assembly_order=73, deck_level="upper")
        def pipe(bm):
            add_cyl(bm, (side*1.7, Y(0.935), deck_z(0.935)-0.02), (side*1.7, Y(0.935), deck_z(0.935)+0.12), 0.32, 0.3, 16)
            add_cyl(bm, (side*0.95, Y(0.872), deck_z(0.872)-0.02), (side*0.95, Y(0.872), deck_z(0.872)+0.15), 0.28, 0.26, 16)
        solid(f"Hawse_Pipes_{nm}", [M['steel']], G, pipe, assembly_group="equipment", deck_level="upper")
    # after capstan (wire hawsers) on quarterdeck
    def acap(bm):
        z = deck_z(0.03); add_cyl(bm, (0, Y(0.03), z), (0, Y(0.03), z+0.7), 0.4, 0.45, 20)
        add_cyl(bm, (0, Y(0.03), z+0.7), (0, Y(0.03), z+0.78), 0.55, 0.55, 20)
    solid("Capstan_Aft", [M['black']], G, acap, assembly_group="equipment", assembly_order=74, deck_level="upper")
    # mooring bollards (pairs) and mushroom ventilators
    def bollards(bm):
        for s in (0.975, 0.84, 0.62, 0.30, 0.075, 0.02):
            D = deck_z(s); hb = section_hb(s, top_z(s)) - 0.55
            if hb < 0.5: continue
            for side in (1, -1):
                for dy in (-0.32, 0.32):
                    add_cyl(bm, (side*hb, Y(s)+dy, D), (side*hb, Y(s)+dy, D+0.55), 0.15, 0.15, 12)
                    add_cyl(bm, (side*hb, Y(s)+dy, D+0.55), (side*hb, Y(s)+dy, D+0.6), 0.2, 0.2, 12)
                add_box(bm, (side*hb, Y(s), D+0.04), (0.5, 1.1, 0.08))
    solid("Bollards", [M['black']], G, bollards, assembly_group="equipment", assembly_order=75, deck_level="upper")
    def vents(bm):
        for s, x in ((0.82, 2.6), (0.82, -2.6), (0.79, 3.4), (0.79, -3.4)):
            D = deck_z(s); add_cyl(bm, (x, Y(s), D), (x, Y(s), D+0.8), 0.18, 0.18, 12)
            add_sphere(bm, (x, Y(s), D+0.85), 0.4, (1, 1, 0.35), seg=16, rings=6)
    solid("Ventilators_Forecastle", [M['white']], G, vents, assembly_group="equipment", assembly_order=76, deck_level="upper")
    # jack staff (bow) and ensign staff (stern)
    solid("Flagstaff_Jack", [M['varnish']], G, lambda bm: add_cyl(bm, (0, Y(0.992), top_z(0.992)), (0, Y(0.996), top_z(0.992)+5.0), 0.06, 0.03, 8),
          assembly_group="equipment", deck_level="upper")
    solid("Flagstaff_Ensign", [M['varnish']], G, lambda bm: add_cyl(bm, (0, Y(0.012), top_z(0.012)), (0, Y(0.004), top_z(0.012)+6.0), 0.07, 0.03, 8),
          assembly_group="equipment", deck_level="upper")
    return G

def build_propulsion(root):
    G = group("GRP_Propulsion", root, assembly_group="propulsion")
    xs = 3.3; sp = 0.095
    # bottom of hull at x = xs near the propeller station
    zb = -T
    for zz in [-T + i*0.05 for i in range(200)]:
        if section_hb(sp, zz) >= xs: zb = zz; break
    R = 10.25*FT/2; zc = min(zb - 0.84 - R, -T + R + 0.1)
    for side, nm in ((1, "Port"), (-1, "Starboard")):
        def boss(bm):   # shaft bossings (no A-brackets on Britannia, INA paper)
            a = Vector((side*xs, Y(0.30), -T+1.2)); b = Vector((side*xs, Y(sp+0.012), zc))
            d = b-a; n = 14
            for i in range(n):
                t0, t1 = i/n, (i+1)/n
                r0 = 0.25 + 0.45*math.sin(math.pi*min(1, t0*1.2))**0.7
                r1 = 0.25 + 0.45*math.sin(math.pi*min(1, t1*1.2))**0.7
                add_cyl(bm, a+d*t0, a+d*t1, r0, r1, 16, cap=(i in (0, n-1)))
        solid(f"Shaft_Bossing_{nm}", [M['red']], G, boss, assembly_group="propulsion", assembly_order=40, deck_level="hull")
        def prop(bm):
            add_sphere(bm, (0, 0, 0), 0.32, (1, 1.6, 1), seg=16, rings=8)
            for k in range(4):
                vs = add_sphere(bm, (0, 0, R*0.55), 1.0, (0.06, 0.32, R*0.48), seg=10, rings=6)
                bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(math.radians(25), 3, 'Z'))
                bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(k*math.pi/2, 3, 'Y'))
        p = solid(f"Propeller_{nm}", [M['brass']], G, prop, assembly_group="propulsion", assembly_order=41, deck_level="hull",
                  note="origin on shaft axis; spin about local Y")
        p.location = (side*xs, Y(sp), zc)
    def rudder(bm):
        vs = add_box(bm, (0, 0, 0), (0.45, 3.4, 4.0))
        bmesh.ops.translate(bm, vec=(0, Y(0.045), keel_z(0.045) - 1.6), verts=vs)
    solid("Rudder", [M['red']], G, rudder, smooth=False, assembly_group="propulsion", assembly_order=42, deck_level="hull")
    return G

def build_blueprint(root):
    """Line-only geometry (exported as GL LINES) for the blueprint-to-reality morph."""
    G = group("GRP_Blueprint", root, assembly_group="blueprint", note="hidden by default; edges only")
    bm = bmesh.new()
    for k in range(21):
        s = 0.02 + 0.96*k/20; prev = None
        zs = [keel_z(s) + (top_z(s)-keel_z(s))*i/24 for i in range(25)]
        pts = [(section_hb(s, z), Y(s), z) for z in zs]
        pts = [(-x, y, z) for x, y, z in reversed(pts)] + pts
        vs = [bm.verts.new(p) for p in pts]
        for a, b in zip(vs, vs[1:]): bm.edges.new((a, b))
    new_obj("Blueprint_Stations", bm, [M['blueprint']], G, smooth=False, assembly_group="blueprint")
    bm = bmesh.new()
    for z in (-3.5, -2.0, -0.8, 0.0, 1.5, 3.0, 4.5):
        for side in (1, -1):
            pts = [(side*section_hb(i/120, z), Y(i/120), z) for i in range(121) if keel_z(i/120) < z < top_z(i/120)]
            vs = [bm.verts.new(p) for p in pts]
            for a, b in zip(vs, vs[1:]): bm.edges.new((a, b))
    new_obj("Blueprint_Waterlines", bm, [M['blueprint']], G, smooth=False, assembly_group="blueprint")
    bm = bmesh.new()
    for fn in (top_z, keel_z, deck_z):
        vs = [bm.verts.new((0, Y(i/200), fn(i/200))) for i in range(201)]
        for a, b in zip(vs, vs[1:]): bm.edges.new((a, b))
    new_obj("Blueprint_Profile", bm, [M['blueprint']], G, smooth=False, assembly_group="blueprint")
    return G
