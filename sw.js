const CACHE_NAME = 'workout-pwa-v36';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=36',
  './studio.css?v=36',
  './app.js?v=36',
  './studio.js?v=36',
  './muscles.js?v=36',
  './exercise-meta.js?v=36',
  './tips.js?v=36',
  './share-card.js?v=36',
  './manifest.json?v=36',
  './icon-192.png?v=36',
  './icon-512.png?v=36',
  './apple-touch-icon.png?v=36'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'no-cache' }))
            .then((res) => (res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok && event.request.method === 'GET') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request).then((cached) =>
          cached || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)
        )
      )
  );
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'KADANS · Süre Doldu!',
    body: 'Dinlenme bitti, sıradaki sete hazırsın.',
    tag: 'kadans-rest',
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        data = {
          title: String(parsed.title || data.title),
          body: String(parsed.body || data.body),
          tag: String(parsed.tag || data.tag),
        };
      }
    }
  } catch {
    try {
      const txt = event.data?.text();
      if (txt) data.body = txt;
    } catch {}
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: './icon-192.png?v=36',
      badge: './icon-192.png?v=36',
      tag: data.tag,
      renotify: true,
      vibrate: [140, 80, 140],
      data: { url: './' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
