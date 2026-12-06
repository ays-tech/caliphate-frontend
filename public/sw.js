// ── Cache names — bump version to force SW update ─────────────────────
const CACHE_VERSION = 'makhtaba-v6';
const API_CACHE     = 'makhtaba-api-v6';
const IMG_CACHE     = 'makhtaba-img-v6';

// ── Backend API origin — passed by ServiceWorkerRegistrar as ?api=<url> ─
const API_ORIGIN = (() => {
  try {
    const raw = new URL(self.location.href).searchParams.get('api');
    return raw ? new URL(raw).origin : self.location.origin;
  } catch {
    return self.location.origin;
  }
})();
const API_HOST = new URL(API_ORIGIN).hostname;

// Assets to pre-cache immediately on install
const PRECACHE = [
  '/',
  '/books',
  '/scholars',
  '/about',
  '/contact',
  '/offline.html',
  '/manifest.json',
];

// ── Install ────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE).catch(() => {}))
    // No skipWaiting() here — a new version waits until the user taps
    // "Update now" (SKIP_WAITING message below) or all tabs are closed.
  );
});

// ── Activate — purge all old cache versions ────────────────────────────
self.addEventListener('activate', (event) => {
  const keep = [CACHE_VERSION, API_CACHE, IMG_CACHE];
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => !keep.includes(k)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim()) // take control of all open tabs
  );
});

// ── Fetch ──────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only handle GET requests
  if (req.method !== 'GET') return;

  // Only handle same-origin + known cross-origin (media images)
  const isSameOrigin = url.origin === self.location.origin;
  const isApiOrigin  = url.origin === API_ORIGIN;
  const isMedia      = url.hostname === API_HOST ||
                       url.hostname.includes('r2.dev') ||
                       url.hostname.includes('cloudflarestorage.com');
  if (!isSameOrigin && !isMedia) return;

  // ── 1. API calls — network first, SHORT timeout, fall back to cache ──
  //    Public list endpoints: books, scholars, events
  //    These should always show fresh data. Cache is only for offline.
  //    Authenticated requests are never cached (per-user data).
  if ((isSameOrigin || isApiOrigin) && url.pathname.startsWith('/api/')) {
    if (req.headers.get('Authorization')) return;
    event.respondWith(networkFirst(req, API_CACHE, 4000));
    return;
  }

  // ── 2. Images (scholar photos, book covers) — cache first ────────────
  //    Images rarely change. Serve from cache, update in background.
  const isImage = req.destination === 'image' ||
                  url.pathname.includes('/media/') ||
                  url.pathname.includes('/uploads/') ||
                  isMedia;
  if (isImage) {
    event.respondWith(cacheFirst(req, IMG_CACHE));
    return;
  }

  // ── 3. Page navigation — NETWORK FIRST ────────────────────────────────
  //    This is the key fix for stale data. Always try network first.
  //    Only use cache if genuinely offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            caches.open(CACHE_VERSION)
              .then((cache) => cache.put(req, res.clone()))
              .catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          // Offline: try cached page, then cached homepage, then offline page
          const cached = await caches.match(req) ||
                         await caches.match('/') ||
                         await caches.match('/offline.html');
          return cached || new Response('Offline', { status: 503 });
        })
    );
    return;
  }

  // ── 4. Content-hashed build files — stale-while-revalidate ────────────
  //    /_next/static/* names change with every build, so a cached copy is never stale.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/fonts/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(staleWhileRevalidate(req, CACHE_VERSION));
    return;
  }

  // ── 5. Everything else (Next.js page data "?_rsc=", manifest, …) — network first ──
  //    These keep the same URL across deploys; serving them from cache showed old
  //    pages after an update. Cache is only a fallback for offline use.
  event.respondWith(networkFirst(req, CACHE_VERSION, 4000));
});

// ── Cache strategies ───────────────────────────────────────────────────

// Network first with timeout — if network is slow, fall back to cache
async function networkFirst(req, cacheName, timeoutMs) {
  const cache      = await caches.open(cacheName);
  const controller = new AbortController();
  const timeoutId  = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(req, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch {
    clearTimeout(timeoutId);
    const cached = await cache.match(req);
    if (cached) return cached;
    return new Response(
      JSON.stringify({ error: 'Offline', cached: false }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// Cache first — serve cached immediately, fetch in background to update
async function cacheFirst(req, cacheName) {
  const cache  = await caches.open(cacheName);
  const cached = await cache.match(req);
  if (cached) {
    // Update cache in background
    fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
    }).catch(() => {});
    return cached;
  }
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch {
    return new Response('Image not available offline', { status: 503 });
  }
}

// Stale-while-revalidate — serve cache, update in background
async function staleWhileRevalidate(req, cacheName) {
  const cache  = await caches.open(cacheName);
  const cached = await cache.match(req);

  const fetchPromise = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);

  return cached || (await fetchPromise) ||
    new Response('Offline', { status: 503 });
}

// ── Push notifications ─────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let data;
  try { data = event.data.json(); }
  catch { data = { title: 'CaliphateMakhtaba', body: event.data.text() }; }

  event.waitUntil(
    self.registration.showNotification(data.title || 'CaliphateMakhtaba', {
      body:    data.body   || '',
      icon:    data.icon   || '/icons/web-app-manifest-192x192.png',
      badge:   data.badge  || '/icons/web-app-manifest-192x192.png',
      tag:     data.tag    || 'makhtaba',
      data:    { url: data.url || '/' },
      vibrate: [100, 50, 100],
      actions: [
        { action: 'open',    title: 'Open' },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;
  const targetUrl = event.notification.data?.url || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ('focus' in client) {
            client.focus();
            if ('navigate' in client) client.navigate(targetUrl);
            return;
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      })
  );
});

// ── Auto-update subscription when browser rotates keys ────────────────
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    self.registration.pushManager
      .subscribe({
        userVisibleOnly:      true,
        applicationServerKey: event.oldSubscription?.options?.applicationServerKey,
      })
      .then((sub) =>
        fetch(`${API_ORIGIN}/api/push/subscribe`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(sub),
        })
      )
      .catch(() => {})
  );
});

// ── Handle SKIP_WAITING message from the update toast ─────────────────
// When user taps "Update now", we tell the waiting SW to take over
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
