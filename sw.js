const CACHE = "chika-v35";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./hero.webp",
    "./images/wheel_logo.webp",
    "./images/ember.webp",
    "./images/icons/energy.webp",
    "./images/icons/era.webp",
    "./images/icons/cord.webp",
    "./images/icons/cleanse.webp",
    "./images/icons/forgive.webp",
  "./icon-192.png",
  "./icon-512.png",
  "./audio/morning.mp3",
  "./audio/evening.mp3",
  "./audio/day.mp3",
  "./audio/vozvrat_energii.mp3",
  "./audio/obryv_svyazey.mp3",
  "./audio/vygruzka_programm.mp3",
  "./audio/proshchenie.mp3",
  "./audio/era.mp3"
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

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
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
