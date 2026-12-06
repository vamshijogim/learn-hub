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
.cx-cap{z-index:5}.cx-st{border-radius:18px;overflow:hidden;background:#0f172a;margin:6px 0 4px}.cx-st svg{display:block;width:100%;height:auto}.cx-tl{list-style:none;margin:10px 0;padding:0;position:relative}.cx-tl:before{content:'';position:absolute;left:16px;top:10px;bottom:10px;width:3px;background:#ddd6fe;border-radius:3px}.cx-tl li{position:relative;display:flex;gap:10px;padding:6px 0;cursor:pointer}.cx-tl .d{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#fff;border:2px solid #c4b5fd;font:700 14px system-ui,sans-serif;color:#6d28d9;z-index:1;transition:all .3s}.cx-tl li.done .d{background:#22c55e;border-color:#22c55e;color:#fff;animation:cxpop .35s}.cx-tl li.on .d{background:#7c3aed;border-color:#7c3aed;color:#fff;animation:cxpulse 1.6s infinite}.cx-tl .c{flex:1;min-width:0;padding-top:6px}.cx-tl b{font-size:16px}.cx-tl .s{font-size:14px;color:#6366f1}.cx-tl li.next b{color:#64748b;font-weight:600}.cx-tl li.on .c{background:#fff;border:1.5px solid #a78bfa;border-radius:14px;padding:8px 12px;animation:cxin .35s}.cx-tl .x{font-size:15px;color:#334155;margin-top:4px}@keyframes cxpulse{50%{box-shadow:0 0 0 8px rgba(124,58,237,.15)}}@keyframes cxpop{0%{transform:scale(.6)}70%{transform:scale(1.15)}100%{transform:none}}@keyframes cxin{from{opacity:.3;transform:translateY(5px)}to{opacity:1;transform:none}}.cxs-w{animation:cxw 1.4s steps(28) both}.cxs-i{animation:cxin .5s both}.cxs-dr{stroke-dasharray:400;stroke-dashoffset:400;animation:cxdr 2s .4s ease-out forwards}.cxs-roll{animation:cxroll 2.6s .6s ease-in-out infinite alternate}.cxs-ar{transform-box:fill-box;transform-origin:0 50%;animation:cxgrow 1.2s .8s both}.cxs-bub{animation:cxbub 2.2s ease-in infinite}.cxs-pl{transform-box:fill-box;transform-origin:center;animation:cxpl 1.8s ease-in-out infinite}.cxs-gear{transform-box:fill-box;transform-origin:center;animation:cxspin 6s linear infinite}.cxs-fl{animation:cxfl 3s ease-in-out infinite}.cxs-bot .h{transform-box:fill-box;transform-origin:50% 100%}.cxs-bot.spk .h{animation:cxbob .5s ease-in-out infinite}.cxs-bot.spk .m{animation:cxm .3s steps(2) infinite}.cxs-bot .e{animation:cxblink 4s infinite}@keyframes cxw{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes cxdr{to{stroke-dashoffset:0}}@keyframes cxroll{from{transform:translateX(0)}to{transform:translateX(52px)}}@keyframes cxgrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes cxbub{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(-34px);opacity:0}}@keyframes cxpl{50%{transform:scale(1.12)}}@keyframes cxspin{to{transform:rotate(360deg)}}@keyframes cxfl{50%{transform:translateY(-6px)}}@keyframes cxbob{50%{transform:translateY(-3px)}}@keyframes cxm{50%{opacity:.2}}@keyframes cxblink{0%,94%,100%{opacity:1}96%{opacity:0}}@media(prefers-reduced-motion:reduce){.cx-st *{animation:none!important}}`;
  function css() { if (document.getElementById('cxcss')) return; const s = document.createElement('style'); s.id = 'cxcss'; s.textContent = CSS; document.head.append(s); }
  let idxP = null;
  const index = () => idxP || (idxP = fetch(BASE + 'concepts/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })));
  const speak = (t, onEnd) => { try { const S = window.speechSynthesis; if (!S) return onEnd && onEnd(); S.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 0.95; const v = S.getVoices().find(x => /en-(US|IN|GB)/.test(x.lang) && /female|zira|samantha|google us/i.test(x.name)) || S.getVoices().find(x => /^en/.test(x.lang)); if (v) u.voice = v; u.onend = () => onEnd && onEnd(); u.onerror = () => onEnd && onEnd(); S.speak(u); } catch (e) { onEnd && onEnd(); } };
  const hush = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} };


  /* Stage: a chalkboard that writes each step, a robot guide that talks with the voice, and a moving prop for the subject. Drawn here: no image service, no limits. */
  const wrap = (t, n, max) => { const w = String(t || '').split(/\s+/), L = []; let c = ''; w.forEach(x => { if ((c + ' ' + x).trim().length > n && c) { L.push(c); c = x; } else c = (c + ' ' + x).trim(); }); if (c) L.push(c); return L.slice(0, max); };
  function prop(subj) { const s = String(subj || '').toLowerCase();
    if (/math|algebra|geometry|calculus|number/.test(s)) return '<g transform="translate(222,16)"><path class="cxs-dr" d="M6 58 L86 58 L36 6 Z" fill="none" stroke="#fde68a" stroke-width="3" stroke-linejoin="round"/><text class="cxs-fl" x="70" y="20" font-size="16" fill="#93c5fd">+</text><text class="cxs-fl" x="8" y="20" font-size="16" fill="#f9a8d4" style="animation-delay:1s">×</text></g>';
    if (/phys|force|motion|engineer/.test(s)) return '<g transform="translate(220,20)"><rect x="0" y="50" width="92" height="4" fill="#475569"/><g class="cxs-roll"><circle cx="14" cy="38" r="12" fill="#f472b6"/><rect class="cxs-ar" x="28" y="35" width="24" height="5" fill="#fde68a"/><path d="M52 31 L60 37.5 L52 44Z" fill="#fde68a"/></g></g>';
    if (/chem/.test(s)) return '<g transform="translate(236,8)"><path d="M20 4 V30 L4 62 H56 L40 30 V4" fill="none" stroke="#e2e8f0" stroke-width="3"/><path d="M10 50 L50 50 L56 62 H4Z" fill="#22d3ee" opacity=".7"/>' + [0, 1, 2].map(i => `<circle class="cxs-bub" cx="${20 + i * 10}" cy="52" r="3" fill="#cffafe" style="animation-delay:${i * .6}s"/>`).join('') + '</g>';
    if (/bio|life|cell|plant|body/.test(s)) return '<g transform="translate(232,10)"><ellipse cx="38" cy="30" rx="36" ry="24" fill="#86efac" opacity=".35" stroke="#4ade80" stroke-width="2"/><circle class="cxs-pl" cx="38" cy="30" r="9" fill="#a78bfa"/><ellipse class="cxs-fl" cx="16" cy="36" rx="7" ry="4" fill="#fb923c"/></g>';
    if (/comput|code|coding|tech/.test(s)) return '<g transform="translate(240,8)"><g class="cxs-gear"><circle cx="30" cy="30" r="16" fill="none" stroke="#93c5fd" stroke-width="6" stroke-dasharray="7 5"/><circle cx="30" cy="30" r="6" fill="#93c5fd"/></g></g>';
    return '<g transform="translate(246,8)"><circle class="cxs-pl" cx="26" cy="24" r="16" fill="#fde68a"/><rect x="19" y="40" width="14" height="10" rx="2" fill="#94a3b8"/></g>'; }
  const BOT = '<g class="cxs-bot" transform="translate(262,82)"><g class="h"><line x1="0" y1="-8" x2="0" y2="-16" stroke="#94a3b8" stroke-width="2"/><circle cx="0" cy="-18" r="3" fill="#f472b6"/><rect x="-16" y="-8" width="32" height="24" rx="8" fill="#c4b5fd"/><circle class="e" cx="-6" cy="3" r="3" fill="#1e1b4b"/><circle class="e" cx="6" cy="3" r="3" fill="#1e1b4b"/><rect class="m" x="-5" y="10" width="10" height="2.5" rx="1" fill="#1e1b4b"/><rect x="-13" y="17" width="26" height="22" rx="6" fill="#a78bfa"/></g></g>';
  function stage(box, list, c, onPick) { const N = {}; (c.nodes || []).forEach(n => { N[n.id] = n; }); let cur = -1, talking = false;
    list.innerHTML = c.steps.map((s, k) => { const n = N[s.n] || {}; return `<li data-k="${k}" class="next"><span class="d">${k + 1}</span><div class="c"><b>${esc(n.label || ('Step ' + (k + 1)))}</b>${n.sub ? `<div class="s">${esc(n.sub)}</div>` : ''}<div class="x" hidden>${esc(n.detail || '')}</div></div></li>`; }).join('');
    list.addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (li) onPick(+li.dataset.k); });
    function draw(k) { const s = c.steps[k], n = N[s.n] || {}, L = wrap(n.label || c.title, 22, 2), F = wrap(n.sub || '', 24, 2);
      box.innerHTML = `<svg viewBox="0 0 320 150" role="img" aria-label="${esc(n.label || c.title)}"><rect width="320" height="150" fill="#0f172a"/><rect x="10" y="10" width="196" height="112" rx="8" fill="#7c4a1e"/><rect x="16" y="16" width="184" height="100" rx="5" fill="#1f3d2b"/>` +
        `<text x="26" y="34" font-size="10" fill="#a7f3d0" font-family="system-ui,sans-serif">Step ${k + 1} of ${c.steps.length} · ${esc(c.subj || '')}</text>` +
        L.map((l, i) => `<text class="cxs-w" style="animation-delay:${.2 + i * .5}s" x="26" y="${54 + i * 17}" font-size="15" font-weight="800" fill="#f8fafc" font-family="system-ui,sans-serif">${esc(l)}</text>`).join('') +
        F.map((l, i) => `<text class="cxs-w" style="animation-delay:${1.3 + i * .7}s" x="26" y="${58 + L.length * 17 + 6 + i * 16}" font-size="13.5" font-weight="700" fill="#fde68a" font-family="ui-monospace,Consolas,monospace">${esc(l)}</text>`).join('') +
        `<rect x="10" y="122" width="196" height="6" rx="3" fill="#a16207"/>` + prop(c.subj) + BOT + `<rect x="10" y="136" width="300" height="6" rx="3" fill="#1e293b"/><rect x="10" y="136" width="${Math.round(300 * (k + 1) / c.steps.length)}" height="6" rx="3" fill="#a78bfa" style="transition:width .6s"/></svg>`;
      talk(talking); }
    function talk(on) { talking = on; const b = box.querySelector('.cxs-bot'); if (b) b.classList.toggle('spk', !!on); }
    function focus(id) { const k = c.steps.findIndex(s => s.n === id); if (k < 0) return; cur = k; draw(k);
      list.querySelectorAll('li').forEach((li, j) => { li.className = j === k ? 'on' : j < k ? 'done' : 'next'; li.querySelector('.d').textContent = j < k ? '✓' : String(j + 1); const x = li.querySelector('.x'); x.hidden = !(j === k && x.textContent); });
      const li = list.querySelector('li.on'); if (li) li.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    return { focus, talk, destroy() { box.innerHTML = ''; list.innerHTML = ''; } }; }

  async function card(el, track) {
    if (!el) return; css();
    const d = await index(), items = (d.items || []).filter(x => x.track === track && !BAD.test(x.title));
    if (!items.length) { el.innerHTML = ''; return; }
    const p = LS.get(), n = items.filter(x => p[x.id] && p[x.id].done).length;
    el.innerHTML = `<div class="cx-card"><h3>🎬 See it move</h3><p>Pick a topic. Each step is drawn on the board while a voice explains. Tap any step. ${n ? `${n} of ${items.length} done ⭐` : ''}</p><div class="cx-chips">${items.map(x => `<button class="cx-chip${p[x.id] && p[x.id].done ? ' done' : ''}" data-cx="${esc(x.id)}"><small>${esc(x.subj)}</small>${esc(x.title)}${p[x.id] && p[x.id].done ? ' ✓' : ''}</button>`).join('')}</div></div>`;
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
