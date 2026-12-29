#!/usr/bin/env python3
"""Keeps the School tab of the girls' apps current without anybody: (1) every class Frisco ISD offers, from its own public course list; (2) which question of the state's released tests checks which lesson, from the Texas Education Agency's own files; (3) every practice link still opens.
Public course data only. If a source fails or looks wrong, the last good file stays. Runs inside the weekly lessons job."""
import io, json, os, re, sys, urllib.request
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'school'); TEA = 'https://tea.texas.gov/data-reports/staar/staar-released-test-questions'; CAT = 'https://resources.friscoisd.org/api/v2/CourseCatalog'
def get(u, n=9_000_000):
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (family study app)'}), timeout=60) as r: return r.read(n)
def put(f, o):
    p = os.path.join(D, f); s = json.dumps(o, ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n'
    if os.path.exists(p) and open(p, encoding='utf-8').read() == s: print(f, 'same'); return
    open(p, 'w', encoding='utf-8').write(s); print(f, len(s), 'bytes, new')
def clean(t): return re.sub(r'\s+', ' ', re.sub(r'<[^>]*>|&nbsp;|&#\d+;', ' ', t or '').replace('&amp;', '&').replace('&rsquo;', "'").replace('&quot;', '"')).strip()
def catalog():
    from datetime import date
    t = date.today(); y = t.year if t.month >= 7 else t.year - 1; label = f'{y}-{y + 1}'
    d = json.loads(get(CAT + '?year=' + label)); P = d['data']['programs']; L = {}
    for x in P:
        g = [int(a) for a in re.findall(r'\d+', x.get('grade') or '') if 9 <= int(a) <= 12]; n = re.sub(r'\s*@\s*\w+$', '', clean(x.get('courseName')))
        if not g or not n: continue
        t = clean(x.get('longDescription')); t = t[:420].rsplit('. ', 1)[0].rstrip('.') + '.' if len(t) > 420 else t
        o = L.setdefault(n, {'n': n, 'g': [], 'd': clean(x.get('department')), 't': '', 'p': '', 'c': clean(x.get('credit'))}); o['g'] = sorted(set(o['g'] + g))
        if len(t) > len(o['t']): o['t'] = t; o['p'] = '' if re.match(r'(?i)none|n/a', clean(x.get('prerequisites'))) else clean(x.get('prerequisites'))[:160]
    if len(L) < 200: raise SystemExit('catalog too small')
    put('catalog.json', {'y': label, 'L': sorted(L.values(), key=lambda x: x['n'])})
CODE = {'bio': r'(?:B\.)?(\d+)\W*([A-Z])', 'alg1': r'A1\.\d\.(\d+)\W*([A-Z])', 'eng1': r'(\d+)\W*([A-Z])'}
NAME = {'bio': ('biology', 'Biology'), 'alg1': (r'algebra-(?:i|1)', 'Algebra_I'), 'eng1': (r'english-(?:i|1)', 'English_I')}
def tests():
    import openpyxl
    h = get(TEA).decode('utf-8', 'replace').replace('&amp;', '&'); out = {}
    for s, (f, u) in NAME.items():
        have = set(re.findall(r'\|(\d+[A-Z])\b|, (\d+[A-Z])\b', '\n'.join(l for l in open(os.path.join(D, s + '.txt'), encoding='utf-8') if l[0] == '='))); have = {a or b for a, b in have}; T = []
        for yr in sorted(set(re.findall(r'(20\d\d)-(?:staar-)?' + f + r'-student-expectations\.xlsx', h)), reverse=True)[:3]:
            m = re.search(r'href="([^"]*' + yr + r'-(?:staar-)?' + f + r'-student-expectations\.xlsx)"', h); go = re.search(r'href="(https://txpt\.cambiumtds\.com/student/\?testId=[^"]*' + u + '_' + yr + r'[^"]*)"', h)
            if not m or not go: continue
            Q = {}; n = 0
            for ws in openpyxl.load_workbook(io.BytesIO(get(m[1] if m[1].startswith('http') else 'https://tea.texas.gov' + m[1])), data_only=True):
                for r in ws.iter_rows(values_only=True):
                    c = [x for x in r if x is not None]
                    if len(c) > 3 and isinstance(c[0], (int, float)):
                        k = re.match(CODE[s], str(c[2]).strip()); n += 1
                        if k: Q.setdefault(k[1] + k[2], []).append(int(c[0]))
            hit = sum(len(v) for k, v in Q.items() if k in have); print(s, yr, n, 'questions,', hit, 'match a lesson')
            if n < 20 or hit < n * .55 or hit < sum(map(len, Q.values())) * .95: continue # an older standard: the numbers would point to the wrong lesson (12/28: biology 2024 slipped in at 70 %)
            key = re.search(r'href="([^"]*' + yr + r'-staar-' + f + r'-(?:answer-key|answer-keys)[^"]*\.pdf)"', h); T.append({'y': int(yr), 'u': go[1], 'k': ('' if not key else key[1] if key[1].startswith('http') else 'https://tea.texas.gov' + key[1]), 'q': Q})
        if T: out[s] = T
    if len(out) < 3: raise SystemExit('a test is missing')
    put('tests.json', {'src': TEA, 'T': out})
def links():
    bad = []
    for l in open(os.path.join(D, 'links.txt'), encoding='utf-8'):
        u = l.strip().split('|')[-1]
        if u.startswith('http'):
            try: get(u, 2000)
            except Exception as e: bad.append(u + ' ' + str(e))
    print('links bad:', bad or 'none')
if __name__ == '__main__':
    for f in (catalog, tests, links):
        if len(sys.argv) > 1 and f.__name__ not in sys.argv[1:]: continue
        try: f()
        except (Exception, SystemExit) as e: print(f.__name__, 'kept the last good file:', repr(e)[:200])
