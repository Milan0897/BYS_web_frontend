const CACHE_NAME = 'bys-static-v1';
const STATIC_ASSETS = [
  'manifest.json',
  'assets/app_launcher_icon.png',
  'assets/bys_home_logo.png',
  'css/app.css',
  'css/button-theme.css?v=2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(STATIC_ASSETS).catch(() => {})
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;

  // Never cache API calls or non-same-origin dynamic responses
  if (req.url.includes('/api/') || req.url.includes('onrender.com')) {
    e.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  // Network-first for HTML & app files, with cache fallback when offline
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && req.url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
