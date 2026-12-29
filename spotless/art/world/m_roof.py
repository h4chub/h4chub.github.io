# Arena: the roof of a laundry tower at dusk. Three roofs, a crane, a cradle, and a very long way down.
from parts import *
def tower(k, x, z, w, d, top, c, deck, base=-13, win='#ffd58a', seed=1):
    k.den = .4; k.put(x, 0, z); k.box(0, (top + base) / 2 - .15, 0, w - .24, top - base - .3, d - .24, BRICK, c, 0, skip='y- y+'); k.den = 1.1; k.box(0, top - .2, 0, w, .4, d, CONCRETE, deck, .05, seg=2); k.box(0, top - .52, 0, w - .1, .22, d - .1, PLASTER, '#e9d9bd', .03); r = np.random.default_rng(seed)
    k.den = .4
    for s, ln, off, ry in ((1, w, d / 2, 0), (-1, w, d / 2, PI), (1, d, w / 2, PI / 2), (-1, d, w / 2, -PI / 2)):
        n = max(1, int(ln / 1.5)); k.put(x, 0, z, ry)
        for i in range(n):
            for j in range(5):
                px = (i + .5) * ln / n - ln / 2; y = top - 1.7 - j * 2.0; lit = r.random() < .42; k.box(px, y, off - .11, .72, 1.02, .06, PAINT, '#e9d9bd', .015); k.box(px, y, off - .085, .56, .86, .05, PAINT, win if lit else '#27384a', .005, gloss=2.5, glow=.55 if lit else 0)
    k.den = 1.; k.home()
def parapet(k, x0, z0, x1, z1, c='#c9583c', h=.26):
    L = math.hypot(x1 - x0, z1 - z0); hz = abs(x1 - x0) > abs(z1 - z0); k.box((x0 + x1) / 2, h / 2, (z0 + z1) / 2, L if hz else .26, h, .26 if hz else L, BRICK, c, .02); k.box((x0 + x1) / 2, h + .03, (z0 + z1) / 2, (L + .06) if hz else .34, .07, .34 if hz else (L + .06), CONCRETE, '#efe2c8', .02)
def pad(k, x, y, z, big=False): # where barrels come up
    k.put(x, y, z); r = .5 if big else .36; k.lathe(0, 0, 0, [(r, 0), (r, .018), (r - .05, .03), (0, .03)], METAL, INK, 30); k.lathe(0, .031, 0, [(r - .07, 0), (r - .07, .003), (r - .12, .003), (r - .12, 0)], PAINT, '#ff5a3c' if big else Y, 30, glow=1.1); k.home(); k.info.setdefault('pads', []).append([x, y + .035, z] + ([1] if big else []))
def make():
    k = Kit('roof'); k.on(None); RED, CR = '#c9583c', '#efe2c8'; k.info['pads'] = []
    # the main roof
    tower(k, 0, 0, 9.4, 8.4, 0, RED, '#9fa6b2', seed=3); q = 4.57; w = 4.07
    for a in ((-q, -w, -1.6, -w), (1.4, -w, q, -w), (-q, w, -2.2, w), (2.0, w, q, w), (-q, -w, -q, -1.4), (q, 1.2, q, w), (q, -w, q, -2.0), (-q, 2.3, -q, w)): parapet(k, *a)
    k.put(0, .002, .1); k.lathe(0, 0, 0, [(1.5, 0), (1.5, .004), (1.36, .004), (1.36, 0)], PAINT, Y, 56); k.text('G', 0, .004, 0, 1.7, .006, PAINT, Y, rot=(-PI / 2, 0, 0), bev=0); k.home()
    # water tank on legs, ladder up, a rim you can hang off
    k.put(-2.9, 0, -2.3); [k.tube([(a * .82, 0, b * .82), (a * .68, 1.5, b * .68)], .06, METAL, '#3a4652', 8) for a in (-1, 1) for b in (-1, 1)]; [k.tube([(a * .8, .5, -.8), (a * .72, 1.2, .72)], .025, METAL, '#3a4652', 6) for a in (-1, 1)]; k.box(0, 1.52, 0, 2.0, .1, 2.0, PLANKS, '#c9985f', .02)
    k.lathe(0, 1.57, 0, [(0, 0), (.92, 0), (.94, .04), (.94, 1.3), (.98, 1.34), (.98, 1.42), (.9, 1.46), (.06, 1.95), (.05, 2.05), (0, 2.06)], WOOD, '#d2874e', 26); [k.lathe(0, 1.57 + y, 0, [(.945, 0), (.957, .02), (.957, .06), (.945, .08)], METAL, '#3a4652', 26) for y in (.2, .65, 1.05)]; k.text('GRIMPS', 0, 2.28, .96, .36, .05, PAINT, WHITE, bev=.006); k.home(); ladder(k, -2.9, -1.27, 1.6, 0, tint=Y)
    # stairwell hut with steps of crates, billboard behind
    k.put(2.7, 0, -2.5); k.box(0, .95, 0, 2.2, 1.9, 1.9, BRICK, '#e0b896', .03); k.box(0, 1.95, 0, 2.44, .14, 2.14, CONCRETE, CR, .03); k.box(-1.11, .75, .1, .04, 1.45, .8, METAL, '#2f6d8f', .02); k.ball(-1.15, .75, .38, .035, METAL, STEEL, 10); k.home(); crate(k, 1.1, 0, -3.3, .66, .1); crate(k, 1.2, .66, -3.35, .5, .4); lamp_dome(k, 1.35, 1.5, -2.3, '#d8482f', 1.8, .16, 12, '#ffcf8a')
    for x in (-1.1, 1.0): k.tube([(x, 0, -3.95), (x, 3.7, -3.95)], .07, METAL, '#3a4652', 8); k.tube([(x, 2.5, -3.95), (x, 0, -3.1)], .04, METAL, '#3a4652', 6)
    k.box(-.05, 3.0, -3.9, 3.4, 1.35, .1, METAL, '#25324a', .03); k.text('WASH', -.05, 3.28, -3.83, .52, .06, PAINT, '#ff6a4a', bev=.008, glow=1.0); k.text('OUT', -.05, 2.72, -3.83, .52, .06, PAINT, '#6fdcff', bev=.008, glow=1.0); k.tube([(-1.9, 2.2, -3.72), (1.8, 2.2, -3.72)], .035, METAL, Y, 10)
    # air con, vents, a skylight to slide off
    for z in (1.35, 2.75): k.put(3.4, 0, z); k.box(0, .42, 0, 1.3, .74, 1.0, METAL, '#d7dde0', .04, seg=3); k.lathe(0, .79, 0, [(.36, 0), (.36, .05), (.32, .05), (.32, .01), (0, .01)], METAL, INK, 26); [k.box(0, .82, 0, .66, .012, .05, METAL, STEEL, .003, rot=(0, a, 0)) for a in (0, PI / 3, 2 * PI / 3)]; [k.box(-.655, .2 + i * .09, 0, .012, .03, .8, PAINT, INK, .003) for i in range(6)]; k.home()
    k.tube([(3.4, .3, .8), (3.4, .3, .1), (3.9, .3, -.5), (4.2, .3, -1.2)], .14, METAL, '#b9c2c7', 14, smooth=2); k.put(-2.7, 0, 2.2); k.prism([(-1.1, 0), (1.1, 0), (1.1, .12), (0, .72), (-1.1, .12)], 1.5, METAL, '#4f8f7a', .02); [k.prism([(s * .12, .665), (s * 1.0, .185), (s * 1.0, .2), (s * .12, .68)][::s], 1.3, PAINT, '#ffe3a0', 0, gloss=3, glow=.4) for s in (-1, 1)]; k.home()
    k.lathe(-.9, 0, 3.0, [(.16, 0), (.16, .5), (.26, .54), (.26, .6), (0, .72)], METAL, '#c4552f', 20); k.lathe(1.1, 0, 2.9, [(.2, 0), (.2, .32), (.3, .36), (.3, .42), (0, .52)], METAL, '#5a8f9f', 20)
    # west roof, a plank over
    tower(k, -7.9, .5, 4.2, 4.6, -.5, '#3f7a86', '#c9b79a', seed=7); k.put(-7.9, -.5, .5); [k.box(-.3, .3 + i * .42, -1.2, 1.7 - i * .3, .4, .9, METAL, ('#d8362a', '#ffc81f', '#3aa0d8')[i], .03) for i in range(3)]; k.home(); k.put(-9.6, -.5, 1.9); k.tube([(0, 0, 0), (0, 2.6, 0)], .03, METAL, STEEL, 8); k.tube([(-.5, 2.2, 0), (.5, 2.2, 0)], .014, METAL, STEEL, 6); k.tube([(-.35, 2.45, 0), (.35, 2.45, 0)], .014, METAL, STEEL, 6); k.home(); k.put(-5.3, -.2, 1.0, 0, 0, .27); k.box(0, 0, 0, 2.3, .07, .62, PLANKS, '#e8bb84', .01); k.home(); k.put(-5.6, -.06, -1.0); k.box(0, -.14, 0, 1.9, .16, .22, METAL, '#c4552f', .02); k.home()
    # north roof, higher, reached along the crane's arm
    tower(k, 1.2, -8.1, 4.8, 3.8, .9, '#7a5a8f', '#b9b0c4', seed=11); k.put(1.2, .9, -8.1); k.lathe(1.2, 0, -.6, [(0, 0), (.62, 0), (.62, .5), (.5, .72), (0, .9)], METAL, '#d7dde0', 26); k.lathe(-1.4, 0, -.9, [(0, 0), (.05, 0), (.05, .7), (0, .7)], METAL, STEEL, 10); k.lathe(-1.4, .95, -.75, [(0, 0), (.3, .06), (.52, .2), (.55, .24), (.28, .1), (0, .05)], METAL, WHITE, 28, rot=(.9, 0, 0)); k.home()
    def truss(a, b, s=.34, c=Y):
        a, b = Vec(a), Vec(b); d = (b - a); L = d.length; d.normalize(); u = Vec((0, 1, 0)); w_ = d.cross(u).normalized(); C = [w_ * s / 2, -w_ * s / 2, u * -s * .8]; [k.tube([a + o, b + o], .032, METAL, c, 8) for o in C]; n = int(L / .42)
        for i in range(n): p = a + d * L * i / n; q_ = a + d * L * (i + 1) / n; k.tube([p + C[0], q_ + C[1]], .014, METAL, c, 5); k.tube([p + C[i % 2], q_ + C[2]], .014, METAL, c, 5); k.tube([p + C[0], p + C[1]], .016, METAL, c, 5)
    truss((-.6, .95, -3.3), (-.6, 1.0, -6.4)); k.tube([(-.6, 0, -3.35), (-.6, .7, -3.35)], .06, METAL, '#3a4652', 8)
    # window cleaner's cradle out east, hanging off the big crane
    k.put(6.9, -.35, .3); k.box(0, 0, 0, 1.5, .1, 3.4, PLANKS, '#e8bb84', .02); [k.tube([(a * .72, .05, -1.66), (a * .72, .42, -1.66), (a * .72, .42, 1.66), (a * .72, .05, 1.66)], .025, METAL, '#d8362a', 8) for a in (1,)]; [k.tube([(0, .05, b * 1.6), (0, 6.8, b * .5)], .012, METAL, INK, 5) for b in (-1, 1)]; k.home(); bucket(k, 7.2, -.3, 1.6, 1.0, '#3aa0d8'); truss((6.9, 6.6, 1.6), (6.9, 6.6, -9), .5); truss((-3, 6.9, -9.3), (9, 6.9, -9.3), .5); k.tube([(6.9, 6.2, -9.3), (6.9, -12, -9.3)], .22, METAL, Y, 8)
    # the taller block to the south: a balcony for whoever is out, and the big screen over it
    tower(k, 0, 9.3, 9.0, 4.0, 8.4, '#b5654a', '#9fa6b2', seed=21); k.box(0, 3.2, 6.9, 5.6, .16, 1.5, CONCRETE, CR, .03); [k.box(x, 2.9, 7.0, .16, .5, 1.0, METAL, '#3a4652', .02) for x in (-2.4, 0, 2.4)]; k.tube([(-2.75, 3.85, 6.2), (2.75, 3.85, 6.2)], .035, METAL, Y, 10); [k.tube([(x, 3.28, 6.2), (x, 3.85, 6.2)], .025, METAL, Y, 8) for x in (-2.75, -1.0, 1.0, 2.75)]; [k.tube([(s * 2.75, 3.85, 6.2), (s * 2.75, 3.85, 7.3)], .035, METAL, Y, 10) for s in (-1, 1)]
    k.box(0, 6.0, 7.16, 4.7, 2.5, .2, METAL, INK, .06, seg=3); k.info['tv'] = [0, 6.0, 7.05, 4.4, 2.2, PI]; k.info['stands'] = [[x, 3.28, 6.75, 0] for x in (-2, -1.2, -.4, .4, 1.2, 2)]
    for p in ((-1.9, 0, .4), (1.9, 0, .2), (-.2, 0, -2.6), (.2, 0, 2.3), (-7.6, -.5, 1.7), (1.0, .9, -7.2)): pad(k, *p)
    pad(k, 2.6, 2.02, -2.4, True); pad(k, 0, 3.28, 6.9); k.info['boxpads'] = [7]
    # string lights and the evening
    for a, b in (((-2.9, 3.6, -2.3), (3.6, 2.1, -1.7)), ((-2.9, 3.6, -2.3), (-2.75, 3.85, 6.2)), ((3.6, 2.1, -1.7), (2.75, 3.85, 6.2))):
        k.ghost = 1; A, B = Vec(a), Vec(b); at = lambda t: A.lerp(B, t) - Vec((0, 3.0 * t * (1 - t) * .5, 0)); k.tube([at(i / 14) for i in range(15)], .008, PAINT, INK, 4); [k.ball(*(at((i + .5) / 9) - Vec((0, .05, 0))), .045, PAINT, '#ffd98a', 8, glow=2.2) for i in range(9)]; [k.point(*(at((i + .5) / 3) - Vec((0, .1, 0))), 7, '#ffc878', .1) for i in range(3)]; k.ghost = 0
    k.sun((-.75, -.55, -.42), 3.4, '#ff9a5c', .04); k.point(-.05, 2.9, -3.3, 20, '#ff8a6a', .3); k.area(0, 6.0, 6.8, 4.2, 2.0, 40, '#8fc8ff', (0, -.3, -1))
    k.info.update(bg='#5a4a7a', sky='dusk', spawn=[0, 0, 0], spawns=[[-1.2, 0, -1.2], [1.2, 0, 1.4], [-1.4, 0, 1.4], [1.3, 0, -1.1], [-7.4, -.5, .4], [1.4, .9, -7.0]], kill=-6.5, tide=[-3.2, 3.0], ceil=9, ambient=('#a79fd8', .95), expo=1.3, amb='#8a80a8', range=3.4)
    return k
