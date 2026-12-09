// Guarda la agenda en el teléfono para que abra sin internet.
// La página siempre se pide primero a internet (así cada actualización llega sola);
// si no hay conexión, se usa la última copia guardada.
// La planilla (Apps Script) no pasa por acá: es otro sitio.
const CACHE = "agenda-mda-v1";
const ARCHIVOS = ["./", "index.html", "musica.m4a", "manifest.webmanifest",
  "iconos/icono.svg", "iconos/icono-180.png", "iconos/icono-192.png", "iconos/icono-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  // La música es grande y no cambia: primero la copia guardada.
  if (url.pathname.endsWith("musica.m4a")) {
    e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req)));
    return;
  }
  // Todo lo demás: primero internet, y se actualiza la copia guardada.
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === "basic") { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match("index.html")))
  );
});
