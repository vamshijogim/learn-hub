/* See it move: animated, tappable concept maps for the family learning apps.
   Needs flow.js first. CX.card(el, track) draws the topic chips; CX.open(id) opens a lesson full screen.
   Content comes from /learn-hub/concepts/ (checked again here). Progress stays on this device (localStorage "cx.v1"). */
(function () {
  if (window.CX) return;
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/concepts\.js.*$/, '') || '/learn-hub/';
  const BAD = /\b(sex|porn|nude|naked|drug|weed|cannabis|cocaine|alcohol|beer|wine|vodka|drunk|vape|vaping|smok|cigar|gambl|casino|betting|gun|rifle|weapon|bomb|kill|suicide|self-harm|cutting|dating|kiss|hack|http|www\.)/i;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const LS = { get() { try { return JSON.parse(localStorage.getItem('cx.v1')) || {}; } catch (e) { return {}; } }, set(o) { try { localStorage.setItem('cx.v1', JSON.stringify(o)); } catch (e) {} } };
  const CSS = `.cx-card{border-radius:16px;padding:14px 16px;margin:12px 0;background:linear-gradient(135deg,#ede9fe,#e0f2fe);color:#1e1b4b;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
.cx-card h3{margin:0 0 4px;font-size:18px}.cx-card p{margin:0 0 10px;color:#4338ca}
.cx-chips{display:flex;flex-wrap:wrap;gap:8px}.cx-chip{border:1.5px solid #a5b4fc;background:#fff;color:#1e1b4b;border-radius:999px;padding:8px 12px;font:600 14px system-ui,sans-serif;cursor:pointer;min-height:40px}
.cx-chip.done{border-color:#22c55e;background:#f0fdf4}.cx-chip small{color:#6366f1;font-weight:500;margin-right:4px}
.cx-ov{position:fixed;inset:0;z-index:9999;background:#f8fafc;color:#0f172a;overflow:auto;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.cx-in{max-width:860px;margin:0 auto;padding:12px 14px 120px}.cx-top{display:flex;align-items:center;gap:8px}.cx-top h2{flex:1;margin:0;font-size:20px}
.cx-x{border:0;background:#e2e8f0;border-radius:10px;width:42px;height:42px;font-size:20px;cursor:pointer}
.cx-hook{color:#7c3aed;font-weight:600;margin:6px 0 8px}.cx-cap{position:sticky;bottom:0;background:#fff;border-top:2px solid #c4b5fd;padding:10px 12px;border-radius:14px 14px 0 0;box-shadow:0 -6px 20px rgba(0,0,0,.08);margin-top:10px}
.cx-say{min-height:3em;font-size:17px}.cx-say b{color:#7c3aed}.cx-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.cx-b{border:0;border-radius:12px;padding:10px 14px;font:700 15px system-ui,sans-serif;cursor:pointer;background:#7c3aed;color:#fff;min-height:44px}.cx-b.alt{background:#ede9fe;color:#5b21b6}
.cx-dots{display:flex;gap:5px;margin:6px 0 0}.cx-dots i{width:9px;height:9px;border-radius:50%;background:#ddd6fe}.cx-dots i.on{background:#7c3aed}
.cx-q{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin:10px 0}.cx-q button{display:block;width:100%;text-align:left;margin:6px 0;border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:10px;font:15px system-ui,sans-serif;cursor:pointer;color:#0f172a}
.cx-q button.ok{border-color:#22c55e;background:#f0fdf4}.cx-q button.no{border-color:#f87171;background:#fef2f2}.cx-why{color:#475569;font-size:14px}
.cx-cap{z-index:5}.cx-st{border-radius:18px;overflow:hidden;background:#0f172a;margin:6px 0 4px}.cx-st svg{display:block;width:100%;height:auto}.cx-tl{list-style:none;margin:10px 0;padding:0;position:relative}.cx-tl:before{content:'';position:absolute;left:16px;top:10px;bottom:10px;width:3px;background:#ddd6fe;border-radius:3px}.cx-tl li{position:relative;display:flex;gap:10px;padding:6px 0;cursor:pointer}.cx-tl .d{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#fff;border:2px solid #c4b5fd;font:700 14px system-ui,sans-serif;color:#6d28d9;z-index:1;transition:all .3s}.cx-tl li.done .d{background:#22c55e;border-color:#22c55e;color:#fff;animation:cxpop .35s}.cx-tl li.on .d{background:#7c3aed;border-color:#7c3aed;color:#fff;animation:cxpulse 1.6s infinite}.cx-tl .c{flex:1;min-width:0;padding-top:6px}.cx-tl b{font-size:16px}.cx-tl .s{font-size:14px;color:#6366f1}.cx-tl li.next b{color:#64748b;font-weight:600}.cx-tl li.on .c{background:#fff;border:1.5px solid #a78bfa;border-radius:14px;padding:8px 12px;animation:cxin .35s}.cx-tl .x{font-size:15px;color:#334155;margin-top:4px}@keyframes cxpulse{50%{box-shadow:0 0 0 8px rgba(124,58,237,.15)}}@keyframes cxpop{0%{transform:scale(.6)}70%{transform:scale(1.15)}100%{transform:none}}@keyframes cxin{from{opacity:.3;transform:translateY(5px)}to{opacity:1;transform:none}}.cxs-w{animation:cxw 1.4s steps(28) both}.cxs-i{animation:cxin .5s both}.cxs-dr{stroke-dasharray:400;stroke-dashoffset:400;animation:cxdr 2s .4s ease-out forwards}.cxs-roll{animation:cxroll 2.6s .6s ease-in-out infinite alternate}.cxs-ar{transform-box:fill-box;transform-origin:0 50%;animation:cxgrow 1.2s .8s both}.cxs-bub{animation:cxbub 2.2s ease-in infinite}.cxs-pl{transform-box:fill-box;transform-origin:center;animation:cxpl 1.8s ease-in-out infinite}.cxs-gear{transform-box:fill-box;transform-origin:center;animation:cxspin 6s linear infinite}.cxs-fl{animation:cxfl 3s ease-in-out infinite}.cxs-bot .h{transform-box:fill-box;transform-origin:50% 100%}.cxs-bot.spk .h{animation:cxbob .5s ease-in-out infinite}.cxs-bot.spk .m{animation:cxm .3s steps(2) infinite}.cxs-bot .e{animation:cxblink 4s infinite}.cxs-fd{animation:cxfd .45s both}@keyframes cxfd{from{opacity:0}to{opacity:1}}.cxs-gy{transform-box:fill-box;transform-origin:50% 100%;animation:cxgy .9s both}@keyframes cxgy{from{transform:scaleY(0)}}.cxs-vo .b{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(.35)}.cxs-vo.spk .b{animation:cxwv .9s ease-in-out infinite}@keyframes cxwv{50%{transform:scaleY(1)}}@media(prefers-reduced-motion:reduce){.cx-st *{animation:none!important;opacity:1!important;clip-path:none!important;stroke-dashoffset:0!important}}@keyframes cxw{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes cxdr{to{stroke-dashoffset:0}}@keyframes cxroll{from{transform:translateX(0)}to{transform:translateX(52px)}}@keyframes cxgrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes cxbub{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(-34px);opacity:0}}@keyframes cxpl{50%{transform:scale(1.12)}}@keyframes cxspin{to{transform:rotate(360deg)}}@keyframes cxfl{50%{transform:translateY(-6px)}}@keyframes cxbob{50%{transform:translateY(-3px)}}@keyframes cxm{50%{opacity:.2}}@keyframes cxblink{0%,94%,100%{opacity:1}96%{opacity:0}}@media(prefers-reduced-motion:reduce){.cx-st *{animation:none!important}}`;
  function css() { if (document.getElementById('cxcss')) return; const s = document.createElement('style'); s.id = 'cxcss'; s.textContent = CSS; document.head.append(s); }
  let idxP = null;
  const index = () => idxP || (idxP = fetch(BASE + 'concepts/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })));
  const speak = (t, onEnd) => { try { const S = window.speechSynthesis; if (!S) return onEnd && onEnd(); S.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 0.95; const v = S.getVoices().find(x => /en-(US|IN|GB)/.test(x.lang) && /female|zira|samantha|google us/i.test(x.name)) || S.getVoices().find(x => /^en/.test(x.lang)); if (v) u.voice = v; u.onend = () => onEnd && onEnd(); u.onerror = () => onEnd && onEnd(); S.speak(u); } catch (e) { onEnd && onEnd(); } };
  const hush = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} };


  /* Stage: a clean study card. Left: the step is written out. Right: a precise subject diagram that draws itself (graph, triangle, force vectors, molecule, cell, code).
     A small sound-wave chip shows when the voice is speaking. Drawn here: no image service, no limits. */
  const wrap = (t, n, max) => { const w = String(t || '').split(/\s+/), L = []; let c = ''; w.forEach(x => { if ((c + ' ' + x).trim().length > n && c) { L.push(c); c = x; } else c = (c + ' ' + x).trim(); }); if (c) L.push(c); return L.slice(0, max); };
  const FT = 'font-family="system-ui,sans-serif"', MO = 'font-family="ui-monospace,Consolas,monospace"';
  const vec = (x1, y1, x2, y2, c, l, d) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 6, f = v => v.toFixed(1), p1 = [x2 - h * Math.cos(a - .45), y2 - h * Math.sin(a - .45)], p2 = [x2 - h * Math.cos(a + .45), y2 - h * Math.sin(a + .45)];
    return `<g class="cxs-fd" style="animation-delay:${d}s"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2.2"/><path d="M${x2} ${y2} L${f(p1[0])} ${f(p1[1])} L${f(p2[0])} ${f(p2[1])}Z" fill="${c}"/><text x="${f(x2 + 9 * Math.cos(a))}" y="${f(y2 + 9 * Math.sin(a) + 3)}" font-size="9" font-weight="700" fill="${c}" text-anchor="middle" ${FT}>${l}</text></g>`; };
  const lab = (x, y, t, lx, ly, px, py, d, anc) => `<g class="cxs-fd" style="animation-delay:${d}s"><line x1="${lx}" y1="${ly}" x2="${px}" y2="${py}" stroke="#64748b" stroke-width="1"/><circle cx="${px}" cy="${py}" r="1.8" fill="#e2e8f0"/><text x="${x}" y="${y}" font-size="8.5" fill="#cbd5e1" text-anchor="${anc || 'start'}" ${FT}>${t}</text></g>`;
  function prop(subj, ttl) { const s = (String(subj || '') + ' ' + String(ttl || '')).toLowerCase();
    if (/pythag|right triangle|hypotenuse/.test(s)) return '<path class="cxs-dr" d="M14 92 L86 92 L14 26 Z" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/><path class="cxs-fd" style="animation-delay:1.4s" d="M14 84 L22 84 L22 92" fill="none" stroke="#fbbf24" stroke-width="1.4"/>' +
      `<g class="cxs-fd" style="animation-delay:1.9s" font-size="10" font-weight="700" ${FT}><text x="4" y="62" fill="#f472b6">a</text><text x="48" y="104" fill="#4ade80">b</text><text x="54" y="54" fill="#fbbf24">c</text></g><text class="cxs-w" style="animation-delay:2.4s" x="48" y="14" font-size="9.5" font-weight="700" fill="#e2e8f0" text-anchor="middle" ${MO}>a² + b² = c²</text>`;
    if (/calculus|derivative|integral|chain rule|limit/.test(s)) { const P = 'M12 84 Q60 84 90 14', yAt = x => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2, xx = (1 - t) * (1 - t) * 12 + 2 * (1 - t) * t * 60 + t * t * 90; if (xx < x) lo = t; else hi = t; } return 84 - 70 * lo * lo; };
      return '<g stroke="#94a3b8" stroke-width="1.5"><line x1="12" y1="90" x2="94" y2="90"/><line x1="12" y1="90" x2="12" y2="4"/></g>' +
        (/integral|area/.test(s) ? [20, 34, 48, 62, 76].map((x, i) => { const y = yAt(x + 12); return `<rect class="cxs-gy" style="animation-delay:${1.6 + i * .25}s" x="${x}" y="${y.toFixed(1)}" width="12" height="${(90 - y).toFixed(1)}" fill="rgba(56,189,248,.22)" stroke="#38bdf8" stroke-width=".8"/>`; }).join('') : '') +
        `<path class="cxs-dr" d="${P}" fill="none" stroke="#fbbf24" stroke-width="2.2"/><g class="cxs-fd" style="animation-delay:2s"><circle r="4" fill="#f472b6"><animateMotion dur="3.2s" repeatCount="indefinite" path="${P}"/></circle></g>` +
        `<text class="cxs-fd" style="animation-delay:2.3s" x="30" y="30" font-size="9" font-weight="700" fill="#fbbf24" ${MO}>${/integral|area/.test(s) ? '∫ f(x) dx' : /chain/.test(s) ? 'f(g(x))′' : "f′(x)"}</text>`; }
    if (/geometr|triangle|angle/.test(s)) return '<path class="cxs-dr" d="M10 92 L88 92 L32 22 Z" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/>' +
      '<g class="cxs-fd" style="animation-delay:1.6s" fill="none" stroke="#fbbf24" stroke-width="1.5"><path d="M22 92 A12 12 0 0 0 17.5 82.6"/><path d="M76 92 A12 12 0 0 1 80.5 82.6"/><path d="M27 28.3 A8 8 0 0 0 39.2 27.6"/></g>' +
      `<g class="cxs-fd" style="animation-delay:2.2s" font-size="9" font-weight="700" fill="#e2e8f0" ${FT}><text x="2" y="102">A</text><text x="88" y="102">B</text><text x="28" y="16">C</text><text x="38" y="104" fill="#fbbf24">A+B+C = 180°</text></g>`;
    if (/math|algebra|calculus|number|function|equation/.test(s)) return '<g stroke="#1e3a5f" stroke-width="1">' + [24, 36, 48, 60, 72, 84].map(x => `<line x1="${x}" y1="6" x2="${x}" y2="90"/>`).join('') + [18, 30, 42, 54, 66, 78].map(y => `<line x1="12" y1="${y}" x2="94" y2="${y}"/>`).join('') + '</g>' +
      '<g stroke="#94a3b8" stroke-width="1.5"><line x1="12" y1="90" x2="94" y2="90"/><line x1="12" y1="90" x2="12" y2="4"/></g>' + `<g font-size="8.5" fill="#94a3b8" ${FT}><text x="90" y="101">x</text><text x="2" y="10">y</text><text x="6" y="100">0</text></g>` +
      '<path class="cxs-dr" d="M12 84 L90 14" fill="none" stroke="#38bdf8" stroke-width="2.2"/><g class="cxs-fd" style="animation-delay:2s"><circle r="4" fill="#fbbf24"><animateMotion dur="3.2s" repeatCount="indefinite" path="M12 84 L90 14"/></circle></g>' +
      `<text class="cxs-fd" style="animation-delay:2.4s" x="50" y="38" font-size="9" font-weight="700" fill="#38bdf8" ${MO}>y = mx + b</text>`;
    if (/phys|force|motion|engineer/.test(s)) return '<line x1="2" y1="78" x2="94" y2="78" stroke="#64748b" stroke-width="2"/>' + [8, 20, 32, 44, 56, 68, 80].map(x => `<line x1="${x}" y1="79" x2="${x - 6}" y2="86" stroke="#475569"/>`).join('') +
      '<rect class="cxs-fd" x="34" y="52" width="28" height="26" rx="2" fill="#1e293b" stroke="#e2e8f0" stroke-width="1.5"/>' +
      vec(62, 65, 90, 65, '#f472b6', 'F', .7) + vec(34, 72, 12, 72, '#fbbf24', 'f', 1.2) + vec(48, 65, 48, 100, '#38bdf8', 'mg', 1.7) + vec(48, 52, 48, 22, '#4ade80', 'N', 2.2);
    if (/chem/.test(s)) return '<g stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"><line class="cxs-dr" x1="48" y1="46" x2="22" y2="72"/><line class="cxs-dr" x1="48" y1="46" x2="74" y2="72"/></g>' +
      `<g class="cxs-fd"><circle cx="48" cy="46" r="12" fill="#ef4444"/><text x="48" y="50" font-size="11" font-weight="800" fill="#fff" text-anchor="middle" ${FT}>O</text></g>` +
      [[22, 72], [74, 72]].map(p => `<g class="cxs-fd" style="animation-delay:1.4s"><circle cx="${p[0]}" cy="${p[1]}" r="8" fill="#e2e8f0"/><text x="${p[0]}" y="${p[1] + 3.5}" font-size="9" font-weight="800" fill="#0f172a" text-anchor="middle" ${FT}>H</text></g>`).join('') +
      `<g class="cxs-fd" style="animation-delay:2.1s"><path d="M37.4 56.6 A15 15 0 0 0 58.6 56.6" fill="none" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="3 2"/><text x="48" y="96" font-size="9" font-weight="700" fill="#fbbf24" text-anchor="middle" ${FT}>104.5°</text><text x="48" y="18" font-size="9" fill="#cbd5e1" text-anchor="middle" ${MO}>H₂O</text></g>`;
    if (/bio|life|cell|plant|body/.test(s)) return '<ellipse class="cxs-dr" cx="48" cy="54" rx="42" ry="34" fill="none" stroke="#4ade80" stroke-width="2"/>' +
      '<g class="cxs-fd" style="animation-delay:.9s"><circle cx="40" cy="50" r="13" fill="rgba(167,139,250,.15)" stroke="#a78bfa" stroke-width="1.6"/><circle cx="43" cy="47" r="4" fill="#a78bfa"/></g>' +
      '<g class="cxs-fd" style="animation-delay:1.3s"><ellipse cx="68" cy="68" rx="10" ry="5.5" fill="none" stroke="#fb923c" stroke-width="1.5"/><path d="M60 68 L63 65 L66 71 L69 65 L72 71 L75 68" fill="none" stroke="#fb923c" stroke-width="1"/></g>' +
      '<path class="cxs-fd" style="animation-delay:1.6s" d="M22 34 q6 -4 12 0 t12 0 M20 70 q6 4 12 0 t12 0" fill="none" stroke="#38bdf8" stroke-width="1.2"/>' +
      lab(0, 8, 'Nucleus', 22, 10, 36, 40, 2, 'start') + lab(96, 106, 'Mitochondrion', 84, 98, 72, 72, 2.5, 'end') + lab(0, 106, 'Membrane', 10, 98, 12, 72, 3, 'start');
    if (/comput|code|coding|tech|program/.test(s)) { const C = [['def area(w, h):', '#c084fc'], ['  return w * h', '#e2e8f0'], ['', ''], ['print(area(3, 4))', '#e2e8f0'], ['> 12', '#4ade80']];
      return '<rect x="0" y="6" width="96" height="92" rx="5" fill="#0b1020" stroke="#334155"/><circle cx="8" cy="13" r="2" fill="#f87171"/><circle cx="15" cy="13" r="2" fill="#fbbf24"/><circle cx="22" cy="13" r="2" fill="#4ade80"/>' +
        C.map((l, i) => l[0] ? `<text class="cxs-w" style="animation-delay:${.4 + i * .55}s" x="6" y="${32 + i * 14}" font-size="8.5" fill="${l[1]}" ${MO}>${l[0]}</text>` : '').join(''); }
    return '<g stroke="#94a3b8" stroke-width="1.5"><line x1="8" y1="90" x2="94" y2="90"/><line x1="8" y1="90" x2="8" y2="6"/></g>' + [20, 36, 54, 72].map((h, i) => `<rect class="cxs-gy" style="animation-delay:${.4 + i * .35}s" x="${16 + i * 19}" y="${90 - h}" width="12" height="${h}" rx="2" fill="${i === 3 ? '#fbbf24' : '#38bdf8'}"/>`).join(''); }
  const VO = '<g class="cxs-vo" transform="translate(242,129)"><rect width="68" height="16" rx="8" fill="#111a2e" stroke="#1f2d4a"/>' + [0, 1, 2, 3].map(i => `<rect class="b" style="animation-delay:${i * .15}s" x="${9 + i * 4}" y="4" width="2" height="8" rx="1" fill="#38bdf8"/>`).join('') + `<text x="29" y="11.5" font-size="8.5" font-weight="600" fill="#cbd5e1" ${FT}>Voice</text></g>`;
  function stage(box, list, c, onPick) { const N = {}; (c.nodes || []).forEach(n => { N[n.id] = n; }); let cur = -1, talking = false;
    list.innerHTML = c.steps.map((s, k) => { const n = N[s.n] || {}; return `<li data-k="${k}" class="next"><span class="d">${k + 1}</span><div class="c"><b>${esc(n.label || ('Step ' + (k + 1)))}</b>${n.sub ? `<div class="s">${esc(n.sub)}</div>` : ''}<div class="x" hidden>${esc(n.detail || '')}</div></div></li>`; }).join('');
    list.addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (li) onPick(+li.dataset.k); });
    function draw(k) { const s = c.steps[k], n = N[s.n] || {}, L = wrap(n.label || c.title, 22, 2), F = wrap(n.sub || '', 25, 2), m = c.steps.length, sw = 226 / m;
      box.innerHTML = `<svg viewBox="0 0 320 150" role="img" aria-label="${esc(n.label || c.title)}"><defs><linearGradient id="cxbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#101b33"/></linearGradient></defs><rect width="320" height="150" fill="url(#cxbg)"/>` +
        `<rect x="10" y="10" width="196" height="112" rx="10" fill="#111a2e" stroke="#1f2d4a"/><rect x="212" y="10" width="98" height="112" rx="10" fill="#0d1526" stroke="#1f2d4a"/>` +
        `<text x="22" y="30" font-size="8.5" font-weight="700" letter-spacing="1.4" fill="#38bdf8" ${FT}>STEP ${k + 1} OF ${m}${c.subj ? ' · ' + esc(String(c.subj).toUpperCase()) : ''}</text><rect x="22" y="36" width="3" height="${L.length * 17 + 2}" rx="1.5" fill="#38bdf8"/>` +
        L.map((l, i) => `<text class="cxs-w" style="animation-delay:${.2 + i * .5}s" x="31" y="${50 + i * 17}" font-size="14.5" font-weight="800" fill="#f8fafc" ${FT}>${esc(l)}</text>`).join('') +
        F.map((l, i) => `<text class="cxs-w" style="animation-delay:${1.3 + i * .7}s" x="22" y="${56 + L.length * 17 + 8 + i * 15}" font-size="12" font-weight="600" fill="#fbbf24" ${MO}>${esc(l)}</text>`).join('') +
        `<g transform="translate(213,15)">${prop(c.subj, c.title)}</g>` +
        c.steps.map((_, i) => `<rect x="${(10 + i * sw).toFixed(1)}" y="134" width="${Math.max(4, sw - 3).toFixed(1)}" height="5" rx="2.5" fill="${i < k ? '#38bdf8' : i === k ? '#fbbf24' : '#1e293b'}"/>`).join('') + VO + `</svg>`;
      talk(talking); }
    function talk(on) { talking = on; const b = box.querySelector('.cxs-vo'); if (b) b.classList.toggle('spk', !!on); }
    function focus(id) { const k = c.steps.findIndex(s => s.n === id); if (k < 0) return; cur = k; draw(k);
      list.querySelectorAll('li').forEach((li, j) => { li.className = j === k ? 'on' : j < k ? 'done' : 'next'; li.querySelector('.d').textContent = j < k ? '✓' : String(j + 1); const x = li.querySelector('.x'); x.hidden = !(j === k && x.textContent); });
      const li = list.querySelector('li.on'); if (li) li.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    return { focus, talk, destroy() { box.innerHTML = ''; list.innerHTML = ''; } }; }

  async function card(el, track) {
    if (!el) return; css();
    const d = await index(), items = (d.items || []).filter(x => x.track === track && !BAD.test(x.title));
    if (!items.length) { el.innerHTML = ''; return; }
    const p = LS.get(), n = items.filter(x => p[x.id] && p[x.id].done).length;
    el.innerHTML = `<div class="cx-card"><h3>🎬 See it move</h3><p>Pick a topic. Each step is drawn as a diagram while a voice explains. Tap any step. ${n ? `${n} of ${items.length} done ⭐` : ''}</p><div class="cx-chips">${items.map(x => `<button class="cx-chip${p[x.id] && p[x.id].done ? ' done' : ''}" data-cx="${esc(x.id)}"><small>${esc(x.subj)}</small>${esc(x.title)}${p[x.id] && p[x.id].done ? ' ✓' : ''}</button>`).join('')}</div></div>`;
    el.querySelectorAll('[data-cx]').forEach(b => b.addEventListener('click', () => open(b.dataset.cx, () => card(el, track))));
  }

  async function open(id, onClose) {
    css(); if (!/^[a-z0-9-]{3,60}$/.test(id)) return;
    let c; try { c = await fetch(BASE + 'concepts/' + id + '.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { return; }
    if (!c || !Array.isArray(c.steps) || !c.steps.length || BAD.test(JSON.stringify(c))) return;
    const ov = document.createElement('div'); ov.className = 'cx-ov'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = `<div class="cx-in"><div class="cx-top"><h2>${esc(c.title)}</h2><button class="cx-x" aria-label="Close">✕</button></div><div class="cx-hook">${esc(c.hook)}</div><div class="cx-st"></div><ol class="cx-tl"></ol><div class="cx-quiz"></div><div class="cx-cap"><div class="cx-say"></div><div class="cx-dots">${c.steps.map(() => '<i></i>').join('')}</div><div class="cx-btns"><button class="cx-b alt" data-k="back">⏮ Back</button><button class="cx-b" data-k="next">Next ⏭</button><button class="cx-b alt" data-k="auto">▶ Play all</button><button class="cx-b alt" data-k="voice"></button></div></div></div>`;
    document.body.append(ov); const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    let i = -1, auto = false, voice = localStorage.getItem('cx.voice') !== '0';
    const say = ov.querySelector('.cx-say'), dots = [...ov.querySelectorAll('.cx-dots i')], vb = ov.querySelector('[data-k=voice]'), ab = ov.querySelector('[data-k=auto]');
    const fl = stage(ov.querySelector('.cx-st'), ov.querySelector('.cx-tl'), c, k => { auto = false; go(k); });
    const paint = () => { vb.textContent = voice ? '🔊 Voice on' : '🔈 Voice off'; ab.textContent = auto ? '⏸ Stop' : '▶ Play all'; };
    function go(k) {
      if (k >= c.steps.length) { auto = false; paint(); hush(); return quiz(); }
      i = Math.max(0, k); const s = c.steps[i]; fl.focus(s.n);
      say.innerHTML = `<b>Step ${i + 1} of ${c.steps.length}.</b> ${esc(s.say)}`; dots.forEach((d, j) => d.classList.toggle('on', j <= i));
      if (voice) { fl.talk(true); speak(s.say, () => { fl.talk(false); if (auto && ov.isConnected) setTimeout(() => auto && go(i + 1), 500); }); } else if (auto) setTimeout(() => auto && go(i + 1), 3500);
      paint();
    }
    function quiz() {
      const q = ov.querySelector('.cx-quiz'); let right = 0, answered = 0;
      q.innerHTML = `<h3>Quick check ⭐</h3>` + c.quiz.map((x, k) => `<div class="cx-q" data-q="${k}"><b>${k + 1}. ${esc(x[0])}</b>${x[1].map((o, j) => `<button data-o="${j}">${esc(o)}</button>`).join('')}<div class="cx-why"></div></div>`).join('') + (c.tip ? `<p>💡 ${esc(c.tip)}</p>` : '');
      q.querySelectorAll('.cx-q').forEach(box => box.addEventListener('click', e => {
        const b = e.target.closest('button[data-o]'); if (!b || box.dataset.done) return; box.dataset.done = 1; answered++;
        const x = c.quiz[+box.dataset.q], ok = +b.dataset.o === x[2]; if (ok) right++;
        b.classList.add(ok ? 'ok' : 'no'); box.querySelectorAll('button')[x[2]].classList.add('ok');
        box.querySelector('.cx-why').textContent = (ok ? 'Yes! ' : 'Almost. ') + x[3];
        if (answered === c.quiz.length) { const p = LS.get(); p[c.id] = { done: 1, score: right, at: Date.now() }; LS.set(p); say.innerHTML = `<b>${right === 3 ? 'Perfect! 🏆' : right === 2 ? 'Great job! 🌟' : 'Nice try! Tap a box to look again 💪'}</b> You got ${right} of 3.`; if (voice) speak(`You got ${right} out of 3. ${right === 3 ? 'Perfect!' : 'Great work!'}`); }
      }));
      q.scrollIntoView({ behavior: 'smooth', block: 'start' }); say.innerHTML = '<b>Your turn:</b> three quick questions below.'; if (voice) speak('Your turn. Three quick questions.');
    }
    function close() { auto = false; hush(); fl.talk(false); fl.destroy(); ov.remove(); document.body.style.overflow = prevOverflow; onClose && onClose(); }
    ov.querySelector('.cx-x').addEventListener('click', close);
    ov.querySelector('.cx-btns').addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (!k) return; const a = k.dataset.k;
      if (a === 'next') { auto = false; go(i + 1); } else if (a === 'back') { auto = false; go(Math.max(0, i - 1)); }
      else if (a === 'auto') { auto = !auto; if (auto) go(i < 0 || i >= c.steps.length - 1 ? 0 : i + 1); else hush(); paint(); }
      else if (a === 'voice') { voice = !voice; localStorage.setItem('cx.voice', voice ? '1' : '0'); if (!voice) hush(); paint(); } });
    paint(); go(0);
  }
  window.CX = { card, open };
  const fill = () => document.querySelectorAll(".cxslot:not([data-done])").forEach(e => { e.dataset.done = 1; card(e, e.dataset.track); });
  fill(); new MutationObserver(fill).observe(document.documentElement, { childList: true, subtree: true });
})();
