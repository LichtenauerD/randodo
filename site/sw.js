// Service worker de la page de présentation (randodo.dlichtenauer.fr/).
// Il garde la page d'accueil et les pages légales pour qu'elles s'ouvrent sans réseau,
// laisse passer tout le reste (l'appli, sous /app/, a son propre service worker),
// et nettoie les caches de l'appli qui a brièvement vécu à la racine (versions 1.16).
const V = 'randodo-site-3';
const PAGES = ['/', '/mentions-legales', '/confidentialite', '/conditions', '/suppression-des-donnees', '/legal.css', '/site.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.allSettled(PAGES.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (/^randodo-1\.1[0-6]\./.test(k) || (k.startsWith('randodo-site-') && k !== V)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !PAGES.includes(url.pathname)) return;
  // Réseau d'abord (les pages légales doivent être à jour), copie gardée pour le hors-ligne.
  e.respondWith(fetch(req).then((res) => {
    if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(V).then((c) => c.put(url.pathname, copy)); }
    return res;
  }).catch(() => caches.match(url.pathname, { cacheName: V }).then((r) => r || Response.error())));
});
