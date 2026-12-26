const CACHE_NAME = 'imat-arena-shell-v30';
const SHELL_ASSETS = [
  './',
  './index.html',
  './questions-bank.js',
  './anatomy-simulator.js',
  './diagram-zoom.js',
  './galvanic-cell.js',
  './physics-lab.js',
  './math-lab.js',
  './heart-anatomy.js',
  './heart-3d.js',
  './bio-3d.js',
  './anatomy-live.js',
  './lungs-anatomy.js',
  './nephron-anatomy.js',
  './digestive-anatomy.js',
  './neuron-anatomy.js',
  './manifest.json',
  './icon.svg',
  './ui-polish.css',
  './ui-enhance.js',
  './books/manifest.json',
  './books/cheatsheet.json',
  './books/bio/bio-cell-transport.json',
  './books/chem/chem-acid-base-buffer.json',
  './books/phys/phys-fluids.json',
  './books/math/math-algebra-explog.json',
  './books/logic/logic-reasoning.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept dynamic API, Google Apps Script, Gemini, YouTube, or Instagram endpoints
  if (
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('generativelanguage.googleapis.com') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('youtube.com') ||
    url.hostname.includes('instagram.com')
  ) {
    return;
  }

  // Cache-first for Google Fonts stylesheets & font files
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        }).catch(() => cached);
      })
    );
    return;
  }

  // Network-first with offline cache fallback for same-origin app shell & scripts
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});
