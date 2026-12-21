// A2O SOUL Tracker 서비스 워커
// - 앱 화면(HTML·CSS·JS·아이콘): 네트워크 우선(배포 즉시 반영), 오프라인이면 캐시
// - 데이터(dashboard.json): 네트워크 우선, 오프라인이면 마지막 캐시
// - 썸네일·Chart.js·폰트: 캐시해두고 백그라운드 갱신
const VERSION = "v1";
const SHELL = `shell-${VERSION}`;
const RUNTIME = "runtime";
const SHELL_FILES = ["./", "index.html", "style.css", "i18n.js", "gauth.js", "app.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
const MAX_RUNTIME = 300;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("shell-") && key !== SHELL) await caches.delete(key);
    await self.clients.claim();
  })());
});

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_RUNTIME; i++) await cache.delete(keys[i]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // 데이터: 네트워크 우선
  if (url.pathname.endsWith("/data/dashboard.json")) {
    e.respondWith((async () => {
      const cache = await caches.open(RUNTIME);
      try {
        const res = await fetch(req, { cache: "no-store" });
        if (res.ok) cache.put(url.pathname, res.clone());
        return res;
      } catch (_) {
        return (await cache.match(url.pathname)) || Response.error();
      }
    })());
    return;
  }

  // 같은 출처의 앱 화면: 네트워크 우선(항상 최신), 오프라인이면 캐시
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const key = req.mode === "navigate" ? "index.html" : req;
      try {
        const res = await fetch(req, { cache: "no-cache" });
        if (res.ok) (await caches.open(SHELL)).put(key, res.clone());
        return res;
      } catch (_) {
        return (await caches.match(key)) || Response.error();
      }
    })());
    return;
  }

  // 썸네일·CDN·폰트: 캐시 즉시 응답 + 백그라운드 갱신
  if (/(^|\.)ytimg\.com$|cdnjs\.cloudflare\.com$|fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith((async () => {
      const cache = await caches.open(RUNTIME);
      const hit = await cache.match(req);
      const net = fetch(req).then((res) => {
        if (res.ok || res.type === "opaque") cache.put(req, res.clone()).then(() => trim(cache));
        return res;
      }).catch(() => hit);
      return hit || net;
    })());
  }
});

// ---------- 웹 푸시 알림 ----------
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "A2O SOUL", {
    body: d.body || "", tag: d.tag, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: d.url || "./" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    // PUSH_NAV_V1 (12/21): 열린 사이트 창이 있으면 그 창에 주소를 보내 새로고침 없이 그 화면으로 (주소의 ?src가 달라도 같은 창)
    const same = new URL(url).origin === self.location.origin;
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (same && new URL(w.url).origin === self.location.origin && "focus" in w) { w.postMessage({ pushNav: url }); return w.focus(); }
    }
    // 새 창: iOS 홈 화면 앱은 시작 화면으로 열리기도 해서 주소를 잠깐 남겨 둠 (페이지가 열리면 읽고 지움)
    if (same) await caches.open("push-nav").then((c) => c.put("/__push_nav", new Response(JSON.stringify({ url, at: Date.now() })))).catch(() => {});
    return self.clients.openWindow(url);
  })());
});
