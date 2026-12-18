const CONFIG = __PWA_CONFIG__;
const CACHE_NAME = CONFIG.cacheName;
const IMAGE_CACHE_NAME = CACHE_NAME + '-images';

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.add(CONFIG.homeUrl).catch(() => {}))
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        Promise.all([
            self.registration.navigationPreload ? self.registration.navigationPreload.enable() : null,
            caches.keys().then(cacheNames => Promise.all(
                cacheNames.map(cacheName => cacheName !== CACHE_NAME && cacheName !== IMAGE_CACHE_NAME ? caches.delete(cacheName) : null)
            )),
        ]).then(() => self.clients.claim())
    );
});

self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

self.addEventListener('fetch', event => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }
    if (!request.url.startsWith(self.location.origin)) {
        return;
    }
    if (/\/(wp-admin|wp-json|wp-includes)\//.test(request.url)) {
        return;
    }
    if (request.referrer && request.referrer.includes('/wp-admin/')) {
        return;
    }
    if (['video', 'audio'].includes(request.destination) || request.headers.has('range')) {
        return;
    }
    if (request.destination === 'image' && !CONFIG.cacheImages) {
        return;
    }

    const isNavigation = request.mode === 'navigate'
        || request.destination === 'document'
        || (request.headers.get('accept') || '').includes('text/html');

    if (isNavigation) {
        event.respondWith(handleNavigationRequest(event));
    } else if (request.destination === 'image') {
        event.respondWith(handleImageRequest(event));
    } else {
        event.respondWith(handleAssetRequest(event));
    }
});

async function handleNavigationRequest(event) {
    const request = event.request;
    try {
        const networkResponse = (await event.preloadResponse) || await fetch(request);
        if (networkResponse && networkResponse.status === 200) {
            event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, networkResponse.clone())));
        }
        return networkResponse;
    } catch (error) {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        if (CONFIG.offlineEnabled && CONFIG.offlineHtml) {
            return new Response(CONFIG.offlineHtml, {
                status: 200,
                headers: { 'Content-Type': 'text/html', 'Cache-Control': 'no-cache' },
            });
        }
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
    }
}

async function handleImageRequest(event) {
    const request = event.request;
    try {
        const networkResponse = await fetch(request);
        event.waitUntil(storeImage(request, networkResponse.clone()));
        return networkResponse;
    } catch (error) {
        const cache = await caches.open(IMAGE_CACHE_NAME);
        const cachedResponse = await cache.match(request);
        return cachedResponse || new Response('', { status: 504, statusText: 'Offline' });
    }
}

async function storeImage(request, response) {
    if (response.status !== 200) {
        return;
    }
    const cache = await caches.open(IMAGE_CACHE_NAME);
    const cachedResponse = await cache.match(request);
    const cachedAt = cachedResponse ? Date.parse(cachedResponse.headers.get('date')) : NaN;
    if (cachedResponse && Date.now() - cachedAt < CONFIG.maxAgeMs) {
        await response.body.cancel();
        return;
    }
    await cache.put(request, response);
    await cleanupCache(cache);
}

async function handleAssetRequest(event) {
    switch (CONFIG.cacheStrategy) {
        case 'network_first':
            return networkFirst(event);
        case 'stale_while_revalidate':
            return staleWhileRevalidate(event);
        case 'cache_first':
        default:
            return cacheFirst(event);
    }
}

async function cacheFirst(event) {
    const request = event.request;
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
        return cachedResponse;
    }
    try {
        const networkResponse = await fetch(request);
        event.waitUntil(addToCache(request, networkResponse.clone()));
        return networkResponse;
    } catch (error) {
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
    }
}

async function networkFirst(event) {
    const request = event.request;
    try {
        const networkResponse = await fetch(request);
        event.waitUntil(addToCache(request, networkResponse.clone()));
        return networkResponse;
    } catch (error) {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
    }
}

async function staleWhileRevalidate(event) {
    const request = event.request;
    const cache = await caches.open(CACHE_NAME);
    const cachedResponse = await cache.match(request);
    const fetchPromise = fetch(request).then(networkResponse => {
        addToCache(request, networkResponse.clone());
        return networkResponse;
    }).catch(() => cachedResponse);
    event.waitUntil(fetchPromise);
    return cachedResponse || fetchPromise;
}

async function addToCache(request, response) {
    if (!response || response.status !== 200) {
        return;
    }
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response);
    await cleanupCache(cache);
}

async function cleanupCache(cache) {
    const requests = await cache.keys();
    if (requests.length > CONFIG.maxEntries) {
        const toDelete = requests.slice(0, requests.length - CONFIG.maxEntries);
        await Promise.all(toDelete.map(request => cache.delete(request)));
    }
}

self.addEventListener('sync', event => {
    if (event.tag === 'background-sync') {
        event.waitUntil(Promise.resolve());
    }
});

self.addEventListener('push', event => {
    if (!event.data) {
        return;
    }
    const options = {
        body: event.data.text(),
        icon: CONFIG.icon192,
        badge: CONFIG.icon192,
        vibrate: [100, 50, 100],
        data: { dateOfArrival: Date.now(), primaryKey: 1 },
    };
    event.waitUntil(self.registration.showNotification(CONFIG.appName, options));
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil(clients.openWindow(CONFIG.homeUrl));
});
