# Modelling kit. Everything is built in game space (metres, Y up, players face -Z) and collected into one mesh per map.
# Each face knows its material layer (see tex.py), tint, which job it belongs to, how shiny it is and whether it glows.
import bpy, bmesh, math, json, sys, os
import numpy as np
from mathutils import Vector as Vec, Matrix as Mat, Euler
PI = math.pi
PAINT, TILE, MOSAIC, BRICK, CONCRETE, PLANKS, CHECKER, METAL, SLATS, VINYL, PLASTER, TREAD, TERRAZZO, WOOD, ROUGH, PEG = range(16)
SIZE = [1.3, 1.0, .64, 1.0, 2.2, 1.0, 1.6, .9, 1.0, .5, 1.6, .9, .9, .9, .7, .8]           # metres one texture covers
AVG = [.93, .84, .77, .72, .78, .68, .5, .84, .8, .78, .9, .76, .84, .78, .78, .74]
def rgb(h, k=1.): # '#rrggbb' to linear
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(min(1, (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) * k) for x in c)
def RM(rot): return Euler(rot, 'YXZ').to_matrix().to_4x4() if rot else Mat.Identity(4)
class Kit:
    def __init__(s, name): s.name = name; s.P = []; s.F = []; s.UV = []; s.A = []; s.jobs = []; s.job = 0; s.M = Mat.Identity(4); s.lights = []; s.info = {}; s.ghost = 0; s.den = 1.; s.D = [] # den: how much light-map detail things get from here on
    def on(s, job): # everything after this belongs to a job; None means it never gets dirty
        if job is None: s.job = 0
        else:
            if job not in s.jobs: s.jobs.append(job)
            s.job = s.jobs.index(job) + 1
        return s
    def put(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1): s.M = Mat.Translation((x, y, z)) @ RM((rx, ry, rz)) @ Mat.Scale(k, 4); return s
    def home(s): s.M = Mat.Identity(4); return s
    # turn a bmesh into faces. uv: None = box mapping in metres, or a function(face normal, point) -> (u, v)
    def add(s, bm, mat, tint, gloss=1., glow=0., spin=0, uv=None, size=None, m=None, flip=False):
        m = s.M @ (m or Mat.Identity(4)); base = len(s.P); bm.verts.index_update(); bm.normal_update(); P = [m @ v.co for v in bm.verts]; s.P += P; R = m.to_3x3(); t = rgb(tint) if isinstance(tint, str) else tint; S = size or SIZE[mat]
        for f in bm.faces:
            ids = [v.index for v in f.verts]; n = (R @ f.normal).normalized(); 
            if flip: ids.reverse(); n = -n
            L = f.normal; a = [abs(L.x), abs(L.y), abs(L.z)]; k = a.index(max(a)); uvs = []; sc = R.col[0].length
            for i in ids:
                c = bm.verts[i].co if hasattr(bm.verts, 'ensure_lookup_table') else None
                if uv: u, v = uv(L, c)
                else: u, v = ((c.z * -np.sign(L.x), c.y) if k == 0 else (c.x, c.z) if k == 1 else (c.x * np.sign(L.z), c.y)); 
                if spin: u, v = v, -u
                uvs.append((u / S * sc, v / S * sc))
            s.F.append([base + i for i in ids]); s.UV.append(uvs); s.A.append((mat, t, s.job, gloss, glow, s.ghost)); s.D.append(s.den)
        bm.free(); return s
    # ---------- shapes ----------
    def box(s, x, y, z, w, h, d, mat, tint, r=.02, rot=None, seg=2, skip='', **k): # centre, size. skip: faces to leave out, e.g. 'y-' for the bottom
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts)
        for q in skip.split(): ax = 'xyz'.index(q[0]); sg = 1 if q[1] == '+' else -1; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median()[ax] * sg > [w, h, d][ax] * .49], context='FACES_ONLY')
        r = min(r, w * .45, h * .45, d * .45)
        if r > 0: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2], offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        bm.verts.ensure_lookup_table(); return s.add(bm, mat, tint, m=Mat.Translation((x, y, z)) @ RM(rot), **k)
    def slab(s, x, y, z, w, h, d, mat, tint, n=1, **k): # plain box with subdivided faces, for floors and walls
        return s.box(x, y, z, w, h, d, mat, tint, r=0, **k)
    def lathe(s, x, y, z, prof, mat, tint, seg=20, rot=None, a0=0, a1=2 * PI, wrap=None, **k): # prof: (radius, height) bottom to top
        bm = bmesh.new(); full = abs(a1 - a0) > 6.28; n = seg if full else seg + 1; rows = []
        for r, h in prof: rows.append([bm.verts.new((0, h, 0))] * n if r < 1e-5 else [bm.verts.new((math.cos(a0 + (a1 - a0) * i / seg) * r, h, math.sin(a0 + (a1 - a0) * i / seg) * r)) for i in range(n)])
        for a, b in zip(rows, rows[1:]):
            for i in range(seg):
                j = (i + 1) % n; q = []
                for v in (a[i], b[i], b[j], a[j]):
                    if v not in q: q.append(v)
                if len(q) > 2: bm.faces.new(q)
        bm.verts.ensure_lookup_table(); return s.add(bm, mat, tint, m=Mat.Translation((x, y, z)) @ RM(rot), **k)
    def cyl(s, x, y, z, r, h, mat, tint, seg=20, bev=.008, rot=None, r2=None, **k): r2 = r if r2 is None else r2; b = min(bev, h * .4, r * .5); return s.lathe(x, y, z, [(0, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (r2 - b, h / 2), (0, h / 2)], mat, tint, seg, rot, **k)
    def ball(s, x, y, z, r, mat, tint, seg=18, sy=1, **k): n = seg // 2; return s.lathe(x, y, z, [(math.sin(PI * i / n) * r, -math.cos(PI * i / n) * r * sy) for i in range(n + 1)], mat, tint, seg, **k)
    def tube(s, pts, r, mat, tint, seg=8, closed=False, caps=True, smooth=0, **k): # a round pipe through points
        pts = [Vec(p) for p in pts]
        for _ in range(smooth): # corner cutting
            q = [] if closed else [pts[0]]; m = len(pts)
            for i in range(m if closed else m - 1): a, b = pts[i], pts[(i + 1) % m]; q += [a.lerp(b, .25), a.lerp(b, .75)]
            pts = q if closed else q + [pts[-1]]
        bm = bmesh.new(); n = len(pts); up = None; rows = []
        for i, p in enumerate(pts):
            a = pts[(i - 1) % n] if closed or i else p; b = pts[(i + 1) % n] if closed or i < n - 1 else p; t = (b - a).normalized()
            if up is None: up = t.orthogonal().normalized()
            up = (up - t * up.dot(t)).normalized(); w = t.cross(up); rr = r[i] if isinstance(r, (list, tuple)) else r; rows.append([bm.verts.new(p + (up * math.cos(2 * PI * j / seg) + w * math.sin(2 * PI * j / seg)) * rr) for j in range(seg)])
        for i in range(n if closed else n - 1):
            for j in range(seg): bm.faces.new((rows[i][j], rows[(i + 1) % n][j], rows[(i + 1) % n][(j + 1) % seg], rows[i][(j + 1) % seg])[::-1])
        if caps and not closed: bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1])
        bm.verts.ensure_lookup_table(); return s.add(bm, mat, tint, **k)
    def prism(s, poly, d, mat, tint, r=.01, seg=2, m=None, holes=(), **k): # outline in XY pushed to +-d/2 in Z, front edges rounded
        bm = bmesh.new(); vs = [bm.verts.new((x, y, -d / 2)) for x, y in poly]; f = bm.faces.new(vs); bm.normal_update()
        if f.normal.z > 0: f.normal_flip()
        e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, d), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if r: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and len(e.link_faces) == 2], offset=r, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.verts.ensure_lookup_table(); return s.add(bm, mat, tint, m=m, **k)
    def text(s, txt, x, y, z, size, depth, mat, tint, rot=None, align='CENTER', font='/home/claude/bake/archivo900.ttf', bev=.006, **k): # raised letters
        c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.font = bpy.data.fonts.load(font, check_existing=True); c.size = size; c.extrude = 0 if size < .3 else depth / 2; small = size < .3; c.bevel_depth = 0 if small else bev; c.bevel_resolution = 0; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 2 if size < .3 else 3; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4);
        if small: bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < .5], context='FACES'); bmesh.ops.translate(bm, vec=(0, 0, depth / 2), verts=bm.verts)
        bpy.data.objects.remove(o); bm.verts.ensure_lookup_table(); return s.add(bm, mat, tint, m=Mat.Translation((x, y, z)) @ RM(rot), **k)
    # ---------- light ----------
    def area(s, x, y, z, w, h, power, color='#ffffff', look=(0, -1, 0)): s.lights.append(('A', (x, y, z), (w, h), power, color, look)); return s
    def point(s, x, y, z, power, color='#ffffff', r=.05): s.lights.append(('P', (x, y, z), r, power, color)); return s
    def sun(s, d, power, color='#ffffff', angle=.03): s.lights.append(('S', d, angle, power, color)); return s
    def quad(s, a, b, c, d, m, nx=1, ny=1): # a b c d counter-clockwise seen from inside
        bm = bmesh.new(); a, b, c, d = map(Vec, (a, b, c, d)); g = [[bm.verts.new(a.lerp(b, i / nx).lerp(d.lerp(c, i / nx), j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
        for j in range(ny):
            for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        bm.verts.ensure_lookup_table(); s.add(bm, m[0], m[1], **(m[2] if len(m) > 2 else {}))
    def room(s, x0, z0, x1, z1, h, floor, wall, ceil, holes={}, job=('Floor', 'Wall', None)): # floor/wall/ceil: (material, tint, kwargs). holes: wall letter -> [(from, to, y0, y1)] along that wall
        quad = s.quad
        V0 = len(s.P)
        if floor: s.on(job[0]); quad((x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0), floor, 4, 4)
        if ceil: s.on(job[2]); quad((x0, h, z0), (x1, h, z0), (x1, h, z1), (x0, h, z1), ceil, 2, 2)
        for w, A, B in (('n', (x0, z0), (x1, z0)), ('e', (x1, z0), (x1, z1)), ('s', (x1, z1), (x0, z1)), ('w', (x0, z1), (x0, z0))):
            s.on(job[1]); L = math.hypot(B[0] - A[0], B[1] - A[1]); H = holes.get(w, []); xs = sorted({0, L, *[v for q in H for v in q[:2]]}); at = lambda u: (A[0] + (B[0] - A[0]) * u / L, A[1] + (B[1] - A[1]) * u / L); W = wall[w] if isinstance(wall, dict) else wall; bands = W if isinstance(W, list) else [(0, h, W)]
            for a, b in zip(xs, xs[1:]):
                gaps = [q for q in H if q[0] <= a + 1e-6 and q[1] >= b - 1e-6]
                for y0, y1, m, *jb in bands:
                    if jb: s.on(jb[0])
                    else: s.on(job[1])
                    ys = sorted({y0, y1, *[min(y1, max(y0, v)) for q in gaps for v in q[2:4]]})
                    for c, d in zip(ys, ys[1:]):
                        if d - c < 1e-6 or any(q[2] <= c + 1e-6 and q[3] >= d - 1e-6 for q in gaps): continue
                        p, q = at(a), at(b); quad((p[0], c, p[1]), (q[0], c, q[1]), (q[0], d, q[1]), (p[0], d, p[1]), m, max(1, round((b - a) / 2)), 1)
        seen = {}; re = {i: seen.setdefault(tuple(round(c, 4) for c in s.P[i]), i) for i in range(V0, len(s.P))}; s.F = [[re.get(i, i) for i in f] for f in s.F]
        return s
    # ---------- output ----------
    def build(s):
        G = lambda p: (p.x, -p.z, p.y); me = bpy.data.meshes.new(s.name); me.from_pydata([G(p) for p in s.P], [], s.F); o = bpy.data.objects.new(s.name, me); bpy.context.collection.objects.link(o); n = len(me.loops)
        uv = me.uv_layers.new(name='tile'); uv.data.foreach_set('uv', [c for f in s.UV for p in f for c in p]); a = me.attributes.new('fid', 'INT', 'FACE'); a.data.foreach_set('value', range(len(s.F)))
        col = me.color_attributes.new('alb', 'FLOAT_COLOR', 'CORNER'); em = me.color_attributes.new('glow', 'FLOAT_COLOR', 'CORNER'); C = []; E = []
        for f, A in zip(s.F, s.A): c = [min(.88, x * AVG[A[0]]) for x in A[1]] + [1]; e = [x * A[4] for x in A[1]] + [1]; C += c * len(f); E += e * len(f)
        col.data.foreach_set('color', C); em.data.foreach_set('color', E); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); s.o = o; return o
