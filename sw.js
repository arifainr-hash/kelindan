/* Service worker KELINDAN: aset statis saja (cache-first + segarkan di latar).
   Permintaan ke Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI tiap rilis. */
var VERSI = 'kelindan-1.11.0';
var ASET = ['./', './index.html', './manifest.json', './css/style.css?v=1.11.0', './js/config.js?v=1.11.0', './js/logika.js?v=1.11.0', './js/inti.js?v=1.11.0',
  './js/hal-umum.js?v=1.11.0', './js/hal-today.js?v=1.11.0', './js/hal-planner.js?v=1.11.0', './js/hal-proyek.js?v=1.11.0', './js/hal-pengetahuan.js?v=1.11.0', './js/hal-pustaka.js?v=1.11.0', './js/hal-ajar.js?v=1.11.0', './js/hal-ajar-ops.js?v=1.11.0', './js/hal-kegiatan.js?v=1.11.0', './js/obe.js?v=1.11.0',
  './js/hal-laporan.js?v=1.11.0', './js/impor-notebook.js?v=1.11.0', './js/impor-center.js?v=1.11.0', './js/app.js?v=1.11.0', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(u.hostname)) return;   // API: langsung ke jaringan
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(fetch(e.request).catch(function () { return caches.match(e.request); })); return; }  // config: jaringan dulu
  e.respondWith(caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r && r.ok && (u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put(e.request, k); }); } return r; }).catch(function () { return hit; });
    return hit || net;
  }));
});
