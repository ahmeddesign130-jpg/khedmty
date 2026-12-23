/*
 * تجاري's service worker.
 *
 * It exists so the app can be installed and so a poor connection opens the shell
 * instead of the browser's error page. It never caches money or identity: any
 * request under /api, and any cart, checkout, payment, order, settings or admin
 * page, always goes to the network. A stale price is worse than no price.
 */
const VERSION = "togarya-v1";
const SHELL = `${VERSION}-shell`;
const SHELL_FILES = ["/offline", "/brand/icon-192.png", "/brand/mark.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll(SHELL_FILES)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/** Pages whose answer is money, identity or stock: never from the cache. */
function isLive(pathname) {
  return (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/pos") ||
    pathname.startsWith("/merchant") ||
    pathname.startsWith("/open-store") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/account")
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isLive(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match("/offline")));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(SHELL).then((cache) => cache.put(request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("/offline"))),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/brand/") || url.pathname.startsWith("/payment-logos/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          const copy = response.clone();
          caches.open(SHELL).then((cache) => cache.put(request, copy)).catch(() => {});
          return response;
        });
      }),
    );
  }
});
