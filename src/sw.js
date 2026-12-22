// Dibuat otomatis oleh scripts/build.mjs. Nama cache berubah tiap ada file yang berubah.
const CACHE = 'elevup-__VERSION__', FILES = __FILES__;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('elevup-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'pasang') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // data selalu langsung ke server
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request.mode === 'navigate' ? '/' : u.pathname); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok && u.pathname.startsWith('/vendor/')) c.put(u.pathname, r.clone()); return r;
  })());
});
