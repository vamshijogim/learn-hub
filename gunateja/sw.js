/* Gunateja's app without internet: newest file first, the last good copy when offline. Voices are kept once played. */
const C = 'gunateja-1', CORE = ['./', '../speak/speak.js?v=2', '../devices.js?v=2', '../notes.js?v=1', '../speak/lines.json', '../speak/voice/index.json', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^(gunateja|speak)-/.test(x) && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/voice\/[0-9a-f]{16}\.mp3$/.test(u.pathname)) { e.respondWith(caches.open(C).then(async c => { const h = await c.match(u.pathname); if (h) return h; const r = await fetch(u.pathname); if (r.status === 200) c.put(u.pathname, r.clone()); return r; })); return; }
  e.respondWith(fetch(e.request).then(r => { if (r.status === 200) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())))); });
