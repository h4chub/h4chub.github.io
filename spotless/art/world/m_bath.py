# Arena: a bathtub, if you were the size of a soap dish. Everything floats. The water is not your friend.
from parts import *
from m_roof import pad
def make():
    k = Kit('bath'); k.on(None); k.info['pads'] = []; TX, TZ = 8.6, 5.4; EN = '#fbf6ec'; top = 3.0
    k.den = .5
    # the tub: rounded walls leaning out, a fat rolled rim
    def ring(ox, oz, y, r, n=10): return [(sx * (ox - r) + math.cos(a) * r, y, sz * (oz - r) + math.sin(a) * r) for sx, sz, a0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, 3 * PI / 2)) for a in np.linspace(a0, a0 + PI / 2, n)]
    prof = [(-1.4, -3.0, 2.0), (-.9, -2.6, 2.2), (0, 0, 2.6), (.35, 2.4, 2.8), (.5, 2.85, 2.9), (.8, 3.0, 3.0), (1.9, 3.0, 3.4), (2.15, 2.86, 3.5), (2.2, 2.5, 3.5), (2.0, 0, 3.3), (1.8, -4, 3.2)]
    bm = bmesh.new(); rows = [[bm.verts.new(p) for p in ring(TX + o, TZ + o, y, r)] for o, y, r in prof]; n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bm.faces.new(rows[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.y < -.9 and f.calc_center_median().y < -3: f.normal_flip()
    bm.verts.ensure_lookup_table(); k.add(bm, PAINT, EN, gloss=2.2)
    k.den = 1.5
    # sponge in the middle
    k.box(0, -.62, 0, 5.0, 1.0, 3.3, ROUGH, '#ffcf3a', .16, seg=4); k.box(0, -.06, 0, 5.0, .16, 3.3, ROUGH, '#3aa857', .05, seg=3); r = np.random.default_rng(5)
    for i in range(40): a = r.integers(4); u = r.random() * 2 - 1; y = -.95 + r.random() * .7; q = .04 + r.random() * .07; p = (u * 2.3, y, 1.655 * (1 if a == 0 else -1)) if a < 2 else (2.505 * (1 if a == 2 else -1), y, u * 1.5); k.lathe(*p, [(q, 0), (q * .7, .003), (0, .003)], PAINT, '#b98a16', 10, rot=(PI / 2 * (1 if a == 0 else -1), 0, 0) if a < 2 else (0, 0, -PI / 2 * (1 if a == 2 else -1)))
    # soap bars with the name pressed in
    for x, z, y, w, d, c, ry in ((-5.3, 2.3, -.05, 3.0, 1.9, '#ff9ec4', .22), (4.7, -2.6, .1, 2.7, 1.8, '#8fd6f2', -.18), (-1.2, 3.7, -.15, 2.2, 1.3, '#d9c2ff', .08)):
        k.put(x, y, z, ry); k.box(0, -.4, 0, w, .8, d, PAINT, c, .26, seg=6, gloss=1.8); k.text('GRIMPS', 0, .004, 0, .5 * w / 2.7, .02, PAINT, tuple(v * .72 for v in rgb(c)), rot=(-PI / 2, 0, 0), bev=0, gloss=1.8); k.lathe(0, 0, 0, [(d * .43, 0), (d * .43, .012), (d * .4, .012), (d * .4, 0)], PAINT, c, 40, gloss=1.8); k.home()
    # the duck
    k.put(5.0, -.25, 2.3, -2.4); YL = '#ffcf1f'
    def egg(x, y, z, a, b, c, col, seg=26, rot=None, **o): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1); bmesh.ops.scale(bm, vec=(a, c, b), verts=bm.verts); bmesh.ops.rotate(bm, matrix=RM((-PI / 2, 0, 0)).to_3x3(), verts=bm.verts); bm.verts.ensure_lookup_table(); k.add(bm, PAINT, col, m=Mat.Translation((x, y, z)) @ RM(rot), **o)
    egg(0, 0, .1, 1.35, .95, 1.6, YL, gloss=2.0); egg(0, .55, 1.45, .5, .32, .62, YL, 20, (-.75, 0, 0), gloss=2.0); [egg(s * 1.2, .3, .25, .26, .5, .85, '#f2b80f', 18, (-.2, 0, 0), gloss=2.0) for s in (-1, 1)]; egg(0, 1.55, -.75, .82, .8, .82, YL, 26, gloss=2.0); egg(0, 1.42, -1.55, .42, .14, .42, '#ff7a1f', 18, (.1, 0, 0), gloss=2.0); egg(0, 1.28, -1.5, .34, .08, .34, '#e0621a', 16, (.22, 0, 0), gloss=2.0)
    [(egg(s * .42, 1.78, -1.36, .15, .19, .1, '#fdfbf4', 16, (0, s * -.4, 0), gloss=2.5), egg(s * .42, 1.78, -1.42, .09, .12, .08, INK, 14, (0, s * -.4, 0), gloss=3)) for s in (-1, 1)]; k.home()
    # toy tug
    k.put(-5.4, -.1, -2.4, .3); hull = [(-1.75, -.6), (1.2, -.6), (1.9, .12), (1.9, .3), (-1.85, .3), (-1.85, .1)]; k.prism(hull, 1.6, PAINT, '#d8362a', .1, 4, gloss=1.8); k.box(0, .24, 0, 3.5, .1, 1.42, PLANKS, '#e8bb84', .02); k.box(-.45, .78, 0, 1.3, 1.0, 1.05, PAINT, WHITE, .08, seg=4, gloss=1.6); k.box(-.45, 1.32, 0, 1.6, .12, 1.3, PAINT, '#2f8fd0', .05, seg=3, gloss=1.6); [k.lathe(x, .85, s * .53, [(.17, 0), (.17, .03), (.13, .03), (.13, .005), (0, .005)], PAINT, '#2f8fd0', 20, rot=(PI / 2 * s, 0, 0)) for x in (-.8, -.1) for s in (-1, 1)]; k.lathe(-.75, 1.38, 0, [(0, 0), (.22, 0), (.2, .62), (.24, .64), (.24, .74), (.16, .74), (.16, .3), (0, .3)], PAINT, Y, 24, gloss=1.6); k.lathe(-.75, 1.66, 0, [(.213, 0), (.208, .16)], PAINT, '#d8362a', 24); k.tube([(1.55, .3, 0), (1.55, 1.5, 0)], .03, WOOD, '#e8bb84', 8); k.prism([(0, 1.45), (0, 1.1), (-.6, 1.28)], .02, PAINT, '#2f9583', 0, m=Mat.Translation((1.52, 0, 0))); k.home()
    # shampoo bottle on its side, a bridge between the soap and the sponge
    k.put(1.6, -.42, -3.6, .1, 0, PI / 2); k.lathe(0, 0, 0, [(0, -1.5), (.5, -1.5), (.6, -1.4), (.6, .7), (.5, .95), (.24, 1.05), (.24, 1.15), (.3, 1.15), (.3, 1.55), (.26, 1.6), (0, 1.6)], PAINT, '#7a4fd0', 28, gloss=2); k.lathe(0, -1.1, 0, [(.605, 0), (.605, 1.4)], PAINT, WHITE, 28); k.home(); k.text('no tears', 2.0, .19, -3.55, .3, .01, PAINT, '#7a4fd0', rot=(-PI / 2, -.1 + PI, 0), bev=0)
    # swim ring
    k.lathe(-1.9, -.3, -3.6, [(.82 + math.cos(a) * .3, math.sin(a) * .3) for a in np.linspace(0, 2 * PI, 17)][::-1], PAINT, '#ff5f4a', 36, gloss=2); [k.lathe(-1.9, -.3, -3.6, [(.82 + math.cos(a) * .305, math.sin(a) * .305) for a in np.linspace(0, 2 * PI, 17)][::-1], PAINT, WHITE, 5, a0=i * PI / 2, a1=i * PI / 2 + .55, gloss=2) for i in range(4)]
    k.den = 1.
    # bath rack across the top, with things on it, and a chain down to the sponge
    k.put(1.4, 2.35, 0); [k.box(x, 0, 0, .2, .1, 12.6, PLANKS, '#d9a066', .02, spin=1) for x in (-.55, -.28, 0, .28, .55)]; [k.box(0, -.09, z, 1.4, .09, .2, WOOD, '#b87f48', .02) for z in (-5.2, -1.9, 1.9, 5.2)]; k.home()
    k.lathe(1.35, 2.41, -2.4, [(0, 0), (.36, 0), (.38, .04), (.38, .6), (.35, .62), (.33, .52), (0, .5)], PAINT, '#f4ead2', 28, gloss=1.4); k.lathe(1.35, 3.0, -2.4, [(0, .22), (.05, .1), (.06, .02), (0, -.03)][::-1], PAINT, '#ffb347', 12, glow=2.5); k.point(1.35, 3.3, -2.4, 26, '#ffb060', .1); k.put(1.4, 2.41, 2.6, .3); k.box(0, .12, 0, .95, .2, 1.25, PAPER if False else PAINT, '#2f6d8f', .02); k.box(0, .13, 0, .88, .16, 1.27, PAINT, '#fbf6ea', .01); k.box(0, .21, 0, .97, .03, 1.27, PAINT, '#2f6d8f', .01); k.text('HOW TO SWIM', 0, .228, 0, .15, .01, PAINT, Y, rot=(-PI / 2, PI / 2, 0), bev=0); k.home()
    k.ghost = 0; [k.lathe(.62, y, .0, [(.05 + math.cos(a) * .014, math.sin(a) * .014) for a in np.linspace(0, 2 * PI, 7)][::-1], METAL, STEEL, 10, rot=(PI / 2, 0, (i % 2) * PI / 2)) for i, y in enumerate(np.arange(.06, 2.3, .085))]; k.lathe(.62, .0, 0, [(0, 0), (.24, 0), (.2, .12), (.06, .15), (0, .15)], PAINT, INK, 22)
    k.den = .6
    # taps at the end
    CH = '#dfe6ea'; k.tube([(-10.0, 2.9, 0), (-10.0, 4.6, 0), (-9.4, 5.3, 0), (-8.4, 5.3, 0), (-7.7, 4.9, 0), (-7.6, 4.2, 0)], .4, METAL, CH, 22, smooth=2, gloss=1.8)
    for s, c in ((-1, '#2f8fd0'), (1, '#d8362a')): k.put(-10.0, 3.0, s * 1.9); k.lathe(0, 0, 0, [(0, 0), (.42, 0), (.42, .1), (.2, .2), (.2, .7), (.26, .74), (.26, .95), (0, 1.0)], METAL, CH, 24, gloss=1.8); [k.box(math.cos(a) * .42, .84, math.sin(a) * .42, .6, .2, .2, METAL, CH, .09, rot=(0, -a, 0), seg=4, gloss=1.8) for a in (.3, .3 + PI / 2, .3 + PI, .3 + 3 * PI / 2)]; k.lathe(0, 1.0, 0, [(.17, 0), (.15, .03), (0, .04)], PAINT, c, 20, gloss=2); k.home()
    # a phone someone left on the edge: the scoreboard. And a mat on the other side for whoever is out
    k.put(0, 3.0, -6.6, 0, -.12); k.box(0, 1.5, 0, 5.2, 2.75, .2, METAL, INK, .14, seg=5); k.box(0, 1.5, .1, 5.0, 2.55, .03, PAINT, '#0b0f14', .1, seg=4, gloss=3); k.home(); k.info['tv'] = [0, 4.505, -6.65, 4.5, 2.25, 0, -.12]
    k.box(0, 3.06, 6.65, 6.4, .12, 1.5, ROUGH, '#2f9583', .05, seg=3); [k.box(-2.6 + i * 1.04, 3.13, 6.65, .3, .03, 1.42, ROUGH, WHITE, .01) for i in range(6)]; k.info['stands'] = [[x, 3.14, 6.6, 0] for x in (-2, -1.2, -.4, .4, 1.2, 2)]
    # the room round it, big and soft
    R = 17.5; k.room(-R, -13.5, R, 13.5, 15, (TILE, '#7fb8b4', dict(gloss=1.2)), {w: [(0, 9, (TILE, '#8fd0c8', dict(gloss=1.3))), (9, 9.6, (PAINT, '#ffc81f')), (9.6, 15, (PLASTER, '#fff4de'))] for w in 'nesw'}, (PLASTER, '#fff4de'), {}, (None, None, None)) if False else None
    k.den = .16
    for w, a, b in (('n', (-R, -13.5), (R, -13.5)), ('e', (R, -13.5), (R, 13.5)), ('s', (R, 13.5), (-R, 13.5)), ('w', (-R, 13.5), (-R, -13.5))):
        for y0, y1, m in ((-6, 7.5, (MOSAIC, '#8fd0c8', dict(gloss=1.2, size=SIZE[MOSAIC] * 6))), (7.5, 8.2, (PAINT, '#ff8a5c')), (8.2, 15, (PAINT, '#fff1d8', dict(size=5)))): k.quad((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), m, 4, 2)
    k.quad((-R, 15, -13.5), (R, 15, -13.5), (R, 15, 13.5), (-R, 15, 13.5), (PAINT, '#fff1d8', dict(size=5)), 2, 2); k.quad((-R, -6, 13.5), (R, -6, 13.5), (R, -6, -13.5), (-R, -6, -13.5), (TILE, '#5f8f9a', dict(size=5)), 2, 2)
    k.put(9.5, 8.5, -13.4); k.box(0, 0, 0, 6.4, 6.0, .3, WOOD, WHITE, .1); k.box(0, 0, .1, 5.8, 5.4, .16, PAINT, '#bfe6ff', 0, glow=.75); k.box(0, 0, .2, .2, 5.4, .1, WOOD, WHITE, .03); k.box(0, 0, .2, 5.8, .2, .1, WOOD, WHITE, .03); k.home()
    k.put(-13.6, 3.0, 8.5); [k.lathe(0, i * 1.1, 0, [(0, 0), (1.5 - i * .05, 0), (1.6 - i * .05, .2), (1.6 - i * .05, .9), (1.5 - i * .05, 1.1), (0, 1.1)], ROUGH, ('#ff9ec4', '#fbf6ec', '#8fd6f2')[i], 26) for i in range(3)]; k.home()
    k.den = 1.
    for p in ((-1.7, .02, .8), (1.5, .02, -.9), (-5.6, -.05, 2.5), (4.9, .1, -2.7), (-4.4, .19, -2.1), (-1.2, -.15, 3.7)): pad(k, *p)
    pad(k, 1.4, 2.41, .3, True); pad(k, 0, 3.12, 6.9); k.info['boxpads'] = [7]
    k.area(9.5, 8.5, -12.9, 5.6, 5.2, 900, '#e6f4ff', (-.45, -.55, .9)); k.area(0, 14.6, 0, 12, 9, 900, '#fff3e0'); k.point(-6, 7, 8, 90, '#ffd9a8', .5)
    k.info.update(bg='#bfe0dc', sky='', spawn=[0, .02, 0], spawns=[[-1.6, .02, -.8], [1.2, .02, .9], [-5.0, -.05, 2.1], [4.4, .1, -2.3], [-1.6, .02, 1.0], [-4.6, .19, -2.4]], kill=-1.05, water=-.8, tide=[-.8, 3.4], ceil=14, ambient=('#e8f2f4', .35), expo=1.4, amb='#c8d6d2', range=3.4)
    return k
