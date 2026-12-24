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
def test():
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
    print({k: len(v) for k, v in pages.items()}); read = 0
    for (st, name, b, e), P in pages.items():
        k = f'{st} {b} {e}'
        if k in S or not P: continue   # this flier was read on an earlier day
        got, okay, gone = {}, True, False
        for i in range(0, min(len(P), PER_STORE), PER_CALL):
            parts = [{'text': prompt(names)}] + [{'inline_data': {'mime_type': 'image/webp', 'data': base64.b64encode(open(p, 'rb').read()).decode()}} for p in P[i:i + PER_CALL]]
            a = ask(parts, 0); c = ask(parts, 1) if a and (a.get('items') or a.get('to')) else a
            if a is None or c is None: okay = False; break
            if expired(a, c, T): gone = True; got = {}; break
            for x in agree(a, c, names, usual): got.setdefault(x['g'], x)
        if okay: S[k] = {'st': st, 'b': b, 'e': e, 'c': T, 'L': list(got.values()), **({'old': 1} if gone else {})}; read += 1; print(k, 'an old flier, left out' if gone else str(len(got)) + ' prices')
        else: print(k, 'not read, the free AI is used up; next run tries again')
    S = {k: v for k, v in S.items() if v['e'] >= T}
    json.dump({'v': 3, 'day': T, 'S': S}, open('fliers.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1); print('fliers read', read, 'kept', len(S))
if __name__ == '__main__': test() if '--test' in sys.argv else main() if KEY else print('No Gemini key')
