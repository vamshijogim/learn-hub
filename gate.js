/* Device lock for the kids' apps (2026-12-23). No PIN and no shared link.
   1. A new device makes its own key pair. The private half is created "not extractable": the browser itself refuses to show or copy it.
   2. "Ask Dad" sends only the public half (a request). It opens nothing.
   3. A parent approves in the family hub: the app key is sealed to that one device (ECDH P-256, HKDF, AES-GCM).
   4. The reply works on that device only. Forwarded to anyone else it is useless.
   A parent's own device opens by itself with approve.enc.json, which only the parent's key can read.
   5. One-time link (12/26): Dad makes it in Family devices. It works once; the key inside the link never reaches the server (learn-hub/devices.js).
   6. A device Dad removes locks itself the next time it is online.
   Steps 1 to 4 work without any server and without Claude. Guide: mana-illu/AGENTS.md, "Device approval". */
window.GATE = (function () {
  'use strict';
  var LINK = '', C = null, L = null, D = document.documentElement, SEC = null, KP = null, NOTE = '', isOpen = false, onSecret = null, TE = new TextEncoder();
  try { L = window.localStorage; L.getItem('x'); } catch (e) { L = null; }
  var get = function (k) { try { return L.getItem(k); } catch (e) { return null; } }, set = function (k, v) { try { if (v == null) L.removeItem(k); else L.setItem(k, v); } catch (e) {} };
  function b64u(u) { var s = ''; u.forEach(function (c) { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function un(s) { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); }
  function cat() { var n = 0, o, a = [].slice.call(arguments); a.forEach(function (x) { n += x.length; }); o = new Uint8Array(n); n = 0; a.forEach(function (x) { o.set(x, n); n += x.length; }); return o; }
  async function sha(u) { return new Uint8Array(await crypto.subtle.digest('SHA-256', u)); }

  /* ----- this device's own key ----- */
  function db() { return new Promise(function (ok, no) { var r = indexedDB.open('gate-' + C.id, 1); r.onupgradeneeded = function () { r.result.createObjectStore('k'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
  async function idb(mode, f) { var d = await db(); return new Promise(function (ok, no) { var t = d.transaction('k', mode), q = f(t.objectStore('k')); t.oncomplete = function () { d.close(); ok(q && q.result); }; t.onerror = t.onabort = function () { d.close(); no(t.error); }; }); }
  async function pair(make) {
    if (KP) return KP;
    KP = await idb('readonly', function (s) { return s.get('dev'); }) || null;
    if (!KP && make) {
      var k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
      await idb('readwrite', function (s) { return s.put(k, 'dev'); }); KP = k;
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    }
    return KP;
  }
  async function wrapKey(priv, peerRaw, app, salt) {
    var pub = await crypto.subtle.importKey('raw', peerRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, []), bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256),
      hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: salt, info: TE.encode('gate.v1.' + app) }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function code(raw) { var h = await sha(raw), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 6; i++) s += A[h[i] & 31]; return s.slice(0, 3) + '-' + s.slice(3); }
  /* used by the family hub to make a reply for one device */
  async function seal(app, secret, devRaw) {
    var e = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), er = new Uint8Array(await crypto.subtle.exportKey('raw', e.publicKey)), iv = crypto.getRandomValues(new Uint8Array(12)),
      k = await wrapKey(e.privateKey, devRaw, app, cat(er, devRaw)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, un(secret)));
    return 'A' + app + '.' + b64u(cat(er, iv, ct));
  }
  async function unseal(txt) {
    var kp = await pair(false); if (!kp) return null;
    var b = un(txt.slice(3)), er = b.slice(0, 65), raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)), k = await wrapKey(kp.privateKey, er, C.id, cat(er, raw));
    return b64u(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(65, 77) }, k, b.slice(77))));
  }
  async function good(s) { return !!s && b64u(await sha(TE.encode(s))) === C.check; }
  /* a parent's device */
  async function parent() {
    var k = get('mana.k'); if (!k) return null;
    try { var r = await fetch('https://vamshijogim.github.io/mana-illu/approve.enc.json', { cache: 'no-cache' }), f = await r.json(), key = await crypto.subtle.importKey('raw', await sha(TE.encode('approve.v1|' + k)), 'AES-GCM', false, ['decrypt']);
      return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(f.iv) }, key, un(f.ct)))); } catch (e) { return null; }
  }
  var RX = function (t) { var m = new RegExp('A' + C.id + '\\.[\\w-]{160,180}').exec(t || ''); return m && m[0]; };
  async function accept(t) { // a reply, from the link or the paste box
    var a = RX(t), s = null; if (!a) return false;
    try { s = await unseal(a); } catch (e) { s = null; }
    if (!(await good(s))) return false;
    set('gate.' + C.id, a); SEC = Promise.resolve(s); return s;
  }
  /* ----- one-time link and the family's device list ----- */
  var DJ = null; function dev() { return DJ || (DJ = new Promise(function (ok) { if (window.DEV) return ok(window.DEV); var s = document.createElement('script'); s.src = '/learn-hub/devices.js?v=2'; s.onload = function () { ok(window.DEV || null); }; s.onerror = function () { DJ = null; ok(null); }; document.head.append(s); })); }
  var DX = /[#&]d=([0-9a-f]{64})\.([\w-]{43})(?![\w-])/;
  async function box(keyTxt, txt, openIt) { var k = await crypto.subtle.importKey('raw', un(keyTxt), 'AES-GCM', false, [openIt ? 'decrypt' : 'encrypt']); if (openIt) { var b = un(txt); return b64u(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)))); } var iv = crypto.getRandomValues(new Uint8Array(12)); return b64u(cat(iv, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, un(txt))))); }
  async function useLink(t) { // returns the app key, or a sentence that says why not
    var m = DX.exec(t), D = m && await dev(); if (!m) return 'That is not a link from Dad. Copy his whole message.'; if (!D) return 'No internet. Try again.';
    var kp; try { kp = await pair(true); } catch (e) { return 'This browser cannot keep a key. Turn off private browsing and open the link again.'; }
    var r = await D.join(m[1], C.id); if (!r) return 'Could not connect. Try again in a minute.'; if (!r.t) return 'This link was already used, or it is older than two days. Ask Dad for a new one.';
    var s = null; try { s = await box(m[2], r.p, true); } catch (e) {} if (!(await good(s))) { D.forget(C.id); return 'This link is damaged. Ask Dad for a new one.'; }
    set('gate.' + C.id, await seal(C.id, s, new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)))); SEC = Promise.resolve(s); return { s: s };
  }
  var pinged = 0; async function onList() { // tell the list this device is here; lock when Dad removed it
    if (!isOpen || Date.now() - pinged < 9e5) return; pinged = Date.now(); if (get('mana.k')) return; // a parent's own device is not on the list
    var D = await dev(); if (!D) return; var s = await secret(), h = ''; if (s) (await sha(TE.encode('dev|' + s))).forEach(function (c) { h += ('0' + c.toString(16)).slice(-2); });
    await D.self(C.id, h); if (await D.ping(C.id) !== 'gone') return;
    set('gate.' + C.id, null); set(C.dev, 'new'); try { await idb('readwrite', function (st) { return st.delete('dev'); }); } catch (e) {} location.reload();
  }
  function secret() {
    if (!SEC) SEC = (async function () {
      var s = null, a = get('gate.' + C.id);
      if (a) { try { s = await unseal(a); } catch (e) {} if (await good(s)) return s; }
      var p = await parent(); s = p && p[C.id]; return await good(s) ? s : null;
    })().catch(function () { return null; });
    return SEC;
  }

  /* ----- the lock page ----- */
  var CSS = 'html.gated.gated body>:not(#gate):not(#gate#gate#gate){display:none!important}html.gated:not(.gateup) body{visibility:hidden}#gate{min-height:100vh;display:grid;place-items:center;padding:24px;background:#f5f5f7;color:#1d1d1f;text-align:center;box-sizing:border-box;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}#gate>div{max-width:380px;width:100%}#gate h1{font-size:24px;line-height:1.25;margin:12px 0 6px;color:#1d1d1f;background:none;-webkit-text-fill-color:currentColor}#gate p{color:#515154;margin:0 0 16px;font-size:16px}#gate section{background:#fff;border-radius:18px;padding:18px;margin:0 0 12px;text-align:left}#gate h2{font-size:17px;text-transform:none;letter-spacing:0;margin:0 0 10px;color:#1d1d1f}#gate input,#gate button{font:inherit;font-size:16px;min-height:48px;border-radius:14px;box-sizing:border-box;width:100%}#gate input{border:1px solid #86868b;background:#fff;color:#1d1d1f;padding:0 14px;margin:0 0 10px}#gate button{border:0;background:#0066cc;color:#fff;font-weight:600;cursor:pointer}#gate button.q{background:none;color:#0066cc}#gate .cd{display:block;text-align:center;font:700 28px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:2px;margin:4px 0 0;color:#1d1d1f}#gate small{display:block;color:#515154;font-size:14px;margin:12px 0 0}#gate .m{min-height:24px;color:#a3260b;font-weight:600;margin:4px 0 0}#gate :focus-visible{outline:3px solid #0066cc;outline-offset:2px}';
  function el(t, a, kids) { var e = document.createElement(t); Object.keys(a || {}).forEach(function (k) { if (k === 'on') e.addEventListener(a.on[0], a.on[1]); else e.setAttribute(k, a[k]); }); [].concat(kids || []).forEach(function (x) { if (x != null) e.append(x); }); return e; }
  function say(t) { NOTE = t || ''; var m = document.getElementById('gateMsg'); if (m) m.textContent = NOTE; }
  async function page() {
    var old = document.getElementById('gate'); if (old) old.remove();
    var kp = null, req = '', cd = '';
    try { kp = await pair(true); var raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)); req = 'R' + C.id + '.' + b64u(raw); cd = await code(raw); } catch (e) {}
    var ic = el('div', { 'aria-hidden': 'true' }); ic.innerHTML = '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    var inp = el('input', { id: 'gateIn', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Reply from Dad', placeholder: 'Paste the reply here' });
    var ask = el('button', { type: 'button', id: 'gateAsk', on: ['click', async function () {
      var t = 'Dad, please approve my study app on this device.\nCheck code: ' + cd + '\n\n' + req;
      try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text: t }); say(''); ask.textContent = 'Sent. Ask again'; return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(t); } catch (e) { var a = el('textarea', { style: 'position:fixed;top:0;opacity:0' }); a.value = t; document.body.append(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); if (!ok) { say('Could not copy. Try again.'); return; } }
      ask.textContent = 'Copied. Paste it in a message to Dad';
    }] }, 'Ask Dad');
    var form = el('form', { on: ['submit', async function (e) { e.preventDefault(); var v = inp.value; if (!v.trim()) { say('Paste the reply first.'); inp.focus(); return; } say('Checking\u2026'); if (DX.test(v)) { var u = await useLink(v); return u.s ? open(u.s) : say(u); } var s = await accept(v); if (s) open(s); else say(why(v)); }] }, [inp, el('button', {}, 'Open')]);
    if (LINK) { var go = el('button', { type: 'button', id: 'gateGo', on: ['click', async function () { go.disabled = true; go.textContent = 'One moment\u2026'; var u = await useLink(LINK); if (u.s) { LINK = ''; return open(u.s); } go.disabled = false; go.textContent = 'Try again'; say(u); }] }, 'Use on this device');
      document.body.append(el('main', { id: 'gate' }, el('div', {}, [ic, el('h1', {}, 'Open ' + C.title + ' here?'), el('p', {}, 'Dad\u2019s link works once. Use it only on your own phone or laptop.'), go, el('p', { class: 'm', id: 'gateMsg', role: 'status' }, '')]))); D.classList.add('gated', 'gateup'); scrollTo(0, 0); return; }
    var box = el('main', { id: 'gate' }, el('div', {}, [ic, el('h1', {}, 'This app is private'), el('p', {}, 'It opens only on devices Dad has approved. '),
      kp ? el('section', { id: 'gateOld' }, [el('h2', {}, '1. Ask'), ask, el('small', { style: 'text-align:center' }, 'Dad checks this code:'), el('span', { class: 'cd', id: 'gateCode' }, cd)]) : null,
      kp ? el('section', {}, [el('h2', { id: 'gateH2' }, '2. Open his reply on this device'), form, el('small', { id: 'gateS2' }, 'Tap the link in his reply, or copy the whole reply and paste it here.')]) : null,
      el('p', { class: 'm', id: 'gateMsg', role: 'status' }, kp ? NOTE : 'This browser cannot keep a key. Turn off private browsing and open the page again.'),
      isOpen ? el('button', { type: 'button', class: 'q', id: 'gateBack', on: ['click', function () { hide(); }] }, 'Not now') : null]));
    document.body.append(box); D.classList.add('gated', 'gateup'); scrollTo(0, 0);
    var Q = await dev(); if (Q && box.isConnected && await Q.live()) { var g = function (i) { return document.getElementById(i); }; if (g('gateOld')) g('gateOld').remove(); if (g('gateH2')) g('gateH2').textContent = 'Have a link from Dad?'; if (g('gateIn')) { g('gateIn').placeholder = 'Paste the link here'; g('gateIn').setAttribute('aria-label', 'Link from Dad'); } if (g('gateS2')) g('gateS2').textContent = 'Tap it on this device, or copy his whole message and paste it here. Each link works once.'; } // with the device list there is nothing to ask
  }
  function why(t) { if (RX(t)) return 'This reply is for a different device or browser. On an iPhone, the Home Screen icon and Safari count as two: ask from the one you want to use.'; if (/[#&]k(=|%3D)/i.test(t)) return 'That old link no longer works. Tap Ask Dad.'; return 'That is not a reply from Dad. Copy his whole message.'; }
  function hide() { D.classList.remove('gated', 'gateup'); var g = document.getElementById('gate'); if (g) g.remove(); }
  function shell() { isOpen = true; setTimeout(onList, 4000); set(C.dev, 'ok'); document.title = C.title; hide(); }
  function open(s) { NOTE = ''; shell(); if (s && onSecret) onSecret(s); }
  async function fromLink() { // returns true when the address held something for us
    var h = ''; try { h = decodeURIComponent(location.hash || ''); } catch (e) { h = location.hash || ''; }
    if (DX.test(h)) { LINK = h; try { history.replaceState(null, '', location.pathname); } catch (e) {} if (isOpen && await secret()) { LINK = ''; return true; } page(); return true; } // waits for one tap, so a preview or the wrong browser does not use it up
    if (!/[#&][ak]=/.test(h)) return false;
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    var s = /[#&]a=/.test(h) ? await accept(h) : null; if (s) { open(s); return true; }
    if (/[#&]a=/.test(h) || !isOpen) NOTE = why(h); return false;
  }
  function init(c) {
    C = c; var st = el('style'); st.textContent = CSS; document.head.append(st);
    addEventListener('hashchange', async function () { if (/[#&][akd]=/.test(location.hash) && !(await fromLink()) && NOTE && !(await secret())) page(); });
    if (!get(c.dev)) set(c.dev, c.inUse && c.inUse(get) ? 'ok' : 'new'); // decided once, before the app saves anything
    if (get(c.dev) === 'ok') shell(); else D.classList.add('gated');
    READY = (async function () { if (await fromLink()) return; var s = await secret(); if (s) { if (!isOpen) open(null); } else if (!isOpen || NOTE) page(); })();
  }
  var READY = null;
  return { init: init, box: box, sha: sha, b64u: b64u, seal: seal, code: code, un: un, parent: parent,
    secret: async function () { await READY; return secret(); }, onSecret: function (f) { onSecret = f; }, show: function () { NOTE = ''; page(); },
    forget: function () { set('gate.' + C.id, null); SEC = null; } };
})();
