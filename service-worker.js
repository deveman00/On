const CACHE_NAME = "on-shell-v1"; // Increment when the precached app shell changes.
const APP_SHELL = [
  "./",
  "./index.html",
  "./registro.html",
  "./style.css?v=pwa-v1",
  "./scripts.js",
  "./registro.js",
  "./pwa.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
].map((path) => new URL(path, self.registration.scope).href);

function cacheResponse(request, response) {
  if (!response.ok || response.type !== "basic") return Promise.resolve();

  return caches.open(CACHE_NAME)
    .then((cache) => cache.put(request, response.clone()))
    .catch((error) => console.error("Falha ao atualizar o cache do On:", error));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("on-shell-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => cacheResponse(request, response).then(() => response))
        .catch(async (error) => {
          const cachedPage = await caches.match(request, { ignoreSearch: true });
          if (cachedPage) return cachedPage;

          const appHome = await caches.match(new URL("./", self.registration.scope).href);
          if (appHome) return appHome;

          console.error("Nenhuma página do On está disponível offline:", error);
          throw error;
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => cachedResponse || fetch(request)
        .then((response) => cacheResponse(request, response).then(() => response)))
  );
});
