// Cache para funcionar offline. Mude a versão ao publicar uma atualização.
const CACHE = 'meus-pets-v61';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'extras.js', 'icons.js', 'qrcode.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'logo-96.png', 'inicial.json'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Rede primeiro (pega atualizações), cache se estiver offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const dar = e.action === 'dar' && d.dar ? d.dar : '';
  const url = dar ? './?dar=' + encodeURIComponent(dar) + '#home' : (d.url || './#agenda');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs[0];
    if (c) { if (dar) c.postMessage({ dar }); else if (d.url && c.navigate) c.navigate(d.url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
