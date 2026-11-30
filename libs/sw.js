const CACHE_NAME = "ultimate-throw-ai-v2";
const AI_ASSETS = [
  "./libs/vision_bundle.mjs",
  "./libs/wasm/vision_wasm_internal.js",
  "./libs/wasm/vision_wasm_internal.wasm",
  "./libs/pose_landmarker_lite.task"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(AI_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  // AIモデル群はキャッシュ最優先（即起動）、HTML等はネットワーク優先（常に最新版）
  if (e.request.url.includes("/libs/")) {
    e.respondWith(caches.match(e.request).then((res) => res || fetch(e.request)));
  } else {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
  }
});