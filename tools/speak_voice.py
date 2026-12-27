#!/usr/bin/env python3
"""Record every sentence of speak/lines.json (or books/lines.json, lang/lines.json: python tools/speak_voice.py books, lang) once, in each language, with a natural voice (free, no key).
Files: speak/voice/<key>.mp3, list: speak/voice/index.json. The key is made from language + sentence, the same way as vkey() in speak/speak.js,
so a changed sentence gets a new recording by itself and an unused one is removed. Runs in .github/workflows/speak.yml when lines.json changes."""
import asyncio, json, os, re, sys, glob
HERE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1] if sys.argv[1:] in (['books'], ['lang']) else 'speak'); OUT = os.path.join(HERE, 'voice')
VOICE = {'en': ['en-US-AvaMultilingualNeural', 'en-US-AriaNeural', 'en-US-JennyNeural'], 'te': ['te-IN-ShrutiNeural', 'te-IN-MohanNeural'], 'kn': ['kn-IN-SapnaNeural', 'kn-IN-GaganNeural'], 'hi': ['hi-IN-SwaraNeural', 'hi-IN-MadhurNeural'], 'es': ['es-US-PalomaNeural', 'es-MX-DaliaNeural'], 'ta': ['ta-IN-PallaviNeural', 'ta-IN-ValluvarNeural']}
plain = lambda s: re.sub(r'\s+([,.?!])', r'\1', re.sub(r'\s+', ' ', re.sub(r'[*|]', ' ', s))).strip()

def key(t):
    a, b = 0x811c9dc5, 0x1000193; u = t.encode('utf-16-le')
    for i in range(0, len(u), 2):
        c = u[i] | u[i + 1] << 8; a = (a ^ c) * 16777619 & 0xffffffff; b = (b ^ c) * 2246822519 & 0xffffffff
    return f'{a:08x}{b:08x}'

def wanted():
    W = {}
    def walk(x):
        if isinstance(x, dict):
            for l in VOICE:
                if isinstance(x.get(l), str) and x[l]: t = plain(x[l]); W[key(l + ':' + t)] = (l, t)
            x = list(x.values())
        if isinstance(x, list):
            for y in x: walk(y)
    walk(json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))); return W

async def one(k, l, t, sem):
    import edge_tts
    f = os.path.join(OUT, k + '.mp3')
    async with sem:
        for n in range(6):
            v = VOICE[l][0] if n < 4 else VOICE[l][1]
            try:
                await edge_tts.Communicate(t, v, rate='-8%').save(f + '.part')
                if os.path.getsize(f + '.part') > 3000: os.replace(f + '.part', f); return True
            except Exception as e: print('again', l, k, type(e).__name__, str(e)[:80])
            await asyncio.sleep(2 + n * 3)
    print('NOT RECORDED', l, t); return False

async def main():
    os.makedirs(OUT, exist_ok=True); W = wanted(); sem = asyncio.Semaphore(4)
    todo = [k for k in W if not os.path.exists(os.path.join(OUT, k + '.mp3'))]; print(len(W), 'sentences,', len(todo), 'to record')
    R = await asyncio.gather(*[one(k, *W[k], sem) for k in todo])
    for f in glob.glob(os.path.join(OUT, '*.part')): os.remove(f)
    have = sorted(k for k in W if os.path.exists(os.path.join(OUT, k + '.mp3')))
    if len(have) > len(W) * .9: # only tidy up after a good run
        for f in glob.glob(os.path.join(OUT, '*.mp3')):
            if os.path.basename(f)[:-4] not in W: os.remove(f)
    json.dump({'k': have}, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':')); print(len(have), 'of', len(W), 'recorded'); return 0 if all(R) else 1
if __name__ == '__main__':
    if sys.argv[1:] == ['key']: print(key('en:Hi, how are you?'), key('te:నమస్తే, ఎలా ఉన్నారు?'))
    else: sys.exit(asyncio.run(main()))
