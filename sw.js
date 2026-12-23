// Keeps the app's own files on the phone so Purrdex opens fast and can be installed.
// Only this site's files are cached. Data, photos and map tiles always come from the network.
const CACHE = 'fieldmark-v15';
const FILES = ['./', 'index.html', 'style.css', 'config.js', 'app.js', 'data.js', 'duel.js', 'duel-data.js', 'duel.css', 'icons.js', 'policy.js', 'manifest.webmanifest',
  'vendor/supabase.js', 'vendor/leaflet.js', 'vendor/leaflet.css',
  'fonts/jetbrains-mono-latin-400-normal.woff2', 'fonts/jetbrains-mono-latin-500-normal.woff2', 'fonts/jetbrains-mono-latin-700-normal.woff2', 'fonts/jetbrains-mono-latin-800-normal.woff2',
  'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Network first, so updates show up straight away; fall back to the saved copy when offline.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(cc => cc.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

// Phone notifications. The server only sends a title, a short line and which screen to open.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  e.waitUntil(self.registration.showNotification(String(d.title || 'Purrdex').slice(0, 80), {
    body: String(d.body || '').slice(0, 160), tag: d.tag || undefined, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { open: String(d.open || '') }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const open = (e.notification.data && e.notification.data.open) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list[0];
    if (c) { c.postMessage({ open }); return c.focus(); }
    return self.clients.openWindow('./' + (open ? '?open=' + encodeURIComponent(open) : ''));
  }));
});
