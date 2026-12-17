// Hält das Programm offline verfügbar. Eine Fassung wird ganz oder gar nicht geladen und wechselt erst auf Knopfdruck:
// So mischt schlechtes WLAN nie alte und neue Dateien, und kein Hochladen stört einen laufenden Abend.
// Die nächsten zwei Zeilen schreibt pruefung/fassung.py. Nicht von Hand ändern.
const FASSUNG = '18.12.2026, 2f1b';
const DATEIEN = {"index.html":"e0085fe62811","kasten.html":"a4a5f8d4b331","spieler.html":"eb5f0435ee4a","spieltisch.html":"9d6e080da523","manifest.webmanifest":"f9bfd8957ebd","bild/symbol-180.png":"cd2d0ad9eb7d","bild/symbol-512.png":"5a1f07d34aeb","css/brewbox.css":"4be4e7a70764","js/abend.js":"bb648e81274d","js/abgleich.js":"36ca7a586f7f","js/akte.js":"45a1c5628b6f","js/auftrag.js":"283a556f26c0","js/banner.js":"a7ad8e14feca","js/bilder.js":"4907508b36c6","js/config.js":"43c72d5e6335","js/druck.js":"c1a4b835b08a","js/eintrag.js":"3c80d695bf15","js/fuerspieler.js":"6e18205fe97e","js/geschichte.js":"073a8668c7c6","js/haende.js":"ce427e49a8a1","js/jetzt.js":"e7f248e0699b","js/kampf.js":"f2112c3be9e3","js/karte.js":"c4de195fb184","js/kartenbilder.js":"d1484cc89821","js/kartenstil.js":"095a85ad3c60","js/kartenwerkstatt.js":"160d246ed3c6","js/kasten.js":"c478e9c561a1","js/landkarte.js":"aba69242c54a","js/legende.js":"30736222adc5","js/leiste.js":"1c9792583daf","js/leitfragen.js":"c7a885a2ea59","js/menue.js":"ab5bb478d167","js/nachtrag.js":"8a93dc529e5f","js/namen.js":"508f3086504b","js/netz.js":"fc00c2fff73d","js/neuekarte.js":"82952d7dee0c","js/notablage.js":"314bb00191b4","js/rahmen.js":"c2d3d4a590e3","js/regelakte.js":"3fe709903bc8","js/regeln.js":"7e8f32640e57","js/satz.js":"ac60353367c1","js/schirm.js":"c79f733f902d","js/schreibfeld.js":"741df119388d","js/skriptfeld.js":"83c4eb005d24","js/speicher.js":"8ab578d1b768","js/spieltisch.js":"1d908923b1a9","js/start.js":"3ac12f3947d6","js/stimmung.js":"f1048387cb17","js/svgmalen.js":"320ca9a6bd59","js/uhr.js":"762f6b8f6688","js/vorbereiten.js":"e717c2de65d0","js/welten.js":"bab3b9507e94","js/werkstatt.js":"4fe66b435824","js/zeigen.js":"99a210507646","js/zeit.js":"5e5ea03eb00f","js/ziehen.js":"d0c074e53830","js/zoomen.js":"61315b933f91","js/zurueck.js":"fd85ee0ff97f","schrift/asans.woff2":"1e99a631c725","schrift/asans7.woff2":"68c315147d99","schrift/asansi.woff2":"22cbbfee0bc6","schrift/barlow.woff2":"215a93c696f4","schrift/elite.woff2":"770493d84cbb","schrift/federo.woff2":"18bd9648ff05","schrift/fell.woff2":"248300df1647","schrift/felli.woff2":"8fc678575e83","schrift/fraktur.woff2":"a467466874b5","schrift/garamond.woff2":"912929dba0fa","schrift/garamond7.woff2":"ae7cef029eea","schrift/garamondi.woff2":"fc5851c4466e","schrift/grenze.woff2":"09fb5ce19eee","schrift/kalam.woff2":"954410601a82","schrift/kalam7.woff2":"252063af6ade","schrift/literata.woff2":"9adbeac5b167","schrift/marcellus.woff2":"8a539799d12e","schrift/petit.woff2":"15aca35ee16a","schrift/source-sans.woff2":"19143dca0759","schrift/spectral.woff2":"cf8daee3b83c","schrift/spectral7.woff2":"5276f202cce6","schrift/spectrali.woff2":"db397149a9f7","./":"e0085fe62811"};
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
