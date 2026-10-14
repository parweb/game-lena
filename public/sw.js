// Service worker de Game Léna
//
// CACHE_VERSION, APP_URLS, GAME_URLS et DEVELOPMENT sont déclarés en tête de
// ce fichier par le serveur (server/serviceWorker.ts) : la version change dès
// que l'application, un jeu ou une preview change.
const CACHE_NAME = "game-lena-" + CACHE_VERSION;
const APP_SHELL_URL = "/";
const OFFLINE_URL = "/offline.html";

// Mis en cache à l'installation : l'application (page, JS, CSS, icône, image
// de fond, page de secours, manifest) et tous les jeux
const PRECACHE_URLS = [...APP_URLS, ...GAME_URLS];

// ---- INSTALLATION ----
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

// ---- ACTIVATION ----
// Les caches des versions précédentes sont supprimés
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

// ---- REQUÊTES ----
// Jeux et fichiers statiques viennent du cache d'abord. Sauf en développement :
// le cache d'abord y montrait encore l'ancien jeu au premier rechargement après
// une modification, le temps que le nouveau service worker s'installe.
const staticFile = DEVELOPMENT ? networkFirst : cacheFirst;

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Seulement ce qui vient de ce site
  if (url.origin !== location.origin) {
    return;
  }

  // Previews : pas précachées (trop lourdes), gardées au passage et
  // rafraîchies en arrière-plan
  if (url.pathname.startsWith("/previews/")) {
    event.respondWith(
      DEVELOPMENT ? networkFirst(request) : staleWhileRevalidate(event),
    );
    return;
  }

  // Jeux (pages HTML statiques, y compris ouvertes dans l'iframe) et fichiers
  // statiques (JS, CSS, images, polices, sons)
  if (url.pathname.startsWith("/games/") || isStaticAsset(url.pathname)) {
    event.respondWith(staticFile(request));
    return;
  }

  // Pages de l'application : le réseau d'abord, l'application en cache sinon
  if (request.mode === "navigate") {
    event.respondWith(navigation(request));
    return;
  }

  event.respondWith(networkFirst(request));
});

// ---- STRATÉGIES ----

const unavailable = () =>
  new Response("Hors ligne : ressource indisponible", {
    status: 503,
    statusText: "Service Unavailable",
  });

// Garder une copie d'une réponse réussie
async function store(request, response) {
  if (response.ok) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

// Le cache d'abord, puis le réseau (et la réponse est gardée)
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }
  try {
    return await store(request, await fetch(request));
  } catch {
    return unavailable();
  }
}

// Le réseau d'abord, le cache s'il ne répond pas
async function networkFirst(request) {
  try {
    return await store(request, await fetch(request));
  } catch {
    return (await caches.match(request)) ?? unavailable();
  }
}

// Le cache tout de suite s'il a la réponse, et le réseau la met à jour pour
// la fois suivante
async function staleWhileRevalidate(event) {
  const { request } = event;
  const cached = await caches.match(request);
  const fresh = fetch(request).then((response) => store(request, response));
  if (cached) {
    event.waitUntil(fresh.catch(() => {}));
    return cached;
  }
  return fresh.catch(unavailable);
}

// Navigation : toutes les pages de l'application (/play/<id>, /games,
// /parents…) sont la même page "/" ; React affiche ensuite la bonne. Hors
// ligne, la page "/" en cache sert donc pour toutes, même jamais visitées ;
// offline.html seulement si elle manque.
async function navigation(request) {
  try {
    return await fetch(request);
  } catch {
    return (
      (await caches.match(APP_SHELL_URL)) ??
      (await caches.match(OFFLINE_URL)) ??
      new Response("Hors ligne", {
        status: 503,
        statusText: "Service Unavailable",
        headers: { "Content-Type": "text/html; charset=utf-8" },
      })
    );
  }
}

// ---- OUTILS ----

function isStaticAsset(pathname) {
  return /\.(css|js|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|webp|avif|mp3|wav|ogg)$/i.test(
    pathname,
  );
}
