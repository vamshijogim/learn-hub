#!/usr/bin/env python3
"""What shops charge for the dishes in the "Sell from home" tab (gunateja/sell.json), looked up again every day by .github/workflows/gunateja.yml. No AI, no key.
Writes gunateja/shop.json: {at, p: {"shop|item": [[size, price], ...]}}. The app moves its suggested price with the first shop price of a dish.
A price changes only when the page was read well and the new price is believable (not less than half, not more than double). Anything else keeps the last good one. Test: --test"""
import datetime as dt, html, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor as Pool
G = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'gunateja'); UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x64) AppleWebKit/537.36 Chrome/143 Safari/537.36'}
URL = {'aha': ['https://ahaakitchen.com/menu'], 'mana': ['https://us.manaruchulu.com/', 'https://us.manaruchulu.com/shop/'] + ['https://us.manaruchulu.com/shop/page/%d/' % i for i in range(2, 9)], 'hyd': ['https://www.hyderabadwaala.com/mckinney/menu.html'], 'san': ['https://www.santhiskitchenusa.com/'], 'nid': ['https://nidhicatering.com/' + x for x in ('indian-catering-in-dallas-tx-nidhi-catering/veg-menu/', 'indian-catering-in-dallas-tx-nidhi-catering/breakfast-menu/', 'desserts/')], 'vaa': ['https://vaaraahikitchen.com/catering.html'], 'mug': ['https://www.zingmyorder.com/restaurants/mughlai-express-indian-cuisine-catering-5355-dallas-pkwy-600-frisco-tx']}
def get(u):
    try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode('utf8', 'replace')
    except Exception: return ''
def lines(h):
    h = re.sub(r'(?is)<(script|style|noscript)[^>]*>.*?</\1>', ' ', h); h = re.sub(r'(?i)<br\s*/?>|</?(p|div|li|tr|td|th|h\d|ul|table|section|button|a|article|header|option|label)\b[^>]*>', '\n', h)
    return [x for x in (re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', y))).strip() for y in h.split('\n')) if x]
def mana(h):
    t, o = '|'.join(lines(h)), {}
    for n, a, b, s in re.findall(r"\|([A-Z][A-Z &\-]{3,40})\|\$ ?([\d.]+)(?: – \$ ?([\d.]+)[^|]*)?\|PACK SIZE([^|]*(?:\|(?:\d+ ?(?:Kilo Gram|Grams|pc)))*)", t.replace('|Price range', ' Price range')):
        z = sorted((int(q) * (1000 if u.startswith('K') else 1), u) for q, u in re.findall(r'(\d+) ?(Kilo Gram|Grams|pc)', s))
        if not z: continue
        f = lambda w: '1 kg' if w[0] == 1000 else '%d %s' % (w[0], 'pieces' if w[1] == 'pc' else 'g'); L = [[f(z[0]), float(a)]]
        if b and float(b) < 60: L.append([f(z[-1]), float(b)])
        o.setdefault('mana|' + n.strip(), L)
    return o
def hyd(h):
    o, tr = {}, 0
    for x in lines(h):
        m = re.fullmatch(r"([A-Z][A-Z0-9 ()/'.,-]+?) ?\$([\d.]+)", x)
        if m and '$' not in m[1]: o.setdefault('hydm|' + m[1].strip(), [['one plate', float(m[2])]])
    t = '|'.join(lines(h)); t = t[t.find('Catering Menu'):]
    for n, a, b, c, d in re.findall(r"\|([A-Z][A-Za-z ()/-]+?)\|? ?\$(\d+)\|? ?\$(\d+)\|? ?\$(\d+)\|? ?\$(\d+)(?=\|)", t): o.setdefault('hydc|' + n.strip(), [['small tray', float(d)], ['half tray', float(c)], ['full tray', float(a)]])
    for n, p in re.findall(r"\|([A-Z][A-Za-z /]+?)(?: Per piece)?\|? ?(?:Per piece )?\$(\d(?:\.\d+)?)(?: Each)?(?=\|)", t): o.setdefault('hydp|' + n.strip(), [['one piece', float(p)]])
    m = re.search(r"Idly\|? ?3 for \$(\d+)", t)
    if m: o['hydp|Idly'] = [['3 pieces', float(m[1])]]
    for n, a, b in re.findall(r"\|(Pongal|Poori Sabzi)\|? ?\$(\d+) \([^)]*\)\|? ?\$(\d+)", t): o['hydb|' + n] = [['half tray', float(a)], ['full tray', float(b)]]
    return o
def mug(h):
    o, L = {}, lines(h)
    for i in range(len(L) - 2):
        m = re.fullmatch(r'\$([\d.]+)', L[i + 2])
        if m and re.match(r'Quarter Tray|Minimum 20', L[i + 1]): o.setdefault('mug|' + L[i], [['tray for 5 to 7' if L[i + 1][0] == 'Q' else '20 pieces', float(m[1])]])
    return o
PACK = {**{k: '1 lb' for k in ('Murukulu', 'Chekkidalu', 'Cheti Chekkalu', 'Jonna Jantikalu', 'Ragi Karapusa', 'Cashew Pakodi', 'Peanut Pakodi')}, 'Boondi Laddu': '4 pieces', 'Sunni Undalu': '4 pieces', 'Ravva Laddu': '4 pieces', 'Motichoor Laddu': '5 pieces', 'Dry Fruit Laddu': '5 pieces', 'Kova Kajjikayalu': '4 pieces', 'Bobbatlu': '5 pieces', 'Gulab Jamun': '4 pieces', 'Gavvalu': 'half lb', 'Mysore Pak': 'half lb', 'Ribbon Pakodi': '1 lb', 'Karapusa': '1 lb', 'Boondi Mixture': '1 lb', 'Aloo Samosa': '4 pieces', 'Mirchi Bajji': '4 pieces', 'Regular Punugulu': '10 pieces', 'Chapati': 'one piece', 'Veg Curry Combo': 'box for 3'}
def san(h):
    o = {}
    for li in re.findall(r'(?s)<li\b.*?</li>', h):
        m = re.search(r'(?s)<span class="n">(.*?)<span class="p">\s*\$([\d.]+)', li)
        if not m: continue
        a = re.search(r'(?s)<a[^>]*>(.*?)</a>', m[1]); n = ' '.join(lines(a[1] if a else re.sub(r'(?s)<(em|span)\b.*', '', m[1]))).strip()
        if n: o.setdefault('san|' + n[:60], [['box for 3' if 'Serves 3' in m[1] or 'Family Pack' in n else PACK.get(n, 'one pack'), float(m[2])]])
    return o
def nid(h):
    o, L = {}, lines(h)
    for i, x in enumerate(L):
        m = re.fullmatch(r'([A-Z][^$]{2,60}?)[ :–-]*\$([\d.]+) ?(?:/|per )? ?(pc|Pc|lb)', x)
        if m: o.setdefault('nid|' + m[1].strip(), [['1 lb' if m[3] == 'lb' else 'one piece', float(m[2])]])
        if x.startswith('Small Tray') and i:
            z = [re.fullmatch(w + r' *Tray[ \u200b–-]*\$([\d.]+)', re.sub(r'\s+', ' ', y)) for w, y in zip(('Small', 'Large', 'Extra Large'), L[i:i + 3])]
            if not all(z): continue
            j = i - 1
            while j > 0 and (L[j].startswith('(') or re.match(r'[a-z]', L[j])): j -= 1
            o.setdefault('nid|' + L[j].strip(' :'), [['small tray', float(z[0][1])], ['half tray', float(z[1][1])], ['full tray', float(z[2][1])]])
    return o
def vaa(h):
    o, L = {}, lines(h); n = ''
    for i, x in enumerate(L):
        m = re.search(r'Half \$([\d.]+) ?.*?Full \$([\d.]+)', x) or re.search(r'Half \$([\d.]+)\|.*?Full \$([\d.]+)', '|'.join(L[i:i + 2])); q = re.match(r'\$([\d.]+) (20 pcs|half tray)', x)
        if not (m or q): continue
        j = i - 1
        while j > 0 and ('·' in L[j] or L[j].endswith('.') or L[j] in ('Vegetarian', 'Vegan') or '$' in L[j]): j -= 1
        o.setdefault('vaa|' + L[j], [['half tray', float(m[1])], ['full tray', float(m[2])]] if m else [['20 pieces' if q[2][0] == '2' else 'half tray', float(q[1])]])
    return o
def aha(h):
    o, L = {}, lines(h)
    for a, b in zip(L, L[1:]):
        m = re.fullmatch(r'\$([\d.]+)', b); q = re.fullmatch(r'([A-Z][^$|]{2,50}?) ?\((\d+)\)', a)
        if m and re.match(r'[A-Z]', a): o.setdefault('aha|' + (q[1] if q else a), [[q[2] + ' pieces' if q else 'one tub' if 'Batter' in a else 'one plate' if re.search(r'Pakodi|Punugulu|65', a) else 'one box', float(m[1])]])
    return o
def collect(pages):
    o = {}
    for k, f in (('mana', mana), ('hyd', hyd), ('mug', mug), ('san', san), ('nid', nid), ('vaa', vaa), ('aha', aha)):
        for h in pages.get(k, []):
            for a, b in f(h).items(): o.setdefault(a, b)
    return o
def fresh():
    with Pool(6) as p: return collect({k: list(p.map(get, L)) for k, L in URL.items()})
def merge(old, new, day):
    """old file, fresh prices -> new file; the date moves only when most of what can be looked up was found"""
    p = dict(old['p']); can = [k for k in p if k.split('|')[0] in ('mana', 'hydm', 'hydc', 'hydp', 'hydb', 'mug', 'san', 'nid', 'vaa', 'aha')]; hit = 0
    for k in can:
        n = new.get(k)
        if n and len(n) == len(p[k]) and all(a[0] == b[0] and b[1] / 2 <= a[1] <= b[1] * 2 for a, b in zip(n, p[k])): p[k] = n; hit += 1
    return {'at': day if hit >= len(can) * .6 else old['at'], 'p': p}, hit, len(can)
def test():
    a = mana('<h3>CHEKKALU</h3><span>$ 8.99 – $ 18.99 Price range: $8.99 through $18.99</span><p>PACK SIZE</p><option>1 Kilo Gram</option><option>250 Grams</option>'.replace('<h3>', '<div></div>x<h3>')); assert a == {'mana|CHEKKALU': [['250 g', 8.99], ['1 kg', 18.99]]}, a
    b = hyd('<p>DAL TADKA $11.99</p><p>Catering Menu</p><p>Rice</p><p>Veg Biryani $140 $105 $70 $40</p><p>Samosa Per piece $1.50</p><p>x</p>'); assert b['hydm|DAL TADKA'] == [['one plate', 11.99]] and b['hydc|Veg Biryani'][1] == ['half tray', 70.0] and b['hydp|Samosa'] == [['one piece', 1.5]], b
    c = mug('<p>Kheer</p><p>Quarter Tray (Feeds 5-7)</p><p>$75.00</p>'); assert c == {'mug|Kheer': [['tray for 5 to 7', 75.0]]}, c
    d = san('<li><span class="n"><a href="x">Murukulu</a></span><span class="fill"></span><span class="p">$10.99</span></li><li><span class="n"><a>Paneer Pulav</a> <span class="tag v">Serves 3</span><em>x</em></span><span class="p">$22.99</span></li>'); assert d == {'san|Murukulu': [['1 lb', 10.99]], 'san|Paneer Pulav': [['box for 3', 22.99]]}, d
    e = nid('<p>Samosa $1.50 per pc</p><p>Veg Biryani</p><p>(Long grain rice)</p><p>Small Tray $50.00</p><p>Large Tray $85.00</p><p>Extra Large  Tray $110.00</p>'); assert e == {'nid|Samosa': [['one piece', 1.5]], 'nid|Veg Biryani': [['small tray', 50.0], ['half tray', 85.0], ['full tray', 110.0]]}, e
    v = vaa('<h4>Paneer Tikka Masala</h4><p>Vegetarian · Gluten-Free</p><p>Half $79.99 Full $149.99</p>'); assert v == {'vaa|Paneer Tikka Masala': [['half tray', 79.99], ['full tray', 149.99]]}, v
    w = aha('<h4>Idli (4)</h4><span>$7.99</span><p>x</p><h4>Idly Batter</h4><b>$6.99</b>'); assert w == {'aha|Idli': [['4 pieces', 7.99]], 'aha|Idly Batter': [['one tub', 6.99]]}, w
    o = {'at': '2026-01-01', 'p': {'mana|A': [['250 g', 8.0]], 'isw|B': [['200 g', 5.0]]}}; assert merge(o, {'mana|A': [['250 g', 9.0]]}, 'T')[0] == {'at': 'T', 'p': {'mana|A': [['250 g', 9.0]], 'isw|B': [['200 g', 5.0]]}}; assert merge(o, {'mana|A': [['250 g', 80.0]]}, 'T')[0] == o; assert merge(o, {}, 'T')[0] == o; print('sellprices: test ok')
if __name__ == '__main__':
    if '--test' in sys.argv: test(); sys.exit()
    F = os.path.join(G, 'shop.json'); old = json.load(open(F)); new, hit, can = merge(old, fresh(), dt.date.today().isoformat()); print('shop prices found: %d of %d' % (hit, can))
    if new != old: json.dump(new, open(F, 'w'), ensure_ascii=False, indent=0)
