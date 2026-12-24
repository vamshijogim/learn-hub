"""Record the "See it move" lessons in a natural voice (Kokoro, open licence, no key, no cost).
Usage: python tools/cx_voice.py <kokoro-v1.0.onnx> <voices-v1.0.bin> [max_seconds]
Writes audio/cx/<key>.mp3 for every line a lesson can say, plus audio/cx/index.json. Only new or changed lines are recorded."""
import glob, json, os, re, subprocess, sys, tempfile, time
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'audio', 'cx')
VOICE, SPEED = 'af_heart', 0.96

def key(t):  # same as cxKey() in concepts.js: two 32-bit FNV-1a runs over UTF-16 units
    a, b = 0x811c9dc5, 0x1000193
    u = t.encode('utf-16-le')
    for i in range(0, len(u), 2):
        c = u[i] | u[i + 1] << 8
        a = ((a ^ c) * 16777619) & 0xffffffff
        b = ((b ^ c) * 2246822519) & 0xffffffff
    return f'{a:08x}{b:08x}'

SUP = {'⁰': ' to the zero', '¹': ' to the first', '²': ' squared', '³': ' cubed', '⁴': ' to the fourth', '⁵': ' to the fifth', '⁶': ' to the sixth', '⁷': ' to the seventh', '⁸': ' to the eighth', '⁹': ' to the ninth', 'ⁿ': ' to the n'}
WORDS = [('→', ', then '), ('⇒', ', so '), ('↔', ' to and from '), ('≈', ' is about '), ('≠', ' does not equal '), ('≤', ' is at most '), ('≥', ' is at least '), ('±', ' plus or minus '), ('×', ' times '), ('·', ' times '), ('÷', ' divided by '), ('°C', ' degrees Celsius'), ('°', ' degrees'), ('√', ' square root of '), ('π', ' pi '), ('θ', ' theta '), ('Δ', ' delta '), ('μ', ' mu '), ('α', ' alpha '), ('β', ' beta '), ('∫', ' the integral of '), ('Σ', ' the sum of '), ('∞', ' infinity '), ('½', ' one half '), ('✓', ''), ('%', ' percent'), ('−', '-')]
SUB = str.maketrans('₀₁₂₃₄₅₆₇₈₉', '0123456789')
def spoken(t):
    t = re.sub(r'(?<=\d) x (?=\d)', ' times ', t).replace('stays >', 'stays greater than').replace('√(discriminant)', 'the square root of the discriminant').replace('√', 'the square root of ').replace('N·m', 'newton meters').replace('7¹', '7 to the first')
    t = re.sub(r'\)\s*\(', ') times (', t)
    t = re.sub(r'⁻([⁰¹²³⁴⁵⁶])', lambda m: ' to the minus ' + {'⁰': 'zero', '¹': 'one', '²': 'two', '³': 'three', '⁴': 'four', '⁵': 'five', '⁶': 'six'}[m[1]], t)
    for a, b in SUP.items(): t = t.replace(a, b)
    for a, b in WORDS: t = t.replace(a, b)
    t = t.translate(SUB)
    t = re.sub(r"\b([a-zA-Z])'(?=\(|\s*=)", r'\1 prime', t)
    t = re.sub(r'\b([fghFGH])( prime)?\(([^()]{1,12})\)', r'\1\2 of \3', t)
    t = re.sub(r'\^\(?([\w-]+)\)?', r' to the power \1', t)
    t = re.sub(r'\bm/s squared', 'meters per second squared', t); t = re.sub(r'\bm/s\b', 'meters per second', t)
    t = re.sub(r'\s*=\s*', ' equals ', t); t = re.sub(r'\s<\s', ' is less than ', t); t = re.sub(r'\s>\s', ' is greater than ', t)
    t = re.sub(r'(?<=[\w)])\s*\+\s*(?=[\w(-])', ' plus ', t); t = re.sub(r'\+\s*(?=\d)', 'plus ', t)
    t = re.sub(r'(?<=[\w)]) - (?=[\w(-])', ' minus ', t); t = re.sub(r'(?<![\w)])-\s?(?=[\w(])', 'minus ', t)
    t = re.sub(r'(?<=[a-z]) \+(?=[ .,])', ' plus', t); t = re.sub(r'(?<=[a-z]) -(?=[ .,])', ' minus', t)
    t = re.sub(r'\b(\d+)/(\d+)\b', r'\1 over \2', t); t = re.sub(r'\brise/run\b', 'rise over run', t); t = re.sub(r'(?<=[\w)])/(?=[\d(])', ' over ', t)
    t = re.sub(r'\b(\d+)([a-z]{1,2})\b(?!\w)', lambda m: m[0] if m[2] in ('st', 'nd', 'rd', 'th', 's') else m[1] + ' ' + ' '.join(m[2]), t)
    t = re.sub(r'\b(mx|ax|bx|ab|ac|bc)\b', lambda m: ' '.join(m[1]), t)
    for _ in range(3): t = re.sub(r'\(([^()]*)\)', lambda m: ', ' + m[1] + ', ' if re.search(r'(?!(?:minus|plus|times|equals|over|squared|cubed)\b)\b[a-zA-Z]{3,}', m[1]) or re.search(r'\w (plus|minus) ', m[1]) else ' ' + m[1] + ' ', t)
    t = re.sub(r'\s+', ' ', t); t = re.sub(r'\s+([,.;:?!])', r'\1', t); t = re.sub(r',(?=[,.;:?!])', '', t); t = re.sub(r'^[,\s]+', '', t)
    return t.strip()

def lines():
    seen = []
    def add(t):
        t = (t or '').strip()
        if t and t not in seen: seen.append(t)
    names = ['', 'one quick question', 'two quick questions', 'three quick questions']
    for f in sorted(glob.glob(os.path.join(ROOT, 'concepts', '*.json'))):
        if f.endswith(('index.json', 'map.json', 'lead.json', 'sap.json')): continue
        c = json.load(open(f, encoding='utf8'))
        add(c['title'] + '. ' + (c.get('hook') or ''))
        for s in c['steps']: add(s['say'])
        n = len(c['quiz']); add('Your turn. ' + (names[n] if n < 4 else f'{n} quick questions') + '.')
        for r in range(n + 1): add(f"You got {r} out of {n}. {'Perfect!' if r == n else 'Great work!'}")
        for q in c['quiz']:
            ex = q[4] if len(q) > 4 else []
            for j in range(len(q[1])):
                t = (ex[j] if j < len(ex) else '') or ''
                if j == q[2]: t = t or q[3]; add(t); add(re.sub(r'^Right\.\s*', '', t))
                else: add(t + ' Try again.')
    f = os.path.join(ROOT, 'concepts', 'lead.json')
    if os.path.exists(f):  # the work mentor: its remember lines and ready sentences
        for c in json.load(open(f, encoding='utf8'))['L']: add(c['tip']); [add(x) for x in c['say']]
        add('Say it like this.'); add('Remember this.')
    try:  # what each lab explains (labs.js)
        js = "globalThis.window=globalThis;globalThis.document={addEventListener(){}};require(process.argv[1]);console.log(JSON.stringify(LABS.lines()))"
        for t in json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'labs.js')], capture_output=True, text=True, check=True).stdout): add(t)
    except Exception as e: print('lab lines skipped:', e)
    try:  # lines of the class and career paths (classpath.js), read by the audio player
        js = "const w={};globalThis.window=w;globalThis.document={currentScript:null,addEventListener(){}};require(process.argv[1]);console.log(JSON.stringify(w.CLASSPATH.lines()))"
        for t in json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'classpath.js')], capture_output=True, text=True, check=True).stdout): add(t)
    except Exception as e: print('path lines skipped:', e)
    return seen

def main():
    if '--index' in sys.argv:   # only list the clips that exist (after two jobs were joined)
        have = [key(t) for t in lines() if os.path.exists(os.path.join(OUT, key(t) + '.mp3'))]; json.dump({'v': 1, 'voice': VOICE, 'k': have}, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':')); print('listed', len(have)); return
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    limit = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
    k = Kokoro(sys.argv[1], sys.argv[2]); os.makedirs(OUT, exist_ok=True); t0 = time.time(); L = lines(); made = 0
    for t in L:
        p = os.path.join(OUT, key(t) + '.mp3')
        if os.path.exists(p): continue
        if time.time() - t0 > limit: break
        a, sr = k.create(spoken(t), voice=VOICE, speed=SPEED, lang='en-us')
        a = np.concatenate([a, np.zeros(int(sr * .12), a.dtype)])
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            sf.write(w.name, a, sr)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-af', 'loudnorm=I=-17:TP=-1.5', '-ar', '24000', '-ac', '1', '-b:a', '48k', p], check=True)
        made += 1
    keys = [key(t) for t in L]; have = [x for x in keys if os.path.exists(os.path.join(OUT, x + '.mp3'))]
    json.dump({'v': 1, 'voice': VOICE, 'k': have}, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
    print(f'lines {len(L)}, recorded now {made}, ready {len(have)}, unique keys {len(set(keys))}')
if __name__ == '__main__': main()
