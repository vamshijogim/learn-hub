/* textsize.js: one text size for every family app on this device (12/26). All the apps share one web address, so a choice made in one is there in the others.
   window.TSIZE = { get, set, html }. It enlarges the whole page, so buttons grow with the words. Nothing is sent. */
(function () {
  'use strict';
  var K = 'mana.tsize', L = [[1, 'Normal'], [1.12, 'Large'], [1.25, 'Largest']], R = document.documentElement;
  function get() { try { var v = +localStorage.getItem(K); return L.some(function (x) { return x[0] === v; }) ? v : 1; } catch (e) { return 1; } }
  function put() { var v = window.top === window.self ? get() : 1; /* a page inside another page is already enlarged by it */ R.style.zoom = v === 1 ? '' : v; R.style.setProperty('--tz', v); R.classList.toggle('tz-big', v > 1); [].forEach.call(document.querySelectorAll('[data-tsize]'), function (b) { var on = +b.dataset.tsize === v; b.setAttribute('aria-pressed', String(on)); b.style.background = on ? '#0a5fc2' : 'rgba(120,120,128,.18)'; b.style.color = on ? '#fff' : 'inherit'; }); }
  function set(v) { try { if (+v === 1) localStorage.removeItem(K); else localStorage.setItem(K, String(+v)); } catch (e) {} put(); }
  function row() { var d = document.createElement('div'), v = get(); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Text size'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0';
    L.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.dataset.tsize = x[0]; b.textContent = x[1]; b.style.cssText = 'min-height:46px;padding:8px 16px;border-radius:14px;border:0;font-weight:600;font-family:inherit;cursor:pointer;font-size:' + Math.round(15 * x[0]) + 'px'; d.append(b); });
    setTimeout(put, 0); return d; }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tsize]'); if (b) set(b.dataset.tsize); });
  window.addEventListener('storage', function (e) { if (e.key === K) put(); }); put();
  window.TSIZE = { get: get, set: set, row: row, html: function () { return row().outerHTML; }, put: put };
})();
