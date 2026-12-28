#!/usr/bin/env python3
"""Subjects for the long talks in Gunateja's app (gunateja/talks.json), written by the free Google AI, no Claude (.github/workflows/talks.yml).
 plan   the list below, easy ones first: each is written once and kept
 fresh  one new subject a day from what people talk about in the United States now (public news feeds), the season and the festivals; the newest 40 are kept
Each has 8 questions a friend would ask, with the Telugu and a model answer. tools/gvoice_live.py records the voices. Public file: nothing personal. Test: --test"""
import datetime as dt, html, json, os, re, sys, time, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import model_auto
F = 'gunateja/talks.json'; KEY, BASE = os.environ.get('GEMINI_API_KEY', ''), 'https://generativelanguage.googleapis.com/v1beta/models'; MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']; T = dt.date.today()
PLAN = {1: '''👋 Saying hello to a friend|👨‍👩‍👧 My family|🏠 My house|🍚 What I ate today|☕ Tea or coffee|🌦️ The weather today|🎨 Colors I like|🥭 Fruits I like|🥕 Vegetables at home|⏰ My morning|🌙 My evening|🛏️ Sleep and rest|🐶 Animals and pets|👗 Clothes I wear|🍳 Things in my kitchen|📅 Days of the week|🎂 Birthdays|🚗 Going by car|📱 My phone|😊 How I feel today|🌳 A walk in the park|🧹 Cleaning the house|🍦 Sweets and ice cream|👧 My children and school|🛒 A small shopping list'''.split('|'),
 2: '''🥘 How I cook a curry|🍛 Making dosa for friends|🛍️ Shopping at the grocery store|💰 Saving money on shopping|↩️ Returning something at a store|🩺 Making a doctor appointment|💊 At the pharmacy|🏫 Talking to a teacher|📞 A phone call with an office|🚪 A new neighbor|🎉 Inviting friends home|🪔 Diwali at home|🎨 Ugadi and Sankranti|🦃 Thanksgiving with friends|🎄 Christmas lights and holidays|🎆 New Year plans|🧵 Stitching a blouse|🥻 Sarees and fashion|🪡 My sewing machine|🌻 Growing vegetables at home|🎬 A movie I liked|🎵 Songs and music|📺 A TV show|🍽️ Ordering at a restaurant|☕ Meeting a friend for coffee|✈️ At the airport|🏨 A family trip|🇮🇳 My home town in India|👵 My parents and grandparents|💇 At the hair salon|🧘 Yoga and exercise|🏃 Walking every day|🥗 Eating healthy|📦 A package did not come|🔧 Something is broken at home|🚙 Car wash and gas|🏦 At the bank|📚 At the library|⛈️ A storm is coming|❄️ A cold day|☀️ A hot summer day|👩‍🎓 A graduation party|🎁 Buying a gift|🧒 When my children were small|🛕 A visit to the temple|📸 Photos and memories|🧼 Laundry day|🎓 My school days|🥳 A birthday party|🍕 Food I tried in America'''.split('|'),
 3: '''💼 Working from home|📒 Learning bookkeeping|🗣️ A job interview|💻 Using a computer at work|🧾 Helping a customer|📈 My goals for this year|💡 A small business idea|🍱 Selling home food|🪡 Teaching stitching to others|👩‍👧 Raising teenagers|🎒 Getting ready for college|🌎 Life in India and in America|🗳️ Asking for help politely|😕 Solving a misunderstanding|🙅 Saying no politely|🤝 Making new friends|🕰️ Managing my time|😌 Handling stress|📱 Children and phones|🤖 AI and new technology|🛡️ Staying safe from scam calls|🌱 Taking care of nature|📰 Something I read in the news|🍲 Food then and now|💃 Festivals far from home|🎤 Speaking in a group|🏡 Buying a house one day|🚑 What to do in an emergency|✈️ A dream trip|📖 A story from my childhood|🙏 People I am thankful for|🎯 A habit I want to change|🏆 A proud moment|🎭 Movies in Telugu and English|👩‍🍳 A cooking class for neighbors'''.split('|')}
NEWS = [('trends', 'https://trends.google.com/trending/rss?geo=US'), ('NPR Food', 'https://feeds.npr.org/1053/rss.xml'), ('Good News Network', 'https://www.goodnewsnetwork.org/feed/'), ('NPR Culture', 'https://feeds.npr.org/1008/rss.xml'), ('ScienceDaily', 'https://www.sciencedaily.com/rss/top/health.xml'), ('NASA', 'https://www.nasa.gov/feed/')]
BAD = re.compile(r'\b(sex\w*|drugs?|overdose|suicid\w*|cannabis|alcohol|beer|wine|abortion|wars?|weapons?|guns?|shoot\w*|kill\w*|dead|death|dies|died|murder\w*|rape\w*|politic\w*|election|president|trump|biden|immigra\w*|visa|ice raid|lawsuit|arrest\w*|crash\w*|lottery|casino|nude|porn\w*|passport|social security)\b', re.I); TEL = re.compile(r'[\u0c00-\u0c7f]'); ODD = re.compile(r'[^\x00-\x7f\u00c0-\u00ff\u0c00-\u0c7f\u200b-\u200d\u2010-\u2026]'); RUDE = re.compile(r'నువ్వు|నీకు|నీతో|నీవు|(?:తావు|న్నావు|ావా|తావా)(?![\u0c00-\u0c7f])') # letters of another script; speaking down to a grown-up
LEVEL = {1: 'LEVEL 1, absolute beginner: every question has at most 7 very common words; most can be answered with one or two words, but not only yes or no: "What do you drink in the morning?", "Tea or coffee?". Model answers have 1 to 5 words.', 2: 'LEVEL 2, knows small sentences: questions have at most 11 common words. Model answers have 4 to 10 words.', 3: 'LEVEL 3, can talk a little: open questions of at most 15 words. Model answers have 8 to 16 words.'}
def ask(p):
    for m in MODELS * 2:
        for name in dict.fromkeys([m, model_auto._known.get(m, '')]):
            if not name: continue
            try:
                r = urllib.request.Request(f'{BASE}/{name}:generateContent', json.dumps({'contents': [{'role': 'user', 'parts': [{'text': p}]}], 'generationConfig': {'temperature': .6, 'maxOutputTokens': 16000, 'responseMimeType': 'application/json'}}).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': KEY})
                j = json.load(urllib.request.urlopen(r, timeout=150)); return json.loads(''.join(x.get('text', '') for x in j['candidates'][0]['content']['parts']))
            except urllib.error.HTTPError as e:
                print(name, e.code)
                if e.code == 404: model_auto.newest(BASE, KEY, m)
            except Exception as e: print(name, type(e).__name__)
        time.sleep(6)
V = 2 # raise it when the rules above change: every subject is then written again, and the old one stays until the new one is there
def one(x, lv, i):
    """a subject that is safe to teach, or None"""
    try:
        q = [{k: re.sub(r'\s+', ' ', str(y[k])).strip() for k in ('a', 'at', 'me', 'mt')} for y in x['q']][:8]; t, te = str(x['t']).strip()[:60], str(x['te']).strip()[:80]; hi = {1: 10, 2: 15, 3: 21}[lv]
        q = [y for y in q if y['a'] and y['me'] and len(y['a'].split()) <= hi and len(y['me'].split()) <= hi + 3 and TEL.search(y['at']) and TEL.search(y['mt']) and not TEL.search(y['a'] + y['me'])]
        if len(q) < 6 or not TEL.search(te) or BAD.search(json.dumps([t, q])) or re.search(r'\[|\]|http|_', json.dumps(q)[1:-1].replace('[', '')) or len({y['a'] for y in q}) < len(q) or ODD.search(te + ''.join(y[k] for y in q for k in y)) or RUDE.search(''.join(y['at'] + ' ' + y['mt'] + ' ' for y in q)) or sum(bool(re.match(r'(yes|no)\b', y['me'], re.I)) for y in q) > 4 or any(re.match(r'no\b', y['me'], re.I) and y['mt'].startswith('అవును') for y in q): return None
        return dict(v=V, id=i, lv=lv, i=(str(x.get('i') or '').strip() or '💬')[:8], t=t, te=te, q=q)
    except Exception: return None
RULES = '''You write talks for an app where an adult Telugu-speaking homemaker in Texas learns to speak English. A friendly neighbor, Emma, asks; the learner answers. For each subject write exactly 8 questions in a natural order, like one real chat: from very easy to a little more personal. AT MOST 3 of the 8 questions may be answered with yes or no; the others start with what, which, who, where, when, how, why, or offer a choice (tea or coffee?), so that the learner has to say something of her own. In two or three of them Emma first says one small thing about herself ("I burn my rice every time!"). Questions make a talk, never a survey. Each question must make sense whatever the learner answered before. Everyday American English, contractions welcome, warm, no slang. Never ask for names, addresses, numbers, money amounts, health details or documents. No brands, no politics, no religion debates.
For each question: "a" the question (Emma may put a tiny friendly remark before it), "at" its meaning in natural spoken Telugu script as people in Hyderabad speak, "me" a model answer the learner can copy, true for most people, "mt" the model answer in natural spoken Telugu script. The Telugu must mean exactly the same as the English and sound like a person talking, not like a translation machine: a "No" answer never begins with అవును, Emma and the learner always say మీరు (never నువ్వు), and there is no letter of any other script. Model answers name no ages, jobs or number of children. In the Telugu, common English words may be written in Telugu letters. No emoji, no brackets, no blanks to fill in the sentences.
Return ONLY JSON {"L":[{"n":number of the subject,"i":"one emoji","t":"title in plain English, max 6 words","te":"title in Telugu script","q":[{"a":"","at":"","me":"","mt":""}]}]}\n'''
def feed(s, u):
    try: x = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (news reader)'}), timeout=25).read().decode('utf8', 'replace')
    except Exception as e: print('feed', s, type(e).__name__, getattr(e, 'code', '')); return []
    c = lambda v: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html.unescape(re.sub(r'<!\[CDATA\[|\]\]>', '', v)))).strip(); o = []
    for it in re.findall(r'<item[\s>].*?</item>', x, re.S)[:12]:
        g = lambda k: c((re.search(rf'<{k}[^>]*>(.*?)</{k}>', it, re.S) or [0, ''])[1]); t = g('title'); b = g('ht:news_item_title') or g('description')
        if t and not BAD.search(t + ' ' + b): o.append(dict(src=s, t=t[:140], b=b[:300]))
    return o
def main():
    try: J = json.load(open(F, encoding='utf8'))
    except Exception: J = {'L': []}
    have = {x['id'] for x in J['L'] if x.get('v') == V and one(x, x['lv'], x['id'])}; todo = [(f'p{lv}-{n}', lv, t) for lv in PLAN for n, t in enumerate(PLAN[lv]) if f'p{lv}-{n}' not in have]; left = float(os.environ.get('MINUTES', '25')) * 60 + time.time(); fails = 0
    def keep(): J['at'] = str(T); J['L'].sort(key=lambda x: (x.get('d', ''), ), reverse=True); json.dump(J, open(F, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    if not any(x.get('d') == str(T) and x.get('v') == V and one(x, 2, x['id']) for x in J['L']): # today's
        S = [x for s, u in NEWS for x in feed(s, u)]; print('stories', len(S)); old = [x['t'] for x in J['L'] if x.get('d')][:40]
        if len(S) >= 5:
            r = ask(RULES + LEVEL[2] + f'\nToday is {T:%A %d %B %Y}. Below are things people in the United States read and search now. Choose the ONE subject that is the most useful and pleasant to chat about for her: food, home, family, weather, season, a festival within two weeks (American or Telugu), clothes, films, health habits, nature, new technology. Avoid sad, risky, political or celebrity gossip stories. Use only what the text says and claim nothing else; the questions must be easy to answer without having read it. Add "why": one short sentence in plain English on why people talk about it now. Add "s": the number of the story used, or -1 for season or festival. Not one of these again: {old}\nSTORIES: ' + json.dumps([dict(n=i, **x) for i, x in enumerate(S)], ensure_ascii=False))
            for x in (r or {}).get('L', [])[:1]:
                y = one(x, 2, 'd' + T.strftime('%Y%m%d')); k = x.get('s', -1)
                if y and not BAD.search(str(x.get('why'))): J['L'] = [z for z in J['L'] if z['id'] != y['id']]; y.update(d=str(T), why=str(x.get('why') or '')[:140], src=S[k]['src'] if isinstance(k, int) and 0 <= k < len(S) else ''); J['L'].append(y); print('fresh:', y['t'], '|', y['src']); keep()
                else: print('fresh subject not good enough today')
    while todo and time.time() < left and fails < 5:
        B = [x for x in todo if x[1] == todo[0][1]][:3]; r = ask(RULES + LEVEL[B[0][1]] + '\nSUBJECTS:\n' + '\n'.join(f'{n}. {t}' for n, (_, _, t) in enumerate(B))); got = 0
        for x in (r or {}).get('L', []):
            n = x.get('n') if isinstance(x, dict) else None
            if isinstance(n, int) and 0 <= n < len(B) and B[n] in todo:
                y = one(x, B[n][1], B[n][0])
                if y: y['i'] = B[n][2].split(' ')[0]; y['t'] = B[n][2].split(' ', 1)[1]; J['L'] = [z for z in J['L'] if z['id'] != y['id']] + [y]; todo.remove(B[n]); got += 1
        fails = 0 if got else fails + 1
        if not got: todo = [x for x in todo if x not in B] + B
        else: keep()
        print('written', got, 'left', len(todo), flush=True); time.sleep(4)
    fresh = sorted((x for x in J['L'] if x.get('d')), key=lambda x: x['d'], reverse=True)[:40]; J['L'] = [x for x in J['L'] if not x.get('d')] + fresh
    o = {f'p{lv}-{n}': (lv, n) for lv in PLAN for n in range(len(PLAN[lv]))}; J['L'].sort(key=lambda x: o.get(x['id'], (0, -int(x['id'][1:]) if x.get('d') else 0))); J['at'] = str(T); json.dump(J, open(F, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print(len(J['L']), 'subjects,', len(todo), 'still to write')
def test():
    g = dict(t='Tea', te='టీ', q=[dict(a=f'What do you drink {i}?', at='మీరు ఏం తాగుతారు?', me='I drink tea.', mt='నేను టీ తాగుతాను.') for i in range(8)]); assert one(g, 1, 'x') and not one(dict(g, te='tea'), 1, 'x') and not one(dict(g, te='టీ לפ'), 1, 'x') and not one(dict(g, q=[dict(y, at='నువ్వు ఏం తాగుతావు?') for y in g['q']]), 1, 'x') and not one(dict(g, t='The war'), 1, 'x') and not one(dict(g, q=g['q'][:3]), 1, 'x') and not one(dict(g, q=[dict(y, me='Yes, I do.') for y in g['q']]), 1, 'x')
    A = [t for L in PLAN.values() for t in L]; assert len(set(A)) == len(A) and all(' ' in t for t in A); print('ok', len(A), 'planned')
if __name__ == '__main__': test() if '--test' in sys.argv else main()
