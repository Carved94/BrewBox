// Ein kleines Fenster an einem Knopf. Es hängt an der Seite, nicht an der Karte: Zeichnet der Tisch neu, bleibt Angefangenes stehen.
import { el } from './eintrag.js';

let offen = null;
export function klappeZu() { offen?.remove(); offen = null; removeEventListener('pointerdown', daneben, true); removeEventListener('keydown', taste, true); }
const daneben = (e) => { if (offen && !offen.contains(e.target)) klappeZu(); };
const taste = (e) => {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const a = offen.anker; klappeZu(); a.focus(); }
  else if (e.key.startsWith('Arrow') && offen.contains(e.target)) e.stopPropagation(); // sonst blättert die Karte darunter
};
export const klappeOffen = (kennung) => !!offen && offen.kennung === kennung;
/** Öffnet das Fenster unter `anker`. kennung: dieselbe noch einmal geöffnet heißt zu, das prüft der Aufrufer mit klappeOffen. */
export function klappeAuf(anker, kennung, name, ...inhalt) {
  klappeZu();
  offen = el('div', { className: 'neukarte', role: 'dialog', 'aria-label': name }, ...inhalt);
  Object.assign(offen, { anker, kennung });
  document.body.append(offen);
  const r = anker.getBoundingClientRect(), b = offen.offsetWidth, h = offen.offsetHeight;
  offen.style.left = `${Math.max(8, Math.min(innerWidth - b - 8, r.left))}px`;
  offen.style.top = `${Math.max(8, r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6)}px`;
  // Mit Tastatur gleich schreiben, auf dem Tablet bleibt die Bildschirmtastatur unten.
  (matchMedia('(pointer: fine)').matches && offen.querySelector('input') || offen.querySelector('button, input')).focus({ preventScroll: true });
  addEventListener('pointerdown', daneben, true);
  addEventListener('keydown', taste, true);
}
