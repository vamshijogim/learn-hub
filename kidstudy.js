/* kidstudy.js: the Study room. Every study feature in one place, shared by both kids' apps (load after kidkit.js and kkplus.js).
   Learn any topic, Listen, Look it up, Mentor (checks itself), Question bank, Interview practice, My notes, My library, My progress, Backup, Fix or delete.
   Everything she writes stays on her own device. Only these leave it, and only when she taps: a topic or question to the family server, or search words to Wikipedia through Shield. */
(function () {
  'use strict';
  if (!window.KK || !KK._ || window.KS) return;
  const { sheet, esc, LS, today, lesson, O } = KK._, app = () => O().app, key = k => 'ks.' + k + '.' + app(), V1 = () => app() === 'vibha';
  const g = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const arr = x => Array.isArray(x) ? x : [], st = () => (V1() ? g('state') : g('S')) || {}, saveApp = () => { const f = g('save'); if (typeof f === 'function') f(); };
  const redraw = () => { try { if (V1()) g('render')(); else { const v = g('view'), V = g('V'); (V[v] || V.today)(); } } catch (e) {} };
  const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const say = t => { const f = g('toast'); if (typeof f === 'function') f(t); };
  const speak = (t, end) => { if (window.CX && CX.speak) CX.speak(t, end); else if (end) end(); }, hush = () => { try { CX.hush(); } catch (e) {} };
  const bad = q => window.MW && MW.check ? MW.check(q) : '';
  const HELP = 'You matter, and you don\'t have to handle this alone. Please talk to Dad or Mom right now, or call or text 988 any time.', NOPE = 'That one is a talk with Dad or Mom. Try a school subject or something you\'re curious about.';
  const subs = () => { const C = KK.classes && KK.classes(); return C && C.subs && C.subs.length ? C.subs : V1() ? ['Calculus', 'Physics', 'English', 'Engineering'] : ['Algebra', 'Biology', 'English', 'Geography']; };
  const grade = () => { const C = KK.classes && KK.classes(); return (C && C.grade) || O().grade || 9; };

  /* ---------- small building blocks ---------- */
  function css() { if (document.getElementById('ks-css')) return; const s = document.createElement('style'); s.id = 'ks-css';
    s.textContent = `.ks-in .kk-chip,.ks-in .kk-b{min-height:44px}.ks-in .kk-chip{margin:0}.ks-in textarea,.ks-in input[type=text],.ks-in input[type=search],.ks-in input[type=date]{font-size:16px!important;width:100%;box-sizing:border-box;border-radius:12px;padding:11px 12px;margin:6px 0;min-height:46px}
.ks-in input[type=search]{-webkit-appearance:none;appearance:none}.kk-skin-manga .ks-in input[type=search]{border:2px solid #111;background:#fff;color:#111}.kk-skin-sparkle .ks-in ::placeholder{color:#d3c1e2;opacity:1}.kk-skin-sparkle .ks-in input{color-scheme:dark}.ks-in label.ks-l{display:block;font-weight:800;margin:12px 0 0}
.ks-in h3{margin:18px 0 4px;font-size:18px}.ks-box{border-radius:16px;padding:14px;margin:10px 0;line-height:1.5;overflow-wrap:anywhere}.kk-skin-manga .ks-box{background:#fff;border:2px solid #111}.kk-skin-sparkle .ks-box{background:rgba(255,255,255,.08)}
.ks-box p{margin:6px 0}.ks-box .kk-row{margin:10px 0 0}.ks-sel{outline:3px solid #7c3aed;outline-offset:1px}
.ks-g{display:grid;gap:0 12px}@media(min-width:700px){.kk-ov .kk-in:has(.ks-in){max-width:760px}.ks-g{grid-template-columns:1fr 1fr}}
.ks-big{font-size:21px;line-height:1.45;min-height:120px;display:flex;align-items:center}.ks-r{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.6fr) auto;gap:10px;align-items:center;padding:7px 0;font-size:15px}
.ks-r i{display:block;height:10px;border-radius:9px;overflow:hidden;background:rgba(128,128,128,.28)}.ks-r u{display:block;height:100%;border-radius:9px;background:var(--ac,#7c3aed)}.ks-r b{font-variant-numeric:tabular-nums;font-size:14px;white-space:nowrap}
.ks-d{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:4px;align-items:end;height:74px;margin:10px 0 4px}.ks-d span{display:flex;flex-direction:column;justify-content:flex-end;height:100%;text-align:center;font-size:11px;gap:3px}.ks-d i{display:block;border-radius:5px;background:rgba(128,128,128,.28);height:5px}.ks-d i.on{background:var(--ac,#7c3aed)}
.ks-card{margin:0 0 14px}.ks-card+.card{margin-bottom:12px}.ks-card .ks-t{font-size:19px;font-weight:700;margin:0 0 2px}.ks-card .ks-m{opacity:.75;font-size:14px;margin:0 0 10px}.ks-go{border:0;border-radius:14px;min-height:46px;padding:0 18px;font:700 16px/1 inherit;font-family:inherit;background:var(--ac,#7c3aed);color:#0b0c10;cursor:pointer}
.ks-undo{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99995;background:#111;color:#fff;border:1px solid #555;border-radius:14px;padding:8px 8px 8px 16px;display:flex;gap:12px;align-items:center;font:15px system-ui,sans-serif;max-width:92vw}.ks-undo button{border:0;border-radius:10px;min-height:44px;padding:0 16px;font:700 15px system-ui,sans-serif;background:#fff;color:#111;cursor:pointer}`;
    document.head.append(s); }
  function page(title, html) { css(); const b = sheet(title); b.classList.add('ks-in'); b.innerHTML = html; if (title !== 'Study room') { const k = document.createElement('div'); k.className = 'kk-row'; k.style.marginTop = '18px'; k.innerHTML = '<button class="kk-b alt">‹ Study room</button>'; k.firstChild.onclick = room; b.append(k); } return b; }
  const main = (title, html) => { const b = page(title, '<div class="ks-main"></div>'), m = b.querySelector('.ks-main'); m.innerHTML = html || ''; return m; };
  const $ = (b, q) => b.querySelector(q), on = (b, q, f) => b.querySelectorAll(q).forEach(e => { e.onclick = () => f(e); });
  function tile(i, t, d, f) { const x = document.createElement('button'); x.className = 'kk-tile'; x.innerHTML = `<i aria-hidden="true">${i}</i><span><b>${esc(t)}</b><span class="kk-mu">${esc(d)}</span></span>`; x.onclick = f; return x; }
  function undo(text, back) { document.querySelectorAll('.ks-undo').forEach(x => x.remove()); css(); const d = document.createElement('div'); d.className = 'ks-undo'; d.setAttribute('role', 'status'); d.innerHTML = `<span>${esc(text)}</span><button>Undo</button>`; d.lastChild.onclick = () => { d.remove(); back(); }; document.body.append(d); setTimeout(() => d.remove(), 8000); }

  /* ---------- notes ---------- */
  const N = () => arr(LS.get(key('notes'), [])).filter(n => n && typeof n.x === 'string'), NS = a => LS.set(key('notes'), a.slice(0, 200));
  const addNote = (t, x) => { const a = N(); a.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: String(t || '').slice(0, 80), x: String(x || '').slice(0, 4000), d: today() }); NS(a); say('Saved in My notes'); };
  function notes(q) {
    const m = main('My notes', `<p class="kk-mu">Write it in your own words. That is how it sticks. Notes stay on this device.</p><input type="text" class="n-t" maxlength="80" aria-label="Title" placeholder="Title, e.g. Cell parts"><textarea class="n-x" rows="4" aria-label="Note" placeholder="Your note"></textarea><div class="kk-row"><button class="kk-b n-s">Save note</button></div><input type="search" class="n-q" aria-label="Search my notes" placeholder="Search my notes"><div class="n-l"></div>`);
    let ed = null;
    const list = () => { const f = $(m, '.n-q').value.toLowerCase(), A = N().filter(n => (n.t + ' ' + n.x).toLowerCase().includes(f));
      $(m, '.n-l').innerHTML = A.length ? A.slice(0, 60).map(n => `<div class="ks-box"><b>${esc(n.t || 'Note')}</b> <span class="kk-mu">${esc(nice(n.d))}</span><p style="white-space:pre-wrap">${esc(n.x)}</p><div class="kk-row"><button class="kk-b alt" data-e="${esc(n.id)}">Edit</button><button class="kk-b alt" data-d="${esc(n.id)}">Delete</button></div></div>`).join('') : `<p class="kk-mu">${f ? 'No note has that word.' : 'No notes yet.'}</p>`;
      on(m, '[data-e]', e => { const n = N().find(x => x.id === e.dataset.e); if (!n) return; ed = n.id; $(m, '.n-t').value = n.t; $(m, '.n-x').value = n.x; $(m, '.n-s').textContent = 'Save changes'; $(m, '.n-t').focus(); });
      on(m, '[data-d]', e => { const old = N(); NS(old.filter(x => x.id !== e.dataset.d)); if (ed === e.dataset.d) { ed = null; $(m, '.n-s').textContent = 'Save note'; } list(); undo('Note deleted', () => { NS(old); if (m.isConnected) list(); }); }); };
    $(m, '.n-q').value = q || ''; $(m, '.n-q').oninput = list;
    $(m, '.n-s').onclick = () => { const t = $(m, '.n-t').value.trim(), x = $(m, '.n-x').value.trim(); if (!x) return $(m, '.n-x').focus(); if (ed) { NS(N().map(n => n.id === ed ? Object.assign(n, { t, x: x.slice(0, 4000) }) : n)); ed = null; $(m, '.n-s').textContent = 'Save note'; } else addNote(t, x); $(m, '.n-t').value = $(m, '.n-x').value = ''; list(); };
    list();
  }

  /* ---------- lessons: made for her, and the built-in ones ---------- */
  const packs = () => Object.entries(LS.get('kk.tp.' + app(), {}) || {}).filter(([, v]) => v && v.lesson && arr(v.lesson.steps).length).map(([k, v]) => ({ k, sub: v.lesson.subj || k.split('|')[0], t: v.lesson.title, l: v.lesson, qs: arr(v.qs), at: v.at || '' })).sort((a, b) => b.at.localeCompare(a.at));
  const ladder = () => { const L = arr(O().ladder).length ? O().ladder : arr(g('LADDER')); return L.map(x => ({ n: x.n, t: arr(x.t) })); };
  const built = () => ladder().flatMap(L => L.t.map(([id, t]) => ({ id, t })));
  const fetchC = id => fetch('/learn-hub/concepts/' + encodeURIComponent(id) + '.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); });
  function learn(seed) {
    let sub = subs()[0];
    const m = main('Learn any topic', `<p class="kk-mu">Type a topic from any class. You get a short lesson with moving pictures, a voice, and a quiz. It is saved in My library.</p><label class="ks-l">Class</label><div class="kk-row l-c"></div><label class="ks-l" for="lT">Topic</label><input type="text" id="lT" maxlength="60" placeholder="${V1() ? 'e.g. torque' : 'e.g. how the heart pumps blood'}"><div class="kk-row"><button class="kk-b l-g">Make my lesson</button></div><div class="l-m"></div>`), T = $(m, '#lT');
    T.value = seed || ''; const chips = () => { $(m, '.l-c').innerHTML = subs().map(s => `<button class="kk-chip${s === sub ? ' on' : ''}" aria-pressed="${s === sub}">${esc(s)}</button>`).join(''); m.querySelectorAll('.l-c button').forEach((b, i) => b.onclick = () => { sub = subs()[i]; chips(); }); }; chips();
    const make = t => KK.playTopic(sub, grade(), t, '', () => {});
    const run = () => { const t = T.value.replace(/[<>]/g, '').trim(), c = bad(t), M = $(m, '.l-m'); if (!t) return T.focus(); if (c) { M.innerHTML = `<div class="ks-box">${c === 'hurt' ? HELP : NOPE}</div>`; return; }
      const id = window.NOLINKS && NOLINKS.pick(t); if (id) { M.innerHTML = '<div class="ks-box"><b>There is already a lesson close to this.</b><div class="kk-row"><button class="kk-b l-a">Open it now</button><button class="kk-b alt l-b">Make a new one</button></div></div>'; $(M, '.l-a').onclick = () => lesson(id); $(M, '.l-b').onclick = () => make(t); return; }
      make(t); };
    $(m, '.l-g').onclick = run; T.onkeydown = e => { if (e.key === 'Enter') run(); };
  }
  function library() {
    const P = packs(), m = main('My library', `<h3>Lessons made for you</h3><div class="b-p"></div><h3>Built-in lessons</h3><div class="b-b"></div>`), done = LS.get('cx.v1', {}) || {};
    $(m, '.b-p').innerHTML = P.length ? P.map((p, i) => `<div class="ks-box"><b>${esc(p.t)}</b> <span class="kk-mu">${esc(p.sub)}</span><div class="kk-row"><button class="kk-b" data-o="${i}">Open</button><button class="kk-b alt" data-s="${i}">Step sheet</button></div></div>`).join('') : '<p class="kk-mu">None yet. Make one in Learn any topic. It then opens at once, any time.</p>';
    $(m, '.b-b').innerHTML = '<div class="ks-g">' + built().map(b => `<div class="ks-box"><b>${done[b.id] && done[b.id].done ? '✓ ' : ''}${esc(b.t)}</b><div class="kk-row"><button class="kk-b" data-l="${esc(b.id)}">Open</button><button class="kk-b alt" data-h="${esc(b.id)}">Step sheet</button></div></div>`).join('') + '</div>';
    on(m, '[data-o]', e => { KK.close(); CX.open(P[+e.dataset.o].l); }); on(m, '[data-s]', e => stepSheet(P[+e.dataset.s].l, P[+e.dataset.s].qs));
    on(m, '[data-l]', e => lesson(e.dataset.l)); on(m, '[data-h]', async e => { e.textContent = 'Opening…'; try { const c = await fetchC(e.dataset.h); stepSheet(c, c.quiz); } catch (x) { e.textContent = 'No internet. Try again'; } });
  }
  /* one page to study from: the steps in order, the trick, and quick questions */
  function stepSheet(c, qs) {
    const S = arr(c.steps), nd = arr(c.nodes), Q = arr(qs).slice(0, 5), txt = [c.title, ''].concat(S.map((s, i) => `${i + 1}. ${(nd[i] || {}).label || ''}: ${s.say}`), c.tip ? ['', 'Remember: ' + c.tip] : [], Q.length ? ['', 'Quick questions'].concat(Q.map(q => `Q: ${q[0]}\nA: ${q[1][q[2]]}`)) : []).join('\n');
    const m = main('Step sheet', `<h3 style="margin-top:0">${esc(c.title)}</h3><p class="kk-mu">One page to study from.</p>${S.map((s, i) => `<div class="ks-box"><b>${i + 1}. ${esc((nd[i] || {}).label || 'Step')}</b><p>${esc(s.say)}</p></div>`).join('')}${c.tip ? `<div class="ks-box"><b>Remember</b><p>${esc(c.tip)}</p></div>` : ''}${Q.length ? '<h3>Quick questions</h3>' + Q.map(q => `<details class="ks-box"><summary style="cursor:pointer;min-height:28px"><b>${esc(q[0])}</b></summary><p>${esc(q[1][q[2]])}. ${esc(q[3] || '')}</p></details>`).join('') : ''}<div class="kk-row"><button class="kk-b s-n">Save in My notes</button><button class="kk-b alt s-l">Listen</button><button class="kk-b alt s-c">Copy</button></div>`);
    $(m, '.s-n').onclick = () => addNote(c.title, txt); $(m, '.s-l').onclick = () => player([{ t: c.title, c }]); $(m, '.s-c').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(txt); b.textContent = 'Copied'; } catch (x) { b.textContent = 'Could not copy'; } };
  }

  /* ---------- listen ---------- */
  function listen() {
    const P = packs(), B = built(), sel = new Set(), m = main('Listen', '<p class="kk-mu">For the bus, a walk or tidying your room. Pick lessons, then press Play. One tap to pause.</p><div class="kk-row i-l"></div><div class="kk-row"><button class="kk-b i-g">Play</button></div>');
    const all = P.map(p => ({ t: p.t, c: p.l })).concat(B.map(b => ({ t: b.t, id: b.id })));
    const draw = () => { $(m, '.i-l').innerHTML = all.map((x, i) => `<button class="kk-chip${sel.has(i) ? ' on' : ''}" aria-pressed="${sel.has(i)}" data-i="${i}">${esc(x.t)}</button>`).join(''); on(m, '[data-i]', e => { const i = +e.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); draw(); }); $(m, '.i-g').textContent = sel.size ? `Play ${sel.size} lesson${sel.size > 1 ? 's' : ''}` : 'Play the first 3'; }; draw();
    $(m, '.i-g').onclick = () => player(sel.size ? all.filter((x, i) => sel.has(i)) : all.slice(0, 3));
  }
  async function player(L) {
    const m = main('Listen', '<p class="kk-mu">Getting your lessons…</p>'), Q = [];
    for (const x of L) { let c = x.c; if (!c) try { c = await fetchC(x.id); } catch (e) { continue; } Q.push({ t: x.t, s: x.t + '. ' + (c.hook || '') }); arr(c.steps).forEach(s => Q.push({ t: x.t, s: s.say })); if (c.tip) Q.push({ t: x.t, s: 'Remember this. ' + c.tip }); }
    if (!m.isConnected) return; if (!Q.length) { m.innerHTML = '<p>Could not load a lesson. Check the internet and try again.</p>'; return; }
    m.innerHTML = '<div class="kk-mu p-t"></div><div class="ks-big p-s" aria-live="polite"></div><div class="kk-bar"><i class="p-b"></i></div><div class="kk-row"><button class="kk-b alt p-k">Back</button><button class="kk-b p-p" style="flex:1">Pause</button><button class="kk-b alt p-n">Next</button></div>';
    let i = 0, run = true, tk = 0, wl = null; try { if (navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) {}
    const watch = setInterval(() => { if (!m.isConnected) { clearInterval(watch); tk++; hush(); try { if (wl) wl.release(); } catch (e) {} } }, 500);
    const go = () => { const my = ++tk, x = Q[i]; $(m, '.p-t').textContent = x.t + ' · ' + (i + 1) + ' of ' + Q.length; $(m, '.p-s').textContent = x.s; $(m, '.p-b').style.width = Math.round((i + 1) / Q.length * 100) + '%'; $(m, '.p-p').textContent = run ? 'Pause' : 'Play';
      if (run) speak(x.s, () => { if (my !== tk || !run || !m.isConnected) return; setTimeout(() => { if (my !== tk || !run) return; if (i < Q.length - 1) { i++; go(); } else { run = false; $(m, '.p-p').textContent = 'Play again'; i = 0; } }, 450); }); else hush(); };
    $(m, '.p-p').onclick = () => { run = !run; go(); }; $(m, '.p-k').onclick = () => { i = Math.max(0, i - 1); go(); }; $(m, '.p-n').onclick = () => { i = Math.min(Q.length - 1, i + 1); go(); }; go();
  }

  /* ---------- look it up: search words only, through Shield, with the source shown ---------- */
  function lookup(seed) {
    const m = main('Look it up', `<p class="kk-mu">Type a topic, or a sentence you want to check. You see what Wikipedia says, and you decide.</p><input type="text" class="k-q" maxlength="120" aria-label="What to look up" placeholder="e.g. Do plants breathe at night?"><div class="kk-row"><button class="kk-b k-g">Look it up</button></div><div class="k-r"></div>`), I = $(m, '.k-q'), R = $(m, '.k-r'); I.value = seed || '';
    const run = async () => { const q = I.value.trim(), c = bad(q); if (!q) return I.focus(); if (c) { R.innerHTML = `<div class="ks-box">${c === 'hurt' ? HELP : NOPE}</div>`; return; }
      R.innerHTML = '<p class="kk-mu">Looking…</p>'; let P = null, why = '';
      try { if (V1()) { const f = g('shieldPrivate'); if (f) f(); } else { const n = st().name; if (n) Shield.setPrivate([{ real: n, as: '[STUDENT]' }]); }
        const r = await Shield.ask('en.wikipedia.org', { sys: '', q }, (a, b) => 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=3&prop=extracts&exintro=1&explaintext=1&exlimit=3&gsrsearch=' + encodeURIComponent(b));
        if (!r.ok) why = r.why; else P = Object.values(((JSON.parse(r.text).query || {}).pages) || {}).sort((a, b) => a.index - b.index).filter(p => p.extract && !bad(p.title + ' ' + p.extract.slice(0, 600))); } catch (e) {}
      if (!m.isConnected) return;
      if (why) { R.innerHTML = `<div class="ks-box">I did not send that, because it has ${esc(why)} in it. Try again without it.</div>`; return; }
      if (!P) { R.innerHTML = '<div class="ks-box">No answer right now. Check the internet and try again.</div>'; return; }
      if (!P.length) { R.innerHTML = '<div class="ks-box">Nothing found. Try fewer words.</div>'; return; }
      const W = q.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3), hi = t => esc(t).replace(/[A-Za-z0-9]+/g, w => W.some(k => w.toLowerCase().startsWith(k.slice(0, 5))) ? `<mark>${w}</mark>` : w);
      const cut = t => { t = t.replace(/\s+/g, ' '); if (t.length <= 520) return t; const s = t.slice(0, 520), i = s.lastIndexOf('. '); return i > 200 ? s.slice(0, i + 1) : s + '…'; };
      R.innerHTML = P.map((p, i) => `<div class="ks-box"><b>${esc(p.title)}</b> <span class="kk-mu">from Wikipedia</span><p>${hi(cut(p.extract))}</p><div class="kk-row"><button class="kk-b alt" data-n="${i}">Save in My notes</button><button class="kk-b alt" data-m="${i}">Make a lesson</button></div></div>`).join('') + checks(['Does one of these say the same thing in clear words?', 'Does your textbook or teacher say it too?'], 'Good. Two sources agree, so you can use it.', 'Then don\'t use it yet. Ask your teacher, or search with other words.');
      on(R, '[data-n]', e => addNote(P[+e.dataset.n].title, cut(P[+e.dataset.n].extract) + '\n(from Wikipedia)')); on(R, '[data-m]', e => learn(P[+e.dataset.m].title.slice(0, 60))); wire(R); };
    $(m, '.k-g').onclick = run; I.onkeydown = e => { if (e.key === 'Enter') run(); };
  }

  /* ---------- two yes or no checks, used by the mentor, look it up and interview practice ---------- */
  const checks = (Q, yes, no, act) => `<div class="ks-box ks-ck" data-yes="${esc(yes)}" data-no="${esc(no)}" data-act="${act ? 1 : ''}"><b>Two quick checks</b>${Q.map((q, i) => `<p style="margin-top:10px">${esc(q)}</p><div class="kk-row" style="margin:4px 0 0" role="group" aria-label="${esc(q)}"><button class="kk-chip" data-c="${i}" data-v="1" aria-pressed="false">Yes</button><button class="kk-chip" data-c="${i}" data-v="0" aria-pressed="false">No</button></div>`).join('')}<div class="ks-out" aria-live="polite"></div></div>`;
  function wire(host, onNo) { host.querySelectorAll('.ks-ck').forEach(k => { if (k.dataset.w) return; k.dataset.w = 1; const A = [null, null]; on(k, '[data-c]', e => { const i = +e.dataset.c; A[i] = +e.dataset.v; k.querySelectorAll(`[data-c="${i}"]`).forEach(x => { const y = x === e; x.classList.toggle('on', y); x.setAttribute('aria-pressed', y); }); if (A.includes(null)) return; const ok = A[0] && A[1], o = $(k, '.ks-out'); o.innerHTML = `<p style="margin-top:12px"><b>${esc(ok ? k.dataset.yes : k.dataset.no)}</b></p>${!ok && k.dataset.act ? '<div class="kk-row"><button class="kk-b">Explain it a simpler way</button></div>' : ''}`; const b = $(o, 'button'); if (b && onNo) b.onclick = onNo; }); }); }

  /* ---------- mentor: repeats the question, answers, then checks itself ---------- */
  let H = [];
  function mentor(seed) {
    let sub = subs()[0];
    const m = main('Mentor', `<p class="kk-mu">Ask about any class. The mentor repeats your question first, then ends with two checks. Leave out names and private things. It explains; you do the homework.</p><div class="kk-row kz-c"></div><div class="kz-l"></div><textarea class="kz-q" rows="2" maxlength="500" aria-label="Your question" placeholder="${V1() ? 'e.g. Why does a longer wrench turn a bolt more easily?' : 'e.g. Why are leaves green?'}"></textarea><div class="kk-row"><button class="kk-b kz-g">Ask</button><button class="kk-b alt" data-x="Give me 3 numbered ways to understand this, each different.">3 ways to see it</button><button class="kk-b alt" data-x="Break this into smaller steps.">Smaller steps</button><button class="kk-b alt" data-x="Ask me one short question to test if I understood. Do not give the answer yet.">Quiz me</button></div>`), L = $(m, '.kz-l'), I = $(m, '.kz-q');
    const chips = () => { $(m, '.kz-c').innerHTML = subs().map(s => `<button class="kk-chip${s === sub ? ' on' : ''}" aria-pressed="${s === sub}">${esc(s)}</button>`).join(''); m.querySelectorAll('.kz-c button').forEach((b, i) => b.onclick = () => { sub = subs()[i]; chips(); }); }; chips();
    let busy = false, last = '';
    const ask = async (q, follow) => { q = String(q || '').trim(); if (busy) return; if (!q) return I.focus(); const c = bad(q); if (c) { L.insertAdjacentHTML('beforeend', `<div class="ks-box">${c === 'hurt' ? HELP : NOPE}</div>`); return; }
      if (window.Shield) { const w = Shield.wrap(q); if (!w.ok && w.why !== 'a private word') { L.insertAdjacentHTML('beforeend', `<div class="ks-box">I did not send that, because it has ${esc(w.why)} in it. Ask again without it.</div>`); return; } }
      busy = true; if (!follow) last = q; const d = document.createElement('div'); d.innerHTML = `<div class="ks-box"><span class="kk-mu">You want to know</span><p><b>${esc(follow ? last + ' (' + follow + ')' : q)}</b></p><p class="kz-a" aria-live="polite">Thinking…</p></div>`; L.append(d); d.scrollIntoView({ block: 'nearest' });
      const a = $(d, '.kz-a'), alt = (msg, again) => { if (d.querySelector('.kz-alt')) d.querySelector('.kz-alt').remove(); a.textContent = msg; const id = window.NOLINKS && NOLINKS.pick(last), r = document.createElement('div'); r.className = 'kk-row kz-alt'; [id ? ['Open the lesson', () => lesson(id)] : null, ['Look it up', () => lookup(last)], ['Save my question', () => addNote('Question to ask', last)], again ? ['Try again', () => { d.remove(); ask(q, follow); }] : null].filter(Boolean).forEach(([n, f], i) => { const b = document.createElement('button'); b.className = 'kk-b' + (i ? ' alt' : ''); b.textContent = n; b.onclick = f; r.append(b); }); a.after(r); };
      const slow = setTimeout(() => { if (d.isConnected) alt('The mentor is slow right now. You can wait here, or find it another way:'); }, 20000);
      const t = await Promise.resolve(window.CX_ASK ? CX_ASK({ title: sub, step: last, q: (follow ? 'About "' + last.slice(0, 200) + '": ' : '') + q, hist: H.slice(-6) }) : null).catch(() => null); busy = false; clearTimeout(slow); if (!m.isConnected) return;
      if (!t) { alt('The mentor is not answering right now. Find it another way:', 1); return; }
      const old = $(d, '.kz-alt'); if (old) old.remove();
      a.textContent = t; a.style.whiteSpace = 'pre-wrap'; H.push({ w: 'me', t: q }, { w: 'c', t }); H = H.slice(-12);
      a.insertAdjacentHTML('afterend', '<div class="kk-row"><button class="kk-b alt kz-n">Save in My notes</button><button class="kk-b alt kz-v">Read it aloud</button></div>'); $(d, '.kz-n').onclick = () => addNote(last, t); $(d, '.kz-v').onclick = () => speak(t);
      d.insertAdjacentHTML('beforeend', checks(['Can you say the answer in one sentence, without looking?', 'Could you explain it or solve one on your own?'], 'You\'ve got it. Say it out loud to someone today.', 'That\'s normal. Let\'s try another way.', 1)); wire(d, () => ask('Explain it again in a simpler way, with an everyday example.', 'simpler')); };
    $(m, '.kz-g').onclick = () => { const q = I.value; if (q.trim() && !busy) { I.value = ''; ask(q); } }; I.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $(m, '.kz-g').click(); } };
    on(m, '[data-x]', e => { const q = I.value.trim(); if (q) { I.value = ''; last = q; ask(e.dataset.x, e.textContent.toLowerCase()); } else if (last) ask(e.dataset.x, e.textContent.toLowerCase()); else { I.focus(); say('Type your question first'); } });
    if (seed) ask(seed);
  }

  /* ---------- question bank: every quiz question from her lessons, missed ones first ---------- */
  const QB = () => { const o = LS.get(key('qb'), {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
  const qk = q => String(q[0]).slice(0, 90);
  async function bank() {
    const m = main('Question bank', '<p class="kk-mu">Collecting your questions…</p>'), P = packs(), done = LS.get('cx.v1', {}) || {}, Q = [];
    P.forEach(p => p.qs.forEach(q => Q.push({ q, t: p.t })));
    const B = built(), use = B.filter(b => done[b.id] && done[b.id].done), src = (use.length ? use : B.slice(0, 4)); (await Promise.all(src.map(b => fetchC(b.id).then(c => arr(c.quiz).map(q => ({ q, t: b.t }))).catch(() => [])))).flat().forEach(x => Q.push(x));
    if (!m.isConnected) return; const ok = Q.filter(x => Array.isArray(x.q) && arr(x.q[1]).length > 1), S = QB(), miss = ok.filter(x => (S[qk(x.q)] || {}).l === 0), fresh = ok.filter(x => !S[qk(x.q)]);
    if (!ok.length) { m.innerHTML = '<p>Could not load the questions. Check the internet and try again.</p>'; return; }
    m.innerHTML = `<p>${ok.length} questions from your lessons. <b>${miss.length}</b> to fix, <b>${fresh.length}</b> new.</p><div class="kk-row"><button class="kk-b q-a">Start 10 questions</button>${miss.length ? '<button class="kk-b alt q-m">Only the ones I missed</button>' : ''}</div><p class="kk-mu">Missed ones come first, then new ones. Make a lesson on any topic and its questions join the bank.</p>`;
    const sh = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    $(m, '.q-a').onclick = () => quiz(m, sh(miss).concat(sh(fresh), sh(ok.filter(x => !miss.includes(x) && !fresh.includes(x)))).slice(0, 10)); const qm = $(m, '.q-m'); if (qm) qm.onclick = () => quiz(m, sh(miss).slice(0, 10));
  }
  function quiz(m, L) {
    let i = 0, r = 0; const one = () => { if (i >= L.length) { KK.score('Question bank', r, L.length); m.innerHTML = `<div style="text-align:center"><p style="font-size:30px;margin:10px 0"><b>${r} of ${L.length}</b></p><p class="kk-mu">${r === L.length ? 'All right. Well done.' : 'The ones you missed come back first next time.'}</p><div class="kk-row" style="justify-content:center"><button class="kk-b">Do more</button></div></div>`; $(m, 'button').onclick = bank; return; }
      const { q, t } = L[i], W = j => arr(q[4])[j] || ''; m.innerHTML = `<div class="kk-q"><span class="kk-mu">Question ${i + 1} of ${L.length} · ${esc(t)}</span><p style="font-size:18px;font-weight:800">${esc(q[0])}</p>${q[1].map((o, j) => `<button class="o" style="min-height:48px" data-j="${j}">${esc(o)}</button>`).join('')}<div class="q-w" aria-live="polite"></div></div>`;
      on(m, '[data-j]', e => { const j = +e.dataset.j, ok = j === q[2], B = [...m.querySelectorAll('[data-j]')]; B.forEach(b => { b.disabled = true; }); e.classList.add(ok ? 'ok' : 'no'); B[q[2]].classList.add('ok'); if (ok) r++; const S = QB(), k = qk(q), s = S[k] || { r: 0, w: 0 }; s[ok ? 'r' : 'w']++; s.l = ok ? 1 : 0; s.t = t; S[k] = s; const ks = Object.keys(S); if (ks.length > 600) delete S[ks[0]]; LS.set(key('qb'), S);
        const cl = x => String(x || '').replace(/^Right\.\s*/, ''); $(m, '.q-w').innerHTML = `${ok ? '' : `<div class="kk-ex no"><b>Not that one.</b> ${esc(cl(W(j)) || 'Look at the right answer below.')}</div>`}<div class="kk-ex ok"><b>${ok ? 'Right.' : 'Answer: ' + esc(q[1][q[2]]) + '.'}</b> ${esc(cl(W(q[2]) || q[3]))}</div><div class="kk-row"><button class="kk-b">${i + 1 < L.length ? 'Next question' : 'See my score'}</button></div>`; const n = $(m, '.q-w button'); n.onclick = () => { i++; one(); }; n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }); }; one();
  }

  /* ---------- interview practice ---------- */
  const IV = {
    vibha: { 'Scholarship': ['Tell us about yourself in one minute.', 'What are you passionate about, and what have you done about it?', 'Tell us about a time you helped your community.', 'Describe a problem you solved. What did you do first?', 'What will this scholarship let you do?', 'Tell us about a time something went wrong. What did you learn?', 'Where do you want to be in five years?'], 'College': ['Why mechanical engineering?', 'Which class challenged you most, and what did you change?', 'What would you add to our campus?', 'Tell me about something you built, fixed or designed.', 'How do you manage your time when three things are due?'], 'Club or internship': ['Why do you want to join this team?', 'Tell me about a time you worked in a team.', 'How would you explain a hard idea to a ten-year-old?', 'What do you do when you do not know the answer?', 'What questions do you have for us?'] },
    jeevika: { 'Club or volunteering': ['Tell us about yourself in one minute.', 'Why do you want to join us?', 'Tell us about a time you helped someone.', 'How do you stay calm when things get busy?', 'What would you like to learn here?'], 'Class presentation': ['What is your topic, and why should we care?', 'Explain the main idea in three sentences.', 'What evidence supports it?', 'What surprised you most?', 'What question would you still like to answer?'], 'Health program': ['Why are you interested in medicine?', 'Tell us about a science topic you enjoy.', 'How would you comfort a worried patient?', 'Tell us about a time you had to be careful and exact.', 'What do you do when you make a mistake?'] }
  };
  function interview() {
    const X = IV[V1() ? 'vibha' : 'jeevika'], ks = Object.keys(X), past = arr(LS.get(key('iv'), [])).slice(-5).reverse();
    const m = main('Interview practice', `<p class="kk-mu">Four questions, asked aloud. Answer out loud first, then type or dictate your answer with the keyboard. You get a score and one thing to improve. Answers stay on this device.</p>${ks.map(k => `<button class="kk-tile" data-k="${esc(k)}"><span><b>${esc(k)}</b><span class="kk-mu">${X[k].length} questions, 4 each time</span></span></button>`).join('')}${past.length ? '<h3>Last sessions</h3>' + past.map(p => `<p>${esc(nice(p.d))} · ${esc(p.k)} · <b>${esc(p.s)}/10</b></p>`).join('') : ''}`);
    on(m, '[data-k]', e => session(e.dataset.k, X[e.dataset.k].map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1])));
  }
  /* plain rules, on this device: length, a real example, an action, a result, few filler words */
  function mark(t) { const w = t.trim().split(/\s+/).filter(Boolean), n = w.length, F = (t.match(/\b(um+|uh+|like|you know|basically|kind of|sort of|stuff)\b/gi) || []).length;
    const R = [[n >= 45 && n <= 190, n < 45 ? 'Say more. Aim for 60 to 150 words, about a minute.' : 'Too long. Cut it to about a minute.', 'Good length'], [/\b(for example|one time|when i|last (year|month|week|summer)|in (9th|10th|11th|12th|ninth|tenth|eleventh|my)|once|during)\b/i.test(t), 'Add one real moment: when and where it happened.', 'Real example'], [/\bI (\w+ )?(made|built|led|helped|started|asked|planned|taught|organi[sz]ed|created|designed|solved|practi[sc]ed|learned|wrote|worked|fixed|decided|changed|studied|joined|raised|volunteered|explained|listened|checked|tried)\b/i.test(t), 'Say what YOU did. Start a sentence with "I" and an action.', 'Clear action'], [/\b(so that|as a result|because|which meant|in the end|now i|finally|after that|learned|taught me|\d+)\b/i.test(t), 'End with the result, or what you learned.', 'Result or lesson'], [n > 8 && F <= Math.max(1, n / 50), 'Cut filler words such as "like" and "basically".', 'Few filler words']];
    return { s: R.filter(x => x[0]).length * 2, R, n }; }
  function session(k, L) {
    let i = 0; const A = [], m = main('Interview practice', ''); const one = () => { if (i >= L.length) return fin();
      m.innerHTML = `<span class="kk-mu">${esc(k)} · question ${i + 1} of ${L.length}</span><div class="ks-box ks-big" style="min-height:80px">${esc(L[i])}</div><div class="kk-row"><button class="kk-b alt v-h">Hear it</button><button class="kk-b alt v-t">Start 60 seconds</button></div><textarea class="v-a" rows="6" maxlength="1600" aria-label="Your answer" placeholder="Your answer. On the phone, tap the small microphone on the keyboard to speak it."></textarea><div class="kk-row"><button class="kk-b v-g">Check my answer</button><button class="kk-b alt v-s">Skip</button></div><div class="v-r" aria-live="polite"></div>`;
      const q = L[i], T = $(m, '.v-t'); let tm = 0; $(m, '.v-h').onclick = () => speak(q); speak(q);
      T.onclick = () => { if (tm) { clearInterval(tm); tm = 0; T.textContent = 'Start 60 seconds'; return; } const end = Date.now() + 6e4, up = () => { if (!T.isConnected) return clearInterval(tm); const s = Math.max(0, Math.round((end - Date.now()) / 1000)); T.textContent = s ? s + ' seconds. Stop' : 'Time. Start again'; if (!s) { clearInterval(tm); tm = 0; } }; tm = setInterval(up, 250); up(); };
      $(m, '.v-s').onclick = () => { i++; one(); };
      $(m, '.v-g').onclick = () => { const t = $(m, '.v-a').value; if (t.trim().length < 10) return $(m, '.v-a').focus(); if (bad(t) === 'hurt') { $(m, '.v-r').innerHTML = `<div class="ks-box">${HELP}</div>`; return; } const r = mark(t), fix = r.R.find(x => !x[0]); A[i] = { q, s: r.s, a: t };
        $(m, '.v-r').innerHTML = `<div class="ks-box"><b style="font-size:20px">${r.s} of 10</b> <span class="kk-mu">${r.n} words</span>${r.R.map(x => `<p>${x[0] ? '✓' : '○'} ${esc(x[0] ? x[2] : x[1])}</p>`).join('')}<p><b>${fix ? 'Change this one thing: ' + esc(fix[1]) : 'Strong answer. Now say it without reading.'}</b></p><div class="kk-row"><button class="kk-b v-n">${i + 1 < L.length ? 'Next question' : 'See my result'}</button><button class="kk-b alt v-m">Save in My notes</button></div></div>${checks(['Did it answer the exact question?', 'Would a friend say it sounds like you?'], 'Keep this answer.', 'Change one sentence and check it again.')}`; wire(m);
        $(m, '.v-n').onclick = () => { i++; one(); }; $(m, '.v-m').onclick = () => addNote(q, t); $(m, '.v-r').scrollIntoView({ block: 'nearest' }); }; };
    const fin = () => { hush(); const D = A.filter(Boolean); if (!D.length) return interview(); const s = Math.round(D.reduce((a, x) => a + x.s, 0) / D.length); LS.set(key('iv'), arr(LS.get(key('iv'), [])).concat({ d: today(), k, s }).slice(-30)); const lo = D.slice().sort((a, b) => a.s - b.s)[0];
      m.innerHTML = `<div class="ks-box"><b style="font-size:24px">${s} of 10</b><p>${D.length} answer${D.length > 1 ? 's' : ''} checked. The score looks at how the answer is built, not at whether it is true.</p><p><b>Practise this one again:</b> ${esc(lo.q)}</p><div class="kk-row"><button class="kk-b v-1">Practise it</button><button class="kk-b alt v-2">New session</button></div></div>`; $(m, '.v-1').onclick = () => session(k, [lo.q]); $(m, '.v-2').onclick = interview; }; one();
  }

  /* ---------- progress picture ---------- */
  function logXP() { const x = +st().xp; if (!isFinite(x)) return; const o = LS.get(key('xp'), {}) || {}, d = today(); if (!o[d]) { const k = Object.keys(o).sort(); o[d] = [k.length ? Math.min(x, o[k[k.length - 1]][1]) : x, x]; k.slice(0, -40).forEach(z => delete o[z]); } else o[d][1] = x; LS.set(key('xp'), o); }
  const bar = (n, a, b, l) => `<div class="ks-r"><span>${esc(n)}</span><i role="img" aria-label="${esc(l || a + ' of ' + b)}"><u style="width:${b ? Math.min(100, 100 * a / b) : 0}%"></u></i><b>${esc(l || a + '/' + b)}</b></div>`;
  function picture(short) {
    logXP(); const S = st(), p = LS.get('cx.v1', {}) || {}, X = LS.get(key('xp'), {}) || {}, days = arr(S.days), D = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); D.push({ k, n: 'SMTWTFS'[d.getDay()], v: X[k] ? Math.max(0, X[k][1] - X[k][0]) : 0, on: days.includes(k) }); }
    const mx = Math.max(20, ...D.map(d => d.v)), act = D.filter(d => d.on).length; const T = [];
    const Lb = ladder().map(L => [L.n, L.t.filter(x => p[x[0]] && p[x[0]].done).length, L.t.length]);
    if (V1()) { try { const gs = g('getAllSubjects')(), sd = g('subDone'), tt = g('subTotal'); const R = Object.keys(gs).filter(k => k !== 'all' && k !== 'sat' && !gs[k].hide && tt(k)).map(k => [gs[k].name.replace(/^[^A-Za-z]+/, ''), Math.min(sd(k), tt(k)), tt(k)]); if (R.length) T.push(['Courses', R]); } catch (e) {}
      try { const sz = g('season')(); T.unshift([sz.n, [['Goals', sz.items.filter(i => S.col[i[0]]).length, sz.items.length]]]); } catch (e) {} T.push(['Lesson levels', Lb]); }
    else { T.push(['Lesson levels', Lb]); try { const W = g('WORLDS'), K = g('SKILLS'), s1 = g('st'); T.push(['Practice worlds', Object.keys(W).map(w => { const ids = K.filter(s => s.w === w); return [W[w].n, ids.filter(s => s1(s.id).m >= .8).length, ids.length]; })]); } catch (e) {} }
    const tot = T.flatMap(x => x[1]), dn = tot.reduce((a, x) => a + x[1], 0), all = tot.reduce((a, x) => a + x[2], 0), pc = all ? Math.round(100 * dn / all) : 0;
    const strip = `<div class="ks-d"${D.some(d => d.v) ? '' : ' style="height:36px"'} role="img" aria-label="Active on ${act} of the last 14 days">${D.map(d => `<span><i class="${d.on || d.v ? 'on' : ''}" style="height:${d.v ? Math.max(10, Math.round(46 * d.v / mx)) : d.on ? 10 : 5}px"></i>${d.n}</span>`).join('')}</div><p class="${short ? 'ks-m' : 'kk-mu'}" style="margin-bottom:10px">Active ${act} of the last 14 days. Taller means more XP that day.</p>`;
    if (short) return `<p class="ks-t">My progress</p><p class="ks-m">${dn} of ${all} steps done (${pc}%)</p>${strip}<button class="ks-go" onclick="KS.progress()">See the whole picture</button>`;
    const mock = arr(LS.get('kk.scores.' + app(), [])).slice(-6).map(x => [nice(x.d), x.pct]), iv = arr(LS.get(key('iv'), [])).slice(-6).map(x => [nice(x.d), x.s * 10]), Q = Object.values(QB()), qr = Q.filter(x => x.l === 1).length;
    return `<p style="font-size:34px;margin:0"><b>${pc}%</b> <span class="kk-mu">${dn} of ${all} steps done</span></p>${strip}${T.map(([n, R]) => `<h3>${esc(n)}</h3>${R.map(r => bar(...r)).join('')}`).join('')}${Q.length ? '<h3>Question bank</h3>' + bar('Right last time', qr, Q.length) : ''}${mock.length ? '<h3>Mock tests</h3>' + mock.map(x => bar(x[0], x[1], 100, x[1] + '%')).join('') : ''}${iv.length ? '<h3>Interview practice</h3>' + iv.map(x => bar(x[0], x[1], 100, x[1] / 10 + '/10')).join('') : ''}`;
  }
  const progress = () => main('My progress', picture());

  /* ---------- backup, and fix or delete ---------- */
  const MINE = k => { const a = app(), c = V1() ? ['vibha.v6', 'vibha.launch', 'quest.v1', 'mw.v1.Vibha', 'cx.v1'] : ['arc1', 'arcx1', 'bq.v1', 'cx.v1', 'mw.v1.' + (st().name || ''), 'mw.v1.Arc', 'mw.v1.Jeevika']; return c.includes(k) || (/^(kk|ks)\./.test(k) && k.endsWith('.' + a)); };
  function backup() {
    const m = main('Backup', `<p>Save one file with your notes, lessons and progress. Use it to move to a new phone or laptop. Passwords and photos are not inside.</p><div class="kk-row"><button class="kk-b u-s">Save my backup</button><button class="kk-b alt u-r">Restore a backup</button></div><input type="file" accept="application/json,.json" hidden><div class="u-m" aria-live="polite"></div>`), F = $(m, 'input'), M = $(m, '.u-m');
    $(m, '.u-s').onclick = async () => { saveApp(); const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (MINE(k)) o[k] = localStorage.getItem(k); } const name = 'Study backup ' + today() + '.json', f = new File([JSON.stringify({ app: app(), at: today(), v: 1, data: o })], name, { type: 'application/json' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); M.innerHTML = '<div class="ks-box">Choose "Save to Files" to keep it.</div>'; } catch (e) {} return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); M.innerHTML = '<div class="ks-box">Saved in your Downloads.</div>'; };
    $(m, '.u-r').onclick = () => F.click();
    F.onchange = async () => { const f = F.files[0]; F.value = ''; if (!f) return; let d = null; try { d = JSON.parse(await f.text()); } catch (e) {} const E = d && d.data && typeof d.data === 'object' ? Object.entries(d.data).filter(([k, v]) => MINE(k) && typeof v === 'string' && (() => { try { JSON.parse(v); return true; } catch (e) { return false; } })()) : [];
      if (!d || d.app !== app() || !E.length) { M.innerHTML = '<div class="ks-box">That file is not a backup from this app. Nothing was changed.</div>'; return; }
      M.innerHTML = `<div class="ks-box"><b>Use the backup from ${/^\d{4}-\d{2}-\d{2}$/.test(d.at) ? esc(nice(d.at)) : 'this file'}?</b><p>It replaces what is on this device now.</p><div class="kk-row"><button class="kk-b">Replace</button><button class="kk-b alt">Cancel</button></div></div>`; const [y, n] = M.querySelectorAll('button'); n.onclick = () => { M.innerHTML = ''; };
      y.onclick = () => { const old = E.map(([k]) => [k, localStorage.getItem(k)]); try { E.forEach(([k, v]) => localStorage.setItem(k, v)); location.reload(); } catch (e) { old.forEach(([k, v]) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (x) {} }); M.innerHTML = '<div class="ks-box">There was not enough space, so nothing was changed.</div>'; } }; };
  }
  function fix() {
    const m = main('Fix or delete', ''), S = st(), draw = () => { const T = arr(S.tasks).slice().sort((a, b) => String(b.d).localeCompare(String(a.d))).slice(0, 40), G = arr(S.grades);
      m.innerHTML = `<p class="kk-mu">Wrong date or typo? Change it here. Deleting has an Undo.</p><h3>Homework and tests</h3>${T.length ? T.map((t, i) => `<div class="ks-box"><input type="text" maxlength="80" aria-label="Name" data-t="${i}" value="${esc(t.t)}"><input type="date" aria-label="Due date" data-d="${i}" value="${esc(t.d)}"><div class="kk-row"><button class="kk-b alt" data-x="${i}">Delete</button></div></div>`).join('') : '<p class="kk-mu">Nothing added yet.</p>'}<h3>Grades</h3>${G.length ? G.map((x, i) => `<div class="ks-box"><b>${esc(x.s)}</b><input type="text" inputmode="numeric" maxlength="3" aria-label="${esc(x.s)} grade percent" data-g="${i}" value="${esc(x.v)}"><div class="kk-row"><button class="kk-b alt" data-y="${i}">Delete</button></div></div>`).join('') : '<p class="kk-mu">No grades yet.</p>'}`;
      const keep = () => { saveApp(); redraw(); }; m.querySelectorAll('[data-t]').forEach(e => e.onchange = () => { const v = e.value.trim(); if (!v) { e.value = T[+e.dataset.t].t; return; } T[+e.dataset.t].t = v; keep(); say('Saved'); }); m.querySelectorAll('[data-d]').forEach(e => e.onchange = () => { if (!e.value) return; T[+e.dataset.d].d = e.value; keep(); say('Saved'); });
      m.querySelectorAll('[data-g]').forEach(e => e.onchange = () => { const v = +e.value; if (e.value.trim() === '' || !isFinite(v) || v < 0 || v > 100) { e.value = G[+e.dataset.g].v; return say('Enter 0 to 100'); } G[+e.dataset.g].v = Math.round(v); keep(); say('Saved'); });
      const del = (A, x, n) => { const i = A.indexOf(x); if (i < 0) return; A.splice(i, 1); keep(); draw(); undo(n + ' deleted', () => { A.splice(Math.min(i, A.length), 0, x); keep(); if (m.isConnected) draw(); }); }; on(m, '[data-x]', e => del(S.tasks, T[+e.dataset.x], 'Task')); on(m, '[data-y]', e => del(S.grades, G[+e.dataset.y], 'Grade')); }; draw();
  }

  /* ---------- the room ---------- */
  function room() {
    const b = page('Study room', ''), sec = (t, L) => { const h = document.createElement('h3'); h.textContent = t; const d = document.createElement('div'); d.className = 'ks-g'; L.forEach(x => d.append(tile(x[0], x[1], x[2], () => { KK.track(x[1]); x[3](); }))); b.append(h, d); };
    sec('Learn', [['🎬', 'Learn any topic', 'A lesson with pictures, a voice and a quiz.', () => learn()], ['🧭', 'Mentor', 'Ask anything from class. It checks that you got it.', () => mentor()], ['🔎', 'Look it up', 'Read or check a fact, with its source.', () => lookup()], ['🎧', 'Listen', 'Lessons read aloud, hands free.', listen]]);
    sec('Practise', [['✏️', 'Question bank', 'All your quiz questions. Missed ones first.', bank], ['🗓️', 'Test prep', 'A plan for each day, then a mock test.', () => KK.prep()], ['🎙️', 'Interview practice', V1() ? 'Scholarship, college and club questions.' : 'Clubs, presentations and health programs.', interview], ['🧠', 'Homework coach', 'Hints, never the answer.', () => KK.coach()]]);
    sec('Keep', [['🗒️', 'My notes', 'Write, search and edit.', () => notes()], ['📚', 'My library', 'Saved lessons and one-page step sheets.', library], ['📊', 'My progress', 'What is done and what is next.', progress], ['💾', 'Backup', 'Save everything or move to a new device.', backup], ['🛠️', 'Fix or delete', 'Correct a task or a grade.', fix]]);
    const f = b.querySelector('h3'); if (f) f.style.marginTop = '0';
  }
  window.KS = { room, learn, library, listen, lookup, mentor, bank, interview, notes, progress, backup, fix, mark };
  KK.addTile(['📖', 'Study room', 'Mentor, question bank, interview practice, notes and more.', room]);

  /* ---------- where she finds it: a card on Learn or Practice, and her progress on Me ---------- */
  css();
  const CARD = '<div class="card ks-card"><p class="ks-t">Study room</p><p class="ks-m">Learn any topic, ask the mentor, practise questions and interviews, keep notes.</p><button class="ks-go" onclick="KS.room()">Open Study room</button></div>', PROG = () => { try { return `<div class="card ks-card">${picture(1)}</div>`; } catch (e) { return ''; } };
  const put = (host, html) => { if (host && !host.querySelector('.ks-card')) host.insertAdjacentHTML('afterbegin', html); };
  try {
    if (V1()) { const L = renderLearn, M = renderMe, after = (h) => { const a = document.getElementById('app'), t = a && a.querySelector('.hdr'); if (t && !a.querySelector('.ks-card')) t.insertAdjacentHTML('afterend', h); };
      window.renderLearn = function () { L.apply(this, arguments); after(CARD); }; window.renderMe = function () { M.apply(this, arguments); after(PROG()); }; }
    else { const V = g('V'); [['practice', () => CARD], ['me', PROG]].forEach(([n, h]) => { const f = V[n]; V[n] = function () { const r = f.apply(this, arguments); if (g('view') === n) put(document.getElementById('main'), h()); return r; }; }); }
    logXP(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') logXP(); });
    const v = V1() ? st().view : g('view'); if (['learn', 'me', 'practice'].includes(v)) redraw();
  } catch (e) {}
})();
