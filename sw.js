// Study Notes as an app: always fetch the newest version first; use the saved copy only when offline. Audio is never cached here (too big).
const C='sn-v3';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||/\.(mp3|wav|m4a)$/.test(u.pathname)||r.headers.has('range'))return;
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok&&!u.search){const c=res.clone();caches.open(C).then(k=>k.put(r,c))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))))});
