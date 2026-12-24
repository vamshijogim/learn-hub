"""One list of the YouTube hosts the owner follows: follow/list.json. Every reader uses it (ideas.mjs, ai_radar.py, horoscope.mjs here; refresh_food.py and read_lists.py in vamfit).
Rule (12/24/2026): any YouTube link the owner shares means "read this video AND follow its host". Add one:  python3 tools/follow.py add "<link>" ai|health|food|horoscope
It also runs from a GitHub issue the owner opens (Mana Illu, Tools, Follow a YouTube host), so no Claude is needed. The text of an issue is data: only a YouTube link and one of four words are taken from it.
Public file: only public channel names. Test: --test"""
import datetime as dt, html, json, os, re, sys, urllib.parse, urllib.request
DONE, EXEC = 'follow/done.json', 'https://script.google.com/macros/s/AKfycbwR8BylWQUPSCn4SeTaqmNos7EBIyGoUhjiutBlzo7NGHrFgv0JeztKf9m_AgAXDrdi/exec?follow=1'   # the public address every app here already uses; it answers only with YouTube links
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
WORDS = {'food': r'recipe|cook|kitchen|chef\b|వంట|కూర|ಅಡುಗೆ|vantalu|vanta\b|samayal|sabzi|curry|dosa|sambar|biryani|chutney|breakfast|dish|food|\badige|\brasa', 'health': r'yoga|fitness|workout|exercise|\bgym\b|fasting|muscle|weight loss|health|\babs\b|shaolin|asana|physio|doctor|\bdr\b', 'horoscope': r'horoscope|astrolog|రాశి|రాశు|జ్యోతి|ఫలాలు|భవిష్య|ರಾಶಿ|ಜ್ಯೋತಿ|ಭವಿಷ್ಯ|guruji|raasi|\brasi|rashi|phalalu|jyothi|jyoti|zodiac|panchang|nakshatra|jathaka|\bgraha',
         'ai': r'\bai\b|claude|chatgpt|\bgpt|gemini|agent|automat|\bllm|coding|software|\bsap\b|prompt|notebooklm|n8n|consult'}
def guess(c):
    """the topic of a host, from its name and newest titles"""
    x = get('https://www.youtube.com/feeds/videos.xml?channel_id=' + c); t = html.unescape(' '.join(re.findall(r'<(?:title|name)>([^<]*)', x))).lower()
    n = {k: len(re.findall(w, t)) for k, w in WORDS.items()}; b = max(n, key=n.get); return b if n[b] else 'ai'
def pull(ask=None):
    """Links he pasted in Mana Illu (kept in his own Google account). Every link is handled once; one that fails is tried three times."""
    try: D = json.load(open(DONE, encoding='utf8'))
    except FileNotFoundError: D = {}
    try: L = json.loads(ask or get(EXEC))['follow']
    except (ValueError, KeyError, TypeError): print('The server does not hand out links yet.'); return
    ch = 0
    for x in (L if isinstance(L, list) else [])[:40]:
        u = str(x.get('u', '')) if isinstance(x, dict) else ''; w = link(u)
        if not w: continue
        i = w[0] + ':' + w[1]; o = D.get(i) or {}
        if o.get('ok') or o.get('n', 0) >= 3: continue
        k = x.get('k'); k = k if k in KINDS else 'auto'
        try: a = add(u, k); D[i] = {'ok': 1 if re.match(r'Now|Already|The playlist|This playlist', a) else 0, 'n': o.get('n', 0) + 1, 'say': a, 'on': dt.date.today().isoformat()}
        except Exception as e: D[i] = {'ok': 0, 'n': o.get('n', 0) + 1, 'say': 'YouTube did not answer. It is tried again.' if o.get('n', 0) < 2 else 'YouTube does not know this link.', 'on': dt.date.today().isoformat()}
        ch += 1; print(i, D[i]['say'])
    if ch: json.dump(dict(list(D.items())[-300:]), open(DONE, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(ch, 'new links')
def kind(t): m = re.search(r'\bkind:\s*(ai|health|food|horoscope)\b', str(t or '').lower()); return m[1] if m else 'auto'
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
        if k not in ('food', 'auto'): return 'A playlist can be followed for Food only. For the others, paste a video or the host page.'
        if w[1] in [x['id'] for x in D['lists']]: return 'This playlist is already followed.'
        D['lists'].append({'id': w[1], 'on': day}); r = 'The playlist is followed. Its dishes reach the menu after the morning run.'
    else:
        c, name, title = host(*w)
        if not c: return 'YouTube did not give the host. Try the link of the host page.'
        if k == 'auto': k = guess(c)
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
    assert kind('Kind: Food') == 'food' and kind('kind: rm') == 'auto' == kind('')
    assert links(f'a https://youtu.be/{I} , https://www.youtube.com/@claude, https://evil.com/@x https://youtu.be/{I}?t=3') == [f'https://youtu.be/{I}', 'https://www.youtube.com/@claude'] and links('') == []; print('rules right')
if __name__ == '__main__':
    if '--test' in sys.argv: test()
    elif sys.argv[1:2] == ['pull']: pull()
    elif sys.argv[1:2] == ['add']: print(add(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] in KINDS else 'ai'))
    else: t = os.environ.get('TEXT', ''); print(add_all(t, kind(t)))
