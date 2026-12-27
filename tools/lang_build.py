"""lang/<code>.txt -> lang/lines.json, the language course in Study Notes (lang/lang.js). To add a language: write lang/<code>.txt the same way, add its voice in speak_voice.py and its name in lang.js."""
import glob, json, os
H = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'lang'); O = {}
for f in sorted(glob.glob(H + '/*.txt')):
    c = os.path.basename(f)[:-4]; U = []
    for n, l in enumerate(open(f, encoding='utf-8'), 1):
        p = [x.strip() for x in l.strip().lstrip('#').split('|')]
        if not l.strip(): continue
        if l[0] == '#': assert len(p) == 3, (f, n); U.append({'t': p[0], 'g': p[1], 'tip': p[2], 'l': []})
        else:
            assert len(p) in (2, 3) and all(p), (f, n, l); x = {c: p[0], 'en': p[-1]}
            if len(p) == 3: x['r'] = p[1]; assert len(p[0].split()) == len(p[1].split()), (f, n, l)
            U[-1]['l'].append(x)
    A = [x[c] for u in U for x in u['l']]; E = [x['en'] for u in U for x in u['l']]
    assert len(set(A)) == len(A), [x for x in A if A.count(x) > 1]; print(c, len(U), 'levels', len(A), 'sentences; same English twice:', {x for x in E if E.count(x) > 1}); O[c] = U
json.dump(O, open(H + '/lines.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
