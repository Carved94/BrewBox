// Hält das Programm offline verfügbar. Eine Fassung wird ganz oder gar nicht geladen und wechselt erst auf Knopfdruck:
// So mischt schlechtes WLAN nie alte und neue Dateien, und kein Hochladen stört einen laufenden Abend.
// Die nächsten zwei Zeilen schreibt pruefung/fassung.py. Nicht von Hand ändern.
const FASSUNG = '22.12.2026, 6f7d';
const DATEIEN = {"index.html":"e0085fe62811","kasten.html":"a4a5f8d4b331","spieler.html":"eb5f0435ee4a","spieltisch.html":"9d6e080da523","manifest.webmanifest":"f9bfd8957ebd","bild/symbol-180.png":"cd2d0ad9eb7d","bild/symbol-512.png":"5a1f07d34aeb","css/brewbox.css":"c9e71b9c69b7","js/abend.js":"bb648e81274d","js/abgleich.js":"9ea63669d40f","js/akte.js":"ecc391933227","js/archiv.js":"d071bae98993","js/auftrag.js":"465ea4128a7b","js/banner.js":"a7ad8e14feca","js/bilder.js":"aeffc2c3ed79","js/chronik.js":"9df4af4286dd","js/config.js":"43c72d5e6335","js/druck.js":"c1a4b835b08a","js/eintrag.js":"53b9f4705a8c","js/fuerspieler.js":"6e18205fe97e","js/geschichte.js":"c03d34933466","js/haende.js":"cce4322490a9","js/jetzt.js":"e7f248e0699b","js/kampf.js":"37d800069b1f","js/karte.js":"c4de195fb184","js/kartenbilder.js":"d1484cc89821","js/kartenstil.js":"095a85ad3c60","js/kartenwerkstatt.js":"160d246ed3c6","js/kasten.js":"b736146c0382","js/klappe.js":"5403f63e0b24","js/landkarte.js":"aba69242c54a","js/legende.js":"30736222adc5","js/leiste.js":"9b565dcf5e6a","js/leitfragen.js":"c7a885a2ea59","js/menue.js":"ab5bb478d167","js/nachtrag.js":"02624caf77c3","js/namen.js":"508f3086504b","js/netz.js":"94aae461036f","js/neuekarte.js":"740dddd8c4c4","js/notablage.js":"314bb00191b4","js/rahmen.js":"c2d3d4a590e3","js/regelakte.js":"3fe709903bc8","js/regeln.js":"aacb766cd3ab","js/sammlung.js":"fd3438c9d940","js/satz.js":"ac60353367c1","js/schirm.js":"c79f733f902d","js/schreibfeld.js":"741df119388d","js/skriptfeld.js":"83c4eb005d24","js/speicher.js":"127c9bd74ac1","js/spieltisch.js":"806696fc400c","js/start.js":"3ac12f3947d6","js/stimmung.js":"f1048387cb17","js/svgmalen.js":"320ca9a6bd59","js/uhr.js":"b6d8091e843e","js/umbenennen.js":"833ad73d2e84","js/vorbereiten.js":"7daffe5d0a4a","js/welten.js":"bab3b9507e94","js/werkstatt.js":"e1fce8567221","js/zeigen.js":"99a210507646","js/zeit.js":"5d74cea9dcef","js/ziehen.js":"d0c074e53830","js/zoomen.js":"7d9b115e2708","js/zurueck.js":"fd85ee0ff97f","schrift/asans.woff2":"1e99a631c725","schrift/asans7.woff2":"68c315147d99","schrift/asansi.woff2":"22cbbfee0bc6","schrift/barlow.woff2":"215a93c696f4","schrift/elite.woff2":"770493d84cbb","schrift/federo.woff2":"18bd9648ff05","schrift/fell.woff2":"248300df1647","schrift/felli.woff2":"8fc678575e83","schrift/fraktur.woff2":"a467466874b5","schrift/garamond.woff2":"912929dba0fa","schrift/garamond7.woff2":"ae7cef029eea","schrift/garamondi.woff2":"fc5851c4466e","schrift/grenze.woff2":"09fb5ce19eee","schrift/kalam.woff2":"954410601a82","schrift/kalam7.woff2":"252063af6ade","schrift/literata.woff2":"9adbeac5b167","schrift/marcellus.woff2":"8a539799d12e","schrift/petit.woff2":"15aca35ee16a","schrift/source-sans.woff2":"19143dca0759","schrift/spectral.woff2":"cf8daee3b83c","schrift/spectral7.woff2":"5276f202cce6","schrift/spectrali.woff2":"db397149a9f7","./":"e0085fe62811"};
const VORNE = 'brewbox-fassung-', LAGER = VORNE + FASSUNG;
const kurz = async (daten) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', daten))].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('');

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const alles = await Promise.all(Object.entries(DATEIEN).map(async ([pfad, soll]) => {
    const a = await fetch(new Request(pfad, { cache: 'reload' }));
    if (!a.ok) throw new Error(`${pfad}: ${a.status}`);
    const daten = await a.clone().arrayBuffer();
    // GitHub verteilt neue Dateien nicht alle im selben Augenblick. Passt eine nicht dazu, versucht es der Browser später noch einmal.
    if (await kurz(daten) !== soll) throw new Error(`${pfad} gehört zu einer anderen Fassung`);
    return [pfad, a];
  }));
  const lager = await caches.open(LAGER);
  await Promise.all(alles.map(([pfad, a]) => lager.put(pfad, a)));
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('brewbox-') && n !== LAGER) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('message', (e) => {
  if (e.data === 'wechseln') self.skipWaiting();
  if (e.data === 'fassung') e.ports[0].postMessage(FASSUNG);
});
self.addEventListener('fetch', (e) => {
  const ziel = new URL(e.request.url);
  if (e.request.method !== 'GET' || ziel.origin !== location.origin) return;
  e.respondWith(caches.open(LAGER).then((l) => l.match(ziel.href, { ignoreSearch: true })).then((a) => a ?? fetch(e.request)));
});
