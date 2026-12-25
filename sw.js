// Offline-Betrieb der Web-App: zuerst das Netz (damit neue Versionen sofort ankommen), sonst die gespeicherte Kopie.
const CACHE = "azulejo-5ca3cf70572f", FILES = ["./","app.js","audio.js","chars.js","content.js","fonts.css","fonts/figtree-latin-400-normal.woff2","fonts/figtree-latin-500-normal.woff2","fonts/figtree-latin-600-normal.woff2","fonts/figtree-latin-700-normal.woff2","fonts/gabarito-latin-600-normal.woff2","fonts/gabarito-latin-800-normal.woff2","foto.jpg","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","native.js","otter.js","speech.js","store.js","style.css","tiles.js"];
const TON = "azulejo-ton", AUDIO = ["audio/1-1-59261c24.mp3","audio/1-2-a3f3c591.mp3","audio/1-3-deae5a24.mp3","audio/2-1-068a821f.mp3","audio/2-2-359d1399.mp3","audio/2-3-402c9249.mp3","audio/3-1-0a6839fd.mp3","audio/3-2-6f92b075.mp3","audio/3-3-796828fb.mp3","audio/4-1-4aa5f86d.mp3","audio/4-2-2999717e.mp3","audio/4-3-cd4bd448.mp3","audio/5-1-eef3d557.mp3","audio/5-2-50427874.mp3","audio/5-3-e37a3fb3.mp3","audio/6-1-2781322c.mp3","audio/6-2-551b34e5.mp3","audio/6-3-943cb4c1.mp3","audio/7-1-6c891b84.mp3","audio/7-2-783671e7.mp3","audio/7-3-279df591.mp3","audio/8-1-58b2b66f.mp3","audio/8-2-1cb01dbf.mp3","audio/8-3-9c057f80.mp3"]; // vertonte Geschichten: erst beim Öffnen laden, dann behalten (Dateiname enthält eine Prüfsumme)
addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => skipWaiting())));
addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("azulejo-") && k !== CACHE && k !== TON).map(k => caches.delete(k)))).then(() => caches.open(TON)).then(async c => { const ok = AUDIO.map(f => new URL(f, location).href); for (const r of await c.keys()) if (!ok.includes(r.url)) await c.delete(r); }).then(() => clients.claim())));
addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (/\/audio\/[^/]+\.mp3$/.test(e.request.url)) {
    if (!e.request.headers.has("range")) e.respondWith(caches.open(TON).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.status === 200) c.put(e.request, r.clone()); return r; })));
    return;
  }
  const cached = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === "navigate" ? caches.match("./") : undefined));
  e.respondWith((async () => {
    const net = fetch(e.request, { cache: "no-cache" }).then(r => r.ok ? r : cached().then(c => c || r));
    const slow = new Promise(res => setTimeout(() => cached().then(r => r && res(r)), 3500));
    try { return await Promise.race([net, slow]); } catch { return (await cached()) || Response.error(); }
  })());
});
