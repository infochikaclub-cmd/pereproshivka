const CACHE = "chika-v71-manual-morning-evening";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./hero.webp",
  "./images/wheel_logo.webp",
  "./images/ember.webp",
  "./images/chakra_body.webp",
  "./images/guides/morning.webp",
  "./images/guides/evening.webp",
  "./images/guides/era.webp",
  "./images/guides/starport.webp",
  "./images/icons/energy.webp",
  "./images/icons/reset.webp",
  "./images/icons/radiance.webp",
  "./images/icons/era.webp",
  "./images/icons/starport.webp",
  "./images/icons/will.webp",
  "./images/icons/morning.webp",
  "./images/icons/evening.webp",
  "./audio/neprikosnovennost.mp3",
  "./images/icons/cord.webp",
  "./images/icons/cleanse.webp",
  "./images/icons/forgive.webp",
  "./icon-192.png",
  "./icon-512.png",
  "./audio/morning.mp3",
  "./audio/alarm_morning.mp3",
  "./audio/evening.mp3",
  "./audio/radiance.mp3",
  "./audio/energy.mp3",
  "./audio/era.mp3",
  "./audio/starport.mp3"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function audioRange(request, cached) {
  if (cached && cached.status === 200) {
    const buffer = await cached.arrayBuffer();
    const match = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range") || "");
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), buffer.byteLength - 1) : buffer.byteLength - 1;
      if (start >= buffer.byteLength || end < start) {
        return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + buffer.byteLength } });
      }
      const headers = new Headers(cached.headers);
      headers.set("Content-Range", "bytes " + start + "-" + end + "/" + buffer.byteLength);
      headers.set("Accept-Ranges", "bytes");
      headers.set("Content-Length", String(end - start + 1));
      return new Response(buffer.slice(start, end + 1), { status: 206, headers });
    }
  }
  return fetch(request);
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (e.request.headers.has("range")) {
    e.respondWith(caches.match(e.request).then((hit) => audioRange(e.request, hit)));
    return;
  }
  const url = new URL(e.request.url);
  const isPage = e.request.mode === "navigate" || /(\/index\.html|\/sw\.js|\/manifest\.webmanifest|\/)$/.test(url.pathname);
  if (isPage) {
    // страница всегда сначала из сети, кэш — только запасной вариант офлайн
    e.respondWith(
      fetch(e.request).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return resp;
      }).catch(() => caches.match(e.request).then((h) => h || caches.match("./index.html")))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return resp;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
