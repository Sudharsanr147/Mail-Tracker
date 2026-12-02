// Work Deliverables Tracker - Service Worker
// Works with GitHub Pages subdirectory deployment (/Mail-Tracker/)
// Page: network first, with the last good copy kept for offline use.
// Firebase libraries and fonts: served from cache once downloaded.

const CACHE_NAME = 'wdt-cache-v3';
const PAGE_KEY = self.registration.scope + 'index.html';
const LIB_HOSTS = ['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.add(new Request(PAGE_KEY, { cache: 'reload' })))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // The app page itself: always try the network, refresh the offline copy on success
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(c => c.put(PAGE_KEY, copy)).catch(() => {}));
        }
        return res;
      }).catch(() => caches.match(PAGE_KEY).then(r => r || Response.error()))
    );
    return;
  }

  // Firebase libraries and fonts: cache first, so the app opens offline
  let host = '';
  try { host = new URL(req.url).hostname; } catch (e) {}
  if (LIB_HOSTS.includes(host)) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {}));
        }
        return res;
      }))
    );
  }
});
