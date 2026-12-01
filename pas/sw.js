// Service worker de la calculadora PAS. Solo gestiona su propia caché (prefijo ww-pas-).
// Al publicar cambios: subir V aquí y los «?v=» de index.html (mismo número), para no mezclar versiones.
var V = '4', CACHE = 'ww-pas-v' + V;
var FILES = ['./', 'index.html', 'pas.css?v=' + V, 'pas-calc.js?v=' + V, 'pas-about.js?v=' + V, 'pas-app.js?v=' + V, 'pas-tour.js?v=' + V, '../calc.js?v=' + V,
  'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', '../icons/logo-b105.png'];
function fill(c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(fill).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('ww-pas-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// La app de retardos borra las cachés ajenas al activarse: la página pide reponerla en cada carga.
self.addEventListener('message', function (e) {
  if (e.data !== 'refill') return;
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.match('./').then(function (hit) { return hit ? null : fill(c); });
  }).catch(function () {}));
});
// Red primero, siempre consultando al servidor; sin conexión, solo archivos de esta misma versión.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  var page = e.request.mode === 'navigate';
  e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
    if (r.ok && !r.redirected) { var copy = r.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(e.request.url, copy); }).catch(function () {})); }
    return r;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) { return c.match(e.request.url, { ignoreSearch: page }); }).then(function (r) { return r || Response.error(); });
  }));
});
