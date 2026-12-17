// ファイルを変更して公開するときは、必ずVERSIONを上げる（上げないと利用者に届かない）
const VERSION = '3';
const PREFIX = 'catan-support-', CACHE = PREFIX + VERSION;
const FILES = ['./', 'style.css', 'js/app.js', 'js/core.js', 'js/data.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'}))))
));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // 同じgithub.io上の別アプリのキャッシュには触らない
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    return await c.match(r.mode === 'navigate' ? './' : r, {ignoreSearch:true}) || fetch(r);
  })());
});
