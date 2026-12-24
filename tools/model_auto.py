"""Google retires its free AI models every year or two. When a name is gone, this finds the newest free one of the same kind. Same rule as ../model_auto.js."""
import json, re, urllib.request
_known = {}
def newest(base, key, was):
    if was in _known: return _known[was]
    try: L = json.load(urllib.request.urlopen(urllib.request.Request(base + '?pageSize=1000', headers={'x-goog-api-key': key}), timeout=60)).get('models', [])
    except Exception: return ''
    N = [m['name'].replace('models/', '') for m in L if 'generateContent' in m.get('supportedGenerationMethods', [])]
    A = [n for n in N if n != was and re.match(r'^gemini-[\d.]+-flash(-lite)?$', n)]; B = [n for n in A if ('lite' in n) == ('lite' in was)] or A
    B.sort(key=lambda n: float(re.search(r'gemini-(\d+(?:\.\d+)?)', n).group(1)), reverse=True); _known[was] = B[0] if B else ''
    if B: print('AI model', was, 'is gone. Using', B[0], 'instead.')
    return _known[was]
