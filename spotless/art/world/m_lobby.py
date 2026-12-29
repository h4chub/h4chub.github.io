# The depot: where you land. Crew's own place, so it is clean. Computer in the middle, job posters on the left.
from parts import *
# ---------- the hallway and the three dressing rooms off it ----------
HATP = ['#4d87a8', '#f4ead2']; MINT = '#8fd0b8'; NAVY = '#26425c'
def shell(k, *a): d = k.den; k.den = .6; k.room(*a); k.den = d # big plain walls need less light detail than the things in front of them
def doorway(k, x, z, along, w=1.8, h=2.3, c=Y): # a thick frame through a 20 cm wall. along: 'x' if you walk along x to go through it
    k.put(x, 0, z, 0 if along == 'z' else PI / 2)
    for s in (-1, 1): k.box(s * (w / 2 - .05), h / 2, 0, .12, h, .34, WOOD, c, .02)
    k.box(0, h - .05, 0, w + .02, .12, .34, WOOD, c, .02); k.box(0, .004, 0, w, .012, .24, METAL, STEEL, 0); k.home()
def looking_glass(k, x, y0, y1, z, w, ry): # only the frame. The game puts the reflection behind it
    k.put(x, 0, z, ry); hh = y1 - y0
    for s in (-1, 1): k.box(s * (w / 2 + .03), (y0 + y1) / 2, .02, .12, hh + .18, .1, WOOD, Y, .03, seg=3)
    for y in (y0 - .03, y1 + .03): k.box(0, y, .02, w + .18, .12, .1, WOOD, Y, .03, seg=3)
    for i in range(7): k.ball(-w / 2 + w * (i + .5) / 7, y1 + .03, .085, .035, PAINT, '#ffe9c0', 8, glow=1.1)
    k.home()
def stand(k, x, y, z, ry, kind): # what the goods sit on
    k.put(x, y, z, ry); k.lathe(0, 0, 0, [(0, 0), (.1, 0), (.1, .018), (.03, .03), (.022, .05), (.022, .16), (0, .16)], WOOD, '#c98f58', 12)
    if kind == 'head': k.put(x, y + .27, z, ry); k.ball(0, .07, .05, .112, WOOD, '#ecc592', 14, sy=.96); k.ball(0, -.02, .0, .096, WOOD, '#ecc592', 12, sy=.95); k.lathe(0, -.17, .04, [(0, 0), (.05, 0), (.045, .1), (0, .1)], WOOD, '#ecc592', 10)
    elif kind == 'torso': k.cyl(0, .12, 0, .02, .24, WOOD, '#c98f58', 12)
    k.home()
def tiers(k, x, z0, z1, out, c, tops=(.72, .34), d=.42, trim=Y): # two deep steps along a side wall. out: +1 faces +x
    L = z1 - z0; cz = (z0 + z1) / 2
    for i, t in enumerate(tops):
        cx = x + out * d * (i + .5); k.box(cx, t / 2 - .02, cz, d, t - .04, L, PAINT, c, .012); k.box(cx + out * .01, t - .02, cz, d + .02, .045, L + .02, PLANKS, '#e8c08c', .014, spin=1)
def back_rooms(k, X):
    W1 = '#ffe6c4'; k.on(None); H2 = 2.8; rail = 1.0
    doorway(k, 4.5, 1.0, 'x', h=2.5); k.put(X, 0, 1.0, -PI / 2); k.text('WARDROBE', 0, 2.94, .05, .4, .07, PAINT, Y, bev=.01, gloss=1.3); k.home(); neon(k, [(X - .05, 2.66, .15), (X - .05, 2.66, 1.85)], '#ff5a3c', .014, 2.2, 0)
    # the hallway: two-tone paint, a runner of stripes, monkey bars overhead
    lo, hi = (TILE, '#e8b21c', dict(gloss=1.2)), (PLASTER, '#fbf1dc'); shell(k, 4.6, -.2, 13.2, 2.2, H2, (CHECKER, '#f2ead8', dict(gloss=1.7)), {w: [(0, rail, lo), (rail, H2, hi)] for w in 'nesw'}, (PLASTER, '#f3ead6'), {'w': [(.3, 2.1, 0, 2.5)], 'n': [(2.2, 4.0, 0, 2.3)], 's': [(2.4, 4.2, 0, 2.3)], 'e': [(.3, 2.1, 0, 2.3)]}, (None, None, None)); k.on(None)
    for z, a, b in ((-.18, 4.62, 6.78), (-.18, 8.62, 13.18), (2.18, 4.62, 8.98), (2.18, 10.82, 13.18)): k.box((a + b) / 2, rail, z, b - a, .055, .05, WOOD, '#a87f55', .015); k.box((a + b) / 2, .05, z, b - a, .1, .035, WOOD, '#a87f55', .01)
    for z in (.45, 1.55): k.tube([(5.0, 2.32, z), (12.8, 2.32, z)], .032, METAL, '#d8482f', 10); [k.tube([(x, 2.32, z), (x, H2, z)], .014, METAL, INK, 6) for x in (5.2, 8.9, 12.6)]
    for i in range(12): k.tube([(5.35 + i * .65, 2.32, .45), (5.35 + i * .65, 2.32, 1.55)], .024, METAL, Y, 8)
    doorway(k, 7.7, -.3, 'z'); doorway(k, 9.9, 2.3, 'z'); doorway(k, 13.3, 1.0, 'x')
    for t, x, z, ry, c in (('HATS', 7.7, -.2, 0, '#d8482f'), ('GEAR', 9.9, 2.2, PI, '#2f9583'), ('SKINS', 13.2, 1.0, -PI / 2, '#7a4fd0')): k.put(x, 0, z, ry); k.text(t, 0, 2.53, .045, .33, .06, PAINT, c, bev=.009, gloss=1.4); k.home()
    lockers(k, 11.4, .06, 5, 0, ('#2f9583', '#e8b21c', '#d8482f', '#2f6d8f', '#e9dcc0'), open_=(3,)); k.put(6.6, 0, 1.92); k.box(0, .36, 0, 1.9, .06, .34, PLANKS, '#e8c08c', .02); [k.box(s * .75, .17, 0, .06, .34, .28, METAL, INK, .01) for s in (-1, 1)]; k.home(); bucket(k, 5.0, 0, -.0 + .02, .9, '#3aa0d8'); cone(k, 12.7, 1.95); sponge(k, 7.2, .39, 1.92, .9, .5)
    k.put(12.2, 0, 2.2, PI); frame(k, 0, 1.75, 1.0, .72); k.text('DRESS CODE', 0, 1.93, .05, .12, .006, PAINT, INK, bev=.001); k.text('none', 0, 1.7, .05, .2, .006, PAINT, '#d8482f', bev=.001); k.home()
    k.put(7.9, 0, 2.2, PI); frame(k, 0, 1.75, 1.0, .72); k.text('ALL FREE', 0, 1.84, .05, .17, .006, PAINT, '#2f9583', bev=.001); k.text('touch it, wear it', 0, 1.6, .05, .085, .006, PAINT, INK, bev=.001); k.home()
    [tube_light(k, x, H2 - .05, 1.0, 1.3, 0, 40, '#fffaf0') for x in (6.4, 9.0, 11.7)]
    # hats and faces: warm little shop
    shell(k, 5.2, -5.2, 10.2, -.4, H2, (PLANKS, '#dba774', dict(gloss=1.3)), (PLASTER, HATP[0]), (PLASTER, HATP[1]), {'s': [(1.6, 3.4, 0, 2.3)], 'n': [(1.3, 3.7, .14, 2.1)]}, (None, None, None)); k.on(None)
    T3 = (1.08, .71, .34); tiers(k, 5.2, -5.0, -.75, 1, '#f4ead2', T3, .37); tiers(k, 10.2, -5.0, -.75, -1, '#f4ead2', T3, .37); looking_glass(k, 7.7, .14, 2.1, -5.2, 2.4, 0)
    k.put(7.7, .001, -2.9); k.lathe(0, 0, 0, [(1.15, 0), (1.15, .012), (1.08, .016), (0, .016)], ROUGH, '#d8583e', 44); k.lathe(0, .004, 0, [(.94, 0), (.94, .0145), (.86, .0145), (.86, 0)], ROUGH, '#f4ead2', 44); k.home(); pennants(k, (5.25, 2.66, -1.2), (10.15, 2.66, -1.2), 15, .26, ['#f4ead2', Y, '#d8482f']); pennants(k, (5.25, 2.66, -4.3), (10.15, 2.66, -4.3), 15, .26, [Y, '#f4ead2', '#d8482f'])
    HT = [(5.2 + .37 * (2.5 - r), T3[2 - r], -4.68 + i * .605, -PI / 2) for r in range(3) for i in range(7)]; FC = [(10.2 - .37 * (2.5 - r), T3[2 - r], -4.4 + i * 1.03, PI / 2) for r in range(3) for i in range(4)]; [stand(k, x, y, z, a, 'head') for x, y, z, a in HT + FC]
    lamp_dome(k, 6.7, 2.15, -2.9, Y, H2, .22, 24, W1); lamp_dome(k, 8.7, 2.15, -2.9, Y, H2, .22, 24, W1); k.area(7.7, H2 - .08, -2.8, 3.6, 3.4, 60, '#fff1dc')
    # gear: the laundry
    shell(k, 7.4, 2.4, 12.4, 7.2, H2, (TERRAZZO, '#e6efe8', dict(gloss=1.7)), {w: [(0, 1.5, (TILE, MINT, dict(gloss=1.4))), (1.5, H2, (PLASTER, '#f3f0e2'))] for w in 'nesw'}, (PLASTER, '#f3f0e2'), {'n': [(1.6, 3.4, 0, 2.3)], 's': [(1.3, 3.7, .14, 2.1)]}, (None, None, None)); k.on(None)
    tiers(k, 7.4, 2.8, 6.95, 1, NAVY, (.98, .6, .22), .38); looking_glass(k, 9.9, .14, 2.1, 7.2, 2.4, PI)
    BD = [(7.4 + .38 * (2.5 - r), (.22, .6, .98)[r], 3.3 + i * 1.03, -PI / 2) for r in range(3) for i in range(4)]; [stand(k, x, y, z, a, 'torso') for x, y, z, a in BD]
    k.box(12.4 - .24, .26, 4.875, .48, .52, 4.15, PAINT, NAVY, .012); k.box(12.4 - .25, .535, 4.875, .52, .045, 4.17, PLANKS, '#e8c08c', .014, spin=1)
    for i in range(8): stand(k, 12.12, .557, 3.05 + i * .52, PI / 2, 'hand')
    for x, y, c in ((11.45, 0, WHITE), (11.45, .86, WHITE), (8.1, 0, WHITE)): # washing machines by the door
        k.put(x, y, 2.4 + .33); k.box(0, .42, 0, .8, .84, .62, PAINT, c, .035, seg=3, gloss=1.4); k.lathe(0, .4, .31, [(.27, 0), (.27, .03), (.215, .05), (.205, .02)], METAL, STEEL, 30, rot=(PI / 2, 0, 0)); k.lathe(0, .4, .31, [(0, .012), (.205, .012)][::-1], PAINT, '#22413f', 28, rot=(PI / 2, 0, 0), gloss=3); k.box(0, .765, .312, .74, .09, .012, PAINT, '#dfe6e2', .004); k.ball(.28, .765, .325, .026, METAL, INK, 12); [k.ball(-.28 + i * .06, .765, .32, .012, PAINT, q, 8) for i, q in enumerate(('#58b52a', '#e8b21c', '#d8482f'))]; k.home()
    k.tube([(7.45, 2.3, 4.2), (12.35, 2.3, 4.2)], .012, PAINT, WHITE, 6) # washing line
    for i, (c, w) in enumerate((('#d8482f', .34), (WHITE, .5), ('#3aa0d8', .3), (Y, .42))): k.box(8.6 + i * .85, 2.07, 4.2, w, .46, .02, ROUGH, c, .008); [k.box(8.6 + i * .85 + s * w * .38, 2.31, 4.2, .02, .07, .03, WOOD, '#e8c08c', .004) for s in (-1, 1)]
    bucket(k, 11.55, 0, 6.7, 1.9, '#d8482f'); cone(k, 8.9, 2.75, 0, .8)
    [tube_light(k, x, H2 - .05, 4.9, 1.4, PI / 2, 50, '#f2f8ff') for x in (8.9, 10.9)]; k.area(9.9, H2 - .08, 4.8, 3.6, 3.4, 45, '#eef6ff')
    # skins: the spray booth
    shell(k, 13.4, -1.8, 18.4, 3.8, 3.2, (CONCRETE, '#cfcac4', dict(gloss=1.5)), (TILE, '#f6f3ec', dict(gloss=1.3)), (PLASTER, '#efeae0'), {'w': [(1.9, 3.7, 0, 2.3)], 'e': [(1.6, 4.0, .14, 2.3)]}, (None, None, None)); k.on(None); looking_glass(k, 18.4, .14, 2.3, 1.0, 2.4, -PI / 2)
    k.put(16.2, 0, 1.0); k.lathe(0, 0, 0, [(.95, 0), (.95, .13), (.92, .16), (0, .16)], WOOD, '#e8bb84', 44); k.lathe(0, .02, 0, [(.965, 0), (.965, .05)], METAL, Y, 44); k.home()
    SP = ['#d8482f', '#3aa0d8', '#ffc81f', '#7a4fd0', '#58b52a', '#f060ad', '#ff8a1f', '#2f9583']; r = np.random.default_rng(11)
    for s, zz, ry in ((-1, -1.8, 0), (1, 3.8, PI)):
        for i in range(5):
            x = 13.95 + i * .98; c = (SP + ['#23252b', '#c9d42f'])[i + (5 if s > 0 else 0)]; barrel(k, x, zz - s * .42, c, r=.24, h=.52); bx = x + (r.random() - .5) * .2; by = 1.5 + r.random() * .5; k.put(bx, by, zz, ry)
            for j in range(9): a = r.random() * 6.28; d = (0 if j == 0 else .1 + r.random() * .22); q = (.2 if j == 0 else .03 + r.random() * .07); k.lathe(math.cos(a) * d, math.sin(a) * d, .004 + j * .0006, [(q, 0), (q * .8, .004), (0, .005)], PAINT, c, 16, rot=(PI / 2, 0, 0), gloss=2)
            for j in range(3): l = .2 + r.random() * .4; dx = -.12 + j * .12 + r.random() * .05; k.box(dx, -l / 2, .006, .022, l, .008, PAINT, c, .004, gloss=2); k.ball(dx, -l, .008, .016, PAINT, c, 8, gloss=2)
            k.home()
    for i, c in enumerate(SP): k.lathe(14.6 + (i * .37) % 3.2, .001 + i * .0004, -.6 + (i * 1.13) % 3.2, [(.09 + (i % 3) * .05, 0), (.08 + (i % 3) * .05, .003), (0, .003)], PAINT, c, 20, gloss=2)
    k.tube([(13.45, 2.62, -.4), (18.35, 2.62, -.4)], .035, METAL, '#7a4fd0', 10); k.tube([(13.45, 2.62, 2.4), (18.35, 2.62, 2.4)], .035, METAL, '#7a4fd0', 10)
    [tube_light(k, x, 3.15, 1.0, 1.6, PI / 2, 60, '#f7fbff') for x in (14.6, 17.2)]; k.area(15.9, 3.1, 1.0, 3.8, 4.2, 60, '#f4f6ff')
    # where the goods go, in order: [x, y, z, facing]. The game decides what is on them
    up = lambda L, h: [[round(x, 3), round(y + h, 3), round(z, 3), a] for x, y, z, a in L]; hats = up(HT, .27); face = up(FC, .27); body = up(BD, .55); hand = [[12.12, .72, 3.05 + i * .52, PI / 2] for i in range(8)]; skin = [[13.95 + i * .98, .72, -1.38, PI] for i in range(5)] + [[13.95 + i * .98, .72, 3.38, 0] for i in range(5)]
    k.info.update(wear=dict(hat=hats, face=face, body=body, hand=hand, skin=skin), mirrors=[dict(at=[7.7, 1.12, -5.2], n=[0, 0, 1], w=2.4, h=1.96, room=[5.1, -5.3, 10.3, 2.3]), dict(at=[9.9, 1.12, 7.2], n=[0, 0, -1], w=2.4, h=1.96, room=[7.3, -.3, 12.5, 7.3]), dict(at=[18.4, 1.22, 1.0], n=[-1, 0, 0], w=2.4, h=2.16, room=[4.5, -1.9, 18.5, 3.9])],
        blocks=[[6.4, -.1, -5.7, 9.0, 2.3, -5.2], [8.6, -.1, 7.2, 11.2, 2.3, 7.7], [18.4, -.1, -.3, 18.9, 2.5, 2.3]])
# ---------- the games area: three pods, each goes to its own waiting room ----------
def games_room(k, X):
    doorway(k, -4.5, 0, 'x', w=2.0, h=2.5, c='#d8482f'); k.put(-X, 0, 0, PI / 2); k.text('GAMES', 0, 2.94, .05, .5, .08, PAINT, '#d8482f', bev=.011, gloss=1.4); k.home(); neon(k, [(-X + .05, 2.62, -.9), (-X + .05, 2.62, .9)], '#ffc81f', .014, 2.2, 0)
    x0, x1, z0, z1, H = -10.4, -4.6, -3.4, 3.4, 3.2; lo, hi = (SLATS, '#2b3a55', dict(gloss=1.3)), (PLASTER, '#39496b')
    shell(k, x0, z0, x1, z1, H, (CHECKER, '#e8dcc0', dict(gloss=1.6)), {w: [(0, 1.0, lo), (1.0, H, hi)] for w in 'nesw'}, (PLASTER, '#2a3654'), {'e': [(2.4, 4.4, 0, 2.5)]}, (None, None, None)); k.on(None)
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, -1.0)), ((x1, 1.0), (x1, z1)), ((x0, z1), (x0, z0)), ((x1, z1), (x0, z1))):
        L = math.dist(a, b); cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; hz = abs(a[0] - b[0]) > .1; k.box(cx, 1.0, cz, L if hz else .06, .06, .06 if hz else L, METAL, Y, .015); k.box(cx, .05, cz, L if hz else .035, .1, .035 if hz else L, METAL, INK, .01)
    for z, c, g, t, sub in ((-2.2, '#2f8fd0', '#8fe0ff', 'CLEAN', 'together'), (0, '#d8362a', '#ffb03a', 'PVP', 'barrels. lots of barrels'), (2.2, '#58a03a', '#d9ff8a', 'MY ROOM', 'your real one')):
        pod(k, -9.35, z, PI / 2, c, g); k.put(-8.42, 0, z, PI / 2); [k.tube([(a, 3.05, .05), (a, H, .05)], .012, METAL, STEEL, 5) for a in (-.8, .8)]; k.box(0, 2.82, .05, 1.86, .5, .08, METAL, INK, .03); k.text(t, 0, 2.87, .095, .32, .03, PAINT, g, bev=.004, glow=.9); k.text(sub, 0, 2.65, .096, .1, .01, PAINT, WHITE, bev=.001, glow=.4); k.home()
        k.put(-7.7, .003, z, PI / 2, -PI / 2); [k.prism([(-.2, -.1), (.2, -.1), (0, .1)], .004, PAINT, c, 0, m=Mat.Translation((0, .3 * i, 0))) for i in range(3)]; k.home()
    k.put(-6.0, 0, -2.75, .5); arcade(k, '#7a4fd0', '#ff6fae'); k.put(-7.1, 0, -2.95, .1); arcade(k, '#2f9583', '#ffc81f'); crate(k, -5.2, 0, 2.7, .7, .2); crate(k, -5.2, .7, 2.75, .45, .6); barrel(k, -6.15, 2.85, '#d8362a'); barrel(k, -6.85, 2.7, '#3aa857'); barrel(k, -6.5, 2.8, '#ff6fae', y=.87); tyre(k, -5.3, .12, 1.7, .36, .22)
    k.tube([(-10.3, 2.55, -1.1), (-4.7, 2.55, -1.1)], .035, METAL, Y, 10); k.tube([(-10.3, 2.55, 1.1), (-4.7, 2.55, 1.1)], .035, METAL, Y, 10); neon(k, [(-10.3, 3.05, -3.33), (-4.7, 3.05, -3.33)], '#ff5fa2', .016, 2.2, 0); neon(k, [(-10.3, 3.05, 3.33), (-4.7, 3.05, 3.33)], '#4fd0ff', .016, 2.2, 0)
    lamp_dome(k, -6.6, 2.5, -1.7, '#d8482f', H, .25, 26, '#ffe6c4'); lamp_dome(k, -6.6, 2.5, 1.7, '#d8482f', H, .25, 26, '#ffe6c4'); k.area(-7.5, H - .1, 0, 4.6, 5.4, 110, '#dfe8ff')
    k.info['pods'] = [[-9.35, -2.2, 'crew'], [-9.35, 0, 'ring'], [-9.35, 2.2, 'room']]
def arcade(k, c, g): # the kit is already where it goes
    k.prism([(-.32, 0), (.34, 0), (.34, .72), (.42, .78), (.42, .86), (.2, .95), (.12, 1.35), (.3, 1.5), (.3, 1.68), (-.32, 1.68)], .62, METAL, c, .015, m=RM((0, -PI / 2, 0))); k.box(0, 1.15, .17, .5, .42, .02, PAINT, '#101a2a', .01, rot=(-.2, 0, 0), gloss=3); [k.box(-.15 + i * .1, 1.08 + (i % 3) * .07, .19 - (i % 3) * .014, .05, .05, .01, PAINT, g, .004, glow=1.4) for i in range(4)]; k.box(0, 1.59, .31, .54, .14, .02, PAINT, g, .006, glow=1.1); k.cyl(-.13, .93, .33, .012, .1, METAL, INK, 8); k.ball(-.13, .99, .33, .03, PAINT, '#e0322f', 12); [k.cyl(.04 + i * .07, .9, .33, .022, .025, PAINT, (g, WHITE, '#e0322f')[i], 12) for i in range(3)]; k.home()
def make():
    k = Kit('lobby'); X, Z, H = 4.4, 3.8, 3.5; GREEN = '#2f9583'; CEIL = '#e9dcc0'
    tile = (TILE, GREEN, dict(gloss=1.2)); up = (PLASTER, '#fbf1dc'); rail = 1.12
    shell(k, -X, -Z, X, Z, H, (CONCRETE, '#d6d3cc', dict(gloss=1.6)), {w: [(0, rail, tile), (rail, H, up)] for w in 'nesw'}, (PLANKS, '#e2cfae'), {'s': [(2.4, 6.4, 0, 2.7)], 'n': [(6.35, 8.15, 1.35, 2.6)], 'e': [(3.9, 5.7, 0, 2.5)], 'w': [(2.8, 4.8, 0, 2.5)]}, (None, None, None)); k.on(None)
    for a, b in (((-X, -Z), (X, -Z)), ((X, -Z), (X, .1)), ((X, 1.9), (X, Z)), ((-X, Z), (-X, 1.0)), ((-X, -1.0), (-X, -Z)), ((X, Z), (2.0, Z)), ((-2.0, Z), (-X, Z))): # trim where the tile stops, and skirting
        L = math.dist(a, b); cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; hz = abs(a[0] - b[0]) > .1; k.box(cx, rail, cz, L if hz else .05, .055, .05 if hz else L, WOOD, '#a87f55', .015); k.box(cx, .05, cz, L if hz else .035, .1, .035 if hz else L, WOOD, '#a87f55', .01)
    for x in (-2.9, -.95, .95, 2.9): k.box(x, H - .11, 0, .16, .22, Z * 2, WOOD, '#a87f55', .02, spin=1) # beams
    # roll-up door with a gap of evening light
    k.put(0, 0, Z); k.box(0, 1.62, .06, 4.0, 2.2, .05, SLATS, '#e8b21c', .004); k.box(0, .52, .06, 4.05, .07, .09, METAL, INK, .015); [k.box(s * 2.04, 1.38, .0, .1, 2.76, .14, METAL, INK, .015) for s in (-1, 1)]; k.lathe(0, 2.82, -.12, [(0, -2.15), (.17, -2.15), (.17, 2.15), (0, 2.15)], METAL, '#d9a414', 22, rot=(0, 0, PI / 2)); k.home()
    k.box(0, -.02, Z + 1.2, 6, .04, 2.6, CONCRETE, '#b99f86', 0); k.box(0, 1.2, Z + 2.5, 7, 3, .05, PAINT, '#ff9a4d', 0, glow=.35)
    # window over the bench
    k.put(2.85, 1.975, -Z); [k.box(0, s * .65, 0, 1.92, .09, .14, WOOD, '#a87f55', .02) for s in (-1, 1)]; [k.box(s * .93, 0, 0, .09, 1.3, .14, WOOD, '#a87f55', .02) for s in (-1, 1)]; k.box(0, 0, -.02, .045, 1.22, .05, WOOD, '#a87f55', .01); k.box(0, .1, -.02, 1.8, .045, .05, WOOD, '#a87f55', .01); k.box(0, 0, -.35, 3.4, 2.4, .03, PAINT, '#ffb35c', 0, glow=.5); k.home()
    # the sign
    k.text('GRIMPS', -.15, 2.72, -Z + .05, .84, .1, PAINT, Y, bev=.014, gloss=1.4); neon(k, [(-2.15, 2.24, -Z + .07), (1.85, 2.24, -Z + .07)], '#ff5a3c', .016, 2.4, 0); [k.box(x, 2.24, -Z + .03, .05, .07, .06, METAL, INK, .01) for x in (-2.1, -.15, 1.8)]
    desk(k)
    k.put(0, 0, -1.55); k.lathe(0, 0, 0, [(0, .16), (.2, .16), (.245, .13), (.25, .09), (.24, .05), (.2, .02), (0, .02)][::-1], VINYL, '#d8362a', 24); k.home()
    games_room(k, X)
    # ---- right side: lockers, bench, stuff to climb ----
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
    back_rooms(k, X)
    # light: warm lamps, a cool ceiling fill, late sun through door and window
    W1 = '#ffe6c4'; lamp_dome(k, 0, 2.6, -1.0, Y, H, .27, 34, W1); lamp_dome(k, -2.7, 2.5, .3, Y, H, .27, 32, W1); lamp_dome(k, 2.7, 2.5, -.2, Y, H, .27, 32, W1); lamp_dome(k, 1.2, 2.45, 2.7, Y, H, .27, 24, W1)
    k.area(0, .5, Z + 1.3, 3.8, 1.0, 60, '#ffab66', (0, .1, -1)); k.area(2.85, 2.0, -Z - .25, 1.7, 1.2, 60, '#ffc98a', (0, -.25, 1)); k.area(0, H - .32, 0, 7, 6, 130, '#e8efff'); k.point(-.15, 2.2, -Z + .3, 5, '#ff5a3c', .2)
    k.info.update(bg='#e8965a', spawn=[0, 0, 1.0], ceil=H, bounds=[-10.4, -5.2, 18.4, 7.2], fog=['#e9c89a', 0], ambient=('#dfe8ff', .22), expo=1.15, amb='#b9b6ae', range=3.)
    return k
