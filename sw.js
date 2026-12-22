// Offline und bei schlechtem Netz: Die App startet immer. Die frische Seite hat Vorrang, aber nur, solange das Netz schnell genug antwortet.
const C = 'delrey-v6', WAIT = 2500;
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('delrey-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (!r.url.startsWith(self.location.origin)) return;
  // Einträge von Claude und die Prüfung auf eine neue Version immer direkt aus dem Netz, ohne sie zu speichern
  if (r.url.includes('inbox.json') || r.cache === 'no-store') return;
  if (r.mode === 'navigate') {
    const net = fetch(r.url, { cache: 'no-cache' }).then(res => { if (!res.ok) return null; const cp = res.clone(); return caches.open(C).then(c => c.put('index.html', cp)).then(() => res); });
    e.waitUntil(net.catch(() => {}));   // auch wenn die gespeicherte Seite schneller war: die neue für das nächste Mal holen
    e.respondWith(caches.match('index.html').then(old => old
      ? Promise.race([net, new Promise(ok => setTimeout(() => ok(null), WAIT))]).catch(() => null).then(res => res || old)
      : net.then(res => res || fetch(r))));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
});
// Bilder der Gerichte und Gyms in Ruhe vorladen, damit sie auch offline da sind
self.addEventListener('message', e => {
  const L = e.data && e.data.warm; if (!Array.isArray(L)) return;
  e.waitUntil(caches.open(C).then(async c => { for (const u of L) { try { if (!(await c.match(u))) { const res = await fetch(u); if (res.ok) await c.put(u, res); } } catch (x) { return; } } }));
});
