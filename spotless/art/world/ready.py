# The waiting rooms. Same bones, two moods: the crew's garage for cleaning, a boxing gym for PvP. Vote on the walls, type a code at the desk.
from parts import *
def ready(name):
    k = Kit(name); X, Z, H = 4.4, 3.6, 3.3; pvp = name == 'ring'
    c1, c2, trim, dark = ('#8f2a26', '#f1dfc2', Y, '#2a2226') if pvp else ('#2f7fb0', '#fbf1dc', '#ff8a3d', '#22384a')
    floor = (ROUGH, '#6b6268', dict(gloss=.8)) if pvp else (CONCRETE, '#d9d6cf', dict(gloss=1.6)); lo = (BRICK, c1, dict(gloss=.9)) if pvp else (TILE, c1, dict(gloss=1.3))
    k.room(-X, -Z, X, Z, H, floor, {w: [(0, 1.12, lo), (1.12, H, (PLASTER, c2))] for w in 'nesw'}, (PLANKS, '#8a6a58' if pvp else '#e2cfae'), {}, (None, None, None)); k.on(None)
    for a, b in (((-X, -Z), (X, -Z)), ((X, -Z), (X, Z)), ((X, Z), (-X, Z)), ((-X, Z), (-X, -Z))): L = math.dist(a, b); cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; hz = abs(a[0] - b[0]) > .1; k.box(cx, 1.12, cz, L if hz else .05, .06, .05 if hz else L, WOOD, trim, .015); k.box(cx, .05, cz, L if hz else .035, .1, .035 if hz else L, WOOD, dark, .01)
    for x in (-2.9, 0, 2.9): k.box(x, H - .1, 0, .16, .2, Z * 2, METAL if pvp else WOOD, dark if pvp else '#a87f55', .02, spin=1)
    desk(k); k.put(0, 0, -1.55); k.lathe(0, 0, 0, [(0, .16), (.2, .16), (.245, .13), (.25, .09), (.24, .05), (.2, .02), (0, .02)][::-1], VINYL, c1, 24); k.home()
    k.text('PVP' if pvp else 'CLEAN', -1.45, 2.72, -Z + .05, .72, .1, PAINT, trim, bev=.013, gloss=1.4); neon(k, [(-2.6, 2.28, -Z + .06), (-.3, 2.28, -Z + .06)], '#ff4a3a' if pvp else '#58d0ff', .016, 2.4, 0)
    k.put(2.2, 2.35, -Z); k.box(0, 0, .05, 2.5, 1.36, .1, PAINT, INK, .04, seg=3); k.box(0, 0, .1, 2.34, 1.2, .012, PAINT, '#101a14', .02); k.home(); k.info['tv'] = [2.2, 2.35, -Z + .112, 2.3, 1.16]
    # maps on the left wall, ways to play on the right
    k.put(-X, 0, 0, PI / 2); [vote_board(k, -1.62 + i * 1.62, '#a87f55' if not pvp else '#4a3a34', trim) for i in range(3)]; k.box(0, 2.35, .05, 2.6, .38, .08, METAL, INK, .03); k.text('WHERE', 0, 2.35, .095, .27, .03, PAINT, trim, bev=.004, glow=.5); k.home(); k.info['maps_at'] = [[-X + .085, 1.42, -(-1.62 + i * 1.62), PI / 2] for i in range(3)]
    if pvp:
        k.put(X, 0, 0, -PI / 2); [vote_board(k, -2.4 + i * 1.6, '#4a3a34', trim) for i in range(4)]; k.box(0, 2.35, .05, 2.6, .38, .08, METAL, INK, .03); k.text('HOW', 0, 2.35, .095, .27, .03, PAINT, trim, bev=.004, glow=.5); k.home(); k.info['modes_at'] = [[X - .085, 1.42, -2.4 + i * 1.6, -PI / 2] for i in range(4)]
        # gym: a heavy bag, ropes in the corners, somewhere to try a barrel
        for x, z in ((-3.5, 2.75), (3.5, 2.75)): k.put(x, .002, z); k.lathe(0, 0, 0, [(.46, 0), (.46, .02), (.4, .03), (0, .03)], METAL, INK, 32); k.lathe(0, .031, 0, [(.36, 0), (.36, .003), (.3, .003), (.3, 0)], PAINT, Y, 32, glow=.8); k.home()
        k.info['pads'] = [[-3.5, .04, 2.75], [3.5, .04, 2.75]]
        k.put(-1.9, 0, 1.6); k.lathe(0, .75, 0, [(0, 0), (.17, .02), (.19, .08), (.19, 1.0), (.17, 1.06), (0, 1.08)], VINYL, '#c8322a', 26); k.lathe(0, 1.05, 0, [(.193, 0), (.193, .14)], PAINT, WHITE, 26); [k.tube([(math.cos(a) * .15, 1.82, math.sin(a) * .15), (0, 2.25, 0)], .008, METAL, STEEL, 5) for a in (0, 2.1, 4.2)]; k.tube([(0, 2.25, 0), (0, H - .2, 0)], .012, METAL, STEEL, 6); k.home()
        k.put(2.3, 0, 1.2, .5); [k.box(0, .09 + i * .12, 0, 1.3 - i * .25, .12, .8 - i * .12, VINYL, ('#2f6d8f', '#c8322a')[i % 2], .03, seg=3) for i in range(3)]; k.home(); tyre(k, 1.7, .12, 2.3, .36, .22); tyre(k, 1.72, .35, 2.28, .36, .22, (.6, 0, 0))
        for s in (-1, 1): k.tube([(s * 1.05, 2.45, -1.0), (s * 1.05, 2.45, 3.5)], .03, METAL, '#c8322a', 10)
    else:
        van(k, 2.55, .75, PI / 2, '#ffc81f', '#fff3dc', name='GRIMPS', size=.42); k.on(None); bucket(k, 1.1, 0, 2.9, 2.0, '#d8482f'); sponge(k, -2.1, 0, 2.7, 3.4, .4); cone(k, 1.0, -.9, 0, .8); crate(k, -3.6, 0, 2.9, .66, .1); crate(k, -3.7, .66, 2.95, .42, .5); shelf(k, 4.12, -2.6, 1.3, 1.7, .42, -PI / 2, 4); r = np.random.default_rng(2)
        for i in range(3):
            for j in range(5): (bottle if r.random() < .6 else tin)(k, 4.1 + (r.random() - .5) * .1, .16 + 1.52 * i / 3, -3.05 + j * .22, ['#3aa0d8', '#f060ad', '#58b52a', '#ff8a1f', '#7a4fd0'][r.integers(5)])
        k.tube([(-1.3, 2.5, -1.0), (-1.3, 2.5, 3.5)], .03, METAL, '#d8482f', 10)
    # the way back
    pod(k, -.2, Z - .95, PI, '#6a5acd' if pvp else '#d8482f', '#c9b8ff' if pvp else '#ffd49a'); k.put(-.2, 0, Z, PI); k.box(0, 2.82, .05, 1.8, .4, .08, METAL, INK, .03); k.text('LOBBY', 0, 2.82, .095, .28, .03, PAINT, WHITE, bev=.004, glow=.7); k.home(); k.info['pods'] = [[-.2, Z - .95, 'lobby']]
    P = ['#c8322a', '#f4ead2', '#23252b', Y] if pvp else ['#d8482f', '#f4ead2', '#2f9583', Y, '#3aa0d8']; pennants(k, (-4.35, 3.0, 1.1), (4.35, 3.0, 1.1), 26, .28, P); pennants(k, (-4.35, 3.05, -.9), (4.35, 3.05, -.9), 26, .24, P[::-1])
    W1 = '#ffd9a8' if pvp else '#ffeccf'; [lamp_dome(k, x, 2.55, z, '#23252b' if pvp else Y, H, .28, 34, W1) for x, z in ((-2.6, -1.1), (2.6, -1.1), (-2.6, 1.6), (2.4, 1.9))]; k.area(0, H - .3, 0, 7, 6, 110, '#ffe8da' if pvp else '#e8efff'); k.point(-1.4, 2.2, -Z + .3, 5, '#ff4a3a' if pvp else '#58d0ff', .2)
    k.info.update(bg='#3a2426' if pvp else '#8fc3e0', spawn=[0, 0, .5], ceil=H, bounds=[-X, -Z, X, Z], fog=['#e9c89a', 0], ambient=('#ffe9dc' if pvp else '#dfe8ff', .24), expo=1.45 if pvp else 1.2, amb='#b9b6ae', range=3.)
    k.A = [(a[0], a[1], 0, *a[3:]) for a in k.A]; k.jobs = [] # nothing in here ever gets dirty
    return k
