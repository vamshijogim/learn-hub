/* Keeps an app opening when the internet, or the site itself, is down (2026-12-24). Used by every app: each sw.js sets KEEP and loads this file.
   Newest version first; the copy saved on this device only when the network fails or takes over 8 seconds. Only this site's own public files are kept.
   Never kept: sound files (too big) and anything from another site, so no family data, no AI answers. */
var C = 'keep-' + (self.KEEP || 'app') + '-1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (K) { return Promise.all(K.filter(function (k) { return k !== C && (k.indexOf('keep-' + self.KEEP) === 0 || (self.OLD && self.OLD.test(k))); }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) { // the page lists the files it already loaded, so the first visit is kept too
  if (!e.data || !Array.isArray(e.data.keep)) return; e.waitUntil(caches.open(C).then(function (c) { return Promise.all(e.data.keep.slice(0, 200).map(function (u) { var x = new URL(u, self.location.href); if (x.origin !== self.location.origin || /\.(mp3|wav|m4a|mp4|onnx|bin)$/.test(x.pathname)) return; return fetch(x.href).then(function (r) { if (r.ok) return c.put(x.origin + x.pathname, r); }).catch(function () {}); })); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin || /\.(mp3|wav|m4a|mp4)$/.test(u.pathname) || r.headers.has('range')) return;
  var key = u.origin + u.pathname, nav = r.mode === 'navigate';
  e.respondWith(caches.open(C).then(function (c) {
    var net = fetch(r, nav ? undefined : { cache: 'no-cache' }).then(function (a) { if (a.ok && a.type === 'basic') c.put(key, a.clone()).catch(function () {}); return a; });
    return c.match(key).then(function (old) { if (!old) return net; var bad = function (a) { return a && a.status < 500 ? a : old.clone(); };
      return Promise.race([net.then(bad, function () { return old.clone(); }), new Promise(function (ok) { setTimeout(function () { ok(old.clone()); }, 8000); })]); });
  }));
});
