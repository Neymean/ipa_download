const PREFIX = 'astrastore-public-';
const CACHE = PREFIX + 'v1';
const root = new URL('./', self.location);
const shell = ['./', './pwa/store.css', './pwa/store.js', './manifest.webmanifest',
  './pwa/icon-180.png', './pwa/icon-192.png', './pwa/icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(shell)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== root.origin ||
      !url.pathname.startsWith(root.pathname) || url.search) return;
  const path = url.pathname.slice(root.pathname.length);
  const navigation = request.mode === 'navigate' && (path === '' || path === 'index.html');
  if (navigation || path === 'apps.json') {
    event.respondWith(networkFirst(request, navigation ? new URL('./', root).href : request));
  } else if (path.startsWith('pwa/') || path === 'manifest.webmanifest' ||
             /^(?:icon_original|icons_masked)\/[^/]+\.(?:png|webp|jpe?g)$/i.test(path)) {
    const fetches = cachedAsset(request);
    event.respondWith(fetches.response);
    event.waitUntil(fetches.update);
  }
});

async function networkFirst(request, cacheKey) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) await cache.put(cacheKey, response.clone()).catch(() => {});
    return response;
  } catch {
    return await cache.match(cacheKey) || Response.error();
  }
}

function cachedAsset(request) {
  const cache = caches.open(CACHE);
  const network = fetch(request);
  return {
    response: cache.then(async storage => await storage.match(request) || network),
    update: Promise.all([cache, network]).then(async ([storage, response]) => {
      if (response.ok && !response.redirected) await storage.put(request, response.clone());
    }).catch(() => {}),
  };
}
