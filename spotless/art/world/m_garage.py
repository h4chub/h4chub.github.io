# The old garage. One very sad ice cream van.
from parts import *
def make():
    k = Kit('garage'); X, Z, H = 3.9, 3.4, 3.0; BLUE = '#3f7fb5'
    lo = (BRICK, '#5aa0cf', dict(gloss=.8)); up = (BRICK, '#f6ead6', dict(gloss=.6)); band = (PAINT, '#ffc81f')
    k.room(-X, -Z, X, Z, H, (CONCRETE, '#c9c8c4', dict(gloss=1.5)), [(0, 1.05, lo, 'Walls'), (1.05, 1.15, band, 'Walls'), (1.15, 1.9, up, 'Walls'), (1.9, H, up, None)], (PLANKS, '#d8c6a6'), {'s': [(1.0, 4.6, 0, 2.45)], 'n': [(4.7, 6.9, 1.45, 2.45)]}, ('Floor', 'Walls', None))
    k.on(None); [k.box(x, H - .1, 0, .14, .2, Z * 2, METAL, '#c4552f', .015) for x in (-2.6, 0, 2.6)]; k.box(0, H - .26, 0, X * 2, .12, .1, METAL, '#c4552f', .01)
    # roller door, half up, evening outside. South wall runs from +X to -X, so 1.0..4.6 is x 2.9..-0.7
    k.put(1.1, 0, Z); k.on('Roller door'); k.box(0, 1.72, .05, 3.6, 1.5, .05, SLATS, '#e9e2d2', .004); k.box(0, .96, .05, 3.62, .08, .1, METAL, '#c4552f', .015); k.on(None); [k.box(s * 1.84, 1.25, 0, .1, 2.5, .14, METAL, '#c4552f', .015) for s in (-1, 1)]; k.lathe(0, 2.62, -.12, [(0, -1.95), (.16, -1.95), (.16, 1.95), (0, 1.95)], METAL, '#d9d0bd', 22, rot=(0, 0, PI / 2)); k.home()
    k.box(1.1, -.02, Z + 1.7, 8, .04, 3.4, CONCRETE, '#b7a493', 0); k.box(1.1, 1.2, Z + 3.4, 12, 4, .05, PAINT, '#ff9d57', 0, glow=.5); k.box(1.1, .35, Z + 3.0, 12, .7, .05, PAINT, '#7a4a52', 0, glow=.08)
    k.put(-X + 5.8, 1.95, -Z); [k.box(0, s * .5, 0, 2.3, .08, .14, METAL, '#c4552f', .015) for s in (-1, 1)]; [k.box(x, 0, 0, .06, 1.0, .1, METAL, '#c4552f', .01) for x in (-1.12, -.37, .37, 1.12)]; k.box(0, 0, -.4, 3.4, 2.0, .03, PAINT, '#ffbe80', 0, glow=.38); k.home()
    # the van, with a soft serve on the roof
    van(k, -.75, -.75, .1, '#f58fb4', '#fff3dc', name='SOFT SERVE', sub='NO REFUNDS', size=.275); k.on('Van'); k.put(-.75, 0, -.75, .1); k.box(-.92, 1.47, .815, 1.0, .02, .02, METAL, STEEL, .005) if False else None
    k.put(-1.25, 1.93, -.7, .1); k.lathe(0, 0, 0, [(0, 0), (.13, 0), (.155, .02), (.24, .4), (.26, .4), (.26, .47), (.2, .48)], PEG, '#e9ad5c', 20); sp = [(math.cos(a) * r, .5 + a / 21 * .5, math.sin(a) * r) for a in np.linspace(0, 21, 90) for r in [.2 * (1 - a / 21) ** .8]]; k.tube(sp, [.085 * (1 - i / 89) ** .6 + .012 for i in range(90)], PAINT, '#fffaf0', 9, gloss=1.6); k.lathe(0, .44, 0, [(0, 0), (.235, 0), (.22, .1), (.1, .3), (0, .45)], PAINT, '#fffaf0', 18); k.ball(0, 1.03, 0, .055, PAINT, '#e0322f', 12, gloss=2); k.home()
    # bench, pegboard and tools on the right
    k.on('Workbench'); k.put(X - .36, 0, -.55, -PI / 2); k.box(0, .74, 0, 2.3, .075, .68, WOOD, '#e8bb84', .015); k.box(0, .22, 0, 2.14, .05, .56, WOOD, '#e8bb84', .01); [k.box(a * 1.06, .36, b * .26, .09, .72, .09, METAL, BLUE, .012) for a in (-1, 1) for b in (-1, 1)]; k.box(.55, .6, .29, .9, .17, .04, METAL, BLUE, .01); k.box(.55, .6, .32, .22, .03, .03, METAL, STEEL, .01)
    k.box(-.8, .82, .12, .18, .1, .26, METAL, '#3b6fa0', .02); k.box(-.8, .9, .22, .2, .12, .05, METAL, '#3b6fa0', .012); k.box(-.8, .9, .05, .2, .12, .05, METAL, '#3b6fa0', .012); k.tube([(-.8, .85, .22), (-.8, .85, .38)], .016, METAL, STEEL, 8); k.tube([(-.9, .85, .37), (-.7, .85, .37)], .009, METAL, STEEL, 6); k.home()
    k.put(X - .015, 0, -.55, -PI / 2); k.on('Tools'); k.box(0, 1.42, .015, 2.2, .95, .03, PEG, '#f0c98a', .008)
    def spanner(x, y, l, a, c=STEEL): m = Mat.Translation((x, y, .055)) @ RM((0, 0, a)); k.prism([(-.016, -l / 2), (.016, -l / 2), (.016, l / 2), (-.016, l / 2)], .014, METAL, c, .004, m=m); [k.prism([(math.cos(t) * .036, s * l / 2 + math.sin(t) * .036) for t in np.linspace(s * 1.95, s * 1.95 + s * 5.4 * (1 if s > 0 else 1), 13)][::1 if s > 0 else -1] + [(0, s * (l / 2 - .005))][::1], .016, METAL, c, .004, m=m) for s in (1, -1)]
    [spanner(-.9 + i * .11, 1.55 - i * .012, .3 - i * .025, .05) for i in range(5)]
    for i, (x, c) in enumerate(((-.2, '#e0322f'), (-.1, '#ffc81f'), (0, '#58b52a'), (.1, '#2f8fd0'))): k.cyl(x, 1.66, .06, .017, .11, PAINT, c, 10); k.cyl(x, 1.54, .06, .006, .16, METAL, STEEL, 6)
    k.box(.36, 1.62, .06, .025, .26, .03, WOOD, '#e8bb84', .008); k.box(.36, 1.76, .06, .16, .05, .05, METAL, INK, .012); k.prism([(.5, 1.5), (.62, 1.56), (.98, 1.63), (.98, 1.72), (.62, 1.76), (.52, 1.74)], .012, METAL, STEEL, .002, m=Mat.Translation((0, 0, .055))); k.box(.56, 1.63, .058, .15, .15, .03, WOOD, '#d8482f', .02); k.lathe(-.55, 1.2, .06, [(.1, -.02), (.12, 0), (.1, .02), (.085, 0), (.1, -.02)], ROUGH, INK, 20, rot=(PI / 2, 0, 0)); k.lathe(.3, 1.2, .06, [(.085, -.02), (.105, 0), (.085, .02), (.07, 0), (.085, -.02)], ROUGH, '#ff8a1f', 20, rot=(PI / 2, 0, 0)); k.home()
    # tool chest, drums, tyres, shelf
    k.on('Tool chest'); k.put(3.2, 0, 1.55, -PI / 2 - .1); k.box(0, .5, 0, .82, .82, .46, METAL, '#d8362a', .02, gloss=1.6); [(k.box(0, .2 + i * .165, .235, .75, .145, .02, METAL, '#e2473a', .006, gloss=1.6), k.box(0, .24 + i * .165, .255, .5, .022, .025, METAL, STEEL, .008)) for i in range(5)]; k.box(0, .92, 0, .86, .025, .5, ROUGH, INK, .008); [k.lathe(a * .33, .05, b * .17, [(0, -.02), (.05, -.02), (.05, .02), (0, .02)], ROUGH, INK, 14, rot=(0, 0, PI / 2)) for a in (-1, 1) for b in (-1, 1)]; k.home()
    k.on('Drums'); barrel(k, -3.45, 2.85, '#2f8fd0'); barrel(k, -2.8, 2.98, '#58b52a'); barrel(k, -3.4, 2.15, '#ff8a1f')
    k.on('Tyres'); tyre(k, 3.35, .12, -2.85, .37, .23); tyre(k, 3.38, .35, -2.82, .37, .23, (.6, 0, 0)); tyre(k, 2.62, .36, -3.12, .36, .22, (0, PI / 2 - PI / 2, 0) if False else (.35, PI / 2 - .22, 0), None)
    k.on('Shelves'); shelf(k, -3.63, .55, 1.9, 1.85, .46, PI / 2, 4, '#c4552f'); r = np.random.default_rng(9); C = ['#3aa0d8', '#e0322f', '#58b52a', '#ffc81f', '#e9dfc4', '#7a4fd0', '#ff8a1f']; k.on(None)
    for i in range(3):
        for j in range(6):
            y = .16 + 1.67 * i / 3; z = .55 - .78 + j * .31 + r.random() * .06; q = r.random()
            if q < .55: tin(k, -3.62, y, z, C[r.integers(7)], 1.25)
            elif q < .8: bottle(k, -3.62, y, z, C[r.integers(7)], 1.2, False)
            else: k.put(-3.62, y, z, r.random()); k.box(0, .1, 0, .24, .2, .2, WOOD, '#d9b483', .006); k.home()
    k.put(-3.6, 1.83, .4, .2); k.box(0, .13, 0, .36, .26, .26, WOOD, '#d9b483', .006); k.box(0, .262, 0, .05, .004, .26, PAINT, '#c9a878', 0); k.home()
    k.on(None); k.put(-X + .02, 2.35, -1.6, PI / 2); k.text('GARY\'S', 0, .12, .03, .42, .05, PAINT, '#d8362a', bev=.008); k.text('GARAGE', 0, -.22, .03, .3, .05, PAINT, '#2f6d8f', bev=.006); k.home()
    k.put(-1.2, .001, 1.9); [k.quad((-1.9 + i * 0, 0, s * .0 + .04), (3.4, 0, .04), (3.4, 0, -.04), (-1.9, 0, -.04), (PAINT, '#ffc81f'), 4, 1) for i, s in ((0, 1),)] if False else None; k.home()
    tube_light(k, -.8, 2.62, .9, 1.4, 0, 60, '#f3f7ff', H); tube_light(k, .9, 2.62, -1.4, 1.4, 0, 60, '#f3f7ff', H); lamp_dome(k, 3.1, 2.1, -.55, '#58a05a', H, .22, 20, '#ffe0b0')
    k.area(1.1, .55, Z + .7, 3.4, .95, 150, '#ffab66', (0, -.05, -1)); k.area(-X + 5.8, 1.95, -Z - .3, 2.1, .9, 60, '#ffcf98', (0, -.3, 1)); k.area(0, H - .3, 0, 6.5, 5.5, 70, '#e8efff'); k.sun((.35, -.2, -1), 1.6, '#ff9d57', .05)
    k.info.update(bg='#d98a58', spawn=[1.6, 0, 2.0], ceil=H, bounds=[-X, -Z, X, Z], ambient=('#dfe6ff', .24), range=4., expo=.92, amb='#a9a7a4', dirt=dict(dust='#a08f74', grime='#1c1612', slime='#74991c'), mix={'any': [.5, .38, .1], 'Floor': [.5, .42, .12], 'Van': [.6, .4, .16], 'Wheels': [.6, .5, 0], 'Walls': [.4, .22, .08], 'Tools': [.55, .22, 0], 'Drums': [.5, .35, .25]}, clumps=[46, .5])
    return k
