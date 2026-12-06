const CACHE_NAME = 'murajaati-v4-offline';
const APP_SHELL = [
  './', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './quran-data.json', './curriculum-iraq.json', './vendor/tailwindcss.js', './vendor/lucide.min.js',
  './vendor/pdf.min.js', './vendor/pdf.worker.min.js',
  './curriculum/grade4/reading-arabic-grade4.pdf', './curriculum/grade4/reading-arabic-grade4.txt'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  // Do not intercept CDN/API requests. Returning index.html for those
  // requests breaks fonts, scripts, PDF.js and Quran API responses offline.
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request).then(cached => {
        if (cached) return cached;
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      }))
  );
});
