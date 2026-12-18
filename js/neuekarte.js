// „+ Karte“ am Tisch: erst sagen, was es wird. Für Leute, die es eben noch nicht gab, liegen Namen bereit.
import { ARTEN, symbol, el } from './eintrag.js';
import { NAMEN, vorschlaege } from './namen.js';
import { klappeAuf, klappeOffen, klappeZu } from './klappe.js';

const WAHL = ['person', 'ort', 'szene', 'notiz'];
/** Öffnet die Auswahl unter `anker`. lege(art, name) legt die Karte an, vergeben() liefert alle Namen der Welt. */
export async function waehleKarte(anker, { lege, vergeben }) {
  if (klappeOffen('neu')) return klappeZu();
  const namen = await vergeben(), merk = 'brewbox-namen', chips = el('div', { className: 'chips' });
  const nimm = (art, name) => { klappeZu(); lege(art, name); };
  const sorte = el('select', { 'aria-label': 'Klang der Namen', onchange: () => { localStorage.setItem(merk, sorte.value); male(); } }, ...Object.keys(NAMEN).map((n) => el('option', { value: n }, n)));
  sorte.value = localStorage.getItem(merk) in NAMEN ? localStorage.getItem(merk) : 'Östlich';
  const male = () => chips.replaceChildren(...vorschlaege(sorte.value, namen).map((n) => el('button', { className: 'namenswahl', onclick: () => nimm('person', n) }, n)));
  male();
  klappeAuf(anker, 'neu', 'Neue Karte',
    el('div', { className: 'artwahl' }, ...WAHL.map((a) => el('button', { 'data-art': a, 'data-neu': a, onclick: () => nimm(a, '') }, symbol(a), ARTEN[a].name))),
    el('div', { className: 'namenkopf' }, el('span', {}, 'Person mit Namen'), sorte, el('button', { onclick: male, title: 'Sechs andere Namen' }, 'Andere')), chips);
}
