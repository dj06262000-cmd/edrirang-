/* 아이와 제주 동쪽 여행 PWA service worker */
const CACHE = 'course-pwa-v3';
const APP_SHELL = [
  './course.html',
  './course.webmanifest',
  './icons/course-192.png',
  './icons/course-512.png',
  './icons/course-maskable-512.png',
  './icons/course-apple-touch-icon.png',
  './jeju-carrot-poster.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('course-pwa-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 제휴·지도 등 외부 요청은 그대로 통과

  if (req.mode === 'navigate') {
    // 네트워크 우선, 오프라인이면 캐시된 앱 셸로 폴백
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('./course.html', copy));
          return res;
        })
        .catch(() => caches.match('./course.html', { ignoreSearch: true }))
    );
    return;
  }

  // 정적 자산: 캐시 우선, 없으면 네트워크 후 캐시
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
