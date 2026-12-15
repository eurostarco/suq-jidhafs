const CACHE_NAME = 'suq-jidhafs-v1';
const CORE_ASSETS = [
  '/suq-jidhafs/',
  '/suq-jidhafs/index.html',
  '/suq-jidhafs/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // عدم تخزين طلبات الأسعار المباشرة أو الخدمات الخارجية في الكاش
  if (url.origin !== self.location.origin) {
    return;
  }

  // تحديث الصفحة الرئيسية أولاً مع الرجوع للكاش عند انقطاع الاتصال
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname === '/suq-jidhafs/') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('/suq-jidhafs/index.html')))
    );
    return;
  }

  // بقية الملفات المحلية (مثل الصور وmanifest): من الكاش ثم الشبكة
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});