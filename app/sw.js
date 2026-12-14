// Offline-ondersteuning: de app en het lesmateriaal worden bewaard op het toestel.
// Verhoog VERSIE bij elke nieuwe publicatie, dan halen toestellen de nieuwe inhoud op.
const VERSIE = 'spaans-2026-12-14b';
const BESTANDEN = ['./', './index.html', './blocks.json', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIE).then(c => c.addAll(BESTANDEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSIE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Eerst het netwerk (verse inhoud), bij geen verbinding de bewaarde versie.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok && new URL(e.request.url).origin === location.origin) { const k = r.clone(); caches.open(VERSIE).then(c => c.put(e.request, k)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
