const STATIC_CACHE_NAME = 'alquds-static-v22'; // Bump when core files change
const IMAGE_CACHE_NAME = 'alquds-images-v4';
const DATA_CACHE_NAME = 'alquds-data-v6';

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/cart.html',
  '/catalog.html',
  '/product.html',
  '/css/style.css',
  '/js/app-v3.js',
  '/js/home.js',
  '/js/meta-pixel.js',
  '/assets/placeholder.png'
];

// Helper to strip the cache-busting 't' timestamp parameter
function getCleanUrl(urlStr) {
  try {
    const url = new URL(urlStr);
    if (url.searchParams.has('t')) {
      url.searchParams.delete('t');
    }
    return url.toString();
  } catch (e) {
    return urlStr;
  }
}

// Install Event - Precache Assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Precaching app shell...');
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event - Clean up Old Caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (
            cacheName !== STATIC_CACHE_NAME &&
            cacheName !== IMAGE_CACHE_NAME &&
            cacheName !== DATA_CACHE_NAME
          ) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Dynamic Routing and Caching Strategies
self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);

  // Bypass caching for third-party scripts/APIs (like PayPal, Netlify CMS)
  if (
    requestUrl.origin !== self.location.origin ||
    event.request.method !== 'GET' ||
    requestUrl.pathname.includes('/admin/') ||
    requestUrl.pathname.includes('/.netlify/') ||
    requestUrl.pathname.includes('/.well-known/') ||
    requestUrl.pathname.endsWith('.xml')
  ) {
    return; // Fallback to network directly
  }

  // Clean the cache-busting 't' parameter for matching and storing
  const cleanUrl = getCleanUrl(event.request.url);

  // 1. Cache-First Strategy for Images
  if (
    event.request.destination === 'image' ||
    requestUrl.pathname.match(/\.(png|jpg|jpeg|gif|svg|webp|ico)$/i)
  ) {
    event.respondWith(
      caches.open(IMAGE_CACHE_NAME).then((cache) => {
        return cache.match(cleanUrl).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse; // Return cached image
          }
          // Fetch from network, cache a copy, and return
          return fetch(event.request).then((networkResponse) => {
            if (networkResponse.status === 200) {
              cache.put(cleanUrl, networkResponse.clone());
            }
            return networkResponse;
          }).catch(() => {
            // Offline fallback for images
            return caches.match('/assets/placeholder.png');
          });
        });
      })
    );
    return;
  }

  // Metal prices set what an order costs, so always ask for the current ones; use the saved copy only offline
  if (requestUrl.pathname === '/data/live-prices.json') {
    event.respondWith(
      caches.open(DATA_CACHE_NAME).then((cache) =>
        fetch(event.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            cache.put(cleanUrl, networkResponse.clone());
          }
          return networkResponse;
        }).catch(() => cache.match(cleanUrl).then((cached) => cached || Response.error()))
      )
    );
    return;
  }

  // 2. Stale-While-Revalidate for JSON data (Pricing and Product files)
  if (
    requestUrl.pathname.includes('/data/') ||
    requestUrl.pathname.endsWith('.json')
  ) {
    event.respondWith(
      caches.open(DATA_CACHE_NAME).then((cache) => {
        return cache.match(cleanUrl).then((cachedResponse) => {
          const fetchPromise = fetch(event.request).then((networkResponse) => {
            if (networkResponse.status === 200) {
              cache.put(cleanUrl, networkResponse.clone());
            }
            return networkResponse;
          }).catch(() => {
            // Return cached response if network fails (offline)
            return cachedResponse;
          });
          return cachedResponse || fetchPromise;
        });
      })
    );
    return;
  }

  // 3. Stale-While-Revalidate Strategy for HTML, CSS, JS
  // Crucial: Use ignoreSearch: true so that catalog.html?cat=... or product.html?id=...
  // successfully match the cached catalog.html or product.html app shell without causing a cache miss.
  event.respondWith(
    caches.open(STATIC_CACHE_NAME).then((cache) => {
      return cache.match(cleanUrl, { ignoreSearch: true }).then((cachedResponse) => {
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            cache.put(cleanUrl, networkResponse.clone());
          }
          return networkResponse;
        });
        return cachedResponse || fetchPromise;
      }).catch(() => {
        // Fallback for HTML pages when offline and not cached
        if (event.request.headers.get('accept').includes('text/html')) {
          return caches.match('/index.html');
        }
      });
    })
  );
});
