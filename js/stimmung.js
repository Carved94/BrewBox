// Die Stimmung einer Welt: eine Akzentfarbe und ein Bild. Steht in welt/stimmung/stimmung.md und gilt damit auf allen Geräten.
// Bedienung und Kartenfarben bleiben überall gleich, siehe DESIGN.md, Regel 8.
import { bildAdresse, bildElement, legeBild, verkleinere } from './bilder.js';
import { speichere } from './abgleich.js';
import { schreibe, lies, el } from './eintrag.js';
import { neuerPfad } from './haende.js';
import { tue } from './zurueck.js';
import { hole } from './speicher.js';
import { fenster } from './zeit.js';
import { bannerBild, waehleAusschnitt, weich } from './banner.js';

export const stimmungPfad = (welt) => `${welt}/stimmung/stimmung.md`;
const FARBEN = [['', 'Ohne'], ['wein', 'Wein'], ['kupfer', 'Kupfer'], ['moos', 'Moos'], ['tiefsee', 'Tiefsee'], ['daemmerung', 'Dämmerung'], ['asche', 'Asche']];
const KRAFT = [['dezent', 'Dezent'], ['mittel', 'Mittel'], ['kraeftig', 'Kräftig'], ['kopf', 'Nur oben auf der Weltenuhr']];

const BANNER = [['', 'Aus'], ['an', 'Banner'], ['grund', 'Banner und Hintergrund']];

/** Schreibt Angaben zu einer Welt. Leeres fällt heraus. */
export async function setzeWelt(welt, neu) {
  const p = stimmungPfad(welt), da = !!(await hole(p));
  return tue(da ? [p] : [], async () => {
    const felder = { ...lies((await hole(p))?.text ?? '').felder, art: 'stimmung', name: 'Stimmung', ...neu };
    delete felder.papierkorb;
    for (const [k, w] of Object.entries(felder)) if (w === '') delete felder[k];
    await speichere(p, schreibe({ felder, text: '' }));
  }, () => (da ? [] : [p]));
}

/** mitte: die Spalte, die rollt. f: welt(), felder() der Stimmung, bilder() Pfade aus den Akten, name(), zeige(), akte() die offene Akte mit Banner oder null */
export function stimmung(mitte, f) {
  let bild = null, lauf = 0; // das Bild, das gerade hinter der Arbeit liegt
  const grund = el('div', { id: 'hintergrund', hidden: true, 'aria-hidden': 'true' });
  document.body.prepend(grund);
  // Beim Rollen wandert das Bild langsamer mit als der Text. Nur verschieben, nie neu zeichnen: So bleibt es auch auf schwachen Geräten flüssig.
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  let wartet = false;
  const rolle = () => {
    wartet = false;
    const y = ruhig.matches ? 0 : mitte.scrollTop;
    if (bild) bild.style.transform = `translate3d(0, ${-Math.min(innerHeight * 0.1, y * 0.06)}px, 0)`;
    const oben = mitte.querySelector('.rollbild');
    if (oben && y < 600) oben.style.transform = `translate3d(0, ${y * 0.3}px, 0)`;
  };
  mitte.addEventListener('scroll', () => { if (!wartet) { wartet = true; requestAnimationFrame(rolle); } }, { passive: true });
  const setze = (neu) => setzeWelt(f.welt(), neu);

  /** Farbe und Hintergrund anwenden. Läuft bei jedem Zeichnen. */
  async function wende() {
    const g = f.felder() ?? {}, da = FARBEN.some(([k]) => k && k === g.farbe);
    if (da) document.documentElement.dataset.stimmung = g.farbe; else delete document.documentElement.dataset.stimmung;
    // Hat die offene Akte ein Banner, liegt dessen Bereich verschwommen dahinter. Sonst gilt das Bild der Welt.
    const meiner = ++lauf, akte = g.banner === 'grund' ? f.akte() : null, ausAkte = akte && await weich(akte.bild, akte.ausschnitt), adresse = ausAkte || (g.bild && g.kraft !== 'kopf' ? await bildAdresse(g.bild) : null);
    if (meiner !== lauf) return; // inzwischen ist schon die nächste Seite dran
    const kraft = KRAFT.some(([k]) => k === g.kraft && k !== 'kopf') ? g.kraft : ausAkte ? 'mittel' : 'dezent';
    if (adresse) { if (bild?.getAttribute('src') !== adresse) wechsle(adresse); document.body.dataset.hintergrund = kraft; } else { grund.replaceChildren(); bild = null; delete document.body.dataset.hintergrund; }
    grund.hidden = !adresse;
    rolle();
  }
  /** Das neue Bild blendet über das alte. */
  function wechsle(adresse) {
    const alt = [...grund.children], neu = el('img', { src: adresse, alt: '', draggable: false });
    bild = neu; grund.append(neu);
    if (alt.length) { neu.className = 'blendet'; setTimeout(() => { for (const b of alt) b.remove(); neu.className = ''; }, 500); }
  }
  /** Banner über einer Akte, wenn es in dieser Welt eingeschaltet ist. */
  const mitBanner = () => !!f.felder()?.banner;
  function aktenbanner(x, tu) {
    requestAnimationFrame(rolle);
    return el('div', { className: 'aktenbanner' }, el('button', { className: 'bannerknopf', 'data-k': 'bild', 'aria-label': `Bild von ${x.name} groß zeigen`, onclick: tu.gross }, bannerBild(x.felder.bild, x.felder.ausschnitt)),
      x.tot ? null : el('div', { className: 'bannertun' }, el('button', { 'data-k': 'ausschnitt', onclick: () => waehleAusschnitt(x.felder.bild, x.felder.ausschnitt, tu.ausschnitt) }, 'Bereich wählen'), ...(tu.mehr ?? [])));
  }
  /** Oben auf der Weltenuhr: Name der Welt, dazu ihr Bild. */
  function kopf() {
    const g = f.felder() ?? {};
    requestAnimationFrame(rolle);
    return el('header', { className: `weltkopf${g.bild ? ' mitbild' : ''}` }, g.bild ? bannerBild(g.bild, g.ausschnitt) : null, el('h1', {}, f.name()), el('button', { 'data-k': 'stimmung', onclick: oeffne }, 'Stimmung …'));
  }
  function oeffne() {
    const feld = el('div', { className: 'zeitinhalt stimmungsfenster' }), meldung = el('p', { className: 'frage', role: 'status' });
    const wahl = el('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Bilddatei für den Hintergrund', onchange: async () => {
      const [d] = wahl.files, welt = f.welt(); wahl.value = '';
      if (!d) return;
      meldung.textContent = 'Bild wird verkleinert …';
      try { const daten = await verkleinere(d, 2560), p = neuerPfad(welt, 'bild', 'hintergrund').replace(/\.md$/, '.jpg'); await legeBild({ pfad: p, daten, wartet: true }); meldung.textContent = ''; await stelle({ bild: p, ausschnitt: '' }); } catch (x) { meldung.textContent = x.message; }
    } });
    const stelle = async (neu) => { await setze(neu); await f.zeige(); male(); };
    const gruppe = (name, werte, jetzt, k, mehr = () => null) => el('div', { className: 'chips stimmungswahl', role: 'group', 'aria-label': name }, ...werte.map(([w, n]) => el('button', { 'aria-pressed': String(w === jetzt), 'data-k': `st:${k}:${w}`, onclick: () => stelle({ [k]: w }) }, mehr(w), n)));
    const male = () => {
      const g = f.felder() ?? {}, andere = f.bilder().filter((p) => p !== g.bild).slice(0, 12), fokus = document.activeElement?.dataset?.k;
      feld.replaceChildren(...[el('h3', {}, 'Farbe'), gruppe('Farbe', FARBEN, g.farbe ?? '', 'farbe', (w) => (w ? el('i', { className: 'farbtupfer', 'data-farbe': w }) : null)),
        el('h3', {}, 'Bild'), g.bild ? bildElement(g.bild, 'stimmungsbild', 'Bild der Welt') : el('p', { className: 'frage' }, 'Am besten quer und eher ruhig, zum Beispiel eine Landschaft.'),
        el('div', { className: 'chips' }, el('button', { className: g.bild ? '' : 'haupt', 'data-k': 'st:waehle', onclick: () => wahl.click() }, g.bild ? 'Anderes Bild' : 'Bild wählen'), g.bild ? el('button', { 'data-k': 'st:ausschnitt', onclick: () => waehleAusschnitt(g.bild, g.ausschnitt, (a) => stelle({ ausschnitt: a })) }, 'Bereich wählen') : null, g.bild ? el('button', { className: 'leise', 'data-k': 'st:bildweg', onclick: () => stelle({ bild: '', ausschnitt: '' }) }, 'Entfernen') : null), wahl, meldung,
        andere.length ? el('p', { className: 'frage' }, 'Oder eins aus deinen Akten:') : null, andere.length ? el('div', { className: 'bilderreihe' }, ...andere.map((p) => el('button', { 'aria-label': 'Dieses Bild nehmen', 'data-k': `st:nimm:${p}`, onclick: () => stelle({ bild: p, ausschnitt: '' }) }, bildElement(p, '', '')))) : null,
        el('h3', {}, 'Bilder in Akten'), gruppe('Bilder in Akten', BANNER, g.banner ?? '', 'banner'), el('p', { className: 'frage' }, { an: 'Das Bild einer Akte steht oben als Banner.', grund: 'Dazu liegt das Banner verschwommen hinter der Arbeit, solange die Akte offen ist.' }[g.banner] ?? 'Bilder bleiben normale Bilder in der Akte.'),
        g.bild || g.banner === 'grund' ? el('h3', {}, 'Wie deutlich hinter der Arbeit?') : null, g.bild || g.banner === 'grund' ? gruppe('Wie deutlich', g.bild ? KRAFT : KRAFT.slice(0, 3), g.kraft || (g.bild ? 'dezent' : 'mittel'), 'kraft') : null].filter(Boolean));
      if (fokus) feld.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    };
    male();
    fenster('Stimmung der Welt', feld);
  }
  return { wende, kopf, oeffne, mitBanner, aktenbanner };
}
