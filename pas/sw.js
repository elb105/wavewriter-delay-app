// Service worker de la calculadora PAS. Solo gestiona su propia caché (prefijo ww-pas-).
var CACHE = 'ww-pas-v3';
var FILES = ['./', 'index.html', 'pas.css', 'pas-calc.js', 'pas-about.js', 'pas-app.js', 'pas-tour.js', 'manifest.webmanifest', '../calc.js',
  'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', '../icons/logo-b105.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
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
    return c.match('./').then(function (hit) { return hit ? null : c.addAll(FILES); });
  }).catch(function () {}));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok && new URL(e.request.url).origin === self.location.origin) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
