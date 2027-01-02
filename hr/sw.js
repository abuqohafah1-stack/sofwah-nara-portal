/* NARA HR PWA c090ec5e04
 * Cache: kerangka app (HTML dan kod satu versi, ikon, fon) sahaja → buka serta-merta. Versi baharu datang bersama service worker baharu, jadi HTML dan kod sentiasa sepadan.
 * TIDAK cache data: semua panggilan API (POST ke Apps Script) terus ke rangkaian.
 * Push: papar notifikasi FCM (Web Push) dan buka app bila ditekan. */
var V = 'nara-hr-c090ec5e04';
var SHELL = ['/hr/', '/hr/app-c090ec5e04.js', '/hr/manifest.webmanifest'];
var EXTRA = ['/hr/icons/icon-192.png', '/hr/icons/icon-512.png', '/hr/icons/icon-180.png', '/hr/icons/favicon.svg'];
self.addEventListener('install', function (e) {
  // Kerangka wajib; ikon pilihan (satu ikon hilang tidak menggagalkan pemasangan)
  e.waitUntil(caches.open(V).then(function (c) {
    return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })).then(function () { return c.match('/hr/'); }).then(function (r) { return r.text(); }).then(function (t) {
      if (t.indexOf('/hr/app-c090ec5e04.js') < 0) throw new Error('HTML versi lain'); // CDN masih memberi HTML lama: pemasangan dibatalkan, versi sedia ada kekal dan dicuba semula. HTML disimpan tetap, jadi HTML lama di sini akan kekal selama-lamanya
      return Promise.all(EXTRA.map(function (u) { return c.add(u).catch(function () {}); })); });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x !== V && x.indexOf('nara-hr') === 0; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
function swr(req, key, kekal) {
  return caches.open(V).then(function (c) {
    return c.match(key || req).then(function (hit) {
      if (hit && kekal) return hit; // fail bertanda versi tidak pernah berubah: tiada muat turun semula setiap kali app dibuka
      var net = fetch(req).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(key || req, res.clone()); return res; });
      return hit ? (net.catch(function () {}), hit) : net;
    });
  });
}
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.indexOf('/hr/') === 0) {
    if (r.mode === 'navigate') { if (u.pathname === '/hr/' || u.pathname === '/hr/index.html') e.respondWith(swr(r, '/hr/', true)); return; } // halaman lain (privacy, support) terus ke rangkaian
    if (u.pathname !== '/hr/sw.js') e.respondWith(swr(r, null, /\/app-[0-9a-f]{10}\.js$/.test(u.pathname)));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(swr(r, null, u.hostname === 'fonts.gstatic.com'));
});
self.addEventListener('message', function (e) { if (e.data && e.data.t === 'versi' && e.ports[0]) e.ports[0].postMessage({ v: 'c090ec5e04' }); }); // app bertanya versi mana yang sedia
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { notification: { body: e.data && e.data.text() } }; }
  var n = d.notification || {};
  var link = (d.fcmOptions && d.fcmOptions.link) || (d.data && d.data.link) || '/hr/';
  e.waitUntil(self.registration.showNotification(n.title || 'NARA HR', {
    body: n.body || '', icon: n.icon || '/hr/icons/icon-192.png', badge: '/hr/icons/badge-96.png',
    tag: n.tag || undefined, data: { link: link },
    vibrate: [120, 60, 120, 60, 320] // corak getar NARA (Android): dua ketuk pendek + satu panjang
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var link = (e.notification.data && e.notification.data.link) || '/hr/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) if (list[i].url.indexOf('/hr/') >= 0 && 'focus' in list[i]) return list[i].focus();
    return self.clients.openWindow(link);
  }));
});
