const CACHE_NAME = 'daystart-shell-v23';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './capy/icon.png', './capy/capy-thermo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    // The first navigation isn't controlled yet. Include Vite's hashed JS/CSS now.
    const html = await (await cache.match('./index.html')).text();
    const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+\.(?:js|css))"/g)];
    await cache.addAll(assets.map(match => match[1]));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('daystart-shell-') && k !== CACHE_NAME)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // Forecast freshness is managed separately. Never substitute HTML for data or scripts.
  if (request.url.startsWith(new URL('./data/', self.registration.scope).href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        const key = request.mode === 'navigate' ? './index.html' : request;
        await cache.put(key, response.clone()).catch(() => undefined);
      }
      return response;
    } catch {
      const key = request.mode === 'navigate' ? './index.html' : request;
      return (await cache.match(key)) || Response.error();
    }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
      return undefined;
    })
  );
});
