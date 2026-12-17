// Woran man eine Karte erkennt: Form zeigt die Familie, Farbe und Zeichen zeigen die Art.
import { ARTEN, symbol, el } from './eintrag.js';
import { fenster } from './zeit.js';

const FAMILIEN = [
  ['akte', 'Akten', 'Form: Reiter oben links. Sie gehören zur Welt und ändern sich mit.', ['person', 'sc', 'ort', 'fraktion', 'plot', 'lore', 'geschichte', 'landkarte']],
  ['spiel', 'Spielkarten', 'Form: voller Balken oben. Für den Abend geschrieben.', ['szene', 'skript', 'handout', 'notiz', 'ereignis']],
  ['regel', 'Regelkarten', 'Form: Doppelrahmen. Werte und Kampf.', ['encounter', 'statblock', 'schauplatz', 'gegenstand', 'loot']],
];
/** Das Kennzeichen einer Art, gleich auf dem Tisch, im Kasten und in der Legende. */
export const artband = (art, ...mehr) => el('div', { className: `artband ${ARTEN[art].familie}`, 'data-art': art }, symbol(art), el('b', {}, ARTEN[art].name), ...mehr);
export function legende() {
  fenster('Kartenarten', el('div', { className: 'zeitinhalt legende' }, ...FAMILIEN.map(([, name, satz, arten]) => el('section', {}, el('h3', {}, name), el('p', { className: 'frage' }, satz), el('div', { className: 'legendenreihe' }, ...arten.map((a) => artband(a)))))));
}
