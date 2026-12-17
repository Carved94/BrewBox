// Die Stimmung einer Welt: eine Akzentfarbe und ein Bild. Steht in welt/stimmung/stimmung.md und gilt damit auf allen Geräten.
// Bedienung und Kartenfarben bleiben überall gleich, siehe DESIGN.md, Regel 8.
import { bildAdresse, bildElement, legeBild, verkleinere } from './bilder.js';
import { speichere } from './abgleich.js';
import { schreibe, lies, el } from './eintrag.js';
import { neuerPfad } from './haende.js';
import { tue } from './zurueck.js';
import { hole } from './speicher.js';
import { fenster } from './zeit.js';

export const stimmungPfad = (welt) => `${welt}/stimmung/stimmung.md`;
const FARBEN = [['', 'Ohne'], ['wein', 'Wein'], ['kupfer', 'Kupfer'], ['moos', 'Moos'], ['tiefsee', 'Tiefsee'], ['daemmerung', 'Dämmerung'], ['asche', 'Asche']];
const KRAFT = [['dezent', 'Dezent'], ['mittel', 'Mittel'], ['kraeftig', 'Kräftig'], ['kopf', 'Nur oben auf der Weltenuhr']];

/** mitte: die Spalte, die rollt. f: welt(), felder() der Stimmung, bilder() Pfade aus den Akten, name(), zeige() */
export function stimmung(mitte, f) {
  const bild = el('img', { alt: '', draggable: false }), grund = el('div', { id: 'hintergrund', hidden: true, 'aria-hidden': 'true' });
  document.body.prepend(grund);
  // Beim Rollen wandert das Bild langsamer mit als der Text. Nur verschieben, nie neu zeichnen: So bleibt es auch auf schwachen Geräten flüssig.
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  let wartet = false;
  const rolle = () => {
    wartet = false;
    const y = ruhig.matches ? 0 : mitte.scrollTop;
    if (!grund.hidden) bild.style.transform = `translate3d(0, ${-Math.min(innerHeight * 0.1, y * 0.06)}px, 0)`;
    const oben = mitte.querySelector('.weltkopf img');
    if (oben && y < 600) oben.style.transform = `translate3d(0, ${y * 0.3}px, 0)`;
  };
  mitte.addEventListener('scroll', () => { if (!wartet) { wartet = true; requestAnimationFrame(rolle); } }, { passive: true });
  const setze = (neu) => { const p = stimmungPfad(f.welt()), da = !!f.felder(); return tue(da ? [p] : [], async () => { const alt = lies((await hole(p))?.text ?? '').felder; delete alt.papierkorb; await speichere(p, schreibe({ felder: { ...alt, art: 'stimmung', name: 'Stimmung', ...neu }, text: '' })); }, () => (da ? [] : [p])); };

  /** Farbe und Hintergrund anwenden. Läuft bei jedem Zeichnen. */
  async function wende() {
    const g = f.felder() ?? {}, da = FARBEN.some(([k]) => k && k === g.farbe);
    if (da) document.documentElement.dataset.stimmung = g.farbe; else delete document.documentElement.dataset.stimmung;
    const adresse = g.bild && g.kraft !== 'kopf' ? await bildAdresse(g.bild) : null;
    grund.hidden = !adresse;
    if (adresse) { if (bild.getAttribute('src') !== adresse) bild.src = adresse; if (!bild.isConnected) grund.append(bild); document.body.dataset.hintergrund = KRAFT.some(([k]) => k === g.kraft) ? g.kraft : 'dezent'; } else { bild.remove(); delete document.body.dataset.hintergrund; }
    rolle();
  }
  /** Oben auf der Weltenuhr: Name der Welt, dazu ihr Bild. */
  function kopf() {
    const g = f.felder() ?? {};
    requestAnimationFrame(rolle);
    return el('header', { className: `weltkopf${g.bild ? ' mitbild' : ''}` }, g.bild ? el('div', { className: 'weltbild' }, bildElement(g.bild, '', '')) : null, el('h1', {}, f.name()), el('button', { 'data-k': 'stimmung', onclick: oeffne }, 'Stimmung …'));
  }
  function oeffne() {
    const feld = el('div', { className: 'zeitinhalt stimmungsfenster' }), meldung = el('p', { className: 'frage', role: 'status' });
    const wahl = el('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Bilddatei für den Hintergrund', onchange: async () => {
      const [d] = wahl.files, welt = f.welt(); wahl.value = '';
      if (!d) return;
      meldung.textContent = 'Bild wird verkleinert …';
      try { const daten = await verkleinere(d, 2560), p = neuerPfad(welt, 'bild', 'hintergrund').replace(/\.md$/, '.jpg'); await legeBild({ pfad: p, daten, wartet: true }); meldung.textContent = ''; await stelle({ bild: p }); } catch (x) { meldung.textContent = x.message; }
    } });
    const stelle = async (neu) => { await setze(neu); await f.zeige(); male(); };
    const gruppe = (name, werte, jetzt, k, mehr = () => null) => el('div', { className: 'chips stimmungswahl', role: 'group', 'aria-label': name }, ...werte.map(([w, n]) => el('button', { 'aria-pressed': String(w === jetzt), 'data-k': `st:${k}:${w}`, onclick: () => stelle({ [k]: w }) }, mehr(w), n)));
    const male = () => {
      const g = f.felder() ?? {}, andere = f.bilder().filter((p) => p !== g.bild).slice(0, 12), fokus = document.activeElement?.dataset?.k;
      feld.replaceChildren(...[el('h3', {}, 'Farbe'), gruppe('Farbe', FARBEN, g.farbe ?? '', 'farbe', (w) => (w ? el('i', { className: 'farbtupfer', 'data-farbe': w }) : null)),
        el('h3', {}, 'Bild'), g.bild ? bildElement(g.bild, 'stimmungsbild', 'Bild der Welt') : el('p', { className: 'frage' }, 'Am besten quer und eher ruhig, zum Beispiel eine Landschaft.'),
        el('div', { className: 'chips' }, el('button', { className: g.bild ? '' : 'haupt', 'data-k': 'st:waehle', onclick: () => wahl.click() }, g.bild ? 'Anderes Bild' : 'Bild wählen'), g.bild ? el('button', { className: 'leise', 'data-k': 'st:bildweg', onclick: () => stelle({ bild: '' }) }, 'Entfernen') : null), wahl, meldung,
        andere.length ? el('p', { className: 'frage' }, 'Oder eins aus deinen Akten:') : null, andere.length ? el('div', { className: 'bilderreihe' }, ...andere.map((p) => el('button', { 'aria-label': 'Dieses Bild nehmen', 'data-k': `st:nimm:${p}`, onclick: () => stelle({ bild: p }) }, bildElement(p, '', '')))) : null,
        g.bild ? el('h3', {}, 'Wie deutlich hinter der Arbeit?') : null, g.bild ? gruppe('Wie deutlich', KRAFT, g.kraft || 'dezent', 'kraft') : null].filter(Boolean));
      if (fokus) feld.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    };
    male();
    fenster('Stimmung der Welt', feld);
  }
  return { wende, kopf };
}
