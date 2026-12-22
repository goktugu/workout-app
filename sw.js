const ASSET_VERSION = '47';
const CACHE_NAME = `workout-pwa-v${ASSET_VERSION}`;
const CORE_ASSETS = [
  './',
  './index.html',
  `./styles.css?v=${ASSET_VERSION}`,
  `./studio.css?v=${ASSET_VERSION}`,
  `./apex.css?v=${ASSET_VERSION}`,
  `./app.js?v=${ASSET_VERSION}`,
  `./analytics.js?v=${ASSET_VERSION}`,
  `./sync.js?v=${ASSET_VERSION}`,
  `./storage-idb.js?v=${ASSET_VERSION}`,
  `./ai.js?v=${ASSET_VERSION}`,
  `./studio.js?v=${ASSET_VERSION}`,
  `./apex.js?v=${ASSET_VERSION}`,
  `./muscles.js?v=${ASSET_VERSION}`,
  `./exercise-meta.js?v=${ASSET_VERSION}`,
  `./tips.js?v=${ASSET_VERSION}`,
  `./share-card.js?v=${ASSET_VERSION}`,
  `./manifest.json?v=${ASSET_VERSION}`,
];
const ICON_ASSETS = [
  `./icon-192.png?v=${ASSET_VERSION}`,
  `./icon-512.png?v=${ASSET_VERSION}`,
  `./apple-touch-icon.png?v=${ASSET_VERSION}`,
];
const NETWORK_TIMEOUT_MS = 3000;

function fetchWithTimeout(request, init = {}, timeoutMs = NETWORK_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

function isRootNavPath(url) {
  try {
    const scopePath = new URL(self.registration.scope).pathname;
    const normScope = scopePath.endsWith('/') ? scopePath : `${scopePath}/`;
    return url.pathname === normScope || url.pathname === `${normScope}index.html` || url.pathname === normScope.slice(0, -1);
  } catch {
    return url.pathname === '/' || url.pathname.endsWith('/index.html');
  }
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
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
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
          if (res.ok) {
            event.waitUntil(cache.put(event.request, res.clone()).catch(() => {}));
          }
          return res;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // Navigations: network-first with 3s timeout; only cache root HTML matching current asset version
  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const res = await fetchWithTimeout(event.request, { cache: 'no-cache' }, NETWORK_TIMEOUT_MS);
          if (res.ok) {
            const ct = (res.headers.get('Content-Type') || '').toLowerCase();
            if (isRootNavPath(url) && ct.includes('text/html')) {
              const copyForCheck = res.clone();
              const copyForCache = res.clone();
              event.waitUntil(
                copyForCheck.text().then((html) => {
                  if (html.includes(`app.js?v=${ASSET_VERSION}`)) {
                    return cache.put('./index.html', copyForCache);
                  }
                  return null;
                }).catch(() => {})
              );
            }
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
    self.registration
      .showNotification(data.title, {
        body: data.body,
        icon: `./icon-192.png?v=${ASSET_VERSION}`,
        badge: `./icon-192.png?v=${ASSET_VERSION}`,
        tag: data.tag,
        renotify: true,
        vibrate: [140, 80, 140],
        data: { url: './' },
      })
      .catch(() =>
        self.registration.showNotification(data.title, {
          body: data.body,
          tag: data.tag,
          data: { url: './' },
        })
      )
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    let newSub = event.newSubscription || null;
    try {
      const appKey = event.oldSubscription?.options?.applicationServerKey;
      if (!newSub && appKey) {
        newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appKey,
        });
      }
    } catch {}
    try {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const subJson = newSub && typeof newSub.toJSON === 'function' ? newSub.toJSON() : null;
      for (const client of clients) {
        client.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED', subscription: subJson });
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
