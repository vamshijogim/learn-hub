"""Makes audio/lead/course.mp3 (the whole work mentor course as one file, so a phone keeps playing it with the screen locked) and course.json (where each lesson and line starts).
Uses the clips of tools/cx_voice.py, so run that first. Stops without writing when a clip is missing."""
import io, json, os, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cx_voice as V
R = V.ROOT; SR = 24000
def pcm(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 's16le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, np.int16)
def main():
    lead = json.load(open(os.path.join(R, 'concepts/lead.json'), encoding='utf8'))['L']; out, idx, n, miss = [], [], 0, []
    def put(t, gap, S):
        nonlocal n
        p = os.path.join(V.OUT, V.key(t) + '.mp3')
        if not os.path.exists(p): miss.append(t); return
        a = pcm(p); S.append([round(n / SR, 2), t]); z = np.zeros(int(SR * gap), np.int16); out.extend((a, z)); n += len(a) + len(z)
    for c in lead:
        d = json.load(open(os.path.join(R, 'concepts', c['id'] + '.json'), encoding='utf8')); S = []; at = round(n / SR, 2)
        put(d['title'] + '. ' + d['hook'], 1.0, S)
        for s in d['steps']: put(s['say'], .8, S)
        put('Say it like this.', .4, S)
        for x in c['say']: put(x, 1.0, S)
        put('Remember this.', .3, S); put(c['tip'], 2.2, S)
        idx.append({'id': c['id'], 't': c['t'], 'at': at, 'L': S})
    if miss: print('missing clips', len(miss), miss[:3]); sys.exit(1)
    o = os.path.join(R, 'audio/lead'); os.makedirs(o, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '40k', '-metadata', 'title=Lead from day one', os.path.join(o, 'course.mp3')], input=np.concatenate(out).tobytes(), check=True)
    json.dump({'len': round(n / SR, 1), 'C': idx}, open(os.path.join(o, 'course.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('minutes', round(n / SR / 60, 1), 'MB', round(os.path.getsize(os.path.join(o, 'course.mp3')) / 1e6, 1))
if __name__ == '__main__': main()
