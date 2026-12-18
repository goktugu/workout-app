const CACHE_NAME = 'workout-pwa-v38';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=38',
  './studio.css?v=38',
  './app.js?v=38',
  './studio.js?v=38',
  './muscles.js?v=38',
  './exercise-meta.js?v=38',
  './tips.js?v=38',
  './share-card.js?v=38',
  './manifest.json?v=38',
];
const ICON_ASSETS = [
  './icon-192.png?v=38',
  './icon-512.png?v=38',
  './apple-touch-icon.png?v=38',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Fail install if any core app shell asset fails so previous working cache stays active
      await Promise.all(
        CORE_ASSETS.map(async (url) => {
          const res = await fetch(new Request(url, { cache: 'no-cache' }));
          if (!res.ok) throw new Error(`Precache failed: ${url} (${res.status})`);
          await cache.put(url, res);
        })
      );
      await Promise.all(
        ICON_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'no-cache' }))
            .then((res) => (res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      );
    })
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
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html').then((idx) => idx || caches.match('./') || new Response('Çevrimdışı', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        })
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
      icon: './icon-192.png?v=38',
      badge: './icon-192.png?v=38',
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
  const scope = self.registration?.scope || '';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ((!scope || client.url.startsWith(scope)) && 'focus' in client) {
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
