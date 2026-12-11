/* Fix It Now — caché sin conexión (PWA) */
const CACHE = 'fixitnow-v18';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/core.js', 'js/config.js', 'js/art.js', 'js/hero.js', 'js/devices.js', 'js/devices2.js', 'js/devices3.js', 'js/devices4.js', 'js/devices5.js', 'js/devices6.js', 'js/devices7.js', 'js/talk.js', 'js/shop.js', 'js/services.js', 'js/engine.js', 'js/guide.js', 'js/main.js',
  'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => {
    const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); return r;
  }).catch(() => caches.match(e.request).then((m) => m || caches.match('index.html'))));
});
