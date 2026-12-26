# Cuts the game's sounds out of real recordings. All are public domain (CC0) field recordings from Freesound, taken from the ESC-50 set:
# https://github.com/karolpiczak/ESC-50 (audio/*.wav). Usage: python sfx.py <folder of those wavs> <assets/sfx>. Needs numpy and ffmpeg.
import json, os, subprocess, sys, glob, re
import numpy as np
SR = 44100; raw, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); used = set(); man = {}
def load(k, a=0, b=5):
    used.add(k); p = glob.glob(f'{raw}/{k}*.wav')[0]; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); return x[int(a * SR):int(b * SR)]
def save(x, name): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '128k', '-map_metadata', '-1', f'{out}/{name}.mp3'], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def eq(x, *bands): # (lo Hz, hi Hz, dB) shelves and peaks as soft-edged gains
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1; g = np.zeros(len(f))
    for lo, hi, db in bands: g += db / (1 + (lo / f) ** 6) / (1 + (f / hi) ** 6)
    return np.fft.irfft(X * 10 ** (g / 20), len(x))
def calm(x, lo=900): # pull whistling motor tones down into the noise around them
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); m = np.abs(X); w = int(220 / f[1]); med = np.array([np.median(m[max(0, i - w):i + w]) for i in range(0, len(m), w // 4)]); base = np.interp(np.arange(len(m)), np.arange(len(med)) * (w // 4), med) * 1.6; g = np.where(f > lo, np.minimum(1, base / (m + 1e-9)), 1); return np.fft.irfft(X * g, len(x))
cut = lambda x, lo=20, hi=20000: eq(x, (1, lo, -70), (hi, 1e6, -70))
def pitch(x, r): n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def rms(x, db=-19): y = x * 10 ** (db / 20) / np.sqrt((x ** 2).mean()); return np.tanh(y * 1.05) / 1.05
def even(x, ms=120): # flatten slow swells so a loop has no pulse
    n = int(SR * ms / 1000); e = np.sqrt(np.convolve(x ** 2, np.hanning(n) / np.hanning(n).sum(), 'same') + 1e-9); return x / np.maximum(e, e.max() * .08)
def loop(x, blend=.4, pad=.25): # tail blended into head, padded with itself so mp3 gaps never land inside the loop
    b = int(blend * SR); L = len(x) - b; y = x[:L].copy(); t = np.linspace(0, np.pi / 2, b); y[:b] = x[:b] * np.sin(t) + x[L:] * np.cos(t); y = rms(y); P = int(pad * SR); return np.concatenate([y[-P:], y, y[:P]]), [pad, L / SR]
def L(name, x, **k): y, lp = loop(x, **k); save(y, name); man[name] = {'loop': lp, 'files': [name + '.mp3']}
def hits(x, most, secs, floor=.07, gap=60, minlen=.03, pick=None): # every separate hit in a recording
    n = 220; k = len(x) // n; e = np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1)); on = e > e.max() * floor; g = []; i = 0; w = max(1, int(gap / 5))
    while i < k:
        if not on[i]: i += 1; continue
        j = i
        while j < k and on[j:j + w].any(): j += 1
        s = max(0, i * n - 90); y = x[s:min(len(x), j * n + 1300, s + int(secs * SR))].copy()
        if len(y) > minlen * SR: g.append(y)
        i = j + 1
    g.sort(key=lambda y: -np.abs(y).max()); return g[:most]
def trim(y, db=-3): y = y / np.abs(y).max() * 10 ** (db / 20); a, z = 60, int(min(.09 * SR, len(y) * .35)); y[:a] *= np.linspace(0, 1, a); y[-z:] *= np.linspace(1, 0, z) ** 1.5; return y
def H(name, ys):
    for i, y in enumerate(ys): save(trim(y), f'{name}{i + 1}')
    man[name] = {'files': [f'{name}{i + 1}.mp3' for i in range(len(ys))]}
def mixdown(*xs): n = min(map(len, xs)); return sum(x[:n] for x in xs)
Lv = lambda x, db: rms(x, db)

# ---- tools ----
rain, hoover, carpet, puddle, heavy = load('2-73027-A'), load('5-182007-A'), load('3-159347-A'), load('5-202898-A'), load('1-26222-A')
L('jet', mixdown(Lv(eq(cut(rain, 1100), (3000, 9500, 9)), -18), Lv(cut(hoover, 80, 330), -25)))                       # heavy rain on glass with all the body taken out, over a small motor
L('spatter', mixdown(Lv(eq(cut(even(puddle, 60), 1500), (4500, 12000, 5)), -19), Lv(cut(heavy, 1300, 9000), -23)))    # drops cracking off hard ground
L('vac', cut(calm(hoover), 60)); L('vaccarpet', cut(calm(carpet), 120))                                                           # a 1600 W Bomann, and another one on carpet
L('scrub', eq(cut(load('4-144468-A', 1.1, 5), 350), (3000, 9000, 3)))                                                 # wet bristles
L('fizz', mixdown(Lv(cut(even(load('5-215634-A', .35, 1.75)), 1400), -20), Lv(cut(puddle[:int(1.4 * SR)], 2200), -21)), blend=.3) # beer head going down, over rain in a puddle
sq = load('1-51805-A', 2.95, 4.75); L('squeal', mixdown(Lv(cut(even(pitch(sq, 2.6), 60), 500, 9000), -20), Lv(cut(load('5-202898-A', 1, 1 + 1.8 / 2.6), 1500), -27)), blend=.18, pad=.15) # a dry hinge, sped up until it is rubber on glass
# ---- one-shots ----
shower = load('1-51147-A'); st = hits(cut(shower, 90), 8, .34, .16, 45)
H('squelch', [eq(y, (120, 900, 5)) for y in st[:6]])                                                                  # bare feet in a shower tray
psst = load('5-244327-A', .6, 1.05); H('psst', [cut(psst[:int(.3 * SR)], 500), pitch(cut(psst[:int(.3 * SR)], 500), .86)])
S1, S2, S3 = load('3-164592-A'), load('3-164593-A'), load('3-164594-A'); ten = load('1-50623-A')
H('splat', [pitch(y, r) for y, r in zip(hits(S2, 1, .5) + hits(S3, 1, .45) + hits(S1, 1, .45) + hits(ten, 3, .4), (.86, .8, .9, .84, .78, .92))])
snow = load('5-263501-A'); H('mud', [pitch(eq(cut(y, 90, 7000), (100, 500, 6)), .8) for y in hits(snow, 5, .33, .3, 40)])
drops = load('4-212604-C'); H('bloop', [pitch(cut(y, 420), r) for y, r in zip(hits(cut(drops, 420), 5, .16, .12), (.7, .78, .74, .85, .66))])
clap = load('3-130330-A', 2.0, 3.2); knock = load('3-144510-A', 0, 1); kn = hits(knock, 4, .22, .1, 25)
H('slap', [mixdown(np.pad(cut(y, 250, 7500), (0, 9000))[:9000] / np.abs(y).max() * .7, np.pad(cut(k, 50, 500), (0, 9000))[:9000] / np.abs(k).max() * .55) for y, k in zip(hits(clap, 4, .15, .25, 20), kn * 2)])
H('stamp', [mixdown(np.pad(pitch(cut(kn[0], 40), .72), (0, 9000))[:12000], np.pad(cut(hits(clap, 1, .12, .25, 20)[0], 300, 3000) * .35, (0, 12000))[:12000])])
H('clack', [cut(y, 180) for y in hits(load('2-81112-A'), 3, .16, .12, 20)])
leaves = load('3-94342-A'); H('paper', [cut(leaves[int(a * SR):int((a + .3) * SR)] * np.hanning(int((a + .3) * SR) - int(a * SR)) ** .7, 1300) for a in (.55, 1.62, 2.75)])
br = cut(load('4-144468-A'), 2600); H('scratch', [np.concatenate([br[int(a * SR):int((a + .07) * SR)] * np.hanning(int((a + .07) * SR) - int(a * SR)), br[int((a + .1) * SR):int((a + .24) * SR)] * np.hanning(int((a + .24) * SR) - int((a + .1) * SR))]) for a in (1.3, 2.1, 3.2)])
bell = load('2-56926-A', 1.08, 3.2); F = np.fft.rfftfreq(len(bell), 1 / SR); X = np.abs(np.fft.rfft(bell * np.hanning(len(bell)))); X[F < 150] = 0; f0 = F[X.argmax()]
b = cut(bell, 160) * np.exp(-np.arange(len(bell)) / SR * 1.1); save(trim(b), 'bell'); man['bell'] = {'files': ['bell.mp3'], 'hz': round(float(f0), 1)}
la, lb, lc = load('5-244526-A', 0, 2.6), load('5-259514-A', 3.7, 5), load('1-73123-A', 0, 1.1)
H('ape', [pitch(cut(la[:int(.95 * SR)], 200), 1.12), pitch(cut(la[int(1.15 * SR):int(2.2 * SR)], 200), 1.2), pitch(cut(lb, 200), 1.42), pitch(cut(lc, 200), 1.5)])
# ---- places ----
H('drip', [cut(y, 250) for y in hits(cut(load('3-166326-A'), 250), 7, .5, .13, 45)]); L('rainout', cut(load('1-26222-A'), 60, 900)); L('night', cut(load('1-59102-A'), 900), blend=.6)

json.dump(man, open(f'{out}/sfx.json', 'w'), indent=1); lic = open(f'{raw}/../raw/esc_license.txt', encoding='utf8').read(); note = ['Every sound in this folder is cut from public domain (CC0) field recordings on Freesound, via ESC-50. Thank you:', '']
for l in lic.split('\n'):
    m = re.match(r'- \[(.+?)\.ogg\]: clip derived from (.*?) \((http\S+)\) by (.*) \[(.*)\]', l)
    if m and m[1] in used: assert m[5] == 'CC0', l; note.append(f'- "{m[2].strip()}" by {m[4]}, {m[3]}')
open(f'{out}/CREDITS.txt', 'w').write('\n'.join(note) + '\n'); print({k: len(v['files']) for k, v in man.items()}, 'bell', man['bell']['hz'], sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB', len(note) - 2, 'credits')
