# The drained pool. The pit floor is y = 0, the deck is one good climb up.
from parts import *
def make():
    k = Kit('pool'); X, Z, D, H = 5.3, 4.3, 1.35, 3.3; PX, PZ = 3.0, 2.1; TEAL = '#4fc3c7'; DEEP = '#1f6fae'; SAND = '#f3e6cb'; CORAL = '#f0644a'
    pit = (MOSAIC, TEAL, dict(gloss=1.6)); k.room(-PX, -PZ, PX, PZ, D, pit, [(0, .16, (MOSAIC, DEEP, dict(gloss=1.6))), (.16, D - .2, pit), (D - .2, D, (MOSAIC, DEEP, dict(gloss=1.6)))], None, job=('Pool floor', 'Pool walls', None))
    for x in (-1.5, 0, 1.5): k.on('Pool floor'); k.put(x, .003, 0); k.quad((-.13, 0, 1.5), (.13, 0, 1.5), (.13, 0, -1.5), (-.13, 0, -1.5), (MOSAIC, '#174f86', dict(gloss=1.6)), 1, 4); [k.quad((-.4, 0, s * 1.5 + .11), (.4, 0, s * 1.5 + .11), (.4, 0, s * 1.5 - .11), (-.4, 0, s * 1.5 - .11), (MOSAIC, '#174f86', dict(gloss=1.6)), 2, 1) for s in (-1, 1)]; k.home()
    # deck, with a rounded lip round the pool
    dk = (TILE, SAND, dict(gloss=.9)); k.on('Deck')
    for a, b, c, d, n, m in ((-X, -Z, X, -PZ, 5, 2), (-X, PZ, X, Z, 5, 2), (-X, -PZ, -PX, PZ, 2, 3), (PX, -PZ, X, PZ, 2, 3)): k.quad((a, D, d), (c, D, d), (c, D, b), (a, D, b), dk, n, m)
    for s in (-1, 1): k.box(0, D, s * (PZ + .06), PX * 2 + .36, .07, .24, TILE, '#fff7e6', .03, seg=3, gloss=1.4); k.box(s * (PX + .06), D, 0, .24, .07, PZ * 2 + .0, TILE, '#fff7e6', .03, seg=3, gloss=1.4)
    # hall
    lo = (TILE, '#7fd4cf', dict(gloss=1.2)); mid = (TILE, CORAL, dict(gloss=1.2)); up = (PLASTER, '#fff4de')
    wins = [(.75, 3.15, .75, 2.75), (4.1, 6.5, .75, 2.75), (7.45, 9.85, .75, 2.75)]
    k.put(0, D, 0); k.room(-X, -Z, X, Z, H, None, [(0, .6, lo, 'Walls'), (.6, .75, mid, 'Walls'), (.75, 1.25, lo, 'Walls'), (1.25, H, up, None)], None, {'n': wins}, job=(None, 'Walls', None)); k.on(None)
    k.quad((-X, H, -Z), (X, H, -Z), (X, H, -1.1), (-X, H, -1.1), (SLATS, '#e6c89c'), 4, 2); k.quad((-X, H, 1.1), (X, H, 1.1), (X, H, Z), (-X, H, Z), (SLATS, '#e6c89c'), 4, 2)
    for s in (-1, 1): k.quad((-X, H, 1.1 * s), (-X, H + .45, 1.1 * s), (X, H + .45, 1.1 * s), (X, H, 1.1 * s), (PLASTER, '#fff4de'), 4, 1) if s < 0 else k.quad((X, H, 1.1), (X, H + .45, 1.1), (-X, H + .45, 1.1), (-X, H, 1.1), (PLASTER, '#fff4de'), 4, 1)
    k.quad((-X, H, 1.1), (-X, H, -1.1), (-X, H + .45, -1.1), (-X, H + .45, 1.1), (PLASTER, '#fff4de'), 2, 1); k.quad((X, H, -1.1), (X, H, 1.1), (X, H + .45, 1.1), (X, H + .45, -1.1), (PLASTER, '#fff4de'), 2, 1)
    k.box(0, H + .5, 0, X * 2, .02, 2.2, PAINT, '#d9f0ff', 0, glow=.75); [k.box(-X + .9 + i * 1.77, H + .4, 0, .07, .1, 2.2, METAL, WHITE, .01) for i in range(6)]; k.box(0, H + .4, 0, X * 2, .08, .06, METAL, WHITE, .01)
    for a, b, c, d in wins:
        cx = -X + (a + b) / 2; w = b - a; cy = (c + d) / 2; h = d - c
        for s in (-1, 1): k.box(cx, cy + s * h / 2, -Z, w + .1, .09, .2, PAINT, WHITE, .02); k.box(cx + s * w / 2, cy, -Z, .09, h + .1, .2, PAINT, WHITE, .02); k.box(cx + s * w / 6, cy, -Z - .02, .04, h, .05, PAINT, WHITE, .008)
        k.box(cx, cy + .3, -Z - .02, w, .04, .05, PAINT, WHITE, .008)
    k.box(0, 1.9, -Z - 2.5, 14, 7, .05, PAINT, '#bfe6ff', 0, glow=.42); [k.box(q * 7, 1.9, -Z - 1.2, .05, 7, 2.6, PAINT, '#bfe6ff', 0, glow=.42) for q in (-1, 1)]; k.box(0, -.4, -Z - 1.3, 14, .05, 2.6, PAINT, '#8fc26a', 0, glow=.2)
    for i, (x, r, c) in enumerate(((-4.6, 1.0, '#6fae4f'), (-2.7, .8, '#84c25c'), (-.6, 1.05, '#5f9e4a'), (1.6, .85, '#7ab955'), (3.9, 1.1, '#69a94e'))): k.ball(x, .5, -Z - 1.7, r, PAINT, c, 18, sy=.9, glow=.09)
    for s in (-1, 1): # tie beams
        k.box(0, H - .1, s * 1.18, X * 2, .2, .16, WOOD, '#c9a06b', .02)
    k.home()
    # columns on the four corners of the deck
    for x in (-1, 1):
        for z in (-1, 1): k.on('Columns'); k.lathe(x * 3.75, D, z * 2.95, [(.24, 0), (.24, .1), (.19, .14), (.185, 1.3)], TILE, CORAL, 24, uv=None, gloss=1.3); k.on(None); k.lathe(x * 3.75, D, z * 2.95, [(.185, 1.3), (.2, 1.32), (.2, 1.38), (.18, 1.4), (.175, H - .3), (.25, H - .2), (.25, H)], PLASTER, '#fff4de', 24)
    # the slide: a tower on the left, a chute that swings into the pool
    k.on('Slide'); pts = [Vec(p) for p in ((-3.95, D + 1.28, -.75), (-3.55, D + 1.26, -.75), (-3.1, D + 1.0, -.72), (-2.55, D + .58, -.55), (-2.1, D + .1, -.15), (-1.95, D - .45, .4), (-1.75, .42, .95), (-1.35, .2, 1.2), (-.95, .17, 1.22))]
    for _ in range(3): q = [pts[0]]; [q.extend((a.lerp(b, .25), a.lerp(b, .75))) for a, b in zip(pts, pts[1:])]; pts = q + [pts[-1]]
    pts = pts[::2] + [pts[-1]]; bm = bmesh.new(); prof = [(math.sin(a) * .34, .3 - math.cos(a) * .3) for a in np.linspace(-1.75, 1.75, 11)]; prof = prof + [(prof[-1][0] + .05, prof[-1][1] + .012), (prof[-1][0] + .055, prof[-1][1] - .03)] + [(math.sin(a) * .375, .3 - math.cos(a) * .335) for a in np.linspace(1.62, -1.62, 11)] + [(prof[0][0] - .055, prof[0][1] - .03), (prof[0][0] - .05, prof[0][1] + .012)]; rows = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); side = t.cross(Vec((0, 1, 0))).normalized(); u = side.cross(t); rows.append([bm.verts.new(p + side * a + u * b) for a, b in prof])
    n = len(prof); [bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j])) for A, B in zip(rows, rows[1:]) for j in range(n)]; [bm.faces.new((r[j], r[j + 1], r[n - 2 - j - 0], r[(n - 1 - j) % n])) for r in (rows[0], rows[-1]) for j in range(0)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.ensure_lookup_table(); k.add(bm, PAINT, '#ffc02e', gloss=2.4)
    k.box(-4.25, D + 1.2, -.75, .8, .09, .95, PLANKS, '#f07a3c', .02); [k.tube([(x, D, z), (x, D + 1.95, z)], .032, METAL, '#2f8fd0', 10) for x in (-4.6, -3.9) for z in (-1.18, -.32)]; [k.tube([(-4.6, D + 1.93 - j * .32, z), (-3.9, D + 1.93 - j * .32, z)], .022, METAL, '#2f8fd0', 8) for z in (-1.18, -.32) for j in (0, 1)]; ladder(k, -4.25, -.26, 1.22, 0, .5, '#2f8fd0', y=D)
    k.tube([(-1.75, 0, .95), (-1.75, .36, .95)], .035, METAL, '#2f8fd0', 10); k.tube([(-2.55, D, -.5), (-2.55, D + .5, -.5)], .03, METAL, '#2f8fd0', 8) if False else None
    # diving board at the far end, lifeguard's chair on the right
    k.on('Diving board'); k.box(3.95, D + .2, 0, .5, .4, .62, TILE, '#fff7e6', .03, gloss=1.3); k.box(3.1, D + .46, 0, 2.3, .055, .46, ROUGH, '#2f8fd0', .025, seg=3); k.box(3.1, D + .491, 0, 2.2, .006, .3, ROUGH, WHITE, .002); [k.tube([(4.2, D + .45, s * .29), (4.2, D + .95, s * .29), (3.35, D + .95, s * .29), (3.35, D + .47, s * .29)], .019, METAL, STEEL, 8, smooth=2) for s in (-1, 1)]
    k.on('Lifeguard chair'); k.put(4.55, D, 2.35, -PI / 2 - .35)
    for a in (-1, 1): k.tube([(a * .4, 0, .42), (a * .27, 1.2, .2)], .032, WOOD, WHITE, 8); k.tube([(a * .4, 0, -.42), (a * .27, 1.95, -.22)], .032, WOOD, WHITE, 8); k.box(a * .3, 1.42, 0, .06, .05, .5, WOOD, WHITE, .012)
    k.box(0, 1.2, 0, .62, .05, .5, WOOD, CORAL, .015); [k.box(0, 1.42 + i * .17, -.21, .56, .12, .035, WOOD, CORAL if i % 2 == 0 else WHITE, .012, rot=(-.08, 0, 0)) for i in range(3)]; [k.box(0, .28 + i * .3, .37 - i * .055, .72 - i * .07, .045, .09, WOOD, WHITE, .012) for i in range(3)]; k.home()
    # steps out of the pit, chrome rails
    k.on('Steps')
    for i in range(3): k.box(2.35, (i + 1) * .3 - .15, 1.95 - .42 * (2 - i) - .0, 1.0, .3, .46, MOSAIC, '#7fdad8', .02, gloss=1.5)
    for s in (-1, 1): k.tube([(2.35 + s * .54, .06, .92), (2.35 + s * .54, .72, .92), (2.35 + s * .54, 1.85, 2.2), (2.35 + s * .54, 1.85, 2.5), (2.35 + s * .54, D, 2.5)], .024, METAL, STEEL, 10, smooth=2)
    k.on('Rings'); T = lambda x, y, z, r, a, c1, c2, rot: [k.put(x, y, z, *rot), [k.lathe(0, 0, 0, [(r + math.cos(t) * a, math.sin(t) * a) for t in np.linspace(-PI, PI, 13)], VINYL, c1 if i % 2 == 0 else c2, 5, a0=i * PI / 4, a1=(i + 1) * PI / 4, gloss=1.6, uv=lambda L, c: (math.atan2(c.z, c.x) * .3, c.y)) for i in range(8)], k.home()]
    T(1.05, .1, -1.35, .36, .1, CORAL, WHITE, (.2, 0, 0)); T(-4.55, D + .1, 2.5, .36, .1, '#2f8fd0', '#ffd23e', (0, 0, 0)); T(-4.52, D + .29, 2.55, .33, .09, '#f060ad', WHITE, (.5, .05, .04)); T(4.98, D + 1.0, -.9, .3, .075, CORAL, WHITE, (0, 0, PI / 2 - .05))
    k.on('Benches'); [(k.box(x, D + .37, 3.8, 1.7, .055, .36, PLANKS, '#e8bb84', .015), [k.box(x + s * .65, D + .17, 3.8, .07, .34, .3, METAL, '#2f8fd0', .015) for s in (-1, 1)]) for x in (-2.0, 1.9)]
    # clutter that is just for looks
    k.on(None); k.put(0, D + 2.35, Z - .02, PI); k.text('NO BOMBING', 0, .12, .03, .5, .06, PAINT, CORAL, bev=.01); k.text('(unless nobody is looking)', 0, -.28, .02, .15, .03, PAINT, '#2f8fd0', bev=.004); k.home()
    k.put(X - .02, D + 2.0, .3, -PI / 2); k.text('1.35 m', 0, .25, .02, .28, .03, PAINT, DEEP, bev=.005); k.home()
    for x, z, s in ((-4.8, -3.8, 1.), (4.8, -3.8, 1.15), (4.8, 3.85, .9)):
        k.put(x, D, z, k=s); k.lathe(0, 0, 0, [(0, 0), (.15, 0), (.2, .32), (.22, .33), (.22, .37), (.18, .37), (.17, .33), (0, .32)], PAINT, CORAL, 20)
        k.ghost = 1
        for i in range(9): a = i * .7 + x; L = .75 + .2 * (i % 3); k.tube([(0, .3, 0), (math.cos(a) * L * .22, .3 + L * .55, math.sin(a) * L * .22), (math.cos(a) * L * .6, .3 + L * .75, math.sin(a) * L * .6)], [.012, .04, .06, .035, .004][:0] or .018, PAINT, '#4f9a45', 5, smooth=2); k.ball(math.cos(a) * L * .55, .3 + L * .74, math.sin(a) * L * .55, .13, PAINT, '#62b050' if i % 2 else '#4f9a45', 10, sy=.28)
        k.ghost = 0; k.home()
    k.sun((-.28, -.62, .74), 5.5, '#fff0cf', .02); k.area(0, D + H + .4, 0, X * 2, 2, 260, '#dff2ff'); [k.area(-X + (a + b) / 2, D + 1.75, -Z - .3, 2.3, 1.9, 60, '#d5eeff', (0, -.2, 1)) for a, b, c, d in wins]
    k.info.update(bg='#bfe6ff', over=.52, spawn=[0, 0, 1.0], ceil=D + H, bounds=[-X, -Z, X, Z], ambient=('#d8f0ff', .22), range=5., expo=.62, amb='#cfe6ee', dirt=dict(dust='#b7a582', grime='#3a3020', slime='#5c9a1b'), mix={'any': [.5, .3, .22], 'Pool floor': [.55, .3, .5], 'Pool walls': [.35, .25, .5], 'Slide': [.5, .32, .3], 'Walls': [.4, .2, .3], 'Deck': [.6, .32, .2]}, clumps=[60, .8])
    return k
