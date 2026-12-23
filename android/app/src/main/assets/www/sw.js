const CACHE_NAME = 'mathforge-mobile-v7';
const ASSETS = [
  './',
  './index.html',
  './mobile.css',
  './mobile.js',
  './manifest.webmanifest',
  './assets/app_cover.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './engine/math-typeset.css',
  './engine/wps-equation-editor.css',
  './engine/free-studio.css',
  './engine/graph-workbench.css',
  './engine/study-hub.css',
  './engine/ai-assistant.css',
  './engine/math-parser.js',
  './engine/school-math-engine.js',
  './engine/calculus-engine.js',
  './engine/linalg-engine.js',
  './engine/plot2d-engine.js',
  './engine/plot3d-engine.js',
  './engine/presets-and-symbols.js',
  './engine/free-expr-engine.js',
  './engine/wps-equation-editor.js',
  './engine/free-studio.js',
  './engine/graph-workbench.js',
  './engine/study-hub.js',
  './engine/ai-assistant.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
      if (resp && resp.status === 200) {
        const copy = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
      }
      return resp;
    }).catch(() => cached))
  );
});
