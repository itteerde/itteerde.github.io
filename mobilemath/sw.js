/* MobileMath service worker: cache the app shell so it works offline.
   Bump VERSION whenever you change any file, so phones pick up the update. */
const VERSION = 'mobilemath-v4';
const ASSETS = ['./', 'index.html', 'style.css', 'app.js', 'worker.js', 'plotapi.js', 'plotview.js', 'docs.js', 'examples.js', 'helpview.js', 'math.js', 'manifest.json',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mobilemath-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => r.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
