"""Render audio/scripts/*.json into natural-sounding MP3s with Piper neural voices.
Each speaker gets its own voice, with natural gaps between turns and a silence where the
listener should answer out loud. Updates audio/index.json for the app's player."""
import json, os, re, subprocess, sys, wave, glob, datetime
from piper import PiperVoice, SynthesisConfig

VOICES = os.environ.get('VOICE_DIR', 'voices')
CAST = {  # who -> (voice, speed: >1 is slower)
    'host': ('en_US-lessac-high', 1.0), 'interviewer': ('en_US-lessac-high', 1.0),
    'coach': ('en_US-ryan-high', 1.05), 'candidate': ('en_US-ryan-high', 1.05),
}
GAP_TURN, GAP_SAME, ANSWER = 0.45, 0.25, float(os.environ.get('ANSWER_SECS', 12))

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

def render(script, out_mp3):
    rate, frames = None, []
    def silence(sec):
        frames.append(b'\x00\x00' * int(rate * sec))
    prev = None
    for ln in script['lines']:
        who = ln.get('who', 'host')
        if who == 'pause':
            if rate: silence(ANSWER)
            prev = None; continue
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
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5', '-ac', '1', '-b:a', '64k', out_mp3], check=True)
    os.remove(wav)
    return round(secs)

def main():
    idx_path = 'audio/index.json'
    try: idx = json.load(open(idx_path))
    except Exception: idx = {'items': []}
    have = {x['id'] for x in idx['items']}
    limit = int(os.environ.get('MAX_RENDER', 20)); n = 0
    for f in sorted(glob.glob('audio/scripts/*.json'), key=os.path.getmtime):
        s = json.load(open(f))
        if s['id'] in have or n >= limit: continue
        out = f"audio/{s['id']}.mp3"
        secs = render(s, out)
        idx['items'].insert(0, {'id': s['id'], 'title': s['title'], 'group': s.get('group', ''), 'kind': s.get('kind', ''),
                                'file': f"{s['id']}.mp3", 'secs': secs, 'created': s.get('created', str(datetime.date.today()))})
        n += 1; print(f'rendered {out}: {secs}s, {os.path.getsize(out)//1024} KB')
    idx['updated'] = str(datetime.date.today())
    json.dump(idx, open(idx_path, 'w'), indent=1)
    print(f'{n} episodes rendered, {len(idx["items"])} in total')

if __name__ == '__main__':
    main()
