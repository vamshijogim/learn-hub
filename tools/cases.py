#!/usr/bin/env python3
"""Keeps the class questions of the two teen apps fresh (teen/more.json) and follows the school district's own plan (teen/pace.json). Free Google AI, no Claude (.github/workflows/cases.yml).
A new question is kept only when two separate solvers, who never see the answer, both pick it, and a checker finds nothing wrong with the reason. Public files: nothing personal. Test: --test"""
import datetime as dt, html, importlib.util, json, os, re, sys, time, urllib.request
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import talks
ROOT = os.path.join(H, '..', 'teen'); T = dt.date.today(); MAX = 3000
BAD = re.compile(r'\b(sex\w*|porn|nude|suicid\w*|self-harm|guns?|weapons?|bombs?|abortion|trump|biden|republican|democrat|http|www)\b|[<>|~]', re.I)
PAGES = ['https://www.friscoisd.org/page/curriculum-and-pacing-secondary-math/', 'https://www.friscoisd.org/page/curriculum-and-pacing-secondary-science/']
PLAN = {'bio': r'^Biology', 'geo': r'^Geometry'}
GEO = 'mid=midpoint; gdist=distance formula; part=dividing a segment; perp=parallel and perpendicular lines; move=transformations; trans=parallel lines and transversals; proof=reasons in proofs; ext=exterior angles and triangle inequality; cong=triangle congruence; iso=isosceles triangles; med=medians, midsegments, altitudes; sim=similarity; spec=special right triangles; sohc=trigonometry; pgm=quadrilaterals and polygons; circ=circles; vol=surface area and volume'

def bank():
    c, L, k, u = [], [], None, None
    for l in open(os.path.join(ROOT, 'bank.txt'), encoding='utf-8').read().split('\n'):
        if l.startswith('#'): i, n = l[1:].split('|'); k = dict(i=i, n=n, u=[]); c.append(k)
        elif l.startswith('@'): u = l[1:].strip(); k['u'].append(u)
        elif l.strip(): p = l.split('|'); L.append(dict(c=k['i'], u=u, q=p[0], o=p[1].split('~'), a=int(p[2]), w=p[3]))
    return c, L
def more():
    try: return json.load(open(os.path.join(ROOT, 'more.json'), encoding='utf-8')).get('L', [])
    except Exception: return []
def words(t): return {w[:6] for w in re.findall(r'[a-z]{4,}', t.lower())}
def good(x, old):
    """shape, length, plain words, nothing asked before"""
    try:
        q, w, o = (re.sub(r'\s+', ' ', str(x['q'])).strip(), re.sub(r'\s+', ' ', str(x['w'])).strip(), [re.sub(r'\s+', ' ', str(z)).strip().rstrip('.') for z in x['o']]); a = x['a']
        if type(a) is not int or not 0 <= a < 3 or len(o) != 3 or len({z.lower() for z in o}) != 3 or not all(0 < len(z) <= 70 for z in o) or not 25 <= len(q) <= 210 or not q.endswith('?') or not 25 <= len(w) <= 230 or BAD.search(' '.join([q, w] + o)) or re.search(r'all of the above|none of the above|both a and b', ' '.join(o), re.I) or '\u2014' in q + w: return None
        if len(o[a]) > 2.2 * max(len(o[i]) for i in range(3) if i != a): return None # the longest answer must not give it away
        W = words(q)
        if any(len(W & words(y)) >= .6 * max(1, min(len(W), len(words(y)))) for y in old): return None
        return dict(q=q, o=o, a=a, w=w)
    except Exception: return None
def solve(L, turn):
    """answers without seeing the key; the choices stand in another order each time"""
    P = [dict(n=i, q=x['q'], o=[x['o'][(k + turn) % 3] for k in range(3)]) for i, x in enumerate(L)]
    r = talks.ask('Answer each question like a careful expert who is the final judge of an exam. "p" is the position (0, 1 or 2) of the one correct choice. If no choice is right, or more than one could be defended, or the question is unclear, give -1. Return ONLY JSON {"L":[{"n":0,"p":0}]}\n' + json.dumps(P, ensure_ascii=False)) or {}
    return {x['n']: (x['p'] + turn) % 3 for x in r.get('L', []) if isinstance(x, dict) and x.get('p') in (0, 1, 2) and isinstance(x.get('n'), int)}
def check(L):
    r = talks.ask('For each item decide if the reason "w" is completely true, fits the right answer, and has no wrong number or claim. Be strict. Return ONLY JSON {"L":[{"n":0,"ok":true}]}\n' + json.dumps([dict(n=i, q=x['q'], right=x['o'][x['a']], w=x['w']) for i, x in enumerate(L)], ensure_ascii=False)) or {}
    return {x['n'] for x in r.get('L', []) if isinstance(x, dict) and x.get('ok') is True}
RULES = '''You write questions for bright teenagers who are bored by school books. Course: %s. Unit: %s.
Write 8 questions that make them think: a real situation (hospital, sport, phone, city, kitchen, space, money, nature, an engineer's job), a surprising fact, a mistake somebody makes, or a small sum with friendly numbers. Never "What is the definition of". They must test understanding of this unit at the level of the real course, the way its exam asks. Use a different situation in each.
Rules: plain everyday English, short sentences, a school term is fine when the course uses it. "q" at most 190 characters and ends with a question mark. "o" three choices, short, similar length, exactly one is right and the wrong ones are mistakes real students make. "a" position of the right one. "w" the reason in one or two short sentences, at most 200 characters, that would convince a doubter. US units and spelling. No politics, no violence, no emoji, no dash as punctuation, nothing unsure or in dispute.
Already used, write nothing close to these: %s
Return ONLY JSON {"L":[{"q":"","o":["","",""],"a":0,"w":""}]}'''
def write(mins):
    c, B = bank(); M = more(); end = time.time() + mins * 60; new = 0; tried = set()
    pace = {}
    try: pace = json.load(open(os.path.join(ROOT, 'pace.json'))).get('now', {})
    except Exception: pass
    while time.time() < end and len(M) < MAX:
        n = {(k['i'], u): sum(x['c'] == k['i'] and x['u'] == u for x in B + M) - (6 if pace.get(k['i']) == u else 0) for k in c for u in k['u'] if (k['i'], u) not in tried}
        if not n: break
        i, u = min(n, key=n.get); tried.add((i, u)); k = next(z for z in c if z['i'] == i); old = [x['q'] for x in B + M if x['c'] == i]
        r = talks.ask(RULES % (k['n'], u, json.dumps([x['q'] for x in B + M if x['c'] == i and x['u'] == u][-40:], ensure_ascii=False))) or {}
        L = []
        for x in r.get('L', []):
            y = good(x, old + [z['q'] for z in L])
            if y: L.append(y)
        if not L: print('nothing usable', i, u); continue
        s1, s2 = solve(L, 1), solve(L, 2); ok = check(L); K = [x for j, x in enumerate(L) if s1.get(j) == x['a'] and s2.get(j) == x['a'] and j in ok]
        print(i, '|', u, '|', len(r.get('L', [])), 'written,', len(L), 'fit,', len(K), 'kept', flush=True)
        M += [dict(c=i, u=u, d=str(T), **x) for x in K]; new += len(K)
        json.dump({'d': str(T), 'L': M}, open(os.path.join(ROOT, 'more.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(new, 'new questions,', len(M), 'in all')
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (class plan reader)'}), timeout=40).read().decode('utf-8', 'replace')
def follow():
    """what the district plans for these two weeks; when the pages do not open, the last plan is dropped after three weeks and the apps go on without it"""
    links = {}
    for p in PAGES:
        try: h = html.unescape(get(p).replace('\\u002F', '/').replace('\\"', '"').replace('\\/', '/'))
        except Exception as e: print('page', type(e).__name__); continue
        for u, t in re.findall(r'<a[^>]+href="(https://docs\.google\.com/document/[^"]+)"[^>]*>(.*?)</a>', h, re.S): links.setdefault(re.sub(r'<[^>]+>|\s+', ' ', t).strip(), u)
    print(len(links), 'plans found'); c, _ = bank(); now, src = {}, {}
    for i, rx in PLAN.items():
        u = next((v for k, v in links.items() if re.search(rx, k)), None)
        if not u: print('no plan for', i); continue
        try: t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html.unescape(re.sub(r'<(script|style).*?</\1>', ' ', get(u), flags=re.S)))).strip()
        except Exception as e: print('plan', i, type(e).__name__); continue
        opt = GEO if i == 'geo' else '; '.join(next(k for k in c if k['i'] == i)['u'])
        r = talks.ask(f'This is a public school pacing guide. Today is {T:%B %d, %Y}. Texas school year: mid August to end of May, winter break about December 21 to January 5. In which unit is the class now, or, during a break, which comes right after it? Then choose from my list the ONE entry that fits best. Return ONLY JSON {{"unit":"name of the unit in the guide","pick":"the entry{", only its short code before =" if i == "geo" else ", copied exactly"}, or empty if the guide does not say"}}\nMY LIST: {opt}\nGUIDE: {t[:24000]}') or {}
        p = str(r.get('pick') or '').strip(); fine = p in (re.findall(r'(\w+)=', GEO) if i == 'geo' else opt.split('; ')); print(i, r, 'kept' if fine else 'not used')
        if fine: now[i] = p; src[i] = str(r.get('unit') or '')[:90]
    if now: json.dump({'d': str(T), 'now': now, 'unit': src}, open(os.path.join(ROOT, 'pace.json'), 'w', encoding='utf-8'), ensure_ascii=False)
def test():
    c, B = bank(); assert len(c) == 5 and len(B) > 100
    for x in B + more(): assert good(x, []), x['q']
    assert not good(dict(q='x?', o=['a', 'b', 'c'], a=0, w='y'), []) and not good(dict(B[0]), [B[0]['q']]); print('ok', len(B), len(more()))
if __name__ == '__main__': test() if '--test' in sys.argv else follow() if '--pace' in sys.argv else write(float(os.environ.get('MINUTES', '8')))
