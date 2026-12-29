#!/usr/bin/env python3
"""Every lesson file of the School tab: shape, three steps, two questions, one right answer, drawings that can be drawn, no lesson twice, and every standard the state tests has a lesson."""
import glob, json, os, re, sys
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'school'); bad = []; n = q = 0
ideas = set(re.findall(r"\bid: '([a-z0-9]+)'", ''.join(open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(D, '..', 'maths', 'ideas*.js')))))
cov = {}
for f in sorted(glob.glob(D + '/*.txt')):
    s = os.path.basename(f)[:-4]
    if s in ('links', 'see', 'more', 'voice'): continue
    ids, T, unit = set(), [], ''
    for i, l in enumerate(open(f, encoding='utf-8').read().rstrip('\n').split('\n')):
        w = f'{s}:{i + 1} '; c, r = l[:1], l[1:]
        if i == 0:
            if c != '#' or len(r.split('|')) != 4 or r.split('|')[0] != s: bad.append(w + 'head')
        elif c == '@': unit = r
        elif c == '=':
            p = r.split('|'); own = r[0] != '~'
            if len(p) != 3 or not unit: bad.append(w + 'topic line')
            if p[0] in ids: bad.append(w + 'twice ' + p[0])
            ids.add(p[0]); T.append({'id': p[0], 'own': own, 'w': w, '-': 0, '!': 0, '^': 0, '?': 0}); n += 1
            if not own and p[0][1:] not in ideas: bad.append(w + 'no maths idea ' + p[0])
            for a, m, b in re.findall(r'\b(\d+)([A-Z])(?:-\d*([A-Z]))?', p[2]): cov.setdefault(s, set()).update(a + chr(x) for x in range(ord(m), ord(b or m) + 1))
        elif c in '-!^?' and T:
            T[-1][c] += 1
            if c == '?':
                q += 1; p = r.split('|'); o = p[1].split('~') if len(p) == 3 else []
                if len(o) != 3 or len(set(o)) != 3 or not p[2].strip(): bad.append(w + 'question ' + l[:60])
            if c == '^':
                k, _, v = r.partition('|')
                if k not in ('flow', 'vs', 'parts', 'cycle', 'bars', 'grid') or not v or (k in ('flow', 'cycle') and len(re.split(r'(?<!-)>', v)) < 2) or (k == 'vs' and v.count('|') != 1) or (k == 'bars' and not all(re.fullmatch(r'[^=]+=-?[\d.]+%?', b.strip()) for b in v.split(','))): bad.append(w + 'drawing ' + l[:70])
            if '<' in l and re.search(r'<[a-z/]', l): bad.append(w + 'markup')
        else: bad.append(w + 'unknown line ' + l[:50])
    for t in T:
        if t['own'] and (t['-'] != 3 or t['!'] != 1 or t['?'] != 2 or t['^'] > 1): bad.append(t['w'] + t['id'] + ' parts missing')
        if not t['own'] and any(t[k] for k in '-!^?'): bad.append(t['w'] + 'text under a maths idea')
for s, Y in json.load(open(D + '/tests.json', encoding='utf-8'))['T'].items():
    for y in Y:
        for k in y['q']:
            if k not in cov[s] and not (k + str(y['y'])) in bad: bad.append(f'{s}: standard {k} is in the {y["y"]} state test and has no lesson')
m, u, seen = '', '', {}  # practice questions: every unit of every subject has at least two
for i, l in enumerate(open(D + '/more.txt', encoding='utf-8').read().rstrip('\n').split('\n')):
    c, r = l[:1], l[1:].strip()
    if c == '#': m = r
    elif c == '@': u = r; seen[m, u] = 0
    elif c == '?':
        p = r.split('|'); o = p[1].split('~') if len(p) == 3 else []; q += 1; seen[m, u] = seen.get((m, u), 0) + 1
        if len(o) != 3 or len(set(o)) != 3 or not p[2].strip(): bad.append(f'more:{i + 1} question')
    else: bad.append(f'more:{i + 1} unknown line')
want = {(os.path.basename(f)[:-4], l[1:].strip()) for f in glob.glob(D + '/*.txt') if os.path.basename(f)[:-4] not in ('links', 'see', 'more', 'voice') for l in open(f, encoding='utf-8') if l[0] == '@'}
bad += [f'more: too few for {x}' for x in want if seen.get(x, 0) < 2] + [f'more: no such unit {x}' for x in seen if x not in want]
print(n, 'topics,', q, 'questions,', len(bad), 'faults'); [print(' ', b) for b in bad]; sys.exit(1 if bad else 0)
