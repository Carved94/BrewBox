// Gemeinsames für alle Seiten: Programm offline halten, Anmeldung verlangen, Stand anzeigen.
import { angabe, beiAenderung } from './speicher.js';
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

export async function starte({ anmeldungNoetig = true } = {}) {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((f) => console.warn('Offline-Kopie', f));
  if (anmeldungNoetig && !await angabe('schluessel')) { location.replace('./'); return false; }
  await holeNach();
  const anzeige = document.querySelector('#stand');
  const zeige = async () => {
    const s = await standText();
    anzeige.textContent = s.text;
    anzeige.dataset.art = s.art;
  };
  if (anzeige) {
    anzeige.addEventListener('click', abgleichen);
    beiAenderung(zeige);
    await zeige();
  }
  starteAbgleich();
  return true;
}
