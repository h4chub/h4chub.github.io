# writes version.json: a short hash of every file the game loads
import hashlib, json, os, sys
root = sys.argv[1]; files = {}
for d in ('src', 'vendor', 'assets'):
    for p, _, fs in os.walk(os.path.join(root, d)):
        for f in sorted(fs):
            if f.endswith(('.txt', '.woff2')) or '__pycache__' in p: continue
            q = os.path.join(p, f); files[os.path.relpath(q, root)] = hashlib.sha256(open(q, 'rb').read()).hexdigest()[:8]
files = dict(sorted(files.items())); json.dump({'v': hashlib.sha256(json.dumps(files).encode()).hexdigest()[:8], 'files': files}, open(os.path.join(root, 'version.json'), 'w'), separators=(',', ':'))
print('version', json.load(open(os.path.join(root, 'version.json')))['v'], len(files), 'files')
