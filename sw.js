/* Offline PWA Service Worker for Xianxia Cultivation Sim (v74) */
var CACHE_NAME = "xian-sim-v74-cache";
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
  "./assets/scenes/cg_blood_contract.jpg",
  "./assets/scenes/cg_sect_law_hall.jpg",
  "./assets/scenes/cg_scripture_sweeper.jpg",
  "./assets/scenes/cg_craft_alchemy_hall.jpg",
  "./assets/scenes/cg_grand_ancestor_peak.jpg",
  "./assets/scenes/cg_demonic_array.jpg",
  "./assets/scenes/cg_alliance_realm.jpg",
  "./assets/scenes/scene_gazette_pavilion.jpg",
  "./assets/scenes/scene_spirit_bank.jpg",
  "./assets/bg/bg_xianxia_clouds.jpg",
  "./assets/bg/bg_hehuan_blossom.jpg",
  "./assets/bg/bg_taixu_starfield.jpg",
  "./assets/portraits/protag_6.jpg",
  "./assets/portraits/protag_7.jpg",
  "./assets/portraits/protag_8.jpg",
  "./assets/portraits/ancestor_1.jpg",
  "./assets/portraits/ancestor_2.jpg",
  "./assets/portraits/ancestor_3.jpg",
  "./assets/portraits/ancestor_4.jpg",
  "./assets/portraits/ancestor_5.jpg",
  "./assets/portraits/ancestor_6.jpg",
  "./assets/portraits/prodigy_1.jpg",
  "./assets/portraits/prodigy_2.jpg",
  "./assets/portraits/prodigy_3.jpg",
  "./assets/portraits/prodigy_4.jpg",
  "./assets/portraits/prodigy_5.jpg",
  "./assets/portraits/prodigy_6.jpg",
  "./assets/portraits/immortal_5.jpg",
  "./assets/portraits/immortal_6.jpg",
  "./assets/portraits/immortal_7.jpg",
  "./assets/portraits/immortal_8.jpg"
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
  var url = ev.request.url || "";
  var isStaticMedia = /\/assets\/.*\.(jpg|jpeg|png|webp|svg|gif|mp3|ogg|wav)(\?.*)?$/i.test(url);

  if (isStaticMedia) {
    // Cache-first for heavy immutable portrait/CG/background assets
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
    return;
  }

  // Network-first (no-cache revalidation) for HTML/JS/CSS/JSON so online players always receive the newest version while preserving full offline fallback
  ev.respondWith(
    fetch(ev.request, { cache: "no-cache" }).then(function (resp) {
      if (resp && resp.status === 200 && resp.type === "basic") {
        var clone = resp.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(ev.request, clone); });
      }
      return resp;
    }).catch(function () {
      return caches.match(ev.request);
    })
  );
});
