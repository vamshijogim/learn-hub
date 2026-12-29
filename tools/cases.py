#!/usr/bin/env python3
"""Keeps the class questions of the two teen apps fresh (teen/more.json) and follows the school district's own plan (teen/pace.json). Free Google AI, no Claude (.github/workflows/cases.yml).
A new question is kept only when two separate solvers, who work it out in writing and never see the answer, both pick it, and a strict examiner finds no fault. Solvers and examiner are always the strong model: when its free share for the day is used up, nothing is added. Public files: nothing personal. Test: --test"""
import datetime as dt, html, json, os, re, sys, time, urllib.error, urllib.request
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import talks
ROOT = os.path.join(H, '..', 'teen'); T = dt.date.today(); MAX = 3000; VER = 2 # raise it when the checks get stricter: older questions leave the app
JUDGE = ['gemini-3.8-flash']; ERR = {}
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
    try: return [x for x in json.load(open(os.path.join(ROOT, 'more.json'), encoding='utf-8')).get('L', []) if x.get('v') == VER]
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
def judge(p):
    """the strong model only, thinking first; {} when it does not answer"""
    for n in range(3):
        for m in JUDGE:
            for name in dict.fromkeys([m, talks.model_auto._known.get(m, '')]):
                if not name or (name != m and 'lite' in name): continue
                try:
                    q = urllib.request.Request(f'{talks.BASE}/{name}:generateContent', json.dumps({'contents': [{'role': 'user', 'parts': [{'text': p}]}], 'generationConfig': {'temperature': .1, 'maxOutputTokens': 40000, 'responseMimeType': 'application/json'}}).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': talks.KEY})
                    j = json.load(urllib.request.urlopen(q, timeout=240)); return json.loads(''.join(x.get('text', '') for x in j['candidates'][0]['content']['parts']))
                except urllib.error.HTTPError as e:
                    which = ''
                    try: which = ' '.join(sorted({re.sub(r'.*(PerDay|PerMinute).*', r'\1', z) for z in re.findall(r'"quotaId": *"([^"]+)"', e.read().decode('utf-8', 'replace'))}))[:40]
                    except Exception: pass
                    k = f'{name} {e.code} {which}'.strip(); ERR[k] = ERR.get(k, 0) + 1
                    if 'PerDay' in which: return {} # nothing more today; asking again only wastes time
                    if e.code == 404: talks.model_auto.newest(talks.BASE, talks.KEY, m)
                except Exception as e: ERR[type(e).__name__] = ERR.get(type(e).__name__, 0) + 1
        time.sleep(25)
    return {}
def solve(L, turn):
    """answers without seeing the key; the choices stand in another order each time"""
    P = [dict(n=i, q=x['q'], o=[x['o'][(k + turn) % 3] for k in range(3)]) for i, x in enumerate(L)]
    r = judge('Answer each question like a careful expert who is the final judge of an exam. First work it out in "r" (one or two short sentences, with every step of a sum written down, one factor for each step of a food chain or a unit change), then "p" is the position (0, 1 or 2) of the one correct choice. If no choice is right, or more than one could be defended, or the question is unclear, give -1. Return ONLY JSON {"L":[{"n":0,"r":"","p":0}]}\n' + json.dumps(P, ensure_ascii=False)) or {}
    return {x['n']: (x['p'] + turn) % 3 for x in r.get('L', []) if isinstance(x, dict) and x.get('p') in (0, 1, 2) and isinstance(x.get('n'), int)}
def check(L):
    """the numbers without a fault; None when the examiner did not answer"""
    r = judge("""You are a strict AP teacher and exam editor. For each item look for ANY fault: the marked answer is wrong or only partly right; another choice could be defended; the reason has a wrong or misleading statement, number or cause; the situation is impossible, silly, or has nothing to do with the question (a chef, robot or astronaut stuck on to a plain definition); it only asks for the name of a part or a definition; words that a good student in this course would find unclear. Write the fault in "f", or an empty text only when you would print it in a real exam book unchanged. Expect to reject at least a third.
Return ONLY JSON {"L":[{"n":0,"f":""}]}\n""" + json.dumps([dict(n=i, course=x.get('c'), q=x['q'], choices=x['o'], right=x['o'][x['a']], reason=x['w']) for i, x in enumerate(L)], ensure_ascii=False))
    return {x['n'] for x in r['L'] if isinstance(x, dict) and x.get('f') == '' and isinstance(x.get('n'), int)} if isinstance(r.get('L'), list) and r['L'] else None
WAIT = os.path.join(ROOT, 'wait.json') # written, but nobody has judged them yet; the apps never read this file
def waiting(old):
    try: L = json.load(open(WAIT, encoding='utf-8'))['L']
    except Exception: return []
    o = []
    for x in L:
        y = good(x, [z['q'] for z in old + o if z['c'] == x.get('c')])
        if y and x.get('c') and x.get('u'): o.append(dict(c=x['c'], u=x['u'], **({'ok': 1} if x.get('ok') else {}), **y))
    return o
def done(plan=0):
    """today's work is finished: questions judged, or the district plan read"""
    try: j = json.load(open(os.path.join(ROOT, 'pace.json' if plan else 'more.json'), encoding='utf-8')); return bool(j.get('now')) and j.get('d') == str(T) and not j.get('err') if plan else j.get('ok') == str(T)
    except Exception: return False
RULES = '''You write questions for bright teenagers who are bored by school books. Course: %s. Unit: %s.
Write 8 questions that make them think: a real situation (hospital, sport, phone, city, kitchen, space, money, nature, an engineer's job), a surprising fact, a mistake somebody makes, or a small sum with friendly numbers. Never "What is the definition of". They must test understanding of this unit at the level of the real course, the way its exam asks. Use a different situation in each, and only one where the thing really happens: the situation must matter for the answer. Never a comparison with a factory, a library or a vault, never "which part is called". Ask why, what happens next, what is the mistake, how much.
Rules: plain everyday English, short sentences, a school term is fine when the course uses it. "q" at most 190 characters and ends with a question mark. "o" three choices, short, similar length, exactly one is right and the wrong ones are mistakes real students make. "a" position of the right one. "w" the reason in one or two short sentences, at most 200 characters, that would convince a doubter. US units and spelling. No politics, no violence, no emoji, no dash as punctuation, nothing unsure or in dispute.
Already used, write nothing close to these: %s
Return ONLY JSON {"L":[{"q":"","o":["","",""],"a":0,"w":""}]}'''
def write(units):
    """the units with the fewest questions first, all of them judged together: three calls to the strong model a run"""
    c, B = bank(); M = more(); tried, pace = set(), {}; A = waiting(B + M); print(len(A), 'waited for a judge')
    try: pace = json.load(open(os.path.join(ROOT, 'pace.json'))).get('now', {})
    except Exception: pass
    while len(tried) < units and len(A) < 40 and len(M) < MAX:
        n = {(k['i'], u): (sum(x['c'] == k['i'] and x['u'] == u for x in B + M) - (6 if pace.get(k['i']) == u else 0), sum(t[0] == k['i'] for t in tried)) for k in c for u in k['u'] if (k['i'], u) not in tried}
        if not n: break
        i, u = min(n, key=n.get); tried.add((i, u)); k = next(z for z in c if z['i'] == i); old = [x['q'] for x in B + M + A if x['c'] == i]
        r = talks.ask(RULES % (k['n'], u, json.dumps([x['q'] for x in B + M if x['c'] == i and x['u'] == u][-40:], ensure_ascii=False))) or {}; L = []
        for x in r.get('L', []):
            y = good(x, old + [z['q'] for z in L])
            if y: L.append(dict(c=i, u=u, **y))
        print(i, '|', u, '|', len(L), 'fit', flush=True); A += L
    K, W, judged = [], [], 0
    if A:
        A = A[:56]; E1 = [x for x in A if not x.get('ok')]; ok = check(E1) if E1 else set()
        if ok is None: W = E1; E1 = [] # no examiner today: they wait
        P = [x for x in A if x.get('ok')] + [x for j, x in enumerate(E1) if j in ok]
        if P:
            s1 = solve(P, 1); s2 = solve(P, 2) if s1 else {}
            if s1 and s2: judged = 1; K = [x for j, x in enumerate(P) if s1.get(j) == x['a'] and s2.get(j) == x['a']]
            else: W += [dict(x, ok=1) for x in P] # the examiner said yes, the solvers are still to come
        elif ok is not None: judged = 1
        print(len(A), 'on the table,', len(P), 'passed the examiner,', len(K), 'kept,', len(W), 'wait')
    json.dump({'L': W}, open(WAIT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    M += [dict(c=x['c'], u=x['u'], d=str(T), v=VER, q=x['q'], o=x['o'], a=x['a'], w=x['w']) for x in K]
    json.dump({'d': str(T), **({'ok': str(T)} if judged else {}), 'last': [len(A), len(K)], 'err': ERR, 'L': M}, open(os.path.join(ROOT, 'more.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (class plan reader)'}), timeout=40).read().decode('utf-8', 'replace')
def follow():
    """what the district plans for these two weeks; when the pages do not open, the last plan is dropped after three weeks and the apps go on without it"""
    links = {}
    for p in PAGES:
        try: h = html.unescape(get(p).replace('\\u002F', '/').replace('\\u002f', '/').replace('\\', ''))
        except Exception as e: ERR['page ' + type(e).__name__] = 1; continue
        for u, t in re.findall(r'<a[^>]+href="(https://docs\.google\.com/document/[^"]+)"[^>]*>(.*?)</a>', h, re.S): links.setdefault(re.sub(r'<[^>]+>|\s+', ' ', t).strip(), u)
    print(len(links), 'plans found'); c, _ = bank(); now, src = {}, {}
    for i, rx in PLAN.items():
        u = next((v for k, v in links.items() if re.search(rx, k)), None)
        if not u: print('no plan for', i); continue
        try: t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html.unescape(re.sub(r'<(script|style).*?</\1>', ' ', get(u), flags=re.S)))).strip()
        except Exception as e: ERR['plan ' + type(e).__name__] = 1; continue
        opt = GEO if i == 'geo' else '; '.join(next(k for k in c if k['i'] == i)['u'])
        r = judge(f'This is a public school pacing guide. Today is {T:%B %d, %Y}. Texas school year: mid August to end of May, winter break about December 21 to January 5. In which unit is the class now, or, during a break, which comes right after it? Then choose from my list the ONE entry that fits best. Return ONLY JSON {{"unit":"name of the unit in the guide","pick":"the entry{", only its short code before =" if i == "geo" else ", copied exactly"}, or empty if the guide does not say"}}\nMY LIST: {opt}\nGUIDE: {t[:24000]}') or {}
        p = str(r.get('pick') or '').strip(); fine = p in (re.findall(r'(\w+)=', GEO) if i == 'geo' else opt.split('; ')); print(i, r, 'kept' if fine else 'not used')
        if fine: now[i] = p; src[i] = str(r.get('unit') or '')[:90]
    keep = {}
    try: keep = json.load(open(os.path.join(ROOT, 'pace.json'), encoding='utf-8'))
    except Exception: pass
    out = {'d': str(T), 'now': now, 'unit': src} if now else {k: keep.get(k) for k in ('d', 'now', 'unit') if keep.get(k) is not None}
    json.dump({**out, 'links': len(links), 'err': ERR}, open(os.path.join(ROOT, 'pace.json'), 'w', encoding='utf-8'), ensure_ascii=False)
def test():
    c, B = bank(); assert len(c) == 5 and len(B) > 100
    for x in B + more(): assert good(x, []), x['q']
    assert not good(dict(q='x?', o=['a', 'b', 'c'], a=0, w='y'), []) and not good(dict(B[0]), [B[0]['q']]); print('ok', len(B), len(more()), 'waiting', len(waiting([])))
if __name__ == '__main__': test() if '--test' in sys.argv else print('today is done') if done('--pace' in sys.argv) and os.environ.get('GITHUB_EVENT_NAME') == 'schedule' else follow() if '--pace' in sys.argv else write(int(os.environ.get('UNITS', '6')))
