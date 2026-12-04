from core import *
from superstructure import *

def build_superstructure(root):
    G = group("GRP_Superstructure", root, assembly_group="superstructure")
    H = {}
    # Upper-deck house: state apartments aft, ship's company forward (INA paper)
    h1 = House("House_UpperDeck", 0.045, 0.745, 13.0, UD, SD-UD, 3.9, 3.0, G, deck_level="upper", order=100,
               roof="Deck_Shelter", floor_mat=M['parquet'])
    s = 0.068
    while s < 0.305:      # tall state-room windows
        if abs(s-0.205) > 0.012: h1.side_window(s, UD+1.65, 1.45, 1.35)
        s += 2.15/L
    s = 0.322
    while s < 0.70:
        h1.side_window(s, UD+1.75, 0.9, 0.75); s += 2.3/L
    for a in [math.pi*(1.15 + 0.7*k/6) for k in range(7)]:        # drawing-room windows facing aft
        h1.arc_window('aft', a, UD+1.65, 1.2, 1.35)
    h1.door(0.205)        # state entrance doors (port & starboard)
    H['upper'] = h1; h1.build()
    # Royal apartments on shelter deck, floor 2 ft above the shelter deck (INA paper)
    h2 = House("House_RoyalApartments", 0.155, 0.40, 11.0, RA, RAT-RA, 0.0, 2.6, G, deck_level="royal", order=120,
               roof="Deck_RoyalApartments_Roof", floor_mat=M['carpet_b'])
    s = 0.185
    while s < 0.395:
        h2.side_window(s, RA+1.45, 1.15, 0.95); s += 2.4/L
    for a in [math.pi*(1.12 + 0.76*k/8) for k in range(9)]:       # Sun Lounge glazing
        h2.arc_window('aft', a, RA+1.5, 0.82, 1.45)
    H['royal'] = h2; h2.build()
    # Forward shelter-deck house: wheelhouse (no forward view - steered by voice pipe orders)
    h3 = House("House_Wheelhouse", 0.625, 0.742, 12.0, SD, BD-SD, 3.6, 0.0, G, deck_level="wheelhouse", order=140,
               roof="Deck_Bridge", floor_mat=M['lino'], wall_in=M['crewwall'])
    for s_ in (0.635, 0.66): h3.side_window(s_, SD+1.6, 0.6, 0.6)
    H['wheel'] = h3; h3.build()
    # Bridge
    h4 = House("House_Bridge", 0.66, 0.738, 11.0, BD, BT-BD, 3.4, 0.0, G, deck_level="bridge", order=160,
               roof="Deck_CompassPlatform", floor_mat=M['lino'], wall_in=M['crewwall'])
    for a in [math.pi*(0.14 + 0.72*k/10) for k in range(11)]:
        h4.arc_window('fore', a, BD+1.65, 0.7, 1.05)
    for s_ in (0.672, 0.69): h4.side_window(s_, BD+1.65, 0.9, 1.0)
    H['bridge'] = h4; h4.build()
    # Funnel casing
    h5 = House("House_FunnelCasing", 0.44, 0.555, 6.6, SD, 2.55, 1.6, 1.6, G, deck_level="shelter", order=180,
               roof="Deck_FunnelCasing")
    H['casing'] = h5; h5.build()
    # Verandah canopy and posts aft of the Sun Lounge, leading on to the sun deck
    def veranda(bm):
        pts = outline(Y(0.155)+0.01, Y(0.125)-2.0, 5.6, 0.0, 2.0)
        pts = [p for p in pts]; z = RAT
        b = [bm.verts.new((x, y, z)) for x, y in pts]; t = [bm.verts.new((x, y, z+0.12)) for x, y in pts]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3)
    def canopy(bm):
        vs = add_box(bm, (0, (Y(0.155)+Y(0.128))/2, RAT+0.06), (11.2, abs(Y(0.155)-Y(0.128)), 0.12))
        for x in (-5.3, -1.8, 1.8, 5.3):
            add_cyl(bm, (x, Y(0.129), SD+0.14), (x, Y(0.129), RAT), 0.07, 0.07, 10)
    solid("Verandah_Canopy", [M['white']], G, canopy, smooth=False, assembly_group="superstructure", assembly_order=125, deck_level="royal")
    # Bridge wings (open, with solid screens) to the ship's side
    def wings(bm):
        y0, y1 = Y(0.700), Y(0.676)
        for sd in (1, -1):
            add_box(bm, (sd*7.3, (y0+y1)/2, BD+0.07), (3.0, abs(y0-y1), 0.14))
            add_box(bm, (sd*8.75, (y0+y1)/2, BD+0.65), (0.1, abs(y0-y1), 1.1))
            add_box(bm, (sd*7.3, y0+0.05, BD+0.65), (3.0, 0.1, 1.1))
            for k in range(3):
                add_cyl(bm, (sd*(6.2+k*1.1), (y0+y1)/2, SD+0.1), (sd*(6.2+k*1.1), (y0+y1)/2, BD), 0.06, 0.06, 6) if k == 2 else None
    solid("Bridge_Wings", [M['white']], G, wings, smooth=False, assembly_group="superstructure", assembly_order=165, deck_level="bridge")
    # compass platform windscreen + binnacle (open upper bridge)
    def screen(bm):
        r = 5.3; e = 3.2; yF = Y(0.738)+3.4
        pts = [(r*math.cos(a), yF - e*math.sin(a)) for a in [math.pi*(0.08+0.84*k/24) for k in range(25)]]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            add_box(bm, ((x0+x1)/2, (y0+y1)/2, BT+0.14+0.55), (abs(x1-x0)+0.06, abs(y1-y0)+0.06, 1.1))
    solid("CompassPlatform_Screen", [M['white']], G, screen, smooth=False, assembly_group="superstructure", assembly_order=168, deck_level="bridge")
    def binn(bm):
        y = Y(0.722); z = BT+0.14
        add_cyl(bm, (0, y, z), (0, y, z+1.05), 0.28, 0.24, 16)
        add_sphere(bm, (0, y, z+1.2), 0.3, (1, 1, 0.6), seg=16, rings=8)
        for sd in (1, -1): add_sphere(bm, (sd*0.45, y, z+0.95), 0.12, seg=10, rings=6)   # quadrantal correctors
    solid("Compass_Binnacle", [M['brass']], G, binn, assembly_group="equipment", deck_level="bridge")
    return G, H

def build_railings(root, H):
    G = group("GRP_Railings", root, assembly_group="railings")
    h1 = H['upper']
    def ring_inset(pts, d):
        out = []
        for x, y in pts:
            out.append((x - math.copysign(d, x) if abs(x) > d else x, y))
        return out
    def sd_rails(bm):     # shelter deck perimeter, exposed part aft of the wheelhouse
        pts = [(x, y) for x, y in ring_inset(h1.roof_pts, 0.12) if y > Y(0.62)]
        port = sorted([p for p in pts if p[0] >= 0], key=lambda p: p[1]); stbd = sorted([p for p in pts if p[0] < 0], key=lambda p: -p[1])
        path = [(x, y, SD+0.14) for x, y in port + stbd]
        rail_path(bm, path, 1.0)
    solid("Railings_ShelterDeck", [M['white']], G, sd_rails, smooth=False, assembly_group="railings", assembly_order=300, deck_level="shelter")
    def ra_rails(bm):
        h2 = H['royal']; pts = ring_inset(h2.roof_pts, 0.1)
        rail_path(bm, [(x, y, h2.roof_z) for x, y in pts], 1.0, closed=True)
    solid("Railings_RoyalDeck", [M['white']], G, ra_rails, smooth=False, assembly_group="railings", assembly_order=301, deck_level="royal_roof")
    def br_rails(bm):
        h4 = H['bridge']; pts = [p for p in ring_inset(h4.roof_pts, 0.1) if p[1] > Y(0.712)]
        port = sorted([p for p in pts if p[0] >= 0], key=lambda p: p[1]); stbd = sorted([p for p in pts if p[0] < 0], key=lambda p: -p[1])
        rail_path(bm, [(x, y, h4.roof_z) for x, y in stbd[::-1]] + [(x, y, h4.roof_z) for x, y in port[::-1]], 1.0)
        h3 = H['wheel']; pts = [p for p in ring_inset(h3.roof_pts, 0.1) if p[1] > Y(0.668) and abs(p[0]) > 5.4]
        for sd in (1, -1):
            side = sorted([p for p in pts if p[0]*sd > 0], key=lambda p: p[1])
            if len(side) > 1: rail_path(bm, [(x, y, h3.roof_z) for x, y in side], 1.0)
        hc = H['casing']; rail_path(bm, [(x, y, hc.roof_z) for x, y in ring_inset(hc.roof_pts, 0.1)], 0.9, closed=True)
    solid("Railings_Bridge", [M['white']], G, br_rails, smooth=False, assembly_group="railings", assembly_order=302, deck_level="bridge")
    def ladders(bm):
        for sd in (1, -1):
            # upper deck walkway -> shelter deck (fore-aft ladders outboard of the house)
            ladder(bm, (sd*7.15, Y(0.585), UD+0.05), (sd*7.15, Y(0.555), SD+0.14), 0.75)
            ladder(bm, (sd*6.95, Y(0.10), UD+0.25), (sd*6.95, Y(0.125), SD+0.14), 0.75)
            # shelter deck -> bridge deck
            ladder(bm, (sd*5.0, Y(0.60), SD+0.14), (sd*5.0, Y(0.625), BD+0.14), 0.7)
            # bridge deck -> compass platform
            ladder(bm, (sd*3.0, Y(0.645), BD+0.14), (sd*3.0, Y(0.66), BT+0.14), 0.6)
            # shelter deck -> royal deck roof (aft)
        ladder(bm, (4.2, Y(0.150), SD+0.14), (4.2, Y(0.162), RAT+0.14), 0.6)
    solid("Ladders", [M['white']], G, ladders, smooth=False, assembly_group="railings", assembly_order=305, deck_level="shelter")
    return G

def build_funnel(root, H):
    G = group("GRP_Funnel", root, assembly_group="funnel")
    hc = H['casing']; fz0 = hc.roof_z; Hf = 7.8; rake = math.radians(7.0); fs = 0.4975
    def fn(bm):
        nseg = 36; rings = []
        levels = [0, 0.2, 0.4, 0.6, 0.8, 0.86, 0.861, 0.93, 1.0]
        for t in levels:
            z = fz0 + Hf*t; dy = math.tan(rake)*Hf*t; sc = 1.0 - 0.05*t
            rings.append([bm.verts.new((2.45*sc*math.cos(a), Y(fs) + dy + 3.9*sc*math.sin(a), z)) for a in [2*math.pi*i/nseg for i in range(nseg)]])
        for k in range(len(levels)-1):
            for i in range(nseg):
                f = bm.faces.new((rings[k][i], rings[k][(i+1)%nseg], rings[k+1][(i+1)%nseg], rings[k+1][i]))
                f.material_index = 1 if levels[k] >= 0.861 else 0
        c = bm.verts.new((0, Y(fs) + math.tan(rake)*Hf + 0.0, fz0 + Hf + 0.35))
        for i in range(nseg):
            f = bm.faces.new((rings[-1][i], rings[-1][(i+1)%nseg], c)); f.material_index = 1
    f = solid("Funnel", [M['buff'], M['black']], G, fn, assembly_group="funnel", assembly_order=190, deck_level="funnel")
    def sirens(bm):    # circular steam sirens set into either side of the funnel
        for sd in (1, -1):
            z = fz0 + Hf*0.62; y = Y(fs) + math.tan(rake)*Hf*0.62
            add_cyl(bm, (sd*2.3, y, z), (sd*2.5, y, z), 0.32, 0.32, 20)
            add_cyl(bm, (sd*2.5, y, z), (sd*2.57, y, z), 0.18, 0.12, 12)
    solid("Funnel_Sirens", [M['brass']], G, sirens, assembly_group="funnel", assembly_order=191, deck_level="funnel")
    def whips(bm):     # whip aerials on the sides of the funnel (INA paper)
        for sd in (1, -1):
            for dy in (-2.0, 1.6):
                add_cyl(bm, (sd*2.4, Y(fs)+dy, fz0+2.0), (sd*2.4, Y(fs)+dy+0.8, fz0+Hf+5.0), 0.04, 0.015, 5)
    solid("Funnel_WhipAerials", [M['rigging']], G, whips, smooth=False, assembly_group="rigging", assembly_order=192, deck_level="funnel")
    return G

# mast heights above underside of keel (INA Table I) -> above waterline
MASTS = {"Fore": (0.648, 133.0*FT - T, 1.625), "Main": (0.392, 139.25*FT - T, 1.75), "Mizzen": (0.178, 118.83*FT - T, 1.875)}
def mast_line(name, base_z):
    s, top, rake_in = MASTS[name]; rk = rake_in/12.0
    b = Vector((0, Y(s), base_z)); t = Vector((0, Y(s) + rk*(top-base_z), top))
    return b, t, rk

def build_masts(root, H):
    G = group("GRP_Masts", root, assembly_group="masts")
    bases = {"Fore": H['wheel'].roof_z, "Main": H['royal'].roof_z, "Mizzen": H['royal'].roof_z}
    tops = {}
    for nm in ("Fore", "Main", "Mizzen"):
        b, t, rk = mast_line(nm, bases[nm]); tops[nm] = (b, t)
        d = t-b
        if nm == "Main":    # top 20 ft hinged for passing under bridges (INA / museum)
            hz = t.z - 20*FT; h = b + d*((hz-b.z)/d.z)
            solid("Mast_Main", [M['mastbuff']], G, lambda bm: add_cyl(bm, b, h, 0.36, 0.2, 16), assembly_group="masts", assembly_order=210, deck_level="mast")
            top = solid("Mast_Main_HingedTop", [M['mastbuff']], G, lambda bm: add_cyl(bm, Vector((0, 0, 0)), t-h, 0.2, 0.08, 12),
                        assembly_group="masts", assembly_order=211, deck_level="mast", note="origin = hinge; rotate about local X to lower")
            top.location = h
        else:
            solid(f"Mast_{nm}", [M['mastbuff']], G, lambda bm: add_cyl(bm, b, t, 0.32 if nm == "Fore" else 0.28, 0.08, 16),
                  assembly_group="masts", assembly_order=200 if nm == "Fore" else 220, deck_level="mast")
        def fittings(bm, b=b, t=t, d=d, nm=nm):
            yz = b + d*0.55; add_cyl(bm, yz + Vector((-3.4, 0, 0)), yz + Vector((3.4, 0, 0)), 0.09, 0.09, 8)       # yard
            add_cyl(bm, t, t + Vector((0, 0, 0.12)), 0.18, 0.18, 10)                                                   # truck
            if nm == "Fore":
                p = b + d*0.30; add_cyl(bm, p, p + Vector((0, 0, 0.12)), 1.3, 1.3, 16)                                # radar platform
        solid(f"Mast_{nm}_Fittings", [M['mastbuff']], G, fittings, smooth=False, assembly_group="masts", assembly_order=230, deck_level="mast")
    # Type 974 navigational radar on the foremast platform
    b, t = tops["Fore"]; p = b + (t-b)*0.30 + Vector((0, 0, 0.12))
    def radar(bm):
        add_cyl(bm, p, p + Vector((0, 0, 0.6)), 0.15, 0.15, 10)
        add_box(bm, p + Vector((0, 0, 0.75)), (2.6, 0.3, 0.32))
    r = solid("Radar_Type974", [M['steel']], G, radar, smooth=False, assembly_group="masts", assembly_order=235, deck_level="mast",
              note="rotate about mast axis")
    # rigging: forestay, triatic stays, backstay, shrouds (wire, steamer practice)
    def rig(bm):
        fb, ft = tops["Fore"]; mb, mt = tops["Main"]; zb, zt = tops["Mizzen"]
        add_cyl(bm, ft - Vector((0, 0, 0.5)), Vector((0, Y(0.99), top_z(0.99)+4.6)), 0.022, 0.022, 4, cap=False)
        add_cyl(bm, ft - Vector((0, 0, 0.8)), mt - Vector((0, 0, 6.5)), 0.022, 0.022, 4, cap=False)
        add_cyl(bm, mt - Vector((0, 0, 6.6)), zt - Vector((0, 0, 0.8)), 0.022, 0.022, 4, cap=False)
        add_cyl(bm, zt - Vector((0, 0, 0.5)), Vector((0, Y(0.006), top_z(0.006)+5.6)), 0.022, 0.022, 4, cap=False)
        for nm, (b_, t_) in tops.items():
            p = b_ + (t_-b_)*0.62
            base_z = b_.z
            for sd in (1, -1):
                for dy in (-1.0, 1.4):
                    add_cyl(bm, p, Vector((sd*(5.3 if nm != "Fore" else 5.6), b_.y+dy, base_z+0.15)), 0.018, 0.018, 4, cap=False)
        # signal halyards from yard arms
        for nm, (b_, t_) in tops.items():
            yz = b_ + (t_-b_)*0.55
            for sd in (1, -1):
                add_cyl(bm, yz + Vector((sd*3.3, 0, 0)), Vector((sd*4.5, b_.y+3.0, base_z+0.5)), 0.01, 0.01, 3, cap=False)
    solid("Rigging", [M['rigging']], G, rig, smooth=False, assembly_group="rigging", assembly_order=250, deck_level="mast")
    # navigation lights
    def lights_w(bm):
        for nm, f in (("Fore", 0.45), ("Main", 0.5)):
            b_, t_ = tops[nm]; p = b_ + (t_-b_)*f; add_sphere(bm, p + Vector((0, -0.35, 0)), 0.16, seg=10, rings=6)
        add_sphere(bm, (0, Y(0.004), top_z(0.004)+0.4), 0.14, seg=10, rings=6)
    solid("NavLights_White", [M['nav_w']], G, lights_w, assembly_group="lights", deck_level="mast")
    solid("NavLight_Port", [M['nav_r']], G, lambda bm: add_box(bm, (8.75, Y(0.688), BD+1.35), (0.25, 0.4, 0.3)), smooth=False, assembly_group="lights", deck_level="bridge")
    solid("NavLight_Starboard", [M['nav_g']], G, lambda bm: add_box(bm, (-8.75, Y(0.688), BD+1.35), (0.25, 0.4, 0.3)), smooth=False, assembly_group="lights", deck_level="bridge")
    def search(bm):
        for sd in (1, -1):
            p = Vector((sd*4.4, Y(0.705), BT+0.14))
            add_cyl(bm, p, p + Vector((0, 0, 0.7)), 0.08, 0.08, 8)
            add_cyl(bm, p + Vector((0, 0.25, 0.95)), p + Vector((0, -0.35, 0.95)), 0.3, 0.33, 16)
    solid("Searchlights", [M['steel']], G, search, assembly_group="equipment", deck_level="bridge")
    return G

BOATS = [  # name, s, side, length ft, beam m, depth m, hull, top, cabin(l0,l1,h,width frac)
    ("Boat_RoyalBarge",       0.376,  1, 40, 3.2, 1.55, 'navy',    'white', (0.25, 0.62, 1.15, 0.72)),
    ("Boat_MotorCutter",      0.380, -1, 32, 2.9, 1.35, 'white',   'canvas', None),
    ("Boat_MotorBoat_Port",   0.475,  1, 35, 3.0, 1.45, 'navy',    'white', (0.28, 0.66, 1.05, 0.7)),
    ("Boat_MotorBoat_Starboard", 0.475, -1, 35, 3.0, 1.45, 'navy', 'white', (0.28, 0.66, 1.05, 0.7)),
    ("Boat_JollyBoat_Port",   0.588,  1, 27, 2.6, 1.25, 'varnish', 'canvas', None),
    ("Boat_JollyBoat_Starboard", 0.588, -1, 27, 2.6, 1.25, 'varnish', 'canvas', None),
]
def build_boats(root, H):
    G = group("GRP_Boats", root, assembly_group="boats")
    x_in, x_out = 5.75, 7.15; head_z = SD + 3.9
    for k, (nm, s, sd, lft, B, Dp, hm, tm, cab) in enumerate(BOATS):
        Lb = lft*FT; z = SD + 0.75
        build_boat(nm, G, Lb, B, Dp, M[hm], M[tm], cab, (sd*x_out, Y(s), z), order=260+k)
        def dv(bm, s=s, sd=sd, Lb=Lb, Dp=Dp, z=z):
            gravity_davit(bm, s, sd, x_in, x_out, SD+0.14, head_z, Lb/2)
        solid(nm.replace("Boat_", "Davits_"), [M['white']], G, dv, assembly_group="boats", assembly_order=255+k, deck_level="shelter")
        def fl(bm, s=s, sd=sd, Lb=Lb, Dp=Dp, z=z):
            falls(bm, s, sd, x_out, head_z, z+Dp, Lb/2)
        solid(nm.replace("Boat_", "Falls_"), [M['rope']], G, fl, smooth=False, assembly_group="rigging", assembly_order=275+k, deck_level="shelter")
    # 16-ft fast motor dinghy and 14-ft sailing dinghy stowed on the shelter deck amidships
    for nm, lft, x in (("Boat_Dinghy_Motor", 16, 2.6), ("Boat_Dinghy_Sailing", 14, -2.6)):
        build_boat(nm, G, lft*FT, 1.7, 0.75, M['varnish'], M['white'], None, (x, Y(0.583), SD+0.45), order=280)
        def chocks(bm, x=x, lft=lft):
            for dy in (-1.2, 1.2): add_box(bm, (x, Y(0.583)+dy, SD+0.3), (1.4, 0.25, 0.32))
        solid(nm.replace("Boat_", "Chocks_"), [M['varnish']], G, chocks, smooth=False, assembly_group="boats", deck_level="shelter")
    # 18 inflatable life rafts in canisters along the shelter deck
    def rafts(bm):
        for sd in (1, -1):
            for k in range(9):
                s = 0.172 + k*1.7/L
                add_cyl(bm, (sd*6.05, Y(s)-0.55, SD+0.55), (sd*6.05, Y(s)+0.55, SD+0.55), 0.32, 0.32, 12)
                add_box(bm, (sd*6.05, Y(s), SD+0.25), (0.7, 1.0, 0.2))
    solid("LifeRafts", [M['white']], G, rafts, assembly_group="equipment", assembly_order=290, deck_level="shelter")
    return G

def build_deck_furniture(root):
    G = group("GRP_DeckFurniture", root, assembly_group="furniture")
    def chair(bm, c, rot):
        x, y, z = c
        vs = []
        vs += add_box(bm, (0, 0, 0.42), (0.6, 0.6, 0.08)); vs += add_box(bm, (0, 0.28, 0.75), (0.6, 0.08, 0.6))
        for dx in (-0.25, 0.25):
            for dy in (-0.25, 0.25): vs += add_box(bm, (dx, dy, 0.21), (0.05, 0.05, 0.42))
        bmesh.ops.rotate(bm, verts=vs, matrix=Matrix.Rotation(rot, 3, 'Z'))
        bmesh.ops.translate(bm, vec=(x, y, z), verts=vs)
    def verandah(bm):   # rattan chairs and tea table under the verandah canopy
        y = (Y(0.155)+Y(0.128))/2; z = SD+0.14
        add_cyl(bm, (0, y, z), (0, y, z+0.7), 0.05, 0.05, 8); add_cyl(bm, (0, y, z+0.7), (0, y, z+0.74), 0.55, 0.55, 20)
        for k in range(4):
            a = math.pi/4 + k*math.pi/2; chair(bm, (1.1*math.cos(a), y+1.1*math.sin(a), z), a + math.pi/2)
        for x in (-3.6, 3.6):
            add_cyl(bm, (x, y, z), (x, y, z+0.7), 0.05, 0.05, 8); add_cyl(bm, (x, y, z+0.7), (x, y, z+0.74), 0.45, 0.45, 16)
            for a in (0.3, math.pi-0.3): chair(bm, (x+1.0*math.cos(a), y+1.0*math.sin(a), z), a + math.pi/2)
    solid("Verandah_Furniture", [M['rattan']], G, verandah, smooth=False, assembly_group="furniture", deck_level="shelter")
    return G
