/* Google retires its free AI models every year or two. When a model name in our code is gone, this asks Google for its list and uses the newest free one of the same kind,
   so nobody has to edit names by hand. Loaded by the tools (GitHub jobs) and by Study Notes. It only wraps calls to Google's own AI address. */
(function (g) {
  if (g.MODEL_AUTO) return; var real = g.fetch.bind(g), RE = /^(https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models)\/([^:?]+)(:generateContent.*)$/, map = {}, list = null;
  function pick(L, was) { var lite = /lite/.test(was), v = function (n) { return parseFloat((/gemini-(\d+(?:\.\d+)?)/.exec(n) || [0, 0])[1]); };
    var N = (L || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return String(m.name).replace('models/', ''); }).filter(function (n) { return n !== was; });
    var A = N.filter(function (n) { return /^gemini-[\d.]+-flash(-lite)?$/.test(n); }), B = A.filter(function (n) { return /lite/.test(n) === lite; }); if (!B.length) B = A; if (!B.length) B = N.filter(function (n) { return /^gemini-.*flash/.test(n) && !/tts|image|live|audio|embed/.test(n); });
    return B.sort(function (a, b) { return v(b) - v(a); })[0] || ''; }
  g.MODEL_AUTO = { pick: pick, map: map };
  g.fetch = function (u, o) { var m = typeof u === 'string' && RE.exec(u); if (!m) return real(u, o); var was = decodeURIComponent(m[2]), go = function (n) { return real(m[1] + '/' + encodeURIComponent(n) + m[3], o); };
    return go(map[was] || was).then(function (r) { if (r.status !== 404) return r; var H = (o && o.headers) || {};
      list = list || real(m[1] + '?pageSize=1000' + (/[?&](key=[^&]+)/.test(m[3]) ? '&' + /[?&](key=[^&]+)/.exec(m[3])[1] : ''), { headers: H['x-goog-api-key'] ? { 'x-goog-api-key': H['x-goog-api-key'] } : {} }).then(function (x) { return x.ok ? x.json() : null; }).catch(function () { return null; });
      return list.then(function (j) { if (!j) { list = null; return r; } var n = pick(j.models, was); if (!n) return r; map[was] = n; console.log('AI model ' + was + ' is gone. Using ' + n + ' instead.'); return go(n); }); }); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
