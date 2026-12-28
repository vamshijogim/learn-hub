/* sync.js: the same notes, lessons and progress on every device of the same person (12/28).
   SYNC.start('J'|'V'|'G'|'S'|'K'|'F') once per page. Jeevika, Vibha, Gunateja: only devices on the family list. S, K, F (Study Notes, poker, VamFit ticks): only where Mana Illu's own key is.
   Goes only to the family's own script. The girls' data is sealed here first with their app's key, so the script keeps something it cannot read.
   Three-way merge: what changed here and what changed there are both kept. Nothing on this page changes under a reader's hands: new things come in as the page opens, while it is hidden, or when Show is tapped.
   Never in it: keys, passwords, photos, sound, saved AI answers. If the script does not know this call yet, everything works as before. Test: tools/check_sync2.js */
(function () {
  'use strict';
  const EXEC = 'https://script.google.com/macros/s/AKfycbwR8BylWQUPSCn4SeTaqmNos7EBIyGoUhjiutBlzo7NGHrFgv0JeztKf9m_AgAXDrdi/exec';
  const STUDY = /^(cx\.v1|mt\.v1|tn\.v1|sc\.v1|cp\.v1|spk\.v1|bk\.v1|vn\.v1|lead\.pos|wm\.v1\..+|mw\.v1\..+|lab\..+)$/;
  const old = k => { const m = /^done(\d{4})(\d\d)(\d\d)$/.exec(k); return !m || Date.now() - new Date(m[1], m[2] - 1, m[3]) > 21 * 864e5; };
  const APPS = {
    J: { k: k => STUDY.test(k) || /^(arc1|arcx1|bq\.v1|quest\.v1|nt\.v1\..+|kk\..+\.jeevika)$/.test(k), skip: {} },
    V: { k: k => STUDY.test(k) || /^(vibha\.v6|vibha\.launch|quest\.v1|nt\.v1\..+|kk\..+\.vibha)$/.test(k), skip: { 'vibha.v6': ['view', 'filter', 'discoverQuery'] } },
    G: { k: k => /^(gj\.v1|gj\.sell\.v1|bk\.v1|nt\.v1\.gunateja)$/.test(k), skip: {} },
    S: { k: k => STUDY.test(k) || /^(sc_state|mypath\.v1|mana\.life\.v1)$/.test(k), skip: { sc_state: ['cache', 'usage', 'queue', 'lastVisit'] } },
    K: { k: k => /^(pokerSchool\.v1|pokerTable\.v2)$/.test(k), skip: {} },
    F: { k: k => k === 'shopGot' || !old(k), skip: {} } };
  const MAX = 90000, NO = /key|token|secret|passw/i, W = {}; let A = '', C = null, NET = null, PEND = null, busyNow = false, again = false, last = '', state = 'wait', okAt = 0, lastTouch = 0, opened = Date.now(), frozen = false, seenHidden = 0, ver = '', verAt = 0;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), obj = v => !!v && typeof v === 'object' && !Array.isArray(v);

  /* ---- what is on this device ---- */
  function keys() { const L = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && C.k(k) && !NO.test(k)) L.push(k); } } catch (e) {} return L.sort(); }
  const print = () => keys().map(k => k + '\u0001' + get(k)).join('\u0002');
  function read() { const o = {}; keys().forEach(k => { let v = get(k); if (v == null) return; try { v = JSON.parse(v); } catch (e) { v = { $raw: v }; } if (obj(v)) (C.skip[k] || []).forEach(f => { delete v[f]; }); o[k] = v; }); return o; }
  function write(o) { Object.keys(o).forEach(k => { if (!C.k(k) || NO.test(k)) return; let v = o[k]; if (v === undefined) return; if (obj(v) && has(v, '$raw')) { localStorage.setItem(k, String(v.$raw)); return; }
    const sk = C.skip[k]; if (sk && obj(v)) { let mine = {}; try { mine = JSON.parse(get(k)) || {}; } catch (e) {} v = Object.assign({}, v); sk.forEach(f => { if (has(mine, f)) v[f] = mine[f]; }); } const s = JSON.stringify(v); if (s !== get(k)) localStorage.setItem(k, s); }); }

  /* ---- putting two devices together. b: what both knew last time, l: here, r: there ---- */
  const canon = v => { if (Array.isArray(v)) return '[' + v.map(x => canon(x)).join() + ']'; if (obj(v)) return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}'; return JSON.stringify(v === undefined ? null : v); };
  const eq = (a, b) => a === b || (a !== undefined && b !== undefined && canon(a) === canon(b));
  const when = o => obj(o) ? (typeof o.at === 'number' ? o.at : typeof o.u === 'number' ? o.u : NaN) : NaN;
  const nameOf = x => { if (!obj(x)) return canon(x); const id = x.id != null ? x.id : x.i != null ? x.i : null; if (id !== null && typeof id !== 'object') return '#' + id; const t = [x.t, x.n, x.title, x.q, x.name, x.s].find(v => typeof v === 'string' || typeof v === 'number'); return t !== undefined ? t + '|' + (x.d || x.day || '') : canon(x); };
  function list(b, l, r, deep) {
    if (![b || [], l, r].every(L => L.every(x => typeof x === 'string' || obj(x)))) return b ? (l.length >= r.length ? l : r) : (r.length >= l.length ? r : l); // a row of numbers is one thing, never mixed
    const map = L => { const m = new Map(), n = {}; (L || []).forEach(x => { let k = nameOf(x); n[k] = (n[k] || 0) + 1; if (n[k] > 1) k += '~' + n[k]; m.set(k, x); }); return m; }, B = map(b), M = map(l), R = map(r), out = [];
    M.forEach((x, k) => { if (R.has(k)) out.push(join(B.get(k), x, R.get(k), deep + 1)); else if (!B.has(k) || !eq(B.get(k), x)) out.push(x); });
    const extra = []; R.forEach((x, k) => { if (!M.has(k) && (!B.has(k) || !eq(B.get(k), x))) extra.push(x); });
    const all = out.concat(extra), t = x => obj(x) ? (typeof x.at === 'number' ? x.at : typeof x.u === 'number' ? x.u : typeof x.t === 'number' ? x.t : NaN) : NaN;
    if (extra.length && all.length > 1 && all.every(x => t(x) === t(x))) { const down = out.length > 1 ? t(out[0]) > t(out[out.length - 1]) : r.length > 1 && t(r[0]) > t(r[r.length - 1]); all.sort((x, y) => down ? t(y) - t(x) : t(x) - t(y)); }
    return all; }
  function join(b, l, r, deep) {
    if (eq(l, r)) return l; if (deep) { if (eq(l, b)) return r; if (eq(r, b)) return l; }
    if (l === undefined) return r; if (r === undefined) return l; // changed on one side, deleted on the other: keep it
    if (obj(l) && obj(r)) { const x = when(l), y = when(r); if (deep > 1 && x === x && y === y && x !== y) return x > y ? l : r;
      const o = {}, B = obj(b) ? b : {}; [...new Set(Object.keys(l).concat(Object.keys(r)))].forEach(k => { if (k === '__proto__' || k === 'constructor') return; let v; if (!deep && (l[k] === undefined || r[k] === undefined)) v = l[k] === undefined ? r[k] : l[k]; /* a whole box missing means a new device, not a deletion */ else v = join(B[k], l[k], r[k], deep + 1); if (v !== undefined) o[k] = v; }); return o; }
    if (Array.isArray(l) && Array.isArray(r)) return list(Array.isArray(b) ? b : null, l, r, deep);
    if (typeof l === 'number' && typeof r === 'number') return Math.max(l, r); const day = /^\d{4}-\d\d-\d\d/; if (typeof l === 'string' && typeof r === 'string' && day.test(l) && day.test(r)) return l > r ? l : r;
    return b === undefined ? (r === '' || r === null ? l : r) : l; }

  /* ---- packing: small, and sealed for the girls ---- */
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer());
  async function aes() { if (!NET.seal) return null; if (NET.key) return NET.key; const s = await GATE.secret(); if (!s) throw new Error('locked'); return NET.key = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sync.v1|' + s)), 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async function pack(o) { let u = new TextEncoder().encode(JSON.stringify(o)), h = 'p'; if (window.CompressionStream) { u = await pipe(u, new CompressionStream('gzip')); h = 'z'; } const k = await aes(); if (k) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, u)); u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); h += 'e'; } else h += 'n'; return h + b64(u); }
  async function unpack(s) { let u = un64(s.slice(2)); if (s[1] === 'e') { const k = await aes(); u = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, k, u.slice(12))); } if (s[0] === 'z') u = await pipe(u, new DecompressionStream('gzip')); const o = JSON.parse(new TextDecoder().decode(u)); if (!obj(o)) throw new Error('shape'); return o; }

  /* ---- what both devices knew last time, kept beside the app ---- */
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('sync', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function base(v) { try { const d = await db(); return await new Promise((ok, no) => { const t = d.transaction('b', v ? 'readwrite' : 'readonly'), s = t.objectStore('b'), q = v ? s.put(v, A) : s.get(A); t.oncomplete = () => { d.close(); ok(v ? true : q.result || { r: 0 }); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); } catch (e) { return v ? false : { r: 0 }; } }

  async function call(a) { const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); try { const r = await fetch(EXEC, { method: 'POST', body: JSON.stringify(NET.body(a)), signal: c.signal }), j = await r.json(); if (j && j.err) return { err: String(j.err) }; return j && j.ok || { err: 'empty' }; } catch (e) { return { err: 'net' }; } finally { clearTimeout(t); } }
  function net() { const mine = get('mana.k');
    if (/[SKF]/.test(A)) return mine ? { body: a => ({ fn: 'sync', k: mine, a: Object.assign({ p: A }, a) }) } : null;
    if (mine) return null; const t = get('dev.t.' + A); return t ? { seal: A !== 'G', body: a => ({ fn: 'kstat', k: 'kid-coach-1', a: Object.assign({ x: 'sync', p: A, t }, a) }) } : null; }

  const settle = s => { state = s; if (s === 'ok') okAt = Date.now(); paint(); return s; };
  async function sync() {
    if (frozen) return state; if (busyNow) { again = true; return state; } NET = net(); if (!NET) return settle('off'); busyNow = true;
    try { if (NET.seal && !(window.GATE && await GATE.secret())) return settle('off'); const B = await base(); let r = PEND ? PEND.r : B.r || 0, there = PEND ? PEND.d : B.d;
      for (let i = 0; i < 4; i++) {
        let a = i ? null : await call({ r }); if (a) { if (a.err) return settle(a.err === 'net' ? 'net' : 'later'); if (a.gone || a.no) return settle('off'); if (a.d) there = await unpack(a.d); r = a.r || 0; if (!r) there = undefined; }
        const seen = print(), here = read(), all = join(B.d, here, there || {}, 0); last = seen;
        if (!there || !eq(all, there)) { const d = await pack(all); if (d.length > MAX) return settle('big'); a = await call({ r, d }); if (a.err) return settle(a.err === 'net' ? 'net' : 'later'); if (a.no && !a.r) return settle('off'); if (a.d) { there = await unpack(a.d); r = a.r; continue; } if (!a.ok) return settle('later'); r = a.r; there = all; }
        if (eq(all, here)) { await base({ r, d: there }); PEND = null; pill(false); } else { PEND = { r, d: there }; offer(); }
        return settle('ok'); }
      return settle('later');
    } catch (e) { return settle('later'); } finally { busyNow = false; if (again) { again = false; setTimeout(sync, 400); } } }

  /* ---- bringing the other device's things onto this page ---- */
  function working() { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'range') return true; if (window.speechSynthesis && speechSynthesis.speaking) return true; for (const m of document.querySelectorAll('audio,video')) if (!m.paused) return true;
    for (const f of document.querySelectorAll('iframe')) if (f.offsetWidth) return true; if (document.querySelector('dialog[open],[aria-modal=true]')) return true; const x = document.elementFromPoint(innerWidth / 2, innerHeight / 2); for (let e = x; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (c.position === 'fixed' && e.offsetHeight > innerHeight * .8) return true; } return false; }
  async function take(ask) { if (!PEND || frozen || (!ask && working())) return false; const P = PEND, B = await base(), was = {}; if (frozen || (!ask && working())) return false; keys().forEach(k => { was[k] = get(k); });
    try { write(join(B.d, read(), P.d, 0)); localStorage.setItem('syn.at', String(Date.now())); } catch (e) { Object.keys(was).forEach(k => { try { localStorage.setItem(k, was[k]); } catch (x) {} }); return false; } // no room: put everything back as it was
    frozen = true; try { Storage.prototype.setItem = function () {}; } catch (e) {} // the page still holds the older copy in memory: it may not write it back
    await base({ r: P.r, d: P.d }); location.reload(); return true; }
  function offer() { if (document.hidden) { take(); return; } if (Date.now() - opened < 9000 && !lastTouch) { take().then(d => { if (!d) pill(true); }); return; } pill(true); }
  let P = null; function pill(on) { if (!on) { if (P) P.remove(); P = null; return; } if (P) return; P = document.createElement('div'); P.id = 'syncPill'; P.setAttribute('role', 'status'); P.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(86px + env(safe-area-inset-bottom));z-index:99999;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:8px 8px 8px 18px;border-radius:999px;background:#1d1d1f;color:#fff;font:600 15px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.28)'; const s = document.createElement('span'), b = document.createElement('button'); s.textContent = 'New from your other device'; b.type = 'button'; b.textContent = 'Show'; b.style.cssText = 'all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:0 18px;border-radius:999px;background:#fff;color:#1d1d1f;font:inherit;display:flex;align-items:center'; b.onclick = async () => { b.textContent = 'One moment…'; if (!(await take(true))) b.textContent = 'Try again'; }; P.append(s, b); document.body.append(P); }

  /* ---- a line that says how it stands, with a button ---- */
  const T = { off: ['Saved on this device only.', ''], wait: ['Checking your other devices…', ''], ok: ['The same on all your devices.', 'Sync now'], net: ['No internet. Saved here, and it goes to your other devices later.', 'Try again'], later: ['Saved on this device. Your other devices could not be reached.', 'Try again'], big: ['There is too much to share, so this device keeps its own copy.', ''] };
  function row() { const d = document.createElement('div'), s = document.createElement('span'), b = document.createElement('button'); d.className = 'sync-row'; d.setAttribute('role', 'status'); d.style.cssText = 'display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;font-size:15px;line-height:1.45'; s.style.flex = '1 1 200px'; b.type = 'button'; b.style.cssText = 'all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:0 18px;border-radius:14px;border:1.5px solid currentColor;font:600 15px/1 inherit;display:flex;align-items:center';
    b.onclick = async () => { b.textContent = 'Checking…'; s.textContent = T.wait[0]; await sync(); d.paint(); if (state === 'ok') { b.textContent = 'Done'; setTimeout(() => d.paint(), 2500); } };
    d.paint = () => { const t = state === 'off' && !get('mana.k') ? ['Saved on this device only. ' + (A === 'G' ? 'Ask for a device link to share it with your other device.' : 'Ask Dad for a device link to share it with your other device.'), ''] : state === 'off' && /[JVG]/.test(A) ? ['This is a parent\u2019s device, so nothing here changes their own.', ''] : T[state] || T.wait; s.textContent = t[0] + (state === 'ok' && okAt ? ' Checked at ' + new Date(okAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + '.' : ''); b.textContent = t[1]; b.style.display = t[1] ? 'flex' : 'none'; }; d.append(s, b); d.paint(); (W.r = W.r || []).push(d); return d; }
  function paint() { (W.r || []).forEach(d => { if (d.isConnected) d.paint(); }); }

  /* ---- a page left open for days gets the newest version by itself ---- */
  async function fresh() { if (Date.now() - verAt < 9e5) return; verAt = Date.now(); try { const r = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }), v = r.ok && (r.headers.get('etag') || r.headers.get('last-modified')); if (!v) return; if (!ver) { ver = v; return; } if (v !== ver && !working() && (document.hidden || Date.now() - seenHidden < 4000)) location.reload(); } catch (e) {} }

  function start(app) { if (A || !APPS[app]) return; try { if (window.top !== window.self) return; } catch (e) { return; } A = app; C = APPS[app];
    ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(e => addEventListener(e, () => { lastTouch = Date.now(); }, { passive: true, capture: true }));
    setTimeout(sync, 900); setTimeout(fresh, 5000); let n = 0;
    setInterval(() => { if (document.hidden || frozen) return; n++; if (print() !== last) sync(); else if (n % 6 === 0) sync(); if (n % 60 === 0) fresh(); }, 15000); // something new here goes out within 15 seconds; the other device is looked at every 90
    document.addEventListener('visibilitychange', () => { if (document.hidden) { seenHidden = Date.now(); if (PEND) take(); else if (print() !== last) sync(); return; } opened = Date.now(); lastTouch = 0; seenHidden = Date.now(); sync(); fresh(); });
    addEventListener('online', sync); addEventListener('storage', e => { if (e.key === 'syn.at' && document.hidden && !frozen) { frozen = true; location.reload(); } }); }
  window.SYNC = { start, row, now: sync, join: (b, l, r) => join(b, l, r, 0), state: () => state, _: { read, print } };
})();
