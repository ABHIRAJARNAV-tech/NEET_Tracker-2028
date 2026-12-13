const CACHE_NAME = 'neet-os-antigravity-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/layout.css',
  './css/components.css',
  './js/app.js',
  './js/data/syllabus.js',
  './js/data/legacySeed.js',
  './js/data/legacyMigrator.js',
  './js/core/utils.js',
  './js/core/state.js',
  './js/core/firebaseSync.js',
  './js/engines/planner.js',
  './js/engines/analytics.js',
  './js/engines/charts.js',
  './js/views/home.js',
  './js/views/overview.js',
  './js/views/syllabus.js',
  './js/views/classes.js',
  './js/views/revision.js',
  './js/views/calendar.js',
  './js/views/mocks.js',
  './js/views/practice.js',
  './js/views/backlog.js',
  './js/views/aiIntel.js',
  './js/views/focus.js',
  './js/views/settings.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(event.request)
      .then(res => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
