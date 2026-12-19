/* Offline PWA Service Worker for Xianxia Cultivation Sim (v45) */
var CACHE_NAME = "xian-sim-v45-cache";
var CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./js/names.js",
  "./js/data.js",
  "./js/portraits.js",
  "./js/audio.js",
  "./js/events.js",
  "./js/engine.js",
  "./js/ui.js",
  "./assets/scenes/cg_tribulation.jpg",
  "./assets/scenes/cg_lifespan_candle.jpg",
  "./assets/scenes/cg_ambush_scheme.jpg",
  "./assets/scenes/cg_dao_heart_stairs.jpg",
  "./assets/scenes/cg_ancient_skeleton.jpg",
  "./assets/scenes/cg_blood_contract.jpg"
];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS).catch(function () {});
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (ev) {
  if (ev.request.method !== "GET") return;
  ev.respondWith(
    caches.match(ev.request).then(function (cached) {
      if (cached) return cached;
      return fetch(ev.request).then(function (resp) {
        if (resp && resp.status === 200 && resp.type === "basic") {
          var clone = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(ev.request, clone); });
        }
        return resp;
      }).catch(function () { return cached; });
    })
  );
});
