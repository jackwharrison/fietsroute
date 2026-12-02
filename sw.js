// Fietsroute service worker: maakt de app installeerbaar en opent hem ook zonder internet.
// Altijd eerst het netwerk, zodat een nieuwe versie op GitHub meteen zichtbaar is.
const CACHE = "fietsroute-v1";
const SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const keep = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
  // De app zelf: netwerk eerst, anders de bewaarde versie
  if (req.mode === "navigate" || url.origin === location.origin) {
    e.respondWith(fetch(req).then(keep).catch(() => caches.match(req).then(r => r || caches.match("./"))));
    return;
  }
  // Kaartbibliotheek en lettertypes: bewaarde versie eerst (verandert nooit)
  if (["cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(keep)));
  }
  // Adressen, routes en kaarttegels gaan gewoon via internet
});
