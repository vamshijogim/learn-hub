/* kidkit.js: ONE shared kit for the kids' apps (Vibha, Jeevika, more later).
   Homework & Test Coach (hints, never answers; reads photos/PDFs with smart mode), Test prep plan + mock test,
   and a Level path. Smart mode = Mana Illu's capped "coach" function (free Gemini). If it is off or busy,
   everything still works on this phone. Lessons open with the shared See it move engine (concepts.js). */
(function () {
  if (window.KK) return;
  const EXEC = 'https://script.google.com/macros/s/AKfycbwR8BylWQUPSCn4SeTaqmNos7EBIyGoUhjiutBlzo7NGHrFgv0JeztKf9m_AgAXDrdi/exec';
  const CXB = '/learn-hub/concepts/';
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const prog = () => LS.get('cx.v1', {});
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const days = d => Math.round((new Date(d + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
  let O = { app: 'vibha', skin: 'manga', name: '', ladder: [] };

  /* ---------- smart mode ---------- */
  let smartOff = 0;
  /* The free AI behind the server is sometimes busy and then never answers, while a second question sent
     moments later comes back in seconds. So: ask, and if nothing came in 8 seconds ask again (twice at most),
     then use whichever answer arrives first. */
  function race(fn, a, ms) {
    return new Promise(done => {
      const acs = [], timers = []; let open = 0, left = 3, best = null, over = false;
      const end = r => { if (over) return; over = true; timers.forEach(clearTimeout); acs.forEach(c => { try { c.abort(); } catch (e) {} }); done(r || {}); };
      const go = () => {
        if (over || !left) return; left--; open++;
        const ac = new AbortController(); acs.push(ac);
        fetch(EXEC, { method: 'POST', body: JSON.stringify({ fn, k: 'kid-coach-1', a: Object.assign({ app: O.app }, a) }), signal: ac.signal }).then(x => x.json())
          .then(r => { if (r && r.ok) end(r); else best = r || best; }).catch(() => { best = best || { err: 'net' }; })
          .then(() => { open--; if (over || open) return; if (left) timers.push(setTimeout(go, 1200)); else end(best); });   /* failed at once: ask again now */
      };
      go(); timers.push(setTimeout(go, 8000), setTimeout(go, 18000), setTimeout(() => end(best || { err: 'slow' }), ms));
    });
  }
  async function ask(a) {
    if (Date.now() < smartOff) return null;
    try {
      const r = await race('coach', a, 60000);
      if (r && r.ok && r.ok.say) return r.ok;
      smartOff = Date.now() + 10 * 60e3; return null;            /* off (no key yet) or daily cap: use the phone coach for a while */
    } catch (e) { smartOff = Date.now() + 2 * 60e3; return null; }
  }
  async function fileOf(blob, type) {
    type = type || blob.type || '';
    const b64 = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.readAsDataURL(b); });
    if (/pdf/.test(type)) return blob.size < 4e6 ? { mime: 'application/pdf', data: await b64(blob) } : null;
    if (!/^image\//.test(type)) return null;
    try {
      const img = await createImageBitmap(blob), k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const out = await new Promise(res => c.toBlob(res, 'image/jpeg', .82)); return { mime: 'image/jpeg', data: await b64(out) };
    } catch (e) { return blob.size < 4e6 && /jpe?g|png|webp/.test(type) ? { mime: type, data: await b64(blob) } : null; }
  }

  /* ---------- on-phone checker for equations (no AI needed) ---------- */
  const clean = s => String(s).replace(/[−–]/g, '-').replace(/×|·/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  function side(expr, v) {
    let e = clean(expr); if (!/^[\d.x+\-*/()^]+$/.test(e) || !/x/.test(e) && !/\d/.test(e)) return null;
    e = e.replace(/(\d|\))(?=x|\()/g, '$1*').replace(/x(?=\d|\(|x)/g, 'x*').replace(/\^/g, '**');
    try { const r = Function('x', '"use strict";return (' + e + ')')(v); return isFinite(r) ? r : null; } catch (er) { return null; }
  }
  function eqn(s) { const p = clean(s).split('='); if (p.length !== 2 || !/x/.test(clean(s))) return null; const f = x => { const a = side(p[0], x), b = side(p[1], x); return a === null || b === null ? null : a - b; };
    const f0 = f(0), f1 = f(1), f2 = f(2); if ([f0, f1, f2].some(v => v === null)) return null; const lin = Math.abs((f2 - f1) - (f1 - f0)) < 1e-9; return { p, f, root: lin && Math.abs(f1 - f0) > 1e-12 ? -f0 / (f1 - f0) : null, lin }; }
  const eqOf = t => { const m = String(t || '').match(/[-−\d.x+*×÷/()^\s]*x[-−\d.x+*×÷/()^\s]*=[-−\d.x+*×÷/()^\s]+|[-−\d.x+*×÷/()^\s]+=[-−\d.x+*×÷/()^\s]*x[-−\d.x+*×÷/()^\s]*/i); const E = m && eqn(m[0].trim()); return E && E.lin && E.root !== null ? E : null; };
  const nf = v => String(Math.round(v * 1000) / 1000);
  const GEN = ['First, say it in your own words: what is the question asking you to FIND?', 'Now list what you KNOW. Which numbers or facts does the problem give you?', 'Which rule, formula or idea connects what you know to what you want? Name it, even if you are not sure.', 'Try the first step and type it here. I will check it and tell you WHY it works or what slipped.', 'Keep going, one step at a time. Type your next line.'];
  function localReply(S, msg) {
    const E = eqOf(S.prob);
    if (E) {
      const m = /^\s*x\s*=\s*(-?[\d.]+(?:\/\d+)?)\s*$/.exec(clean(msg)); const val = m ? side(m[1], 0) : null;
      if (val !== null) { const L = side(E.p[0], val), R = side(E.p[1], val); if (Math.abs(L - R) < 1e-9) return { say: `🎉 Yes! Check it: with x = ${nf(val)}, the left side is ${nf(L)} and the right side is ${nf(R)}. They match, so it's right, and YOU solved it.`, solved: true };
        return { say: `Let's test x = ${nf(val)}: the left side gives ${nf(L)} but the right side gives ${nf(R)}. They don't match, so something slipped. ${L > R ? 'Left is too big.' : 'Left is too small.'} What was your last step?` }; }
      const E2 = eqn(msg); if (E2 && E2.lin && E2.root !== null) return Math.abs(E2.root - E.root) < 1e-9 ? { say: '✅ That step keeps the equation balanced, so it works. You did the same thing to both sides. Next step?' } : { say: "Hmm, that line isn't balanced the same way any more. Did you do exactly the same thing to BOTH sides? Watch the signs, then try that step again." };
      return { say: 'Type your step as an equation (like 2x = 8) or your answer (like x = 4) and I will check it.' };
    }
    S.g = Math.min((S.g || 0) + 1, GEN.length - 1); return { say: GEN[S.g] };
  }
  function bigLocal(S) { if (eqOf(S.prob)) return 'Worked example with different numbers: 4x + 3 = 19. Subtract 3 from both sides: 4x = 16. Divide both sides by 4: x = 4. Check: 4·4 + 3 = 19 ✓. Now copy those same moves on your problem.'; return 'Bigger hint: open the matching lesson below, watch the worked steps, then copy the same moves with your numbers.'; }
  const HURT = /(kill|hurt|harm|cut)\s*(my)?self|suicid|end my life|want to die/i;

  async function call(fn, a, ms) {                                /* other capped kid functions (essay check, weekly feeds) */
    try { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms || 120000);
      const r = await fetch(EXEC, { method: 'POST', body: JSON.stringify({ fn, k: 'kid-coach-1', a: Object.assign({ app: O.app }, a) }), signal: ac.signal }).then(x => x.json()); clearTimeout(tm); return r || {}; }
    catch (e) { return { err: 'net' }; }
  }
  const MORE = [];
  window.CX_ASK = async a => { bump(t => { t.ask++; }); track('Ask mentor'); const C = LS.get('kk.classes.' + O.app, null), r = await race('mentor', Object.assign({ grade: C ? C.grade : O.grade }, a), 60000), x = r && r.ok;
    return x ? (x.cap ? 'I have answered a lot of questions today! Ask your teacher, or try me again tomorrow.' : x.say) : null; };
  /* ---------- UI shell ---------- */
  let ov = null;
  function css() {
    if (document.getElementById('kk-css')) return; const s = document.createElement('style'); s.id = 'kk-css';
    s.textContent = `.kk-ov{position:fixed;inset:0;z-index:9990;background:rgba(8,6,14,.72);display:flex;align-items:flex-end;justify-content:center}.kk-in{width:100%;max-width:640px;max-height:94vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));font:15.5px/1.5 Nunito,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-overflow-scrolling:touch}
@media(min-width:700px){.kk-ov{align-items:center}.kk-in{border-radius:22px}}
.kk-top{display:flex;align-items:center;gap:10px;margin-bottom:10px}.kk-top h2{flex:1;margin:0;font-size:22px;letter-spacing:.3px}.kk-x{border:0;border-radius:12px;width:44px;height:44px;font-size:18px;cursor:pointer}
.kk-b{border:0;border-radius:14px;min-height:46px;padding:0 16px;font:800 15px Nunito,system-ui,sans-serif;cursor:pointer}.kk-row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.kk-mu{opacity:.75;font-size:13.5px}
.kk-tile{display:flex;gap:12px;align-items:center;width:100%;text-align:left;border-radius:18px;padding:14px;margin:8px 0;cursor:pointer;border:2px solid transparent}.kk-tile b{display:block;font-size:17px}.kk-tile i{font-style:normal;font-size:30px}
.kk-in textarea,.kk-in input[type=text],.kk-in input[type=date],.kk-in input:not([type]){min-height:46px;width:100%;box-sizing:border-box;border-radius:12px;padding:10px 12px;font:15px system-ui,sans-serif;margin:6px 0}
.kk-log{display:flex;flex-direction:column;gap:8px;margin:10px 0;min-height:120px}.kk-m{max-width:88%;padding:10px 12px;border-radius:16px;white-space:pre-wrap;line-height:1.45}.kk-m.me{align-self:flex-end;border-bottom-right-radius:4px}.kk-m.c{align-self:flex-start;border-bottom-left-radius:4px}.kk-m.win{font-weight:800}
.kk-chip{border-radius:999px;padding:7px 14px;min-height:44px;font:700 13.5px system-ui,sans-serif;cursor:pointer;border:1.5px solid currentColor;background:transparent;margin:3px}.kk-chip.on{color:#111!important}
.kk-day{display:flex;gap:10px;align-items:center;padding:10px;border-radius:14px;margin:6px 0}.kk-day input{width:22px;height:22px}.kk-day .d{font-weight:800;min-width:74px}
.kk-lv{border-radius:16px;padding:12px;margin:10px 0}.kk-lv.lock{opacity:.45}.kk-lv h3{margin:0 0 6px;font-size:17px}.kk-bar{height:8px;border-radius:9px;overflow:hidden;margin:6px 0}.kk-bar i{display:block;height:100%}
.kk-q .o{display:block;width:100%;text-align:left;margin:6px 0;border-radius:12px;padding:10px 12px;font:600 15px system-ui,sans-serif;cursor:pointer;border:2px solid transparent}.kk-q .o.ok{border-color:#22c55e!important}.kk-q .o.no{border-color:#f43f5e!important;opacity:.8}
.kk-ex{border-radius:12px;padding:10px 12px;margin-top:8px;font-size:14.5px}.kk-ex.ok{border-left:5px solid #22c55e}.kk-ex.no{border-left:5px solid #f43f5e}.kk-oth summary{cursor:pointer;font-weight:800;margin-top:8px}
.kk-dots i{display:inline-block;width:8px;height:8px;border-radius:50%;margin:0 2px;animation:kkb 1s infinite}.kk-dots i:nth-child(2){animation-delay:.15s}.kk-dots i:nth-child(3){animation-delay:.3s}@keyframes kkb{50%{transform:translateY(-5px);opacity:.4}}
.kk-rate{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:99990;max-width:340px;width:calc(100% - 28px);padding:12px 14px;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.4);font:15px Nunito,system-ui,sans-serif;display:flex;flex-direction:column;gap:4px;background:#1e1b2e;color:#fff}.kk-rate.in{position:static;transform:none;margin:14px auto 0;box-shadow:none;background:rgba(124,58,237,.12);color:inherit;width:auto}.kk-note{border-radius:12px;border:1.5px solid #c4b5fd;padding:9px;font:15px system-ui,sans-serif;background:#fff;color:#111;margin-top:6px}.kk-fab{position:fixed;right:14px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9980;border:0;border-radius:999px;min-height:54px;padding:0 18px;font:900 16px Nunito,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35)}
/* manga */.kk-skin-manga .kk-in{background:#fffdf7;color:#111;border:3px solid #111;background-image:radial-gradient(rgba(0,0,0,.07) 1px,transparent 1.2px);background-size:8px 8px}.kk-skin-manga h2,.kk-skin-manga h3,.kk-skin-manga .kk-tile b{font-family:Bangers,Impact,sans-serif;letter-spacing:1px;font-weight:400}.kk-skin-manga h2{font-size:28px}.kk-skin-manga .kk-in h2,.kk-skin-manga .kk-in h3,.kk-skin-manga .kk-in b,.kk-skin-manga .kk-in p{color:#111}.kk-skin-sparkle .kk-in h2,.kk-skin-sparkle .kk-in h3,.kk-skin-sparkle .kk-in b,.kk-skin-sparkle .kk-in p{color:#fff}.kk-in .kk-mu{color:inherit}
.kk-skin-manga .kk-b{background:#111;color:#fff;box-shadow:3px 3px 0 #e11d48}.kk-skin-manga .kk-b.alt{background:#fff;color:#111;border:2px solid #111;box-shadow:3px 3px 0 #111}.kk-skin-manga .kk-x{background:#111;color:#fff}.kk-skin-manga .kk-tile{background:#fff;border:3px solid #111;box-shadow:5px 5px 0 #111}.kk-skin-manga .kk-tile:active{transform:translate(2px,2px);box-shadow:3px 3px 0 #111}
.kk-skin-manga textarea,.kk-skin-manga input[type=text],.kk-skin-manga input[type=date]{border:2px solid #111;background:#fff;color:#111}.kk-skin-manga .kk-m.c{background:#fff;border:2.5px solid #111}.kk-skin-manga .kk-m.me{background:#111;color:#fff}.kk-skin-manga .kk-m.win{background:#fde047}
.kk-skin-manga .kk-chip{color:#111}.kk-skin-manga .kk-chip.on{background:#fde047}.kk-skin-manga .kk-day{background:#fff;border:2px solid #111}.kk-skin-manga .kk-lv{background:#fff;border:3px solid #111;box-shadow:4px 4px 0 #111}.kk-skin-manga .kk-bar{background:#e5e7eb;border:1.5px solid #111}.kk-skin-manga .kk-bar i{background:#e11d48}
.kk-fab{min-width:52px;height:52px;padding:0 13px!important;border-radius:26px!important;font-size:20px!important}.kk-fab .kk-fl{display:none}@media (hover:hover){.kk-fab:hover .kk-fl,.kk-fab:focus-visible .kk-fl{display:inline}}
.kk-skin-manga .kk-q .o{background:#fff;border:2px solid #111;color:#111}.kk-skin-manga .kk-ex{background:#fff;border:2px solid #111}.kk-skin-manga .kk-dots i{background:#111}.kk-fab.kk-skin-manga{background:#111;color:#fff;border:3px solid #fff;font-family:Bangers,Impact,sans-serif;letter-spacing:1px;font-weight:400;font-size:20px;box-shadow:4px 4px 0 #e11d48}
/* clean: the teen look */.kk-skin-clean h1,.kk-skin-clean h2,.kk-skin-clean h3,.kk-skin-clean h4{text-transform:none!important;letter-spacing:-.01em!important;color:#17171c!important}.kk-skin-clean .kk-in{background:#fff;color:#17171d;border:0}.kk-skin-clean .kk-in,.kk-skin-clean .kk-b,.kk-skin-clean .kk-chip,.kk-skin-clean .kk-q .o{font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif}.kk-skin-clean .kk-b{background:var(--ac,#3d4bd8);color:#fff}.kk-skin-clean .kk-b.alt,.kk-skin-clean .kk-x{background:#eeeef3;color:#17171d}.kk-skin-clean .kk-tile{background:#fff;color:#17171d;border:1px solid #e3e3ea}.kk-skin-clean .kk-tile i{display:none}.kk-skin-clean textarea,.kk-skin-clean input{background:#fff;color:#17171d;border:1px solid #cfcfd9}.kk-skin-clean .kk-m.c{background:#f2f2f6;color:#17171d}.kk-skin-clean .kk-m.me{background:var(--ac,#3d4bd8);color:#fff}.kk-skin-clean .kk-m.win{background:#dff3e5;color:#17171d}.kk-skin-clean .kk-chip{color:#3a3a44}.kk-skin-clean .kk-chip.on{background:#17171d;color:#fff!important}.kk-skin-clean .kk-day,.kk-skin-clean .kk-lv,.kk-skin-clean .kk-q .o,.kk-skin-clean .kk-ex{background:#f4f4f7;color:#17171d}.kk-skin-clean .kk-bar{background:#e3e3ea}.kk-skin-clean .kk-bar i{background:var(--ac,#3d4bd8)}.kk-skin-clean .kk-dots i{background:#5d5d68}.kk-fab.kk-skin-clean{background:var(--ac,#3d4bd8);color:#fff}
/* sparkle */.kk-skin-sparkle .kk-in{background:radial-gradient(circle at 20% 0,#5b2378,#22102f 60%);color:#fff;border:1px solid rgba(255,170,220,.35)}.kk-skin-sparkle h2,.kk-skin-sparkle h3{font-family:Fredoka,Nunito,sans-serif}.kk-skin-sparkle .kk-b{background:linear-gradient(135deg,#ff5fa2,#b98cff);color:#fff}.kk-skin-sparkle .kk-b.alt,.kk-skin-sparkle .kk-x{background:rgba(255,255,255,.12);color:#fff}
.kk-skin-sparkle .kk-tile{background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,170,220,.3)}.kk-skin-sparkle textarea,.kk-skin-sparkle input{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,170,220,.35)}.kk-skin-sparkle .kk-m.c{background:rgba(255,255,255,.1)}.kk-skin-sparkle .kk-m.me{background:linear-gradient(135deg,#ff5fa2,#b98cff)}.kk-skin-sparkle .kk-m.win{background:#3ddc97;color:#102}
.kk-skin-sparkle .kk-chip{color:#ffb3d9}.kk-skin-sparkle .kk-chip.on{background:#ffb3d9}.kk-skin-sparkle .kk-day,.kk-skin-sparkle .kk-lv,.kk-skin-sparkle .kk-q .o,.kk-skin-sparkle .kk-ex{background:rgba(255,255,255,.08);color:#fff}.kk-skin-sparkle .kk-bar{background:rgba(255,255,255,.15)}.kk-skin-sparkle .kk-bar i{background:linear-gradient(90deg,#ff5fa2,#b98cff)}.kk-skin-sparkle .kk-dots i{background:#ffb3d9}.kk-fab.kk-skin-sparkle{background:linear-gradient(135deg,#ff5fa2,#b98cff);color:#fff}`;
    document.head.append(s);
  }
  function sheet(title, body) {
    css(); close(); ov = document.createElement('div'); ov.className = 'kk-ov kk-skin-' + O.skin;
    ov.innerHTML = `<div class="kk-in" role="dialog" aria-label="${esc(title)}"><div class="kk-top"><h2>${esc(title)}</h2><button class="kk-x" aria-label="Close">✕</button></div><div class="kk-body"></div></div>`;
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.kk-x')) close(); });
    document.body.append(ov); const b = ov.querySelector('.kk-body'); if (typeof body === 'string') b.innerHTML = body; else if (body) b.append(body); return b;
  }
  function close() { if (ov) { ov.remove(); ov = null; } try { window.CX && CX.hush ? CX.hush() : speechSynthesis.cancel(); } catch (e) {} }
  const lesson = id => { if (!window.CX) return; close(); CX.open(id); };
  const allTopics = () => O.ladder.flatMap(L => L.t);
  const titleOf = id => (allTopics().find(x => x[0] === id) || [id, id.replace(/^(g9|eng)-/, '').replace(/-/g, ' ')])[1];
  const pick = t => (window.NOLINKS && NOLINKS.pick(t)) || null;

  /* ---------- hub ---------- */
  function hub() {
    const b = sheet(O.name ? `${O.name}'s power-ups` : 'Power-ups');
    const T = [['🧠', 'Homework & Test Coach', 'Snap or type a problem. I hint, you solve. Never the answer.', coach], ['🗓️', 'Test prep', 'Pick the test date and topics. Get a day-by-day plan and a mock test.', prep], ['🏆', 'Level path', 'Five levels, each one harder. Unlock the next by finishing lessons.', path]];
    T.concat(MORE).forEach(([i, t, d, f]) => { const x = document.createElement('button'); x.className = 'kk-tile'; x.innerHTML = `<i>${i}</i><span><b>${t}</b><span class="kk-mu">${d}</span></span>`; x.onclick = () => { track(t); f(); }; b.append(x); });
    b.insertAdjacentHTML('beforeend', '<p class="kk-mu" style="font-size:12px;text-align:center">🔒 Dad sees how much you practise and your scores, never what you ask the coach or mentor.</p>');
  }

  /* ---------- coach ---------- */
  let S = null;
  function coach(seed) {
    S = LS.get('kk.coach.' + O.app, null); if (seed || !S || S.done) S = { prob: seed && seed.prob || '', log: [], g: 0, file: null, fname: '' };
    if (seed && seed.file) { S.file = seed.file; S.fname = seed.fname || 'photo'; }
    if (!S.log.length && !S.prob && !S.file) return coachStart(); return coachChat();
  }
  function coachStart() {
    const b = sheet('🧠 Homework & Test Coach');
    b.innerHTML = `<p class="kk-mu">I'll never give you the answer. I check every step and tell you WHY it works or what slipped.</p>
      <textarea rows="3" placeholder="Type the problem, e.g. Solve 3x + 7 = 22, or Find dy/dx of (3x^2+1)^4"></textarea>
      <div class="kk-row"><label class="kk-b alt" style="display:inline-flex;align-items:center">📷 Photo / PDF<input type="file" accept="image/*,application/pdf" hidden></label><span class="kk-mu kk-fn" style="align-self:center"></span></div>
      <div class="kk-row"><button class="kk-b kk-go">Start ▶</button></div>`;
    const inp = b.querySelector('input[type=file]'), fn = b.querySelector('.kk-fn'); let F = null, nm = '';
    inp.onchange = async () => { const f = inp.files[0]; if (!f) return; fn.textContent = 'Reading…'; F = await fileOf(f, f.type); nm = f.name; fn.textContent = F ? '✓ ' + f.name : "That file is too big. Try a photo."; };
    b.querySelector('.kk-go').onclick = () => { const p = b.querySelector('textarea').value.trim(); if (!p && !F) return b.querySelector('textarea').focus(); S = { prob: p.slice(0, 600), log: [], g: 0, file: F, fname: nm }; coachChat(true); };
  }
  function save() { LS.set('kk.coach.' + O.app, Object.assign({}, S, { file: null, log: S.log.slice(-40) })); }
  function paint(b) {
    const L = b.querySelector('.kk-log'); L.innerHTML = S.log.map(m => `<div class="kk-m ${m.w === 'me' ? 'me' : 'c'} ${m.win ? 'win' : ''}">${esc(m.t)}</div>`).join('') + (S.busy ? '<div class="kk-m c"><span class="kk-dots"><i></i><i></i><i></i></span></div>' : '');
    const id = pick(S.prob + ' ' + S.log.map(m => m.t).join(' ')); const lb = b.querySelector('.kk-les'); lb.hidden = !id; if (id) lb.textContent = '🎬 Lesson: ' + titleOf(id);
    try { L.lastElementChild && L.lastElementChild.scrollIntoView({ block: 'nearest' }); } catch (e) {}
  }
  async function turn(b, mode, msg) {
    if (msg) S.log.push({ w: 'me', t: msg });
    if (msg && HURT.test(msg)) { S.log.push({ w: 'c', t: 'You matter, and you do not have to handle this alone. Please talk to Dad or Mom right now. You can also call or text 988 any time, day or night.' }); save(); return paint(b); }
    if (msg && window.MW && MW.check) { const w = MW.check(msg); if (w === 'hurt') { S.log.push({ w: 'c', t: 'You matter, and you do not have to handle this alone. Please talk to Dad or Mom right now. You can also call or text 988 any time, day or night.' }); save(); return paint(b); } if (w === 'bad') { S.log.push({ w: 'c', t: "That one is a talk with Dad or Mom, so I can't help with it here. Let's get back to the homework." }); save(); return paint(b); } }
    S.busy = true; paint(b);
    const r = await ask({ prob: S.prob, file: S.file, hist: S.log.slice(-14, msg ? -1 : undefined).map(m => ({ w: m.w, t: m.t })), msg: msg || (mode === 'start' ? 'Help me start this problem.' : ''), mode });
    S.busy = false;
    let say, won = false;
    if (r) { say = r.say; won = r.solved; if (r.problem && !S.prob) S.prob = r.problem.slice(0, 600); }
    else if (mode === 'start') { say = S.file && !S.prob ? 'Got your photo! Type the exact problem you want to start with, so I can check every step with you.' : `Let's crack it together: "${S.prob}". ` + (eqOf(S.prob) ? 'What is being done to x here, and which part would you undo FIRST? Type your first step (like 3x = 15).' : GEN[0]); }
    else if (mode === 'hint') say = eqOf(S.prob) ? 'Small hint: what is being done to x? Undo the + or − first, then the × or ÷, and do it to BOTH sides.' : GEN[Math.min((S.g || 0) + 1, GEN.length - 1)];
    else if (mode === 'bighint') say = bigLocal(S);
    else { const x = localReply(S, msg); say = x.say; won = !!x.solved; }
    S.log.push({ w: 'c', t: say, win: won }); if (won) { S.done = true; try { navigator.vibrate && navigator.vibrate([30, 40, 30]); } catch (e) {} }
    save(); paint(b);
  }
  function coachChat(fresh) {
    const b = sheet('🧠 Coach');
    b.innerHTML = `<div class="kk-mu">${S.fname ? '📎 ' + esc(S.fname) + ' · ' : ''}${esc(S.prob || '')}</div><div class="kk-log"></div>
      <div class="kk-row"><button class="kk-b alt" data-k="hint">💡 Hint</button><button class="kk-b alt" data-k="bighint">🧩 Show an example</button><button class="kk-b alt kk-les" hidden></button></div>
      <div class="kk-row" style="flex-wrap:nowrap"><input type="text" placeholder="Type your step or answer…" style="flex:1;margin:0"><button class="kk-b kk-mic" aria-label="Speak">🎤</button><button class="kk-b kk-send">Send</button></div>
      <div class="kk-row"><button class="kk-b alt" data-k="dad">📤 Send to Dad</button><button class="kk-b alt" data-k="new">＋ New problem</button></div>`;
    const inp = b.querySelector('input[type=text]'), send = () => { const v = inp.value.trim(); if (!v || S.busy) return; inp.value = ''; turn(b, 'reply', v.slice(0, 600)); };
    b.querySelector('.kk-send').onclick = send; inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
    b.querySelector('.kk-mic').onclick = () => { const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return inp.focus(); const r = new R(); r.lang = 'en-US'; r.onresult = e => { inp.value = e.results[0][0].transcript; }; r.start(); };
    b.addEventListener('click', async e => { const k = e.target.closest('[data-k]'); if (!k || S.busy) return;
      if (k.dataset.k === 'hint' || k.dataset.k === 'bighint') turn(b, k.dataset.k);
      if (k.dataset.k === 'new') { S.done = true; save(); coachStart(); }
      if (k.dataset.k === 'dad') { const t = `${O.name || 'I'} could use help with: ${S.prob || 'a homework problem'}\n\nWhat I tried:\n` + S.log.filter(m => m.w === 'me').map(m => '• ' + m.t).join('\n'); try { if (navigator.share) return await navigator.share({ text: t }); } catch (x) { return; } try { await navigator.clipboard.writeText(t); k.textContent = 'Copied ✓ paste to Dad'; } catch (x) {} } });
    b.querySelector('.kk-les').onclick = () => { const id = pick(S.prob + ' ' + S.log.map(m => m.t).join(' ')); if (id) lesson(id); };
    paint(b); if (fresh || !S.log.length) turn(b, 'start');
  }

  /* ---------- my classes: asked once, grade moves up by itself every August, then she updates her classes ---------- */
  const SY = () => { const d = new Date(); return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; };
  const GRADES = [[9, '9th'], [10, '10th'], [11, '11th'], [12, '12th'], [13, 'College']];
  const COMMON = { 9: ['Algebra 1', 'Geometry', 'Biology', 'English I', 'World Geography', 'Spanish I', 'Computer Science', 'Health'], 10: ['Geometry', 'Algebra 2', 'Chemistry', 'English II', 'World History', 'Spanish II', 'AP Human Geography'], 11: ['Algebra 2', 'Precalculus', 'Physics', 'Chemistry', 'English III', 'US History', 'AP Biology', 'AP Computer Science'], 12: ['AP Calculus', 'AP Physics', 'Statistics', 'English IV', 'Government', 'Economics', 'Dual credit'], 13: ['Calculus 1', 'Physics 1', 'Chemistry 1', 'Intro to Engineering', 'Writing', 'Programming'] };
  function classes() { const C = LS.get('kk.classes.' + O.app, null); if (!C) return null; const up = SY() - C.sy; if (up > 0) { C.grade = Math.min(13, C.grade + up); C.sy = SY(); C.stale = 1; LS.set('kk.classes.' + O.app, C); } return C; }
  function myClasses(then) {
    const C0 = classes() || { grade: O.grade || 9, sy: SY(), subs: [] }, C = { grade: C0.grade, sy: SY(), subs: C0.subs.slice() }, b = sheet('📚 My classes');
    const draw = () => {
      b.innerHTML = `<p class="kk-mu">${C0.stale ? '🎉 New school year! Check your grade and update your classes. ' : ''}Pick your grade and your classes. Test prep follows them.</p><p><b>Grade</b></p><div class="kk-row kk-g"></div><p><b>Your classes</b> <span class="kk-mu">(tap to add or remove)</span></p><div class="kk-row kk-s"></div>
        <div class="kk-row"><input type="text" class="kk-add" placeholder="Another class, e.g. AP Psychology" style="flex:1;min-width:170px;margin:0"><button class="kk-b alt kk-plus">Add</button></div><div class="kk-row"><button class="kk-b kk-ok">Save my classes</button></div>`;
      GRADES.forEach(([g, t]) => { const c = document.createElement('button'); c.className = 'kk-chip' + (C.grade === g ? ' on' : ''); c.textContent = t; c.onclick = () => { C.grade = g; draw(); }; b.querySelector('.kk-g').append(c); });
      [...new Set(C.subs.concat(COMMON[C.grade] || []))].forEach(s => { const on = C.subs.includes(s), c = document.createElement('button'); c.className = 'kk-chip' + (on ? ' on' : ''); c.textContent = (on ? '✓ ' : '+ ') + s; c.onclick = () => { C.subs = on ? C.subs.filter(x => x !== s) : C.subs.concat(s); draw(); }; b.querySelector('.kk-s').append(c); });
      const add = () => { const v = b.querySelector('.kk-add').value.replace(/[<>]/g, '').trim().slice(0, 40); if (v && !C.subs.includes(v)) C.subs.push(v); draw(); };
      b.querySelector('.kk-plus').onclick = add; b.querySelector('.kk-add').onkeydown = e => { if (e.key === 'Enter') add(); };
      b.querySelector('.kk-ok').onclick = () => { if (!C.subs.length) return void b.querySelector('.kk-s').animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 300); LS.set('kk.classes.' + O.app, C); (then || hub)(); };
    }; draw();
  }

  /* ---------- test prep + mock test: any class; she types the topics; key ideas + questions are made once and kept on the phone ---------- */
  const isMath = s => /alg|geom|calc|math|stat|trig|precal/i.test(s);
  function prep() {
    const P = LS.get('kk.prep.' + O.app, null);
    if (P && P.v === 2 && P.date && days(P.date) >= 0) return plan(P);
    const C = classes(); if (!C || C.stale) return myClasses(prep);
    const b = sheet('🗓️ Test prep'), sel = new Set(); let sub = C.subs[0];
    b.innerHTML = `<p class="kk-mu">Tell me about the test. I'll make a plan for every day until then: a lesson with pictures and voice for each topic, quick checks, and a mock test at the end.</p>
      <p style="margin:8px 0 4px"><b>Which class?</b> <button class="kk-chip kk-ed">✏️ My classes</button></p><div class="kk-row kk-c" style="margin-top:0"></div>
      <input type="text" class="kk-n" placeholder="Test name, e.g. Unit 4 test"><input type="date" class="kk-d" value="${today()}" min="${today()}">
      <p style="margin:10px 0 4px"><b>What's on it?</b> <span class="kk-mu">Type the topics from your study guide, separated by commas</span></p><textarea class="kk-t" rows="3" placeholder="e.g. cell organelles, mitosis, photosynthesis"></textarea>
      <div class="kk-ls"></div><div class="kk-row"><button class="kk-b kk-mk">Make my plan ▶</button></div><div class="kk-msg"></div>`;
    b.querySelector('.kk-ed').onclick = () => myClasses(prep);
    const drawC = () => { const r = b.querySelector('.kk-c'); r.innerHTML = ''; C.subs.forEach(s => { const c = document.createElement('button'); c.className = 'kk-chip' + (s === sub ? ' on' : ''); c.textContent = s; c.onclick = () => { sub = s; drawC(); }; r.append(c); });
      const L = b.querySelector('.kk-ls'); L.innerHTML = ''; sel.clear();
      if (isMath(sub) && allTopics().length) { L.innerHTML = '<p style="margin:10px 0 4px"><b>Matching lessons</b> <span class="kk-mu">(optional, tap any)</span></p>'; allTopics().forEach(([id, t]) => { const c = document.createElement('button'); c.className = 'kk-chip'; c.textContent = t; c.onclick = () => { sel.has(id) ? sel.delete(id) : sel.add(id); c.classList.toggle('on'); }; L.append(c); }); } };
    drawC();
    b.querySelector('.kk-mk').onclick = () => {
      const d = b.querySelector('.kk-d').value, tops = b.querySelector('.kk-t').value.split(/[\n,;]+/).map(s => s.replace(/[<>]/g, '').trim().slice(0, 60)).filter(Boolean).slice(0, 8);
      if (!tops.length && !sel.size) { b.querySelector('.kk-msg').innerHTML = '<div class="kk-ex no">Type at least one topic (or tap a lesson).</div>'; return; }
      const units = tops.map(t => ({ t })).concat([...sel].map(id => ({ t: titleOf(id), id }))), n = Math.max(1, Math.min(10, days(d) + 1)), dl = [];
      for (let i = 0; i < n; i++) { const dt = new Date(today() + 'T12:00'); dt.setDate(dt.getDate() + i); dl.push({ d: dt.toISOString().slice(0, 10), k: i === n - 1 ? 'mock' : 'mix', u: [] }); }
      if (n > 1) units.forEach((u, i) => { const x = dl[i % (n - 1)]; x.k = 'learn'; x.u.push(i); });
      const P2 = { v: 2, sub, grade: C.grade, name: b.querySelector('.kk-n').value.replace(/[<>]/g, '').trim().slice(0, 80) || sub + ' test', date: d, units, days: dl, done: {}, qs: {} };
      LS.set('kk.prep.' + O.app, P2); plan(P2); };
  }
  function plan(P) {
    const b = sheet('🗓️ ' + P.name), dn = days(P.date), U = P.units, all = U.map((u, j) => j);
    b.innerHTML = `<p><b>${dn === 0 ? 'Test is TODAY. You got this. 💪' : dn === 1 ? 'Test is tomorrow.' : `Test in ${dn} days.`}</b> <span class="kk-mu">${esc(P.sub)} · tick each day when it's done.</span></p><div class="kk-days"></div>
      <div class="kk-row"><button class="kk-b kk-mt">⏱️ Mock test now</button><button class="kk-b alt kk-co">🧠 Coach</button><button class="kk-b alt kk-rs">Plan a different test</button></div>`;
    P.days.forEach((x, i) => { const r = document.createElement('div'); r.className = 'kk-day';
      const lab = x.k === 'mock' ? '⏱️ Mock test: everything' : x.k === 'mix' ? '🔁 Mixed practice: all topics' : '🎬 Watch & listen + quick check: ' + x.u.map(j => U[j].t).join(', ');
      r.innerHTML = `<input type="checkbox" ${P.done[i] ? 'checked' : ''} aria-label="Done"><span class="d">${x.d === today() ? 'Today' : new Date(x.d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span><span style="flex:1">${esc(lab)}</span><button class="kk-b alt" style="min-height:40px">Go</button>`;
      r.querySelector('input').onchange = e => { P.done[i] = e.target.checked; LS.set('kk.prep.' + O.app, P); };
      r.querySelector('button').onclick = () => x.k === 'learn' ? learn(P, x.u) : test(P, all, x.k === 'mock' ? 10 : 6, x.k === 'mock' ? 600 : 0);
      b.querySelector('.kk-days').append(r); });
    b.querySelector('.kk-mt').onclick = () => test(P, all, 10, 600); b.querySelector('.kk-co').onclick = () => coach(); b.querySelector('.kk-rs').onclick = () => { LS.set('kk.prep.' + O.app, null); prep(); };
  }
  async function topicPack(sub, grade, topic, test) {
    const K = 'kk.tp.' + O.app, M = LS.get(K, {}), k = (sub + '|' + topic).toLowerCase();
    if (M[k] && M[k].lesson) return M[k];
    const r = await call('lesson', { grade, subject: sub, topic, test: test || '' }, 280000), x = r && r.ok;
    if (!x || !x.lesson || !x.qs) return null;
    M[k] = { lesson: x.lesson, qs: x.qs, at: today() }; const ks = Object.keys(M); if (ks.length > 40) ks.sort((a, b) => (M[a].at > M[b].at ? 1 : -1)).slice(0, ks.length - 40).forEach(z => delete M[z]);
    LS.set(K, M); return M[k];
  }
  async function playTopic(sub, grade, topic, test, done) {
    const b = sheet('🎬 ' + topic); b.innerHTML = '<p class="kk-mu">Making your lesson… <span class="kk-dots"><i></i><i></i><i></i></span><br>The first time takes 1 to 2 minutes. After that it opens instantly.</p>';
    const x = await topicPack(sub, grade, topic, test);
    if (!b.isConnected) return;
    if (!x) { b.innerHTML = '<div class="kk-ex no">Couldn\'t make this lesson right now. Try again in a few minutes.</div>'; return; }
    close(); if (window.CX) CX.open(x.lesson, done);
  }
  const pack = (P, j) => P.units[j].id ? Promise.resolve(null) : topicPack(P.sub, P.grade, P.units[j].t, P.name);
  function learn(P, us) {
    if (us.length === 1) { const u = P.units[us[0]]; return u.id ? lesson(u.id) : playTopic(P.sub, P.grade, u.t, P.name); }
    const b = sheet('🎬 Today\'s lessons'); b.innerHTML = '<p class="kk-mu">Each one plays with pictures and voice. Tap ✋ Ask any time to stop and ask a question.</p>';
    us.forEach(j => { const u = P.units[j], x = document.createElement('button'); x.className = 'kk-tile'; x.innerHTML = `<i>🎬</i><span><b>${esc(u.t)}</b><span class="kk-mu">Watch & listen, then a quick check</span></span>`; x.onclick = () => u.id ? lesson(u.id) : playTopic(P.sub, P.grade, u.t, P.name); b.append(x); });
  }
  async function test(P, us, n, secs) {
    const b = sheet(secs ? '⏱️ Mock test' : '🔁 Practice'); b.innerHTML = '<p class="kk-mu">Getting questions… <span class="kk-dots"><i></i><i></i><i></i></span></p>';
    const ids = us.map(j => P.units[j]).filter(u => u.id).map(u => u.id), extra = [];
    for (const j of us) if (!P.units[j].id) { const x = await pack(P, j); if (x) x.qs.forEach(q => extra.push({ q, label: P.units[j].t })); }
    if (b.isConnected) mock(ids, n, secs, extra);
  }

  async function mock(ids, n, secs, extra) {
    extra = extra || [];
    const b = sheet(secs ? '⏱️ Mock test' : '🔁 Practice'); b.innerHTML = '<p class="kk-mu">Loading questions…</p>';
    const sets = await Promise.all(ids.map(id => fetch(CXB + id + '.json', { cache: 'no-cache' }).then(r => r.json()).then(c => (c.quiz || []).map(q => ({ q, id }))).catch(() => [])));
    const Q = sets.flat().concat(extra.map(e => ({ q: e.q, id: '', lab: e.label }))).sort(() => Math.random() - .5).slice(0, n); if (!Q.length) { b.innerHTML = '<p>Could not load the questions. Check the internet and try again.</p>'; return; }
    let i = 0, right = 0, miss = {}; const end = secs ? Date.now() + secs * 1000 : 0; let tm = 0;
    const fin = () => { clearInterval(tm); const pct = Math.round(right / Q.length * 100), weak = Object.keys(miss).filter(k => !k.startsWith('t:')), weakT = Object.keys(miss).filter(k => k.startsWith('t:')).map(k => k.slice(2));
      b.innerHTML = `<div style="text-align:center"><h3 style="font-size:24px">${pct >= 80 ? '🏆 Test-ready!' : pct >= 50 ? '🌟 Getting there!' : '💪 Good practice!'}</h3><p style="font-size:20px"><b>${right} / ${Q.length}</b></p><p class="kk-mu">${weak.length || weakT.length ? 'Watch these once more and they\'re yours:' : 'Every topic locked in. Amazing.'}</p></div><div class="kk-row kk-w" style="justify-content:center"></div><div class="kk-row" style="justify-content:center"><button class="kk-b kk-again">Try again</button></div>`;
      weakT.forEach(t => b.querySelector('.kk-w').insertAdjacentHTML('beforeend', `<span class="kk-chip">🔁 ${esc(t)}</span>`)); weak.forEach(id => { const x = document.createElement('button'); x.className = 'kk-b alt'; x.textContent = '🎬 ' + titleOf(id); x.onclick = () => lesson(id); b.querySelector('.kk-w').append(x); });
      b.querySelector('.kk-again').onclick = () => mock(ids, n, secs, extra); score(extra.length && !ids.length ? (extra[0].label || 'Mock test') : 'Mock test', right, Q.length); rate('Mock test', b); const L = LS.get('kk.scores.' + O.app, []); L.push({ d: today(), pct, ids }); LS.set('kk.scores.' + O.app, L.slice(-30)); };
    const one = () => { if (i >= Q.length || (end && Date.now() > end)) return fin(); const { q, id, lab } = Q[i], W = j => (q[4] && q[4][j]) || '', R = t => String(t).replace(/^Right\.\s*/, '');
      b.innerHTML = `<div class="kk-q"><div class="kk-row" style="justify-content:space-between;margin:0"><span class="kk-mu">Question ${i + 1} of ${Q.length} · ${esc(lab || titleOf(id))}</span><b class="kk-tm"></b></div><p style="font-size:17px;font-weight:800">${esc(q[0])}</p>${q[1].map((o, j) => `<button class="o" data-j="${j}">${esc(o)}</button>`).join('')}<div class="kk-why"></div><div class="kk-row"><button class="kk-b kk-nx" hidden>${i + 1 < Q.length ? 'Next ›' : 'See results'}</button></div></div>`;
      b.querySelectorAll('.o').forEach(btn => btn.onclick = () => { if (b.querySelector('.o:disabled')) return; const j = +btn.dataset.j, ok = j === q[2]; if (ok) right++; else miss[id || 't:' + lab] = 1;
        b.querySelectorAll('.o').forEach(z => z.disabled = true); btn.classList.add(ok ? 'ok' : 'no'); b.querySelectorAll('.o')[q[2]].classList.add('ok');
        const w = b.querySelector('.kk-why'); w.innerHTML = ok ? `<div class="kk-ex ok"><b>✅ Why it's right:</b> ${esc(R(W(j) || q[3]))}</div>` : `<div class="kk-ex no"><b>Why “${esc(q[1][j])}” isn't it:</b> ${esc(W(j) || 'It misses the key idea of this lesson.')}</div><div class="kk-ex ok"><b>The answer is “${esc(q[1][q[2]])}”:</b> ${esc(R(W(q[2]) || q[3]))}</div>`;
        const L = q[1].map((o, k) => k === q[2] || k === j || !W(k) ? '' : `<li><b>${esc(o)}</b>: ${esc(W(k))}</li>`).join(''); if (L) w.insertAdjacentHTML('beforeend', `<details class="kk-oth"><summary>Why the other answers are wrong</summary><ul>${L}</ul></details>`);
        b.querySelector('.kk-nx').hidden = false; });
      b.querySelector('.kk-nx').onclick = () => { i++; one(); };
      if (end) { const tmEl = b.querySelector('.kk-tm'), up = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); if (tmEl.isConnected) tmEl.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!s) fin(); }; clearInterval(tm); up(); tm = setInterval(up, 1000); } };
    one();
  }

  /* ---------- level path ---------- */
  function path() {
    const p = prog(), b = sheet('🏆 Level path'); let open = true;
    O.ladder.forEach((L, i) => { const dn = L.t.filter(x => p[x[0]] && p[x[0]].done).length, unlocked = open; if (dn < Math.min(2, L.t.length)) open = false;
      const d = document.createElement('div'); d.className = 'kk-lv' + (unlocked ? '' : ' lock');
      d.innerHTML = `<h3>${unlocked ? '' : '🔒 '}Level ${i + 1}: ${esc(L.n)}</h3><div class="kk-bar"><i style="width:${Math.round(dn / L.t.length * 100)}%"></i></div><div class="kk-mu">${dn}/${L.t.length} done${unlocked ? '' : ' · finish 2 lessons in the level before to unlock'}</div><div class="kk-row"></div>`;
      L.t.forEach(([id, t]) => { const x = document.createElement('button'); x.className = 'kk-chip' + (p[id] && p[id].done ? ' on' : ''); x.textContent = (p[id] && p[id].done ? '✓ ' : '▶ ') + t; x.disabled = !unlocked; x.onclick = () => lesson(id); d.querySelector('.kk-row').append(x); });
      b.append(d); });
  }

  /* ---------- usage summary + feedback for Dad (Vamshi 12/7) ----------
     Sends ONLY counts: minutes, lessons, questions asked (a number), quiz scores per topic, which tools she opened,
     and the 👍/👎 notes she chooses to send. NEVER what she types to the coach or mentor. She is told this in the app. */
  const UK = () => 'kk.use.' + O.app;
  const U = () => { const u = LS.get(UK(), { days: {}, fb: [], sent: {} }), d = today(); u.days[d] = u.days[d] || { min: 0, les: 0, ask: 0, f: {}, q: {} };
    Object.keys(u.days).sort().slice(0, -3).forEach(k => { delete u.days[k]; delete u.sent[k]; }); return [u, u.days[d]]; };
  const bump = fn => { if (!O.app || (O.app !== 'vibha' && O.app !== 'jeevika')) return; const [u, t] = U(); fn(t, u); LS.set(UK(), u); };
  function track(f) { f = String(f || '').replace(/[^\w &-]/g, '').trim().slice(0, 20); if (f) bump(t => { t.f[f] = (t.f[f] || 0) + 1; }); }
  function score(topic, right, n) { topic = String(topic || 'Practice').slice(0, 50); bump(t => { const q = t.q[topic] || (t.q[topic] = [0, 0]); q[0] += +right || 0; q[1] += +n || 0; }); }
  let busyU = false;
  async function flush() { if (busyU || !navigator.onLine) return; const u = LS.get(UK(), null); if (!u) return; busyU = true;
    try { for (const d of Object.keys(u.days)) { const t = u.days[d], body = { app: O.app, day: d, min: t.min, les: t.les, ask: t.ask, f: t.f, q: Object.entries(t.q).map(([k, v]) => ({ t: k, r: v[0], n: v[1] })), fb: d === today() ? u.fb : [] }, sig = JSON.stringify(body);
        if (u.sent[d] === sig) continue; const r = await call('kstat', body, 30000); if (r && r.ok) { const v = LS.get(UK(), u); v.sent[d] = sig; if (body.fb.length) v.fb = v.fb.filter(x => !body.fb.some(y => y.id === x.id)); LS.set(UK(), v); } else break; } }
    finally { busyU = false; } }
  let lastAct = Date.now(); ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => { if (document.visibilityState === 'visible' && (Date.now() - lastAct < 90000 || document.querySelector('.cx-ov,.cl'))) bump(t => { t.min++; }); }, 60000);
  setInterval(flush, 10 * 60000); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); }); setTimeout(flush, 15000);
  /* 👍 / 👎 card: after a lesson (max 3 a day) or on a results screen. Her note goes to Dad, and the card says so. */
  function rate(what, host) {
    if (!host && document.querySelector('.cl,.cx-ov,.mt')) return; // never over a lesson
    if (!host) { const [u, t] = U(); if ((t.rated || 0) >= 3) return; t.rated = (t.rated || 0) + 1; LS.set(UK(), u); }
    css(); const c = document.createElement('div'); c.className = host ? 'kk-rate in' : 'kk-rate kk-skin-' + O.skin;
    c.innerHTML = `<b>Was this helpful?</b><span class="kk-row" style="margin:6px 0 0"><button class="kk-b alt" data-r="up">👍</button><button class="kk-b alt" data-r="down">👎</button>${host ? '' : '<button class="kk-b alt" data-r="x" aria-label="Close">✕</button>'}</span>`;
    c.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = b.dataset.r; if (r === 'x') return c.remove();
      if (r === 'up' || r === 'down') { c.innerHTML = `<b>${r === 'up' ? 'Nice! 🙌' : 'Thanks for telling me.'}</b><input class="kk-note" maxlength="200" placeholder="${r === 'up' ? 'What did you like? (optional)' : 'What would make it better? (optional)'}"><span class="kk-mu" style="font-size:12px">Dad reads these notes to improve your app.</span><span class="kk-row" style="margin:6px 0 0"><button class="kk-b" data-r="send">Send</button></span>`; c.dataset.v = r; return; }
      if (r === 'send') { const note = (c.querySelector('input') || {}).value || ''; bump((t, u) => { u.fb.push({ id: Date.now().toString(36), d: today(), r: c.dataset.v, w: String(what || '').slice(0, 60), note: note.trim().slice(0, 200) }); u.fb = u.fb.slice(-10); }); c.innerHTML = '<b>Sent 💜</b>'; setTimeout(() => { if (!host) c.remove(); }, 1500); flush(); } });
    (host || document.body).append(c); if (!host) { const w = setInterval(() => { if (!c.isConnected) return clearInterval(w); if (document.querySelector('.cl,.cx-ov,.mt')) { clearInterval(w); c.remove(); } }, 150); } if (!host) { const off = e => { if (c.isConnected && c.contains(e.target)) return; if (!c.dataset.v) c.remove(); if (!c.isConnected) ['pointerdown', 'wheel', 'touchmove'].forEach(n => removeEventListener(n, off, true)); }; ['pointerdown', 'wheel', 'touchmove'].forEach(n => addEventListener(n, off, { passive: true, capture: true })); }
    if (!host) setTimeout(() => { if (c.isConnected && !c.dataset.v) c.remove(); }, 15000); }
  if (window.CX && !CX._kk) { const o = CX.open; CX._kk = 1; CX.open = function (id, cb) { const t = id && typeof id === 'object' ? id.title : id; bump(x => { x.les++; }); track('Lesson');
      return o.call(CX, id, function () { try { cb && cb.apply(this, arguments); } finally { setTimeout(() => rate('Lesson: ' + t), 400); } }); }; }

  function fab(label) { css(); if (document.querySelector('.kk-fab')) return; const f = document.createElement('button'); f.className = 'kk-fab kk-skin-' + O.skin; const lb = (label || '⚡ Power-ups').split(' '); f.setAttribute('aria-label', lb.slice(1).join(' ')); f.innerHTML = '<span>' + lb[0] + '</span><span class="kk-fl"> ' + lb.slice(1).join(' ') + '</span>'; f.onclick = hub; document.body.append(f); }
  window.KK = { init(o) { O = Object.assign(O, o || {}); return KK; }, ask, fileOf, hub, coach, prep, path, mock, fab, close, eqn, addTile(t) { MORE.push(t); return KK; }, track, score, rate, flush, myClasses, classes, topicPack, playTopic, isMath, _: { sheet, esc, LS, today, lesson, close, call, css, O: () => O } };
})();
