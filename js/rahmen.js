// Gemeinsames für alle Seiten: Programm offline halten, Anmeldung verlangen, Stand anzeigen.
import { angabe, beiAenderung } from './speicher.js';
import { standText, starteAbgleich, abgleichen } from './abgleich.js';

export async function starte({ anmeldungNoetig = true } = {}) {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((f) => console.warn('Offline-Kopie', f));
  if (anmeldungNoetig && !await angabe('schluessel')) { location.replace('./'); return false; }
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
