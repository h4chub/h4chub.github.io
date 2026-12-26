# Adds a signing key's fingerprint to the site's assetlinks.json, once.
import json, sys
p, f = '../.well-known/assetlinks.json', sys.argv[1].strip(); assert len(f) == 95, 'not a SHA-256 fingerprint'
j = json.load(open(p)); k = j[0]['target']['sha256_cert_fingerprints']
if f not in k: k.append(f); open(p, 'w').write(json.dumps(j, indent=2) + '\n')
