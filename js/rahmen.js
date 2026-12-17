// Gemeinsames für alle Seiten: Programm offline halten, Anmeldung verlangen, Stand anzeigen.
import { angabe, beiAenderung } from './speicher.js';
import { el } from './eintrag.js';
import { holeNach } from './notablage.js';
import { standText, starteAbgleich, abgleichen } from './abgleich.js';

// Nacht ist Standard. Die Wahl gilt je Gerät und sofort in allen Fenstern.
const licht = () => { try { return localStorage.getItem('brewbox-licht') === 'tag' ? 'tag' : 'nacht'; } catch { return 'nacht'; } };
function zeigeLicht() {
  document.documentElement.dataset.licht = licht();
  const knopf = document.querySelector('#licht');
  if (knopf) knopf.textContent = licht() === 'tag' ? 'Nachtmodus' : 'Tagmodus';
}
zeigeLicht();
addEventListener('storage', zeigeLicht);
document.querySelector('#licht')?.addEventListener('click', () => {
  localStorage.setItem('brewbox-licht', licht() === 'tag' ? 'nacht' : 'tag');
  zeigeLicht();
});

// Eine neue Fassung lädt im Hintergrund und wartet. Gewechselt wird erst auf Knopfdruck, dann in allen Fenstern zugleich.
async function fassungen() {
  const sw = navigator.serviceWorker, anmeldung = await sw.register('sw.js'), eingebettet = window.parent !== window;
  const name = (arbeiter) => new Promise((ok) => { const k = new MessageChannel(); k.port1.onmessage = (e) => ok(e.data); setTimeout(() => ok(''), 1500); arbeiter.postMessage('fassung', [k.port2]); });
  const zeigeName = async () => { const n = document.querySelector('#fassung'); if (n && sw.controller) { const t = await name(sw.controller); n.textContent = t ? `Fassung vom ${t}` : ''; } };
  const biete = () => {
    // Beim allerersten Besuch gibt es nichts zu wechseln.
    if (!anmeldung.waiting || !sw.controller || eingebettet || document.querySelector('.neuefassung')) return;
    const spaeter = el('button', { className: 'leise', onclick: () => kasten.remove() }, 'Später');
    const kasten = el('div', { className: 'neuefassung', role: 'status' }, el('span', {}, 'Eine neue Fassung von BrewBox ist da.'), el('button', { className: 'haupt', onclick: () => anmeldung.waiting?.postMessage('wechseln') }, 'Jetzt wechseln'), spaeter);
    document.body.append(kasten);
  };
  let hatte = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (hatte && !eingebettet) location.reload(); hatte = true; zeigeName(); });
  const beobachte = (a) => a?.addEventListener('statechange', () => a.state === 'installed' && biete());
  beobachte(anmeldung.installing);
  anmeldung.addEventListener('updatefound', () => beobachte(anmeldung.installing));
  biete();
  zeigeName();
  const sieh = () => document.visibilityState === 'visible' && navigator.onLine && anmeldung.update().catch(() => {});
  setInterval(sieh, 30 * 60_000);
  document.addEventListener('visibilitychange', sieh);
}

export async function starte({ anmeldungNoetig = true } = {}) {
  if ('serviceWorker' in navigator) fassungen().catch((f) => console.warn('Offline-Kopie', f));
  if (anmeldungNoetig && !await angabe('schluessel')) { location.replace('./'); return false; }
  await holeNach();
  const anzeige = document.querySelector('#stand');
  const zeige = async () => {
    const s = await standText();
    anzeige.textContent = s.text;
    anzeige.dataset.art = s.art;
  };
  if (anzeige) {
    anzeige.addEventListener('click', () => abgleichen({ sofort: true }));
    beiAenderung(zeige);
    await zeige();
  }
  starteAbgleich();
  return true;
}
