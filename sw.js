/* Supervisa Ágora, app instalable: keeps the files of this site in the phone so the app opens at once and also without
   internet. The app page (app.json) is kept by the app itself; the fonts and the QR libraries are kept here after the
   first use. The calls to the Google server are never kept. */
var SITIO = "supervisa-sitio-1", EXTRA = "supervisa-extra-1";
var ARCHIVOS = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(SITIO).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return (k.indexOf("supervisa-sitio-") === 0 && k !== SITIO) || (k.indexOf("supervisa-extra-") === 0 && k !== EXTRA); })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// What is kept answers at once; it is renewed in the background for the next time
function guardadoPrimero(e, nombre, clave) {
  var req = e.request;
  e.respondWith(caches.open(nombre).then(function (c) {
    return c.match(clave, { ignoreSearch: true }).then(function (hit) {
      var red = fetch(req).then(function (r) { if (r && (r.ok || r.type === "opaque")) return c.put(clave, r.clone()).then(function () { return r; }, function () { return r; }); return r; });
      if (hit) { e.waitUntil(red.then(null, function () {})); return hit; }
      return red;
    });
  }));
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (req.mode === "navigate") return guardadoPrimero(e, SITIO, "./");
    if (/\/app\.json$/.test(u.pathname)) return;
    return guardadoPrimero(e, SITIO, req);
  }
  if (/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/.test(u.hostname)) return guardadoPrimero(e, EXTRA, req);
});
