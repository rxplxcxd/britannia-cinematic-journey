from core import *
from superstructure import ladder

T_W = 0.12
def xwall(bm, y, xh, z0, h, openings=(), t=T_W):
    """Athwartship partition at y from -xh..xh with openings [(xc, w, oh)]."""
    cuts = sorted(openings); x = -xh
    for xc, w, oh in cuts:
        a, b = xc - w/2, xc + w/2
        if a > x: add_box(bm, ((x+a)/2, y, z0+h/2), (a-x, t, h))
        add_box(bm, (xc, y, z0 + oh + (h-oh)/2), (w, t, h-oh))
        x = b
    if xh > x: add_box(bm, ((x+xh)/2, y, z0+h/2), (xh-x, t, h))
def ywall(bm, x, y0, y1, z0, h, openings=(), t=T_W):
    """Fore-aft wall at x from y0..y1 (y0<y1) with openings [(yc, w, oh)]."""
    y = y0
    for yc, w, oh in sorted(openings):
        a, b = yc - w/2, yc + w/2
        if a > y: add_box(bm, (x, (y+a)/2, z0+h/2), (t, a-y, h))
        add_box(bm, (x, yc, z0 + oh + (h-oh)/2), (t, w, h-oh))
        y = b
    if y1 > y: add_box(bm, (x, (y+y1)/2, z0+h/2), (t, y1-y, h))

def chair(bm, c, rot, seat=0.46, w=0.5, back=0.55, arms=False, upholster=False):
    vs = []
    vs += add_box(bm, (0, 0, seat), (w, w, 0.08 if not upholster else 0.18))
    vs += add_box(bm, (0, w/2-0.04, seat + back/2), (w, 0.07 if not upholster else 0.2, back))
    if arms:
        for dx in (-w/2, w/2): vs += add_box(bm, (dx, 0, seat+0.18), (0.1 if upholster else 0.05, w, 0.3 if upholster else 0.05))
    if not upholster:
        for dx in (-w/2+0.04, w/2-0.04):
            for dy in (-w/2+0.04, w/2-0.04): vs += add_box(bm, (dx, dy, seat/2), (0.045, 0.045, seat))
    else:
        vs += add_box(bm, (0, 0, seat/2 - 0.05), (w, w, seat - 0.1))
    bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(rot, 3, 'Z'))
    bmesh.ops.translate(bm, vec=Vector(c), verts=vs)
def sofa(bm, c, rot, length=2.1):
    vs = []
    vs += add_box(bm, (0, 0, 0.22), (length, 0.9, 0.44)); vs += add_box(bm, (0, 0.38, 0.62), (length, 0.18, 0.5))
    for dx in (-length/2, length/2): vs += add_box(bm, (dx, 0, 0.5), (0.18, 0.9, 0.35))
    bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(rot, 3, 'Z')); bmesh.ops.translate(bm, vec=Vector(c), verts=vs)
def table(bm, c, size, h=0.74, legs=True, round_r=None):
    x, y, z = c
    if round_r:
        add_cyl(bm, (x, y, z+h-0.04), (x, y, z+h), round_r, round_r, 24); add_cyl(bm, (x, y, z), (x, y, z+h-0.04), 0.06, 0.06, 8)
        add_cyl(bm, (x, y, z), (x, y, z+0.04), round_r*0.5, round_r*0.5, 16); return
    sx, sy = size
    add_box(bm, (x, y, z+h-0.025), (sx, sy, 0.05))
    if legs:
        for dx in (-sx/2+0.08, sx/2-0.08):
            for dy in (-sy/2+0.08, sy/2-0.08): add_box(bm, (x+dx, y+dy, z+(h-0.05)/2), (0.07, 0.07, h-0.05))
def cabinet(bm, c, size): add_box(bm, (c[0], c[1], c[2]+size[2]/2), size)
def lamp(bm, c, r=0.22): add_cyl(bm, (c[0], c[1], c[2]-0.05), c, r, r*0.8, 16)
def bed(bm, c, rot):
    vs = add_box(bm, (0, 0, 0.25), (0.95, 2.0, 0.5)) + add_box(bm, (0, 0.98, 0.55), (0.95, 0.06, 1.1))
    bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(rot, 3, 'Z')); bmesh.ops.translate(bm, vec=Vector(c), verts=vs)

def build_interior(root, H):
    G = group("GRP_Interior", root, assembly_group="interior", note="navigable interiors; reconstructed from INA 1954 paper, museum descriptions and room data")
    R = {}
    def room(name, **props): R[name] = group(name, G, assembly_group="interior", **props); return R[name]
    z0 = UD + 0.03; hh = SD - UD - 0.05; xi = 6.5 - 0.16
    y_ = Y
    sA, sB, sC, sLob, sD, sE, sF = 0.1205, 0.156, 0.195, 0.215, 0.31, 0.62, 0.745
    # ---------------- partitions on the upper deck (state apartments)
    def parts(bm):
        xwall(bm, Y(sA), xi, z0, hh, [(-3.7, 2.0, 2.5), (3.7, 2.0, 2.5)])                       # sliding screens drawing room / ante-room
        xwall(bm, Y(sB), xi, z0, hh, [(0, 4.4, 2.6)])                       # sliding screens ante-room / vestibule
        xwall(bm, Y(sLob), xi, z0, hh, [(0, 2.0, 2.4)])                     # double doors vestibule -> dining room
        xwall(bm, Y(sD), xi, z0, hh, [(4.0, 1.0, 2.1), (0, 1.6, 2.2)])      # pantry service door + corridor
        for sd in (1, -1):                                                 # sitting rooms flanking the vestibule
            ywall(bm, sd*2.8, Y(sC), Y(sB), z0, hh, [((Y(sC)+Y(sB))/2, 0.95, 2.1)])
            add_box(bm, (sd*(2.8+xi)/2, Y(sC), z0+hh/2), (xi-2.8, T_W, hh))
        # forward corridor with cabin doors
        for sd in (1, -1):
            ops = [(Y(sD) - k*4.2 - 2.0, 0.85, 2.05) for k in range(int((Y(sD)-Y(sE))/4.2))]
            ywall(bm, sd*0.85, Y(sE), Y(sD), z0, hh, ops)
            for k in range(int((Y(sD)-Y(sE))/4.2)+1):
                add_box(bm, (sd*(0.85+xi)/2, Y(sD)-k*4.2, z0+hh/2), (xi-0.85, T_W, hh))
        xwall(bm, Y(sE), xi, z0, hh, [(0, 1.0, 2.1)])
    solid("Partitions_UpperDeck", [M['wall']], G, parts, smooth=False, assembly_group="interior", deck_level="upper")
    # sliding screen panels (partly folded back)
    def screens(bm):
        for sd in (1, -1):          # folding screens in the drawing-room openings
            for k in range(3): add_box(bm, (sd*(3.7 + 0.75 - k*0.18), Y(sA) - 0.12 - k*0.05, z0+1.25), (0.06, 0.62, 2.45))
            for k in range(3): add_box(bm, (sd*(2.2 - 0.35 - k*0.18), Y(sB) + 0.12 + k*0.05, z0+1.3), (0.06, 0.62, 2.55))
    solid("Sliding_Screens", [M['mahog']], G, screens, smooth=False, assembly_group="interior", deck_level="upper", uv_tile=1.5)
    # state entrance doors (hinged leaves, origin on hinge)
    for sd, nm in ((1, "Port"), (-1, "Starboard")):
        d = solid(f"Door_StateEntrance_{nm}", [M['varnish']], G, lambda bm: add_box(bm, (0, -0.55, 1.07), (0.06, 1.1, 2.12)),
                  smooth=False, assembly_group="interior", deck_level="upper", note="origin = hinge; rotate about local Z to open")
        d.location = (sd*(6.5-0.08), Y(0.205)+0.55, UD+0.02)

    # ---------------- State Drawing Room (official room data 9.6 x 7.6 m, 3 m high)
    rm = room("INT_StateDrawingRoom", source="royalyachtbritannia.co.uk room data; piano: Welmar baby grand")
    yc = (Y(0.05) + Y(sA))/2 + 0.6
    def dr_soft(bm):
        sofa(bm, (0, Y(sA)+3.1, z0), math.pi, 2.3); sofa(bm, (0, Y(sA)+6.2, z0), 0, 2.3)
        for sd in (1, -1):
            chair(bm, (sd*2.1, Y(sA)+4.65, z0), sd*math.pi/2, seat=0.42, w=0.8, back=0.5, arms=True, upholster=True)
            chair(bm, (sd*4.6, Y(sA)+2.0, z0), math.pi + sd*0.5, seat=0.42, w=0.8, back=0.5, arms=True, upholster=True)
    solid("Drawing_Room_Seating", [M['fabric_c']], rm, dr_soft, smooth=False, assembly_group="interior", deck_level="upper")
    def dr_wood(bm):
        table(bm, (0, Y(sA)+4.65, z0), (1.2, 0.7), h=0.45)
        cabinet(bm, (-5.6, Y(sA)+1.2, z0), (0.45, 2.2, 2.1))            # bookcase
        cabinet(bm, (5.7, Y(sA)+4.8, z0), (0.45, 1.6, 0.9))             # cabinet concealing the television
        for sd in (1, -1): table(bm, (sd*3.0, Y(sA)+2.8, z0), None, h=0.6, round_r=0.3)
    solid("Drawing_Room_Furniture", [M['mahog']], rm, dr_wood, smooth=False, assembly_group="interior", deck_level="upper", uv_tile=1.2)
    def fireplace(bm):   # electric fireplace (wood fires never lit on board)
        y = Y(sA) + 0.2
        add_box(bm, (0, y, z0+0.6), (1.8, 0.3, 1.2)); add_box(bm, (0, y+0.05, z0+1.25), (2.1, 0.42, 0.08))
    solid("Drawing_Room_Fireplace", [M['white']], rm, fireplace, smooth=False, assembly_group="interior", deck_level="upper")
    solid("Drawing_Room_Fireplace_Glow", [M['lamp']], rm, lambda bm: add_box(bm, (0, Y(sA)+0.36, z0+0.45), (1.0, 0.02, 0.5)), smooth=False, assembly_group="interior")
    def rug(bm): add_box(bm, (0, Y(sA)+4.65, z0+0.01), (5.0, 4.6, 0.02))
    solid("Drawing_Room_Rug", [M['carpet_r']], rm, rug, smooth=False, uv_tile=1.5, assembly_group="interior", deck_level="upper")
    def piano(bm):       # Welmar baby grand
        x, y = 3.4, Y(0.07)
        vs = add_box(bm, (0, 0, 0.75), (1.45, 1.55, 0.3)); 
        for v in vs:
            if v.co.y > 0: v.co.x *= 0.55 if v.co.x > 0 else 1.0
        add_box(bm, (0, -0.85, 0.72), (1.45, 0.25, 0.12))
        for p in ((-0.6, -0.65), (0.6, -0.65), (-0.1, 0.6)): add_cyl(bm, (p[0], p[1], 0), (p[0], p[1], 0.6), 0.05, 0.04, 8)
        lid = add_box(bm, (0, 0, 0.93), (1.42, 1.5, 0.02))
        bmesh.ops.rotate(bm, verts=lid, cent=(0.7, 0, 0.93), matrix=Matrix.Rotation(-0.5, 3, 'Y'))
        add_box(bm, (0, -1.35, 0.25), (1.0, 0.38, 0.5))   # stool
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(0.4, 3, 'Z'))
        bmesh.ops.translate(bm, vec=(x, y, z0), verts=bm.verts)
    solid("Piano_Welmar", [M['piano']], rm, piano, smooth=False, assembly_group="interior", deck_level="upper")
    # mantel clock above the fireplace: hands are separate objects with origin at the dial centre
    cc = Vector((0, Y(sA) + 0.3, z0 + 1.62))
    def case(bm):
        add_box(bm, cc + Vector((0, 0, 0)), (0.42, 0.16, 0.5)); add_cyl(bm, cc + Vector((0, 0.06, 0.06)), cc + Vector((0, 0.1, 0.06)), 0.17, 0.17, 24)
    solid("Clock_Case", [M['mahog']], rm, case, smooth=False, assembly_group="interior", deck_level="upper")
    solid("Clock_Face", [M['clockface']], rm, lambda bm: add_cyl(bm, cc + Vector((0, 0.1, 0.06)), cc + Vector((0, 0.105, 0.06)), 0.15, 0.15, 32),
          smooth=False, assembly_group="interior", deck_level="upper")
    for nm, ln, w, ang in (("Clock_Hand_Hour", 0.085, 0.012, (3 + 1/60)/12*2*math.pi), ("Clock_Hand_Minute", 0.13, 0.008, 1/60*2*math.pi)):
        h = solid(nm, [M['black']], rm, lambda bm, ln=ln, w=w: add_box(bm, (0, 0, ln/2 - 0.015), (w, 0.004, ln)), smooth=False,
                  assembly_group="interior", deck_level="upper", hand=True,
                  note="origin = dial centre; set to 15:01. glTF: clockwise = +rotation.z (radians from 12 o'clock)")
        h.location = cc + Vector((0, 0.11, 0.06)); h.rotation_euler = (0, -ang, 0)
    empty_at("ANCHOR_clock", cc + Vector((0, 1.2, 0.06)), root)

    # ---------------- Ante-room
    rm = room("INT_Anteroom", note="furniture largely a gift of the Swedish Royal Family; bookcase from Victoria and Albert")
    def ante(bm):
        yc_ = (Y(sA)+Y(sB))/2
        for sd in (1, -1):
            for k in (-1, 1): chair(bm, (sd*3.6 + k*0.9, yc_, z0), sd*math.pi/2 + math.pi, seat=0.42, w=0.75, back=0.5, arms=True, upholster=True)
    solid("Anteroom_Seating", [M['fabric_b']], rm, ante, smooth=False, assembly_group="interior", deck_level="upper")
    def ante_w(bm):
        yc_ = (Y(sA)+Y(sB))/2
        cabinet(bm, (5.9, yc_, z0), (0.4, 2.4, 2.0)); cabinet(bm, (-5.9, yc_, z0), (0.4, 1.4, 0.9))
        for sd in (1, -1): table(bm, (sd*3.6, yc_, z0), None, h=0.5, round_r=0.35)
    solid("Anteroom_Furniture", [M['mahog']], rm, ante_w, smooth=False, assembly_group="interior", deck_level="upper", uv_tile=1.2)

    # ---------------- Vestibule, main staircase, sitting rooms
    rm = room("INT_Vestibule", note="main staircase links upper deck vestibule with the royal apartments (INA 1954)")
    def stair(bm):
        p0 = Vector((0, Y(0.160), z0)); p1 = Vector((0, Y(0.160) - (RA - z0)/0.18*0.26, RA))
        n = int((RA - z0)/0.18)
        for k in range(n):
            add_box(bm, (0, p0.y - k*0.26 - 0.13, z0 + (k+1)*0.18 - 0.09), (1.5, 0.28, 0.18))
        for sd in (1, -1):
            add_tube(bm, [Vector((sd*0.8, p0.y, z0+0.95)), Vector((sd*0.8, p1.y, RA+0.95))], 0.03, 8)
            for k in range(0, n, 3): add_cyl(bm, (sd*0.8, p0.y - k*0.26, z0 + k*0.18), (sd*0.8, p0.y - k*0.26, z0 + k*0.18 + 0.95), 0.015, 0.015, 6)
    solid("Main_Staircase", [M['mahog']], rm, stair, smooth=False, assembly_group="interior", deck_level="upper", uv_tile=1.0)
    for sd, nm in ((1, "Port"), (-1, "Starboard")):
        r2 = room(f"INT_SittingRoom_{nm}", note="Her Majesty's and HRH's sitting rooms flank the vestibule (INA 1954); side assignment unverified")
        def sit(bm, sd=sd):
            yc_ = (Y(sB)+Y(sC))/2
            table(bm, (sd*5.6, yc_, z0), (0.7, 1.4)); chair(bm, (sd*4.9, yc_, z0), -sd*math.pi/2)
            cabinet(bm, (sd*3.1, yc_+1.0, z0), (0.4, 1.2, 1.8))
        solid(f"SittingRoom_{nm}_Furniture", [M['mahog']], r2, sit, smooth=False, assembly_group="interior", deck_level="upper", uv_tile=1.2)
        solid(f"SittingRoom_{nm}_Seating", [M['fabric_c']], r2,
              lambda bm, sd=sd: sofa(bm, (sd*4.4, (Y(sB)+Y(sC))/2 - 1.2, z0), 0, 1.8), smooth=False, assembly_group="interior", deck_level="upper")

    # ---------------- State Dining Room: 32-seat mahogany table
    rm = room("INT_StateDiningRoom", note="largest room on board; 32-seat mahogany table")
    yc_d = (Y(sLob) + Y(sD))/2
    def dining(bm):
        table(bm, (0, yc_d, z0), (1.45, 10.4))
        for sd in (1, -1): cabinet(bm, (sd*5.95, yc_d, z0), (0.5, 2.6, 0.95))
        for sd in (1, -1):
            for k in range(3): cabinet(bm, (sd*6.15, yc_d - 4.2 + k*4.2, z0+1.3), (0.2, 1.1, 1.0))   # display cases
    solid("Dining_Table", [M['mahog']], rm, dining, smooth=False, assembly_group="interior", deck_level="upper", uv_tile=1.5)
    def dchairs(bm):
        for k in range(15):
            y = yc_d - 4.9 + k*0.7
            chair(bm, (1.05, y, z0), math.pi/2, back=0.6); chair(bm, (-1.05, y, z0), -math.pi/2, back=0.6)
        chair(bm, (0, yc_d - 5.6, z0), 0, back=0.7); chair(bm, (0, yc_d + 5.6, z0), math.pi, back=0.7)
    solid("Dining_Chairs", [M['mahog']], rm, dchairs, smooth=False, assembly_group="interior", deck_level="upper", uv_tile=1.0, seats=32)
    solid("Dining_Carpet", [M['carpet_b']], rm, lambda bm: add_box(bm, (0, yc_d, z0+0.01), (6.5, 12.0, 0.02)), smooth=False, uv_tile=1.5, assembly_group="interior")

    # ---------------- royal apartments on the shelter deck
    zr = RA + 0.03; hr = RAT - RA - 0.05; xr = 5.5 - 0.16
    s1, s2, s3, s4, s5 = 0.19, 0.245, 0.27, 0.29, 0.345
    def rparts(bm):
        xwall(bm, Y(s1), xr, zr, hr, [(0, 2.0, 2.2)])                      # Sun Lounge / corridor
        for sd in (1, -1):
            ops = [((Y(s1)+Y(s2))/2 + 1.5, 0.85, 2.05), ((Y(s2)+Y(s3))/2, 0.8, 2.05), ((Y(s3)+Y(s4))/2, 0.75, 2.05),
                   ((Y(s4)+Y(s5))/2, 0.85, 2.05), ((Y(s5)+Y(0.40))/2, 0.85, 2.05)]
            ywall(bm, sd*1.0, Y(0.40), Y(s1), zr, hr, ops)
            for s_ in (s2, s3, s4, s5): add_box(bm, (sd*(1.0+xr)/2, Y(s_), zr+hr/2), (xr-1.0, T_W, hr))
        xwall(bm, Y(0.40)+0.1, xr, zr, hr)
    solid("Partitions_RoyalApartments", [M['wall']], G, rparts, smooth=False, assembly_group="interior", deck_level="royal")
    rm = room("INT_SunLounge", note="Queen Elizabeth II's favourite room; opens on to the verandah")
    def sun(bm):
        y = (Y(0.155)+Y(s1))/2
        for k in range(5):
            a = math.pi*(0.15 + 0.7*k/4); chair(bm, (3.2*math.cos(a), y + 0.6 - 1.4*math.sin(a) + 0.4, zr), a - math.pi/2, w=0.62, arms=True)
        table(bm, (0, y, zr), None, h=0.55, round_r=0.5)
    solid("SunLounge_Furniture", [M['rattan']], rm, sun, smooth=False, assembly_group="interior", deck_level="royal")
    solid("SunLounge_Telephone", [M['black']], rm, lambda bm: add_box(bm, (xr-0.05, Y(s1)+0.6, zr+1.4), (0.08, 0.18, 0.25)), smooth=False, assembly_group="interior")
    for sd, nm in ((1, "Port"), (-1, "Starboard")):
        rm = room(f"INT_RoyalBedroom_{nm}", note="separate royal bedroom suites with dressing room and bathroom (INA 1954); occupant by side unverified")
        def bedroom(bm, sd=sd):
            y = (Y(s1)+Y(s2))/2
            bed(bm, (sd*(xr-1.2), y, zr), sd*math.pi/2 - math.pi/2 + (math.pi if sd < 0 else 0))
            cabinet(bm, (sd*(xr-0.3), y+2.6, zr), (0.5, 1.2, 0.85)); cabinet(bm, (sd*1.4, y-1.8, zr), (0.5, 1.6, 2.0))
            chair(bm, (sd*2.2, y+2.0, zr), sd*math.pi/2, upholster=True, w=0.7, arms=True)
            cabinet(bm, (sd*(1.0+xr)/2, (Y(s2)+Y(s3))/2 + 0.6, zr), (2.2, 0.55, 2.0))   # dressing room wardrobes
            add_box(bm, (sd*(xr-0.8), (Y(s3)+Y(s4))/2, zr+0.3), (1.6, 0.75, 0.6))       # bath
        solid(f"RoyalBedroom_{nm}_Furniture", [M['mahog']], rm, bedroom, smooth=False, assembly_group="interior", deck_level="royal", uv_tile=1.2)

    # ---------------- wheelhouse (wheel without forward view) and bridge
    rm = room("INT_Wheelhouse", note="steering by voice-pipe orders from the bridge above")
    zw = SD + 0.03
    def wheel(bm):
        y = Y(0.715)
        add_cyl(bm, (0, y+0.3, zw), (0, y+0.3, zw+1.0), 0.25, 0.2, 16)
        add_torus(bm, (0, y, zw+1.25), 0.55, 0.035, axis='Y', seg=24, rseg=6)
        for k in range(8):
            a = k*math.pi/4; add_cyl(bm, (0, y, zw+1.25), (0.72*math.sin(a), y, zw+1.25+0.72*math.cos(a)), 0.03, 0.025, 6)
        for sd in (1, -1):    # engine telegraphs
            add_cyl(bm, (sd*1.4, y+0.4, zw), (sd*1.4, y+0.4, zw+1.0), 0.12, 0.12, 12)
            add_cyl(bm, (sd*1.4, y+0.32, zw+1.15), (sd*1.4, y+0.48, zw+1.15), 0.24, 0.24, 20)
        for k in range(4): add_cyl(bm, (-0.6+0.4*k, y-0.6, zw+1.0), (-0.6+0.4*k, y-0.6, BD), 0.05, 0.05, 8)   # voice pipes
    solid("Wheelhouse_Equipment", [M['brass']], rm, wheel, smooth=False, assembly_group="interior", deck_level="wheelhouse")
    rm = room("INT_Bridge", note="Captain's chair - all others stood; gyro compass beside the binnacle; chart house immediately aft")
    zb = BD + 0.03
    def bridge(bm):
        y = Y(0.728)
        add_cyl(bm, (0, y, zb), (0, y, zb+1.1), 0.22, 0.2, 16); add_sphere(bm, (0, y, zb+1.25), 0.25, (1, 1, 0.6), seg=12, rings=6)
        add_cyl(bm, (0.9, y+0.3, zb), (0.9, y+0.3, zb+1.0), 0.18, 0.18, 12)                  # gyro repeater
        for k in range(5): add_cyl(bm, (-2.0+1.0*k, y+0.6, zb+0.2), (-2.0+1.0*k, y+0.6, zb+1.2), 0.05, 0.05, 8)  # voice pipes
    solid("Bridge_Instruments", [M['brass']], rm, bridge, smooth=False, assembly_group="interior", deck_level="bridge")
    solid("Bridge_CaptainsChair", [M['fabric_b']], rm, lambda bm: chair(bm, (3.0, Y(0.722), zb), math.pi, seat=0.75, w=0.6, arms=True, upholster=True),
          smooth=False, assembly_group="interior", deck_level="bridge")
    def partition_b(bm): xwall(bm, Y(0.71), 5.5-0.16, zb, BT-BD-0.05, [(0, 1.0, 2.1)])
    solid("Partitions_Bridge", [M['crewwall']], rm, partition_b, smooth=False, assembly_group="interior", deck_level="bridge")
    rm2 = room("INT_ChartHouse", note="course plotted here, state visits planned up to a year ahead")
    solid("ChartHouse_Table", [M['mahog']], rm2, lambda bm: table(bm, (0, Y(0.69), zb), (2.4, 1.3), h=0.95), smooth=False, uv_tile=1.0, assembly_group="interior", deck_level="bridge")
    def mapsurf(bm):
        y = Y(0.69); vs = [bm.verts.new((x, y+yy, zb+0.951)) for x, yy in ((-1.15, 0.6), (1.15, 0.6), (1.15, -0.6), (-1.15, -0.6))]
        bm.faces.new(vs); uv = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for l, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = (u, v)
    me_ = bmesh.new(); mapsurf(me_)
    new_obj("Map_Surface_ChartTable", me_, [M['map']], rm2, smooth=False, assembly_group="interior", deck_level="bridge",
            note="UV 0..1 rectangle for a world-map texture (map reveal transition)")
    empty_at("ANCHOR_chart_table", (0, Y(0.69)+1.4, zb+1.9), root)

    # ---------------- crew mess deck forward (hammocks until 1973)
    rm = room("INT_CrewMess", note="broadside mess forward; Yachtsmen slept in hammocks until 1973")
    zf = 2.55; zc_ = 5.55; m0, m1 = 0.745, 0.84
    def lining(bm):
        NSl = 24
        for sd in (1, -1):
            prev = None
            for i in range(NSl+1):
                s = m0 + (m1-m0)*i/NSl
                a = bm.verts.new((sd*(section_hb(s, zf)-0.12), Y(s), zf)); b = bm.verts.new((sd*(section_hb(s, zc_)-0.12), Y(s), zc_))
                if prev: bm.faces.new((prev[0], a, b, prev[1]) if sd > 0 else (prev[0], prev[1], b, a))
                prev = (a, b)
        for s in (m0, m1):
            hbf, hbc = section_hb(s, zf)-0.12, section_hb(s, zc_)-0.12
            bm.faces.new([bm.verts.new(p) for p in ((-hbf, Y(s), zf), (hbf, Y(s), zf), (hbc, Y(s), zc_), (-hbc, Y(s), zc_))])
        prev = None
        for i in range(NSl+1):
            s = m0 + (m1-m0)*i/NSl; hb = section_hb(s, zc_)-0.12
            a = bm.verts.new((hb, Y(s), zc_-0.01)); b = bm.verts.new((-hb, Y(s), zc_-0.01))
            if prev: bm.faces.new((prev[0], prev[1], b, a))
            prev = (a, b)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        cen = Vector((0, Y((m0+m1)/2), (zf+zc_)/2))
        for f in bm.faces:
            if f.normal.dot(cen - f.calc_center_median()) < 0: f.normal_flip()
    solid("CrewMess_Lining", [M['crewwall']], rm, lining, smooth=False, assembly_group="interior", deck_level="hull")
    def mfloor(bm):
        prev = None
        for i in range(25):
            s = m0 + (m1-m0)*i/24; hb = section_hb(s, zf)-0.12
            a = bm.verts.new((hb, Y(s), zf)); b = bm.verts.new((-hb, Y(s), zf))
            if prev: bm.faces.new((prev[0], prev[1], b, a))
            prev = (a, b)
        for f in bm.faces:
            if f.normal.z < 0: f.normal_flip()
    solid("CrewMess_Floor", [M['lino']], rm, mfloor, smooth=False, assembly_group="interior", deck_level="hull")
    def mess(bm):
        for k in range(4):
            y = Y(m0 + 0.012 + k*0.021)
            for sd in (1, -1):
                table(bm, (sd*2.3, y, zf), (2.4, 0.8)); add_box(bm, (sd*2.3, y-0.65, zf+0.22), (2.4, 0.3, 0.44)); add_box(bm, (sd*2.3, y+0.65, zf+0.22), (2.4, 0.3, 0.44))
        for k in range(6): add_cyl(bm, (-3.8, Y(m0+0.008+k*0.0145), zc_-0.3), (3.8, Y(m0+0.008+k*0.0145), zc_-0.3), 0.03, 0.03, 6)   # hammock bars
    solid("CrewMess_Furniture", [M['steel']], rm, mess, smooth=False, assembly_group="interior", deck_level="hull")

    # ---------------- interior lighting fixtures
    def lamps(bm):
        for y in (Y(0.09), Y(0.105), (Y(sA)+Y(sB))/2, (Y(sB)+Y(sC))/2):
            for x in (-2.5, 2.5): lamp(bm, (x, y, SD-0.04))
        for k in range(4): lamp(bm, (0, yc_d - 4.5 + k*3.0, SD-0.04), 0.3)
        for k in range(7): lamp(bm, (0, Y(sD) - 2 - k*4.2, SD-0.04), 0.15)
        for y in ((Y(0.155)+Y(s1))/2, (Y(s1)+Y(s2))/2, (Y(s4)+Y(s5))/2):
            for x in (-3.2, 0, 3.2): lamp(bm, (x, y, RAT-0.04), 0.18)
        for k in range(4): lamp(bm, (0, Y(m0+0.015+k*0.022), 5.5), 0.15)
        lamp(bm, (0, Y(0.70), BT-0.04), 0.2); lamp(bm, (0, Y(0.69), BT-0.04), 0.2); lamp(bm, (0, Y(0.70), BD-0.04), 0.2)
    solid("Interior_Lamps", [M['lamp']], G, lamps, smooth=False, assembly_group="lights", deck_level="interior")

    # ---------------- anchors for camera choreography inside
    for nm, loc in {
        "ANCHOR_int_drawing_room": (0.0, Y(0.085), UD+1.6),
        "ANCHOR_int_anteroom":     (0.0, (Y(sA)+Y(sB))/2, UD+1.6),
        "ANCHOR_int_vestibule":    (0.0, Y(0.205), UD+1.6),
        "ANCHOR_int_dining_room":  (0.0, yc_d + 5.0, UD+1.7),
        "ANCHOR_int_corridor_start": (0.0, Y(sD)-0.5, UD+1.6),
        "ANCHOR_int_corridor_end": (0.0, Y(sE)+0.5, UD+1.6),
        "ANCHOR_int_sun_lounge":   (0.0, (Y(0.155)+Y(s1))/2, RA+1.5),
        "ANCHOR_int_royal_corridor": (0.0, Y(0.30), RA+1.5),
        "ANCHOR_int_wheelhouse":   (0.0, Y(0.69), SD+1.6),
        "ANCHOR_int_bridge":       (0.0, Y(0.715), BD+1.65),
        "ANCHOR_int_crew_mess":    (0.0, Y(0.79), 4.1),
        "ANCHOR_window_drawing_room": (0.0, Y(0.045) + 6.0, UD+1.65),
        "ANCHOR_interior_door":    (7.4, Y(0.205), UD+1.2),
        "ANCHOR_deck_entry":       (7.4, Y(0.24), UD+1.6),
    }.items():
        empty_at(nm, loc, root)
    return G
