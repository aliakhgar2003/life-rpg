// Life RPG service worker — resilient offline support. VERSION and ASSETS are filled by tools/build.mjs
const VERSION = 'life-rpg-launch-200';
const ASSETS = ["./","./css/app.css","./fonts/Inter.woff2","./fonts/Orbitron.woff2","./fonts/Vazirmatn-Bold.woff2","./fonts/Vazirmatn-Medium.woff2","./fonts/Vazirmatn-Regular.woff2","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./index.html","./js/avatar.js","./js/charts.js","./js/content.js","./js/engine.js","./js/fx.js","./js/i18n.js","./js/icons.js","./js/main.js","./js/qr.js","./js/vendor-qrcode.js","./js/sync.js","./js/sync-config.js","./js/sync-crypto.js","./js/sync-merge.js","./js/sync-store.js","./manifest.webmanifest"];
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION).then(c =>
      Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))
    ).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname;
  const isAppShell = req.mode === 'navigate' || /\.(html|js|css)$/.test(path) || path.endsWith('/');
  if (isAppShell) {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req.mode === 'navigate' ? './index.html' : req, copy));
        }
        return res;
      }).catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true }))
    );
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
