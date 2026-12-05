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
.cx-q button.ok{border-color:#22c55e;background:#f0fdf4}.cx-q button.no{border-color:#f87171;background:#fef2f2}.cx-why{color:#475569;font-size:14px}`;
  function css() { if (document.getElementById('cxcss')) return; const s = document.createElement('style'); s.id = 'cxcss'; s.textContent = CSS; document.head.append(s); }
  let idxP = null;
  const index = () => idxP || (idxP = fetch(BASE + 'concepts/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })));
  const speak = (t, onEnd) => { try { const S = window.speechSynthesis; if (!S) return onEnd && onEnd(); S.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 0.95; const v = S.getVoices().find(x => /en-(US|IN|GB)/.test(x.lang) && /female|zira|samantha|google us/i.test(x.name)) || S.getVoices().find(x => /^en/.test(x.lang)); if (v) u.voice = v; u.onend = () => onEnd && onEnd(); u.onerror = () => onEnd && onEnd(); S.speak(u); } catch (e) { onEnd && onEnd(); } };
  const hush = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} };

  async function card(el, track) {
    if (!el) return; css();
    const d = await index(), items = (d.items || []).filter(x => x.track === track && !BAD.test(x.title));
    if (!items.length) { el.innerHTML = ''; return; }
    const p = LS.get(), n = items.filter(x => p[x.id] && p[x.id].done).length;
    el.innerHTML = `<div class="cx-card"><h3>🎬 See it move</h3><p>Pick a topic. Boxes light up step by step and a voice explains. Tap any box. ${n ? `${n} of ${items.length} done ⭐` : ''}</p><div class="cx-chips">${items.map(x => `<button class="cx-chip${p[x.id] && p[x.id].done ? ' done' : ''}" data-cx="${esc(x.id)}"><small>${esc(x.subj)}</small>${esc(x.title)}${p[x.id] && p[x.id].done ? ' ✓' : ''}</button>`).join('')}</div></div>`;
    el.querySelectorAll('[data-cx]').forEach(b => b.addEventListener('click', () => open(b.dataset.cx, () => card(el, track))));
  }

  async function open(id, onClose) {
    css(); if (!/^[a-z0-9-]{3,60}$/.test(id)) return;
    let c; try { c = await fetch(BASE + 'concepts/' + id + '.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { return; }
    if (!c || !Array.isArray(c.steps) || !c.steps.length || BAD.test(JSON.stringify(c))) return;
    const ov = document.createElement('div'); ov.className = 'cx-ov'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = `<div class="cx-in"><div class="cx-top"><h2>${esc(c.title)}</h2><button class="cx-x" aria-label="Close">✕</button></div><div class="cx-hook">${esc(c.hook)}</div><div class="cx-map"></div><div class="cx-quiz"></div><div class="cx-cap"><div class="cx-say"></div><div class="cx-dots">${c.steps.map(() => '<i></i>').join('')}</div><div class="cx-btns"><button class="cx-b alt" data-k="back">⏮ Back</button><button class="cx-b" data-k="next">Next ⏭</button><button class="cx-b alt" data-k="auto">▶ Play all</button><button class="cx-b alt" data-k="voice"></button></div></div></div>`;
    document.body.append(ov); const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    let i = -1, auto = false, voice = localStorage.getItem('cx.voice') !== '0';
    const say = ov.querySelector('.cx-say'), dots = [...ov.querySelectorAll('.cx-dots i')], vb = ov.querySelector('[data-k=voice]'), ab = ov.querySelector('[data-k=auto]');
    const fl = window.FLOW.mount(ov.querySelector('.cx-map'), { title: c.title, nodes: c.nodes, edges: c.edges }, { light: true, uid: 'cx', onPick: id2 => { const k = c.steps.findIndex(s => s.n === id2); auto = false; if (k >= 0) go(k); } });
    const paint = () => { vb.textContent = voice ? '🔊 Voice on' : '🔈 Voice off'; ab.textContent = auto ? '⏸ Stop' : '▶ Play all'; };
    function go(k) {
      if (k >= c.steps.length) { auto = false; paint(); hush(); return quiz(); }
      i = Math.max(0, k); const s = c.steps[i]; fl.focus(s.n);
      say.innerHTML = `<b>Step ${i + 1} of ${c.steps.length}.</b> ${esc(s.say)}`; dots.forEach((d, j) => d.classList.toggle('on', j <= i));
      if (voice) speak(s.say, () => { if (auto && ov.isConnected) setTimeout(() => auto && go(i + 1), 500); }); else if (auto) setTimeout(() => auto && go(i + 1), 3500);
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
    function close() { auto = false; hush(); fl.destroy(); ov.remove(); document.body.style.overflow = prevOverflow; onClose && onClose(); }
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
