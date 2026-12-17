// Hält das Programm offline verfügbar. Mit Netz gilt immer die neueste Fassung.
const LAGER = 'brewbox-programm';
const DATEIEN = ['./', 'spieltisch.html', 'kasten.html', 'css/brewbox.css', 'manifest.webmanifest', 'bild/symbol-180.png', 'bild/symbol-512.png', 'schrift/literata.woff2', 'schrift/source-sans.woff2',
  ...['asans', 'asans7', 'asansi', 'barlow', 'elite', 'federo', 'fell', 'felli', 'fraktur', 'garamond', 'garamond7', 'garamondi', 'grenze', 'kalam', 'kalam7', 'marcellus', 'petit', 'spectral', 'spectral7', 'spectrali'].map((n) => `schrift/${n}.woff2`),
  ...['config', 'speicher', 'eintrag', 'haende', 'leiste', 'vorbereiten', 'ziehen', 'zurueck', 'karte', 'abgleich', 'rahmen', 'start', 'akte', 'bilder', 'jetzt', 'zoomen', 'netz', 'landkarte', 'abend', 'nachtrag', 'fuerspieler', 'notablage', 'zeit', 'uhr', 'leitfragen', 'geschichte', 'regeln', 'kampf', 'regelakte', 'druck', 'satz', 'kartenbilder', 'svgmalen', 'kartenstil', 'kartenwerkstatt', 'auftrag', 'menue', 'stimmung', 'banner', 'welten', 'skriptfeld', 'schreibfeld', 'werkstatt', 'kasten', 'spieltisch'].map((n) => `js/${n}.js`)];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(LAGER).then((l) => l.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const ziel = new URL(e.request.url);
  if (e.request.method !== 'GET' || ziel.origin !== location.origin) return;
  ziel.search = '';
  e.respondWith((async () => {
    const lager = await caches.open(LAGER);
    const netz = fetch(ziel.href, { cache: 'no-cache' }).then(async (a) => {
      if (a.ok) await lager.put(ziel.href, a.clone());
      return a;
    });
    netz.catch(() => {});
    const alt = await lager.match(ziel.href);
    if (!alt) return netz;
    const spaet = new Promise((ok) => setTimeout(() => ok(alt), 3000)); // schlechtes WLAN: nicht ewig warten
    return Promise.race([netz.then((a) => (a.ok ? a : alt)), spaet]).catch(() => alt);
  })());
});
