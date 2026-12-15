import { alle, angabe, aendereAngabe, beiAenderung, melden } from './speicher.js';
import { el } from './eintrag.js';
import { karte } from './karte.js';
import { starte } from './rahmen.js';

const matte = document.querySelector('#matte');
let gross = null;

async function zeige() {
  const da = new Map((await alle()).map((e) => [e.pfad, e]));
  const karten = ((await angabe('tisch')) ?? []).filter((p) => da.has(p));
  const abend = (await angabe('abend')) ?? {};
  if (!karten.includes(gross)) gross = null;
  document.querySelector('#leer').hidden = karten.length > 0;

  // Beim Neuzeichnen bleiben Leseposition und Tastaturfokus, wo sie waren.
  const stand = new Map([...matte.children].map((k) => [k.dataset.pfad, { seite: k.dataset.seite, oben: k.querySelector('.inhalt').scrollTop }]));
  const aktiv = document.activeElement?.dataset?.k, aktivPfad = document.activeElement?.closest?.('.karte')?.dataset.pfad;
  const seiteOben = scrollY;

  matte.replaceChildren(...karten.map((pfad) => {
    const k = karte(da.get(pfad).text, {
      gross: pfad === gross,
      abend: abend[pfad],
      merke: async (neu) => {
        await aendereAngabe('abend', (a = {}) => ({ ...a, [pfad]: { ...a[pfad], ...neu } }));
        melden({ art: 'tisch' });
      },
      knoepfe: [
        el('button', { 'data-k': 'gross', onclick: async () => {
          gross = pfad === gross ? null : pfad;
          await zeige();
          if (gross) matte.querySelector('.gross')?.scrollIntoView({ block: 'start' });
        } }, pfad === gross ? 'Klein' : 'Groß'),
        el('button', { 'data-k': 'weg', onclick: async () => {
          await aendereAngabe('tisch', (t = []) => t.filter((p) => p !== pfad));
          melden({ art: 'tisch' });
        } }, 'Zurücklegen'),
      ],
    });
    k.dataset.pfad = pfad;
    k.dataset.seite = [gross === pfad, abend[pfad]?.seite, abend[pfad]?.variante].join();
    return k;
  }));
  for (const k of matte.children) {
    const alt = stand.get(k.dataset.pfad), inhalt = k.querySelector('.inhalt');
    if (alt?.seite === k.dataset.seite) inhalt.scrollTop = alt.oben;
    weiter(k, inhalt);
    if (aktiv && k.dataset.pfad === aktivPfad) [...k.querySelectorAll('[data-k]')].find((b) => b.dataset.k === aktiv)?.focus({ preventScroll: true });
  }
  scrollTo(0, seiteOben);
}

/** Passt der Text nicht auf die Karte, sagt sie das und blättert auf Knopfdruck weiter. */
function weiter(k, inhalt) {
  const knopf = el('button', { className: 'weiter', 'data-k': 'weiter', onclick: () => {
    const ende = inhalt.scrollTop + inhalt.clientHeight >= inhalt.scrollHeight - 4;
    inhalt.scrollTop = ende ? 0 : inhalt.scrollTop + inhalt.clientHeight - 40;
  } });
  const pruefe = () => {
    knopf.hidden = inhalt.scrollHeight <= inhalt.clientHeight + 4;
    knopf.textContent = inhalt.scrollTop + inhalt.clientHeight >= inhalt.scrollHeight - 4 ? '▴ Anfang' : '▾ Weiter';
  };
  k.querySelector('footer').append(knopf);
  inhalt.addEventListener('scroll', pruefe, { passive: true });
  new ResizeObserver(pruefe).observe(inhalt);
  pruefe();
}

beiAenderung((w) => w.art !== 'stand' && zeige());
if (await starte()) {
  await zeige();
  document.fonts.ready.then(zeige); // mit der echten Schrift passt anders viel auf eine Karte
}
