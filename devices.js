/* devices.js: the family's device list, the device's side (12/26). Pairs with mana-illu/addons/devices.js (the parent's list) and the dev* functions in the family script.
   A parent makes a link that works once. The device keeps a random token; a removed device learns it the next time it is online.
   DEV.join(code, app) -> {t, p, a} or {no} ; DEV.ping(app) -> 'ok' | 'gone' | '' ; DEV.self(app, proof) puts a device that was already open on the list ; DEV.live() -> true once the family script knows devices ; DEV.menu() -> food choices ; DEV.pick({key: value or null}) -> dishes chosen on this device.
   Before the family script knows these calls, every answer is '' or null and nothing changes. */
window.DEV = window.DEV || (function () {
  'use strict';
  var EXEC = 'https://script.google.com/macros/s/AKfycbwR8BylWQUPSCn4SeTaqmNos7EBIyGoUhjiutBlzo7NGHrFgv0JeztKf9m_AgAXDrdi/exec';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } } function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function kind() { var u = navigator.userAgent, d = /iPad|Macintosh.*Mobile/.test(u) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android phone' : 'Android tablet') : /Windows/.test(u) ? 'Windows laptop' : /Mac/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : 'Computer', b = /Edg/.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung browser' : /CriOS|Chrome/.test(u) ? 'Chrome' : /Firefox|FxiOS/.test(u) ? 'Firefox' : 'Safari'; return d + ', ' + (navigator.standalone || matchMedia('(display-mode:standalone)').matches ? 'app icon' : b); }
  async function call(fn, a) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 20000); try { var r = await (await fetch(EXEC, { method: 'POST', body: JSON.stringify({ fn: 'kstat', k: 'kid-coach-1', a: Object.assign({ x: fn }, a) }), signal: c.signal })).json(); return r && r.ok || null; } catch (e) { return null; } finally { clearTimeout(t); } }
  var K = function (app) { return 'dev.t.' + app; };
  return { kind: kind, token: function (app) { return get(K(app)); }, forget: function (app) { set(K(app), null); },
    join: async function (code, app) { if (!/^[0-9a-f]{64}$/.test(code || '')) return { no: 1 }; var r = await call('devJoin', { c: code, a: app, u: kind(), o: get(K(app)) || '' }); if (r && r.t) set(K(app), r.t); return r; },
    live: async function () { return !!(await call('devPing', { t: '0' })); },
    self: async function (app, proof) { var old = get(K(app)), mark = old && old.slice(0, 8) + (proof ? 'p' : 'w'); if (old && get(K(app) + '.p') === mark) return true; var r = await call('devSelf', { a: app, pr: proof || '', u: kind(), o: old || '' }); if (r && r.t) set(K(app) + '.p', r.t.slice(0, 8) + (proof ? 'p' : 'w')); if (r && r.t) set(K(app), r.t); return !!(r && r.t); },
    ping: async function (app) { var t = get(K(app)); if (!t) return ''; var r = await call('devPing', { t: t, u: kind() }); if (r && r.gone) { set(K(app), null); return 'gone'; } if (r && r.no) { set(K(app), null); return ''; } return r && r.ok ? 'ok' : ''; },
    menu: async function () { var t = get(K('G')); if (!t) return null; var r = await call('menu', { t: t }); if (r && r.gone) { set(K('G'), null); return { gone: 1 }; } return r && r.f ? r : null; },
    pick: async function (f) { var t = get(K('G')); if (!t) return null; var r = await call('pick', { t: t, f: f }); return r && r.ok != null ? r : null; } };
})();
