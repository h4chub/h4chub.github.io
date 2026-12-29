"""Everything in the dressing rooms. Modelled on the body it goes on: hats and faces around the head (origin between the ears, looking down -Z),
body things around the resting torso, wrist things around the resting right arm. Usage: python wear.py out.glb"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
OUT = sys.argv[-1]; src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grimp.py')).read().split('# ---------- painting')[0]; G = {'__file__': os.path.abspath(__file__), '__name__': 'grimp'}; exec(compile(src, 'grimp.py', 'exec'), G) # the monkey's own shape, so clothes fit it
from lib import *
reset(); objs = []; A3 = lambda *a: np.array(a, np.float32)
def O(*a, **k): o = obj(*a, **k); objs.append(o); return o
WH, INK, YE, RD, BL, GN, PK, GOLD, ST, CREAM = '#fbf8f0', '#1d2026', '#ffc81f', '#d8362a', '#2f7fd0', '#3aa857', '#ff6fae', '#ffc23a', '#cfd6db', '#f4ead2'
CY, CZ, RX, RY, RZ = .08, .056, .121, .112, .124 # the top of the head is this ellipsoid
def dome(t, y0, c, n=28, m=9, lip=.006, fn=None): # a cap that sits t off the scalp and comes down to height y0
    a0 = math.asin(max(-.95, min(.95, (y0 - CY) / (RY + t)))); pr = [((RX + t - lip) * math.cos(a0), (RY + t) * math.sin(a0) + .002), ((RX + t) * math.cos(a0) + .001, (RY + t) * math.sin(a0) - .002)] + [((RX + t) * math.cos(a), (RY + t) * math.sin(a)) for a in (a0 + (PI / 2 - a0) * i / m for i in range(1, m))] + [(.001, RY + t)]
    b = put(lathe(pr, c, n), 0, CY, CZ, s=(1, 1, (RZ + t) / (RX + t))); return paint(b, None, fn) if fn else b
def ring(t, y, r, c, n=32, m=8, sq=1): # a band round the head at height y
    k = math.sqrt(max(.05, 1 - ((y - CY) / (RY + t)) ** 2)); return put(torus(1, r / ((RX + t) * k), c, n, m), 0, y, CZ, PI / 2, 0, 0, ((RX + t) * k, (RZ + t) * k, (RX + t) * k * sq))
arc = lambda f, n, a=0, b=1: [f(a + (b - a) * i / (n - 1)) for i in range(n)]
# ---------- hats ----------
# hard hat: three ribs, a brim that is longer at the front
O('hard_a', join(dome(.02, .092, YE), *[tube(arc(lambda t: (x * (1 - .35 * abs(2 * t - 1) ** 2), CY + (RY + .023) * math.sin(PI * (.12 + .76 * t)), CZ - (RZ + .023) * math.cos(PI * (.12 + .76 * t))), 13), w, YE, 8) for x, w in ((0, .013), (.042, .008), (-.042, .008))], put(slab([(math.cos(a) * (.153 + (.03 * max(0, -math.sin(a)) ** 2)), math.sin(a) * (.156 + (.045 * max(0, -math.sin(a)) ** 1.5))) for a in arc(lambda t: 2 * PI * t, 36)[:-1]], .009, YE, .003), 0, .094, CZ, -PI / 2, 0, 0, (1, -1, 1))), 'gloss')
O('hard_b', join(put(box(.05, .03, .006, WH, .004), 0, .142, CZ - RZ - .014, .35), put(slab([(-.012, 0), (0, .012), (.012, 0), (0, -.012)], .004, BL, .001), 0, .143, CZ - RZ - .019, .35)), 'gloss')
# shower cap: puffy, spotted, elastic edge
def puff(b, k=.006, n=11):
    for v in b.verts: a = math.atan2(v.co.x, v.co.z - CZ); v.co += (v.co - V((0, CY, CZ))).normalized() * k * math.sin(a * n) * (1 - abs(v.co.y - .14) * 5 if abs(v.co.y - .14) < .2 else 0)
    return b
rnd = random.Random(3); sc = puff(dome(.036, .088, '#8fd6f2', 44, 12)); dots = []
for i in range(26): a, e = i * 2.4, .1 + 1.2 * (i / 26); p = V((math.cos(e) * math.sin(a) * (RX + .037), CY + .02 + math.sin(e) * (RY + .02), CZ + math.cos(e) * math.cos(a) * (RZ + .037))); d = put(ball(1, WH, 1), 0, 0, 0, s=(.011, .011, .003)); d.transform(V((0, 0, 1)).rotation_difference((p - V((0, CY, CZ))).normalized()).to_matrix().to_4x4()); dots.append(put(d, *p))
O('shower_a', join(sc, *dots), 'gloss'); O('shower_b', puff(ring(.012, .09, .011, WH, 48, 8), .004, 24), 'matte')
# a bucket, upside down, handle under the chin
O('bucket_a', join(put(lathe([(.128, -.002), (.147, 0), (.15, .012), (.144, .018), (.118, .19), (.112, .198), (.001, .198)], RD, 30), 0, .085, CZ), put(torus(.136, .005, '#b32a20', 32, 6), 0, .15, CZ, PI / 2)), 'gloss'); O('bucket_b', join(tube(arc(lambda t: (math.cos(PI * t) * .15, .09 - math.sin(PI * t) * .235, CZ - .045 * math.sin(PI * t)), 20), .0042, ST, 6), *[put(cyl(.012, .012, .012, ST, 12), s * .15, .092, CZ, 0, 0, PI / 2) for s in (-1, 1)]), 'metal')
# traffic cone
O('cone_a', join(put(box(.31, .02, .31, '#f0561d', .02, 3), 0, .112, CZ), put(lathe([(.128, 0), (.104, .1)], '#f0561d', 26), 0, .115, CZ), put(lathe([(.104, .1), (.077, .21)], WH, 26), 0, .115, CZ), put(lathe([(.077, .21), (.056, .3)], '#f0561d', 26), 0, .115, CZ), put(lathe([(.056, .3), (.043, .355)], WH, 26), 0, .115, CZ), put(lathe([(.043, .355), (.027, .42), (.018, .428), (.001, .428)], '#f0561d', 26), 0, .115, CZ)), 'gloss')
# beanie with a bobble
knit = lambda lo, hi: (lambda p, f: hexc(lo) if math.sin(math.atan2(p.x, p.z - CZ) * 22) > 0 else hexc(hi)); O('beanie_a', join(dome(.017, .1, GN, 88, 9, fn=knit('#2f8f4c', '#3aa857')), paint(ring(.014, .108, .016, GN, 88, 8, 1.7), None, knit('#efe6cf', '#fbf5e4')), put(rock(.042, '#fbf5e4', 5, .5, 3, hard=False), 0, .232, CZ)), 'matte')
# cap on backwards
O('cap_a', join(dome(.013, .096, BL), put(ball(.009, WH, 1), 0, .207, CZ), *[tube(arc(lambda t: (math.sin(a) * (RX + .0135) * math.cos(t), CY + (RY + .0135) * math.sin(t), CZ + math.cos(a) * (RZ + .0135) * math.cos(t)), 8, .15, PI / 2), .0018, '#1f5fa6', 4) for a in (i * PI / 3 for i in range(6))]), 'matte')
def bill(c, z=1, y=.1, t=.007): # the peak
    pts = [(.108 * math.cos(a), .02 + .115 * math.sin(a)) for a in arc(lambda t: PI * t, 15)] + [(.1 * math.cos(PI - a), .02 - .012 + .035 * math.sin(a)) for a in arc(lambda t: PI * t, 11)]; b = slab(pts, t, c, .003)
    for v in b.verts: v.co.z -= 2.6 * v.co.x ** 2
    return put(b, 0, y, CZ + z * (RZ - .02), -PI / 2 * -z * 1 + (.12 if z > 0 else -.12), 0, 0) if z > 0 else put(b, 0, y, CZ - (RZ - .02), -PI / 2 - .1, 0, 0)
O('cap_b', join(bill('#1f5fa6'), put(box(.05, .026, .004, WH, .003), 0, .135, CZ - RZ - .0085, .42)), 'matte')
# crown
def crown():
    n = 72; pr = []; b = bmesh.new(); rows = []
    for k, (r, h) in enumerate(((.118, 0), (.126, 0), (.13, None), (.122, None))): rows.append([b.verts.new(((r) * math.cos(a), .012 + (.1 if h is None else 0) * 1 + (0 if h is None else 0) + (-.052 * abs(math.sin(a * 3)) if h is None else 0) * 1, r * math.sin(a))) for a in (2 * PI * i / n for i in range(n))])
    for R1, R2 in zip(rows, rows[1:] + rows[:1]):
        for i in range(n): b.faces.new((R1[i], R1[(i + 1) % n], R2[(i + 1) % n], R2[i]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return paint(sharpen(b, 50), GOLD)
O('crown_a', join(put(crown(), 0, .1, CZ, .08), put(torus(.127, .009, GOLD, 40, 8), 0, .114, CZ, PI / 2 + .08), *[put(ball(.0125, GOLD, 2), .13 * math.cos(a), .217 - .008 * math.sin(a), CZ + .13 * math.sin(a)) for a in (PI * i / 3 for i in range(6))]), 'metal')
O('crown_b', join(*[put(ball(1, (RD, BL, GN)[i % 3], 2), .132 * math.cos(a), .143 - .008 * math.sin(a), CZ + .132 * math.sin(a), 0, PI / 2 - a, 0, (.013, .016, .006)) for i, a in enumerate(PI / 6 + PI * i / 3 for i in range(6))], put(lathe([(.001, .0), (.112, .0), (.105, .05), (.06, .085), (.001, .092)], '#b3203a', 26), 0, .112, CZ)), 'gloss')
# chef
chef = [put(ball(1, WH, 3), .072 * math.cos(a), .285 + .008 * math.sin(a * 3), CZ + .072 * math.sin(a), s=(.062, .056, .062)) for a in (2 * PI * i / 8 for i in range(8))]; O('chef_a', join(put(lathe([(.122, -.002), (.131, 0), (.128, .15), (.001, .152)], WH, 40), 0, .1, CZ), *chef, put(ball(1, WH, 3), 0, .3, CZ, s=(.095, .05, .095))), 'matte')
# rubber duck, asleep on the job
O('duck_a', join(put(ball(1, YE, 3), 0, .222, CZ + .012, .1, 0, 0, (.066, .05, .082)), put(ball(.046, YE, 3), 0, .292, CZ - .035), put(ball(1, YE, 2), 0, .249, CZ + .088, -.7, 0, 0, (.026, .012, .032)), *[put(ball(1, '#f2b50c', 2), s * .062, .227, CZ + .02, 0, 0, s * .2, (.012, .026, .046)) for s in (-1, 1)]), 'gloss'); O('duck_b', join(put(ball(1, '#ff7a1f', 2), 0, .285, CZ - .08, .1, 0, 0, (.021, .008, .024)), *[put(ball(.0068, INK, 1), s * .024, .303, CZ - .072) for s in (-1, 1)]), 'gloss')
# propeller cap. The spinning part is its own piece, centred on its axle
O('prop_a', join(dome(.013, .096, RD, 48, 9, fn=lambda p, f: hexc((RD, YE, BL, GN)[int((math.atan2(p.x, p.z - CZ) + PI) / (2 * PI) * 7.999) % 4])), put(cyl(.007, .006, .04, INK, 10), 0, .222, CZ), put(ball(.011, YE, 2), 0, .207, CZ)), 'matte'); O('prop_b', bill(BL, -1), 'matte')
O('prop_s', join(*[put(ball(1, (YE, RD)[k], 3), s * .052, 0, 0, s * .5, 0, 0, (.052, .0045, .017)) for k, s in enumerate((-1, 1))], put(ball(.0105, BL, 2), 0, .003, 0)), 'gloss')
# headphones
O('cans_a', join(tube(arc(lambda t: (math.cos(PI * t) * .166, .045 + math.sin(PI * t) * .178, CZ + .01), 24), .011, INK, 10), *[put(cyl(.052, .056, .036, INK, 26, .01), s * .172, .03, CZ + .004, 0, 0, s * PI / 2) for s in (-1, 1)]), 'matte'); O('cans_b', join(*[put(cyl(.036, .036, .008, '#ff7a1f', 24, .003), s * .1935, .03, CZ + .004, 0, 0, PI / 2) for s in (-1, 1)], tube(arc(lambda t: (math.cos(PI * t) * .1545, .045 + math.sin(PI * t) * .164, CZ + .01), 16, .2, .8), .013, '#ff7a1f', 8)), 'gloss')
# plunger, stuck
O('plunger_a', put(lathe([(.098, .0), (.108, .004), (.106, .024), (.088, .062), (.05, .086), (.026, .094), (.024, .115), (.001, .118)], '#c8422d', 28), 0, .165, CZ), 'gloss'); O('plunger_b', put(cyl(.0125, .0115, .27, '#e3b57c', 14, .005), 0, .405, CZ), 'matte')
# ---------- faces ----------
EX, EYY, EZ = .0455, .024, -.066
strap = lambda c, y=.03, r=.006, z0=-.03: tube([(-.108, y, z0), (-.118, y + .004, .02), (-.128, y + .03, .07), (-.105, y + .035, .14), (0, y + .036, .184), (.105, y + .035, .14), (.128, y + .03, .07), (.118, y + .004, .02), (.108, y, z0)], r, c, 6)
def lens(r, z, c, d=.006, n=28): return put(cyl(r, r, d, c, n, .002), 0, 0, z, PI / 2)
fr = rrect(.2, .1, .045, 7); inn = rrect(.176, .076, .034, 7)
def rim(o, i, d, c): # a flat ring between two outlines
    b = bmesh.new(); n = len(o); q = [[b.verts.new((x, y, z)) for x, y in p] for p, z in ((o, -d / 2), (o, d / 2), (i, d / 2), (i, -d / 2))]
    for R1, R2 in zip(q, q[1:] + q[:1]):
        for k in range(n): b.faces.new((R1[k], R1[(k + 1) % n], R2[(k + 1) % n], R2[k]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); bmesh.ops.bevel(b, geom=[e for e in b.edges if e.calc_face_angle(0) > 1], offset=d * .16, segments=2, profile=.6, affect='EDGES'); return paint(sharpen(b, 50), c)
def bend(b, k=2.2): # wrap something flat round the face
    for v in b.verts: v.co.z += k * v.co.x ** 2
    return b
O('goggles_a', join(put(bend(rim(fr, inn, .036, '#ff7a1f')), 0, EYY, -.098), strap(INK, .026, .008, -.07)), 'matte'); O('goggles_g', put(bend(slab(inn, .004, '#9fdcff', .001)), 0, EYY, -.109), 'gloss')
def shade(s): k = 1.16; return put(bend(slab([(-.036, .02), (.036, .022), (.04, .005), (.03, -.02), (.008, -.028), (-.018, -.027), (-.034, -.012)] if s > 0 else [(-.036, .022), (.036, .02), (.034, -.012), (.018, -.027), (-.008, -.028), (-.03, -.02), (-.04, .005)], .007, INK, .002), 1.2), s * .048, .029, -.1175, 0, s * -.16, 0, k)
arms = lambda c, z=-.105, r=.0035: [tube([(s * .083, .036, z), (s * .115, .036, -.05), (s * .13, .036, .02), (s * .137, .022, .05)], r, c, 6) for s in (-1, 1)]
O('shades_a', join(shade(1), shade(-1), tube([(-.014, .036, -.119), (0, .039, -.121), (.014, .036, -.119)], .004, INK, 6), *arms(INK)), 'gloss')
O('specs_a', join(*[put(torus(.041, .0042, GOLD, 30, 8), s * EX, EYY, -.112, 0, s * -.14) for s in (-1, 1)], tube([(-.008, .03, -.117), (0, .036, -.12), (.008, .03, -.117)], .0035, GOLD, 6), *arms(GOLD, -.1, .003)), 'metal'); O('specs_g', join(*[put(lens(.04, 0, '#dff3ff', .002), s * EX, EYY, -.112, 0, s * -.14) for s in (-1, 1)]), 'gloss')
star = [(math.cos(PI / 2 + i * PI / 5) * (.056 if i % 2 == 0 else .029), math.sin(PI / 2 + i * PI / 5) * (.056 if i % 2 == 0 else .029)) for i in range(10)]; sin_ = [(x * .78, y * .78) for x, y in star]
O('stars_a', join(*[put(rim(star, sin_, .01, PK), s * .051, EYY, -.114, 0, s * -.16) for s in (-1, 1)], tube([(-.012, .03, -.118), (.012, .03, -.118)], .004, PK, 6), *arms(PK)), 'gloss'); O('stars_g', join(*[put(slab(sin_, .003, '#7a2fd0', 0), s * .051, EYY, -.114, 0, s * -.16) for s in (-1, 1)]), 'gloss')
mk = put(ball(1, WH, 4), 0, -.062, -.076, s=(.074, .052, .068)); bmesh.ops.bisect_plane(mk, geom=mk.verts[:] + mk.edges[:] + mk.faces[:], plane_co=(0, 0, -.074), plane_no=(0, 0, 1), clear_outer=True); O('mask_a', join(mk, *[tube([(-.071, y0, -.074), (-.11, y0 + .01, -.02), (-.128, y1, .06), (-.1, y1 + .01, .14), (0, y1 + .012, .184), (.1, y1 + .01, .14), (.128, y1, .06), (.11, y0 + .01, -.02), (.071, y0, -.074)], .0028, YE, 5) for y0, y1 in ((-.05, .07), (-.075, -.03))]), 'matte'); O('mask_b', join(put(cyl(.021, .021, .012, '#9aa5ac', 22, .003), .022, -.075, -.139, PI / 2 - .12, 0, 0), put(box(.05, .005, .006, ST, .002), 0, -.018, -.123, .5)), 'gloss')
O('nose_a', put(ball(.031, '#e8231c', 3), 0, -.012, -.138), 'gloss')
def tash(s): return tube([(s * .002, -.041, -.14), (s * .022, -.036, -.143), (s * .044, -.046, -.135), (s * .062, -.052, -.12), (s * .078, -.038, -.106), (s * .083, -.022, -.1)], [.009, .0135, .0125, .009, .005, .0012], '#3b2417', 10)
O('tash_a', join(tash(1), tash(-1)), 'matte')
sn = rrect(.206, .112, .04, 7); si = rrect(.18, .086, .03, 7); O('snorkel_a', join(put(bend(rim(sn, si, .044, BL)), 0, .018, -.094), put(ball(1, BL, 3), 0, -.012, -.135, s=(.036, .024, .024)), strap(INK, .022, .008, -.066)), 'gloss'); O('snorkel_g', put(bend(slab(si, .004, '#a9e6ff', .001)), 0, .018, -.108), 'gloss'); O('snorkel_b', join(tube([(.02, -.072, -.136), (.075, -.082, -.12), (.13, -.06, -.05), (.158, .02, .0), (.16, .15, .03), (.15, .3, .045)], .0125, YE, 12), put(cyl(.0155, .0155, .055, RD, 14, .003), .1505, .29, .044, .06, 0, .06)), 'gloss')
# ---------- body: cut from the monkey's own torso, a centimetre out ----------
def shell(t, keep, tris, fn, d=.005, h=.0042, arm=.008):
    f = lambda p: np.maximum(np.maximum(np.abs(G['sd_torso'](G['sym'](p)) - t) - d, keep(p)), arm - G['sd_arm'](G['sym'](p))); v, q = G['mesh'](f, (-.16, -.56, -.09), (.16, -.1, .2), h); b = bmesh.new(); vs = [b.verts.new(x) for x in v.tolist()]
    for a in q.tolist():
        try: b.faces.new([vs[i] for i in a])
        except ValueError: pass
    me = bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); ob = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(ob); m = ob.modifiers.new('a', 'SMOOTH'); m.iterations = 4; m.factor = .5; m = ob.modifiers.new('b', 'DECIMATE'); m.ratio = min(1, tris / max(1, len(q))); o2 = bmesh.new(); o2.from_mesh(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(ob); print('shell', len(q), '->', len(o2.faces)); bmesh.ops.recalc_face_normals(o2, faces=o2.faces); return paint(sharpen(o2, 60), None, fn)
band = lambda y, a, w=.011: abs(y - a) < w
O('hivis_a', shell(.013, lambda p: np.maximum(np.maximum(p[:, 1] + .163, -.43 - p[:, 1]), np.where(p[:, 2] < .05, .012 - np.abs(p[:, 0]) - np.maximum(0, -.2 - p[:, 1]) * 0 + np.maximum(0, p[:, 1] + .235) * .5, -1)), 4200, lambda p, f: hexc('#d9f21a'), arm=.016), 'matte')
fr_ = lambda p: np.where(p[:, 2] < .05, .016 - np.abs(p[:, 0]), -1); O('hivis_b', join(*[shell(.0195, lambda p, y=y: np.maximum(np.abs(p[:, 1] - y) - .0105, fr_(p)), 700, lambda p, f: hexc(ST), d=.0022, h=.0034, arm=.02) for y in (-.3, -.37)], shell(.0195, lambda p: np.maximum(np.abs(np.abs(p[:, 0]) - .06) - .0095, np.maximum(-.292 - p[:, 1], p[:, 1] + .168)), 900, lambda p, f: hexc(ST), d=.0022, h=.0034, arm=.02)), 'gloss')
O('apron_a', join(shell(.012, lambda p: np.maximum(np.maximum(p[:, 1] + .2, -.5 - p[:, 1]), np.maximum(p[:, 2] - .05, np.where(p[:, 1] > -.285, np.abs(p[:, 0]) - .05, -1))), 2600, lambda p, f: hexc(BL), arm=.012), put(bend(slab(rrect(.076, .062, .01), .008, CREAM, .003), 5), 0, -.375, -.054), put(bend(box(.07, .006, .004, BL, .001), 5), 0, -.355, -.0595), tube([(-.046, -.205, -.022), (-.066, -.16, .02), (-.05, -.13, .1), (0, -.122, .134), (.05, -.13, .1), (.066, -.16, .02), (.046, -.205, -.022)], .0055, CREAM, 6), tube([(-.095, -.31, .05), (-.085, -.31, .12), (0, -.31, .15), (.085, -.31, .12), (.095, -.31, .05)], .0055, CREAM, 6)), 'matte')
O('bow_a', join(*[put(slab([(0, .012), (s * .058, .034), (s * .064, 0), (s * .058, -.034), (0, -.012)][::s], .018, RD, .007, 3), 0, -.178, -.024, .2) for s in (-1, 1)], put(box(.022, .028, .026, '#a81f18', .008, 3), 0, -.178, -.024, .2), tube(arc(lambda t: (math.sin(2 * PI * t) * .072, -.158 - .018 * math.cos(2 * PI * t) * -1 * -1, .066 - math.cos(2 * PI * t) * .076), 22), .005, '#a81f18', 6)), 'gloss')
st = lambda p, f: hexc(RD) if math.sin(math.atan2(p.x, p.z - .066) * 9) > 0 else hexc(CREAM); O('scarf_a', join(paint(put(torus(.078, .027, RD, 44, 12), 0, -.135, .066, PI / 2 + .1, 0, 0, (1, 1.05, .9)), None, st), *[put(join(*[put(box(.052, .034, .015, (RD, CREAM)[j % 2], .005, 2), 0, .085 - j * .031, 0) for j in range(6)]), x, -.255 + k * .02, -.034 - k * .014, .02, 0, k * .16 - .05) for k, x in ((0, .03), (1, -.012))]), 'matte')
def on_chest(t, off=.009): # a point on the skin, going round: low at the front, high at the back
    a = 2 * PI * t; y = -.178 - .062 * max(0, math.cos(a)) ** 1.5 + .03 * max(0, -math.cos(a)); dr = A3(math.sin(a), 0, -math.cos(a)); rr = np.linspace(.03, .2, 120, dtype=np.float32); q = A3(0, y, .06) + rr[:, None] * dr; d_ = G['sd_torso'](G['sym'](q)); return tuple(float(v) for v in q[int(np.argmin(np.abs(d_ - off)))])
ch = [on_chest(i / 52) for i in range(52)]; O('chain_a', join(*[put(ball(.0088, GOLD, 1), *p) for p in ch], put(torus(.034, .0075, GOLD, 26, 8), 0, -.281, -.045), put(cyl(.03, .03, .008, GOLD, 24, .002), 0, -.281, -.044, PI / 2)), 'metal'); O('chain_b', put(slab([(math.cos(a) * .02 * (1 if i % 2 == 0 else .45), math.sin(a) * .02 * (1 if i % 2 == 0 else .45)) for i, a in enumerate(PI / 2 + PI * i / 4 for i in range(8))], .006, WH, .001), 0, -.281, -.0505), 'gloss')
def cape():
    b = bmesh.new(); nx, ny = 25, 16; g = []
    for j in range(ny + 1): v = j / ny; g.append([b.verts.new(((u := i / (nx - 1) * 2 - 1) * (.1 + .13 * v), -.158 - .4 * v + .02 * u * u, .142 - .05 * u * u * (1 - v * .4) + .1 * v ** 1.3 + .014 * v * math.cos(u * 11))) for i in range(nx)])
    for j in range(ny):
        for i in range(nx - 1): b.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); bmesh.ops.solidify(b, geom=b.faces[:], thickness=.005); return paint(sharpen(b, 70), '#c4202e')
O('cape_a', join(cape(), tube([(-.1, -.158, .1), (-.095, -.165, .02), (-.05, -.178, -.018), (0, -.183, -.03), (.05, -.178, -.018), (.095, -.165, .02), (.1, -.158, .1)], .0085, '#c4202e', 8)), 'matte'); O('cape_b', join(*[put(cyl(.015, .015, .008, GOLD, 18, .003), s * .05, -.179, -.026, PI / 2) for s in (-1, 1)], tube([(-.045, -.181, -.031), (0, -.193, -.036), (.045, -.181, -.031)], .003, GOLD, 5)), 'metal')
strp = [tube([(s * .062, -.21, .15), (s * .066, -.155, .1), (s * .064, -.165, .01), (s * .066, -.23, -.026), (s * .074, -.31, -.026), (s * .085, -.37, .05), (s * .07, -.38, .14)], .011, INK, 8) for s in (-1, 1)]
O('tanks_a', join(*[put(lathe([(.001, -.115), (.03, -.108), (.044, -.09), (.046, -.07), (.046, .07), (.044, .09), (.03, .108), (.012, .115), (.012, .13), (.001, .131)], '#39b6e8', 24), s * .05, -.29, .185) for s in (-1, 1)], *[put(torus(.0465, .0045, WH, 24, 6), s * .05, y, .185, PI / 2) for s in (-1, 1) for y in (-.33, -.25)]), 'gloss'); O('tanks_b', join(*strp, put(box(.17, .15, .02, INK, .01), 0, -.28, .14), *[put(lathe([(.03, -.03), (.02, 0), (.018, .012)], '#3a3e45', 16), s * .05, -.42, .185) for s in (-1, 1)], tube([(-.05, -.155, .185), (-.03, -.135, .19), (.03, -.135, .19), (.05, -.155, .185)], .007, INK, 8)), 'matte')
O('belt_a', join(put(torus(1, .16, '#8a5a2c', 40, 8), 0, -.385, .057, PI / 2, 0, 0, (.099, .094, .11)), *[put(box(.05, .062, .034, c, .01, 3), x, -.41, z, 0, r) for x, z, r, c in ((.085, -.003, -.95, '#a06a36'), (-.085, -.003, .95, '#a06a36'), (.1, .09, -1.75, '#8a5a2c'))]), 'matte'); O('belt_b', join(put(box(.046, .036, .012, GOLD, .005), 0, -.385, -.046), put(cyl(.0075, .0075, .09, RD, 10, .003), .09, -.365, -.012, .1), put(box(.026, .035, .012, ST, .003), .09, -.312, -.017, .1), put(cyl(.016, .013, .06, '#39b6e8', 14, .004), -.092, -.37, -.012), put(box(.018, .02, .034, WH, .004), -.092, -.33, -.016)), 'gloss')
# ---------- wrists and hands ----------
Wp, Dv = V(G['W'].tolist()), V(G['d'].tolist()); RHm = M(G['RH'].tolist()).to_4x4()
def wrist(b, up=.05): b.transform(M.Translation(Wp - Dv * up) @ RHm); return b # local: -Z along the hand, +Y back of the hand
O('watch_a', join(wrist(put(torus(1, .2, INK, 30, 8), 0, 0, 0, 0, 0, 0, (.0385, .0375, .052))), wrist(put(cyl(.0275, .0275, .012, INK, 28, .004), 0, .04, 0))), 'matte'); O('watch_b', join(wrist(put(torus(.0265, .0042, GOLD, 28, 8), 0, .046, 0, PI / 2)), wrist(put(cyl(.0035, .0035, .008, GOLD, 8), .032, .041, 0, 0, 0, PI / 2))), 'metal'); O('watch_c', join(wrist(put(cyl(.0235, .0235, .002, WH, 26, 0), 0, .047, 0)), wrist(put(box(.0025, .002, .016, INK, 0), 0, .0485, -.007)), wrist(put(box(.011, .002, .0025, INK, 0), .0045, .0487, 0)), *[wrist(put(ball(.0016, INK, 1), .019 * math.cos(a), .048, .019 * math.sin(a))) for a in (PI / 2 * i for i in range(4))]), 'gloss')
O('sweat_a', paint(wrist(put(lathe([(.0375, -.034), (.042, -.03), (.043, 0), (.042, .03), (.0375, .034)], RD, 32), 0, 0, 0, PI / 2), .055), None, lambda p, f: hexc(WH) if abs((p - (Wp - Dv * .055)).dot(Dv)) < .009 else hexc(RD)), 'matte')
O('beads_a', join(*[wrist(put(ball(.0088, (PK, YE, '#39b6e8', GN, '#8a4fe0', '#ff7a1f')[(i + j * 2) % 6], 2), .0385 * math.cos(a), .0375 * math.sin(a), 0), .035 + j * .021) for j in range(3) for i, a in enumerate(2 * PI * k / 14 for k in range(14))]), 'gloss')
gl, gq = G['mesh'](lambda p: G['sd_hand'](p) * 1. - .0008, (-.1, -.04, -.16), (.07, .04, .09), .0032); b = bmesh.new(); vs = [b.verts.new(x) for x in gl.tolist()]
for a in gq.tolist():
    try: b.faces.new([vs[i] for i in a])
    except ValueError: pass
me = bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); ob = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(ob); m = ob.modifiers.new('b', 'DECIMATE'); m.ratio = 1500 / len(gq); o2 = bmesh.new(); o2.from_mesh(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(ob); bmesh.ops.recalc_face_normals(o2, faces=o2.faces); O('glove_a', join(paint(sharpen(o2, 70), WH), put(torus(1, .22, WH, 24, 8), 0, 0, .055, 0, 0, 0, (.026, .026, .026))), 'gloss')
# ---------- second delivery ----------
# cowboy: pinched crown, brim rolled up at the sides
def brim(ri, ro, t, c, up, n=44, z=1.12, dip=0): # a brim that curls. up(angle) -> lift at the rim
    b = bmesh.new(); R = []
    for y, s in ((0, 1), (-t, -1)):
        for j in range(6): q = j / 5; r = ri + (ro - ri) * q; R.append([b.verts.new((math.cos(a) * r, y + up(a) * q ** 2, math.sin(a) * r * z)) for a in (2 * PI * i / n for i in range(n))])
    L = R[:6] + R[6:][::-1]
    for A_, B_ in zip(L, L[1:] + L[:1]):
        for i in range(n): b.faces.new((A_[i], A_[(i + 1) % n], B_[(i + 1) % n], B_[i]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); return paint(sharpen(b, 60), c)
def crownly(c, r0, r1, h, n=36, fn=None): # a felt crown with a dent down the middle
    b = lathe([(r0, 0), (r0 * .99, h * .35), (r1, h * .82), (r1 * .9, h * .96), (r1 * .55, h), (.001, h)], c, n)
    for v in b.verts:
        if v.co.y > h * .6: k = (v.co.y / h - .6) / .4; v.co.y -= .035 * k * math.exp(-(v.co.x / .03) ** 2); v.co.x *= 1 - .16 * k * max(0, -v.co.z / r0)
    return b
BR = '#a8672f'; O('cowboy_a', join(put(brim(.112, .215, .006, BR, lambda a: .075 * abs(math.cos(a)) ** 3 - .012 * abs(math.sin(a))), 0, .118, CZ, -.05), put(crownly(BR, .124, .1, .145), 0, .115, CZ, -.05, 0, 0, (1, 1, 1.1))), 'matte'); O('cowboy_b', join(put(torus(.1245, .011, '#5a3216', 36, 6), 0, .134, CZ, PI / 2 - .05, 0, 0, (1, 1.1, 1.2)), put(slab([(math.cos(PI / 2 + i * PI / 5) * (.024 if i % 2 == 0 else .011), math.sin(PI / 2 + i * PI / 5) * (.024 if i % 2 == 0 else .011)) for i in range(10)], .008, GOLD, .002), 0, .15, CZ - .146, .1)), 'metal')
# top hat
O('topper_a', join(put(brim(.11, .182, .009, '#17181d', lambda a: .022 * abs(math.cos(a)) ** 2), 0, .12, CZ, .04), put(lathe([(.122, 0), (.112, .06), (.114, .14), (.128, .2), (.126, .208), (.001, .208)], '#17181d', 40), 0, .118, CZ, .04)), 'gloss'); O('topper_b', put(lathe([(.1235, .004), (.119, .04), (.1165, .042), (.1165, .004)], '#7a2fd0', 40), 0, .12, CZ, .04), 'gloss')
# viking
def horn(s): return tube(arc(lambda t: (s * (.118 + .1 * math.sin(t * 1.5)), .15 + .17 * t ** 1.5, CZ - .02 * t), 12), [.032 * (1 - i / 11) ** .75 + .002 for i in range(12)], CREAM, 14)
O('viking_a', join(dome(.02, .088, '#8b949c', 32, 9), *[put(ball(.0085, GOLD, 1), *(V((math.sin(a) * (RX + .03), .104, CZ + math.cos(a) * (RZ + .03))))) for a in (2 * PI * i / 14 for i in range(14))]), 'metal'); O('viking_b', join(horn(1), horn(-1)), 'gloss'); O('viking_c', join(ring(.022, .1, .013, GOLD, 40, 6, 1.6), tube(arc(lambda t: (0, CY + (RY + .023) * math.sin(PI * (.1 + .8 * t)), CZ - (RZ + .023) * math.cos(PI * (.1 + .8 * t))), 14), .012, GOLD, 8), *[put(cyl(.034, .034, .02, GOLD, 18, .004), s * .125, .155, CZ, 0, 0, s * PI / 2 - s * .5) for s in (-1, 1)]), 'metal')
# wizard: tall, tired, starry
def cone_hat(c):
    b = lathe([(.125 * (1 - i / 12) ** .9 + .004, i * .031) for i in range(13)] + [(.001, .38)], c, 30)
    for v in b.verts: k = max(0, v.co.y - .12) / .26; v.co.x += .1 * k ** 2; v.co.z += .05 * k ** 2; v.co.y -= .05 * k ** 3; r = 1 + .05 * math.sin(v.co.y * 95) * min(1, k * 2); v.co.x *= r; v.co.z *= r
    return b
WZ = '#3a2f9a'; O('wizard_a', join(put(brim(.11, .225, .006, WZ, lambda a: .02 * math.sin(a * 2 + .6)), 0, .112, CZ, .03), put(cone_hat(WZ), 0, .112, CZ, .06)), 'matte'); O('wizard_b', join(put(torus(.126, .012, GOLD, 36, 6), 0, .13, CZ, PI / 2 + .04, 0, 0, (1, 1.04, 1.3)), *[put(slab([(math.cos(PI / 2 + i * PI / 5 + w) * (q if i % 2 == 0 else q * .45), math.sin(PI / 2 + i * PI / 5 + w) * (q if i % 2 == 0 else q * .45)) for i in range(10)], .006, GOLD, .001), math.sin(a) * r, y, CZ + math.cos(a) * r, 0, a) for a, y, r, q, w in ((PI, .2, .1, .024, .2), (PI - .9, .235, .092, .015, .5), (PI + .8, .27, .066, .017, 0), (.6, .22, .098, .02, .3), (-.8, .2, .106, .016, .1), (PI - .1, .315, .046, .012, .4))]), 'metal')
# ears on a band
band = lambda c: tube(arc(lambda t: (math.cos(PI * t) * (RX + .012), CY + math.sin(PI * t) * (RY + .012), CZ - .01), 22), .0075, c, 8)
def ear(w, h, c, ci, bendk=0, fold=0): # a flat leaf with a coloured inside
    pts = [(math.sin(PI * t) * w * (1 - .35 * t) * s, h * (t if s > 0 else t)) for s, ts in ((1, arc(lambda q: q, 12)), (-1, arc(lambda q: 1 - q, 12)[1:-1])) for t in ts]; a = slab(pts, .02, c, .008, 3); b = put(slab([(x * .6, .012 + y * .8) for x, y in pts], .006, ci, .002), 0, 0, -.011); e = join(a, b)
    for v in e.verts:
        k = max(0, v.co.y / h - fold) / (1 - fold) if fold < 1 else 0; v.co.z += bendk * k ** 2
        if fold: v.co.y -= 1.7 * max(0, v.co.y - h * fold) if False else 0
    return e
O('bunny_a', join(band(WH), *[put(ear(.036, .25, WH, PK, s * .0 + .05), s * .052, .185, CZ - .01, -.08, 0, -s * .16) for s in (-1, 1)]), 'matte')
tri = lambda k: [(-.05 * k, 0), (.05 * k, 0), (.012 * k, .088 * k), (0, .096 * k), (-.012 * k, .088 * k)]
O('cat_a', join(band(INK), *[put(slab(tri(1), .022, INK, .008, 3), s * .074, .158, CZ - .01, -.12, s * -.15, -s * .42) for s in (-1, 1)]), 'matte'); O('cat_b', join(*[put(slab(tri(.66), .006, PK, .002), s * .0755, .166, CZ - .0225, -.12, s * -.15, -s * .42) for s in (-1, 1)]), 'matte')
def flop(s): # hangs down the side of the head
    b = slab(rrect(.072, .16, .035, 7), .02, '#8a5630', .009, 3)
    for v in b.verts: v.co.x *= 1 + .35 * (-v.co.y / .08) * .5
    return join(put(b, s * .152, .085, CZ - .01, 0, s * -PI / 2 * .9, s * .22), put(ball(1, '#8a5630', 2), s * .115, .165, CZ - .01, 0, 0, -s * .7, (.045, .016, .036)))
O('dog_a', join(band('#6b4122'), flop(1), flop(-1)), 'matte')
# bucket hat
bh = lambda p, f: hexc('#ff8a3d') if (math.sin(math.atan2(p.x, p.z - CZ) * 7) > .93 or abs(p.y - .135) < .006) else hexc('#2f9583'); O('brim_a', join(dome(.02, .11, '#2f9583', 44, 9, fn=bh), paint(put(lathe([(.138, .0), (.182, -.052), (.187, -.05), (.143, .008)], '#2f9583', 44), 0, .112, CZ, 0, 0, 0, (1, 1, 1.03)), None, lambda p, f: hexc('#ff8a3d') if p.y < .068 else hexc('#2f9583'))), 'matte')
# santa
def floppy(c):
    b = lathe([(.124 * (1 - i / 14) ** .8 + .006, i * .024) for i in range(15)] + [(.001, .345)], c, 28)
    for v in b.verts: k = max(0, v.co.y - .08) / .26; v.co.x += .17 * k ** 2; v.co.y -= .19 * k ** 2.4
    return b
O('santa_a', join(put(floppy('#c8202c'), 0, .115, CZ), paint(put(torus(.128, .026, WH, 40, 10), 0, .118, CZ, PI / 2, 0, 0, (1, 1.03, .95)), WH), put(rock(.038, WH, 6, .35, 3, hard=False), .19, .25, CZ)), 'matte')
# ---------- faces ----------
O('buck_a', join(*[put(box(.026, .036, .012, '#fffdf2', .005, 3), s * .0142, -.082, -.146, .12, 0, s * .03) for s in (-1, 1)], put(box(.062, .012, .014, '#ff8f9a', .005, 3), 0, -.0625, -.141, .12)), 'gloss')
O('patch_a', join(put(bend(slab([(math.cos(a) * .043, math.sin(a) * .04 + (.006 if math.sin(a) > 0 else 0)) for a in (2 * PI * i / 24 for i in range(24))], .012, INK, .005, 3), 3), EX, EYY, -.112, 0, -.22), tube([(.02, .052, -.122), (-.04, .085, -.1), (-.1, .1, -.02), (-.12, .09, .08), (0, .05, .186), (.128, .02, .08), (.118, .014, -.03), (.08, .02, -.1)], .0045, INK, 6)), 'matte')
wr = lambda p, f: hexc('#cdbb93') if abs(((p.y * 1.0 + p.x * .28 * (1 if int(p.y * 60) % 2 else -1) + (p.z - CZ) * .1) * 46) % 1 - .5) < .07 else hexc('#f4ead2') if int(p.y * 46 + p.x * 9) % 2 else hexc('#e8dbba')
O('wraps_a', join(dome(.009, .068, '#f1e6cb', 60, 26, fn=wr), put(box(.03, .085, .006, '#f1e6cb', .002), .142, .035, .1, .25, 1.3, .15), put(box(.024, .05, .005, '#e8dbba', .002), .14, .03, .125, -.1, 1.2, -.2)), 'matte')
O('mono_a', join(put(torus(.043, .005, GOLD, 32, 8), EX, EYY, -.114, 0, -.14), tube([(.086, .01, -.108), (.1, -.05, -.08), (.095, -.12, -.05), (.07, -.19, -.03)], .0022, GOLD, 5)), 'metal'); O('mono_g', put(lens(.041, 0, '#dff3ff', .002), EX, EYY, -.114, 0, -.14), 'gloss')
# ---------- bodies ----------
frs = lambda p: np.where(p[:, 2] < .05, .02 + np.maximum(0, p[:, 1] + .3) * .42 - np.abs(p[:, 0]), -1); JK = '#20242e'
O('suit_a', shell(.014, lambda p: np.maximum(np.maximum(p[:, 1] + .158, -.47 - p[:, 1]), frs(p)), 4200, lambda p, f: hexc(JK), arm=.016), 'matte'); O('suit_b', shell(.007, lambda p: np.maximum(np.maximum(p[:, 1] + .165, -.42 - p[:, 1]), np.maximum(p[:, 2] - .05, np.abs(p[:, 0]) - .075)), 1800, lambda p, f: hexc('#fdfbf4'), d=.004, arm=.012), 'matte')
O('suit_c', join(put(slab([(-.012, .02), (.012, .02), (.009, 0), (.021, -.13), (0, -.155), (-.021, -.13), (-.009, 0)], .008, '#c8202c', .003), 0, -.205, -.052, -.05), put(ball(.007, GOLD, 1), 0, -.375, -.06), put(ball(.007, GOLD, 1), 0, -.415, -.056), put(box(.034, .02, .006, '#c8202c', .004), -.07, -.262, -.052, 0, .45)), 'gloss')
O('pack_a', join(put(box(.19, .23, .1, '#2f8fd0', .035, 4), 0, -.29, .19), put(box(.15, .1, .05, '#256fa6', .02, 3), 0, -.33, .245), put(box(.19, .07, .11, '#256fa6', .028, 3), 0, -.195, .192)), 'matte'); O('pack_b', join(*[tube([(s * .062, -.2, .15), (s * .066, -.15, .1), (s * .064, -.162, .01), (s * .068, -.23, -.024), (s * .078, -.32, -.02), (s * .088, -.38, .06), (s * .075, -.38, .15)], .012, '#ffc81f', 8) for s in (-1, 1)], put(box(.03, .016, .01, '#ffc81f', .004), 0, -.3, .272), tube([(-.03, -.17, .2), (0, -.145, .205), (.03, -.17, .2)], .006, '#ffc81f', 6)), 'matte')
rb = lambda p, f: hexc(RD) if math.sin(math.atan2(p.x, p.z - .06) * 3) > 0 else hexc(WH); O('floaty_a', paint(put(torus(.165, .05, RD, 48, 14), 0, -.415, .06, PI / 2, 0, 0, (1, 1, .92)), None, rb), 'gloss')
def nana(): return tube(arc(lambda t: (.034 * math.cos(-1.1 + 2.2 * t) - .02, .062 * math.sin(-1.1 + 2.2 * t), 0), 9), [.004, .0105, .0135, .0145, .0148, .0142, .0125, .0085, .0045], '#ffd23e', 8)
bl = [(-.092, -.185, .02), (-.05, -.225, -.036), (.0, -.275, -.054), (.05, -.33, -.05), (.092, -.385, .0), (.1, -.4, .06), (.06, -.36, .135), (0, -.29, .155), (-.06, -.215, .14), (-.095, -.175, .08)]; O('nanas_a', tube(bl + [bl[0]], .0105, '#7a4a22', 8), 'matte'); O('nanas_b', join(*[put(nana(), *p, 0, r, .5) for p, r in (((-.056, -.222, -.05), .5), ((-.022, -.255, -.066), .2), ((.014, -.292, -.07), 0), ((.048, -.33, -.066), -.3), ((.08, -.37, -.034), -.9))]), 'gloss')
# ---------- hands ----------
O('boxer_a', wrist(join(put(ball(1, '#d8262c', 4), .0, -.03, -.05, s=(.084, .088, .108)), put(ball(1, '#d8262c', 3), -.07, -.04, -.02, .2, .5, 0, (.036, .038, .066)), put(lathe([(.044, -.036), (.052, -.03), (.052, .03), (.046, .036)], '#fbf8f0', 28), 0, 0, .066, PI / 2)), -.062), 'gloss')
O('spikes_a', wrist(put(lathe([(.0375, -.026), (.0425, -.022), (.0425, .022), (.0375, .026)], INK, 32), 0, 0, 0, PI / 2), .055), 'matte'); O('spikes_b', join(*[wrist(put(cyl(.0075, .0008, .024, '#dfe5e8', 10), .046 * math.cos(a), .046 * math.sin(a), z, 0, 0, a - PI / 2), .055) for z in (-.011, .011) for a in (2 * PI * i / 9 + z * 20 for i in range(9))]), 'metal')
for k in dict.fromkeys(o.name.split('_')[0] for o in objs): bake_ao([o for o in objs if o.name.split('_')[0] == k], rays=14, dist=.09, strength=.45) # one item at a time, they all sit in the same place
n = 0
for o in objs: o.data.calc_loop_triangles(); n += len(o.data.loop_triangles); print(o.name, len(o.data.loop_triangles), end='  ')
print('\ntotal', n); export(OUT)
