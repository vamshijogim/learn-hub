#!/usr/bin/env python3
"""Which sentences of the girls' apps still need the human voice of the tutor, besides the School steps and class questions: writes school/voice.txt, one per line, most heard first.
mana-illu/gvoice/record.py reads that file. Run after changing the maths openings, practice questions, drawn lessons or the feel page. --check only compares."""
import glob, json, os, re, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); L = []
add = lambda t: L.append(re.sub(r'\s+', ' ', str(t or '')).strip()) if t else None
rd = lambda f: open(os.path.join(R, f), encoding='utf-8').read()
js = "globalThis.window=globalThis;globalThis.document={querySelector(){return null}};for(const f of process.argv.slice(1))require(f);"
node = lambda code, *f: json.loads(subprocess.run(['node', '-e', code, *[os.path.abspath(os.path.join(R, x)) for x in f]], capture_output=True, text=True, check=True).stdout)
[add(t) for t in node(js + "console.log(JSON.stringify(Object.values(SCHF.mt).flatMap(x=>x.say)))", 'school/film/kit.js', 'school/film/mt.js')]
S = 'geo alg1 eng1 bio hug hea com eng4 gov econ stat apes art phy'.split()  # Spanish waits for a voice that speaks both
for s in S:
    for l in rd(f'school/{s}.txt').split('\n'):
        if l[:1] == '?': p = l[1:].split('|'); add(p[0]); add(p[2])
s = ''
for l in rd('school/more.txt').split('\n'):
    if l[:1] == '#': s = l[1:].strip()
    elif l[:1] == '?' and s != 'spa': p = l[1:].split('|'); add(p[0]); add(p[2])
names = ['', 'one quick question', 'two quick questions', 'three quick questions']
for i in [x['id'] for x in json.loads(rd('concepts/index.json'))['items']]:
    if not re.match('(g9|eng|med)-', i): continue
    c = json.loads(rd(f'concepts/{i}.json')); n = len(c['quiz']); add(c['title'] + '. ' + (c.get('hook') or '')); [add(x['say']) for x in c['steps']]; add('Your turn. ' + (names[n] if n < 4 else f'{n} quick questions') + '.')
    for r in range(n + 1): add(f"You got {r} out of {n}. {'Perfect!' if r == n else 'Great work!'}")
    for q in c['quiz']:
        ex = q[4] if len(q) > 4 else []
        for j in range(len(q[1])):
            t = (ex[j] if j < len(ex) else '') or ''
            if j == q[2]: t = t or q[3]; add(t); add(re.sub(r'^Right\.\s*', '', t))
            else: add(t + ' Try again.')
pl = lambda t: re.sub(r'\s+([,.?!])', r'\1', re.sub(r'\s+', ' ', re.sub(r'[*|^]', ' ', t))).strip()  # plain() in speak.js
[add(pl(x)) for t in node('console.log(JSON.stringify(' + re.search(r'const TIPS = (\[\[.*?\]\]);', rd('speak/speak.js'), re.S)[1] + '))') for x in t[2:4]]
[add(pl(x['en'])) for p in json.loads(rd('speak/lines.json')) if p.get('w') == 'kid' for x in p['l']]  # Speak well
for a in ('jeevika', 'vibha'):  # the feel page: start, rest, moves, swaps, food
    f = os.path.join(R, '..', a, 'feel.js')
    if not os.path.exists(f): continue
    c = open(f, encoding='utf-8').read(); cut = lambda n: re.search(r'\nconst ' + n + r' = (.*?\n[\]}]);', c, re.S)[1]
    code = 'const LNG=' + re.search(r'LNG = (\{.*?\});', c)[1] + ',SWAPS=' + cut('SWAPS') + ',EAT=' + cut('EAT') + ',MOVES=' + cut('MOVES') + ';' + '\n'.join(re.findall(r'\nconst (?:cue|vlines) = .*', c)) + ';console.log(JSON.stringify(vlines()))'
    [add(t) for t in node(code)]
seen = set(); L = [t for t in L if len(t) > 2 and not (t in seen or seen.add(t))]
f = os.path.join(R, 'school', 'voice.txt'); new = '\n'.join(L) + '\n'
if '--check' in sys.argv: ok = os.path.exists(f) and open(f, encoding='utf-8').read() == new; print(len(L), 'lines,', 'up to date' if ok else 'run tools/voice_lines.py'); sys.exit(0 if ok else 1)
open(f, 'w', encoding='utf-8').write(new); print(len(L), 'lines written')
