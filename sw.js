// Cache para funcionar offline. Mude a versão ao publicar uma atualização.
const CACHE = 'meus-pets-v81';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'extras.js', 'icons.js', 'qrcode.js', 'auth.js', 'voz-frases.js', 'voz.js', 'voz.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-splash-512.png', 'icon-maskable-512.png', 'logo-topo.png', 'inicial.json', 'a11y.js', 'a11y.css', 'i18n.js', 'i18n/en.js', 'aniversario-frases.js', 'celebrar.js', 'sintomas.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
let slowUntil = 0;
// Rede primeiro (pega atualizações), cache se estiver offline ou se a internet demorar mais de 3 s.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // links com ?algo (ex.: ?v=, ?dar=) guardam no cache como a página sem o ?algo, para o cache não crescer à toa
  const key = url.search && (e.request.mode === 'navigate' || url.pathname.endsWith('/')) ? new Request(url.origin + url.pathname) : e.request;
  const net = fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); }
    return res;
  });
  const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'));
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done && r) { done = true; resolve(r); } };
    // se a internet acabou de se mostrar lenta, os outros arquivos já vêm direto do cache (e atualizam por trás)
    const wait = Date.now() < slowUntil ? 0 : 3000;
    const timer = setTimeout(() => { slowUntil = Date.now() + 15000; fromCache().then(finish); }, wait);
    net.then((r) => { clearTimeout(timer); finish(r); }).catch(() => { clearTimeout(timer); fromCache().then((r) => finish(r || Response.error())); });
  }));
  e.waitUntil(net.catch(() => {}));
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
