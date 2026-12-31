/* Efootball Masters — service worker (app shell cache) */
const CACHE_NAME = "efm-shell-v4";
const APP_SHELL = [
  "./", "./index.html", "./manifest.webmanifest",
  "./css/tokens.css", "./css/base.css", "./css/components.css", "./css/pages.css",
  "./js/db/catalog.js", "./js/db/storage.js", "./js/db/cloud.js", "./js/db/players.js",
  "./js/logic/draw.js", "./js/logic/league.js", "./js/logic/groups.js", "./js/logic/cup.js",
  "./js/logic/stats.js", "./js/db/tournaments.js",
  "./js/core/icons.js", "./js/core/ui.js", "./js/core/share.js", "./js/core/resultcard.js", "./js/core/router.js",
  "./js/views/home.js", "./js/views/tournaments.js", "./js/views/create.js", "./js/views/tournament.js",
  "./js/views/standings.js", "./js/views/history.js", "./js/views/halloffame.js",
  "./js/views/players.js", "./js/views/player.js", "./js/views/settings.js", "./js/views/about.js", "./js/views/shared.js",
  "./js/app.js", "./assets/brand-lockup.svg", "./assets/brand-mark.svg",
  "./assets/icon-192.png", "./assets/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("efm-shell-") && k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) caches.open(CACHE_NAME).then(c => c.put("./index.html", response.clone()));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.ok) caches.open(CACHE_NAME).then(c => c.put(request, response.clone()));
        return response;
      });
    })
  );
});
