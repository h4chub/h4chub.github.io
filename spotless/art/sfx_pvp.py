# The barrel sounds, cut the same way as sfx.py and from the same set of public domain recordings. Usage: python sfx_pvp.py <wavs> <assets/sfx>. Run after sfx.py.
import os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx.py')).read().split('# ---- tools ----')[0]); man = json.load(open(f'{out}/sfx.json'))
def fit(x, s): n = int(s * SR); return np.pad(x, (0, max(0, n - len(x))))[:n]
def big(crack, low, s=1.5, r=.7): # a firework going off right here, with the first second of a thunderclap underneath
    c = fit(pitch(crack, r), s); l = fit(pitch(cut(low, 25, 420), .8), s); y = c / np.abs(c).max() * .9 + l / np.abs(l).max() * .75; return np.tanh(y * 2.1) * np.exp(-np.arange(len(y)) / SR * 2.0)
F1, F2, F3, F4 = load('2-117615-B', .42, 1.6), load('2-117615-E', .98, 2.1), load('2-117616-A', 0, 1.2), load('2-117615-C', 4.35, 5); T1, T2 = load('3-144891-B', .88, 3), load('4-156993-A', .78, 2.8)
H('boom', [big(F1, T1), big(F2, T2, r=.62), big(F3, T1, r=.75), big(F4, T2, r=.66)])
H('crack', [pitch(cut(y, 200), r) for y, r in zip(hits(load('1-160563-B'), 4, .5, .3, 60), (.9, 1, .84, 1.1))])                                # small ones
fire = load('1-17808-A'); L('fuse', eq(cut(even(fire, 80), 1400), (5000, 12000, 5)))
sea = load('2-125966-A', 2.85, 4.6); pour = load('3-108451-B', 2.5, 3.0); H('splash', [np.tanh((fit(sea * np.exp(-np.arange(len(sea)) / SR * 2.2), 1.5) / np.abs(sea).max() + fit(pitch(pour, r), 1.5) / np.abs(pour).max() * 1.1) * 1.6) for r in (.62, .74)])
cans = [hits(load(k), 1, .28, .2)[0] for k in ('3-147343-A', '2-144031-A', '1-69165-A')]; H('clang', [mixdown(fit(pitch(cut(y, 120), .5), .5), fit(pitch(cut(y, 300), .34) * .6, .5)) for y in cans])
gust = load('1-29532-A', 3, 4.4); H('whoosh', [cut(gust[int(a * SR):int((a + .42) * SR)], 260, 5200) * np.hanning(int((a + .42) * SR) - int(a * SR)) ** 1.6 for a in (.1, .5, .9)])
json.dump(man, open(f'{out}/sfx.json', 'w'), indent=1); lic = open(f'{raw}/../raw/esc_license.txt', encoding='utf8').read(); note = open(f'{out}/CREDITS.txt').read().rstrip().split('\n')
for l in lic.split('\n'):
    m = re.match(r'- \[(.+?)\.ogg\]: clip derived from (.*?) \((http\S+)\) by (.*) \[(.*)\]', l)
    if m and m[1] in used: assert m[5] == 'CC0', l; s = f'- "{m[2].strip()}" by {m[4]}, {m[3]}'; note += [] if s in note else [s]
open(f'{out}/CREDITS.txt', 'w').write('\n'.join(note) + '\n'); print({k: len(v['files']) for k, v in man.items()}, len(note) - 2, 'credits')
