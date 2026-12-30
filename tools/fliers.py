"""Reads this week's grocery fliers with the free Gemini key and writes fliers.json (public prices only). No Claude needed.
The pages come from mana-illu/tools/get_ads.py. Every page is read twice by the AI; a price is kept only when both readings agree and it is believable.
mana-illu/tools/merge_fliers.py puts the result into the Deals and shopping lists. Usage: python3 tools/fliers.py MANA_FOLDER [--force]   Test: --test"""
import base64, datetime as dt, json, os, re, subprocess, sys, tempfile, time, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import model_auto
from zoneinfo import ZoneInfo
KEY, BASE = os.environ.get('GEMINI_API_KEY', ''), os.environ.get('GEMINI_BASE', 'https://generativelanguage.googleapis.com/v1beta/models')
MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']; GAP = float(os.environ.get('GAP_S', '8')); free = {}
PER_STORE, PER_CALL = 9, 3
def ask(parts, first):
    """One answer as JSON. Starts with model number `first`; a busy model rests, a used-up one is left out."""
    order = MODELS[first:] + MODELS[:first]
    for _ in range(8):
        L = [m for m in order if free.get(m, 0) != float('inf')]
        if not L: return None
        m = min(L, key=lambda m: (max(free.get(m, 0), time.time()), order.index(m))); time.sleep(max(0, free.get(m, 0) - time.time()) + GAP)
        q = urllib.request.Request(f'{BASE}/{m}:generateContent', json.dumps({'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'temperature': 0, 'maxOutputTokens': 8000, 'responseMimeType': 'application/json'}}).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': KEY})
        try:
            j = json.load(urllib.request.urlopen(q, timeout=120)); t = ''.join(p.get('text', '') for p in j['candidates'][0]['content']['parts'] if not p.get('thought')); return json.loads(t[t.index('{'):t.rindex('}') + 1])
        except urllib.error.HTTPError as e:
            b = e.read().decode('utf8', 'ignore'); print(m, e.code)
            if e.code == 404: # the model was retired: use the newest one
                n = model_auto.newest(BASE, KEY, m)
                if n and n not in MODELS: order.append(n); MODELS.append(n)
            free[m] = float('inf') if e.code == 429 and re.search('PerDay', b) or e.code in (400, 403, 404) else time.time() + 5 * GAP
        except Exception as e: print(m, type(e).__name__); free[m] = time.time() + 3 * GAP
    return None
def prompt(names): return ('These are pages of one grocery flier. Find ONLY these items: ' + '; '.join(names) + '.\nFirst look for the validity dates printed on the pages. Return JSON {"to":"last valid date printed on the pages as YYYY-MM-DD, or empty when no date is printed","items":[{"g":"name exactly as in my list","p":price for ONE unit as a number,"u":"size, like 3 lb bag, per lb, each, dozen, 5 lb","w":"digital coupon, member price or buy 3 when that is needed, else empty"}]}. '
    'Rules: the price must be printed next to the item. For "2 for $5" give 2.5. Leave out an item when the size or price is not clear, when it needs buying a certain amount of money, and when it is a different product (a sauce, a snack, a flavor). Leave out anything you are not sure of. An empty list is a good answer.')
def norm(u): return re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9./% -]', ' ', str(u or '').lower()).replace('pound', 'lb').replace('ounce', 'oz')).strip()
def size(u): m = re.search(r'(\d+(?:\.\d+)?)?\s*-?\s*(lb|oz|ct|count|dozen|gal|each|ea|bunch|bag|pk|pack|kg|g|l)\b', norm(u)); return (m[1] or '1', {'ea': 'each', 'count': 'ct', 'pack': 'pk'}.get(m[2], m[2])) if m else None
def expired(a, b, today):
    """The date printed on the page wins over the website: a store may leave an old flier online (seen 12/24 with a Diwali flier).
    Fliers rarely print the year and the AI guesses it, so only month and day count, in the year nearest to today, and both readings must agree."""
    t = dt.date.fromisoformat(today); D = []
    for x in (a, b):
        m = re.fullmatch(r'\d{4}-(\d\d)-(\d\d)', str((x or {}).get('to') or ''))
        try: D.append(min((dt.date(y, int(m[1]), int(m[2])) for y in (t.year - 1, t.year, t.year + 1)), key=lambda d: abs((d - t).days)))
        except (TypeError, ValueError): return False
    return D[0] == D[1] and D[0] < t
WAY = [('digital', 'digital coupon'), ('member', 'member price'), ('buy', 'when you buy more than one'), ('mix', 'when you buy more than one'), ('for $', 'when you buy more than one')]
def way(*W): t = ' '.join(str(w or '').lower() for w in W); return next((v for k, v in WAY if k in t), '')
def agree(a, b, names, usual):
    """What both readings saw with the same price and size, and at a believable price."""
    def D(x): return {(i.get('g'), size(i.get('u'))): i for i in (x or {}).get('items', []) if isinstance(i, dict) and i.get('g') in names and isinstance(i.get('p'), (int, float)) and size(i.get('u'))}
    A, B, out = D(a), D(b), []
    for k in A:
        p = float(A[k]['p']); q = [v for u, v in usual.get(k[0], []) if size(u) == k[1]]
        if k in B and abs(p - float(B[k]['p'])) < .005 and .1 <= p <= 60 and all(.2 <= p / v <= 1.15 for v in q) and len(norm(A[k]['u'])) <= 30: out.append({'g': k[0], 'p': round(p, 2), 'u': norm(A[k]['u']), **({'w': way(A[k].get('w'), B[k].get('w'))} if way(A[k].get('w'), B[k].get('w')) else {})})
    return out
# Desi Mandi keeps its flier as a plain list on its own page (desimate.app): exact prices and dates, no AI. Only shelf items: no bulk cases, no kitchen food
MSEEN = []
MAP = {'Onions': r'\bonions?\b(?!.*(green|scallion))', 'Tomatoes': r'\btomato(es)?\b', 'Cucumber': r'cucumber', 'Curry leaves': r'curry leaves', 'Coriander': r'cilantro|coriander(?! (powder|seed))', 'Lemon': r'\blemons?\b', 'Spinach (palak)': r'spinach|palak', 'Cauliflower': r'cauliflower', 'Coconut': r'fresh coconut', 'Chicken breast': r'fresh.*boneless chicken breast',
       'Paneer': r'\bpaneer\b(?!.*(tikka|masala|curry))', 'Toor dal': r'toor dal', 'Moong dal': r'moong dal(?!\))', 'Whole moong (also for sprouts)': r'moong whole|whole moong', 'Chana dal': r'chana dal', 'Urad dal': r'urad dal', 'Rajma': r'rajma', 'Ragi flour': r'ragi flour', 'Jowar flour': r'jowar flour', 'Idli rava': r'idli rava', 'Thick poha': r'thick poha', 'Peanuts': r'\bpeanuts\b', 'Soya chunks': r'soya chunks', 'Saunf': r'saunf|fennel seed'}
def shelf(x):
    if not isinstance(x, dict) or not isinstance(x.get('price'), (int, float)) or not .1 <= x['price'] <= 60 or not str(x.get('name') or '').strip(): return False
    return not re.search(r'bulk|wholesale|\bcase\b|kitchen', f"{x['name']} {x.get('department')}", re.I) and not re.match(r'(hot|crispy|char-grilled) ', str(x['name']), re.I)
def mandi(j, names):
    """(from, to, items for the shopping list, the whole shelf list), or None without two real dates"""
    f = j.get('flyer') or {}; b, e = str(f.get('validFrom') or ''), str(f.get('validTo') or '')
    if not all(re.fullmatch(r'\d{4}-\d\d-\d\d', d) for d in (b, e)) or b > e: return None
    X, got = [x for x in j.get('items') or [] if shelf(x)], {}
    def tidy(t, n): return re.sub(r'\s*\((Save|Feature)[^)]*\)|100% ', '', re.sub(r'[<>"`]', '', str(t or ''))).strip()[:n]
    for x in X:
        for g, r in MAP.items():
            if g in names and g not in got and re.search(r, x['name'], re.I) and not (g == 'Onions' and re.search('green|scallion', x['name'], re.I)) and size(x.get('uom')): got[g] = {'g': g, 'p': round(float(x['price']), 2), 'u': norm(x['uom'])[:30]}
    return b, e, list(got.values()), [[tidy(x['name'], 80), round(float(x['price']), 2), tidy(x.get('uom'), 40), round(float(x.get('regularPrice') or 0), 2)] for x in X][:120]
MO = 'january february march april may june july august september october november december'.split()
def slugs(html, T):
    """The weekly fliers named on desimandi.flyerify.com that are good today or start within 9 days: (from, to, name). The names carry no year: the one nearest to today counts"""
    t, out = dt.date.fromisoformat(T), {}
    for n, a, d1, z, d2 in re.findall(r'(desimandi-flyer-([a-z]+)-(\d{1,2})-to-(?:([a-z]+)-)?(\d{1,2}))(?![\d])', html):
        try:
            b = min((dt.date(y, MO.index(a) + 1, int(d1)) for y in (t.year - 1, t.year, t.year + 1)), key=lambda d: abs((d - t).days)); m = MO.index(z or a) + 1
            e = dt.date(b.year + (m < b.month), m, int(d2))
        except ValueError: continue
        if b <= e <= b + dt.timedelta(14) and e >= t and b <= t + dt.timedelta(9): out[n] = (b.isoformat(), e.isoformat(), n)
    return sorted(out.values())
def pull(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
def mandi_pages(out, T):
    """The store's current flier as pictures, for the same double reading as the other stores. Their robots.txt leaves it open"""
    P = {}
    try:
        for b, e, n in slugs(pull('https://desimandi.flyerify.com/').decode('utf8', 'ignore'), T):
            m = re.search(r'https://flyerify\.com/images/offers/\d+/' + n + r'-1-max\.(jpg|jpeg|png|webp)', pull('https://desimandi.flyerify.com/' + n).decode('utf8', 'ignore')); L = []
            for i in range(1, PER_STORE + 1) if m else []:
                try: x = pull(m[0].replace('-1-max.', f'-{i}-max.'))
                except Exception: break
                if len(x) < 5000: break
                p = os.path.join(out, f'mandi_{b}_{i:02d}.' + m[1]); open(p, 'wb').write(x); L.append(p)
            P[('mandi', n, b, e)] = L
    except Exception as x: print('Desi Mandi pictures not read', type(x).__name__)
    return P
def add_mandi(mana, T):
    try: j = json.load(urllib.request.urlopen(urllib.request.Request('https://desimate.app/api/flyerify/latest', headers={'User-Agent': 'Mozilla/5.0'}), timeout=30))
    except Exception as x: print('Desi Mandi not read', type(x).__name__); return
    names = [g['g'] for g in json.load(open(os.path.join(mana, 'deals.json'), encoding='utf8'))['groceries']]; R = mandi(j, names) if isinstance(j, dict) else None
    o = json.load(open('fliers.json', encoding='utf8')) if os.path.exists('fliers.json') else {'v': 3, 'day': T, 'S': {}}
    if not R or o.get('v') != 3: print('Desi Mandi: no dated flier'); return
    b, e, L, A = R
    N = [v for v in o['S'].values() if v['st'] == 'mandi' and v['b'] <= T <= v['e']]
    if e < T and N: b, e, A = N[0]['b'], N[0]['e'], [] # the store's flier page is ahead of its app
    elif e < T and MSEEN: b, e, A = *MSEEN[0], []
    o['M'] = {'b': b, 'e': e, 'c': T, 'L': A if e >= T else []}
    if e >= T and A: o['S'][f'mandi {b} {e}'] = {'st': 'mandi', 'b': b, 'e': e, 'c': T, 'L': L}
    json.dump(o, open('fliers.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1); print('Desi Mandi flier', b, e, 'over' if e < T else f'{len(L)} for the list, {len(A)} items')
def test():
    H = 'x/desimandi-flyer-december-25-to-31" desimandi-flyer-december-25-to-31-1-preview-400.jpg desimandi-flyer-december-18-to-24 desimandi-flyer-december-29-to-january-4 desimandi-flyer-smarch-3-to-9 desimandi-flyer-february-30-to-31'
    assert slugs(H, '2026-12-30') == [('2026-12-25', '2026-12-31', 'desimandi-flyer-december-25-to-31'), ('2026-12-29', '2027-01-04', 'desimandi-flyer-december-29-to-january-4')] and slugs(H, '2027-01-02')[0][1] == '2027-01-04' and slugs('', '2026-12-30') == []
    J = lambda **k: {'flyer': {'validFrom': '2026-12-25', 'validTo': '2026-12-31', **k}, 'items': [{'name': 'Laxmi Chana Dal (Split)', 'price': 4.99, 'regularPrice': 7.99, 'uom': '4 LB Bag'}, {'name': 'Fresh Green Onion / Scallions (Save 68%)', 'price': .79, 'uom': 'Per Bunch'}, {'name': 'Fresh Halal Boneless Chicken Breast', 'price': 5.99, 'uom': 'Per LB'}, {'name': 'Halal Boneless Chicken Breast Bulk Box', 'price': 29.99, 'uom': '25 KG Box'}, {'name': 'Hot Chicken 65', 'price': 6.99, 'uom': 'Tray'}, {'name': 'Free thing', 'price': None}, 7]}
    R = mandi(J(), ['Onions', 'Chana dal', 'Chicken breast']); assert [x['g'] for x in R[2]] == ['Chana dal', 'Chicken breast'] and R[2][0] == {'g': 'Chana dal', 'p': 4.99, 'u': '4 lb bag'} and len(R[3]) == 3 and R[3][1][0] == 'Fresh Green Onion / Scallions', R
    assert mandi(J(validTo='soon'), []) is None and mandi({}, []) is None and mandi(J(validTo='2026-12-01'), []) is None
    N = ['Onions', 'Eggs']; a = {'items': [{'g': 'Onions', 'p': 1.47, 'u': '3 lb bag'}, {'g': 'Eggs', 'p': 2.0, 'u': 'dozen'}, {'g': 'Beer', 'p': 9, 'u': 'each'}]}
    assert agree(a, {'items': [{'g': 'Onions', 'p': 1.47, 'u': '3-lb'}, {'g': 'Eggs', 'p': 2.5, 'u': 'dozen'}]}, N, {}) == [{'g': 'Onions', 'p': 1.47, 'u': '3 lb bag'}]
    assert agree(a, a, N, {'Onions': [('3 lb bag', 9.0)]}) == [{'g': 'Eggs', 'p': 2.0, 'u': 'dozen'}]; assert agree(a, None, N, {}) == []
    E = lambda a, b=None: expired({'to': a}, {'to': b or a}, '2026-12-24')
    assert E('2026-11-08') and not E('2024-12-24') and not E('2026-01-05') and not E('') and not E('2026-11-08', '2026-12-29') and not E('2026-13-45'); assert way('Digital only', '') == 'digital coupon' and way('', None) == ''; print('rules right')
def main():
    mana, T = sys.argv[1], dt.datetime.now(ZoneInfo('America/Chicago')).date().isoformat(); deals = json.load(open(os.path.join(mana, 'deals.json'), encoding='utf8'))
    old = json.load(open('fliers.json', encoding='utf8')) if os.path.exists('fliers.json') else {}
    if old.get('v') != 3: old = {'S': {}}
    names = [g['g'] for g in deals['groceries']]; usual = {g['g']: [(o['u'], o['p']) for o in g['o'] if o.get('u') and not o.get('e')] for g in deals['groceries']}
    out = tempfile.mkdtemp(); txt = subprocess.run([sys.executable, '-I', os.path.join(mana, 'tools/get_ads.py'), out, os.path.join(mana, 'deals.json'), T, '--force'], capture_output=True, text=True, timeout=420).stdout
    S, cur = dict(old['S']), None; pages = {}
    for l in txt.split('\n'):
        m = re.match(r'(\w+) \| (.+?) \| listed (\S+) to (\S+) \|', l)
        if m: cur = (m[1], m[2], m[3], m[4]); pages.setdefault(cur, [])
        elif cur and l.strip().endswith('.webp'): pages[cur].append(l.strip())
    MP = mandi_pages(out, T); pages.update(MP); MSEEN[:] = [(k[2], k[3]) for k in MP if k[2] <= T <= k[3]]
    print({k: len(v) for k, v in pages.items()}); read = 0
    for (st, name, b, e), P in pages.items():
        k = f'{st} {b} {e}'
        if k in S or not P: continue   # this flier was read on an earlier day
        got, okay, gone = {}, True, False
        for i in range(0, min(len(P), PER_STORE), PER_CALL):
            parts = [{'text': prompt(names)}] + [{'inline_data': {'mime_type': 'image/' + {'jpg': 'jpeg'}.get(p.rsplit('.', 1)[-1], p.rsplit('.', 1)[-1]), 'data': base64.b64encode(open(p, 'rb').read()).decode()}} for p in P[i:i + PER_CALL]]
            a = ask(parts, 0); c = ask(parts, 1) if a and (a.get('items') or a.get('to')) else a
            if a is None or c is None: okay = False; break
            if expired(a, c, T): gone = True; got = {}; break
            for x in agree(a, c, names, usual): got.setdefault(x['g'], x)
        if okay: S[k] = {'st': st, 'b': b, 'e': e, 'c': T, 'L': list(got.values()), **({'old': 1} if gone else {})}; read += 1; print(k, 'an old flier, left out' if gone else str(len(got)) + ' prices')
        else: print(k, 'not read, the free AI is used up; next run tries again')
    S = {k: v for k, v in S.items() if v['e'] >= T}
    json.dump({'v': 3, 'day': T, 'S': S, **({'M': old['M']} if old.get('M') else {})}, open('fliers.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1); print('fliers read', read, 'kept', len(S))
if __name__ == '__main__':
    if '--test' in sys.argv: test()
    else:
        main() if KEY else print('No Gemini key')
        add_mandi(sys.argv[1], dt.datetime.now(ZoneInfo('America/Chicago')).date().isoformat())
