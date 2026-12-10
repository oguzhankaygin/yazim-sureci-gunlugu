const ON_EK = 'yazim-sureci-gunlugu-';
const ONBELLEK = ON_EK + 'v8';
const DOSYALAR = [
  './', './index.html', './style.css', './app.js', './sw.js', './.nojekyll',
  './lib/metin.js', './lib/fark.js', './lib/gunluk.js', './lib/rapor.js',
  './lib/claude.js', './lib/ornek.js', './lib/rubrik.js', './lib/koc.js', './lib/koc-claude.js', './lib/tartisma.js', './lib/karne.js', './lib/karne-claude.js', './lib/yonerge.js', './lib/yonerge-claude.js',
  './manifest.webmanifest', './ikon.svg', './ikon-192.png', './ikon-512.png'
];

self.addEventListener('install', olay => {
  olay.waitUntil(caches.open(ONBELLEK).then(onbellek => onbellek.addAll(DOSYALAR)));
});

self.addEventListener('activate', olay => {
  olay.waitUntil((async () => {
    const adlar = await caches.keys();
    await Promise.all(adlar.filter(ad => ad.startsWith(ON_EK) && ad !== ONBELLEK)
      .map(ad => caches.delete(ad)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', olay => {
  const istek = olay.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return;
  olay.respondWith((async () => {
    const onbellek = await caches.open(ONBELLEK);
    try {
      const yanit = await fetch(istek);
      if (yanit.ok) {
        try {
          await onbellek.put(istek, yanit.clone());
        } catch {
          // Önbellek dolu olsa da ağ yanıtı kullanılabilir.
        }
      }
      return yanit;
    } catch {
      return await onbellek.match(istek, { ignoreSearch: true }) ?? Response.error();
    }
  })());
});
