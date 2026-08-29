const CACHE_NAME = "australia-map-runtime-v1";

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isOpenTopo = url.hostname.endsWith("tile.opentopomap.org");
  const isLocalAsset = url.origin === self.location.origin && /\.(?:js|css|webp|i16|json|geojson)$/.test(url.pathname);
  if (!isOpenTopo && !isLocalAsset) return;

  event.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
    const cached = await cache.match(event.request);
    if (cached) return cached;
    const response = await fetch(event.request);
    if (response.ok || response.type === "opaque") cache.put(event.request, response.clone());
    return response;
  }));
});
