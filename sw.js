/* sibeha.com app: network first, cached copy only when offline (2026-12-09T17:31:45.677Z) */
const C='sibeha-v1', HOME='/fr/';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.add(HOME)).catch(()=>{})); self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin) return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&(r.mode==='navigate'||/\/assets\//.test(r.url))){const cp=res.clone(); caches.open(C).then(c=>c.put(r,cp));} return res;})
    .catch(()=>caches.match(r,{ignoreSearch:r.mode==='navigate'}).then(m=>m||(r.mode==='navigate'?caches.match(HOME):Response.error()))));});
