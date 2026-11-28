// Offline support: the app shell is cached on first visit, so the trainer
// works on a layover without a network. Bump VERSION on every release.
const VERSION = '737-ready-v3';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'styles/main.css', 'assets/icon.svg',
  'src/app.js', 'src/core/check.js', 'src/core/drill.js', 'src/ui/cockpit.js', 'src/ui/photo.js', 'src/content/cockpit.js', 'src/content/photos.js', 'assets/photos/front.webp', 'assets/photos/overhead.webp', 'src/core/rng.js', 'src/core/session.js', 'src/core/srs.js', 'src/core/store.js',
  'src/ui/cards.js', 'src/ui/dom.js', 'src/ui/pfd.js', 'src/ui/views.js',
  'src/content/index.js', 'src/content/limits.js', 'src/content/memory.js', 'src/content/scenarios.js', 'src/content/sources.js'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  const stale = keys => keys.filter(k => k !== VERSION);
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(stale(keys).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first, cache as fallback: fresh content online, the last copy offline.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    fetch(req)
      .then(res => {
        const url = new URL(req.url);
        if (res.ok && (url.origin === location.origin || url.hostname.endsWith('fonts.gstatic.com') || url.hostname.endsWith('fonts.googleapis.com'))) {
          const copy = res.clone();
          caches.open(VERSION).then(cache => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('index.html')))
  );
});
