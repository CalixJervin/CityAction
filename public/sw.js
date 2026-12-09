const APP_CACHE = "tuguegarao-civic-shell-v2";
const TILE_CACHE = "tuguegarao-civic-tiles-v1";

const PRECACHE_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icons/icon.svg",
  "/map-pins/01-pending-128.png",
  "/map-pins/02-active-128.png",
  "/map-pins/03-awaiting-citizen-128.png",
  "/map-pins/04-resolved-128.png",
  "/map-pins/05-rejected-128.png",
  "/map-pins/06-disputed-128.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== APP_CACHE && key !== TILE_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cache-first for static .pmtiles and OpenFreeMap fallback style/tiles
  if (
    url.pathname.endsWith(".pmtiles") ||
    url.hostname.includes("openfreemap.org")
  ) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async (cache) => {
        // For Range requests on .pmtiles, try network first and cache full archive when needed
        if (request.headers.has("range")) {
          try {
            return await fetch(request);
          } catch {
            const fullCached = await cache.match(url.pathname);
            if (fullCached) {
              const buf = await fullCached.arrayBuffer();
              const rangeHeader = request.headers.get("range") || "";
              const match = /bytes=(\d+)-(\d+)?/.exec(rangeHeader);
              if (match) {
                const start = Number(match[1]);
                const end = match[2]
                  ? Math.min(Number(match[2]), buf.byteLength - 1)
                  : buf.byteLength - 1;
                const slice = buf.slice(start, end + 1);
                return new Response(slice, {
                  status: 206,
                  statusText: "Partial Content",
                  headers: {
                    "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`,
                    "Content-Length": String(slice.byteLength),
                    "Content-Type": "application/octet-stream",
                  },
                });
              }
            }
            return new Response("", { status: 503 });
          }
        }

        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return new Response("", { status: 503 });
        }
      })
    );
    return;
  }

  // Navigation & same-origin app shell: network-first with cache fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches.match("/index.html");
          }
          return new Response("Offline", { status: 503 });
        })
    );
  }
});
