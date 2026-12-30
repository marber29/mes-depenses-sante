// Version « un seul fichier » : index.html est redemandé à chaque ouverture, sinon la copie gardée sert hors ligne.
const APP = 'simple-app-1', LECTURE = 'simple-lecture-1';
const FICHIERS = ['./', 'manifest.json', 'icone.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  if (q.mode === 'navigate') {
    const neuf = fetch('./', { cache: 'no-cache' }).then(async (r) => { if (r.ok) await (await caches.open(APP)).put('./', r.clone()); return r; });
    e.waitUntil(neuf.catch(() => {}));
    e.respondWith((async () => {
      const garde = await caches.match('./', { cacheName: APP });
      if (!garde) return neuf;
      const r = await Promise.race([neuf.catch(() => null), new Promise((f) => setTimeout(f, 3000, null))]);
      return r?.ok ? r : garde;
    })());
    return;
  }
  e.respondWith((async () => {
    const r = (await caches.match(q)) ?? (await fetch(q));
    if (r.ok && !r.bodyUsed && /\.(js|gz)$/.test(new URL(q.url).pathname)) await (await caches.open(LECTURE)).put(q, r.clone()).catch(() => {});
    return r;
  })());
});
