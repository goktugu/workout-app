const CACHE_NAME = 'workout-pwa-v41';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=41',
  './studio.css?v=41',
  './app.js?v=41',
  './studio.js?v=41',
  './muscles.js?v=41',
  './exercise-meta.js?v=41',
  './tips.js?v=41',
  './share-card.js?v=41',
  './manifest.json?v=41',
];
const ICON_ASSETS = [
  './icon-192.png?v=41',
  './icon-512.png?v=41',
  './apple-touch-icon.png?v=41',
];
const NETWORK_TIMEOUT_MS = 3000;

function fetchWithTimeout(request, init = {}, timeoutMs = NETWORK_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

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

  // Immutable versioned assets (?v=NN): cache-first for instant gym startup even on lie-fi
  if (url.searchParams.has('v')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        try {
          const res = await fetchWithTimeout(event.request, { cache: 'no-cache' }, 5000);
          if (res.ok) cache.put(event.request, res.clone());
          return res;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // Navigations: network-first with 3s timeout, canonical cache key (no query-string cache bloat)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const res = await fetchWithTimeout(event.request, { cache: 'no-cache' }, NETWORK_TIMEOUT_MS);
          if (res.ok) {
            cache.put('./index.html', res.clone());
            return res;
          }
          const fallback = (await cache.match('./index.html')) || (await cache.match('./'));
          return fallback || res;
        } catch {
          const fallback = (await cache.match('./index.html')) || (await cache.match('./'));
          return fallback || new Response('Çevrimdışı', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        }
      })
    );
    return;
  }

  // Other same-origin GETs: network-first with timeout, fallback to cached copy on non-OK or offline
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      try {
        const res = await fetchWithTimeout(event.request, { cache: 'no-cache' }, NETWORK_TIMEOUT_MS);
        if (res.ok) return res;
        return cached || res;
      } catch {
        return cached || new Response('', { status: 504, statusText: 'Offline' });
      }
    })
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
      icon: './icon-192.png?v=41',
      badge: './icon-192.png?v=41',
      tag: data.tag,
      renotify: true,
      vibrate: [140, 80, 140],
      data: { url: './' },
    })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    try {
      const appKey = event.oldSubscription?.options?.applicationServerKey;
      if (appKey) {
        await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appKey,
        });
      }
    } catch {}
  })());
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
