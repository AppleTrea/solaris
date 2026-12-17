const CACHE_NAME = 'solaris_fairmont_v19';
const ASSETS = ['./', './index.html', './solaris-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'no-store' })).then((res) => cache.put(url, res))
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Network-First strategy: fetches fresh GitHub updates when online, falls back to cache offline
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  // Bypass browser HTTP cache for HTML/navigation requests so Chrome always gets the latest GitHub commit
  const isNav = e.request.mode === 'navigate' || e.request.url.endsWith('.html');
  const networkReq = isNav ? new Request(e.request.url, { cache: 'no-store' }) : e.request;

  e.respondWith(
    fetch(networkReq)
      .then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
