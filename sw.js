// Offline-Betrieb der Web-App: zuerst das Netz (damit neue Versionen sofort ankommen), sonst die gespeicherte Kopie.
const CACHE = "azulejo-7bff27b36aae", FILES = ["./","app.js","chars.js","content.js","fonts.css","fonts/figtree-latin-400-normal.woff2","fonts/figtree-latin-500-normal.woff2","fonts/figtree-latin-600-normal.woff2","fonts/figtree-latin-700-normal.woff2","fonts/gabarito-latin-600-normal.woff2","fonts/gabarito-latin-800-normal.woff2","foto.jpg","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","native.js","otter.js","speech.js","store.js","style.css","tiles.js"];
addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => skipWaiting())));
addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("azulejo-") && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const cached = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === "navigate" ? caches.match("./") : undefined));
  e.respondWith((async () => {
    const net = fetch(e.request, { cache: "no-cache" }).then(r => r.ok ? r : cached().then(c => c || r));
    const slow = new Promise(res => setTimeout(() => cached().then(r => r && res(r)), 3500));
    try { return await Promise.race([net, slow]); } catch { return (await cached()) || Response.error(); }
  })());
});
