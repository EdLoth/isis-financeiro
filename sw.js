const cacheName = 'isis-shell-v11';
const fontCache = 'isis-fonts-v1';
const shell = ['./', './index.html', './sync.js', './manifest.webmanifest', './icon-192.png', './icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => (key.startsWith('isis-shell-') && key !== cacheName) || (key.startsWith('isis-fonts-') && key !== fontCache))
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Fontes do Google: usa a cópia guardada e atualiza em segundo plano, para o app abrir sem internet.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.open(fontCache).then(async cache => {
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || network;
    }));
    return;
  }
  if (!shell.some(path => new URL(path, self.registration.scope).href === request.url)) return;
  event.respondWith(fetch(request).catch(() => caches.match(request)));
});
