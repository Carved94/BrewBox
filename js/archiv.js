// Das Archiv: gespielte Playmats und Hände. Sie sind aus allen Listen verschwunden und kommen mit einem Tipp wieder.
import { el, symbol } from './eintrag.js';
import { abschnitteAus, archivierte, mitgehende, setzeArchiv, waehlePlaymat } from './haende.js';
import { hole } from './speicher.js';
import { sage, tue } from './zurueck.js';
import { fenster } from './zeit.js';

const anzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
export async function legeInsArchiv(pfad, name) {
  const p = await mitgehende(pfad);
  await tue(p, () => setzeArchiv(p));
  sage(`„${name}“ liegt im Archiv${p.length > 1 ? `, mit ${anzahl(p.length - 1, 'Hand', 'Händen')}` : ''}`);
}
export const archivGefuellt = async () => (await archivierte('playmat')).length + (await archivierte('hand')).length > 0;
export async function zeigeArchiv() {
  const inhalt = el('div', { className: 'zeitinhalt archiv' }), { zu } = fenster('Archiv', inhalt);
  async function male() {
    const matten = await archivierte('playmat'), texte = await Promise.all(matten.map(async (m) => abschnitteAus((await hole(m.pfad)).text).flatMap((a) => a.haende)));
    const haende = await archivierte('hand'), inMatte = new Set(texte.flat()), neueste = (a, b) => b.felder.archiv.localeCompare(a.felder.archiv);
    const zeile = (e, art, zusatz) => el('li', { 'data-pfad': e.pfad }, symbol(art), el('span', {}, el('b', {}, e.felder.name || 'Ohne Namen'), el('small', {}, [`seit ${e.felder.archiv.split('-').reverse().join('.')}`, zusatz].filter(Boolean).join(', '))),
      el('button', { onclick: async () => {
        const p = await mitgehende(e.pfad, false);
        await tue(p, async () => { await setzeArchiv(p, false); if (art === 'playmat') await waehlePlaymat(e.pfad); });
        sage(`„${e.felder.name || 'Ohne Namen'}“ ist wieder da`);
        if (art === 'playmat') zu(); else male();
      } }, 'Zurückholen'));
    const zahl = new Map(matten.map((m, i) => [m.pfad, texte[i].length])), einzeln = haende.filter((h) => !inMatte.has(h.pfad)), gehoert = haende.filter((h) => inMatte.has(h.pfad));
    inhalt.replaceChildren(...[
      matten.length ? el('section', {}, el('h3', {}, 'Playmats'), el('p', { className: 'frage' }, 'Kommen mit ihren Händen zurück und sind dann gleich gewählt.'), el('ul', {}, ...matten.sort(neueste).map((m) => zeile(m, 'playmat', anzahl(zahl.get(m.pfad), 'Hand', 'Hände'))))) : null,
      einzeln.length ? el('section', {}, el('h3', {}, 'Hände'), el('ul', {}, ...einzeln.sort(neueste).map((h) => zeile(h, 'hand')))) : null,
      gehoert.length ? el('details', {}, el('summary', {}, `Einzelne Hände aus diesen Playmats (${gehoert.length})`), el('ul', {}, ...gehoert.map((h) => zeile(h, 'hand')))) : null,
      matten.length + haende.length ? null : el('p', { className: 'nichts' }, 'Das Archiv ist leer.')].filter(Boolean));
  }
  await male();
}
