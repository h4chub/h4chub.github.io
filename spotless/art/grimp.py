"""The Grimp: sculpted as signed distance fields, meshed, then reduced and unwrapped in Blender and painted per texel.
Writes grimp.json + grimp.bin (skinned meshes) and grimp_body.jpg / grimp_head.jpg (R fur and skin shading, G where the fur colour goes, B dark parts)."""
import sys, os, json, struct, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, bmesh
from skimage.measure import marching_cubes
from scipy import ndimage
from PIL import Image
OUT = sys.argv[-1]; A = lambda *a: np.array(a, np.float32); F = np.float32
# ---------- sdf kit (all points are (N,3)) ----------
def ell(p, c, r): q = (p - A(*c)) / A(*r); k0 = np.linalg.norm(q, axis=1); k1 = np.linalg.norm(q / A(*r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb): a, b = A(*a), A(*b); ba = b - a; h = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1); return np.linalg.norm(p - a - h[:, None] * ba, axis=1) - (ra + (rb - ra) * h)
def rbox(p, c, h, r): q = np.abs(p - A(*c)) - (A(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def U(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def D(a, b, k): h = np.maximum(k - np.abs(a + b), 0) / k; return np.maximum(a, -b) + h * h * k * .25
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def sym(p): q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return q
# ---------- skeleton ----------
S = A(.112, -.2, .06); ang = math.radians(48); d = A(math.sin(ang), -math.cos(ang), 0); L1 = L2 = .27; E = S + d * L1; W = E + d * L2; HS = 1.32
Ry = A(math.cos(ang), math.sin(ang), 0); Rz = -d; Rx = np.cross(Ry, Rz); RH = np.stack([Rx, Ry, Rz], 1) # hand local -> rest, right side
hand_local = lambda p: ((p - W) @ RH) / HS + A(0, 0, .042)
KN, MID = -.07, -.112 # knuckle and middle joint, hand local z
FI = [(-.0325, .057), (-.0108, .067), (.0108, .064), (.0325, .051)]; TH = [(-.026, -.004, -.004), (-.055, -.009, -.036), (-.07, -.012, -.066)]
def sd_hand(h, thumb_only=False):
    t = U(cone(h, TH[0], TH[1], .0175, .0145), cone(h, TH[1], TH[2], .0145, .0128), .008)
    if thumb_only: return t
    s = rbox(h, (0, 0, -.038), (.0415, .0145, .037), .0135); s = U(s, ell(h, (-.02, -.009, -.02), (.021, .013, .027)), .012); s = U(s, ell(h, (.024, -.008, -.022), (.017, .012, .028)), .012); s = U(s, cone(h, (0, 0, .045), (0, 0, -.01), .022, .025), .02); f = None
    for x, l in FI: # four separate fingers, fanned a little so each can move on its own
        a, b, c = (x, .001, KN + .006), (x * 1.17, .0025, KN - l * .52), (x * 1.34, -.0025, KN - l); g = U(cone(h, a, b, .0108, .0099), cone(h, b, c, .0099, .0095), .005); g = U(g, ell(h, (c[0], c[1] - .0006, c[2]), (.0104, .0098, .012)), .005); g = U(g, ell(h, (x, .006, KN), (.0108, .009, .012)), .006); f = g if f is None else U(f, g, .0012)
    return U(U(s, f, .012), t, .014)
def sd_torso(p):
    s = ell(p, (0, -.222, .058), (.118, .08, .078)); s = U(s, ell(p, (0, -.325, .052), (.097, .1, .085)), .06); s = U(s, ell(p, (0, -.415, .058), (.083, .07, .075)), .06); s = U(s, ell(p, (.047, -.212, -.004), (.052, .036, .03)), .03); s = U(s, cone(p, (0, -.12, .07), (.095, -.175, .066), .043, .047), .04); return U(s, cone(p, (0, -.06, .066), (0, -.17, .064), .062, .066), .035)
def sd_arm(p):
    s = ell(p, S + d * .012 + A(0, .004, 0), (.058, .056, .056)); s = U(s, cone(p, S, E, .047, .034), .03); s = U(s, cone(p, S + d * .07 + A(0, 0, .014), S + d * .16 + A(0, 0, .01), .034, .03), .03); s = U(s, cone(p, E, W, .0345, .0275), .02); s = U(s, cone(p, E + d * .045 + A(0, 0, -.004), E + d * .12, .0425, .037), .035); s = U(s, ell(p, E + A(0, 0, .012), (.03, .03, .03)), .02); return U(s, sd_hand(hand_local(p)) * HS, .02)
sd_body = lambda p: (lambda q: U(sd_torso(q), sd_arm(q), .045))(sym(p))
EYE = A(.0455, .024, -.066); ER = .0385; JP = A(0, -.035, .05); mouthY = lambda x: -.0665 + .016 * (x / .066) ** 2
def ear_local(q): c, s_ = math.cos(.62), math.sin(.62); r = q - A(.137, .026, .058); return np.stack([r[:, 0] * c - r[:, 2] * s_ * -1 * -1, r[:, 1], r[:, 0] * s_ + r[:, 2] * c], 1)
def sd_head(p, raw=False):
    q = sym(p); s = ell(q, (0, .08, .056), (.121, .112, .124)); s = U(s, ell(q, (0, .0, .06), (.108, .1, .1)), .05); s = U(s, cone(q, (0, -.04, .068), (0, -.13, .066), .072, .06), .05)
    s = U(s, ell(q, (.071, -.034, -.016), (.05, .046, .056)), .04); s = U(s, cone(q, (.07, .062, -.045), (0, .066, -.066), .021, .026), .028)
    s = U(s, ell(q, (0, -.05, -.066), (.08, .047, .06)), .03); s = U(s, ell(q, (0, -.092, -.05), (.066, .037, .058)), .022); s = U(s, ell(q, (0, -.012, -.117), (.026, .0155, .016)), .018); s = U(s, cone(q, (0, .03, -.066), (0, -.012, -.108), .017, .018), .025)
    s = D(s, np.linalg.norm(q - A(.049, .026, -.107), axis=1) - .032, .02); s = D(s, ell(q, (.0125, -.0155, -.1335), (.0062, .0048, .009)), .005)
    e = ear_local(q); s = U(s, ell(e, (0, 0, 0), (.05, .054, .0155)), .016); s = D(s, ell(e, (.004, .001, -.0165), (.034, .037, .0135)), .009)
    for a, b, c, r in (((0, .185, .0), (0, .222, -.02), (0, .236, -.052), .021), ((.02, .182, .018), (.029, .216, .006), (.034, .229, -.018), .017), ((.0, .185, .04), (.0, .219, .038), (.0, .236, .02), .017)): s = U(s, U(cone(q, a, b, r * 1.15, r * .8), cone(q, b, c, r * .8, .004), .01), .022)
    if raw: return s
    slit = np.maximum(np.maximum(np.abs(q[:, 1] - mouthY(q[:, 0])) - .0019, q[:, 0] - .066), q[:, 2] + .035); cav = ell(q, (0, -.07, -.066), (.054, .02, .04)); return D(D(s, slit, .003), cav, .004)
# ---------- meshing ----------
def mesh(sd, lo, hi, h):
    ax = [np.arange(l, u + h, h, dtype=F) for l, u in zip(lo, hi)]; n = [len(a) for a in ax]; v = np.empty(n, F)
    for i in range(0, n[0], 24): g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1).reshape(-1, 3); v[i:i + 24] = sd(g).reshape(-1, n[1], n[2])
    vs, f, _, _ = marching_cubes(v, 0); return vs * h + A(*lo), f[:, ::-1]
def grad(sd, p, e=.0008): return (lambda g: g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9))(np.stack([sd(p + A(*[e * (i == k) for k in range(3)])) - sd(p - A(*[e * (i == k) for k in range(3)])) for i in range(3)], 1))
def reduce_unwrap(name, v, f, tris):
    bpy.ops.object.select_all(action='DESELECT') if bpy.context.view_layer.objects.active else None
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new('s', 'SMOOTH'); m.iterations = 2; m.factor = .4; m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f); m.use_symmetry = True; m.symmetry_axis = 'X'
    for q in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=q.name)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.006, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT')
    me = ob.data; me.calc_loop_triangles(); uv = me.uv_layers.active.data; P = np.array([x.co[:] for x in me.vertices], F); T = [(t.vertices[:], [uv[l].uv[:] for l in t.loops]) for t in me.loop_triangles]; key, pos, uvs, idx = {}, [], [], []
    for vv, uu in T:
        for a, b in zip(vv, uu):
            k = (a, round(b[0], 5), round(b[1], 5))
            if k not in key: key[k] = len(pos); pos.append(P[a]); uvs.append(b)
            idx.append(key[k])
    return np.array(pos, F), np.array(uvs, F), np.array(idx, np.uint32).reshape(-1, 3)
# ---------- painting ----------
def hash3(i): n = (i[:, 0] * 73856093) ^ (i[:, 1] * 19349663) ^ (i[:, 2] * 83492791); n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffff; return ((n ^ (n >> 16)) & 0xffff).astype(F) / 65535
def vnoise(p):
    i = np.floor(p).astype(np.int64); f = (p - i).astype(F); f = f * f * (3 - 2 * f); r = 0
    for c in range(8): o = np.array([c & 1, c >> 1 & 1, c >> 2]); r = r + hash3(i + o) * np.prod(np.where(o, f, 1 - f), axis=1)
    return r
def strands(p, fl, cell, length, n=14): # noise smeared along the direction the fur grows
    s = 0; w = 0
    for k in range(n): t = (k + .5) / n - .5; g = 1 - abs(t) * 1.4; s = s + vnoise((p + fl * t * length) / cell) * g; w += g
    return s / w
def paint(name, pos, uv, idx, sd, flowf, lookf, size=1024):
    P = np.zeros((size, size, 3), F); M = np.zeros((size, size), bool); px = uv * size
    for t in idx:
        a, b, c = px[t]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1; X, Y = np.meshgrid(np.arange(max(0, x0), min(size, x1)) + .5, np.arange(max(0, y0), min(size, y1)) + .5); den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9 or X.size == 0: continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den; w = 1 - u - v; k = (u > -.03) & (v > -.03) & (w > -.03); yy, xx = Y[k].astype(int), X[k].astype(int); P[yy, xx] = u[k][:, None] * pos[t[0]] + v[k][:, None] * pos[t[1]] + w[k][:, None] * pos[t[2]]; M[yy, xx] = True
    p = P[M]; n = grad(sd, p).astype(F); ao = 1.0
    for r, k in ((.008, .5), (.022, .35), (.05, .22)): ao = ao * (1 - k * np.clip(1 - sd(p + n * r) / r, 0, 1))
    fl = flowf(p, n); fl = fl - n * (fl * n).sum(1, keepdims=True); fl /= np.maximum(np.linalg.norm(fl, axis=1, keepdims=True), 1e-6); a = strands(p, fl, .0019, .026); b = strands(p + 3, fl, .0045, .05); c = vnoise(p / .03 + 9) * .6 + vnoise(p / .012) * .4; norm = lambda q: np.clip((q - q.mean()) / (q.std() * 4.4) + .5, 0, 1)
    fur = .84 + .035 * norm(b) + .07 * c; # short velvet, not strands: just enough unevenness to not look like plastic
    a, b = c * .5 + .25, c * .5 + .25; col, tint, dark = lookf(p, n, fur, a, b, c, ao); im = np.zeros((size, size, 3), F); im[M] = np.stack([col, tint, dark], 1); ind = ndimage.distance_transform_edt(~M, return_distances=False, return_indices=True); im = im[ind[0], ind[1]]
    Image.fromarray((np.clip(im[::-1], 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, f'grimp_{name}.jpg'), quality=91, subsampling=0)
def body_flow(p, n):
    q = sym(p); arm = ss(-.03, .04, sd_torso(q) - sd_arm(q))[:, None]; sx = np.sign(p[:, :1]) + (p[:, :1] == 0); da = np.repeat(d[None], len(p), 0) * np.concatenate([sx, np.ones((len(p), 2), F)], 1); t = np.stack([p[:, 0] * 1.4, -np.ones(len(p), F), np.zeros(len(p), F)], 1); return t * (1 - arm) + da * arm
def body_look(p, n, fur, a, b, c, ao):
    q = sym(p); h = hand_local(q); hn = (n * np.concatenate([np.sign(p[:, :1]) + (p[:, :1] == 0), np.ones((len(p), 2), F)], 1)) @ RH; inh = ss(.012, -.012, h[:, 2] + (a - .5) * .03) * ss(-.03, .04, sd_torso(q) - sd_arm(q)); palm = inh * ss(-.12, -.42, hn[:, 1] + (a - .5) * .25)
    dip = ss(.09, -.02, h[:, 2] + (b - .5) * .05) * ss(-.03, .04, sd_torso(q) - sd_arm(q)); chest = ss(1.03, .95, np.sqrt((q[:, 0] / .071) ** 2 + ((q[:, 1] + .335) / .125) ** 2) + (b - .5) * .05) * (p[:, 2] < .05) * ss(.05, -.12, n[:, 2])
    lines = np.exp(-((h[:, 2] - KN) / .0022) ** 2) + np.exp(-((h[:, 2] - MID) / .0018) ** 2); skin = (.83 + .1 * c - .16 * lines) ; col = fur * (1 - palm) + skin * palm; col = col * ao * (.8 + .2 * ss(-.5, -.12, p[:, 1])); return col, 1 - palm - .8 * chest * (1 - palm), .3 * dip * (1 - palm)
def head_flow(p, n): c = p - A(0, -.01, -.13); c[:, 1] -= .25 * np.maximum(0, c[:, 2]) ; return c
def head_look(p, n, fur, a, b, c, ao):
    q = sym(p); e = ear_local(q); inear = ss(1.12, .9, np.sqrt((e[:, 0] / .036) ** 2 + (e[:, 1] / .039) ** 2)) * (e[:, 2] < .004) * ss(.108, .122, q[:, 0]) * ss(.006, .002, ell(e, (0, 0, 0), (.05, .054, .0155)))
    f = np.minimum(np.linalg.norm((q[:, :2] - A(.047, .028)) / A(1, 1.02), axis=1) - .05, (np.sqrt((q[:, 0] / .093) ** 2 + ((q[:, 1] + .058) / .062) ** 2) - 1) * .066); face = ss(.0016, -.0016, f + (b - .5) * .003) * ss(.03, .0, q[:, 2] - .012); skin = np.maximum(face, inear); my = q[:, 1] - mouthY(q[:, 0]); lip = np.exp(-(my / .0065) ** 2) * ss(.074, .06, q[:, 0]) * (q[:, 2] < -.03); inside = (sd_head(p, True) < -.0035) * (q[:, 0] < .075) * (q[:, 2] < -.02)
    wr = 0; sk = .86 + .1 * c + .02 * a - .17 * lip + .02 * wr - .1 * np.exp(-((np.linalg.norm(q - EYE, axis=1) - ER - .004) / .006) ** 2); col = fur * (1 - skin) + sk * skin; nose = ss(.0, -.004, ell(q, (0, -.012, -.117), (.03, .019, .02))); col = col * ao ** .85; dark = np.maximum(inside * .97, .5 * nose * face); return col, 1 - skin, dark
# ---------- weights ----------
BONES = ['torso', 'head'] + [s + b for s in 'RL' for b in ('up', 'lo', 'tw', 'hand', 'i1', 'i2', 'm1', 'm2', 'r1', 'r2', 'p1', 'p2', 't1', 't2')]
def body_weights(p):
    q = sym(p); w = np.zeros((len(p), len(BONES)), F); T, AR = sd_torso(q), sd_arm(q); arm = ss(-.05, .035, T - AR); t = (q - S) @ d; h = hand_local(q); lo = ss(L1 - .05, L1 + .05, t); tw = ss(L1 + .05, L1 + L2 - .045, t); ha = ss(.062, .03, h[:, 2]); f1 = ss(KN + .012, KN - .012, h[:, 2]); f2 = ss(MID + .012, MID - .012, h[:, 2]); body4 = sd_hand(h, True); isth = ss(.006, -.004, body4) * ss(-.03, -.045, h[:, 0]) * ha * ss(KN - .012, KN + .004, h[:, 2]); near = np.stack([cone(h, (x, .001, KN + .006), (x * 1.34, -.0025, KN - l), .0108, .0095) for x, l in FI], 1).argmin(1); f1 = f1 * (1 - isth); f2 = f2 * (1 - isth); L = (p[:, 0] < 0).astype(int) * 14; r = np.arange(len(p)); t2 = ss(TH[1][2] + .009, TH[1][2] - .009, h[:, 2])
    w[r, 0] = 1 - arm; hd = ss(-.15, -.07, p[:, 1]) * (1 - arm); w[r, 1] = w[r, 0] * hd; w[r, 0] *= 1 - hd; hh = arm * lo * ha
    for k, v in enumerate((arm * (1 - lo), arm * lo * (1 - tw), arm * lo * tw * (1 - ha), hh * (1 - isth) * (1 - f1))): w[r, 2 + k + L] = v
    w[r, 6 + near * 2 + L] = hh * f1 * (1 - f2) * (1 - isth); w[r, 7 + near * 2 + L] = hh * f1 * f2 * (1 - isth); w[r, 14 + L] = hh * isth * (1 - t2); w[r, 15 + L] = hh * isth * t2
    return w
def head_weights(p):
    q = sym(p); sp = .0035 + np.maximum(0, q[:, 0] - .05) * 1.5; j = ss(sp, -sp, q[:, 1] - mouthY(np.minimum(q[:, 0], .07))) * ss(.055, -.015, q[:, 2]) * ss(-.15, -.115, q[:, 1]); return np.stack([1 - j, j], 1)
# ---------- go ----------
bpy.ops.wm.read_factory_settings(use_empty=True); blob = bytearray(); meta = dict(parts={}, bones=BONES, S=S.tolist(), E=E.tolist(), W=W.tolist(), d=d.tolist(), RH=RH.tolist(), HS=HS, wrist=.042 * HS, kn=KN, mid=MID, th=TH[0], th2=TH[1], eye=EYE.tolist(), er=ER, jaw=JP.tolist())
def put(a): 
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return [o, int(a.size)]
for name, sd, lo, hi, h, tris, fl, lk, wf in (('body', sd_body, (-.77, -.8, -.15), (.77, -.03, .2), .003, 9000, body_flow, body_look, body_weights), ('head', sd_head, (-.2, -.17, -.16), (.2, .26, .2), .0019, 6800, head_flow, head_look, head_weights)):
    v, f = mesh(sd, lo, hi, h); lab, _ = ndimage.label(np.ones(1)); pos, uv, idx = reduce_unwrap(name, v, f, tris); nrm = grad(sd, pos, .0015).astype(F); fn = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    if ((fn * nrm[idx[:, 0]]).sum(1) < 0).mean() > .5: idx = idx[:, ::-1].copy()
    w = wf(pos); o = np.argsort(-w, 1)[:, :4]; o = np.pad(o, ((0, 0), (0, 4 - o.shape[1]))); ww = np.take_along_axis(w, o, 1); ww[:, min(4, w.shape[1]):] = 0; ww /= ww.sum(1, keepdims=True); paint(name, pos, uv, idx, sd, fl, lk)
    meta['parts'][name] = dict(position=put(pos), normal=put(nrm), uv=put(uv), joints=put(o.astype(np.uint8)), weights=put(ww.astype(F)), index=put(idx.astype(np.uint16 if len(pos) < 65536 else np.uint32).reshape(-1))); print(name, 'marched', len(f), '->', len(idx), 'tris', len(pos), 'verts')
open(os.path.join(OUT, 'grimp.bin'), 'wb').write(blob); json.dump(meta, open(os.path.join(OUT, 'grimp.json'), 'w')); print('bin KB', len(blob) >> 10)
