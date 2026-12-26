# Turns raw downloads into the game's sound set: seamless tool loops, trimmed one-shots, sfx.json and the licence note.
# Usage: python sfx.py <raw folder> <assets/sfx>   Raw files are named <name>.wav or .mp3 as in sounds.json. Needs numpy and ffmpeg.
import json, os, subprocess, sys
import numpy as np
SR = 44100; raw, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
spec = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sounds.json')))

def load(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).astype(np.float64); return x - x.mean()
def save(x, name):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', '-map_metadata', '-1', os.path.join(out, name)], input=x.astype(np.float32).tobytes(), check=True)
def env(x, ms=20):
    n = int(SR * ms / 1000); k = len(x) // n; return np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12), n

# the steadiest loud stretch, its tail blended into its head, then padded with itself on both sides
def loop(x, secs, pad=.25, blend=.35):
    e, n = env(x); db = 20 * np.log10(e); b = int(blend * SR); L = min(int(secs * SR), len(x) - b); w = (L + b) // n
    c = np.arange(0, max(1, len(db) - w + 1), 3); score = [db[i:i + w].mean() - 1.6 * db[i:i + w].std() for i in c]; s = c[int(np.argmax(score))] * n; seg = x[s:s + L + b]; L = len(seg) - b
    y = seg[:L].copy(); t = np.linspace(0, np.pi / 2, b); y[:b] = seg[:b] * np.sin(t) + seg[L:L + b] * np.cos(t)
    y *= 10 ** (-20 / 20) / np.sqrt((y ** 2).mean()); p = np.abs(y).max(); y = y if p < .9 else np.tanh(y * 1.1) / 1.1; P = int(pad * SR); return np.concatenate([y[-P:], y, y[:P]]), [pad, L / SR]
# single hits, cut wherever the file goes quiet, loudest first
def hits(x, most, secs):
    e, n = env(x, 5); on = e > e.max() * .06; got = []; i = 0
    while i < len(on):
        if not on[i]: i += 1; continue
        j = i
        while j < len(on) and on[j:j + 16].any(): j += 1
        s = max(0, i * n - int(.003 * SR)); y = x[s:min(len(x), j * n + int(.03 * SR), s + int(secs * SR))].copy()
        if len(y) > .04 * SR: got.append(y)
        i = j + 1
    got.sort(key=lambda y: -np.abs(y).max())
    for y in got[:most]:
        y *= 10 ** (-3 / 20) / np.abs(y).max(); a, z = int(.002 * SR), int(min(.06 * SR, len(y) * .3)); y[:a] *= np.linspace(0, 1, a); y[-z:] *= np.linspace(1, 0, z); yield y

man, note = {}, ['Sounds from Soundza. Free for commercial use, no attribution needed: https://soundza.com/license', '']
for id, d in spec.items():
    e = {k: v for k, v in d.items() if k not in ('from', 'secs', 'takes')}; files = []
    for f in d['from']:
        p = next((q for q in (os.path.join(raw, f['name'] + x) for x in ('.wav', '.mp3')) if os.path.exists(q)), None)
        if not p: print('missing', id, f['name']); continue
        if d.get('kind') == 'loop': y, e['loop'] = loop(load(p), d['secs']); save(y, id + '.mp3'); files = [id + '.mp3']
        else:
            for y in hits(load(p), d.get('takes', 3), d['secs']): files.append(f'{id}{len(files) + 1}.mp3'); save(y, files[-1])
        note.append(f'- {id}: "{f["title"]}" {f["url"]}' + (' (AI-generated)' if f.get('ai') else ''))
        if d.get('kind') == 'loop': break
    if files: e['files'] = files; e.pop('kind', None); man[id] = e
json.dump(man, open(os.path.join(out, 'sfx.json'), 'w'), indent=1); open(os.path.join(out, 'SOUNDZA-LICENSE.txt'), 'w').write('\n'.join(note) + '\n')
print({k: len(v['files']) for k, v in man.items()}, sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024, 'KB')
