// Offline: App-Dateien zwischenspeichern, Seite immer zuerst frisch aus dem Netz holen
const C = 'delrey-v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (r.url.includes('inbox.json')) return;   // Einträge von Claude immer frisch aus dem Netz
  if (!r.url.startsWith(self.location.origin) && !r.url.includes('fonts.g')) return;   // Sprachmodell & Bibliothek: speichert der Browser selbst
  if (r.url.includes('asr-worker.js')) { e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r))); return; }
  if (r.mode === 'navigate') { e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put('index.html', cp)); return res; }).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok && (r.url.startsWith(self.location.origin) || r.url.includes('fonts.g'))) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
});
