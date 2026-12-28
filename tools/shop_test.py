#!/usr/bin/env python3
"""One question: which free Gemini models may search the live web for a product, and are the answers good enough for the Deals page? Writes shop_test.json."""
import json, os, re, time, urllib.request, urllib.error
K = os.environ['GEMINI_API_KEY']; B = 'https://generativelanguage.googleapis.com/v1beta/'; O = {}
def call(m, body):
    t = time.time()
    try: return json.load(urllib.request.urlopen(urllib.request.Request(B + f'models/{m}:generateContent?key={K}', json.dumps(body).encode(), {'Content-Type': 'application/json'}), timeout=90)), round(time.time() - t, 1)
    except urllib.error.HTTPError as e: return {'err': e.code, 'msg': e.read()[:600].decode('utf8', 'replace')}, round(time.time() - t, 1)
    except Exception as e: return {'err': str(e)[:200]}, 0
O['models'] = [m['name'].split('/')[-1] for m in json.load(urllib.request.urlopen(B + f'models?pageSize=1000&key={K}'))['models'] if 'generateContent' in m.get('supportedGenerationMethods', [])]
P = lambda q: f'''Search the web for products to buy in the USA right now: "{q}". Look at many different sellers: big stores, brand sites, small shops and marketplaces. List up to 10 products that are exactly this item, best value first (good rating, many reviews, low price). One line each, nothing else:
product name | seller | price in dollars, or ? if you did not see it | rating, or ? | number of reviews, or ? | one short reason
Only prices and ratings you saw in the search results. Never guess.'''
for m in [x for x in O['models'] if re.match(r'gemini-(2\.5|3\.\d|4).*flash', x) and not re.search('tts|image|live|audio', x)][:12]:
    for q in (['samsung galaxy tab a11+ screen protector'] if O.get('good') else ['samsung galaxy tab a11+ screen protector', 'indian mixer grinder']):
        r, s = call(m, {'contents': [{'role': 'user', 'parts': [{'text': P(q)}]}], 'tools': [{'google_search': {}}], 'generationConfig': {'temperature': .1}})
        c = (r.get('candidates') or [{}])[0]; g = c.get('groundingMetadata') or {}
        O[m + ' | ' + q[:12]] = {'s': s, 'err': r.get('err'), 'msg': r.get('msg'), 'text': ''.join(p.get('text', '') for p in (c.get('content') or {}).get('parts', [])), 'q': g.get('webSearchQueries'), 'links': [(x.get('web') or {}) for x in g.get('groundingChunks', [])][:12], 'sup': (g.get('groundingSupports') or [])[:12]}
        if r.get('candidates') and g.get('groundingChunks'): O['good'] = 1
        time.sleep(3)
        if r.get('err'): break
json.dump(O, open('shop_test.json', 'w'), ensure_ascii=False, indent=1)
