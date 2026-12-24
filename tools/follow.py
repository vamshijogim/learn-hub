"""One list of the YouTube hosts the owner follows: follow/list.json. Every reader uses it (ideas.mjs, ai_radar.py, horoscope.mjs here; refresh_food.py and read_lists.py in vamfit).
Rule (12/24/2026): any YouTube link the owner shares means "read this video AND follow its host". Add one:  python3 tools/follow.py add "<link>" ai|health|food|horoscope
It also runs from a GitHub issue the owner opens (Mana Illu, Tools, Follow a YouTube host), so no Claude is needed. The text of an issue is data: only a YouTube link and one of four words are taken from it.
Public file: only public channel names. Test: --test"""
import datetime as dt, html, json, os, re, sys, urllib.parse, urllib.request
P, KINDS = 'follow/list.json', ('ai', 'health', 'food', 'horoscope')
H = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9', 'Cookie': 'SOCS=CAI; CONSENT=YES+1'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=30).read().decode('utf8', 'ignore')
def link(t):
    """('video'|'list'|'channel'|'handle', id) of the first YouTube link in a text, or None"""
    t = str(t or '')[:4000]
    m = re.search(r'https?://(?:www\.|m\.|music\.)?(youtube\.com|youtu\.be)/([^\s"\'<>)\]]*)', t)
    if not m: return None
    host, rest = m[1], m[2]
    v = re.match(r'([\w-]{11})(?![\w-])', rest) if host == 'youtu.be' else re.match(r'(?:watch\?(?:[^#\s]*&)?v=|shorts/|live/|embed/)([\w-]{11})(?![\w-])', rest)
    if v: return 'video', v[1]
    p = re.match(r'playlist\?(?:[^#\s]*&)?list=(PL[\w-]{10,60})', rest)
    if p: return 'list', p[1]
    c = re.match(r'channel/(UC[\w-]{22})(?![\w-])', rest)
    if c: return 'channel', c[1]
    h = re.match(r'(@[\w.\-%]{2,90})', rest)
    return ('handle', urllib.parse.unquote(h[1])) if h else None
def links(t):
    """every different YouTube link in a text, at most 20"""
    out = []
    for u in re.findall(r'https?://[^\s"\'<>)\]]+', str(t or '')[:6000]):
        u = u.rstrip('.,;'); w = link(u)
        if w and w not in [x[1] for x in out]: out.append((u, w))
    return [u for u, _ in out][:20]
def add_all(t, k):
    r = []
    for u in links(t):
        try: r.append('- ' + add(u, k))
        except Exception as e: r.append('- Not added, YouTube did not answer for ' + u)
    return '\n'.join(r) or 'No YouTube link was found in the text.'
def kind(t): m = re.search(r'\bkind:\s*(ai|health|food|horoscope)\b', str(t or '').lower()); return m[1] if m else 'ai'
def host(w, i):
    """(channel id, name, title) from YouTube itself"""
    if w == 'video':
        j = json.loads(get('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote(f'https://www.youtube.com/watch?v={i}', safe=''))); u, name, title = j['author_url'], j['author_name'], j['title']
    else: u, name, title = 'https://www.youtube.com/' + (i if w == 'handle' else 'channel/' + i), '', ''
    h = get(u) if w != 'channel' else ''; m = re.search(r'"externalId":"(UC[\w-]{22})"', h) or re.search(r'<link rel="canonical" href="https://www\.youtube\.com/channel/(UC[\w-]{22})"', h)
    c = i if w == 'channel' else m[1] if m else ''
    if not name: x = get('https://www.youtube.com/feeds/videos.xml?channel_id=' + c); name = html.unescape((re.search(r'<name>([^<]+)</name>', x) or [0, ''])[1])
    return c, re.sub(r'[<>"`\\{}]', '', name)[:60], title
def load():
    try: return json.load(open(P, encoding='utf8'))
    except FileNotFoundError: return {'L': [], 'lists': []}
def add(t, k):
    w = link(t); D = load(); day = dt.date.today().isoformat()
    if not w: return 'No YouTube link was found in the text.'
    if w[0] == 'list':
        if k != 'food': return 'A playlist can be followed for Food only. For the others, paste a video or the host page.'
        if w[1] in [x['id'] for x in D['lists']]: return 'This playlist is already followed.'
        D['lists'].append({'id': w[1], 'on': day}); r = 'The playlist is followed. Its dishes reach the menu after the morning run.'
    else:
        c, name, title = host(*w)
        if not c: return 'YouTube did not give the host. Try the link of the host page.'
        old = next((x for x in D['L'] if x['id'] == c), None); r = f'Already following {name}.' if old else f'Now following {name} ({k}).'
        if not old: D['L'].append({'id': c, 'name': name, 'kind': k, 'on': day})
        if w[0] == 'video' and k == 'ai':
            f = 'videos/links.txt'; s = open(f, encoding='utf8').read()
            if w[1] not in s: open(f, 'a', encoding='utf8').write(('' if s.endswith('\n') else '\n') + f'https://www.youtube.com/watch?v={w[1]}\n'); r += ' The video is in line to be read.'
    os.makedirs('follow', exist_ok=True); json.dump(D, open(P, 'w', encoding='utf8'), ensure_ascii=False, indent=1); return r
def test():
    I = 'abcdefghijk'; U = 'UC' + 'a' * 22
    for t, r in [(f'https://www.youtube.com/watch?v={I}&t=486s', ('video', I)), (f'x https://youtu.be/{I}?si=1 y', ('video', I)), (f'https://m.youtube.com/watch?app=x&v={I}', ('video', I)), ('https://www.youtube.com/@PaulJLipsky', ('handle', '@PaulJLipsky')), ('https://www.youtube.com/@claude , next', ('handle', '@claude')),
                 (f'https://www.youtube.com/channel/{U}/videos', ('channel', U)), ('https://www.youtube.com/playlist?list=PLabcdefghijklm', ('list', 'PLabcdefghijklm')), ('https://evil.com/watch?v=' + I, None), ('https://youtube.com.evil.com/@a', None), ('$(rm -rf /)', None), ('', None)]: assert link(t) == r, (t, link(t))
    assert kind('Kind: Food') == 'food' and kind('kind: rm') == 'ai' == kind('')
    assert links(f'a https://youtu.be/{I} , https://www.youtube.com/@claude, https://evil.com/@x https://youtu.be/{I}?t=3') == [f'https://youtu.be/{I}', 'https://www.youtube.com/@claude'] and links('') == []; print('rules right')
if __name__ == '__main__':
    if '--test' in sys.argv: test()
    elif sys.argv[1:2] == ['add']: print(add(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] in KINDS else 'ai'))
    else: t = os.environ.get('TEXT', ''); print(add_all(t, kind(t)))
