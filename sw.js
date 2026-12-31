const CACHE="pnl-v1.8";
const FILES=["./","index.html","style.css","app.js","extra.js","fo-design.js?v=12","manifest.webmanifest","pnl-192.png","pnl-512.png"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
// Network first, so a new version shows as soon as you are online. Cache is only the offline fallback.
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  const key=r.mode==="navigate"?"index.html":r;
  e.respondWith(
    fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(key,cp))}return res})
    .catch(()=>caches.match(key).then(m=>m||caches.match("index.html")))
  );
});
