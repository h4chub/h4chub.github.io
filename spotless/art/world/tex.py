# The material library: 16 seamless textures, made from scratch. Colour is a multiplier (maps tint it per face).
# Writes col_XX.jpg (1024) and nrm_XX.jpg (512: normal x, normal y, gloss). Usage: python tex.py <out folder>
import sys, os, numpy as np
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); N = 1024
Y, X = np.mgrid[0:N, 0:N] / N
def fb(seed, beta=1.8, lo=1, hi=400, ax=1., ay=1.): # tiling noise with a chosen roughness, 0..1
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((N, N))); k = np.fft.fftfreq(N) * N; kx, ky = np.meshgrid(k * ax, k * ay); q = np.hypot(kx, ky); q[0, 0] = 1; f *= q ** -beta * (q >= lo) * (q <= hi); f[0, 0] = 0; x = np.fft.ifft2(f).real; return np.clip(x / x.std() * .22 + .5, 0, 1)
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def grid(nx, ny, gap, round_=.0, shift=0, seed=0): # cells: returns edge distance (0 in the gap .. 1 inside), a random value per cell, local coords
    ry = np.floor(Y * ny).astype(int); xs = X * nx + (ry % 2) * shift; rx = np.floor(xs).astype(int) % nx; u, v = xs % 1 - .5, (Y * ny) % 1 - .5; asp = ny / nx; w, h = .5, .5 / asp; du, dv = np.abs(u), np.abs(v) / asp; R = round_; qx, qy = np.maximum(du - (w - R), 0), np.maximum(dv - (h - R), 0); d = -(np.hypot(qx, qy) + np.minimum(np.maximum(du - (w - R), dv - (h - R)), 0) - R) - gap; r = np.random.default_rng(seed).random((ny, nx)); return d, r[ry, rx], u, v
def save(i, name, c, h, g, bump=1.):
    c = np.clip(c, 0, 1); c = c if c.ndim == 3 else np.repeat(c[..., None], 3, 2); Image.fromarray((c * 255).astype(np.uint8)).save(f'{OUT}/col_{i:02d}.jpg', quality=88)
    s = bump * N / 1024; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s * 22; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s * 22; l = np.sqrt(dx * dx + dy * dy + 1); n = np.stack([-dx / l * .5 + .5, dy / l * .5 + .5, np.clip(g, 0, 1) * np.ones_like(h)], -1); im = Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS); im.save(f'{OUT}/nrm_{i:02d}.jpg', quality=90, subsampling=0); print(i, name)
warm = lambda x, k=.03: np.stack([x * (1 + k), x, x * (1 - k * 1.3)], -1)
f1, f2, f3, fine = fb(1), fb(2, 1.3), fb(3, 2.4), fb(4, .7, 60, 500)

save(0, 'smooth paint', .93 + .05 * (f1 - .5) + .03 * (fine - .5), f1 * .05 + fine * .015, .35 + .1 * f2)
d, r, u, v = grid(8, 8, .028, .05, seed=5); t = st(0, .02, d); e = st(.0, .09, d) - st(.09, .2, d)
save(1, 'wall tile', np.where(t[..., None] > .5, warm(.86 + .13 * (r - .5) * 1.2 + .05 * (f1 - .5) + .05 * e, .01), warm(.6 + .1 * (fine - .5), .05)) * (1 - .0), t * .32 + st(0, .1, d) * .12 + f3 * .05 + r * .02, .12 + .8 * t, 1)
d, r, u, v = grid(16, 16, .05, .1, seed=6); t = st(0, .04, d)
save(2, 'mosaic', np.where(t[..., None] > .5, warm(.8 + .34 * (r - .5) + .05 * (f1 - .5), .0), warm(.62 + .1 * (fine - .5), .04)), t * .2 + r * .03, .12 + .7 * t)
d, r, u, v = grid(4, 12, .02, .03, .5, 7); t = st(0, .03, d); ro = fb(17, 1.2, 4, 300); chip = st(.62, .7, fb(18, 1.6, 3, 200))
save(3, 'brick', np.where(t[..., None] > .5, warm(.8 + .24 * (r - .5) + .16 * (ro - .5) - .1 * chip, .02), warm(.6 + .14 * (fine - .5) + .06 * (ro - .5), .02)), t * .3 + st(0, .12, d) * .14 + ro * .12 * t - chip * .06, .1 + .1 * t)
cr = 1 - st(.0, .012, np.abs(fb(19, 2.1, 2, 90) - .5)); cr *= st(.5, .62, fb(20, 2.4, 1, 6)); sp = (fb(21, .3, 120, 500) > .78)
save(4, 'concrete', warm(.8 + .2 * (f1 - .5) + .1 * (f2 - .5) - .22 * cr - .06 * sp, .015), f1 * .05 + fine * .02 - cr * .14, .22 + .25 * f3 - .15 * cr)
def wood(seed, ny, gap): # planks along x
    ry = np.floor(Y * ny).astype(int); rr = np.random.default_rng(seed).random((ny, 3)); g = np.zeros((N, N))
    for k in range(ny): m = ry == k; w = np.roll(fb(seed + k + 40, 1.7, 1, 300, .16, 1.), (0, int(rr[k, 1] * N)), (0, 1)); g[m] = w[m]
    ring = .5 + .5 * np.sin((g * 9 + Y * ny * .7) * 6.283); v = np.abs((Y * ny) % 1 - .5) * 2; ed = st(gap, gap + .05, 1 - v); end = np.abs(((X + rr[ry, 1]) % 1) - .5); ee = st(.0, .004, end) if gap else 1; return g, ring, rr[ry, 0], ed * ee
g, ring, r, ed = wood(8, 6, .018)
wc = np.stack([.86 + .2 * (r - .5) - .16 * ring * g, .8 + .2 * (r - .5) - .2 * ring * g, .7 + .2 * (r - .5) - .2 * ring * g], -1)
save(5, 'planks', wc * (.35 + .65 * ed[..., None]) + .02 * (fine[..., None] - .5), ed * .25 + ring * .03 * g + fine * .01, .2 + .25 * ed * (1 - g * .5))
ck = (np.floor(X * 4) + np.floor(Y * 4)) % 2; d, r, *_ = grid(4, 4, .006, .012, seed=9); t = st(0, .008, d); vein = st(.0, .02, np.abs(fb(22, 1.9, 2, 200) - .5))
save(6, 'checker', np.clip(np.where(ck > .5, .93 + .05 * (r - .5) - .06 * (1 - vein), .13 + .05 * r + .05 * (1 - vein)), 0, 1) * (.6 + .4 * t), t * .1 + f3 * .02, .2 + .7 * t)
br = fb(23, 1., 2, 500, .05, 1.)
save(7, 'metal', .84 + .1 * (br - .5) + .06 * (f1 - .5), br * .02 + f3 * .03, .62 + .25 * (br - .5) * 2 * .5)
p = (Y * 10) % 1; rib = np.sin(p * np.pi) ** .55; save(8, 'slats', (.7 + .26 * rib + .05 * (f1 - .5)) * (.55 + .45 * st(0, .09, np.minimum(p, 1 - p))), rib * .5, .45 + .1 * rib)
p = (X * 6) % 1; pl = np.sin(p * np.pi) ** .5; cre = fb(24, 1.5, 6, 200, 1, .35); save(9, 'vinyl', (.72 + .28 * pl + .05 * (cre - .5)) * (.5 + .5 * st(0, .08, np.minimum(p, 1 - p))), pl * .8 + cre * .05, .55 + .15 * pl)
ps = fb(25, 1.1, 6, 240); save(10, 'plaster', warm(.9 + .08 * (f1 - .5) + .06 * (ps - .5), .012), ps * .12 + f3 * .08, .12)
a = ((X * 12 + Y * 12) % 2 < 1).astype(float); q1, q2 = (X * 12) % 1 - .5, (Y * 12) % 1 - .5; o = (np.floor(X * 12) + np.floor(Y * 12)) % 2; uu = np.where(o > .5, q1 + q2, q1 - q2) * .707; vv = np.where(o > .5, q1 - q2, q1 + q2) * .707; dia = st(1, .8, np.hypot(uu / .34, vv / .085)); save(11, 'tread plate', .72 + .2 * dia + .08 * (br - .5), dia * .3 + br * .02, .5 + .2 * dia)
cc = np.ones((N, N, 3)) * .9 + .04 * (f1[..., None] - .5); rg = np.random.default_rng(12); pal = np.array([[.55, .5, .46], [.95, .78, .6], [.42, .42, .45], [.8, .6, .55], [.99, .97, .93]])
for i in range(1500):
    cx, cy, s, an, k = rg.random(), rg.random(), .004 + .012 * rg.random() ** 2, rg.random() * 6.3, rg.integers(5); w = int(s * N * 1.6) + 2; ix, iy = int(cx * N), int(cy * N); yy, xx = np.mgrid[-w:w + 1, -w:w + 1] / N; a1, a2 = xx * np.cos(an) + yy * np.sin(an), -xx * np.sin(an) + yy * np.cos(an); m = np.maximum(np.abs(a1) + .5 * np.abs(a2), np.abs(a2) * 1.3) < s; cc[np.ix_((np.arange(-w, w + 1) + iy) % N, (np.arange(-w, w + 1) + ix) % N)] = np.where(m[..., None], pal[k], cc[np.ix_((np.arange(-w, w + 1) + iy) % N, (np.arange(-w, w + 1) + ix) % N)])
save(12, 'terrazzo', cc, f3 * .03, .7 + .1 * f1)
g, ring, r, ed = wood(9, 1, 0); save(13, 'wood', np.stack([.9 - .2 * ring * g, .82 - .24 * ring * g, .72 - .25 * ring * g], -1) + .03 * (fine[..., None] - .5), ring * .03 * g, .4)
ru = fb(26, .5, 30, 500); save(14, 'rough', .78 + .3 * (ru - .5) + .1 * (f1 - .5), ru * .16, .08)
q1, q2 = (X * 16) % 1 - .5, (Y * 16) % 1 - .5; ho = st(.17, .13, np.hypot(q1, q2)); save(15, 'pegboard', np.stack([.86, .78, .66] * np.ones((N, N, 3)), 0) * (1 - .85 * ho[..., None]) * (.94 + .12 * f1[..., None]), -ho * .3, .2)
