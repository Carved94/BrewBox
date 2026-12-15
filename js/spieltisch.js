import { alle, angabe, aendereAngabe, beiAenderung, melden } from './speicher.js';
import { ARTEN, artVon, lies, symbol, el } from './eintrag.js';
import { starte } from './rahmen.js';

const matte = document.querySelector('#matte');
let gross = null;

async function zeige() {
  const da = new Map((await alle()).map((e) => [e.pfad, e]));
  const karten = ((await angabe('tisch')) ?? []).filter((p) => da.has(p));
  if (!karten.includes(gross)) gross = null;
  document.querySelector('#leer').hidden = karten.length > 0;
  matte.replaceChildren(...karten.map((pfad) => {
    const { felder, text } = lies(da.get(pfad).text), art = artVon(felder);
    return el('article', { className: `karte${pfad === gross ? ' gross' : ''}`, 'data-art': art },
      el('header', {}, symbol(art), ARTEN[art].name),
      el('h2', {}, felder.name || 'Ohne Namen'),
      el('p', {}, text),
      el('footer', {},
        el('button', { onclick: () => { gross = pfad === gross ? null : pfad; zeige(); } }, pfad === gross ? 'Klein' : 'Groß'),
        el('button', { onclick: async () => {
          await aendereAngabe('tisch', (t = []) => t.filter((p) => p !== pfad));
          melden({ art: 'tisch' });
        } }, 'Zurücklegen')));
  }));
}
beiAenderung((w) => w.art !== 'stand' && zeige());
if (await starte()) zeige();
