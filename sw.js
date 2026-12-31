// Aumentare la versione a ogni rilascio. Ogni file nuovo va aggiunto a FILES.
const CACHE = "gevel-v21";
const FILES = [
  "./",
  "index.html",
  "privacy.html",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "css/app.css",
  "js/data/demo.js",
  "js/data/translations.js",
  "js/geo.js",
  "js/i18n.js",
  "js/items.js",
  "js/main.js",
  "js/notify.js",
  "js/services/auth.js",
  "js/services/dispatch.js",
  "js/services/fleet.js",
  "js/services/orders.js",
  "js/services/stores.js",
  "js/services/sync.js",
  "js/state.js",
  "js/ui.js",
  "js/views/account.js",
  "js/views/address.js",
  "js/views/art.js",
  "js/views/auth.js",
  "js/views/cart.js",
  "js/views/history.js",
  "js/views/home.js",
  "js/views/manager.js",
  "js/views/options.js",
  "js/views/restaurant.js",
  "js/views/rider.js",
  "js/views/store.js",
  "js/views/tracking.js",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Prima la rete, poi la cache. index.html sostituisce solo le pagine: mai un file JS o CSS mancante.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(e.request);
        return hit || (e.request.mode === "navigate" && (await caches.match("index.html"))) || Response.error();
      })
  );
});
