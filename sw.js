const ASSET_VERSION = '49';
const CACHE_NAME = `workout-pwa-v${ASSET_VERSION}`;
const FONTS_CACHE_NAME = 'kadans-fonts-v1';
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
const FONT_TIMEOUT_MS = 2500;
const FONT_ORIGINS = new Set(['https://fonts.googleapis.com', 'https://fonts.gstatic.com']);

function fetchWithTimeout(input, init = {}, timeoutMs = NETWORK_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function toCacheableResponse(res) {
  if (!res || !res.redirected) return res;
  const body = await res.arrayBuffer();
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers: new Headers(res.headers),
  });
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
          const rawRes = await fetch(new Request(url, { cache: 'no-cache' }));
          if (!rawRes.ok) throw new Error(`Precache failed: ${url} (${rawRes.status})`);
          const cleanRes = await toCacheableResponse(rawRes);
          await cache.put(url, cleanRes);
        })
      );
      await Promise.all(
        ICON_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'no-cache' }))
            .then(async (rawRes) => (rawRes.ok ? cache.put(url, await toCacheableResponse(rawRes)) : null))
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
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== FONTS_CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Google Fonts: Cache-First in persistent font cache with short timeout so lie-fi never stalls paint
  if (FONT_ORIGINS.has(url.origin)) {
    event.respondWith(
      caches.open(FONTS_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request, { ignoreVary: true });
        if (cached) return cached;
        try {
          const res = await fetchWithTimeout(event.request.url, { mode: 'cors', credentials: 'omit' }, FONT_TIMEOUT_MS);
          if (res.ok) {
            event.waitUntil(cache.put(event.request, res.clone()).catch(() => {}));
          }
          return res;
        } catch {
          return new Response('', {
            status: 504,
            statusText: 'Offline',
            headers: { 'Content-Type': url.hostname === 'fonts.googleapis.com' ? 'text/css' : 'application/octet-stream' },
          });
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Immutable versioned assets (?v=NN): cache-first with ignoreVary for instant gym/offline startup
  if (url.searchParams.has('v')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached =
          (await cache.match(event.request, { ignoreVary: true })) ||
          (await caches.match(event.request, { ignoreVary: true }));
        if (cached) return cached;
        try {
          const res = await fetchWithTimeout(event.request.url, { cache: 'no-cache' }, 5000);
          if (res.ok) {
            const cleanRes = await toCacheableResponse(res.clone());
            event.waitUntil(cache.put(event.request, cleanRes).catch(() => {}));
          }
          return res;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // Navigations: Cache-First so offline/lie-fi launches instantly and HTML always matches precached ?v=NN modules.
  // App updates are delivered atomically via sw.js ASSET_VERSION bump + install precache + controllerchange.
  if (event.request.mode === 'navigate') {
    if (!isRootNavPath(url)) return;
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached =
          (await cache.match('./index.html', { ignoreVary: true })) ||
          (await cache.match('./', { ignoreVary: true }));
        if (cached) return cached;
        try {
          const rawRes = await fetchWithTimeout(event.request.url, { cache: 'no-cache' }, NETWORK_TIMEOUT_MS);
          if (rawRes.ok) {
            const ct = (rawRes.headers.get('Content-Type') || '').toLowerCase();
            if (isRootNavPath(url) && ct.includes('text/html')) {
              const copyForCheck = rawRes.clone();
              const copyForCache = rawRes.clone();
              event.waitUntil(
                copyForCheck.text().then(async (html) => {
                  if (html.includes(`app.js?v=${ASSET_VERSION}`)) {
                    return cache.put('./index.html', await toCacheableResponse(copyForCache));
                  }
                  return null;
                }).catch(() => {})
              );
            }
            return toCacheableResponse(rawRes);
          }
          return rawRes;
        } catch {
          return new Response('Çevrimdışı', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        }
      })
    );
    return;
  }

  // Other same-origin GETs: network-first with timeout, fallback to cached copy on non-OK or offline
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request, { ignoreSearch: true, ignoreVary: true });
      try {
        const res = await fetchWithTimeout(event.request.url, { cache: 'no-cache' }, NETWORK_TIMEOUT_MS);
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
