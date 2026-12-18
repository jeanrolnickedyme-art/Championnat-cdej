// Service worker : tout le site est mis en cache à l'installation => 100 % hors ligne.
// __VERSION__ et la liste PRECACHE sont remplis automatiquement par gen-sw.js après le build.
const CACHE = 'fcm-__VERSION__';
const PRECACHE = [/*FILES*/];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Le cache répond tout de suite (même avec un réseau lent ou absent) ; le réseau met le cache à jour en arrière-plan.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const reseau = fetch(e.request).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); }
      return r;
    }).catch(() => null);
    return hit || reseau.then(r => r || caches.match('./'));
  }));
});
