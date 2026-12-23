"""Render audio/scripts/*.json into natural-sounding MP3s with Piper neural voices.
Each speaker gets its own voice, with natural gaps between turns and a silence where the
listener should answer out loud. Updates audio/index.json for the app's player."""
import time
import json, os, re, subprocess, sys, wave, glob, datetime, asyncio, tempfile
from piper import PiperVoice, SynthesisConfig
try:
    import edge_tts
except Exception:
    edge_tts = None

VOICES = os.environ.get('VOICE_DIR', 'voices')
CAST = {  # who -> (voice, speed: >1 is slower)
    'host': ('en_US-lessac-high', 1.0), 'interviewer': ('en_US-lessac-high', 1.0),
    'coach': ('en_US-ryan-high', 1.05), 'candidate': ('en_US-ryan-high', 1.05),
}
# Neural voices from Microsoft Edge read-aloud (free, no key): the candidate and coach speak Indian English.
# If that service fails, the whole episode falls back to the Piper voices above.
EDGE = {
    'teacher': 'en-IN-NeerjaNeural', 'learner': 'en-IN-PrabhatNeural', 'chair': 'en-US-AvaNeural', 'cfo': 'en-US-AndrewNeural', 'sme': 'en-GB-SoniaNeural',
    'host': os.environ.get('VOICE_HOST', 'en-US-AvaNeural'), 'interviewer': os.environ.get('VOICE_HOST', 'en-US-AvaNeural'),
    'coach': os.environ.get('VOICE_INDIAN', 'en-IN-PrabhatNeural'), 'candidate': os.environ.get('VOICE_INDIAN', 'en-IN-PrabhatNeural'),
}
RATE = 22050
GAP_TURN, GAP_SAME, ANSWER = 0.45, 0.25, float(os.environ.get('ANSWER_SECS', 0))   # he only listens: no silent answer gaps

_loaded = {}
def voice(name):
    if name not in _loaded:
        _loaded[name] = PiperVoice.load(f'{VOICES}/{name}.onnx')
    return _loaded[name]

CONTRACT = [(a, b) for a, b in [('I am', "I'm"), ('let us', "let's"), ('do not', "don't"), ('does not', "doesn't"), ('did not', "didn't"), ('is not', "isn't"), ('are not', "aren't"), ('cannot', "can't"), ('will not', "won't"), ('would not', "wouldn't"), ('could not', "couldn't"), ('should not', "shouldn't"), ('was not', "wasn't"), ('it is', "it's"), ('that is', "that's"), ('we are', "we're"), ('you are', "you're"), ('they are', "they're"), ('we will', "we'll"), ('I will', "I'll"), ('you will', "you'll"), ('I would', "I'd"), ('what is', "what's"), ('there is', "there's"), ('here is', "here's"), ('I have been', "I've been"), ('we have been', "we've been")]]

SAY_AS_WORD = {'HANA', 'BAPI', 'WRICEF', 'OK', 'NATO', 'SWOT', 'STAR', 'KPI', 'KPIS', 'ROI'} - {'KPI', 'KPIS', 'ROI'}

def speakable(t):
    t = re.sub(r'[*_#`>\[\]{}]', ' ', t)
    t = re.sub(r'\b[Tt]ransaction( code)?s? (?=[A-Z/_0-9]{3,})', '', t)
    t = re.sub(r'S slash (4|four) ?H ?A ?N ?A', 'S/4HANA', t, flags=re.I)
    t = re.sub(r'\b([A-Z]{1,5})/(\d{1,3})\b', lambda m: ' '.join(m.group(1)) + ' ' + ' '.join('zero' if d == '0' else d for d in m.group(2)), t)
    t = re.sub(r'\bIDocs?\b', lambda m: 'I doc' + ('s' if m.group(0).endswith('s') else ''), t)
    t = t.replace('S/4HANA', 'S 4 HANA').replace('S/4', 'S 4').replace('&', ' and ').replace('/', ' ')
    t = re.sub(r'\be\.g\.', 'for example', t); t = re.sub(r'\bi\.e\.', 'that is', t)
    t = re.sub(r'\bvs\b\.?', 'versus', t)
    # transaction codes like VA01, VK11, F2100 -> letters and digits spoken one by one
    t = re.sub(r'\b([A-Z]{1,4})(\d{1,4})([A-Z]?)\b', lambda m: ' '.join(m.group(1)) + ' ' + ' '.join('zero' if d == '0' else d for d in m.group(2)) + (' ' + m.group(3) if m.group(3) else ''), t)
    t = t.replace('_', ' ').replace('aATP', 'advanced A T P').replace('PwC', 'P W C')
    t = re.sub(r'\b([A-Z]{2,5})s\b', lambda m: ' '.join(m.group(1)) + 's', t)
    t = re.sub(r'\b[A-Z]{2,6}\b', lambda m: m.group(0) if m.group(0) in SAY_AS_WORD else ' '.join(m.group(0)), t)
    for a, b in CONTRACT:
        t = re.sub(r'\b' + a + r'(?= \w)', b, t)
        t = re.sub(r'\b' + a.capitalize() + r'(?= \w)', b[0].upper() + b[1:], t)
    return re.sub(r'\s+', ' ', t).strip()

def edge_chunks(text, limit=450):
    """Split long turns at sentence ends; very long requests are what the service drops."""
    out, cur = [], ''
    for sent in re.split(r'(?<=[.!?;])\s+', text):
        if cur and len(cur) + len(sent) > limit:
            out.append(cur); cur = sent
        else:
            cur = (cur + ' ' + sent).strip()
    if cur: out.append(cur)
    return out

def edge_pcm(text, who):
    """Synthesize one turn with Edge neural voices; returns 16-bit mono PCM at RATE."""
    pcm = b''
    for part in edge_chunks(text):
        with tempfile.TemporaryDirectory() as d:
            mp3 = os.path.join(d, 'x.mp3')
            async def go():
                await edge_tts.Communicate(part, EDGE.get(who, EDGE['host']), rate='-4%').save(mp3)
            for attempt in range(6):
                try:
                    asyncio.run(go())
                    if os.path.getsize(mp3) > 1000: break
                except Exception:
                    if attempt == 5: raise
                time.sleep(3 * 2 ** attempt)
            pcm += subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'], check=True, capture_output=True).stdout
    return pcm

def edge_text(t):
    """Edge voices read normal text well; only spell out SAP codes and a few symbols."""
    t = re.sub(r'[*#`>\[\]{}]', ' ', t)
    t = re.sub(r'\b[Tt]ransaction( code)?s? (?=[A-Z/_0-9]{3,})', '', t)
    t = re.sub(r'S slash (4|four) ?H ?A ?N ?A', 'S/4HANA', t, flags=re.I)
    t = re.sub(r'\b([A-Z]{1,5})/(\d{1,3})\b', lambda m: ' '.join(m.group(1)) + ' ' + ' '.join('zero' if d == '0' else d for d in m.group(2)), t)
    t = t.replace('S/4HANA', 'S 4 HANA').replace('S/4', 'S 4').replace('&', ' and ')
    t = re.sub(r'\b([A-Z]{1,4})(\d{1,4})([A-Z]?)\b', lambda m: ' '.join(m.group(1)) + ' ' + ' '.join('zero' if d == '0' else d for d in m.group(2)) + (' ' + m.group(3) if m.group(3) else ''), t)
    t = re.sub(r'\b(UKM|UDM)_(\w+)', lambda m: ' '.join(m.group(1)) + ' ' + m.group(2).replace('_', ' '), t)
    t = t.replace('aATP', 'advanced A T P').replace('IDoc', 'I-doc')
    return re.sub(r'\s+', ' ', t).strip()

def gem_text(t):
    """Gemini reads normal text naturally; codes are said the way SAP consultants say them (V L oh two N, six forty-one)."""
    t = re.sub(r'[*#`>\[\]{}]', ' ', t)
    t = re.sub(r'\b[Tt]ransaction( code)?s? (?=[A-Z/_0-9]{3,})', '', t)
    oh = lambda ds: ' '.join('oh' if d == '0' else d for d in ds)
    t = re.sub(r'\b([A-Z]{1,5})/(\d{1,3})\b', lambda m: ' '.join(m.group(1)) + ' slash ' + oh(m.group(2)), t)
    t = re.sub(r'\b(?!S4\b)([A-Z]{1,4})(\d{1,4})([A-Z]?)\b', lambda m: ' '.join(m.group(1)) + ' ' + oh(m.group(2)) + (' ' + m.group(3) if m.group(3) else ''), t)
    t = re.sub(r'\b(UKM|UDM)_(\w+)', lambda m: ' '.join(m.group(1)) + ' ' + m.group(2).replace('_', ' '), t)
    t = t.replace('aATP', 'advanced A T P').replace('&', ' and ')
    return re.sub(r'\s+', ' ', t).strip()

def render_old(script, out_mp3):
    if edge_tts and os.environ.get('TTS_ENGINE', 'edge') == 'edge':
        for attempt in range(2):
            try:
                return render_lines(script['lines'], out_mp3, 'edge'), 'edge'
            except Exception as e:
                print(f'  edge voices failed ({e}); ' + ('retrying in 90s' if attempt == 0 else f'using Piper for {out_mp3}'))
                if attempt == 0: time.sleep(90)
    return render_lines(script['lines'], out_mp3, 'piper'), 'piper'

def render_lines(lines, out_mp3, engine):
    rate, frames = (RATE if engine == 'edge' else None), []
    def silence(sec):
        frames.append(b'\x00\x00' * int(rate * sec))
    prev = None
    for ln in lines:
        who = ln.get('who', 'host')
        if who == 'pause':
            if rate: silence(ANSWER)
            prev = None; continue
        if engine == 'edge':
            text = contract(edge_text(str(ln.get('text', ''))))
            if not text: continue
            audio = edge_pcm(text, who)
        else:
            name, speed = CAST.get(who, CAST['host'])
            text = speakable(str(ln.get('text', '')))
            if not text: continue
            v = voice(name)
            cfg = SynthesisConfig(length_scale=speed, noise_scale=0.667, noise_w_scale=0.8)
            audio = b''
            for ch in v.synthesize(text, syn_config=cfg):
                if rate is None: rate = ch.sample_rate
                audio += ch.audio_int16_bytes
        if prev is not None: silence(GAP_SAME if prev == who else GAP_TURN)
        frames.append(audio); prev = who
    wav = out_mp3[:-4] + '.wav'
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(b''.join(frames))
    secs = sum(len(f) for f in frames) / 2 / rate
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '24000', '-b:a', '40k', out_mp3], check=True)
    os.remove(wav)
    return round(secs)


# ---- Gemini conversational voices: the whole exchange is performed at once, like a real podcast,
# instead of one line at a time. Uses the same GEMINI_API_KEY secret as the script writer.
import urllib.request, base64
GEM_KEY = os.environ.get('GEMINI_API_KEY', '')
GEM_RATE = 24000
# who -> (speaker name, Gemini voice, how they sound). Each person keeps one voice in every episode.
CAST_G = {
    'teacher':   ('Priya', 'Sulafat', 'a warm, direct senior SAP practice director from India, natural Indian English, explains in short clear bursts'),
    'learner':   ('Learner', 'Puck', 'the listener: a curious Indian SAP consultant, natural Indian English, thinks aloud, asks and cuts in naturally'),
    'chair':     ('Maya', 'Aoede', 'a sharp, sceptical American senior partner who chairs the panel, polite but relentless'),
    'cfo':       ('Tom', 'Algenib', 'a blunt, impatient American CFO, dry, focused on money, risk and dates'),
    'sme':       ('Elena', 'Kore', 'a precise, competitive SAP solution architect, cool and probing'),
    'candidate': ('Arjun', 'Charon', 'a calm, confident Indian SAP leader, natural Indian English, warm and precise'),
}
for old, new in (('host', 'chair'), ('interviewer', 'chair'), ('coach', 'candidate')): CAST_G[old] = CAST_G[new]
NAMES = {k: v[0] for k, v in CAST_G.items()}
STYLE = ('Perform this as a real, unscripted-sounding conversation, not text being read: natural pace, varied intonation, '
         'real reactions ("right", "mm", a short laugh where it fits), short thinking pauses. When a line ends with a dash, the speaker '
         'is cut off mid-word and the next speaker comes in fast over them.')
_gem_models = None

def contract(t):
    for a, b in CONTRACT:
        t = re.sub(r'\b' + a + r'(?= \w)', b, t)
        t = re.sub(r'\b' + a.capitalize() + r'(?= \w)', b[0].upper() + b[1:], t)
    return t

def gem_models():
    """Ask Google which speech models this key can use; best first (flash before lite, newest first)."""
    global _gem_models
    if _gem_models is None:
        r = json.load(urllib.request.urlopen(f'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key={GEM_KEY}', timeout=60))
        names = [m['name'].split('/')[-1] for m in r.get('models', []) if 'tts' in m['name'] and 'generateContent' in m.get('supportedGenerationMethods', [])]
        ver = lambda n: [float(x) for x in re.findall(r'(\d+(?:\.\d+)?)', n)[:1]] or [0]
        names.sort(key=lambda n: ('pro' in n, 'lite' in n, [-v for v in ver(n)], 'preview' in n))
        pref = os.environ.get('GEM_TTS_MODEL')
        _gem_models = ([pref] if pref else []) + [n for n in names if n != pref]
        print('  gemini speech models:', ', '.join(_gem_models) or 'none')
    return _gem_models

_gem_ok = None

def gem_pcm(turns):
    """turns = [(who, text)], at most two people -> 16-bit mono PCM at 24 kHz, one request for the whole exchange."""
    people = list(dict.fromkeys(CAST_G.get(w, CAST_G['chair'])[0] for w, _ in turns))
    if len(people) == 1: people.append('Narrator')   # the API wants two speakers
    cast = {CAST_G[w][0]: CAST_G[w] for w, _ in turns if w in CAST_G}
    who_is = ' '.join(f'{n} is {cast[n][2]}.' for n in people if n in cast)
    talk = '\n'.join(f'{CAST_G.get(w, CAST_G["chair"])[0]}: {x}' for w, x in turns)
    body = {'contents': [{'parts': [{'text': STYLE + ' ' + who_is + '\n\n' + talk}]}],
            'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'multiSpeakerVoiceConfig': {'speakerVoiceConfigs': [
                {'speaker': n, 'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': cast[n][1] if n in cast else 'Zephyr'}}} for n in people]}}}}
    global _gem_ok
    err = None
    ms = gem_models()
    # one voice per person: keep the model that already worked (a different model = a different-sounding voice)
    order = ([_gem_ok] + [m for m in ms if m != _gem_ok]) if _gem_ok else ms
    for model in order:
        tries = 5 if model == _gem_ok else 3
        for attempt in range(tries):
            try:
                req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GEM_KEY}',
                                             data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
                r = json.load(urllib.request.urlopen(req, timeout=300))
                part = r['candidates'][0]['content']['parts'][0]['inlineData']
                if _gem_ok and model != _gem_ok: print(f'  voice model changed {_gem_ok} -> {model}')
                _gem_ok = model
                return base64.b64decode(part['data'])
            except urllib.error.HTTPError as e:
                err = f'{model}: HTTP {e.code} {e.read()[:160]!r}'
                if (e.code == 429 or e.code >= 500) and attempt < tries - 1: time.sleep(65); continue
                break
            except Exception as e:
                err = f'{model}: {e}'; break
    raise RuntimeError(err or 'no Gemini speech model available')

def gem_chunks(lines, limit=1600):
    """Takes of at most two people and ~1-2 minutes; a 'pause' line ends a take (the listener answers).
    Returns a list of 'pause' or (turns, starts_with_interruption)."""
    out, cur, size, cut = [], [], 0, False
    prev_text = ''
    for ln in lines:
        who = ln.get('who', 'chair')
        if who == 'pause':
            if cur: out.append((cur, cut)); cur, size = [], 0
            out.append('pause'); prev_text = ''; continue
        text = contract(gem_text(str(ln.get('text', ''))))
        if not text: continue
        intr = ln.get('interrupts') is True or prev_text.rstrip().endswith(('—', '--', '–'))
        people = {w for w, _ in cur} | {who}
        if cur and (len(people) > 2 or size + len(text) > limit):
            out.append((cur, cut)); cur, size = [], 0
        if not cur: cut = intr
        cur.append((who, text)); size += len(text); prev_text = text
    if cur: out.append((cur, cut))
    return out

def render_gemini(lines, out_mp3):
    pcm = bytearray()
    for ch in gem_chunks(lines):
        if ch == 'pause': pcm += b'\x00\x00' * int(GEM_RATE * ANSWER); continue   # ANSWER is 0 now
        turns, cut = ch
        audio = gem_pcm(turns)
        if pcm and cut:   # interruption: the new voice starts 0.3 s over the end of the last one
            k = min(len(pcm), len(audio), int(GEM_RATE * 0.3) * 2)
            import array
            a1 = array.array('h', bytes(pcm[-k:])); a2 = array.array('h', audio[:k])
            mixed = array.array('h', (max(-32768, min(32767, x + y)) for x, y in zip(a1, a2)))
            pcm[-k:] = mixed.tobytes(); pcm += audio[k:]
        else:
            if pcm: pcm += b'\x00\x00' * int(GEM_RATE * 0.3)
            pcm += audio
    return export([bytes(pcm)], GEM_RATE, out_mp3)

def export(frames, rate, out_mp3):
    wav = out_mp3[:-4] + '.wav'
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(b''.join(frames))
    secs = sum(len(f) for f in frames) / 2 / rate
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '24000', '-b:a', '40k', out_mp3], check=True)
    os.remove(wav)
    return round(secs)

# ---- Gemini Live voices (free, natural, real-time). Each line is spoken by its own Live session, 3 at a time. ----
LIVE_MODEL = os.environ.get('LIVE_MODEL', 'gemini-4-live')
LIVE_CAST = {  # who -> (Gemini voice, who they are)
    'teacher': ('Kore', 'Meera, a warm senior SAP Order-to-Cash coach speaking natural Indian English'),
    'meera': ('Kore', 'Meera, a warm senior SAP Order-to-Cash coach speaking natural Indian English'),
    'learner': ('Charon', 'Arjun, a calm principal SAP consultant speaking natural Indian English'),
    'candidate': ('Charon', 'Arjun, a calm principal SAP consultant speaking natural Indian English'),
    'arjun': ('Charon', 'Arjun, a calm principal SAP consultant speaking natural Indian English'),
    'coach': ('Orus', 'a seasoned interview coach speaking natural Indian English'),
    'interviewer': ('Aoede', 'a sharp, professional client interviewer'), 'host': ('Aoede', 'a friendly, professional host'),
    'chair': ('Algenib', 'a sceptical client CIO chairing the panel'), 'cfo': ('Orus', 'a blunt client CFO'), 'sme': ('Leda', 'a precise SAP solution architect'),
}
LIVE_READ = ('Read the text the user sends aloud EXACTLY as written, word for word, as natural relaxed speech in a real conversation (not reading). '
             'Say SAP codes the way consultants say them. Never add, answer, summarise or comment; say only that text.')

async def live_line(text, who):
    import base64, websockets
    v, desc = LIVE_CAST.get(who, LIVE_CAST['host'])
    url = f'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key={GEM_KEY}'
    pcm = bytearray()
    async with websockets.connect(url, max_size=None, open_timeout=30) as ws:
        await ws.send(json.dumps({'setup': {'model': f'models/{LIVE_MODEL}', 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': v}}}},
                                            'systemInstruction': {'parts': [{'text': f'You are {desc}. {LIVE_READ}'}]}}}))
        async for raw in ws:
            m = json.loads(raw)
            if 'setupComplete' in m:
                await ws.send(json.dumps({'clientContent': {'turns': [{'role': 'user', 'parts': [{'text': gem_text(text)}]}], 'turnComplete': True}}))
            sc = m.get('serverContent') or {}
            for part in (sc.get('modelTurn') or {}).get('parts', []):
                if 'inlineData' in part: pcm += base64.b64decode(part['inlineData']['data'])
            if sc.get('turnComplete'): break
    if not pcm: raise RuntimeError('live: no audio')
    return bytes(pcm)

async def live_all(lines):
    sem = asyncio.Semaphore(3)
    async def one(ln):
        async with sem:
            for attempt in range(3):
                try: return await asyncio.wait_for(live_line(ln['text'], ln.get('who', 'host')), timeout=max(90, len(ln['text']) // 4))
                except Exception as e:
                    if attempt == 2: raise
                    await asyncio.sleep(10 * (attempt + 1))
    return await asyncio.gather(*[one(ln) for ln in lines])

def render_live(lines, out_mp3):
    spoken = [ln for ln in lines if ln.get('who') != 'pause' and str(ln.get('text', '')).strip()]
    clips = asyncio.run(live_all(spoken))
    pcm, prev = bytearray(), None
    for ln, a in zip(spoken, clips):
        if pcm: pcm += b'\x00\x00' * int(GEM_RATE * (0.3 if ln.get('who') != prev else 0.2))
        pcm += a; prev = ln.get('who')
    return export([bytes(pcm)], GEM_RATE, out_mp3)

def render(script, out_mp3):
    """Returns (seconds, engine). Gemini first when TTS_ENGINE=gemini; any failure falls back to Edge, then Piper."""
    if GEM_KEY and os.environ.get('TTS_ENGINE', 'edge') == 'gemini':
        try:
            return render_live(script['lines'], out_mp3), 'live'
        except Exception as e:
            print(f'  live voices failed ({e}); trying Gemini speech for {out_mp3}')
        try:
            return render_gemini(script['lines'], out_mp3), 'gemini'
        except Exception as e:
            print(f'  gemini voices failed ({e}); using Edge for {out_mp3}')
    return render_old(script, out_mp3)

# ---- Designed narrator voices (Vamshi 12/7, Discover idea "Design Narrator Voices"): each SAP area gets its own teacher
# voice and manner, so modules sound different and are easy to tell apart. Same speaker name (scripts may say it); only the
# voice and how it sounds change. Panels and long interviews keep their fixed cast. Google voices only, nothing else.
NARRATORS = [  # (words in the title, Gemini Live voice, Gemini speech voice, how the teacher sounds, label)
    (r'pric|condition|discount|rebate|surcharge', 'Achird', 'Achird', 'a friendly, upbeat SAP pricing lead from India, natural Indian English, loves a worked number', 'Pricing'),
    (r'bill|invoice|revenue|financ|accounting|settlement', 'Despina', 'Despina', 'a calm, precise SAP finance-integration lead from India, natural Indian English, careful with every amount', 'Billing & finance'),
    (r'credit|risk|dunning|collection', 'Iapetus', 'Iapetus', 'a measured, serious SAP credit-management expert from India, natural Indian English, clear and steady', 'Credit'),
    (r'deliver|picking|goods issue|shipping|transport|warehouse|availab|atp|backorder|dsd', 'Laomedeia', 'Laomedeia', 'an energetic SAP logistics lead from India, natural Indian English, quick and practical', 'Logistics'),
    (r'output|brf|integration|interface|idoc|edi|intercompany', 'Schedar', 'Schedar', 'an even-toned SAP integration architect from India, natural Indian English, goes step by step', 'Integration'),
]
def narrator(script):
    t = ' '.join(str(script.get(k, '')) for k in ('title', 'topic'))
    if script.get('parts') or str(script.get('group', '')) in ('panel', 'long'): return None
    for pat, lv, gv, how, lab in NARRATORS:
        if re.search(pat, t, re.I): return lv, gv, how, lab
    return None

def render_item(s, item):
    n = narrator(s)
    saved = CAST_G['teacher'], LIVE_CAST['teacher'], LIVE_CAST['meera']
    if n:
        CAST_G['teacher'] = (saved[0][0], n[1], n[2])
        LIVE_CAST['teacher'] = LIVE_CAST['meera'] = (n[0], saved[1][1].split(',')[0] + ', ' + n[2])
        item['narrator'] = n[3]
    try:
        return _render_item(s, item)
    finally:
        CAST_G['teacher'], LIVE_CAST['teacher'], LIVE_CAST['meera'] = saved

def _render_item(s, item):
    eng = set()
    if s.get('parts'):   # long interview: one MP3 per round, so the app can play as many rounds as the listener chooses
        item['parts'] = []
        for k, p in enumerate(s['parts']):
            out = f"audio/{s['id']}-r{k + 1}.mp3"
            secs, e = render({'lines': p['lines']}, out); eng.add(e)
            item['parts'].append({'title': p['title'], 'file': os.path.basename(out), 'secs': secs})
            print(f'rendered {out} with {e}: {secs}s, {os.path.getsize(out)//1024} KB')
        item['file'] = item['parts'][0]['file']; item['secs'] = sum(p['secs'] for p in item['parts'])
    else:
        out = f"audio/{s['id']}.mp3"
        item['file'] = f"{s['id']}.mp3"; item['secs'], e = render(s, out); eng.add(e)
        print(f'rendered {out} with {e}: {item["secs"]}s, {os.path.getsize(out)//1024} KB')
    item['voice'] = 'live' if eng == {'live'} else 'gemini' if eng <= {'live', 'gemini'} else 'mixed' if eng & {'live', 'gemini'} else 'edge'
    item['fmt'] = s.get('fmt', 1); item['title'] = s.get('title', item.get('title'))
    return item

def demo():
    """Short samples for approval: teaching (teacher + you) and a four-voice panel with interruptions."""
    os.makedirs('demo', exist_ok=True)
    for name in ('teach', 'panel'):
        f = f'demo/{name}.json'
        if not os.path.exists(f): continue
        s = json.load(open(f))
        secs = render_gemini(s['lines'], f'demo/voice-{name}.mp3')
        print(f'demo: {f} -> demo/voice-{name}.mp3 {secs}s with {gem_models()[0]}')

def main():
    idx_path = 'audio/index.json'
    try: idx = json.load(open(idx_path))
    except Exception: idx = {'items': []}
    have = {x['id'] for x in idx['items']}
    limit = int(os.environ.get('MAX_RENDER', 20)); n = 0
    for f in sorted(glob.glob('audio/scripts/*.json'), key=os.path.getmtime):
        s = json.load(open(f))
        if s['id'] in have or n >= limit: continue
        item = {'id': s['id'], 'title': s['title'], 'group': s.get('group', ''), 'kind': s.get('kind', ''), 'created': s.get('created', str(datetime.date.today()))}
        render_item(s, item)
        idx['items'].insert(0, item)
        n += 1
    for item in idx['items']:   # scripts rewritten in the new format get recorded again
        f = f"audio/scripts/{item['id']}.json"
        if not os.path.exists(f): continue
        s = json.load(open(f))
        if s.get('fmt', 1) > item.get('fmt', 1): render_item(s, item); print(f"re-recorded rewritten {item['id']}")
    # old recordings left ~12 s of silence for the listener to answer; he only listens, so cut every gap over 1.2 s (once per episode)
    for item in idx['items']:
        if item.get('voice') in ('gemini', 'live') or item.get('trimmed'): continue
        files = [p['file'] for p in item.get('parts', [])] or [item.get('file')]
        tot = 0
        for fn in [f for f in files if f]:
            src = f'audio/{fn}'
            if not os.path.exists(src): continue
            tmp = src[:-4] + '.trim.mp3'
            r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', 'silenceremove=stop_periods=-1:stop_duration=1.2:stop_threshold=-45dB', '-ac', '1', '-ar', '24000', '-b:a', '40k', tmp])
            if r.returncode == 0 and os.path.getsize(tmp) > 1000:
                os.replace(tmp, src)
                secs = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout or 0))
                for p_ in item.get('parts', []):
                    if p_['file'] == fn: p_['secs'] = secs
                tot += secs
        if tot: item['secs'] = tot
        item['trimmed'] = True; print(f"trimmed gaps: {item['id']} -> {item.get('secs')}s")
    redo = int(os.environ.get('RERECORD_MAX', 0)) if os.environ.get('TTS_ENGINE') == 'gemini' else 0
    for item in [x for x in idx['items'] if x.get('voice') not in ('gemini', 'live')][:redo]:
        f = f"audio/scripts/{item['id']}.json"
        if not os.path.exists(f): continue
        render_item(json.load(open(f)), item); print(f"re-recorded {item['id']} ({item['voice']})")
    idx['updated'] = str(datetime.date.today())
    json.dump(idx, open(idx_path, 'w'), indent=1)
    print(f'{n} episodes rendered, {len(idx["items"])} in total')

if __name__ == '__main__':
    demo() if sys.argv[1:] == ['demo'] else main()
