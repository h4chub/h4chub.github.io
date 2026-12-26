"""The three maps. Run: python maps.py <pool|garage|diner> <out.glb>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
which, OUT = sys.argv[-2], sys.argv[-1]; reset(); U = (0, 1, 0); NZ = (0, 0, -1); PZ = (0, 0, 1); PX = (1, 0, 0); NX = (-1, 0, 0); DN = (0, -1, 0); ID = V((0, 0, 0)); rnd = random.Random(7)
ST, DK, RU = '#c9d0d3', '#25282c', '#6b3f28'
def pipe(w, pts, r, col, mat='matte', flange=1.2, clamps=True):
    w.add(tube(smooth_path(pts, .16), r, col, 12), mat); 
    for a, b in zip(pts, pts[1:]):
        a, b = V(a), V(b); L = (b - a).length; n = max(1, int(L / flange))
        for i in range(n): p = a.lerp(b, (i + .5) / n); d = (b - a).normalized(); w.add(rod(p - d * .02, p + d * .02, r * 1.32, mul(col, .85), 14, .005), mat)
def smooth_path(pts, r):
    pts = [V(p) for p in pts]; out = [pts[0]]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        p, q = b + (a - b).normalized() * r, b + (c - b).normalized() * r; out += [p.lerp(b, t).lerp(b.lerp(q, t), t) for t in (0, .2, .4, .6, .8, 1)]
    return out + [pts[-1]]
def strip_light(w, x, y, z, lx, lz, col='#eaf4ff', dead=False):
    w.add(box(lx + .08, .05, lz + .08, '#d9dcda', .012), 'matte', x, y - .025, z); w.add(box(lx, .02, lz, col if not dead else '#5d6468', .006), 'glow' if not dead else 'matte', x, y - .055, z)
def tyre(): return join(put(torus(.23, .095, '#1b1c1f', 26, 10), s=(1, 1, 1)), *[put(box(.03, .02, .17, '#101113', .004), .322 * math.cos(a), .322 * math.sin(a), 0, 0, 0, a + PI / 2) for a in [i / 22 * 2 * PI for i in range(22)]])
def crate(s, c, tape=True): g = [box(s, s * .8, s, c, .008)]; g += [put(box(s * 1.004, .002, s * .16, mul(c, 1.25), 0), 0, s * .4, 0), put(box(s * .16, s * .3, .003, mul(c, 1.25), 0), 0, s * .25, s * .5)] if tape else []; return put(join(*g), 0, s * .4, 0)
def paintcan(c): return join(put(lathe([(.075, 0), (.08, .004), (.08, .17), (.084, .175), (.084, .185), (.07, .185)], ST, 20), 0, 0, 0), put(cyl(.0815, .0815, .1, c, 20), 0, .085, 0), put(torus(.079, .0025, DK, 20, 5, PI), 0, .15, 0, .5, 0, 0), *[put(slab([(-.012, .0), (.012, .0), (.008, -.07), (-.006, -.09)], .004, c, .001, 1), 0, .182, .081)])
def bucket(c): return join(lathe([(.1, 0), (.105, .003), (.14, .27), (.147, .275), (.147, .29), (.135, .29), (.1, .02)], c, 22), put(torus(.14, .004, ST, 22, 5, PI), 0, .285, 0, -1.15, 0, 0))
def cone_(): return join(put(box(.32, .025, .32, '#22252a', .01), 0, .0125, 0), put(cyl(.115, .025, .44, '#ff6a1f', 20), 0, .245, 0), put(cyl(.083, .063, .09, '#f4f2ea', 20), 0, .27, 0, s=(1.03, 1, 1.03)))
def duck():
    b = remesh(meta([(0, .2, .02, .24), (0, .2, -.16, .16), (0, .3, .22, .12), (0, .46, -.17, .15)], .035), 0, 2, .7); return join(paint(sharpen(b, 85), '#ffc91a'), put(ball(1, '#ff7a1c', 2), 0, .45, -.34, .1, 0, 0, (.075, .028, .075)), *[put(ball(.026, '#17120f', 2), s * .078, .52, -.27) for s in (-1, 1)], *[put(ball(.009, '#ffffff', 1), s * .078 + .006, .532, -.292) for s in (-1, 1)], *[put(ball(1, '#f2b80c', 2), s * .22, .24, .06, .2, 0, s * .25, (.045, .1, .15)) for s in (-1, 1)])

def pool():
    # an abandoned swim hall: the basin is what you clean, the hall around it is there to climb on and feel lost in
    W, D, H = 6, 4.4, 1.35; w = World([0, 0, 1.1], [-6.6, -5.9, 6.6, 5.9], 4.2, fog=['#6f99a8', .028])
    AQ = ['#5fb9c4', '#56aeba', '#6cc4cc', '#4fa5b3', '#7accd1']; t = grid_style(.15, .15, AQ, '#cfdedd', .009, .08, tilt=.012); m = (.75, .42, .3)
    w.panel('Pool floor', W, D, (0, 0, 0), U, NZ, grid_style(.2, .2, AQ, '#cfdedd', .01, .08, div=.11), (.8, .42, .4), 3, 2, .45, floor=True)
    for z, n in ((-D / 2, PZ), (D / 2, NZ)): w.panel('Pool wall', W, H, (0, H / 2, z), n, U, t, m, 3, 1, .45)
    for x, n in ((-W / 2, PX), (W / 2, NX)): w.panel('Pool wall', D, H, (x, H / 2, 0), n, U, t, m, 2, 1, .45)
    white = grid_style(.1, .1, ['#e8e6dc', '#dedccf', '#f0eee6'], '#9fb0b0', .007, .05)
    for h, d in ((.45, 1.2), (.9, .6)): w.cuboid('Pool steps', 1.4, .45, d, W / 2 - .7, h - .45, -D / 2 + d / 2, white, 'flt', gloss=.4, mixv=(.8, .45, .25))
    # coping stones round the rim
    x = -W / 2 - .1
    def cop(a, b, sx, sz):
        L = (V(b) - V(a)).length; n = round(L / .42)
        for i in range(n): p = V(a).lerp(V(b), (i + .5) / n); w.add(box(L / n - .008 if sx else .34, .075, L / n - .008 if sz else .34, mix('#e9e5d8', '#c9c3b2', rnd.random()), .025, 3), 'matte', p.x, H + .018, p.z, 0, 0, 0)
    for z in (-D / 2 - .15, D / 2 + .15): cop((-W / 2 - .32, 0, z), (W / 2 + .32, 0, z), 1, 0)
    for x in (-W / 2 - .15, W / 2 + .15): cop((x, 0, -D / 2), (x, 0, D / 2), 0, 1)
    # hall: deck, walls, pillars, ceiling. Scenery, so it goes in the bag
    deck = grid_style(.45, .45, ['#8fae9c', '#86a694', '#9bb8a6', '#7c9c8b'], '#33403c', .012, .08); HX, HZ, HC = 7, 6.3, 4.4
    def bagpanel(Wd, Ht, pos, n, u, style, seed=0):
        z = V(n); y = V(u); xx = y.cross(z); bm = style(Wd, Ht, 0, 0, Wd, Ht, random.Random(seed)); m4 = M.Identity(4); m4.col[0][:3], m4.col[1][:3], m4.col[2][:3], m4.col[3][:3] = xx, y, z, pos; bm.transform(m4); w.bag.d.setdefault('gloss', []).append(bm)
    w.bagpanel = bagpanel
    for a, b, cx, cz in ((HX * 2, HZ - D / 2 - .3, 0, -(HZ + D / 2 + .3) / 2), (HX * 2, HZ - D / 2 - .3, 0, (HZ + D / 2 + .3) / 2), (HX - W / 2 - .3, D + .6, -(HX + W / 2 + .3) / 2, 0), (HX - W / 2 - .3, D + .6, (HX + W / 2 + .3) / 2, 0)): bagpanel(a, b, (cx, H, cz), U, NZ, deck)
    wallt = grid_style(.35, .35, ['#c4d3d2', '#b9cac9', '#cfdcda', '#aebfbf'], '#6f8280', .01, .07, pick=lambda i, j, r: '#3f7f8c' if j in (3, 4) else r.choice(['#c4d3d2', '#b9cac9', '#cfdcda', '#c4d3d2', '#a8b8b6']))
    hh = HC - H
    for z, n in ((-HZ, PZ), (HZ, NZ)): bagpanel(HX * 2, hh, (0, H + hh / 2, z), n, U, wallt)
    for x, n in ((-HX, PX), (HX, NX)): bagpanel(HZ * 2, hh, (x, H + hh / 2, 0), n, U, wallt)
    con = field('#8b9493', .5, .12); bagpanel(HX * 2, HZ * 2, (0, HC, 0), DN, PZ, con)
    for x in (-4.4, 0, 4.4): w.add(box(.35, .3, HZ * 2, '#7d8685', .03), 'matte', x, HC - .12, 0)
    for x in (-4.7, 4.7):
        for z in (-3.9, 3.9): # tiled pillars
            n = 20; pb = grid_style(2 * PI * .43 / n, .17, None, '#5d6e6d', .008, .07, gap=.003, tilt=0, pick=lambda i, j, r: '#3f7f8c' if j in (1, 2) else r.choice(['#b7c9c9', '#c6d6d5', '#dbe6e4']))(2 * PI * .43, hh, 0, 0, 2 * PI * .43, hh, rnd)
            for v in pb.verts: aa, rr_ = v.co.x / .43, .43 + v.co.z; v.co = V((x + rr_ * math.sin(aa), v.co.y + H + hh / 2, z + rr_ * math.cos(aa)))
            pb.normal_update(); w.add(cyl(.412, .412, hh, '#5d6e6d', 20, 0, False), 'matte', x, H + hh / 2, z); w.bag.d.setdefault('gloss', []).append(pb)
            w.solid(x - .4, H, z - .4, x + .4, HC, z + .4)
    # skylights and lamps
    for x in (-2.2, 2.2):
        w.add(box(2.6, .1, 1.5, '#dfe6e4', .02), 'matte', x, HC - .03, 0)
        for i in range(3): w.add(box(.78, .02, 1.36, '#f0fbff', .004), 'glow', x - .84 + i * .84, HC - .085, 0)
        w.light((x, HC - .2, 0), '#cfeaff', 5.2, .6)
    for z in (-4.6, 4.6): strip_light(w, 0, HC - .02, z, 1.5, .22, '#d8f0ff'); w.light((0, HC - .2, z), '#c4e4ff', 1.5, .4)
    w.light((-6.6, 3.1, 5.2), '#ff8a4a', 1.0, .1); w.add(join(box(.3, .16, .1, '#2a2d30', .02), put(box(.26, .11, .02, '#ff7a3a', .004), 0, 0, 0)), 'glow', -6.9, 3.2, 5.2, 0, PI / 2, 0)
    # ladder, board, chair, floats, lockers, benches, pipes
    for z in (.95, 1.45): w.add(tube(smooth_path([(-W / 2 + .14, .25, z), (-W / 2 + .14, H + .75, z), (-W / 2 - .42, H + .75, z), (-W / 2 - .42, H + .02, z)], .17), .023, ST, 10), 'metal'); w.add(cyl(.05, .05, .02, ST, 16), 'metal', -W / 2 - .42, H + .02, z)
    for y in (.4, .7, 1.0, 1.28): w.add(box(.1, .03, .5, ST, .008), 'metal', -W / 2 + .14, y, 1.2)
    w.add(join(put(box(2.3, .06, .48, '#dfe5e2', .015, 3), -.35, .52, 0), put(box(2.2, .004, .4, '#4f97a5', 0), -.33, .552, 0), *[put(box(.34, .48, .07, '#3f7f8c', .015), -1.0, .24, s * .17) for s in (-1, 1)], rod((-.45, .46, -.24), (-.45, .46, .24), .035, ST)), 'gloss', -W / 2 - .0, H, -.9); w.solid(-W / 2 - 1.4, H, -1.15, -W / 2 - .5, H + .5, -.65)
    ch = [rod((sx * .42, 0, sz * .45), (sx * .3, 1.75, sz * .25), .028, '#e6e2d6', 10) for sx in (-1, 1) for sz in (-1, 1)] + [rod((-.4 + .02 * i, .3 + i * .36, .41 - .046 * i), (.4 - .02 * i, .3 + i * .36, .41 - .046 * i), .02, '#e6e2d6') for i in range(4)] + [put(box(.66, .05, .56, '#c23a2e', .015), 0, 1.76, 0), put(box(.66, .6, .05, '#c23a2e', .015), 0, 2.06, -.27, -.15)]
    w.add(join(*ch), 'gloss', 5.6, H, -.2, 0, -PI / 2, 0); w.solid(5.2, H, -.6, 6.0, H + 1.75, .2)
    w.add(duck(), 'gloss', -1.6, H + .02, -3.2, 0, 2.5, 0, .95); w.solid(-1.85, H, -3.45, -1.35, H + .5, -2.95)
    ringf = torus(.36, .12, '#f0ece0', 32, 12); paint(ringf, None, lambda p, f: hexc('#d8392c') if int((math.atan2(p.y, p.x) + PI) / (PI / 4) + .01) % 2 else hexc('#f0ece0')); w.add(ringf, 'gloss', 1.9, H + .13, 3.3, PI / 2 - .05, 0, 0); w.add(paint(ball(.2, '#ffffff', 3), None, lambda p, f: hexc(['#e84a3a', '#f4f0e4', '#3b86d8', '#f4f0e4', '#f3c21f', '#f4f0e4'][int((math.atan2(p.x, p.z) + PI) / (2 * PI) * 5.999)])), 'gloss', 3.6, H + .2, -3.0, .5, .3, .2)
    for i in range(7): # lockers
        c = ['#4f8b96', '#477f8a', '#5a97a1'][i % 3]; z = -HZ + .27; xx = -1.9 + i * .52; op = i == 4; w.add(join(put(box(.5, 1.75, .46, mul(c, .75), .01), 0, .9, 0), *([put(box(.47, 1.68, .025, c, .008), 0, .9, .24)] if not op else [put(box(.47, 1.68, .025, c, .008), -.36, .9, .42, 0, -1.2, 0), put(box(.43, 1.6, .01, '#1a2224', 0), 0, .9, .232)]), *[put(box(.26, .012, .012, mul(c, .5), .002), 0 if not op else -.36, 1.5 - k * .05, .255 if not op else .44, 0, -1.2 if op else 0, 0) for k in range(4)], *([put(box(.02, .1, .025, ST, .004), .18, .9, .262)] if not op else [])), 'gloss', xx, H, z)
    w.solid(-2.2, H, -HZ, 1.5, H + 1.78, -HZ + .5)
    for x in (-3.2, 3.2): w.add(join(*[put(box(1.7, .04, .11, mix('#a8794a', '#8a6038', rnd.random()), .008), 0, .42, -.14 + i * .14) for i in range(3)], *[put(box(.05, .4, .36, DK, .01), sx * .65, .2, 0) for sx in (-1, 1)]), 'matte', x, H, HZ - .5); w.solid(x - .85, H, HZ - .7, x + .85, H + .44, HZ - .3)
    pipe(w, [(-HX + .16, HC - .5, -HZ + .2), (-HX + .16, HC - .5, HZ - .3), (-HX + .16, H, HZ - .3)], .085, '#6d7f7c'); pipe(w, [(HX - .16, HC - .75, HZ - .2), (HX - .16, HC - .75, -HZ + .3), (HX - .16, H, -HZ + .3)], .06, RU)
    w.add(bucket('#3b86d8'), 'gloss', -4.3, H, 2.4); w.add(cone_(), 'gloss', 3.9, H, 2.7, 0, .3, 0); w.add(cone_(), 'gloss', -4.2, H + .13, -2.4, PI / 2 - .3, .8, 0)
    sign = join(slab(rrect(.62, .5, .04), .02, '#f0ece0', .004), put(slab(rrect(.56, .12, .02), .004, '#c23a2e', .001), 0, .155, .012), *[put(box(.4 - .1 * (i % 2), .022, .004, '#40504f', 0), -.02 - .05 * (i % 2), .04 - i * .06, .012) for i in range(4)]); w.add(sign, 'gloss', 2.9, H + 1.6, -HZ + .03)
    # deck around the basin is solid, and so is the hall
    for b in ((-9, -2, -9, 9, H, -D / 2), (-9, -2, D / 2, 9, H, 9), (-9, -2, -D / 2, -W / 2, H, D / 2), (W / 2, -2, -D / 2, 9, H, D / 2)): w.solid(*b)
    w.finish(OUT, '#39505a', exposure=1.0)

def garage():
    W, D, H = 7, 6.4, 2.9; w = World([.9, 0, 2.0], [-W / 2, -D / 2, W / 2, D / 2], H, fog=['#1c2027', .03]); br = grid_style(.4, .16, ['#a9a49a', '#9d988f', '#b5b0a5', '#938d84', '#a39382'], '#6d6962', .014, .09, .5, gap=.006, tilt=.006)
    def crack(i, j, r): return r.choice(['#7f7f7d', '#777775', '#868684', '#73716f'])
    w.panel('Garage floor', W, D, (0, 0, 0), U, NZ, grid_style(.7, .64, None, '#3a3a3a', .012, .05, div=.17, pick=crack, tilt=.001), (.85, .5, .25), 3, 3, .4, floor=True)
    m = (.7, .4, .16)
    w.panel('Back wall', W, H, (0, H / 2, -D / 2), PZ, U, br, m, 3, 1, .1)
    for s, n in ((-1, PX), (1, NX)): w.panel('Side wall', D, H, (s * W / 2, H / 2, 0), n, U, br, m, 3, 1, .1)
    roll = field('#9aa2a6', .2, .04, zf=lambda x, y, W_, H_: .022 * math.sin(y * 2 * PI / .16) - .01 if .0 else 0)
    def rollstyle(w_, h_, X, Y, W_, H_, r): # curved slats
        q = Quads(); n = round(H_ / .145); k = 5; nx = 5
        for i in range(n):
            y0 = i * H_ / n - H_ / 2; hh = H_ / n; c = mul('#9aa3a7', .94 + .12 * random.Random(i).random())
            for a in range(k):
                f = lambda t: (y0 + hh * t, .02 * math.sin(PI * min(1, t / .88)) - .018 if t < .88 else -.018); (ya, za), (yb, zb) = f(a / k), f((a + 1) / k)
                for xx in range(nx): xa, xb = -w_ / 2 + w_ * xx / nx, -w_ / 2 + w_ * (xx + 1) / nx; q.quad((xa, ya, za), (xb, ya, za), (xb, yb, zb), (xa, yb, zb), c)
        bm = q.bm(); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); return sharpen(bm, 50)
    w.panel('Roller door', W - 1.4, H - .35, (0, (H - .35) / 2, D / 2), NZ, U, rollstyle, (.7, .45, .2), 3, 1, .35)
    for s in (-1, 1): w.add(box(.7, H, .12, '#6b6760', .02), 'matte', s * (W / 2 - .35), H / 2, D / 2 + .02); w.add(box(.1, H - .35, .09, '#50565a', .01), 'metal', s * (W / 2 - .72), (H - .35) / 2, D / 2 - .03)
    w.add(box(W, .35, .3, '#6b6760', .02), 'matte', 0, H - .17, D / 2 - .06); w.add(put(cyl(.16, .16, W - 1.3, '#7d868a', 20), rz=PI / 2), 'metal', 0, H - .36, D / 2 - .2)
    haz = [put(slab([(-.09, -.06), (.03, -.06), (.09, .06), (-.03, .06)], .006, '#e0b020' if i % 2 == 0 else '#16171a', 0), -2.7 + i * .12, 0, 0) for i in range(46)]; w.add(join(*haz), 'matte', 0, H - .17, D / 2 - .214)
    # ceiling, beams, lights
    cs = field('#5f5d59', .45, .1)(W, D, 0, 0, W, D, rnd); put(cs, 0, H, 0, PI / 2); w.bag.d.setdefault('matte', []).append(cs)
    for z in (-2.1, 0, 2.1): w.add(join(box(W, .03, .2, '#4a4e52', .004), put(box(W, .22, .03, '#4a4e52', .004), 0, .11, 0), put(box(W, .03, .2, '#4a4e52', .004), 0, .22, 0)), 'metal', 0, H - .24, z)
    for x, z, dead in ((-1.5, -.95, 0), (1.6, 1.0, 0), (1.9, -1.4, 1), (-1.7, 1.35, 0)):
        strip_light(w, x, H - .06, z, .24, 1.35, '#f2f6ff', dead)
        if not dead: w.light((x, H - .22, z), '#e6eeff', 3.1, .45)
    w.light((W / 2 - .35, 2.25, -2.75), '#ff2a14', 2.8, .08); w.add(join(cyl(.075, .07, .05, '#2a2d30', 16), put(ball(.06, '#ff3a1c', 2, (1, 1.1, 1)), 0, .05, 0)), 'glow', W / 2 - .13, 2.25, -2.75, 0, 0, PI / 2)
    pipe(w, [(-W / 2 + .15, 0, -D / 2 + .25), (-W / 2 + .15, H - .45, -D / 2 + .25), (W / 2 - .2, H - .45, -D / 2 + .15)], .075, RU); pipe(w, [(-W / 2 + .12, H - .62, -D / 2 + .5), (-W / 2 + .12, H - .62, D / 2 - .3), (-W / 2 + .12, 1.5, D / 2 - .3)], .045, '#7b6b34')
    # the van: rounded panels, real window recesses, all of it cleanable
    vx, vz, L, VW, y0, hh = -.6, -1.05, 3.7, 1.72, .4, 1.55; CR, ORG, GL = '#e9e0c8', '#d8692a', '#22343c'
    def curve(t, half, r): s = abs(t) * (half - r + r * PI / 4); sg = 1 if t >= 0 else -1; return (sg * s, 0) if s < half - r else (sg * (half - r + r * math.sin((s - half + r) / r)), r * (1 - math.cos((s - half + r) / r)))
    def body(kind):
        def go(w_, h_, X, Y, W_, H_, r):
            nx, ny = int(w_ / .085), int(h_ / .085); bm = bmesh.new(); R = .17; vs = []
            for j in range(ny + 1):
                row = []
                for i in range(nx + 1):
                    x, dx = curve(i / nx * 2 - 1, w_ / 2, R); ty = j / ny * 2 - 1
                    if kind == 'top': y, dy = curve(ty, h_ / 2, R)
                    else: y, dy = curve(ty, h_ / 2, R) if ty > 0 else (ty * h_ / 2, 0)
                    row.append(bm.verts.new((x, y, -dx - dy)))
                vs.append(row)
            for j in range(ny):
                for i in range(nx): bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            sharpen(bm, 60); paint(bm, CR, lambda p, f: hexc(CR) if kind == 'top' or f.calc_center_median().y > -.02 else hexc('#f3ead4') if f.calc_center_median().y > -.1 else hexc(ORG)); ex = []
            def win(x, y, ww, wh): ex.extend([put(slab(rrect(ww + .06, wh + .06, .07), .03, '#aeb6b8', .008), x, y, .002), put(slab(rrect(ww, wh, .05), .012, GL, .003), x, y, .014), put(slab([(-ww * .3, -wh * .4), (-ww * .12, -wh * .4), (ww * .12, wh * .4), (-ww * .06, wh * .4)], .002, '#3a5560', 0), x, y, .021)])
            if kind == 'side':
                for x, ww in ((-1.38, .62), (-.5, .82), (.46, .82), (1.36, .66)): win(x, .36, ww, .42)
                for x in (-.96, -.02, .93): ex.append(put(box(.012, 1.2, .012, '#7a3b17', .003), x, -.1, .0))
                ex += [put(box(.13, .022, .03, '#c9d0d3', .006), -.76, -.2, .02), put(box(.13, .022, .03, '#c9d0d3', .006), .2, -.2, .02), put(box(3.3, .03, .024, '#c9d0d3', .008), 0, -.06, .006)]
            elif kind == 'front':
                win(-.36, .36, .62, .44); win(.36, .36, .62, .44); ex += [put(cyl(.125, .125, .04, '#c9d0d3', 24, .012), s * .56, -.27, .01, PI / 2) for s in (-1, 1)] + [put(ball(1, '#fff0c4', 2), s * .56, -.27, .025, 0, 0, 0, (.1, .1, .035)) for s in (-1, 1)] + [put(torus(.17, .017, '#c9d0d3', 26, 7), 0, -.2, .01), put(ball(1, '#f3ead4', 2), 0, -.2, .008, 0, 0, 0, (.15, .15, .02))]
            elif kind == 'back': win(0, .36, 1.05, .4); ex += [put(slab(rrect(.09, .22, .02), .025, c, .005), s * .68, -.2 - .0, .012) for s in (-1, 1) for c in ('#c22a1e',)] + [put(slab(rrect(.46, .13, .01), .012, '#e8e4d6', .002), 0, -.34, .01), put(box(.2, .03, .03, '#c9d0d3', .006), 0, -.12, .02)]
            elif kind == 'top': ex += [put(box(.03, 1.3, .03, '#aeb6b8', .008), -1.2 + i * .8, 0, .035) for i in range(4)] + [put(box(2.9, .035, .03, '#aeb6b8', .008), 0, s * .62, .06) for s in (-1, 1)]
            return join(bm, *ex)
        return go
    vm = (.85, .5, .3)
    w.cuboid('Van', L, hh, VW, vx, y0, vz, None, 'fblrt', True, dict(f=body('side'), b=body('side'), l=body('front'), r=body('back'), t=body('top')), mixv=vm, gloss=.75)
    w.add(box(L - .3, .24, VW - .2, '#15171a', .02), 'matte', vx, .36, vz)
    for s in (-1, 1): w.add(put(box(.12, .14, VW + .02, '#b4bbbd', .04, 3)), 'metal', vx + s * (L / 2 + .02), .45, vz)
    for x in (-1.15, 1.15):
        for s in (-1, 1): w.add(tyre(), 'matte', vx + x, .325, vz + s * (VW / 2 - .1), 0, 0, 0); w.add(join(cyl(.17, .17, .05, '#c9d0d3', 24, .012), put(cyl(.06, .05, .04, '#e4e8ea', 16, .008), 0, .035, 0), *[put(cyl(.012, .012, .02, '#6d7478', 6), .1 * math.cos(a), .03, .1 * math.sin(a)) for a in [i * PI / 2.5 for i in range(5)]]), 'metal', vx + x, .325, vz + s * (VW / 2 - .02), s * PI / 2); w.add(torus(.36, .03, '#15171a', 28, 6, PI), 'matte', vx + x, .36, vz + s * (VW / 2 + .004))
    # workbench
    wood = grid_style(2.4, .13, ['#7d5836', '#8a633f', '#6f4c2d', '#94704a'], '#2b1c10', .006, .1, div=.25, tilt=.004); red = grid_style(.76, .285, ['#a32a22', '#9a271f', '#aa3027'], '#3a0f0c', .012, .04, div=.2, gap=.008)
    X = W / 2 - .33; w.panel('Workbench', 2.4, .66, (X, .94, .7), U, NX, wood, (.9, .6, .3), 2, 1, .2); w.panel('Tool drawers', 2.28, .86, (X - .29, .43, .7), NX, U, red, (.8, .42, .25), 2, 1, .5)
    for z, n in ((-.44, NZ), (1.84, PZ)): w.panel('Tool drawers', .6, .86, (X, .43, z), n, U, grid_style(.6, .86, ['#a32a22'], '#3a0f0c', .012, .04, div=.2), (.8, .42, .25), 1, 1, .5)
    w.add(box(.68, .055, 2.42, '#6f4c2d', .01), 'matte', X, .905, .7); w.solid(X - .33, 0, -.5, W / 2, .94, 1.9)
    for i in range(3):
        for j in range(3): w.add(join(rod((0, 0, -.13), (0, 0, .13), .011, ST), *[rod((0, 0, s * .11), (.035, 0, s * .11), .008, ST) for s in (-1, 1)]), 'metal', X - .335, .72 - j * .285, -.06 + i * .76)
    w.add(join(put(box(.12, .05, .2, '#3f6b88', .012), 0, .03, 0), put(box(.1, .12, .06, '#3f6b88', .012), 0, .11, -.05), put(box(.1, .1, .05, '#4b7a99', .01), 0, .12, .045), rod((0, .1, .04), (0, .1, .16), .011, ST), rod((-.08, .1, .155), (.08, .1, .155), .007, ST)), 'metal', X - .12, .94, 1.65, 0, PI / 2, 0)
    peg = join(box(.02, .75, 1.9, '#77654c', .004), *[put(cyl(.006, .006, .004, '#2f261b', 6), -.011, -.3 + j * .1, -.88 + i * .1, 0, 0, PI / 2) for i in range(18) for j in range(7)]); w.add(peg, 'matte', W / 2 - .03, 1.68, .7)
    TY = '#d8a51c'
    for i, z in enumerate((.0, .22, .44, .66, .9, 1.14, 1.38)):
        g = [rod((0, -.16, 0), (0, .02, 0), .01 if i < 4 else .013, ST), put(cyl(.02, .017, .11, [TY, '#c23a2e', '#2f73b8', TY, '#2f8a55', '#c23a2e', DK][i], 10, .005), 0, .07, 0)]
        if i == 4: g = [rod((0, -.17, 0), (0, .1, 0), .014, '#8a5a32'), put(box(.04, .05, .14, '#4b5258', .008), 0, .12, 0)]
        if i == 6: g = [put(slab([(-.03, -.2), (.03, -.2), (.06, .1), (-.05, .08)], .006, ST, .001), 0, 0, 0, 0, PI / 2, 0), put(box(.03, .1, .13, '#8a5a32', .01), 0, .13, 0)]
        w.add(join(*g), 'metal', W / 2 - .07, 1.72, z)
    # shelves of junk, fridge, tyres, barrels
    sx, sz = -1.9, D / 2 - .42
    fr = grid_style(.75, .5, None, '#2f5a54', .02, .02, div=.2, gap=.003, tilt=0, pick=lambda i, j, r: '#7fb3a8'); FX, FZ = -W / 2 + .33, 1.35
    w.cuboid('Old fridge', .62, 1.45, .76, FX, 0.04, FZ, field('#7fb3a8', .15, .03), 'fbrt', True, dict(r=lambda *a: join(field('#7fb3a8', .15, .03)(*a), put(box(.7, .012, .012, '#3f6b63', .003), 0, .28, .004), put(box(.028, .3, .05, '#d5dbdd', .012), .28, .02, .03), put(box(.028, .16, .05, '#d5dbdd', .012), .28, .48, .03), put(box(.16, .035, .012, '#d5dbdd', .005), -.2, .55, .006))), mixv=(.8, .5, .4), gloss=.7)
    for i in range(4): w.add(tyre(), 'matte', -W / 2 + .5, .1 + i * .19, 2.62, PI / 2, 0, rnd.random())
    w.solid(-W / 2, 0, 2.25, -W / 2 + .85, .82, D / 2); w.add(tyre(), 'matte', -W / 2 + .95, .33, 2.95, -.25, .2, 0)
    def barrel(c): return join(lathe([(.27, 0), (.28, .01), (.28, .26), (.295, .28), (.28, .3), (.28, .57), (.295, .59), (.28, .61), (.28, .86), (.27, .87), (.27, .855), (.02, .855)], c, 26), put(cyl(.04, .04, .02, DK, 12), .13, .865, 0))
    w.add(barrel('#2f5d8a'), 'gloss', 2.0, 0, -2.75); w.add(barrel('#8a3a22'), 'gloss', 2.65, 0, -2.6); w.solid(1.72, 0, -3.1, 2.95, .87, -2.3)
    for x in (.0, 1.35): w.add(box(.05, 1.9, .05, '#5a6166', .006), 'metal', -3.2 + .0 + x * .0 - .0 + (.0 if x == 0 else .0), .95, -2.95 + x * .0)
    w.add(cone_(), 'gloss', 1.6, 0, -.3, 0, .4, 0); w.add(crate(.42, '#a57c4c'), 'matte', 2.95, 0, 2.75, 0, .2, 0); w.add(crate(.34, '#93703f'), 'matte', 2.92, .34, 2.75, 0, -.25, 0); w.solid(2.7, 0, 2.5, 3.2, .62, 3.0)
    for i, c in enumerate(('#2f73b8', '#d8a51c', '#c23a2e')): w.add(paintcan(c), 'gloss', X + .05, .94, -.32 + i * .2)
    w.add(join(put(box(.42, .2, .2, '#b52d23', .015), 0, .1, 0), put(box(.4, .05, .18, '#8f2119', .015), 0, .22, 0), rod((-.1, .3, 0), (.1, .3, 0), .012, ST), rod((-.1, .24, 0), (-.1, .3, 0), .008, ST), rod((.1, .24, 0), (.1, .3, 0), .008, ST)), 'gloss', X, .94, .62, 0, 1.2, 0)
    w.finish(OUT, '#262a33', exposure=1.0)

def diner():
    W, D, H = 7, 6, 2.8; w = World([-.2, 0, 1.6], [-W / 2, -D / 2, W / 2, D / 2], H, fog=['#1d1a26', .025]); m = (.6, .42, .2)
    ck = grid_style(.35, .35, None, '#2a2826', .009, .06, div=.18, tilt=.004, pick=lambda i, j, r: '#d9d3c3' if (i + j) % 2 else '#26282c'); w.panel('Checker floor', W, D, (0, 0, 0), U, NZ, ck, (.8, .45, .35), 3, 3, .6, floor=True)
    sub = grid_style(.24, .12, ['#dcd6c6', '#d2ccbb', '#e4dfd1'], '#7d786c', .01, .05, .5, gap=.003, pick=lambda i, j, r: '#8f2b26' if j in (12, 13) else r.choice(['#dcd6c6', '#d2ccbb', '#e4dfd1'])); w.panel('Kitchen wall', W, H, (0, H / 2, -D / 2), PZ, U, sub, m, 3, 1, .5)
    def wains(low, hi): # panelled lower half, painted upper half
        return lambda w_, h_, X, Y, W_, H_, r: join(field(None, .1, .03, colf=lambda x, y, a, b: low if y < 1.0 else hi)(w_, h_, X, Y, W_, H_, r), *[put(slab(rrect(.42, .66, .03), .016, mul(low, 1.08), .008), x, -h_ / 2 + .5, .006) for x in [-w_ / 2 + w_ * (i + .5) / 4 for i in range(4)]], put(box(w_, .05, .045, '#d5cdb8', .012), 0, -h_ / 2 + 1.0, .012), put(box(w_, .12, .035, '#3a2620', .01), 0, -h_ / 2 + .06, .01))
    w.panel('Teal wall', D, H, (W / 2, H / 2, 0), NX, U, wains('#2f6f6c', '#7fa9a0'), m, 3, 1, .25); w.panel('Front wall', W, H, (0, H / 2, D / 2), NZ, U, wains('#7f2a26', '#cdbf9f'), m, 3, 1, .25)
    # window wall
    w.panel('Window wall', D, .85, (-W / 2, .425, 0), PX, U, grid_style(.4, .85, ['#8a2b26', '#822722'], '#3f1210', .016, .04, div=.2, gap=.004, tilt=0), m, 2, 1, .4)
    for z in (-1.95, 0, 1.95): w.panel('Window', 1.86, 1.5, (-W / 2 - .02, 1.6, z), PX, U, field('#10192b', .3, .02), (.8, .5, .25), gloss=1.0)
    w.add(box(.1, .45, D, '#7fa9a0', .01), 'matte', -W / 2 - .0, H - .22, 0); w.add(box(.2, .05, D, '#d5cdb8', .015), 'gloss', -W / 2 + .05, .87, 0)
    for z in (-2.94, -.98, .98, 2.94): w.add(box(.12, 1.55, .1, '#b4bbbd', .02), 'metal', -W / 2, 1.6, z)
    w.add(box(.1, .06, D, '#b4bbbd', .015), 'metal', -W / 2, 2.36, 0)
    cs = grid_style(.6, .6, ['#8f8a7c', '#87826f', '#979283'], '#4a463c', .008, .06, gap=.012)(W, D, 0, 0, W, D, rnd); put(cs, 0, H, 0, PI / 2); w.bag.d.setdefault('matte', []).append(cs)
    # counter
    cf = lambda w_, h_, X, Y, W_, H_, r: join(field('#9c2822', .15, .05)(w_, h_, X, Y, W_, H_, r), *[put(box(.026, h_ - .16, .018, '#b4bbbd', .008), -w_ / 2 + (i + .5) * .15, -.02, .002) for i in range(int(w_ / .15))])
    w.cuboid('Counter', 3.6, .96, .6, 1.1, 0, -1.7, cf, 'flbr', mixv=(.7, .45, .3), gloss=.6, nx=1); marble = grid_style(.78, .82, ['#cfcabd', '#c6c1b4', '#d8d4c8'], '#5f5a50', .01, .03, div=.14, gap=.002, tilt=0)
    w.panel('Counter top', 3.9, .82, (1.1, 1.035, -1.7), U, NZ, marble, (.9, .6, .4), 2, 1, .8); w.add(box(3.9, .055, .82, '#a8b0b2', .02, 3), 'metal', 1.1, 1.0, -1.7); w.solid(-.85, 0, -2.11, 3.05, 1.035, -1.29)
    stool = lambda: join(lathe([(.17, 0), (.185, .012), (.16, .03), (.05, .05), (.034, .08), (.03, .58), (.06, .6), (.19, .615), (.2, .63), (.2, .66), (.185, .67)], '#b9c0c2', 26), put(torus(.115, .011, '#b9c0c2', 26, 7), 0, .22, 0, PI / 2), *[rod((0, .22, 0), (.115 * math.cos(a), .22, .115 * math.sin(a)), .008, '#b9c0c2') for a in (0, 2.09, 4.19)])
    for i in range(4): x = -.25 + i * .9; w.add(stool(), 'metal', x, 0, -.9); w.add(lathe([(.18, .66), (.197, .685), (.2, .71), (.18, .74), (.1, .752), (.001, .755)], '#a82a24', 26), 'gloss', x, 0, -.9); w.solid(x - .18, 0, -1.08, x + .18, .75, -.72)
    # booth
    def vin(w_, h_, X, Y, W_, H_, r): return field('#a82a24', .045, .03, zf=lambda x, y, a, b: .028 * abs(math.sin(PI * x / .225)) ** .6 - .02 + (.016 if y > h_ - .03 or y < .03 else 0))(w_, h_, X, Y, W_, H_, r)
    bm_ = (.75, .5, .35); BX, BZ = -W / 2 + .72, .55
    for s in (-1, 1):
        w.cuboid('Booth', 1.36, .46, .52, BX, 0, BZ + s * .95, vin, 'frt' if s < 0 else 'brt', mixv=bm_, gloss=.55); w.cuboid('Booth', 1.36, 1.12, .15, BX, 0, BZ + s * 1.285, vin, 'fbr', mixv=bm_, gloss=.55); w.add(box(1.4, .05, .19, '#b4bbbd', .02), 'metal', BX, 1.13, BZ + s * 1.285)
    w.panel('Booth table', 1.24, .74, (BX - .04, .785, BZ), U, NZ, field('#d9d2bd', .12, .03), (.9, .65, .4), gloss=.8); w.add(box(1.26, .05, .76, '#b4bbbd', .02, 3), 'metal', BX - .04, .758, BZ); w.add(lathe([(.24, 0), (.25, .012), (.06, .05), (.045, .1), (.045, .7), (.12, .735)], '#b9c0c2', 22), 'metal', BX, 0, BZ); w.solid(BX - .66, .7, BZ - .37, BX + .58, .785, BZ + .37)
    bottle = lambda c: join(lathe([(.028, 0), (.031, .006), (.031, .1), (.02, .135), (.012, .15), (.012, .165)], c, 16), put(cyl(.012, .004, .04, '#e9e4d6', 12), 0, .185, 0))
    for x, z, y in ((BX - .5, BZ, .79), (.0, -1.75, 1.04), (2.2, -1.75, 1.04)): w.add(bottle('#b3261c'), 'gloss', x, y, z - .05); w.add(bottle('#e0a81c'), 'gloss', x, y, z + .04); w.add(join(box(.11, .12, .08, '#aab2b4', .01), put(box(.085, .13, .05, '#efeadd', .004), 0, .01, 0)), 'metal', x + .12, y + .06, z)
    # back counter: coffee machine, shelves, cups, order bell, stove hood
    w.add(join(put(box(2.6, .9, .5, '#8e9698', .015), 0, .45, 0), *[put(box(.62, .7, .02, '#a2aaac', .008), -.97 + i * .65, .45, .255) for i in range(4)], *[put(box(.2, .02, .03, '#dfe4e5', .006), -.97 + i * .65, .74, .27) for i in range(4)]), 'metal', 1.1, 0, -2.72); w.solid(-.2, 0, -3, 2.4, .9, -2.46)
    w.add(join(put(box(.42, .5, .34, '#adb5b7', .03, 3), 0, .25, 0), put(box(.36, .16, .02, '#1b1e21', .005), 0, .36, .172), put(box(.36, .02, .2, '#33383b', .004), 0, .03, .2), *[put(cyl(.016, .012, .05, DK, 10), s * .09, .24, .2) for s in (-1, 1)], *[put(ball(.012, c, 1), -.12 + i * .06, .37, .185) for i, c in enumerate(('#ff5a3c', '#5ae07a', '#ffd21f'))]), 'metal', .35, .9, -2.72)
    mug = lambda c: join(lathe([(.026, 0), (.034, .004), (.036, .075), (.031, .075), (.029, .012), (.001, .012)], c, 16), put(torus(.022, .0055, c, 12, 6), .044, .04, 0))
    for y in (1.62, 1.98):
        w.add(box(2.2, .035, .24, '#8a6038', .008), 'matte', 1.35, y, -2.87); [w.add(box(.03, .14, .2, '#3a3d40', .005), 'metal', 1.35 + s * .85, y - .08, -2.88) for s in (-1, 1)]
        for i in range(9): w.add(mug(rnd.choice(['#e9e4d6', '#d8d1bd', '#c23a2e', '#3f7f8c'])), 'gloss', .42 + i * .225, y + .018, -2.86 + rnd.uniform(-.02, .02), 0, rnd.random() * 6, 0) if rnd.random() < .85 else None
    # jukebox
    jx, jz = W / 2 - .4, 1.9; jf = lambda *a: join(field('#5c3216', .14, .06)(*a), put(slab(rrect(.6, .4, .04), .02, '#b9863a', .006), 0, .16, .004), *[put(box(.022, .34, .012, '#5c3216', .004), -.24 + i * .06, .16, .016) for i in range(9)], *[put(cyl(.018, .018, .014, '#efe6cc', 12, .003), -.21 + i * .07, -.14, .008, PI / 2) for i in range(7)], put(slab(rrect(.5, .16, .02), .02, '#3a2010', .005), 0, -.32, .002))
    w.cuboid('Jukebox', .6, 1.05, .82, jx, 0, jz, field('#5c3216', .14, .06), 'flb', True, dict(l=jf), mixv=(.8, .5, .3), gloss=.6); arch = [(.41 * math.cos(a), .41 * math.sin(a)) for a in [i / 20 * PI for i in range(21)]]; w.add(slab(arch, .6, '#5c3216', .02, 3), 'gloss', jx, 1.05, jz, 0, -PI / 2, 0); w.solid(jx - .3, 1.05, jz - .3, W / 2, 1.42, jz + .3)
    for R, c in ((.36, '#ff5a2c'), (.3, '#ffc03c'), (.24, '#36c6ff')): w.add(torus(R, .016, c, 30, 7, PI), 'glow', jx - .31, 1.05, jz, 0, -PI / 2, 0)
    w.light((jx - .7, 1.2, jz), '#ff8a4a', .9, .1)
    # pendants, neon, night outside
    for x in (-.2, 1.1, 2.4):
        w.add(rod((0, 0, 0), (0, .62, 0), .007, DK), 'matte', x, H - .62, -1.55); w.add(lathe([(.21, 0), (.215, .006), (.12, .11), (.045, .16), (.03, .2), (.02, .2), (.035, .155), (.11, .1), (.2, .0)], '#8f2620', 26), 'gloss', x, H - .82, -1.55); w.add(ball(.055, '#ffe6b8', 2), 'glow', x, H - .78, -1.55); w.light((x, H - .86, -1.5), '#ffca82', 2.0, .1)
    w.add(rod((0, 0, 0), (0, .5, 0), .007, DK), 'matte', BX, H - .5, BZ); w.add(lathe([(.21, 0), (.215, .006), (.12, .11), (.045, .16), (.03, .2), (.02, .2), (.035, .155), (.11, .1), (.2, .0)], '#2f6f6c', 26), 'gloss', BX, H - .7, BZ); w.add(ball(.055, '#ffe6b8', 2), 'glow', BX, H - .66, BZ); w.light((BX + .05, H - .74, BZ), '#ffca82', 2.0, .1)
    strip_light(w, 1.6, H - .01, 1.5, 1.2, .3, '#ffe9cf'); w.light((1.6, H - .2, 1.5), '#ffe0b8', 1.7, .4)
    nx, ny, nz = -1.75, 2.0, -D / 2 + .06; a = [i / 24 * PI for i in range(25)] # a burger in neon tube
    for pts, c, cl in (([(.36 * math.cos(t), .05 + .26 * math.sin(t), 0) for t in a] + [(-.36, .02, 0), (.36, .02, 0)], '#ffb03c', True), ([(-.38 + i * .038, -.05 + .025 * math.sin(i * 1.55), 0) for i in range(21)], '#4dff7a', False), ([(-.36, -.11, 0), (.36, -.11, 0)], '#ff4a4a', False), ([(-.34, -.17, 0), (.34, -.17, 0), (.32, -.25, 0), (-.32, -.25, 0)], '#ffb03c', True)): w.add(tube(pts, .013, c, 7, cl), 'glow', nx, ny, nz)
    w.light((nx, 1.95, -D / 2 + .4), '#ff9a50', 1.1, .15)
    for i in range(16): z = -9 + i * 1.25 + rnd.uniform(-.2, .2); hh = rnd.uniform(2.5, 7.5); xx = -W / 2 - rnd.uniform(9, 14); w.add(box(1.2, hh, 1.15, '#0f1420', 0), 'glow', xx, hh / 2 - .5, z); [w.add(box(.02, .16, .12, rnd.choice(['#ffd98a', '#ffcf70', '#9cc4ff']), 0), 'glow', xx + .62, .6 + r_ * .42, z - .38 + c_ * .25) for r_ in range(int(hh / .45) - 1) for c_ in range(4) if rnd.random() < .38]
    w.add(box(12, .05, 24, '#12151d', 0), 'glow', -W / 2 - 6.2, -.3, 0); [w.add(box(.12, .02, .9, '#8a8250', 0), 'glow', -W / 2 - 3.6, -.26, -8 + i * 1.8) for i in range(10)]; w.add(rod((0, 0, 0), (0, 3.4, 0), .04, '#1a1e28'), 'glow', -W / 2 - 1.9, -.3, 1.4); w.add(ball(.13, '#ffd9a0', 2), 'glow', -W / 2 - 1.9, 3.15, 1.4); w.light((-W / 2 + .25, 1.7, 1.2), '#7f9ae0', .8, .3)
    w.finish(OUT, '#2b2533', exposure=1.0)
globals()[which]()
