# Takes the blotches out of light that is already baked: every piece of the unwrap is smoothed within its own outline, small ones more. Usage: python smooth.py <maps folder> <map>[:rounds]...
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, grey_dilation as gd
D = sys.argv[1]
for arg in sys.argv[2:]:
    name, more = (arg.split(':') + ['1'])[:2]
    j = json.load(open(f'{D}/{name}.json')); n = j['verts']; b = open(f'{D}/{name}.bin', 'rb').read(); u = np.frombuffer(b, '<u2', n * 2, n * 20).reshape(-1, 2) / 65535.; ix = np.frombuffer(b, '<u4', j['idx'], n * 36).reshape(-1, 3); im = Image.open(f'{D}/{name}_light.jpg').convert('RGB'); S = im.size[0]; px = np.asarray(im, np.float32); m = Image.new('L', (S, S)); d = ImageDraw.Draw(m)
    q = np.stack([u[:, 0] * S - .5, (1 - u[:, 1]) * S - .5], 1)[ix]
    for t in q: d.polygon([tuple(v) for v in t], fill=1)
    M = np.asarray(m, np.float32); hole = M < .5; ii = edt(hole, return_distances=False, return_indices=True); soft = lambda s: np.stack([gf(px[..., c] * M, s, truncate=2.2) for c in range(3)], 2) / np.maximum(gf(M, s, truncate=2.2), 1e-4)[..., None]
    for _ in range(int(more) - 1): px = np.where(hole[..., None], px, soft(1.7)) # low light needs a few rounds. Short steps, so nothing leaks from the piece next door
    big = np.clip((edt(~hole) - 5) / 12, 0, 1).astype(np.float32); big = np.clip(gf(gd(big, 21), 4) * 1.3, 0, 1)[..., None]; o = np.where(hole[..., None], 0, soft(.8) * big + soft(1.7) * (1 - big))[ii[0], ii[1]]; Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)).save(f'{D}/{name}_light.jpg', quality=93, subsampling=0); print(name, S, f'covered {M.mean():.2f}, moved {np.abs(o - px)[~hole].mean():.2f}')
