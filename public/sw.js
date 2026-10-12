// Service Worker for Game Léna PWA
//
// CACHE_VERSION et GAME_URLS sont déclarés en tête de ce fichier par le serveur
// (server/serviceWorker.ts) : la version change dès qu'un jeu change.
const CACHE_NAME = "game-lena-" + CACHE_VERSION;
const OFFLINE_URL = "/offline.html";

// Files to pre-cache at install time: the shell entry points and every game
const PRECACHE_URLS = ["/", "/offline.html", "/manifest.json", ...GAME_URLS];

// ---- INSTALL ----
// Pre-cache essential resources
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

// ---- ACTIVATE ----
// Clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// ---- FETCH ----
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // Network-first for API calls
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(networkFirst(request));
    return;
  }

  // Cache-first for static assets (images, fonts, CSS, JS)
  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Cache-first for game pages (they are static HTML)
  if (url.pathname.startsWith("/games/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Network-first for navigation (HTML pages), with offline fallback
  if (request.mode === "navigate") {
    event.respondWith(networkFirstWithOfflineFallback(request));
    return;
  }

  // Default: network-first
  event.respondWith(networkFirst(request));
});

// ---- STRATEGIES ----

// Cache-first: try cache, then network, then cache the response
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return new Response("Offline - resource unavailable", {
      status: 503,
      statusText: "Service Unavailable",
    });
  }
}

// Network-first: try network, then cache
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    return new Response("Offline - resource unavailable", {
      status: 503,
      statusText: "Service Unavailable",
    });
  }
}

// Network-first with offline HTML fallback for navigation
async function networkFirstWithOfflineFallback(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    // Return offline fallback page
    const offlinePage = await caches.match(OFFLINE_URL);
    if (offlinePage) {
      return offlinePage;
    }
    return new Response("Offline", {
      status: 503,
      statusText: "Service Unavailable",
      headers: { "Content-Type": "text/html" },
    });
  }
}

// ---- HELPERS ----

function isStaticAsset(pathname) {
  return /\.(css|js|jsx|tsx|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|webp|avif|mp3|wav|ogg)$/i.test(
    pathname,
  );
}
