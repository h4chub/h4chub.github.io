# Furniture and props shared between maps. All take the kit first and build at the kit's current transform.
from kit import *
Y, INK, CREAM, WHITE, STEEL, RUBBER = '#ffc81f', '#23252b', '#f4ead2', '#f2f0ea', '#c3cad0', '#2b2c30'
def crate(k, x, y, z, s=.5, ry=0, tint='#dfb27a'):
    k.put(x, y, z, ry); t = .035
    k.box(0, s / 2, 0, s - .05, s - .05, s - .05, WOOD, tint, .004)
    for sx in (-1, 1):
        for sz in (-1, 1): k.box(sx * (s / 2 - t), s / 2, sz * (s / 2 - t), t * 2, s, t * 2, WOOD, tint, .012, spin=1)
    for yy in (t, s - t):
        for a in (-1, 1): k.box(0, yy, a * (s / 2 - t), s - .1, t * 2, t * 2, WOOD, tint, .012); k.box(a * (s / 2 - t), yy, 0, t * 2, t * 2, s - .1, WOOD, tint, .012)
    for a in (-1, 1): k.box(0, s / 2, a * (s / 2 - .022), s * 1.16, .07, .03, WOOD, tint, .008, rot=(0, 0, PI / 4))
    return k.home()
def tyre(k, x, y, z, r=.36, w=.22, rot=None, hub=None, M=None):
    k.put(x, y, z, *(rot or (0, 0, 0))); k.M = M or k.M; pr = [(r * .6, -w / 2 + .02), (r * .66, -w / 2), (r * .9, -w / 2), (r * .98, -w / 2 + .03), (r, -w / 2 + .07), (r, w / 2 - .07), (r * .98, w / 2 - .03), (r * .9, w / 2), (r * .66, w / 2), (r * .6, w / 2 - .02), (r * .6, -w / 2 + .02)]; k.lathe(0, 0, 0, pr, ROUGH, RUBBER, 28)
    if hub: k.lathe(0, 0, 0, [(r * .61, -w / 2 + .03), (r * .61, w / 2 - .05), (r * .56, w / 2 - .06), (r * .3, -.02), (0, -.02)], METAL, hub, 28); k.lathe(0, w / 2 - .1, 0, [(r * .2, -.05), (r * .2, .03), (r * .16, .045), (0, .05)], METAL, STEEL, 16)
    return k.home()
def barrel(k, x, z, tint='#2e6fb7', y=0, r=.29, h=.86, ry=0):
    k.put(x, y, z, ry); p = [(0, 0), (r - .02, 0), (r, .015), (r, .03)]
    for i in (.33, .66): p += [(r, h * i - .03), (r + .014, h * i - .012), (r + .014, h * i + .012), (r, h * i + .03)]
    k.lathe(0, 0, 0, p + [(r, h - .03), (r, h - .008), (r - .012, h), (r - .025, h - .004), (r - .03, h - .02), (0, h - .02)], METAL, tint, 26); k.cyl(.13, h - .01, .05, .035, .03, METAL, STEEL, 10); return k.home()
def bucket(k, x, y, z, s=1, tint=Y, tilt=None, water=False):
    k.put(x, y, z, *(tilt or (0, 0, 0)), k=s); k.lathe(0, 0, 0, [(0, 0), (.125, 0), (.135, .012), (.17, .29), (.185, .29), (.185, .315), (.168, .315), (.16, .3), (.128, .03), (0, .025)], PAINT, tint, 28, gloss=1.3)
    if water: k.lathe(0, .24, 0, [(0, 0), (.152, 0)][::-1], PAINT, '#bfe9ff', 24, gloss=2)
    k.tube([(math.cos(a) * .186, .27 + math.sin(a) * .15, .02 + math.sin(a) * .1) for a in np.linspace(0, PI, 14)], .006, METAL, STEEL, 6); k.box(0, .425, .122, .11, .026, .026, WOOD, '#e3b57c', .01); return k.home()
def cone(k, x, z, y=0, s=1): k.put(x, y, z, k=s); k.box(0, .015, 0, .32, .03, .32, PAINT, '#ef5a24', .012); k.lathe(0, .03, 0, [(.12, 0), (.092, .14)], PAINT, '#ef5a24', 18); k.lathe(0, .17, 0, [(.092, 0), (.066, .13)], PAINT, WHITE, 18); k.lathe(0, .3, 0, [(.066, 0), (.032, .17), (.022, .18), (0, .18)], PAINT, '#ef5a24', 18); return k.home()
def lockers(k, x, z, n=4, ry=0, tints=('#3aa39a',), w=.42, h=1.75, d=.45, open_=()):
    k.put(x, 0, z, ry); W = n * w; k.box(0, .05, 0, W, .1, d - .06, PAINT, INK, .005); k.box(0, h / 2 + .1, -.02, W, h, d - .05, METAL, tints[0], .012, skip='z-')
    for i in range(n):
        cx = -W / 2 + w * (i + .5); t = tints[i % len(tints)]
        if i in open_: k.box(cx - w / 2 + .012, h / 2 + .1, d / 2 + w / 2 - .03, .022, h - .05, w - .04, METAL, t, .006); k.box(cx, h / 2 + .1, d / 2 - .035, w - .05, h - .06, .012, PAINT, '#22413f', 0); continue
        k.box(cx, h / 2 + .1, d / 2 - .03, w - .022, h - .03, .03, METAL, t, .008)
        for j in range(4): k.box(cx, h - .12 - j * .045, d / 2 - .012, w * .5, .016, .012, PAINT, INK, .003)
        k.box(cx + w * .32, h * .55, d / 2 - .002, .03, .12, .03, METAL, STEEL, .008)
    return k.home()
def shelf(k, x, z, w=1.4, h=1.8, d=.42, ry=0, n=4, tint='#2f6d8f', board='#d8a567'):
    k.put(x, 0, z, ry)
    for a in (-1, 1):
        for b in (-1, 1): k.box(a * (w / 2 - .02), h / 2, b * (d / 2 - .02), .04, h, .04, METAL, tint, .006)
    for i in range(n): k.box(0, .14 + (h - .18) * i / (n - 1), 0, w, .035, d, WOOD, board, .008)
    return k.home()
def bottle(k, x, y, z, tint, s=1, spray=True):
    k.put(x, y, z, k=s); k.lathe(0, 0, 0, [(0, 0), (.036, 0), (.042, .008), (.042, .12), (.03, .155), (.016, .17), (.016, .19), (0, .19)], PAINT, tint, 14, gloss=1.5)
    if spray: k.box(0, .205, -.012, .03, .035, .06, PAINT, WHITE, .006); k.box(0, .18, -.036, .012, .04, .012, PAINT, WHITE, .004, rot=(.4, 0, 0))
    else: k.cyl(0, .2, 0, .018, .03, PAINT, WHITE, 10)
    return k.home()
def tin(k, x, y, z, tint, s=1): k.put(x, y, z, k=s); k.cyl(0, .075, 0, .062, .15, METAL, STEEL, 18, .006); k.cyl(0, .075, 0, .0635, .1, PAINT, tint, 18, .001); return k.home()
def sponge(k, x, y, z, s=1, ry=0, tint='#ffd84a', pad='#3aa857'): k.put(x, y, z, ry, k=s); k.box(0, .035, 0, .2, .07, .12, ROUGH, tint, .018, seg=3); k.box(0, .078, 0, .2, .02, .12, ROUGH, pad, .008); return k.home()
def lamp_dome(k, x, y, z, tint, top, r=.24, power=40, color='#ffd9a0'): # a hanging enamel shade
    k.put(x, y, z); k.lathe(0, 0, 0, [(r, 0), (r + .006, .01), (r * .86, .09), (r * .4, .17), (.05, .2), (.045, .27), (0, .27)], METAL, tint, 28, gloss=1.4); k.lathe(0, .012, 0, [(r * .97, 0), (r * .82, .075), (r * .36, .15), (0, .155)][::-1], PAINT, WHITE, 24); k.tube([(0, .27, 0), (0, top - y, 0)], .009, PAINT, INK, 6); k.ball(0, .045, 0, .045, PAINT, color, 12, glow=1); k.home(); return k.point(x, y - .03, z, power, color, .06)
def tube_light(k, x, y, z, l=1.2, ry=0, power=60, color='#eef6ff', drop=None):
    k.put(x, y, z, ry); k.box(0, .03, 0, l, .05, .16, METAL, WHITE, .01); k.tube([(-l / 2 + .05, -.015, 0), (l / 2 - .05, -.015, 0)], .02, PAINT, color, 8, glow=1.3)
    for a in (-1, 1): k.box(a * (l / 2 - .03), -.01, 0, .03, .05, .06, PAINT, WHITE, .006)
    if drop:
        for a in (-1, 1): k.tube([(a * l * .36, .05, 0), (a * l * .36, drop - y, 0)], .004, PAINT, INK, 4)
    k.home(); c = abs(math.cos(ry)); return k.area(x, y - .06, z, l if c > .5 else .12, .12 if c > .5 else l, power, color)
def neon(k, pts, tint, r=.012, glow=2.2, smooth=2, closed=False): return k.tube(pts, r, PAINT, tint, 6, closed=closed, smooth=smooth, glow=glow)
def ladder(k, x, z, h, ry=0, w=.4, tint=Y, y=0, n=None):
    k.put(x, y, z, ry); n = n or int(h / .24)
    for a in (-1, 1): k.tube([(a * w / 2, 0, 0), (a * w / 2, h, 0)], .022, METAL, tint, 8)
    for i in range(n): k.tube([(-w / 2, .14 + i * (h - .2) / (n - 1), 0), (w / 2, .14 + i * (h - .2) / (n - 1), 0)], .017, METAL, tint, 8)
    return k.home()
def van(k, x, z, ry=0, body=Y, top=WHITE, doors=0., name='SPOTLESS', sub='CLEANING CO.', size=.36, jobs=('Van', 'Wheels')): # front is +X in its own space
    L, W, H = 3.5, 1.62, 1.62; y0 = .3
    # side outline, front to the right
    def side(yb, yt, inset=0): return None
    lo = [(-1.72, .32), (-1.75, .42), (-1.75, .98), (1.6, .98), (1.74, .8), (1.76, .5), (1.72, .32)]; up = [(-1.75, .98), (-1.73, 1.72), (-1.66, 1.84), (-1.5, 1.88), (.82, 1.88), (1.0, 1.82), (1.52, 1.04), (1.6, .98)]
    arch = lambda cx, r=.41: [(cx + math.cos(a) * r, max(.32, .34 + math.sin(a) * r)) for a in np.linspace(PI, 0, 11)]
    k.on(jobs[0]); k.put(x, 0, z, ry); lower = [(-1.72, .32), *arch(-1.08), *arch(1.12), (1.72, .32), (1.76, .5), (1.74, .8), (1.6, .98), (-1.75, .98), (-1.75, .42)]
    k.prism(lower, W, METAL, body, .05, 3, gloss=1.5); k.prism(up[::-1], W - .06, METAL, top, .075, 3, gloss=1.5); k.box(-.05, .985, 0, 3.4, .035, W + .012, METAL, STEEL, .01)
    G = '#2c3f4a'; zz = W / 2 - .022
    for s in (-1, 1):
        for a, b in ((-.02, .62),): k.prism([(a, 1.1), (b + .33, 1.1), (b + .08, 1.62), (b - .02, 1.7), (a, 1.7)], .02, PAINT, G, .012, m=Mat.Translation((0, 0, s * zz)), gloss=3)
        k.box(-.09, .82, s * (W / 2 + .004), .012, 1.0, .012, PAINT, '#8a6a10', 0); k.box(.72, .78, s * (W / 2 + .004), .012, .9, .012, PAINT, '#8a6a10', 0); k.box(.06, .9, s * (W / 2 + .02), .14, .03, .03, METAL, STEEL, .01)
        if name: k.text(name, -.92, 1.4, s * (W / 2 - .02), size, .02, PAINT, INK if top != INK else WHITE, rot=(0, 0 if s > 0 else PI, 0), bev=.003); k.text(sub, -.92, 1.2, s * (W / 2 - .02), .115, .016, PAINT, '#c43a2c', rot=(0, 0 if s > 0 else PI, 0), bev=.002)
        k.put(x, 0, z, ry); k.box(1.32, 1.2, s * (W / 2 + .1), .06, .2, .14, PAINT, INK, .025)
    ws = math.atan2(.52, .78); k.box(1.285, 1.44, 0, .02, .86, W - .3, PAINT, G, .02, rot=(0, 0, ws), gloss=3)
    for s in (-1, 1): k.lathe(1.735, .72, s * .56, [(0, -.03), (.125, -.03), (.13, .0), (.115, .018), (0, .05)], METAL, STEEL, 20, rot=(0, 0, -PI / 2)); k.lathe(1.745, .72, s * .56, [(0, 0), (.1, 0), (.08, .03), (0, .045)][1:][::-1] + [], PAINT, '#fff6da', 20, rot=(0, 0, -PI / 2), gloss=3, glow=.12); k.box(-1.755, .74, s * .68, .03, .2, .1, PAINT, '#d8362a', .012, gloss=2)
    k.box(1.76, .56, 0, .02, .13, .7, PAINT, INK, .008); [k.box(1.773, .52 + i * .04, 0, .012, .012, .66, METAL, STEEL, .003) for i in range(3)]; k.box(1.79, .38, 0, .1, .13, W + .02, METAL, STEEL, .04, seg=3); k.box(-1.79, .38, 0, .1, .13, W + .02, METAL, STEEL, .04, seg=3)
    k.box(-1.755, 1.2, 0, .012, 1.2, .012, PAINT, '#8a8a80', 0); [k.box(-1.745, 1.42, s * .37, .016, .42, .5, PAINT, G, .012, gloss=3) for s in (-1, 1)]; k.box(-1.77, .93, .08, .03, .14, .03, METAL, STEEL, .01)
    k.on(None); k.put(x, 0, z, ry); k.box(0, .3, 0, 3.2, .1, W - .3, PAINT, '#1c1d20', 0)
    for ry2 in (0,):
        for s in (-1, 1): k.box(-.35, 1.925, s * .55, 2.0, .035, .035, METAL, STEEL, .01)
        for i in range(5): k.box(-1.25 + i * .45, 1.925, 0, .035, .03, 1.1, METAL, STEEL, .008)
    k.on(jobs[1]); B = k.M.copy()
    for cx in (-1.08, 1.12):
        for s in (-1, 1): tyre(k, 0, 0, 0, .34, .22, None, WHITE, B @ Mat.Translation((cx, .34, s * (W / 2 - .13))) @ RM((s * PI / 2, 0, 0)))
    return k.home()

def sofa(k, x, z, ry=0, tint='#c8432f', w=1.7, job=None):
    k.on(job); k.put(x, 0, z, ry); k.box(0, .2, 0, w, .2, .74, VINYL, tint, .05, seg=3); k.box(0, .5, -.33, w, .56, .18, VINYL, tint, .07, seg=4)
    for a in (-1, 1): k.box(a * (w / 2 - .08), .37, .02, .18, .4, .76, VINYL, tint, .07, seg=4); k.box(a * (w / 4 - .045), .345, .05, w / 2 - .11, .15, .62, VINYL, tint, .055, seg=4); [k.cyl(a * (w / 2 - .12), .05, b * .28, .025, .1, WOOD, '#8f6a45', 10) for b in (-1, 1)]
    return k.home()
def frame(k, x, y, w, h, tint='#a87f55', paper=WHITE): # on a wall, facing +Z at the kit's own transform
    k.box(x, y, .02, w + .08, h + .08, .04, WOOD, tint, .012); return k.box(x, y, .043, w, h, .006, PAINT, paper, 0)
def pennants(k, a, b, n, sag, tints):
    k.ghost = 1; a, b = Vec(a), Vec(b); at = lambda t: a.lerp(b, t) - Vec((0, sag * 4 * t * (1 - t), 0)); k.tube([at(i / 16) for i in range(17)], .004, PAINT, INK, 4); d = (b - a).normalized(); ry = math.atan2(-d.z, d.x)
    for i in range(n): p = at((i + .5) / n); k.put(p.x, p.y, p.z, ry); k.prism([(-.085, 0), (0, -.2), (.085, 0)], .006, PAINT, tints[i % len(tints)], 0); k.home()
    k.ghost = 0; return k
# the computer everyone types on. The screen and keys are live, so this is only the shell. Sits at z=-2.35
def desk(k):
    # ---- the computer: a chunky desk at monkey height ----
    k.put(0, 0, -2.35); k.box(0, .15, -.02, 1.5, .3, .7, WOOD, '#cf9c66', .03); k.box(0, .325, 0, 1.66, .05, .82, WOOD, '#e8bb84', .018); [k.box(s * .52, .15, .34, .4, .2, .02, WOOD, '#e8bb84', .012) for s in (-1, 1)]; [k.ball(s * .52, .15, .365, .022, METAL, STEEL, 10) for s in (-1, 1)]
    k.box(0, .74, -.17, .86, .68, .5, PAINT, '#e9dfc4', .06, seg=4); k.box(0, .74, -.42, .6, .5, .2, PAINT, '#ddd2b4', .05, seg=3); k.box(0, .765, .075, .74, .54, .03, PAINT, '#cfc3a3', .03, seg=3); k.box(0, .775, .087, .655, .45, .02, PAINT, '#101a14', .02, seg=3) # screen sits at z=.098
    k.box(.31, .445, .082, .09, .022, .02, PAINT, '#d8362a', .005); [k.box(-.3 + i * .05, .445, .082, .03, .014, .012, PAINT, INK, .003) for i in range(5)]
    [k.box(s * .445, .9 - i * .035, -.18, .012, .014, .3, PAINT, '#a99e80', .003) for i in range(8) for s in (-1, 1)]
    k.box(-.62, .47, -.12, .2, .24, .3, PAINT, '#e9dfc4', .03, seg=3); k.box(-.62, .53, .035, .15, .014, .012, PAINT, INK, .003); k.box(-.62, .44, .035, .06, .03, .014, PAINT, '#58b52a', .006)
    k.ghost = 1; k.box(0, .372, .27, .94, .045, .32, PAINT, '#d6cbab', .018, seg=3, rot=(.12, 0, 0)) # keyboard tray, keys are live
    k.ghost = 0
    k.home(); bucket(k, .66, .35, -2.46, .62, '#3aa0d8'); sponge(k, .7, .35, -2.22, .7, .4); [k.cyl(.64 + i * .02, .5 + abs(i) * .02, -2.46 + i * .01, .006, .26, PAINT, c, 6, rot=(.1 * i, 0, -.12 * i)) for i, c in ((-1, '#d8362a'), (0, '#1d3fbf'), (1, INK))]
    k.info.update(screen=[0, .775, -2.35 + .0985, .6, .4], keys=[0, .397, -2.08, .12])
# a big framed picture with a button under it, on the wall behind the kit's transform. Returns nothing: the game draws the picture
def vote_board(k, x, tint='#a87f55', btn=Y): k.box(x, 1.42, .035, 1.36, 1.02, .07, WOOD, tint, .025); k.box(x, 1.42, .074, 1.2, .86, .012, PAINT, WHITE, .004); k.box(x, .6, .09, .5, .34, .18, METAL, btn, .03, seg=3); k.lathe(x, .6, .18, [(.135, 0), (.135, .015), (.125, .022), (.118, .015)], METAL, INK, 26, rot=(PI / 2, 0, 0))
# somewhere to climb into: a drum with a door-sized gap, open towards the kit's +Z
def pod(k, x, z, ry, c, glow, r=.82, h=2.15):
    k.put(x, 0, z, ry); g = .78; a0, a1 = PI / 2 + g, PI / 2 - g + 2 * PI
    k.lathe(0, 0, 0, [(r + .1, 0), (r + .1, .05), (r + .06, .07), (0, .07)], METAL, INK, 40); k.lathe(0, .071, 0, [(r - .12, 0), (r - .12, .004), (r - .18, .004), (r - .18, 0)], PAINT, glow, 40, glow=1.6)
    k.lathe(0, .06, 0, [(r, 0), (r + .05, .02), (r + .05, h - .02), (r, h), (r - .02, h - .02), (r - .02, .02), (r, 0)], METAL, c, 40, a0=a0, a1=a1, gloss=1.4)
    for i in range(6): a = a0 + .2 + (a1 - a0 - .4) * i / 5; k.box(math.cos(a) * (r - .03), 1.1, math.sin(a) * (r - .03), .05, 1.7, .02, PAINT, glow, .008, rot=(0, -a + PI / 2, 0), glow=1.2)
    k.lathe(0, h + .04, 0, [(0, 0), (r + .08, 0), (r + .1, .03), (r + .1, .12), (r + .02, .2), (r * .5, .27), (0, .29)], METAL, c, 40, gloss=1.4); k.lathe(0, h + .03, 0, [(0, 0), (r * .62, 0)], PAINT, glow, 30, glow=1.1)
    for s in (-1, 1): a = PI / 2 + s * g; k.tube([(math.cos(a) * (r + .02), .06, math.sin(a) * (r + .02)), (math.cos(a) * (r + .02), h + .06, math.sin(a) * (r + .02))], .05, METAL, INK, 10)
    k.home(); return k.point(x, 1.7, z, 9, glow, .15)
