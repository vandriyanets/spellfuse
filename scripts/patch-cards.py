"""Small helper to apply balance patches to content JSON: python3 scripts/patch-cards.py patch.json"""
import json, sys, glob

patch = json.load(open(sys.argv[1]))
files = glob.glob('content/cards/*.json') + ['content/tokens.json']
done = set()
for f in files:
    cards = json.load(open(f))
    changed = False
    for c in cards:
        if c['id'] in patch:
            for k, v in patch[c['id']].items():
                if v is None:
                    c.pop(k, None)
                else:
                    c[k] = v
            done.add(c['id'])
            changed = True
    if changed:
        # keep the compact one-card-per-block style readable
        with open(f, 'w') as fh:
            json.dump(cards, fh, indent=2, ensure_ascii=False)
            fh.write('\n')
missing = set(patch) - done
if missing:
    print('NOT FOUND:', missing)
print('patched', len(done))
