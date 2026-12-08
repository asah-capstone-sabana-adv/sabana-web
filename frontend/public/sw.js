const CACHE_VERSION = 'sabana-static-v105';
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/theme-init.js',
  '/manifest.webmanifest',
  '/favicon-sabana.svg',
  '/sabana-logo.svg',
  '/icons/pwa-192x192.png',
  '/icons/pwa-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL_URLS)).catch(() => undefined)
  );
  // Jangan panggil skipWaiting() di sini agar tab yang sedang aktif tidak putus mendadak.
  // Update diaktifkan saat user menekan "Muat Ulang" (message SKIP_WAITING) atau semua tab ditutup.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API endpoints MUST always bypass SW cache to keep stock, orders, and JWT fresh
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Navigation requests: Network-first with cached index.html fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Static assets & product images: Stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
