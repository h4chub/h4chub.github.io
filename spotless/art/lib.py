"""Blender modelling toolkit for Spotless.
Everything is authored in the game's own space (Y up, -Z forward) and exported without axis conversion.
Colour lives in vertex colours with ambient occlusion baked in, so there are no textures to load."""
import bpy, bmesh, math, random, json
from mathutils import Vector as V, Matrix as M, Euler, noise
from mathutils.bvhtree import BVHTree
PI = math.pi

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def hexc(h):
    if not isinstance(h, str): return h
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mul(c, k): return tuple(max(0, min(1, x * k)) for x in hexc(c))
def mix(a, b, t): a, b = hexc(a), hexc(b); return tuple(x + (y - x) * t for x, y in zip(a, b))

# ---------- primitives: each returns a bmesh centred on the origin ----------
def paint(bm, c, fn=None):
    l = bm.loops.layers.float_color.get('Col') or bm.loops.layers.float_color.new('Col'); c = hexc(c) if c else None
    for f in bm.faces:
        for lp in f.loops: lp[l] = (*(fn(lp.vert.co, f) if fn else c), 1)
    return bm
def sharpen(bm, deg=38):
    bm.normal_update()
    for f in bm.faces: f.smooth = True
    for e in bm.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(deg)
    return bm
def flat(bm):
    for f in bm.faces: f.smooth = False
    return bm
def box(w, h, d, c, bev=.015, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(w, h, d) * .45), segments=seg, profile=.6, affect='EDGES')
    return paint(sharpen(bm), c)
def cyl(r1, r2, h, c, n=16, bev=0, caps=True): # along Y, r1 at the bottom
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, segments=n, radius1=r1, radius2=max(r2, 1e-4), depth=h); bmesh.ops.rotate(bm, matrix=M.Rotation(-PI / 2, 3, 'X'), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .9], offset=bev, segments=2, profile=.6, affect='EDGES')
    return paint(sharpen(bm), c)
def ball(r, c, sub=2, s=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); bmesh.ops.scale(bm, vec=s, verts=bm.verts); return paint(sharpen(bm, 80), c)
def rock(r, c, seed=0, amt=.35, sub=2, s=(1, 1, 1), hard=True):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts: v.co *= 1 + amt * noise.noise(v.co * 1.5 + V((seed * 7.3, seed * 3.1, seed)))
    bmesh.ops.scale(bm, vec=(r * s[0], r * s[1], r * s[2]), verts=bm.verts); rnd = random.Random(seed); bm = flat(bm) if hard else sharpen(bm, 80); paint(bm, c)
    l = bm.loops.layers.float_color['Col']
    if hard:
        for f in bm.faces:
            k = .88 + rnd.random() * .24
            for lp in f.loops: lp[l] = (*mul(tuple(lp[l][:3]), k), 1)
    return bm
def torus(R, r, c, n=28, m=8, arc=2 * PI): # ring in the XY plane
    bm = bmesh.new(); full = arc > 6.28; cnt = n if full else n + 1; rows = []
    for i in range(cnt):
        a = arc * i / n; rows.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for b in (2 * PI * j / m for j in range(m))])
    for i in range(n):
        A, B = rows[i], rows[(i + 1) % cnt]
        for j in range(m): bm.faces.new((A[j], B[j], B[(j + 1) % m], A[(j + 1) % m]))
    if not full: bm.faces.new(rows[0][::-1]) if False else None
    return paint(sharpen(bm, 80), c)
def tube(pts, r, c, m=8, closed=False):
    pts = [V(p) for p in pts]; bm = bmesh.new(); rows = []; n = len(pts); up = V((.13, .97, .2))
    for i, p in enumerate(pts):
        t = ((pts[(i + 1) % n] if closed or i < n - 1 else p) - (pts[i - 1] if closed or i else p)).normalized(); a = t.cross(up); a = a.normalized() if a.length > .05 else V((1, 0, 0)); b = t.cross(a); rr = r[i] if isinstance(r, (list, tuple)) else r
        rows.append([bm.verts.new(p + a * math.cos(q) * rr + b * math.sin(q) * rr) for q in (2 * PI * j / m for j in range(m))])
    for i in range(n if closed else n - 1):
        A, B = rows[i], rows[(i + 1) % n]
        for j in range(m): bm.faces.new((A[j], A[(j + 1) % m], B[(j + 1) % m], B[j]))
    if not closed: bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return paint(sharpen(bm, 60), c)
def lathe(prof, c, n=20): # prof: [(radius, y)], bottom to top
    bm = bmesh.new(); rows = [[bm.verts.new((r * math.cos(2 * PI * i / n), y, r * math.sin(2 * PI * i / n))) for i in range(n)] for r, y in prof]
    for A, B in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    for row, rev in ((rows[0], 0), (rows[-1], 1)):
        if prof[0 if not rev else -1][0] > .002: bm.faces.new(row if not rev else row[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return paint(sharpen(bm), c)
def slab(pts, d, c, bev=.008, seg=2): # polygon in XY, thickness d, front face at z=+d/2
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, -d / 2)) for x, y in pts]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, d), verts=[g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .6 and abs((e.verts[0].co - e.verts[1].co).z) < 1e-5], offset=bev, segments=seg, profile=.6, affect='EDGES')
    return paint(sharpen(bm), c)
def rrect(w, h, r, n=5):
    return [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 1.5 * PI)) for a in (a0 + PI / 2 * i / n for i in range(n + 1))]

def put(bm, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    s = (s, s, s) if isinstance(s, (int, float)) else s
    bm.transform(M.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ' if False else 'XYZ').to_matrix().to_4x4() @ M.Diagonal((*s, 1)))
    if s[0] * s[1] * s[2] < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm
def aim(bm, a, b): # turn a Y-aligned part so it runs from a to b (its length is untouched)
    a, b = V(a), V(b); bm.transform(M.Translation((a + b) / 2) @ V((0, 1, 0)).rotation_difference(b - a).to_matrix().to_4x4()); return bm
def rod(a, b, r, c, n=10, bev=0): return aim(cyl(r, r, (V(b) - V(a)).length, c, n, bev), a, b)
def join(*bms):
    out = bmesh.new(); out.loops.layers.float_color.new('Col')
    for bm in bms:
        me = bpy.data.meshes.new('t'); bm.to_mesh(me); out.from_mesh(me); bpy.data.meshes.remove(me); bm.free()
    return out

# ---------- organic shapes ----------
def meta(blobs, res=.03, thr=.6, neg=()):
    """blobs: (x,y,z,radius[,sx,sy,sz]) fused into one smooth skin"""
    mb = bpy.data.metaballs.new('m'); ob = bpy.data.objects.new('m', mb); bpy.context.collection.objects.link(ob); mb.resolution = res; mb.threshold = thr
    for b in list(blobs) + [(*n, 'neg') for n in neg]:
        e = mb.elements.new(type='ELLIPSOID' if len(b) > 5 else 'BALL'); e.co = b[:3]; e.radius = b[3] * 1.55; e.stiffness = 2
        if len(b) > 5: e.size_x, e.size_y, e.size_z = b[4:7]
        if b[-1] == 'neg': e.use_negative = True
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); bm = bmesh.new(); bm.from_mesh(me); return bm
def remesh(bm, voxel=.01, smooth=4, ratio=.3):
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); ob = bpy.data.objects.new('r', me); bpy.context.collection.objects.link(ob)
    if voxel: r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    if smooth: s = ob.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5
    if ratio < 1: d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = ratio
    bpy.context.view_layer.update(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); out = bmesh.new(); out.from_mesh(m2); bm.free(); return out

# ---------- materials and output ----------
MATS = {'matte': (.85, 0), 'gloss': (.28, 0), 'metal': (.28, .9), 'slime': (.12, 0), 'glow': (.9, 0), 'fur': (.95, 0), 'fur2': (.95, 0), 'glove': (.35, 0)}
def material(n):
    m = bpy.data.materials.get(n)
    if not m:
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = MATS.get(n, (.8, 0)); a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
def obj(name, bm, mat='matte', props=None, mat4=None, parent=None):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(material(mat)); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if mat4: ob.matrix_world = mat4
    if parent: ob.parent = parent
    for k, v in (props or {}).items(): ob[k] = v
    me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = me.color_attributes.active_color_index; return ob
def empty(name, props=None, loc=(0, 0, 0)):
    ob = bpy.data.objects.new(name, None); ob.location = loc; bpy.context.collection.objects.link(ob)
    for k, v in (props or {}).items(): ob[k] = v
    return ob
class Bag: # collects scenery per material so each map is only a few draw calls
    def __init__(s): s.d = {}
    def add(s, bm, mat='matte', *a, **k): s.d.setdefault(mat, []).append(put(bm, *a, **k) if a or k else bm); return s
    def flush(s, pre='D:'): return [obj(pre + m, join(*l), m) for m, l in s.d.items()]

def bake_ao(objs, rays=20, dist=1.1, strength=.75, seed=1, ground=None):
    """Hemisphere AO straight into the vertex colours, with every object in the scene as an occluder."""
    verts, tris = [], []
    for o in objs:
        o.data.calc_loop_triangles(); n = len(verts); mw = o.matrix_world; verts += [mw @ v.co for v in o.data.vertices]; tris += [tuple(n + i for i in t.vertices) for t in o.data.loop_triangles]
    tree = BVHTree.FromPolygons(verts, tris); rnd = random.Random(seed); dirs = []
    for i in range(rays): # cosine weighted, stratified
        u, a = (i + .5) / rays, i * 2.39996; r = math.sqrt(u); dirs.append(V((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u))))
    for o in objs:
        me = o.data; mw = o.matrix_world; nm = mw.to_3x3(); acc = {}; col = me.color_attributes['Col'].data; cn = me.corner_normals; glow = me.materials[0].name == 'glow'
        if glow: continue
        for li, lp in enumerate(me.loops):
            n = (nm @ V(cn[li].vector)).normalized(); key = (lp.vertex_index, round(n.x, 1), round(n.y, 1), round(n.z, 1)); k = acc.get(key)
            if k is None:
                p = mw @ me.vertices[lp.vertex_index].co + n * .006; q = V((0, 0, 1)).rotation_difference(n) @ M.Rotation(rnd.random() * 6.28, 3, 'Z').to_quaternion(); occ = 0
                for d in dirs:
                    h = tree.ray_cast(p, q @ d, dist)
                    if h[0] is not None: occ += 1 - (h[3] / dist) ** .8
                k = acc[key] = 1 - strength * occ / rays
            c = col[li].color; col[li].color = (c[0] * k, c[1] * k, c[2] * (k * .94 + .06 * k * k + (1 - k) * .03), 1)
def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=False, export_extras=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False, export_materials='EXPORT', export_image_format='NONE', export_tangents=False)
    tris = 0
    for o in bpy.data.objects:
        if o.type == 'MESH': o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    import os; print(path.split('/')[-1], 'objects', len(bpy.data.objects), 'tris', tris, 'KB', os.path.getsize(path) // 1024)

# ---------- fast flat geometry for tiles, bricks and planks ----------
class Quads:
    def __init__(s): s.v, s.f, s.c = [], [], []
    def quad(s, a, b, c, d, col): n = len(s.v); s.v += [a, b, c, d]; s.f.append((n, n + 1, n + 2, n + 3)); s.c.append(col)
    def pad(s, x0, y0, x1, y1, z, bev, col, tilt=(0, 0), low=-.012, div=1): # raised slab with bevelled edges
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; bv = min(bev, (x1 - x0) * .4, (y1 - y0) * .4); Zf = lambda x, y: z + (x - cx) * tilt[0] + (y - cy) * tilt[1]
        o = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; i = [(x0 + bv, y0 + bv), (x1 - bv, y0 + bv), (x1 - bv, y1 - bv), (x0 + bv, y1 - bv)]; I = [(x, y, Zf(x, y)) for x, y in i]; E = [(x, y, low) for x, y in o]
        nx, ny = (max(1, math.ceil((x1 - x0) / div)), max(1, math.ceil((y1 - y0) / div))); L = lambda u, v: tuple((I[0][k] * (1 - u) + I[1][k] * u) * (1 - v) + (I[3][k] * (1 - u) + I[2][k] * u) * v for k in range(3))
        for a in range(nx):
            for b in range(ny): s.quad(L(a / nx, b / ny), L((a + 1) / nx, b / ny), L((a + 1) / nx, (b + 1) / ny), L(a / nx, (b + 1) / ny), col)
        for k in range(4): m = (k + 1) % 4; s.quad(E[k], E[m], I[m], I[k], mul(col, .93))
    def bm(s):
        me = bpy.data.meshes.new('q'); me.from_pydata(s.v, [], s.f); bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me); l = bm.loops.layers.float_color.new('Col')
        for f, c in zip(bm.faces, s.c):
            for lp in f.loops: lp[l] = (*hexc(c), 1)
        bm.normal_update(); return bm

# Panel styles. (w,h) is this panel, (X,Y) its corner inside the full wall, so patterns run on across panels.
def grid_style(cw, ch, cols, grout, bev=.008, vary=.1, offset=0, z=.0, low=-.012, tilt=.012, div=1.0, gap=.004, pick=None):
    def go(w, h, X, Y, W, H, rnd):
        q = Quads(); ow, oh = w / 2 + .014, h / 2 + .014; q.quad((-ow, -oh, low), (ow, -oh, low), (ow, oh, low), (-ow, oh, low), hexc(grout)) # slightly oversize so corners never show a gap
        for j in range(math.floor(Y / ch - 1e-6), math.ceil((Y + h) / ch + 1e-6)):
            off = (j % 2) * offset * cw
            for i in range(math.floor((X - off) / cw - 1e-6), math.ceil((X + w - off) / cw + 1e-6)):
                rr = random.Random(i * 7349 + j * 9151 + int(W * 100)); x0, x1, y0, y1 = max(i * cw + off, X), min((i + 1) * cw + off, X + w), max(j * ch, Y), min((j + 1) * ch, Y + h)
                if x1 - x0 < .012 or y1 - y0 < .012: continue
                col = mul(pick(i, j, rr) if pick else cols[rr.randrange(len(cols))], 1 + (rr.random() - .5) * 2 * vary); t = (rr.gauss(0, tilt), rr.gauss(0, tilt))
                q.pad(x0 - X - w / 2 + gap, y0 - Y - h / 2 + gap, x1 - X - w / 2 - gap, y1 - Y - h / 2 - gap, z + rr.gauss(0, .0012), bev, col, t, low, div)
        return q.bm()
    return go
def field(col, n=.16, vary=.07, zf=None, colf=None, smooth=True): # continuous surface, optionally shaped by zf(x,y)
    def go(w, h, X, Y, W, H, rnd):
        nx, ny = max(2, math.ceil(w / n)), max(2, math.ceil(h / n)); bm = bmesh.new(); vs = [[bm.verts.new((-w / 2 + w * i / nx, -h / 2 + h * j / ny, zf(X + w * i / nx, Y + h * j / ny, W, H) if zf else 0)) for i in range(nx + 1)] for j in range(ny + 1)]
        for j in range(ny):
            for i in range(nx): bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
        base = hexc(col) if col else None; sharpen(bm, 40)
        return paint(bm, col, lambda p, f: mul(colf(p.x + w / 2 + X, p.y + h / 2 + Y, W, H) if colf else base, 1 + vary * 2 * noise.noise(V(((p.x + X) * 2.1, (p.y + Y) * 2.1, W)))))
    return go

class World:
    """One map. Panels are cleanable, the bag is scenery, boxes are what players bump into."""
    def __init__(s, spawn, bounds, ceil, **info): s.p, s.bag, s.box, s.lights = [], Bag(), [], []; s.info = dict(spawn=spawn, bounds=bounds, ceil=ceil, **info)
    def light(s, pos, col, power, size=.25): s.lights.append((V(pos), hexc(col), power, size)); return s
    def panel(s, name, W, H, pos, nrm, up, style, mixv=(.8, .4, .25), nx=1, ny=1, gloss=.3, clean=False, floor=False, solid=None):
        z = V(nrm).normalized(); y = V(up); x = y.cross(z).normalized(); y = z.cross(x); w, h = W / nx, H / ny; key = len(s.p)
        for j in range(ny):
            for i in range(nx):
                c = V(pos) + x * ((i + .5) * w - W / 2) + y * ((j + .5) * h - H / 2); bm = style(w, h, i * w, j * h, W, H, random.Random(key * 97 + i * 13 + j)); uv = bm.loops.layers.uv.new('UVMap')
                for f in bm.faces:
                    for lp in f.loops: lp[uv].uv = (lp.vert.co.x / w + .5, 1 - (lp.vert.co.y / h + .5)) # glTF flips V
                m4 = M.Identity(4); m4.col[0][:3], m4.col[1][:3], m4.col[2][:3], m4.col[3][:3] = x, y, z, c
                s.p.append(obj(f'C:{len(s.p):02d}', bm, 'matte', dict(label=name, w=w, h=h, mix=[0, 0, 0] if clean else list(mixv), key=key, px=i * w, py=j * h, W=W, H=H, gloss=gloss, floor=int(floor)), m4))
    def cuboid(s, name, w, h, d, x, y, z, style, faces='flbrt', solid=True, styles={}, **k):
        F = dict(f=(w, h, (0, 0, d / 2), (0, 0, 1), (0, 1, 0)), b=(w, h, (0, 0, -d / 2), (0, 0, -1), (0, 1, 0)), l=(d, h, (-w / 2, 0, 0), (-1, 0, 0), (0, 1, 0)), r=(d, h, (w / 2, 0, 0), (1, 0, 0), (0, 1, 0)), t=(w, d, (0, h / 2, 0), (0, 1, 0), (0, 0, -1)))
        for f in faces: W, H, o, n, u = F[f]; s.panel(name, W, H, (x + o[0], y + h / 2 + o[1], z + o[2]), n, u, styles.get(f, style), **{**k, 'floor': False})
        if solid: s.solid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2)
    def solid(s, *b): s.box.append([round(v, 3) for v in b]); return s
    def add(s, *a, **k): s.bag.add(*a, **k); return s
    def finish(s, path, amb, rays=16, shadow=3, dist=1.6, exposure=1.0):
        objs = s.p + s.bag.flush(); light_bake(objs, s.lights, hexc(amb), rays, shadow, dist, exposure); export(path)
        s.info['solids'] = s.box; json.dump(s.info, open(path.replace('.glb', '.json'), 'w'))

def light_bake(objs, lights, amb, rays, shadow, dist, exposure):
    """Direct light with soft shadows, ambient occlusion and a cheap bounce, written into the vertex colours.
    RGB is the lit surface, alpha is the light level alone so dirt drawn on top gets lit the same way."""
    verts, tris = [], []
    for o in objs:
        me = o.data; me.calc_loop_triangles(); mw = o.matrix_world
        if me.materials[0].name == 'glow': continue
        n = len(verts); verts += [mw @ v.co for v in me.vertices]; tris += [tuple(n + i for i in t.vertices) for t in me.loop_triangles]
    tree = BVHTree.FromPolygons(verts, tris); rnd = random.Random(3); dirs = []
    for i in range(rays): u, a = (i + .5) / rays, i * 2.39996; r = math.sqrt(u); dirs.append(V((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u))))
    cast = tree.ray_cast; total = 0
    for o in objs:
        me = o.data; mw = o.matrix_world; nm = mw.to_3x3(); acc = {}; col = me.color_attributes['Col'].data; cn = me.corner_normals
        if me.materials[0].name == 'glow': continue
        pol = {}
        for p in me.polygons:
            for li in p.loop_indices: pol[li] = p
        for li, lp in enumerate(me.loops):
            n = (nm @ V(cn[li].vector)).normalized(); w = mw @ me.vertices[lp.vertex_index].co; key = (round(w.x, 3), round(w.y, 3), round(w.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1)); k = acc.get(key)
            if k is None:
                pc = mw @ pol[li].center; p = w + (pc - w) * .06 + n * .008; q = V((0, 0, 1)).rotation_difference(n); occ = 0
                for d in dirs:
                    h = cast(p, q @ d, dist)
                    if h[0] is not None: occ += 1 - (h[3] / dist) ** .7
                ao = 1 - .92 * occ / rays; L = [a * ao for a in amb]
                for lp_, lc, pw, sz in lights:
                    t = lp_ - p; dd = t.length; nl = n.dot(t) / dd; soft = max(nl, 0) * .86 + .14 * max(0, nl * .5 + .5) * ao
                    if soft <= .001: continue
                    vis = 0
                    for _ in range(shadow): t2 = t + V((rnd.uniform(-sz, sz), rnd.uniform(-sz * .3, sz * .3), rnd.uniform(-sz, sz))); l2 = t2.length; vis += cast(p, t2 / l2, l2 - .06)[0] is None
                    e = pw * soft * (vis / shadow * .93 + .07 * ao) / (1 + .55 * dd * dd)
                    for i in range(3): L[i] += e * lc[i]
                k = acc[key] = [x * exposure for x in L]; total += 1
            c = col[li].color; lum = k[0] * .3 + k[1] * .55 + k[2] * .15; col[li].color = (min(1, c[0] * k[0]), min(1, c[1] * k[1]), min(1, c[2] * k[2]), min(1, lum / 2))
    print('lit points', total)
