from core import *

def outline(yF, yA, r, ef, ea, n=14):
    pts = []
    for k in range(n+1):
        a = math.pi*k/n; pts.append((r*math.cos(a), yF - ef*math.sin(a)))
    for k in range(n+1):
        a = math.pi + math.pi*k/n; pts.append((r*math.cos(a), yA - ea*math.sin(a)))
    return pts

class House:
    """Hollow deck house: real wall thickness, cut window/door openings, glass, floor, ceiling, roof deck."""
    def __init__(self, name, s0, s1, w, z0, h, ef, ea, parent, t=0.16, deck_level="", order=100, roof=None,
                 floor_mat=None, wall_in=None):
        self.name, self.z0, self.h, self.t = name, z0, h, t
        self.r = w/2; self.ef, self.ea = ef, ea
        self.yF = Y(s1) + ef; self.yA = Y(s0) - ea
        self.parent, self.level, self.order = parent, deck_level, order
        self.roof, self.floor_mat, self.wall_in = roof, floor_mat, wall_in or M['wall']
        self.cuts = []; self.panes = []
    def outer(self, grow=0.0):
        return outline(self.yF, self.yA, self.r+grow, self.ef+grow if self.ef else 0, self.ea+grow if self.ea else 0)
    def inner(self):
        t = self.t
        return outline(self.yF + max(0, t-self.ef), self.yA - max(0, t-self.ea), self.r-t, max(self.ef-t, 0), max(self.ea-t, 0))
    # openings ----------------------------------------------------------
    def side_window(self, s, zc, w, h, sides=(1, -1), glass=True):
        for sd in sides:
            c = Vector((sd*(self.r - self.t/2), Y(s), zc)); n = Vector((sd, 0, 0))
            self.cuts.append((c, n, w, h)); glass and self.panes.append((c, n, w, h))
    def arc_window(self, end, a, zc, w, h, glass=True):
        if end == 'fore':
            e = self.ef; c = Vector((self.r*math.cos(a), self.yF - e*math.sin(a), zc)); n = Vector((math.cos(a)/self.r, -math.sin(a)/max(e, 1e-3), 0))
        else:
            e = self.ea; c = Vector((self.r*math.cos(a), self.yA - e*math.sin(a), zc)); n = Vector((math.cos(a)/self.r, -math.sin(a)/max(e, 1e-3), 0))
        n.normalize(); c = c - n*self.t/2
        self.cuts.append((c, n, w, h)); glass and self.panes.append((c, n, w, h))
    def door(self, s, w=1.1, h=2.15, sides=(1, -1)):
        for sd in sides:
            c = Vector((sd*(self.r - self.t/2), Y(s), self.z0 + h/2 + 0.02)); self.cuts.append((c, Vector((sd, 0, 0)), w, h))
    # build ---------------------------------------------------------------
    def build(self):
        z0, z1 = self.z0, self.z0 + self.h
        O, I = self.outer(), self.inner()
        bm = bmesh.new(); n = len(O)
        ob_ = [bm.verts.new((x, y, z0)) for x, y in O]; ot = [bm.verts.new((x, y, z1)) for x, y in O]
        ib = [bm.verts.new((x, y, z0)) for x, y in I]; it = [bm.verts.new((x, y, z1)) for x, y in I]
        for i in range(n):
            j = (i+1) % n
            for f in ((ob_[i], ob_[j], ot[j], ot[i]), (ib[j], ib[i], it[i], it[j]), (ot[i], ot[j], it[j], it[i]), (ib[i], ib[j], ob_[j], ob_[i])):
                try: bm.faces.new(f)
                except ValueError: pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces: f.material_index = 0
        walls = new_obj(self.name, bm, [M['white'], self.wall_in], None, smooth=False)
        if self.cuts:
            cb = bmesh.new()
            for c, nn, w, h in self.cuts:
                vs = add_box(cb, (0, 0, 0), (self.t*4, w, h))
                q = Vector((nn.x, nn.y, 0)).normalized().to_track_quat('X', 'Z').to_matrix().to_4x4()
                bmesh.ops.transform(cb, matrix=Matrix.Translation(c) @ q, verts=vs)
            cutter = new_obj("_cut_"+self.name, cb, [], None, smooth=False)
            mod = walls.modifiers.new("win", 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cutter; mod.solver = 'EXACT'
            bpy.context.view_layer.objects.active = walls; bpy.ops.object.modifier_apply(modifier="win")
            bpy.data.objects.remove(cutter)
        # inner faces get interior material
        for p in walls.data.polygons:
            c = p.center; nrm = p.normal
            rad = Vector((c.x, 0, 0)); 
            # inward-facing: normal points toward ship centre-line or toward house middle
            mid_y = (self.yF + self.yA)/2
            inward = Vector((-c.x, mid_y - c.y, 0))
            if abs(nrm.z) < 0.5 and nrm.dot(inward) > 0 and self._inside(c): p.material_index = 1
        objs = self._split(walls)
        # glass panes
        if self.panes:
            bm = bmesh.new()
            for c, nn, w, h in self.panes:
                tn = Vector((nn.x, nn.y, 0)).normalized(); tv = Vector((0, 0, 1)).cross(tn)
                vs = [bm.verts.new(c + tv*dx + Vector((0, 0, dz))) for dx, dz in ((-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2))]
                bm.faces.new(vs)
            new_obj(self.name.replace("House_", "Glass_"), bm, [M['glass']], self.parent, smooth=False,
                    assembly_group="glass", assembly_order=self.order+5, deck_level=self.level)
        # floor + ceiling
        if self.floor_mat:
            bm = bmesh.new(); vs = [bm.verts.new((x, y, z0+0.03)) for x, y in I]
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3); bm.faces.new(bm.verts)
            for f in bm.faces:
                if f.normal.z < 0: f.normal_flip()
            new_obj(self.name.replace("House_", "Floor_"), bm, [self.floor_mat], self.parent, smooth=False, uv_tile=2.0,
                    assembly_group="interior", assembly_order=self.order+6, deck_level=self.level)
            bm = bmesh.new(); vs = [bm.verts.new((x, y, z1-0.02)) for x, y in I]
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3); bm.faces.new(bm.verts)
            for f in bm.faces:
                if f.normal.z > 0: f.normal_flip()
            new_obj(self.name.replace("House_", "Ceiling_"), bm, [M['ceiling']], self.parent, smooth=False,
                    assembly_group="interior", assembly_order=self.order+7, deck_level=self.level)
        if self.roof:
            self.build_roof(self.roof)
        return objs
    def _inside(self, c):
        return True
    def _split(self, walls):
        out = []
        for nm, keep_pos in (("_Port", True), ("_Starboard", False)):
            bm = bmesh.new(); bm.from_mesh(walls.data)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0),
                                   clear_inner=keep_pos, clear_outer=not keep_pos)
            ob = new_obj(self.name+nm, bm, [M['white'], self.wall_in], self.parent, smooth=False,
                         assembly_group="superstructure", assembly_order=self.order, deck_level=self.level, cutaway_side=nm[1:].lower())
            out.append(ob)
        bpy.data.objects.remove(walls)
        return out
    def build_roof(self, name, overhang=0.22, th=0.14):
        z1 = self.z0 + self.h
        O = self.outer(overhang)
        bm = bmesh.new()
        b = [bm.verts.new((x, y, z1)) for x, y in O]; t = [bm.verts.new((x, y, z1+th)) for x, y in O]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.verts.ensure_lookup_table()
        # rebuild clean rings after dedupe
        bm.free(); bm = bmesh.new()
        pts = []
        for p in O:
            if not pts or (Vector(p)-Vector(pts[-1])).length > 1e-3: pts.append(p)
        if (Vector(pts[0])-Vector(pts[-1])).length < 1e-3: pts.pop()
        b = [bm.verts.new((x, y, z1)) for x, y in pts]; t = [bm.verts.new((x, y, z1+th)) for x, y in pts]
        n = len(pts)
        top = bm.faces.new(t); bot = bm.faces.new(list(reversed(b)))
        for i in range(n):
            j = (i+1) % n; f = bm.faces.new((b[i], b[j], t[j], t[i])); f.material_index = 1
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bot.material_index = 1
        new_obj(name, bm, [M['teak'], M['white']], self.parent, smooth=False, uv_tile=2.1,
                assembly_group="decks", assembly_order=self.order+8, deck_level=self.level+"_roof")
        self.roof_pts = pts; self.roof_z = z1+th

# --------------------------------------------------------------------- railings & ladders
def rail_path(bm, pts, h=1.0, closed=False, spacing=1.5, r=0.022):
    P = [Vector(p) for p in pts] + ([Vector(pts[0])] if closed else [])
    acc = spacing
    for i, p in enumerate(P):
        if i: acc += (P[i]-P[i-1]).length
        if acc >= spacing:
            add_cyl(bm, p, p + Vector((0, 0, h)), r*1.2, r*1.2, 5, cap=False); acc = 0
    for hh, rr in ((h, r*1.5), (h*0.62, r), (h*0.28, r)):
        add_tube(bm, [p + Vector((0, 0, hh)) for p in P], rr, 5)

def ladder(bm, p0, p1, width=0.8, rail=True):
    p0, p1 = Vector(p0), Vector(p1); d = p1-p0
    side = Vector((d.y, -d.x, 0)).normalized()*width/2 if (abs(d.x)+abs(d.y)) > 1e-3 else Vector((width/2, 0, 0))
    for sd in (1, -1):
        add_cyl(bm, p0+side*sd, p1+side*sd, 0.035, 0.035, 6)
        if rail: add_cyl(bm, p0+side*sd*1.05+Vector((0, 0, 0.9)), p1+side*sd*1.05+Vector((0, 0, 0.9)), 0.025, 0.025, 6)
    nsteps = max(3, int(d.z/0.22))
    for k in range(1, nsteps):
        c = p0 + d*k/nsteps
        vs = add_box(bm, c, (width*0.95 if abs(side.x) > 0.5 else 0.22, 0.22 if abs(side.x) > 0.5 else width*0.95, 0.04))

# --------------------------------------------------------------------- boats
def boat_hull(bm, Lb, B, Dp, transom=0.65, sheer=0.25):
    N = 18; K = 9; rings = []
    for i in range(N+1):
        t = i/N
        hb = B/2*(transom + (1-transom)*math.sin(math.pi*min(t, 0.5))) if t < 0.5 else B/2*max(0.02, 1-((t-0.5)/0.5)**1.8)
        top = Dp + sheer*(max(0, t-0.6)/0.4)**2
        ring = []
        for k in range(K+1):
            a = math.pi*k/K                       # 0 = starboard gunwale .. pi = port gunwale
            x = -hb*math.cos(a); z = top - (top)*math.sin(a)**0.6 * (1 - 0.25*abs(t-0.45))
            ring.append(bm.verts.new((x, -Lb/2 + Lb*(1-t) - Lb/2 + Lb/2, z)))
        rings.append(ring)
    # y: t=0 stern at +Lb/2, t=1 bow at -Lb/2
    for i, ring in enumerate(rings):
        t = i/N
        for v in ring: v.co.y = Lb/2 - Lb*t
    for i in range(N):
        for k in range(K):
            try: bm.faces.new((rings[i][k], rings[i+1][k], rings[i+1][k+1], rings[i][k+1]))
            except ValueError: pass
    # transom & deck cover
    try: bm.faces.new(rings[0])
    except ValueError: pass
    deck = [r_[0] for r_ in rings] + [r_[-1] for r_ in reversed(rings)]
    try: f = bm.faces.new(deck); f.material_index = 1
    except ValueError: pass

def build_boat(name, parent, Lb, B, Dp, hull_mat, top_mat, cabin=None, loc=(0, 0, 0), stripe=None, order=200):
    def fn(bm):
        boat_hull(bm, Lb, B, Dp)
        if cabin:
            l0, l1, ch, cw = cabin
            vs = add_box(bm, (0, Lb/2 - Lb*(l0+l1)/2, Dp + ch/2), (B*cw, Lb*(l1-l0), ch))
            for v in vs: pass
            for f in {f for v in vs for f in v.link_faces}: f.material_index = 2
            # cabin windows
            for sd in (1, -1):
                for k in range(3):
                    y = Lb/2 - Lb*(l0 + (l1-l0)*(k+0.5)/3)
                    w = add_box(bm, (sd*B*cw/2, y, Dp + ch*0.6), (0.03, Lb*(l1-l0)/4, ch*0.35))
                    for f in {f for v in w for f in v.link_faces}: f.material_index = 3
    ob = solid(name, [hull_mat, top_mat, M['white'], M['glass_d']], parent, fn, assembly_group="boats", assembly_order=order,
               deck_level="shelter", note="origin = boat centre at keel; lower along -Z for launching")
    ob.location = loc
    return ob

def gravity_davit(bm, s, side, x_in, x_out, z_deck, head_z, half_len):
    for dy in (-half_len*0.62, half_len*0.62):
        y = Y(s) + dy
        base = Vector((side*x_in, y, z_deck)); knee = Vector((side*(x_in+0.4), y, head_z-0.6)); head = Vector((side*x_out, y, head_z))
        add_tube(bm, [base, knee, head], 0.11, 8)                    # curved davit arm
        add_cyl(bm, base, base + Vector((side*0.0, 0, 0.5)), 0.22, 0.2, 8)   # trackway foot
        add_box(bm, (side*(x_in-0.5), y, z_deck+0.6), (1.2, 0.18, 0.18))
        add_cyl(bm, Vector((side*(x_in-1.1), y, z_deck)), Vector((side*(x_in-1.1), y, z_deck+1.1)), 0.09, 0.09, 6)

def falls(bm, s, side, x_out, head_z, boat_top, half_len):
    for dy in (-half_len*0.62, half_len*0.62):
        y = Y(s) + dy
        add_cyl(bm, (side*x_out, y, head_z), (side*x_out, y, boat_top), 0.015, 0.015, 4, cap=False)
