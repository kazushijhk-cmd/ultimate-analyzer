// AIモデル(/libs/)はキャッシュ優先で即起動、HTMLなどはネットワーク優先で常に最新版。
// モデルファイルを差し替えたときは CACHE_NAME のバージョンを上げてください。
const CACHE_NAME = "ultimate-throw-ai-v3";
const AI_ASSETS = [
  "./libs/vision_bundle.mjs",
  "./libs/wasm/vision_wasm_internal.js",
  "./libs/wasm/vision_wasm_internal.wasm",
  "./libs/pose_landmarker_lite.task"
];

self.addEventListener("install", (e) => {
  // addAll は1つでも404だとインストール全体が失敗するため、1件ずつ追加する
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(AI_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

// 古いバージョンのキャッシュを削除
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes("/libs/")) {
    // キャッシュ優先。無ければ取得して保存
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
  } else {
    // ネットワーク優先。成功したら保存し、オフライン時はそれを返す
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
