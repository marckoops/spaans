// Offline-ondersteuning: de app en het lesmateriaal worden bewaard op het toestel.
// Verhoog VERSIE bij elke nieuwe publicatie, dan halen toestellen de nieuwe inhoud op.
const VERSIE='spaans-2026-12-23a';
const BESTANDEN = ['./', './index.html', './blocks.json', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];

// Italiaans pas bewaren als iemand het gebruikt; wie het al had, houdt het ook na een update.
const ITALIAANS = ['./blocks-it.json', './manifest-it.webmanifest', './icon-it-192.png', './icon-it-180.png'];
const italiaans = async () => {
  try {
    const oud = (await caches.keys()).filter(k => k.startsWith('spaans-') && k !== VERSIE);
    for (const k of oud) if (await (await caches.open(k)).match('./blocks-it.json', { ignoreSearch: true })) {
      const c = await caches.open(VERSIE);
      await c.addAll(ITALIAANS.map(b => new Request(b, { cache: 'reload' })));
      return;
    }
  } catch (e) {}
};

self.addEventListener('install', e => {
  // cache:'reload' slaat de browsercache over, zodat app en lesmateriaal altijd bij elkaar horen
  e.waitUntil(caches.open(VERSIE).then(c => c.addAll(BESTANDEN.map(b => new Request(b, { cache: 'reload' })))).then(italiaans).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // alleen eigen oude versies opruimen: op hetzelfde adres kunnen andere apps staan
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('spaans-') && k !== VERSIE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Eerst het netwerk (verse inhoud). Duurt dat langer dan 3 seconden, of gaat het mis, dan de bewaarde versie.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const bewaard = async () => {
    const c = await caches.open(VERSIE);
    return await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('./index.html') : undefined);
  };
  const net = fetch(e.request).then(async r => {
    if (r.ok) { const k = r.clone(); const c = await caches.open(VERSIE); await c.put(e.request, k).catch(() => {}); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const traag = new Promise(r => setTimeout(r, 3000, null));
    const r = await Promise.race([net.catch(() => null), traag]);
    if (r && r.ok) return r;
    return await bewaard() || r || net.catch(() => Response.error());
  })());
});
