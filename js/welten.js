// Welten verwalten: anlegen, umbenennen, weglegen, löschen, zurückholen.
// Der Ordner einer Welt heißt immer gleich, denn alle Verknüpfungen nennen ihn. Angezeigter Name und Zustand stehen in welt/stimmung/stimmung.md.
import { INTERN, artVon, lies, el } from './eintrag.js';
import { imKorb } from './speicher.js';
import { istRegelwerk } from './regeln.js';
import { neuerPfad } from './haende.js';
import { setzeWelt, stimmungPfad } from './stimmung.js';
import { bannerBild } from './banner.js';
import { fenster } from './zeit.js';

const gross = (s) => s.charAt(0).toLocaleUpperCase('de') + s.slice(1);
const BELEGT = new Set(['regelwerk', 'sicherung', 'vorlagen', 'werkzeug']); // andere Ordner im Daten-Repo
const heute = () => new Date().toLocaleDateString('sv');

/** Alle Welten: Ordner -> { ordner, titel, zahl, felder, ruht }. ruht: '', 'archiv' oder 'korb'. */
export function weltenAus(roh) {
  const aus = new Map();
  for (const x of roh) {
    if (istRegelwerk(x.pfad)) continue;
    const ordner = x.pfad.split('/')[0], w = aus.get(ordner) ?? { ordner, titel: gross(ordner), zahl: 0, felder: {}, ruht: '' };
    aus.set(ordner, w);
    if (imKorb(x.text)) continue;
    const { felder } = lies(x.text);
    if (x.pfad === stimmungPfad(ordner)) { w.felder = felder; w.titel = felder.weltname || w.titel; w.ruht = ['archiv', 'korb'].includes(felder.ruht) ? felder.ruht : ''; }
    else if (!INTERN.has(artVon(felder))) w.zahl++;
  }
  return aus;
}
export function neuerOrdner(name, da) {
  const kurz = neuerPfad('w', 'x', name).split('/')[2].replace(/-[0-9a-f]{6}\.md$/, ''), stamm = kurz === 'x' ? 'welt' : kurz;
  let n = stamm;
  for (let i = 2; da.has(n) || BELEGT.has(n); i++) n = `${stamm}-${i}`;
  return n;
}

/** f: welten() Map, jetzt() Ordner, wechsle(ordner), zeige(), stimmung() öffnet das Fenster der jetzigen Welt */
export function weltenfenster(f) {
  const feld = el('div', { className: 'zeitinhalt weltenfenster' }), name = el('input', { placeholder: 'Name der neuen Welt', 'aria-label': 'Name der neuen Welt', autocomplete: 'off', 'data-k': 'weltname' });
  let offen = null; // { ordner, was }: wo gerade umbenannt oder nachgefragt wird
  const dann = async (tu) => { await tu(); offen = null; await f.zeige(); male(); };
  const neu = el('form', { className: 'stapelname', onsubmit: async (ev) => {
    ev.preventDefault();
    const n = name.value.trim();
    if (!n) return name.focus();
    name.value = '';
    const ordner = neuerOrdner(n, f.welten());
    await setzeWelt(ordner, { weltname: n });
    zu(); await f.wechsle(ordner);
  } }, name, el('button', { className: 'haupt', 'data-k': 'weltneu' }, 'Welt anlegen'));
  // Die letzte Welt darf nicht verschwinden, und wer die offene weglegt, landet in einer anderen.
  const ruhe = (w, ruht) => dann(async () => { const andere = [...f.welten().values()].filter((x) => !x.ruht && x.ordner !== w.ordner).sort((a, b) => b.zahl - a.zahl)[0]; await setzeWelt(w.ordner, { ruht, ruhtseit: heute() }); if (w.ordner === f.jetzt() && andere) await f.wechsle(andere.ordner); });
  const knopf = (w, was, text, tu, mehr = {}) => el('button', { 'data-k': `welt:${was}:${w.ordner}`, onclick: tu, ...mehr }, text);
  function zeile(w, letzte) {
    const hier = w.ordner === f.jetzt(), auf = offen?.ordner === w.ordner ? offen.was : '', zahl = `${w.zahl} ${w.zahl === 1 ? 'Eintrag' : 'Einträge'}`;
    const frage = (was) => { offen = { ordner: w.ordner, was }; male(); feld.querySelector('[data-auf] :is(input, button)')?.focus(); };
    let tun;
    if (auf === 'name') {
      const n = el('input', { value: w.titel, 'aria-label': `Neuer Name für ${w.titel}`, autocomplete: 'off' });
      tun = el('form', { className: 'stapelname', 'data-auf': '', onsubmit: (ev) => { ev.preventDefault(); if (n.value.trim()) dann(() => setzeWelt(w.ordner, { weltname: n.value.trim() })); } }, n, el('button', { className: 'haupt' }, 'Sichern'), el('button', { type: 'button', className: 'leise', onclick: () => { offen = null; male(); } }, 'Abbrechen'));
    } else if (auf === 'korb') {
      tun = el('div', { 'data-auf': '' }, el('p', {}, `„${w.titel}“ mit ${zahl} verschwindet aus allen Listen. Zurückholen kannst du sie hier jederzeit.`), el('div', { className: 'chips' }, knopf(w, 'korbja', 'In den Papierkorb', () => ruhe(w, 'korb'), { className: 'haupt' }), el('button', { className: 'leise', onclick: () => { offen = null; male(); } }, 'Abbrechen')));
    } else if (w.ruht) {
      tun = el('div', { className: 'chips' }, knopf(w, 'zurueck', 'Zurückholen', () => dann(() => setzeWelt(w.ordner, { ruht: '', ruhtseit: '' }))), w.ruht === 'archiv' ? knopf(w, 'korb', 'Löschen', () => frage('korb'), { className: 'leise' }) : null);
    } else {
      tun = el('div', { className: 'chips' }, hier ? null : knopf(w, 'oeffnen', 'Öffnen', async () => { zu(); await f.wechsle(w.ordner); }), knopf(w, 'name', 'Umbenennen', () => frage('name')), knopf(w, 'stimmung', 'Stimmung …', async () => { zu(); if (!hier) await f.wechsle(w.ordner); f.stimmung(); }),
        knopf(w, 'archiv', 'Weglegen', () => ruhe(w, 'archiv'), { disabled: letzte, title: letzte ? 'Die letzte Welt bleibt' : 'Aus den Listen nehmen, ohne etwas zu löschen' }), knopf(w, 'korb', 'Löschen', () => frage('korb'), { className: 'leise', disabled: letzte }));
    }
    return el('li', { className: `weltzeile${hier ? ' hier' : ''}`, 'data-welt': w.ordner }, w.felder.bild && !w.ruht ? el('div', { className: 'weltstreifen' }, bannerBild(w.felder.bild, w.felder.ausschnitt)) : null,
      el('div', { className: 'weltname' }, el('b', {}, w.titel), el('small', {}, [hier ? 'gerade offen' : '', zahl, w.ruht && w.felder.ruhtseit ? `seit ${w.felder.ruhtseit.split('-').reverse().join('.')}` : ''].filter(Boolean).join(' · '))), tun);
  }
  function male() {
    const alle = [...f.welten().values()].sort((a, b) => a.titel.localeCompare(b.titel, 'de')), da = alle.filter((w) => !w.ruht), teil = (titel, xs) => (xs.length ? [el('h3', {}, titel), el('ul', { className: 'weltliste' }, ...xs.map((w) => zeile(w, false)))] : []);
    feld.replaceChildren(el('ul', { className: 'weltliste' }, ...da.map((w) => zeile(w, da.length < 2))), neu, ...teil('Weggelegt', alle.filter((w) => w.ruht === 'archiv')), ...teil('Papierkorb', alle.filter((w) => w.ruht === 'korb')));
  }
  male();
  const { zu } = fenster('Welten', feld);
}
