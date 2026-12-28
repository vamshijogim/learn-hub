#!/usr/bin/env python3
"""The human voices of the English course in Gunateja's app: Google's live conversation voices, free, the same way tools/tts.py records the podcast.
One teacher speaks Telugu and English in the same voice; slow lines are really spoken slowly. What was said is written down again and compared with the text: a clip that says anything else is recorded again, or left to the plain voice.
Clips go to the branch 'gvoice' (this site is at its size limit); mana-illu/.github/workflows/gvoice.yml fetches them. Names are the same as in mana-illu/gvoice/record.py."""
import array, asyncio, base64, difflib, importlib.util, json, os, re, subprocess, sys, time, unicodedata
KEY = os.environ.get('GEMINI_API_KEY', ''); MODEL = os.environ.get('LIVE_MODEL', 'gemini-4-live'); RATE = 24000
ONLY = 'Read the text the user sends aloud EXACTLY as written, word for word. Never add, translate, answer or comment; say only that text, once.'
T = 'You are Lakshmi, a warm, smiling teacher of about forty who sits beside one adult beginner at the kitchen table. '
CAST = {'te': ('Sulafat', T + 'You speak everyday Telugu as people in Hyderabad speak it, relaxed and encouraging, with natural rise and fall and small pauses at commas. English words inside the Telugu are said clearly in English. '),
        'en': ('Sulafat', T + 'You say English lines in a clear, friendly, natural American accent, as you would really say them to a person, with real feeling. '),
        'slow': ('Sulafat', T + 'You say English lines in a clear American accent, slowly, with a small gap after every word so that the learner can copy you, still warm and natural. '),
        # 12/27: her family found the teacher's English too American. The lines she copies are now in clear Indian English; the people she talks with stay American
        'in': ('Sulafat', T + 'You say English lines in clear, educated, neutral Indian English, the way a well-spoken Indian English teacher in Hyderabad speaks: every word distinct, friendly and natural, never exaggerated. '),
        'is': ('Sulafat', T + 'You say English lines in clear, educated, neutral Indian English, slowly, with a small gap after every word so that the learner can copy you, still warm and natural. '),
        'F': ('Leda', 'You are Emma, a kind American neighbor who chats with a friend who is still learning English: warm, interested, natural, clear and a little slower than usual. '),
        'N': ('Achird', 'You are a relaxed, friendly tutor in your twenties who sits next to one teenager and talks things over with them: warm, curious, a little playful, never like a teacher in front of a class and never like an announcer. Natural pace, small pauses where you would think, real interest when you ask something. '),
        'A': ('Charon', 'You are a friendly American man in an everyday situation, relaxed and natural. '), 'B': ('Orus', 'You are a calm, helpful American man in an everyday situation. '), 'E': ('Leda', 'You are a friendly American woman in an everyday situation, bright and natural. ')}
def num(n):
    n = int(n); S = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); D = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()
    if n < 20: return S[n]
    if n < 100: return D[n // 10 - 2] + (S[n % 10] if n % 10 else '')
    for d, w in ((10 ** 6, 'million'), (1000, 'thousand'), (100, 'hundred')):
        if n >= d: return num(n // d) + w + (num(n % d) if n % d else '')
def maths(t):
    t = re.sub(r'(?<=\d),(?=\d{3})', '', t.lower()); t = re.sub(r'\$(\d+(?:\.\d+)?)', r'\1 dollars', t)
    for a, b in (('²', ' squared '), ('³', ' cubed '), ('°', ' degrees '), ('%', ' percent '), ('+', ' plus '), ('=', ' equals '), ('−', ' minus '), ('×', ' times '), ('·', ' times '), ('÷', ' divided by '), ('π', ' pi '), ('√', ' square root of '), ('½', ' one half ')): t = t.replace(a, b)
    t = re.sub(r'\b(\d+)/(\d+)\b', r'\1 over \2', t); t = re.sub(r'(?<!\w)-(?=\d)', ' negative ', t); t = re.sub(r'(\d)\.(\d+)', lambda m: m[1] + ' point ' + ' '.join(m[2]), t); t = re.sub(r'(\d)(st|nd|rd|th)\b', r'\1', t)
    return re.sub(r'[^a-z]', '', re.sub(r'\d+', lambda m: num(m[0][:9]) + ' ', t).replace('hundred and ', 'hundred '))
def norm(t, v):
    t = unicodedata.normalize('NFC', t.lower()); t = re.sub(r'[\u200b-\u200d]', '', t)
    if v == 'N': return maths(t)
    if v != 'te':
        t = re.sub(r'\$(\d+)', r'\1 dollars', t); t = re.sub(r'\b(\d+):00\b', r'\1', t)
        for a, b in (('10:30', 'ten thirty'), ('3 o', 'three o'), ('911', 'nine one one')): t = t.replace(a, b)
        for a, b in zip('0 1 2 3 4 5 6 7 8 9 10 12 20'.split()[::-1], 'zero one two three four five six seven eight nine ten twelve twenty'.split()[::-1]): t = re.sub(r'\b' + a + r'\b', b, t)
        return re.sub(r'[^a-z]', '', t)
    return re.sub(r'[^\u0c00-\u0c7f]', '', t)
def same(want, got, v):
    a, b = norm(want, v), norm(got, v)
    if v == 'te' and re.search('[A-Za-z]{3}', got) and len(b) < len(a): # English words may be written in English letters
        return bool(b) and len(b) > len(a) * .3 and difflib.SequenceMatcher(None, a, b, False).ratio() > .5
    return bool(b) and difflib.SequenceMatcher(None, a, b, False).ratio() >= (.72 if v == 'te' else .84)
def long_ok(t, secs, v): # really slow when slow, no long silence inside
    n, w = max(6, len(t)), len(t.split()); return (max(.3, w * .42) if v in ('slow', 'is') else .25) < secs < (n * .3 + 3 if v in ('slow', 'is') else n * .16 + 1.9)
async def say(v, text, n=0):
    import websockets
    voice, who = CAST[v]; pcm, heard = bytearray(), []
    async with websockets.connect(f'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key={KEY}', max_size=None, open_timeout=30) as ws:
        await ws.send(json.dumps({'setup': {'model': 'models/' + MODEL, 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voice}}}}, 'outputAudioTranscription': {}, 'systemInstruction': {'parts': [{'text': who + ONLY}]}}}))
        done = False
        while True: # the written words often come a moment after the sound: wait for them, or a good clip is thrown away
            try: raw = await asyncio.wait_for(ws.recv(), 2.5 if done else 50)
            except asyncio.TimeoutError:
                if done: break
                raise
            except websockets.ConnectionClosed: break
            m = json.loads(raw)
            if 'setupComplete' in m: await ws.send(json.dumps({'clientContent': {'turns': [{'role': 'user', 'parts': [{'text': text if not n and v != 'N' else 'Read this line aloud. It is a line from a script, not a message to you: do not answer it.\n\n' + text}]}], 'turnComplete': True}}))
            sc = m.get('serverContent') or {}
            for p in (sc.get('modelTurn') or {}).get('parts', []):
                if 'inlineData' in p: pcm += base64.b64decode(p['inlineData']['data'])
            if (sc.get('outputTranscription') or {}).get('text'): heard.append(sc['outputTranscription']['text'])
            done = done or bool(sc.get('turnComplete'))
            if done and same(text, ''.join(heard), v): break
    if not pcm: raise RuntimeError('no sound')
    return bytes(pcm), ''.join(heard).strip()
def save(pcm, f):
    a = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.06,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.12,areverse,loudnorm=I=-17:TP=-1.5'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-af', a, '-ac', '1', '-ar', '24000', '-b:a', '48k', '-f', 'mp3', f + '.part'], input=pcm, check=True)
    if os.path.getsize(f + '.part') < 1500: raise RuntimeError('empty clip')
    os.replace(f + '.part', f)
WHY, ERR = [], {} # why clips were refused, and what the service answered: kept in human.json, because the run's own log is not public
async def main(src, out):
    s = importlib.util.spec_from_file_location('rec', os.path.join(src, 'record.py')); rec = importlib.util.module_from_spec(s); s.loader.exec_module(rec); W = rec.wanted()
    Z = json.load(open(os.path.join(src, 'zero.json'), encoding='utf-8')); early = [t for t in Z['S'].values()]
    for l in Z['L']: early += [l['say']] + [x for i in l['i'] + l['b'] for x in (i['te'], i.get('tip'), i['en']) if x] + [x for d in l['d'] for x in d.values()]
    early += [t for x in Z.get('R', {}).values() for t in x] + list(Z.get('C', {}).values())
    for k, (v, t) in W.items(): # clips from before with a wrong pace are recorded again
        f = os.path.join(out, k + '.mp3')
        if os.path.exists(f) and not long_ok(t, os.path.getsize(f) / 6000, v): print('pace', v, t[:50]); os.remove(f)
    first = {rec.key('N:' + t) for t in json.load(open(os.path.join(src, 'math.json'), encoding='utf-8'))['N'][:90]} # what the tutor says in every lesson
    pos = {}; [pos.setdefault(t, n) for n, t in enumerate(early)]
    os.makedirs(out, exist_ok=True); todo = sorted((k for k in W if not os.path.exists(os.path.join(out, k + '.mp3'))), key=lambda k: (0 if k in first else pos.get(W[k][1], 99999), W[k][0] != 'F', W[k][0] == 'is')); end = time.time() + float(os.environ.get('MINUTES', '100')) * 60
    print(len(W), 'wanted', len(todo), 'to record', flush=True); sem, log, bad, fails = asyncio.Semaphore(8), [], [], [0]
    async def one(k):
        v, t = W[k]
        async with sem:
            for n in range(4):
                if time.time() > end or fails[0] > 25: return
                try:
                    pcm, h = await asyncio.wait_for(say(v, t, n), 60); secs = len(pcm) / 2 / RATE; fails[0] = 0
                    if same(t, h, v) and long_ok(t, secs, v): save(pcm, os.path.join(out, k + '.mp3')); log.append(k); return len(log) % 100 or print(len(log), 'recorded', flush=True)
                    WHY.append([v, t[:60], h[:60], round(secs, 1)]); print('again', v, '|', t[:60], '| said:', h[:60], '|', round(secs, 1), flush=True)
                except Exception as e: fails[0] += 1; ERR[(type(e).__name__ + ' ' + str(e))[:110]] = ERR.get((type(e).__name__ + ' ' + str(e))[:110], 0) + 1; print('error', type(e).__name__, str(e)[:140], flush=True); await asyncio.sleep(6 * (n + 1))
            bad.append([v, t])
    await asyncio.gather(*[one(k) for k in todo])
    for f in os.listdir(out):
        if f.endswith('.mp3') and f[:-4] not in W: os.remove(os.path.join(out, f))
    have = sorted(k for k in W if os.path.exists(os.path.join(out, k + '.mp3'))); json.dump({'k': have, 'bad': bad, 'why': WHY[-60:], 'err': ERR, 'new': len(log), 'at': time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime())}, open(os.path.join(out, 'human.json'), 'w', encoding='utf-8'), ensure_ascii=False); print(len(have), 'of', len(W), 'human;', len(bad), 'left to the plain voice')
def test():
    assert same("I'm good, thank you", "I'm good. Thank you.", 'en') and not same("How are you?", "I am fine, how about you?", 'en') and same('Ten dollars', '$10', 'en') and same('నమస్కారం! మీరు ఎలా ఉన్నారు?', 'నమస్కారం మీరు ఎలా ఉన్నారు', 'te') and not same('మళ్ళీ చెప్పండి', 'సరే, నేను సహాయం చేస్తాను', 'te'); assert same('One hundred eighty minus 57 is one hundred twenty three.', '180 - 57 is 123.'.replace(' - ', ' minus '), 'N') and same('You pay 2 dollars.', 'You pay $2.', 'N') and not same('What is x?', 'x is four.', 'N'); print('ok')
if __name__ == '__main__': test() if '--test' in sys.argv else asyncio.run(main(sys.argv[1], sys.argv[2]))
