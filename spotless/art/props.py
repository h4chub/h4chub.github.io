"""Monkeys, tools, dirt and litter."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
reset(); OUT = sys.argv[-1]; objs = []
def O(*a, **k): o = obj(*a, **k); objs.append(o); return o
WH = '#ffffff'

# ---------- eyes, teeth and tongue for the character (its body comes from grimp.py) ----------
O('eye_white', ball(.0285, '#fbf8f0', 3), 'gloss')
cap = ball(.0291, '#0b090a', 4); bmesh.ops.bisect_plane(cap, geom=cap.verts[:] + cap.edges[:] + cap.faces[:], plane_co=(0, 0, -.0238), plane_no=(0, 0, 1), clear_outer=True)
O('eye_pupil', join(cap, put(ball(.0052, WH, 2), .0062, .0085, -.0272), put(ball(.0026, WH, 1), -.0055, -.0062, -.0278)), 'gloss')
lid = ball(.0304, WH, 3); bmesh.ops.bisect_plane(lid, geom=lid.verts[:] + lid.edges[:] + lid.faces[:], plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True); O('eye_lid', lid, 'matte')
def teeth(y, up, n=8, back=0): # a chunky row following the jaw, one tooth missing up top
    g = []
    for i in range(n):
        a = (i + .5) / n * 2 - 1; x = .05 * a; z = -.113 + back + .052 * a * a; h = (.0165 if abs(a) < .3 else .014) * (1 if up else .82)
        g.append(put(box(.0118, h, .008, mul('#fffaeb', .97 + .03 * math.sin(i * 5)), .0032, 2), x, y + (.0155 * a * a) + (-h / 2 if up else h / 2), z, 0, a * -.75, 0))
    g.append(tube([(.056 * a, y + .0155 * a * a + (.003 if up else -.003), -.109 + back + .054 * a * a) for a in [i / 6 - 1 for i in range(13)]], .0062, '#d8606c', 7)); return join(*g)
O('teeth_up', teeth(-.0605, True), 'gloss'); O('teeth_lo', put(teeth(-.0835, False, back=.021), s=(.86, 1, 1)), 'gloss')
O('tongue', put(ball(1, '#ea5f74', 3), 0, -.0845, -.058, -.1, 0, 0, (.03, .008, .036)), 'gloss')

# ---------- tools: hand at the origin, business end down -Z ----------
YE, DK, ST, RD, PK, CY, OR = '#ffd21f', '#24272c', '#dfe5e8', '#e5342e', '#ff5fa2', '#3cc8ff', '#ff8a3d'
def Z(bm, x, y, z, rx=0): return put(bm, x, y, z, rx + PI / 2)
grip = lambda: put(box(.036, .125, .044, DK, .014, 3), 0, -.066, .02, -.3)
O('washer_a', join(put(slab([(-.17, -.03), (-.16, .05), (.05, .055), (.09, .02), (.075, -.035), (-.1, -.045)], .055, YE, .012, 3), 0, .012, -.05, 0, PI / 2, 0), *[put(box(.06, .006, .05, DK, .002), 0, .03 - i * .014, .0) for i in range(3)], Z(cyl(.02, .013, .055, YE, 8, .004), 0, .012, -.645)), 'gloss')
O('washer_b', join(grip(), put(box(.012, .045, .012, DK, .004), 0, -.04, -.05, .35), Z(cyl(.02, .026, .13, DK, 14, .006), 0, .012, -.2), *[Z(torus(.024, .004, '#3a3e45', 14, 6), 0, .012, -.16 - i * .022).copy() and put(torus(.0245, .004, '#3a3e45', 14, 6), 0, .012, -.16 - i * .022) for i in range(4)], tube([(0, -.125, .04), (0, -.17, .07), (.02, -.22, .13), (.05, -.24, .2)], .011, DK, 8)), 'matte')
O('washer_c', join(Z(cyl(.0095, .0095, .4, ST, 12), 0, .012, -.42), put(torus(.013, .004, ST, 14, 6), 0, .012, -.3), put(torus(.013, .004, ST, 14, 6), 0, .012, -.6)), 'metal')
O('foam_a', join(put(slab([(-.13, -.02), (-.12, .055), (.045, .055), (.06, .02), (.045, -.02)], .05, PK, .012, 3), 0, .02, -.055, 0, PI / 2, 0), put(lathe([(.03, -.19), (.052, -.185), (.056, -.17), (.056, -.13), (.05, -.12)], PK, 22), 0, .012, -.13), Z(lathe([(.026, -.06), (.03, -.04), (.043, .04), (.046, .055), (.04, .058)], PK, 20), 0, .02, -.34, -PI)), 'gloss')
O('foam_b', join(put(lathe([(.05, -.12), (.052, -.06), (.045, -.03), (.024, -.01), (.022, .0)], '#fbf4f8', 22), 0, .012, -.13), *[put(ball(r, WH, 2), x, y, z) for r, x, y, z in ((.016, .012, .03, -.393), (.013, -.014, .02, -.395), (.012, .002, .008, -.392))]), 'gloss'); O('foam_c', join(grip(), Z(cyl(.022, .026, .15, DK, 14, .006), 0, .02, -.215), put(cyl(.03, .03, .024, DK, 14, .006), 0, .008, -.13), put(box(.012, .042, .012, DK, .004), 0, -.036, -.045, .35)), 'matte')
O('vacuum_a', join(Z(lathe([(.028, -.14), (.05, -.125), (.058, -.06), (.058, .07), (.045, .1), (.02, .105)], RD, 20), 0, .01, .02), put(box(.03, .012, .05, WH, .005), 0, .068, -.01)), 'gloss')
O('vacuum_b', join(put(torus(.05, .013, DK, 16, 8, PI), 0, .055, .02, 0, PI / 2, 0), *[put(torus(.0595, .005, DK, 22, 6), 0, .01, z) for z in (-.04, .09)], put(slab([(-.03, .05), (.03, .05), (.085, -.05), (.085, -.065), (-.085, -.065), (-.085, -.05)], .042, DK, .01, 2), 0, -.01, -.565, -PI / 2), *[put(box(.012, .006, .012, '#8a8f98', .003), x * .025 - .075, -.01, -.634) for x in range(7)]), 'matte')
O('vacuum_c', join(Z(cyl(.019, .021, .4, ST, 16), 0, -.004, -.31), put(torus(.022, .005, ST, 16, 6), 0, -.004, -.33)), 'metal'); O('vacuum_d', Z(cyl(.044, .04, .06, '#9fd8ec', 20, .008), 0, .01, -.125), 'gloss')
for n, c in (('sponge', OR), ('scraper', CY)): O(n + '_a', join(Z(cyl(.02, .017, .17, DK, 14, .006), 0, 0, .02), *[put(torus(.0195, .003, '#3a3e45', 14, 6), 0, 0, .07 - i * .02) for i in range(5)]), 'matte'); O(n + '_b', Z(cyl(.0215, .0215, .022, c, 16, .005), 0, 0, -.062), 'gloss')
rnd = random.Random(4); sp = slab(rrect(.18, .115, .03), .04, '#ffd04a', .01, 3); pores = [put(ball(rnd.uniform(.004, .009), '#d79a1c', 1), rnd.uniform(-.075, .075), rnd.uniform(-.045, .045), .0405) for i in range(26)] + [put(ball(rnd.uniform(.004, .007), '#d79a1c', 1), rnd.uniform(-.07, .07), s * .0565, rnd.uniform(.015, .033)) for i in range(18) for s in (-1, 1)]
O('spongehead_a', join(put(sp, 0, 0, .024), *pores, put(slab(rrect(.183, .118, .03), .014, '#2f8f5b', .004), 0, 0, .006)), 'matte'); O('spongehead_b', join(put(slab(rrect(.12, .06, .02), .018, OR, .006), 0, 0, .05), put(cyl(.018, .014, .03, OR, 14, .004), 0, 0, .065, PI / 2)), 'gloss')
O('scraperhead_a', join(put(box(.345, .026, .032, CY, .01, 3), 0, .004, .036), put(cyl(.02, .015, .05, CY, 14, .005), 0, .004, .065, PI / 2)), 'gloss'); O('scraperhead_b', join(put(box(.335, .006, .036, DK, .002), 0, 0, .014), *[put(box(.012, .032, .036, DK, .006), s * .168, .004, .036) for s in (-1, 1)]), 'matte')

# ---------- dirt, sculpted. All sit on XY with +Z out of the surface; walls use the d_ versions that hang down -Y ----------
SL, SL2 = '#6fb41f', '#a6e03a'
def goo(blobs, res=.02, ratio=.3, lo=SL, hi=SL2, bub=()):
    g = remesh(meta(blobs, res), 0, 2, ratio); top = max(v.co.z for v in g.verts)
    for v in g.verts: v.co.z = max(v.co.z, -.004)
    paint(sharpen(g, 85), lo, lambda p, f: mix(mul(lo, .62), hi, max(0, min(1, p.z / top)) ** .8)); return join(g, *[put(ball(r, mix(hi, WH, .25), 1), x, y, z) for x, y, z, r in bub])
O('slime_1', goo([(0, 0, 0, .085), (.07, .02, -.005, .06), (-.06, .04, -.005, .062), (.01, -.075, -.005, .055), (-.045, -.05, -.01, .045), (.115, -.02, -.012, .032), (-.11, .0, -.012, .03)], bub=[(.02, .015, .058, .014), (-.045, .035, .038, .01), (.07, .0, .037, .012), (.0, -.05, .04, .008)]), 'slime')
O('slime_2', goo([(0, 0, .01, .07), (0, 0, .055, .035), (.05, -.04, -.004, .05), (-.05, -.02, -.004, .052), (.0, .06, -.008, .045), (.07, .045, -.012, .03)], bub=[(.045, -.035, .036, .012), (-.05, -.015, .038, .009)]), 'slime')
O('drip_1', goo([(0, .07, 0, .06), (-.045, .075, -.005, .045), (.045, .08, -.005, .04), (0, .02, -.004, .042), (.0, -.03, -.004, .032), (.0, -.075, -.002, .029), (0, -.112, .003, .034), (-.045, .025, -.006, .026), (-.046, -.01, -.004, .026), (.044, .035, -.004, .025)], bub=[(.01, .06, .043, .01), (.0, -.105, .03, .007)]), 'slime')
def shroom(x, y, h, r, c, seed): return [put(lathe([(r * .32, 0), (r * .26, h * .6), (r * .3, h)], '#efe3c6', 10), x, y, 0, PI / 2), put(lathe([(r * .25, -.1 * r), (r, 0), (r * .92, r * .35), (r * .55, r * .66), (.001, r * .76)], c, 14), x, y, h, PI / 2), *[put(ball(r * .13, '#fff3d6', 1, (1, 1, .5)), x + r * .6 * math.cos(a + seed), y + r * .6 * math.sin(a + seed), h + r * .55) for a in (0, 2.1, 4.2)]]
O('shroom', join(*shroom(0, 0, .06, .042, '#c9462f', 0), *shroom(.05, .025, .035, .027, '#d9653a', 1), *shroom(-.035, .04, .028, .022, '#c9462f', 2)), 'matte')
def lump(seed, n, spread, r, c1, c2):
    rd = random.Random(seed); return join(*[put(rock(rd.uniform(.5, 1) * r, mix(c1, c2, rd.random()), seed * 9 + i, .6, 1, (1.25, 1.25, .62)), *(lambda a, q: (q * math.cos(a), q * math.sin(a), 0))(rd.random() * 6.28, spread * rd.random() ** .7)) for i in range(n)])
O('mud_1', lump(1, 11, .085, .042, '#33241a', '#5a4130'), 'matte'); O('mud_2', lump(2, 7, .06, .055, '#2a1e17', '#4a3526'), 'matte')
def fluff(seed, n, spread, r):
    rd = random.Random(seed); g = [put(rock(rd.uniform(.5, 1) * r, mix('#a89b86', '#cfc4ae', rd.random()), seed * 5 + i, .9, 2, (1, 1, .7), False), rd.gauss(0, spread), rd.gauss(0, spread), r * .3) for i in range(n)]
    for i in range(16): a, l = rd.random() * 6.28, rd.uniform(.05, .1); g.append(tube([(0, 0, r * .6), (l * .5 * math.cos(a), l * .5 * math.sin(a), r * rd.uniform(.8, 1.6)), (l * math.cos(a + .5), l * math.sin(a + .5), r * rd.uniform(.2, 1))], .0018, '#e0d8c6', 3))
    return join(*g)
O('dust_1', fluff(3, 6, .032, .04), 'matte'); O('dust_2', fluff(6, 4, .024, .034), 'matte')
def web(): # fills a corner: spokes from the origin into +X +Y, sagging threads between them
    g = []; A = [i / 6 * PI / 2 for i in range(7)]; L = [.42, .36, .4, .33, .4, .35, .43]; P = lambda i, k: V((math.cos(A[i]) * L[i] * k, math.sin(A[i]) * L[i] * k, .02 + .05 * math.sin(A[i] * 2) * k))
    for i in range(7): g.append(tube([P(i, 0.01), P(i, .5), P(i, 1)], .0022, '#e9e6de', 4))
    for k in (.2, .36, .53, .7, .88):
        for i in range(6): a, b = P(i, k), P(i + 1, k); g.append(tube([a, (a + b) / 2 * .93, b], .0016, '#e9e6de', 3))
    s = P(3, .53); g += [put(ball(.016, '#2a2320', 2), *s), put(ball(.01, '#2a2320', 1), s.x + .012, s.y + .012, s.z)] + [tube([s, s + V((math.cos(a) * .022, math.sin(a) * .022, .02)), s + V((math.cos(a) * .036, math.sin(a) * .036, 0))], .0016, '#2a2320', 3) for a in [q * .7 + .3 for q in range(8)]]
    return join(*g)
O('web', web(), 'matte')

# ---------- litter for the vacuum. Y up, resting on y=0 ----------
O('l_can', join(put(lathe([(.024, -.06), (.032, -.052), (.033, .045), (.026, .058), (.026, .06)], '#d8322f', 18), 0, .033, 0, 0, 0, PI / 2), put(lathe([(.0335, -.012), (.0335, .012)], WH, 18), 0, .033, 0, 0, 0, PI / 2), put(cyl(.024, .024, .004, ST, 16), .059, .033, 0, 0, 0, PI / 2)), 'gloss')
def peel(): return join(*[put(slab([(-.013, 0), (.013, 0), (.019, .05), (.012, .1), (.0, .125), (-.012, .1), (-.019, .05)], .006, '#ffd93b' if i != 3 else '#f2c51f', .002, 1), 0, .038, 0, 0, 0, 0) for i in range(1)])
bp = [cyl(.009, .013, .035, '#7a5a1e', 8)]; bp[0] = put(bp[0], 0, .075, 0)
for i in range(4):
    a = i * PI / 2 + .4; d = V((math.cos(a), 0, math.sin(a))); bp.append(put(tube([(0, .06, 0), tuple(d * .03 + V((0, .062, 0))), tuple(d * .065 + V((0, .03, 0))), tuple(d * .1 + V((0, .008, 0))), tuple(d * .125 + V((0, .007, 0)))], [.012, .018, .02, .015, .004], '#ffd93b', 7)))
O('l_banana', join(*bp), 'matte'); O('l_paper', put(rock(.05, '#f4f1e8', 5, 1.0, 2), 0, .042, 0), 'matte'); O('l_bunny', join(put(rock(.055, '#a59c8d', 8, .8, 2, (1.1, .85, 1), False), 0, .042, 0), *[put(ball(.009, WH, 1), s * .02, .058, -.047) for s in (-1, 1)], *[put(ball(.0045, '#111111', 1), s * .02, .058, -.055) for s in (-1, 1)], *[tube([(0, .04, 0), (.06 * math.cos(a), .06 + .02 * math.sin(a * 3), .06 * math.sin(a)), (.085 * math.cos(a + .4), .03, .085 * math.sin(a + .4))], .002, '#c9c0b0', 3) for a in [i * .5 for i in range(12)]]), 'matte')
O('l_leaf', join(put(slab([(0, -.075), (.03, -.05), (.026, -.03), (.055, -.015), (.035, .005), (.045, .04), (.018, .035), (0, .08), (-.018, .035), (-.045, .04), (-.035, .005), (-.055, -.015), (-.026, -.03), (-.03, -.05)], .005, '#d0782a', .0015, 1), 0, .012, 0, -PI / 2 + .12), tube([(0, .014, .075), (0, .016, 0), (0, .02, -.06)], .003, '#8f4a16', 5)), 'matte')
O('l_sock', join(remesh(join(put(cyl(.03, .032, .1, WH, 14), 0, .032, -.03, PI / 2), put(ball(.034, WH, 2), 0, .032, .025), put(cyl(.032, .03, .07, WH, 14), .035, .032, .035, 0, 0, PI / 2), put(ball(.031, WH, 2), .072, .032, .035)), .007, 3, .3)), 'matte') if False else None
sk = paint(sharpen(remesh(join(put(cyl(.03, .032, .1, WH, 14), 0, .032, -.03, PI / 2), put(ball(.034, WH, 2), 0, .032, .025), put(cyl(.032, .03, .07, WH, 14), .035, .032, .035, 0, 0, PI / 2), put(ball(.031, WH, 2), .072, .032, .035)), .007, 3, .3), 85), WH, lambda p, f: hexc('#3f7fd0') if p.x > .075 or -.06 < p.z < -.045 or -.035 < p.z < -.02 else hexc('#f4f2ec'))
O('l_sock', sk, 'matte')
# ---------- the job sheet's clipboard and pen. Board in XY, reader on +Z, paper goes at z=.0032 ----------
HB = '#7a4a26'
def hard(p, f): n = noise.noise(V((p.x * 90, p.y * 90, 3))) * .5 + noise.noise(V((p.x * 260, p.y * 260, 9))) * .5; return mul(HB, (.86 + .22 * n) * (.62 if abs(p.x) > .1235 or abs(p.y) > .1745 else 1))
bd = bmesh.new(); bmesh.ops.create_grid(bd, x_segments=44, y_segments=60, size=.5); bmesh.ops.scale(bd, vec=(.25, .352, 1), verts=bd.verts); bmesh.ops.translate(bd, vec=(0, 0, .0021), verts=bd.verts)
O('board_a', join(paint(slab(rrect(.252, .354, .011), .004, HB, .0012, 2), HB, hard), paint(bd, HB, hard)), 'matte')
jaw = slab([(-.062, .0), (.062, .0), (.058, .013), (.03, .024), (.021, .046), (-.021, .046), (-.03, .024), (-.058, .013)], .0035, ST, .0012, 2)
O('board_b', join(put(jaw, 0, .137, .0085, .1), put(cyl(.0046, .0046, .1, ST, 12, .001), 0, .148, .0095, 0, 0, PI / 2), put(box(.128, .007, .006, ST, .002), 0, .1385, .0068), *[put(cyl(.0042, .0042, .003, '#b9c0c4', 12, .001), x * .034, .153, .0125, PI / 2 + .1) for x in (-1, 1)], tube([(-.012, .186, .0085), (-.012, .195, .0085), (0, .201, .0085), (.012, .195, .0085), (.012, .186, .0085)], .0016, ST, 8)), 'metal')
O('pen_a', join(Z(lathe([(.0035, -.045), (.0042, -.043), (.0042, .058), (.0036, .06)], '#f3f1ea', 12), 0, 0, .012)), 'gloss')
O('pen_b', join(Z(lathe([(.0012, 0), (.0038, .02), (.0042, .024)], '#1d3fbf', 12), 0, 0, -.058), Z(cyl(.0044, .0044, .009, '#1d3fbf', 12, .001), 0, 0, .064), put(box(.0022, .0016, .038, '#1d3fbf', .0006), 0, .0052, .048)), 'gloss')

for o in objs:
    if o.name.startswith(('l_', 'mud', 'shroom')): bake_ao([o], 14, .06, .6)

for o in objs:
    if o.name.startswith(('slime', 'drip', 'mud', 'dust', 'web', 'shroom', 'head', 'torso', 'arm', 'hand', 'l_')): o.data.calc_loop_triangles(); print(o.name, len(o.data.loop_triangles), end='; ')
export(OUT)
