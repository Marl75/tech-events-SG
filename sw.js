// Réseau d'abord, copie locale si hors connexion. Le préfixe évite de toucher au cache des autres applis du même site.
const PRE = 'tech-events-sg-', CACHE = PRE + 'v3';
const FILES = ['./', 'index.html', 'style.css', 'logic.js', 'app.js', 'events.json', 'manifest.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => { const c = await caches.open(CACHE); try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; } catch { return (await c.match(e.request, { ignoreSearch:true })) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error()); } })());
});
