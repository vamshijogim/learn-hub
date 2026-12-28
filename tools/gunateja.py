#!/usr/bin/env python3
"""Keeps the video tabs of Gunateja's app fresh, every day, with no AI and no key (.github/workflows/gunateja.yml).
Reads gunateja/course.json (written by hand: the order of the course never changes by itself) and writes gunateja/fresh.json:
 off   videos that no longer play: the app skips them and shows the next one of that step
 lib   stitching videos from the tailors' own channels and playlists (YouTube's public feeds), each put under its course step: the search box and "New this week"
 cook  dishes to try, from the recipe lists the family follows (vamfit/lists.json) and new ones from the same cooks; no noodles; nv = has egg, chicken or fish
 dead  links that did not open twice in a row;  jobs  remote openings that could fit, from public job feeds
Every video is checked with YouTube's own oembed: only one that plays in the app is offered. A failed read keeps the old list. Test: --test"""
import datetime as dt, html, json, os, re, sys, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor as Pool
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G = os.path.join(ROOT, 'gunateja'); T = dt.date.today()
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x64) AppleWebKit/537.36 Chrome/143 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9'}
BAD = re.compile(r'#shorts?\b|funny|comedy|vlog|haul|shopping|price list|live\b|\bjoin\b|admission|golden chance|subscribe|giveaway|\d{1,2} (january|february|march|april|may|june|july|august|september|october|november|december) 20\d\d|parlour|hair|glow|ride', re.I)
NOODLE = re.compile(r'noodle|maggi|pasta|spaghetti|macaroni|vermicelli|semiya|semiyan|sevai|shavige|నూడుల్|సేమియా|పాస్తా|ಶಾವಿಗೆ', re.I)
NV = re.compile(r'\begg(?!\s*-?less|\s*free|plant)|omelet|\bboti\b|\bcrab|\blamb\b|\bgoat\b|royyala|chepala|kodi\b|natukodi|nethalu|chicken|mutton|fish|prawn|shrimp|keema|kheema|meat|biryani.*(chicken|mutton)|గుడ్డు|కోడి|చికెన్|మటన్|చేప|రొయ్య|ఎగ్(?!\s*లెస్)|ಮೊಟ್ಟೆ|ಕೋಳಿ', re.I)
NOFOOD = re.compile(r'\btips?\b|vlog|haul|tour|review|remedy|weight|diabet|sugar patients?|hair|skin|kitchen (tools|items)|cleaning|storage|#shorts?\b|palace|hotel|street|eatery|cafe|shown live|legacy|revealed|complete guide|premix|kidney|syndrome|pancrea|cancer|patient|cough|disease|\bepisode\b|contest|\bft\b|\bsponsor|love story|tasting|how to grow|heritage foods|master chef masala|nephro|cholesterol|\bbp\b|thyroid|constipation|immunity|temple tour|making at', re.I)

def get(u, t=30): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read().decode('utf8', 'replace')
def plays(v):
    """1 plays in the app, 0 is gone or may not be shown inside an app, None could not ask"""
    try: j = json.loads(get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://www.youtube.com/watch?v=' + v))); return (1, j.get('author_name', ''))
    except urllib.error.HTTPError as e: return (0, '') if e.code in (400, 401, 403, 404) else (None, '')
    except Exception: return None, ''
def feed(q):
    o = []
    for e in get('https://www.youtube.com/feeds/videos.xml?' + q).split('<entry>')[1:]:
        i, t, d, a = (re.search(r, e) for r in (r'<yt:videoId>([\w-]{11})<', r'<title>([^<]*)', r'<published>([\d-]{10})', r'<name>([^<]*)'))
        if i and t and d: o.append(dict(v=i[1], t=html.unescape(t[1]).strip(), d=d[1], by=html.unescape(a[1]) if a else '', short='/shorts/' in e))
    return o
EMO = re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\u2190-\u21FF]+')
def tidy(t, n=70):
    """a video title in plain words: the part people can read, no hashtags, no shouting"""
    t = re.sub(r'#\S+|@\S+', ' ', EMO.sub(' ', html.unescape(t))); P = [re.sub(r'\s+', ' ', p).strip(' -:.,!?*"\u2013') for p in re.split(r'\|+|//+|\s/\s|\u2022', t)]; P = [p for p in P if len(p) > 5] or [re.sub(r'\s+', ' ', t).strip()]
    en = [p for p in P if len(re.findall(r'[A-Za-z]', p)) > len(p) * .6]; s = max(en or P, key=lambda p: (bool(re.search(r'recipe|cutting|stitching|curry|dosa|rice|cake|blouse|saree|chutney|idli|upma|roti|tutorial', p, re.I)), -abs(len(p) - 38)))
    s = re.sub(r'\b(recipes?|in telugu|in kannada|telugu lo|how to make|how to do|homemade|by [A-Z]\w+)\b', ' ', s, flags=re.I); s = re.sub(r'\([^)]*$', '', re.sub(r'\s+', ' ', s)).strip(' -:.,!&'); s = s.title() if s.isupper() else s
    if len(s) > n: s = s[:n].rsplit(' ', 1)[0]
    return s[:1].upper() + s[1:]
FOOD = set('dosa dosas idli idly idlis upma uppittu uppuma chutney chutneys pachadi sambar sambhar rasam dal pappu curry kura koora pulusu vepudu fry rice pulao pulav biryani khichdi pongal bath roti rotis chapati chapathi paratha parota naan poori puri kulcha cake cookies biscuits bread bun muffin halwa ladoo laddu laddoo payasam payasa kheer burfi barfi peda jamun mysore pak kesari sweet vada vade vadai bonda bajji bhajji bhaji pakoda pakora pakodi punugulu samosa cutlet tikki sandwich wrap frankie frankies pizza burger tacos soup salad kosambari raita smoothie juice milkshake sharbat lassi buttermilk majjiga ganji java ambali malt milk tea coffee poha avalakki atukulu murmura mixture chivda murukku janthikalu jantikalu chekkalu appalu appaalu ariselu pickle avakaya podi pudi powder karam masala korma kurma kofta paneer palak aloo gobi matar rajma chana chole chickpea sprouts omelette omelet chicken mutton fish prawns prawn egg keema kebab manchurian gojju palya saagu sagu saaru saar huli tambuli majjige bisibelebath bele chitranna pulihora tehri akki rotti jolada mudde sangati ragi pancake pancakes waffles pudding custard kulfi cream icecream brownie brownies laddus kozhukattai modak kudumulu bobbatlu holige obbattu dhokla thepla khakhra khandvi undhiyu tikka makhani boondi snack chaat pesarattu attu appam paniyaram ponganalu gunta uthappam oothappam stew kadhi thovve kootu poriyal aviyal thoran girmit usal misal pav vadiyalu perugu daddojanam curd gravy bharta baingan brinjal vankaya bendakaya okra kakarakaya sorakaya dondakaya beerakaya gongura talimpu iguru roast toast rolls roll momos halva chikki pindi unda laddoos finger fingers fries kabab kebabs balls bites tart pie'.split())
def dish(t):
    """the dish in a cooking title, in two to six plain words; '' when the title does not clearly name one"""
    t = re.sub(r'#\S+|@\S+', ' ', EMO.sub(' ', html.unescape(t))); best = (0, '')
    for p in re.split(r'\|+|/+|\u2022|\s[-\u2013\u2014:]+\s?|[()\[\]!?;,.\u201c\u201d"]|\s-|-\s', t):
        p = re.sub(r'[^A-Za-z&\'\- ]', ' ', p); p = re.sub(r"\b(recipes?|in telugu|in kannada|in hindi|telugu lo|how to make|how to do|how to prepare|refreshing|intelugu|results|types|try this|forget|never tried|better than|authentic|perfect|best|tasty|yummy|delicious|ultimate|healthy|instant|quick|easy|simple|homemade|making|swadisht aahara.*|smt .*|from .* caterers|by .*|at .*|of (gnana|brahmins).*)(?![a-z])", ' ', p, flags=re.I)
        W = p.split()
        while W and (W[0].lower() in ('and', '&', 'with', 'for', 'of', 'a', 'the', 'in', 'to', 'very', 'this', '-') ): W = W[1:]
        while W and (W[-1].lower() in ('and', '&', 'with', 'for', 'of', 'a', 'the', 'in', 'to', 'style', 'special', 'very', 'this', 'without', 'no', '-') or len(W[-1]) == 1): W = W[:-1]
        k = sum(w.lower().strip("'") in FOOD for w in W); other = [w for w in W if w.lower() not in ('and', '&', 'with', 'for', 'of', 'style', 'special', 'high', 'protein', 'breakfast', 'snack', 'evening', 'rich', 'vegan', 'indian', 'time', 'tea', 'snacks', 'curry', 'spicy', 'crispy', 'sweet', 'packed', 'less', 'in', 'oil', 'free', 'vegetable', 'soft')]
        if k and 2 <= len(W) <= 7 and len(other) >= 1 + (len(W) > 2 and k < 1): 
            sc = (k + (2 <= len(W) <= 5) * 1.5 + min(len(other), 3) * .3); best = max(best, (sc, ' '.join(w if w.isupper() is False and w[:1].isupper() else w.capitalize() if w.lower() not in ('and', 'with', 'for', 'of', 'in') else w.lower() for w in W)), key=lambda b: b[0])
    return best[1]
def step(t, steps):
    """the course step a title belongs to; the later, more special step wins; '' when none"""
    order = ['s10', 's9', 's8', 's3', 's2', 's7', 's6', 's4', 's5', 's1']; Q = {s['id']: s['q'] for s in steps}
    return next((i for i in order if re.search(Q[i], t, re.I)), '')
def stitching(C, old):
    lib = {x['v']: dict(x, t=x['t']) for x in old.get('lib', [])}; seen = {x['v'] for s in C['stitch'] for x in s['v']}; ok = 0
    for q, by in [('channel_id=' + c, n) for c, n in C['src']['ch']] + [('playlist_id=' + p, '') for p in C['src']['pl']]:
        try: L = feed(q); ok += 1
        except Exception as e: print('feed', q[-24:], type(e).__name__); continue
        for x in L:
            s = '' if x['short'] or BAD.search(x['t']) or x['v'] in seen else step(x['t'], C['stitch'])
            if s and x['v'] not in lib: lib[x['v']] = dict(v=x['v'], t=tidy(x['t']), by=by or x['by'], d=x['d'], s=s)
    print('stitching feeds read:', ok); return sorted(lib.values(), key=lambda x: x['d'], reverse=True)[:400]
def cooking(old):
    pool = {x['v']: x for x in old.get('cook', [])}
    try: L = json.loads(get('https://vamshijogim.github.io/vamfit/lists.json', 60))['L']; F = json.loads(get('https://vamshijogim.github.io/vamfit/follow.json'))['L']
    except Exception as e: print('lists', type(e).__name__); L, F = [], []
    def add(v, t, by, sec, d=''):
        n = dish(t)
        if v in pool or not n or NOODLE.search(t) or NOFOOD.search(t): return
        pool[v] = dict(v=v, t=n, by=by, **({'nv': 1} if NV.search(t) else {}), **({'d': d} if d else {}))
    for x in L:
        if 90 <= (x.get('s') or 0) <= 1500: add(x['id'], x['t'], x.get('ch', ''), x['s'])
    for c in F:
        if c.get('kind') != 'food': continue
        try:
            for x in feed('channel_id=' + c['id']):
                if not x['short']: add(x['v'], x['t'], c['name'], 0, x['d'])
        except Exception as e: print('cook feed', type(e).__name__)
    names = set(); out = []
    for x in sorted(pool.values(), key=lambda x: x.get('d', ''), reverse=True): # the same dish once
        k = re.sub(r'[^a-z]', '', x['t'].lower())
        if k not in names: names.add(k); out.append(x)
    return out[:900]
JOBQ = re.compile(r'telugu|bookkeep|book-keep|accounts? (payable|receivable)|seamstress|sewing|tailor|embroider|recipe|transcri|caption', re.I); JOBX = re.compile(r'\b(senior|sr|manager|lead|director|head|engineer|developer|controller|cpa|principal|architect|sales)\b', re.I)
# only companies with a long public record: a stranger's "remote data entry" advert is the most copied trick there is
KNOWN = re.compile(r'^(duolingo|productive playhouse|intuit|welocalize|transperfect|dataforce|appen|centific|oneforma|rws|lionbridge|telus (digital|international)|languageline.*|cyracom.*|propio.*|google|amazon.*|apple|microsoft|netflix|scribd|coursera|khan academy|bench|pilot|h&r block|robert half|kelly|persolkelly|adp|paychex|gusto|wikimedia.*|3play media|verbit.*|rev|vitac|etsy|joann|preply|italki|cambly|outschool)\b', re.I)
def jobs(old):
    o, ok = [], 0
    def put(t, co, u, d, where, src):
        u = re.sub(r'[?&]utm_[^&]*', '', str(u))
        if t and KNOWN.search((co or '').strip()) and JOBQ.search(t) and not JOBX.search(t) and str(u).startswith('https://') and re.search(r'usa|united states|u\.s|worldwide|anywhere|global|north america|americas', where or 'x', re.I): o.append(dict(t=html.unescape(t)[:90], co=html.unescape(co or '')[:60], u=u, d=str(d)[:10], src=src))
    for q in ('telugu', 'bookkeeper', 'transcription', 'captioning'):
        try:
            for x in json.loads(get('https://remotive.com/api/remote-jobs?limit=40&search=' + urllib.parse.quote(q))).get('jobs', []): put(x.get('title'), x.get('company_name'), x.get('url'), x.get('publication_date'), x.get('candidate_required_location'), 'Remotive')
            ok += 1
        except Exception as e: print('remotive', type(e).__name__, getattr(e, 'code', ''))
        try:
            for x in json.loads(get('https://himalayas.app/jobs/api/search?q=' + urllib.parse.quote(q))).get('jobs', []): put(x.get('title'), x.get('companyName'), x.get('applicationLink') or x.get('guid'), dt.datetime.fromtimestamp(int(x.get('pubDate') or 0), dt.timezone.utc).date(), ', '.join(l if isinstance(l, str) else l.get('name', '') for l in x.get('locationRestrictions') or []) or 'worldwide', 'Himalayas')
            ok += 1
        except Exception as e: print('himalayas', type(e).__name__, getattr(e, 'code', ''))
        try:
            for x in json.loads(get('https://jobicy.com/api/v2/remote-jobs?count=50&geo=usa&tag=' + urllib.parse.quote(q))).get('jobs', []): put(x.get('jobTitle'), x.get('companyName'), x.get('url'), x.get('pubDate'), x.get('jobGeo'), 'Jobicy')
            ok += 1
        except Exception as e: print('jobicy', type(e).__name__, getattr(e, 'code', ''))
    print('job feeds read:', ok, 'fit:', len(o))
    if not ok: o = [x for x in old.get('jobs', []) if KNOWN.search(x['co']) and JOBQ.search(x['t'])]
    lim = str(T - dt.timedelta(days=45)); u = {}; [u.setdefault((x['t'].lower(), x['co'].lower()), x) for x in sorted(o, key=lambda x: x['d'], reverse=True) if x['d'] >= lim]; return list(u.values())[:12]
def link(u):
    """True opens, False the page is gone (404 or 410); a site that refuses robots is not called broken"""
    try: get(u, 25); return True
    except urllib.error.HTTPError as e: return e.code not in (404, 410)
    except Exception: return True
def main():
    C = json.load(open(os.path.join(G, 'course.json'), encoding='utf8')); P = os.path.join(G, 'fresh.json')
    try: old = json.load(open(P, encoding='utf8'))
    except Exception: old = {}
    lib, cook = stitching(C, old), cooking(old); own = [x['v'] for s in C['stitch'] + [s for c in C['other'] for s in c['steps']] for x in s['v']]
    # every course video and every new one each day; the big recipe pool in turn, a seventh a day
    ck = {v: 1 for v in old.get('ck', [])}; turn = [x['v'] for i, x in enumerate(cook) if x['v'] not in ck or i % 7 == T.toordinal() % 7]; ask = list(dict.fromkeys(own + [x['v'] for x in lib] + turn))
    with Pool(8) as p: R = dict(zip(ask, p.map(plays, ask)))
    n = sum(1 for a in R.values() if a[0] is not None); print('videos asked', len(ask), 'answered', n)
    if n < len(ask) * .6: print('YouTube did not answer enough; the old file stays'); return 0
    gone = {v for v, a in R.items() if a[0] == 0}; off = [v for v in own if v in gone or (v in old.get('off', []) and R[v][0] is None)]
    lib = [x for x in lib if x['v'] not in gone]; cook = [x for x in cook if x['v'] not in gone and (R.get(x['v'], (1,))[0] or x['v'] in ck)]
    U = [l['u'] for w in C['work'] for l in w['l']] + [h['u'] for h in C['help']]; b1 = [u for u in U if not link(u)]
    o = dict(at=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d'), off=off, lib=lib, cook=cook, ck=[x['v'] for x in cook], dead=[u for u in b1 if u in old.get('miss', [])], miss=b1, jobs=jobs(old))
    json.dump(o, open(P, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('course videos off:', off, '| stitching library', len(lib), {s['id']: sum(x['s'] == s['id'] for x in lib) for s in C['stitch']}, '| dishes', len(cook), 'non-veg', sum('nv' in x for x in cook), '| links', len(U), 'not found', b1, '| jobs', len(o['jobs'])); return 0
def test():
    C = json.load(open(os.path.join(G, 'course.json'), encoding='utf8')); S = lambda t: step(t, C['stitch'])
    for t, w in [('Saree fall stitching in telugu', 's3'), ('Princess cut blouse cutting', 's10'), ('పట్టు చీరకు పికో ఎలా చేయాలి?', 's3'), ('Latest Beautiful Saree Kuchu Design', 's8'), ('New Model Puff Hands Cutting Pattern', 's7'), ('My holiday', '')]: assert S(t) == w, (t, S(t), w)
    assert BAD.search('Wait 😂 #shorts') and NOODLE.search('Veg Noodles') and NV.search('Egg rice') and not NV.search('Palak dosa'); assert not NV.search('Eggless cake') and not NV.search('Gutti Eggplant Curry'); assert dish('KIDNEY Recharged | NEPHRO SYNDROME Special Episode') == '' and dish('RAGI DOSA RECIPE | రాగి దోస 😋 #dosa') == 'Ragi Dosa', dish('RAGI DOSA RECIPE | రాగి దోస 😋 #dosa'); assert tidy('RAGI DOSA RECIPE | రాగి దోస 😋 #dosa') == 'Ragi Dosa', tidy('RAGI DOSA RECIPE | రాగి దోస 😋 #dosa')
    assert KNOWN.search('Duolingo') and not KNOWN.search('Skillerszone') and not JOBQ.search('Remote Data Entry')
    for s in C['stitch']: assert len(s['v']) >= 3 and s['do'] and s['ok']
    print('ok')
if __name__ == '__main__': test() if '--test' in sys.argv else sys.exit(main())
