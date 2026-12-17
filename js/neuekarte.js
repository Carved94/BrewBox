// „+ Karte“ am Tisch: erst sagen, was es wird. Für Leute, die es eben noch nicht gab, liegen Namen bereit.
import { ARTEN, symbol, el } from './eintrag.js';
import { NAMEN, vorschlaege } from './namen.js';

const WAHL = ['person', 'ort', 'szene', 'notiz'];
let offen = null;
function zu() { offen?.remove(); offen = null; removeEventListener('pointerdown', daneben, true); removeEventListener('keydown', taste, true); }
const daneben = (e) => { if (offen && !offen.contains(e.target)) zu(); };
const taste = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const a = offen.anker; zu(); a.focus(); } };

/** Öffnet die Auswahl unter `anker`. lege(art, name) legt die Karte an, vergeben() liefert alle Namen der Welt. */
export async function waehleKarte(anker, { lege, vergeben }) {
  const war = offen?.anker === anker;
  zu();
  if (war) return;
  const namen = await vergeben(), merk = 'brewbox-namen', chips = el('div', { className: 'chips' });
  const nimm = (art, name) => { zu(); lege(art, name); };
  const sorte = el('select', { 'aria-label': 'Klang der Namen', onchange: () => { localStorage.setItem(merk, sorte.value); male(); } }, ...Object.keys(NAMEN).map((n) => el('option', { value: n }, n)));
  sorte.value = localStorage.getItem(merk) in NAMEN ? localStorage.getItem(merk) : 'Östlich';
  const male = () => chips.replaceChildren(...vorschlaege(sorte.value, namen).map((n) => el('button', { className: 'namenswahl', onclick: () => nimm('person', n) }, n)));
  male();
  offen = el('div', { className: 'neukarte', role: 'dialog', 'aria-label': 'Neue Karte' },
    el('div', { className: 'artwahl' }, ...WAHL.map((a) => el('button', { 'data-art': a, 'data-neu': a, onclick: () => nimm(a, '') }, symbol(a), ARTEN[a].name))),
    el('div', { className: 'namenkopf' }, el('span', {}, 'Person mit Namen'), sorte, el('button', { onclick: male, title: 'Sechs andere Namen' }, 'Andere')), chips);
  offen.anker = anker;
  document.body.append(offen);
  const r = anker.getBoundingClientRect(), b = offen.offsetWidth, h = offen.offsetHeight;
  offen.style.left = `${Math.max(8, Math.min(innerWidth - b - 8, r.left))}px`;
  offen.style.top = `${Math.max(8, r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6)}px`;
  offen.querySelector('button').focus({ preventScroll: true });
  addEventListener('pointerdown', daneben, true);
  addEventListener('keydown', taste, true);
}
