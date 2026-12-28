# The depot: where you land. Crew's own place, so it is clean. Computer in the middle, job posters on the left.
from parts import *
def make():
    k = Kit('lobby'); X, Z, H = 4.4, 3.8, 3.5; GREEN = '#2f9583'; CEIL = '#e9dcc0'
    tile = (TILE, GREEN, dict(gloss=1.2)); up = (PLASTER, '#fbf1dc'); rail = 1.12
    k.room(-X, -Z, X, Z, H, (CONCRETE, '#d6d3cc', dict(gloss=1.6)), {w: [(0, rail, tile), (rail, H, up)] for w in 'nesw'}, (PLANKS, '#e2cfae'), {'s': [(2.4, 6.4, 0, 2.7)], 'n': [(6.35, 8.15, 1.35, 2.6)]}, (None, None, None)); k.on(None)
    for a, b in (((-X, -Z), (X, -Z)), ((X, -Z), (X, Z)), ((-X, Z), (-X, -Z)), ((X, Z), (2.0, Z)), ((-2.0, Z), (-X, Z))): # trim where the tile stops, and skirting
        L = math.dist(a, b); cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; hz = abs(a[0] - b[0]) > .1; k.box(cx, rail, cz, L if hz else .05, .055, .05 if hz else L, WOOD, '#a87f55', .015); k.box(cx, .05, cz, L if hz else .035, .1, .035 if hz else L, WOOD, '#a87f55', .01)
    for x in (-2.9, -.95, .95, 2.9): k.box(x, H - .11, 0, .16, .22, Z * 2, WOOD, '#a87f55', .02, spin=1) # beams
    # roll-up door with a gap of evening light
    k.put(0, 0, Z); k.box(0, 1.62, .06, 4.0, 2.2, .05, SLATS, '#e8b21c', .004); k.box(0, .52, .06, 4.05, .07, .09, METAL, INK, .015); [k.box(s * 2.04, 1.38, .0, .1, 2.76, .14, METAL, INK, .015) for s in (-1, 1)]; k.lathe(0, 2.82, -.12, [(0, -2.15), (.17, -2.15), (.17, 2.15), (0, 2.15)], METAL, '#d9a414', 22, rot=(0, 0, PI / 2)); k.home()
    k.box(0, -.02, Z + 1.2, 6, .04, 2.6, CONCRETE, '#b99f86', 0); k.box(0, 1.2, Z + 2.5, 7, 3, .05, PAINT, '#ff9a4d', 0, glow=.35)
    # window over the bench
    k.put(2.85, 1.975, -Z); [k.box(0, s * .65, 0, 1.92, .09, .14, WOOD, '#a87f55', .02) for s in (-1, 1)]; [k.box(s * .93, 0, 0, .09, 1.3, .14, WOOD, '#a87f55', .02) for s in (-1, 1)]; k.box(0, 0, -.02, .045, 1.22, .05, WOOD, '#a87f55', .01); k.box(0, .1, -.02, 1.8, .045, .05, WOOD, '#a87f55', .01); k.box(0, 0, -.35, 3.4, 2.4, .03, PAINT, '#ffb35c', 0, glow=.5); k.home()
    # the sign
    k.text('SPOTLESS', -.15, 2.72, -Z + .05, .84, .1, PAINT, Y, bev=.014, gloss=1.4); neon(k, [(-2.15, 2.24, -Z + .07), (1.85, 2.24, -Z + .07)], '#ff5a3c', .016, 2.4, 0); [k.box(x, 2.24, -Z + .03, .05, .07, .06, METAL, INK, .01) for x in (-2.1, -.15, 1.8)]
    # ---- the computer: a chunky desk at monkey height ----
    k.put(0, 0, -2.35); k.box(0, .15, -.02, 1.5, .3, .7, WOOD, '#cf9c66', .03); k.box(0, .325, 0, 1.66, .05, .82, WOOD, '#e8bb84', .018); [k.box(s * .52, .15, .34, .4, .2, .02, WOOD, '#e8bb84', .012) for s in (-1, 1)]; [k.ball(s * .52, .15, .365, .022, METAL, STEEL, 10) for s in (-1, 1)]
    k.box(0, .74, -.17, .86, .68, .5, PAINT, '#e9dfc4', .06, seg=4); k.box(0, .74, -.42, .6, .5, .2, PAINT, '#ddd2b4', .05, seg=3); k.box(0, .765, .075, .74, .54, .03, PAINT, '#cfc3a3', .03, seg=3); k.box(0, .775, .087, .655, .45, .02, PAINT, '#101a14', .02, seg=3) # screen sits at z=.098
    k.box(.31, .445, .082, .09, .022, .02, PAINT, '#d8362a', .005); [k.box(-.3 + i * .05, .445, .082, .03, .014, .012, PAINT, INK, .003) for i in range(5)]
    [k.box(s * .445, .9 - i * .035, -.18, .012, .014, .3, PAINT, '#a99e80', .003) for i in range(8) for s in (-1, 1)]
    k.box(-.62, .47, -.12, .2, .24, .3, PAINT, '#e9dfc4', .03, seg=3); k.box(-.62, .53, .035, .15, .014, .012, PAINT, INK, .003); k.box(-.62, .44, .035, .06, .03, .014, PAINT, '#58b52a', .006)
    k.ghost = 1; k.box(0, .372, .27, .94, .045, .32, PAINT, '#d6cbab', .018, seg=3, rot=(.12, 0, 0)) # keyboard tray, keys are live
    k.ghost = 0
    k.home(); bucket(k, .66, .35, -2.46, .62, '#3aa0d8'); sponge(k, .7, .35, -2.22, .7, .4); [k.cyl(.64 + i * .02, .5 + abs(i) * .02, -2.46 + i * .01, .006, .26, PAINT, c, 6, rot=(.1 * i, 0, -.12 * i)) for i, c in ((-1, '#d8362a'), (0, '#1d3fbf'), (1, INK))]
    k.put(0, 0, -1.55); k.lathe(0, 0, 0, [(0, .16), (.2, .16), (.245, .13), (.25, .09), (.24, .05), (.2, .02), (0, .02)][::-1], VINYL, '#d8362a', 24); k.home()
    # ---- job board on the left: three frames, a button under each ----
    k.put(-X, 0, 0, PI / 2)
    for i in range(3):
        x = -1.62 + i * 1.62; k.box(x, 1.42, .035, 1.36, 1.02, .07, WOOD, '#a87f55', .025); k.box(x, 1.42, .074, 1.2, .86, .012, PAINT, WHITE, .004); k.box(x, .6, .09, .5, .34, .18, METAL, Y, .03, seg=3); k.lathe(x, .6, .18, [(.135, 0), (.135, .015), (.125, .022), (.118, .015)], METAL, INK, 26, rot=(PI / 2, 0, 0))
    k.box(0, 2.35, .05, 2.5, .36, .08, METAL, INK, .03); k.text('PICK A JOB', 0, 2.35, .095, .26, .03, PAINT, Y, bev=.004, glow=.5); k.home()
    k.info['jobs_at'] = [[-X + .085, 1.42, -(-1.62 + i * 1.62)] for i in range(3)]
    # ---- right side: lockers, bench, stuff to climb ----
    lockers(k, X - .26, .95, 5, -PI / 2, (GREEN, '#e8b21c', '#d8482f', '#2f6d8f', '#e9dcc0'), open_=(3,)); k.put(X - .95, 0, .95, PI / 2); k.box(0, .36, 0, 1.9, .06, .32, PLANKS, '#e8c08c', .02); [k.box(s * .75, .17, 0, .06, .34, .26, METAL, INK, .01) for s in (-1, 1)]; k.home()
    crate(k, 3.75, 0, -3.1, .72, .12); crate(k, 3.0, 0, -3.3, .5, -.2); crate(k, 3.85, .72, -3.2, .46, -.35); crate(k, 3.2, 0, -2.45, .38, .5); tyre(k, 3.9, .11, -1.95, .36, .22, None); tyre(k, 3.92, .33, -1.93, .36, .22, (.4, 0, 0)); tyre(k, 3.88, .55, -1.96, .35, .22, (.9, 0, 0))
    # platform along the back left, a pipe to swing on, a rope of bunting
    k.box(-3.35, 1.72, -3.1, 2.1, .1, 1.4, PLANKS, '#e8c08c', .012); [k.box(x, .86, -2.46, .11, 1.68, .11, WOOD, '#a87f55', .015, spin=1) for x in (-4.3, -2.4)]; ladder(k, -2.75, -2.32, 1.85, 0); [k.tube([(-4.35, 2.25, -2.44), (-3.1, 2.25, -2.44)], .022, METAL, Y, 8)]; [k.tube([(x, 1.77, -2.44), (x, 2.25, -2.44)], .018, METAL, Y, 8) for x in (-4.3, -3.7, -3.1)]
    k.put(-3.7, 1.77, -3.2, .3); k.box(0, .09, 0, .95, .18, .5, VINYL, '#2f6d8f', .06, seg=3); k.box(.05, .2, .02, .3, .1, .38, ROUGH, '#f4ead2', .045, seg=3); k.home(); lamp_dome(k, -3.6, 2.75, -2.9, '#d8482f', H, .2, 14)
    k.tube([(-1.2, 2.55, 1.4), (4.38, 2.55, 1.4)], .035, METAL, '#d8482f', 10); [k.tube([(x, 2.55, 1.4), (x, H, 1.4)], .015, METAL, INK, 6) for x in (-1.1, .95, 2.9)]; k.tube([(-1.2, 2.55, 1.4), (-1.2, 2.55, 3.78)], .035, METAL, '#d8482f', 10); k.ball(-1.2, 2.55, 1.4, .055, METAL, '#d8482f', 12)
    # giant bucket and sponge to jump about on, cone, mop
    bucket(k, -2.6, 0, 2.2, 3.1, Y, (.5, 0, 0)); sponge(k, -1.25, 0, 2.75, 4.2, .35); cone(k, -3.8, 3.2); cone(k, 1.75, 3.3, 0, .8); cone(k, 1.75, 3.3, .14, .8)
    shelf(k, 4.12, 3.05, 1.2, 1.7, .42, -PI / 2, 4); r = np.random.default_rng(4); cols = ['#3aa0d8', '#f060ad', '#58b52a', '#ff8a1f', '#e9dfc4', '#7a4fd0']
    for i in range(4):
        for j in range(5):
            y = .16 + (1.52) * i / 3; z = 3.05 - .45 + j * .2 + r.random() * .05
            if i < 3: (bottle if r.random() < .6 else tin)(k, 4.1 + (r.random() - .5) * .12, y, z, cols[r.integers(6)])
    k.put(3.0, 0, 3.55, 0, -.12); k.cyl(0, .75, 0, .014, 1.4, WOOD, '#e8c08c', 8); k.lathe(0, 0, 0, [(0, 0), (.13, 0), (.12, .06), (.03, .13), (0, .14)], ROUGH, WHITE, 16); k.home()
    # floor markings
    for i in range(9): k.put(-1.8 + i * .45, .002, 3.35); k.prism([(-.16, -.1), (.02, -.1), (.16, .1), (-.02, .1)], .003, PAINT, Y if i % 2 == 0 else INK, 0, m=RM((-PI / 2, 0, 0))); k.home()
    k.put(0, .002, .55); k.lathe(0, 0, 0, [(1.05, 0), (1.05, .003), (.97, .003), (.97, 0)], PAINT, Y, 48); k.home()
    # living in it: rug, sofa, bunting, the wall of fame
    k.put(0, .001, -1.75); k.lathe(0, 0, 0, [(1.3, 0), (1.3, .012), (1.22, .016), (0, .016)], ROUGH, '#d8583e', 48); k.lathe(0, .004, 0, [(1.08, 0), (1.08, .0145), (.98, .0145), (.98, 0)], ROUGH, '#f4ead2', 48); k.home()
    sofa(k, -4.4 + .55, 1.15, PI / 2, '#e58a2c', 1.5) if False else None; sofa(k, -.2, 3.05, PI, '#e58a2c', 1.7) if False else None
    k.put(X, 0, -1.0, -PI / 2); frame(k, .2, 2.0, .7, .9); k.text('EMPLOYEE', .2, 2.36, .05, .085, .006, PAINT, INK, bev=.001); k.text('OF THE MONTH', .2, 2.27, .05, .062, .006, PAINT, '#d8482f', bev=.001); k.box(.2, 1.97, .05, .42, .42, .008, PAINT, '#cfd6d2', 0); k.text('?', .2, 1.98, .056, .34, .006, PAINT, '#9aa5a0', bev=.001); k.text('still looking', .2, 1.65, .05, .06, .006, PAINT, INK, bev=.001)
    k.cyl(-.95, 2.3, .03, .2, .06, PAINT, WHITE, 32, rot=(PI / 2, 0, 0)); k.lathe(-.95, 2.3, .055, [(.205, -.03), (.215, 0), (.2, .02), (.19, .01)], METAL, '#d8482f', 32, rot=(PI / 2, 0, 0)); k.box(-.95, 2.35, .068, .012, .12, .006, PAINT, INK, 0); k.box(-.905, 2.3, .068, .1, .012, .006, PAINT, INK, 0); k.home()
    P5 = ['#d8482f', '#f4ead2', '#2f9583', Y, '#3aa0d8']; pennants(k, (-4.35, 3.1, 1.0), (4.35, 3.1, 1.0), 26, .32, P5); pennants(k, (-4.35, 3.15, -1.0), (4.35, 3.15, -1.0), 26, .28, P5[2:] + P5[:2])
    # light: warm lamps, a cool ceiling fill, late sun through door and window
    W1 = '#ffe6c4'; lamp_dome(k, 0, 2.6, -1.0, Y, H, .27, 34, W1); lamp_dome(k, -2.7, 2.5, .3, Y, H, .27, 32, W1); lamp_dome(k, 2.7, 2.5, -.2, Y, H, .27, 32, W1); lamp_dome(k, 1.2, 2.45, 2.7, Y, H, .27, 24, W1)
    k.area(0, .5, Z + 1.3, 3.8, 1.0, 60, '#ffab66', (0, .1, -1)); k.area(2.85, 2.0, -Z - .25, 1.7, 1.2, 60, '#ffc98a', (0, -.25, 1)); k.area(0, H - .32, 0, 7, 6, 130, '#e8efff'); k.point(-.15, 2.2, -Z + .3, 5, '#ff5a3c', .2)
    k.info.update(bg='#e8965a', spawn=[0, 0, 1.0], ceil=H, bounds=[-X, -Z, X, Z], fog=['#e9c89a', 0], ambient=('#dfe8ff', .22), expo=1.15, amb='#b9b6ae', range=3., screen=[0, .775, -2.35 + .0985, .6, .4], keys=[0, .397, -2.08, .12])
    return k
