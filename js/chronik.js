// Die Chronik: alle gespielten Sessions an einem Ort. Ein Ereignis steht nur hier und nennt die Akten, die es betrifft.
// Diese Akten zeigen es dann von selbst an. So gibt es eine Geschichte statt fünfzig Bruchstücke.
// In der Datei, unter „## Ereignisse“:
//   - Was geschah
//     zweite Zeile
//     → betrifft: welt/person/olga.md | Till
//     → weiß davon: Der Graf über seine Raben | Olga
import { hole } from './speicher.js';
import { speichere } from './abgleich.js';
import { ARTEN, el, lies, schreibe, symbol } from './eintrag.js';
import { feldWert, setzeFeld } from './akte.js';
import { alsElemente } from './schreibfeld.js';
import { neuerPfad } from './haende.js';
import { tue } from './zurueck.js';

const BETRIFFT = /^ {2,}→ betrifft: (.*)$/, WISSEN = /^ {2,}→ weiß davon: (.*)$/;
const teile = (t) => t.split('|').map((x) => x.trim()).filter(Boolean);
/** [{ text, betrifft: [Pfad oder Name], wissen: [{ wer, wodurch }] }] */
export function ereignisseAus(text) {
  const aus = [];
  for (const z of feldWert(text, 'seite:Ereignisse').split('\n')) {
    const b = z.match(BETRIFFT), w = z.match(WISSEN), letzter = aus.at(-1);
    if (/^- /.test(z)) aus.push({ text: z.slice(2), betrifft: [], wissen: [] });
    else if (!letzter) { if (z.trim()) aus.push({ text: z.trim(), betrifft: [], wissen: [] }); } else if (b) letzter.betrifft = teile(b[1]);
    else if (w) letzter.wissen = teile(w[1]).map((x) => { const i = x.indexOf(' über '); return i < 0 ? { wer: x, wodurch: '' } : { wer: x.slice(0, i), wodurch: x.slice(i + 6) }; });
    else if (z.trim()) letzter.text += `\n${z.trim()}`;
  }
  return aus;
}
export const ereignisseText = (liste) => liste.map((e) => {
  // Eine Zeile, die selbst wie ein Verweis oder Listenpunkt aussieht, würde beim Lesen zu etwas anderem.
  const zeilen = e.text.split('\n').map((z) => z.trim()).filter(Boolean).map((z, i) => (i ? z.replace(/^→ (betrifft|weiß davon):/, '$1:') : z));
  return [`- ${zeilen[0] ?? ''}`, ...zeilen.slice(1).map((z) => `  ${z}`), e.betrifft.length ? `  → betrifft: ${e.betrifft.join(' | ')}` : '', e.wissen.length ? `  → weiß davon: ${e.wissen.map((w) => (w.wodurch ? `${w.wer} über ${w.wodurch}` : w.wer)).join(' | ')}` : ''].filter(Boolean).join('\n');
}).join('\n');
export const setzeEreignisse = (text, liste) => setzeFeld(text, 'seite:Ereignisse', ereignisseText(liste));
const tagDeutsch = (t) => (/^\d{4}-\d\d-\d\d$/.test(t ?? '') ? t.split('-').reverse().join('.') : t ?? '');
export const nachAbend = (a, b) => (a.felder.tag ?? '').localeCompare(b.felder.tag ?? '') || (Number(a.felder.nummer) || 0) - (Number(b.felder.nummer) || 0) || a.pfad.localeCompare(b.pfad);
export const sessionsAus = (liste) => liste.filter((x) => x.art === 'protokoll' && !x.tot).sort(nachAbend);
/** Welche Nummer die nächste Session trägt. Zählt niemand, zählt sie die Protokolle. */
export const naechsteNummer = (kopfe) => Math.max(kopfe.length, 0, ...kopfe.map((k) => Number(k.nummer) || 0)) + 1;
/** Die Zusammenfassung. Ältere Protokolle haben sie ohne Überschrift. */
const kurzfassung = (x) => feldWert(x.roh, 'seite:Auf einen Blick') || feldWert(x.roh, 'frei');
const marke = (x) => (x.felder.nummer ? `Session ${x.felder.nummer}` : tagDeutsch(x.felder.tag) || x.name);
const titel = (x) => (x.felder.nummer ? x.name.replace(new RegExp(`^Session ${x.felder.nummer}(: *|$)`), '') : x.name);

const kurz = (t) => { const r = t.replace(/\*\*|==/g, '').replace(/\s+/g, ' '); return r.length > 190 ? `${r.slice(0, 190).replace(/\s+\S*$/, '')} …` : r; };
const worte = (t) => (t.match(/[\p{L}\p{N}]+/gu) ?? []).join(' ');
/** Teilt das Feld „Chronik“ einer Akte: Zeilen „- **20.01.2026:** …“, die wörtlich schon in der Session dieses Tages stehen, sind Abschriften. sessions: [{ felder, text }] */
export function teileAbschriften(feld, sessions) {
  const tage = new Map(), rest = [], doppelt = [];
  for (const s of sessions) tage.set(tagDeutsch(s.felder.tag), `${tage.get(tagDeutsch(s.felder.tag)) ?? ''} ${worte(s.text)} `);
  for (const z of feld.split('\n')) { const m = z.match(/^- \*\*(\d\d\.\d\d\.\d{4}):\*\* (.+)$/); (m && worte(m[2]) && tage.get(m[1])?.includes(` ${worte(m[2])} `) ? doppelt : rest).push(z); }
  return { rest: rest.join('\n').trim(), doppelt: doppelt.join('\n') };
}
/** Für den Spieltisch: Die letzten drei Ereignisse stehen auf der Karte unter „Chronik“. Nur zum Zeigen, gespeichert wird das nie. liste: [{ pfad, text }] */
export function mitChronik(liste) {
  const abende = liste.filter((e) => e.pfad.split('/')[1] === 'protokoll').map((e) => { const { felder } = lies(e.text); return { pfad: e.pfad, text: e.text, felder, name: felder.name ?? '' }; }).sort(nachAbend).reverse(), zeilen = new Map();
  if (!abende.length) return (e) => e;
  for (const s of abende) for (const x of ereignisseAus(s.text).reverse()) for (const b of new Set(x.betrifft)) { const k = /\.md$/.test(b) ? b : `${s.pfad.split('/')[0]}|${b.toLocaleLowerCase('de')}`; zeilen.set(k, [...(zeilen.get(k) ?? []), { s, x }]); }
  return (e) => {
    const { felder } = lies(e.text);
    if (!['person', 'sc', 'ort', 'fraktion', 'plot'].includes(felder.art)) return e;
    const namen = [felder.name, ...(felder.alias ?? '').split(',')].map((n) => (n ?? '').trim().toLocaleLowerCase('de')).filter(Boolean).map((n) => `${e.pfad.split('/')[0]}|${n}`);
    const funde = [...new Map([e.pfad, ...namen].flatMap((k) => zeilen.get(k) ?? []).map((z) => [z.x, z])).values()].sort((a, b) => nachAbend(b.s, a.s)).slice(0, 3);
    if (!funde.length) return e;
    const alt = teileAbschriften(feldWert(e.text, 'seite:Chronik'), abende.filter((s) => s.pfad.split('/')[0] === e.pfad.split('/')[0])).rest;
    return { ...e, text: setzeFeld(e.text, 'seite:Chronik', [...funde.map(({ s, x }) => `- **${marke(s)}:** ${kurz(x.text)}`), ...(alt ? ['', alt] : [])].join('\n')) };
  };
}

/** f: welt(), liste(), da(pfad), oeffne(pfad), gehe(was, wert), wer(text) -> Einträge, vornamen() -> [[Name, Eintrag]], nenne() -> (text) -> Knoten, spieler(pfad), zeige() */
export function chronik(f) {
  const z = { mit: '', wissen: '', suche: '', auf: null, alt: false }; // auf: aufgeklappte Sessions, null: nur die jüngste
  let form = null, welt = null, sprung = null, gleichNeu = null; // gleichNeu: beim Ankommen sofort ein Ereignis schreiben // form: { pfad, i } wird gerade geschrieben, i = -1 ist ein neues Ereignis
  const wurzel = el('div', { className: 'chronik' });
  const speicher = new Map(); // Pfad -> { roh, liste }
  const ereignisse = (x) => { const s = speicher.get(x.pfad); if (s?.roh === x.roh) return s.liste; const liste = ereignisseAus(x.roh); speicher.set(x.pfad, { roh: x.roh, liste }); return liste; };
  /** Ein Ziel ist ein Pfad oder ein Name. Ein Name findet seine Akte, sobald es sie gibt. */
  function ziel(t) {
    if (/^[^/|]+\/[^/|]+\/[^/|]+\.md$/.test(t)) { const x = f.da(t); return x && !x.tot ? { x, name: x.kurz } : null; }
    const k = t.toLocaleLowerCase('de'), x = f.liste().find((y) => y.art !== 'protokoll' && y.rufe.some((n) => n.toLocaleLowerCase('de') === k)) ?? f.vornamen().find(([n]) => n.toLocaleLowerCase('de') === k)?.[1];
    return { x, name: x?.kurz ?? t };
  }
  const trifft = (e, pfad) => e.betrifft.some((t) => t === pfad || ziel(t)?.x?.pfad === pfad);

  const chip = (t) => { const y = ziel(t); if (!y) return null; return y.x ? el('button', { className: 'akteverweis', 'data-art': y.x.art, 'data-k': `cz:${y.x.pfad}`, title: `${ARTEN[y.x.art].name} öffnen`, onclick: () => f.oeffne(y.x.pfad) }, symbol(y.x.art), y.name) : el('span', { className: 'ohneakte', title: 'Dazu gibt es noch keine Akte' }, y.name); };
  const weissEs = (w) => el('span', { className: 'weiss' }, el('b', {}, `${w.wer} weiß es`), w.wodurch ? `, über ${w.wodurch}` : '');
  const aendere = (pfad, wie) => tue([pfad], async () => { const t = (await hole(pfad)).text, l = ereignisseAus(t); wie(l); await speichere(pfad, setzeEreignisse(t, l)); });
  const zu = async () => { form = null; document.activeElement?.blur(); await f.zeige(); zeichne(); };

  function formular(x, i) {
    const alt = ereignisse(x)[i] ?? { text: '', betrifft: [], wissen: [] }, neu = i < 0 || !ereignisse(x)[i];
    let betrifft = [...alt.betrifft]; const weg = new Set();
    const text = el('textarea', { rows: 3, value: alt.text, placeholder: 'Was ist geschehen?', 'aria-label': 'Was ist geschehen?', 'data-k': 'cftext' }), marken = el('div', { className: 'chips', role: 'group', 'aria-label': 'Wen oder was betrifft es?' });
    const mehr = el('input', { placeholder: 'Wen oder was noch?', 'aria-label': 'Wen oder was betrifft es noch?', autocomplete: 'off', 'data-k': 'cfmehr' }), vor = el('div', { className: 'chips' }), meldung = el('p', { className: 'frage', role: 'status' });
    const wissen = el('input', { value: alt.wissen.map((w) => (w.wodurch ? `${w.wer} über ${w.wodurch}` : w.wer)).join(' | '), placeholder: 'z. B. Der Graf über seine Raben', 'aria-label': 'Wer weiß davon?', autocomplete: 'off', 'data-k': 'cfwissen' });
    const drin = (p) => betrifft.some((t) => t === p || ziel(t)?.x?.pfad === p);
    const male = () => marken.replaceChildren(...betrifft.map((t) => { const y = ziel(t); return y && el('button', { type: 'button', 'data-art': y.x?.art ?? '', 'aria-label': `${y.name} herausnehmen`, title: 'Herausnehmen', onclick: () => { betrifft = betrifft.filter((b) => b !== t); if (y.x) weg.add(y.x.pfad); male(); } }, y.x ? symbol(y.x.art) : null, y.name, ' ✕'); }).filter(Boolean));
    // Wer im Text beim Namen genannt wird, steht schon da. Was man herausnimmt, bleibt draußen.
    const lese = () => { for (const y of f.wer(text.value)) if (!drin(y.pfad) && !weg.has(y.pfad)) betrifft.push(y.pfad); male(); };
    if (neu) text.addEventListener('input', lese);
    const nimm = (t) => { if (!betrifft.includes(t)) betrifft.push(t); mehr.value = ''; vor.replaceChildren(); male(); mehr.focus(); };
    mehr.addEventListener('input', () => {
      const s = mehr.value.trim().toLocaleLowerCase('de'), t = !s ? [] : f.liste().filter((y) => y.art !== 'protokoll' && !drin(y.pfad) && [y.name, ...y.rufe].some((n) => n.toLocaleLowerCase('de').includes(s))).sort((a, b) => Number(!a.name.toLocaleLowerCase('de').startsWith(s)) - Number(!b.name.toLocaleLowerCase('de').startsWith(s)) || a.name.localeCompare(b.name, 'de')).slice(0, 7);
      vor.replaceChildren(...t.map((y) => el('button', { type: 'button', 'data-art': y.art, 'data-k': `cfn:${y.pfad}`, onclick: () => nimm(y.pfad) }, symbol(y.art), y.name)), ...(s && !t.some((y) => y.name.toLocaleLowerCase('de') === s) ? [el('button', { type: 'button', 'data-k': 'cfohne', onclick: () => nimm(mehr.value.replace(/[|/]/g, ' ').trim()) }, `„${mehr.value.trim()}“ ohne Akte`)] : []));
    });
    mehr.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); vor.querySelector('button')?.click(); } });
    const sichere = async () => {
      const t = text.value.trim();
      if (!t) { meldung.textContent = 'Schreib zuerst, was geschehen ist.'; text.focus(); return; }
      const e = { text: t, betrifft, wissen: teile(wissen.value).map((w) => { const j = w.indexOf(' über '); return j < 0 ? { wer: w, wodurch: '' } : { wer: w.slice(0, j), wodurch: w.slice(j + 6) }; }) };
      // Wurde inzwischen auf einem anderen Gerät etwas eingefügt, zählt der Text, nicht die Nummer.
      await aendere(x.pfad, (l) => { const j = neu ? -1 : l[i]?.text === alt.text ? i : l.findIndex((y) => y.text === alt.text); if (j < 0) l.push(e); else l[j] = e; });
      await zu();
    };
    const n = el('form', { className: 'chronikform', onsubmit: (ev) => { ev.preventDefault(); sichere(); }, onkeydown: (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); zu(); } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); sichere(); } } },
      text, el('label', {}, 'Betrifft'), marken, mehr, vor, el('label', {}, 'Wer weiß davon?'), wissen, meldung,
      el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': 'cfsichern' }, 'Sichern'), el('button', { type: 'button', className: 'leise', onclick: zu }, 'Abbrechen'), neu ? null : el('button', { type: 'button', className: 'leise', 'data-k': 'cfweg', onclick: async () => { await aendere(x.pfad, (l) => { const j = l[i]?.text === alt.text ? i : l.findIndex((y) => y.text === alt.text); if (j >= 0) l.splice(j, 1); }); await zu(); } }, 'Entfernen')));
    male();
    return n;
  }
  const schreibe_ = (pfad, i) => { form = { pfad, i }; z.auf = new Set(aufVon(sessionsAus(f.liste()))); z.auf.add(pfad); zeichne(); const t = wurzel.querySelector('.chronikform textarea'); t?.focus(); t?.scrollIntoView({ block: 'nearest' }); };

  function kopffelder(x) {
    const feld = (k, name, mehr) => el('label', {}, name, el('input', { value: x.felder[k] ?? '', 'data-k': `ck:${k}:${x.pfad}`, ...mehr, onchange: async (ev) => { const w = ev.target.value.trim(); await tue([x.pfad], async () => speichere(x.pfad, setzeFeld((await hole(x.pfad)).text, `kopf:${k}`, w))); } }));
    return el('div', { className: 'chronikkopf', 'data-pfad': x.pfad }, feld('nummer', 'Session', { type: 'number', min: 0 }), feld('tag', 'Gespielt am', { type: 'date' }));
  }
  function session(x, offen, treffer) {
    const liste = ereignisse(x), text = kurzfassung(x), seiten = ['Was ansteht', 'Offene Fäden', 'Hinter den Kulissen', 'Für Spieler', 'Dabei'].map((n) => [n, feldWert(x.roh, `seite:${n}`)]).filter(([, w]) => w), nenne = f.nenne(), name = titel(x);
    const punkt = (e, i) => (form?.pfad === x.pfad && form.i === i ? el('li', {}, formular(x, i)) : el('li', { 'data-ereignis': `${x.pfad}#${i}`, className: 'cereignis' }, el('div', { className: 'ctext' }, ...alsElemente(e.text, nenne)),
      el('div', { className: 'cfuss' }, ...e.betrifft.map(chip).filter(Boolean), ...e.wissen.map(weissEs), el('button', { className: 'leise', 'data-k': `ca:${x.pfad}:${i}`, onclick: () => schreibe_(x.pfad, i) }, 'Ändern'))));
    const knapp = el('div', { className: 'csumme', tabIndex: -1 }, ...alsElemente(text, nenne)), lang = text.length > 420;
    if (lang) knapp.classList.add('knapp');
    const ganz = lang ? el('button', { className: 'leise', 'data-k': `cg:${x.pfad}`, 'aria-expanded': 'false', onclick: () => { const auf = !knapp.classList.toggle('knapp'); ganz.textContent = auf ? 'Weniger zeigen' : 'Ganz lesen'; ganz.setAttribute('aria-expanded', String(auf)); } }, 'Ganz lesen') : null;
    const n = el('details', { className: 'csession', 'data-pfad': x.pfad, open: offen },
      el('summary', { 'data-k': `cs:${x.pfad}` }, el('b', { className: 'cnr' }, x.felder.nummer ? el('small', {}, 'Session') : null, x.felder.nummer || '·'), el('span', { className: 'ctitel' }, el('strong', {}, name || (x.felder.nummer ? `Session ${x.felder.nummer}` : x.name)), el('small', {}, [tagDeutsch(x.felder.tag), x.felder.welttag ? `Weltenuhr Tag ${x.felder.welttag}` : '', liste.length ? `${liste.length} ${liste.length === 1 ? 'Ereignis' : 'Ereignisse'}` : ''].filter(Boolean).join(' · ')))),
      ...(offen ? [el('div', { className: 'cinhalt' }, treffer ? null : text ? knapp : el('p', { className: 'frage' }, 'Noch keine Zusammenfassung. „Text bearbeiten“ öffnet die Felder der Session.'), treffer ? null : ganz,
        treffer ? el('p', { className: 'frage' }, `${treffer.length} von ${liste.length} passen zum Filter`) : null,
        el('ol', { className: 'cliste' }, ...liste.map((e, i) => (treffer && !treffer.includes(i) && !(form?.pfad === x.pfad && form.i === i) ? null : punkt(e, i))).filter(Boolean), form?.pfad === x.pfad && form.i < 0 ? el('li', {}, formular(x, -1)) : null),
        ...(treffer ? [] : seiten.map(([t, w]) => el('details', { className: 'cseite' }, el('summary', {}, t), ...alsElemente(w, nenne)))),
        treffer ? null : el('div', { className: 'chips' }, el('button', { className: 'plus', 'data-k': `cn:${x.pfad}`, onclick: () => schreibe_(x.pfad, -1) }, '+ Ereignis'), el('button', { 'data-k': `co:${x.pfad}`, onclick: () => f.oeffne(x.pfad) }, 'Text bearbeiten'),
          feldWert(x.roh, 'seite:Für Spieler') ? el('button', { 'data-k': `cf:${x.pfad}`, onclick: () => f.spieler(x.pfad) }, 'An die Spieler geben') : null, feldWert(x.roh, 'seite:Für Spieler') ? el('button', { 'data-k': `cr:${x.pfad}`, title: 'Macht aus dem Text „Für Spieler“ ein Skript für den nächsten Abend', onclick: () => rueckblick(x) }, 'Rückblick zum Vorlesen') : null),
        treffer ? null : kopffelder(x))] : []));
    n.querySelector('summary').addEventListener('click', (ev) => { ev.preventDefault(); if (treffer) return; z.auf ??= new Set(aufVon(sessionsAus(f.liste()))); if (z.auf.has(x.pfad)) z.auf.delete(x.pfad); else z.auf.add(x.pfad); if (form?.pfad === x.pfad) form = null; zeichne(); });
    return n;
  }
  async function rueckblick(x) {
    const pfad = neuerPfad(f.welt(), 'skript', `Rückblick ${marke(x)}`);
    await tue([], () => speichere(pfad, schreibe({ felder: { art: 'skript', name: `Rückblick: ${marke(x)}`, status: 'entwurf' }, text: feldWert(x.roh, 'seite:Für Spieler') })), () => [pfad]);
    f.oeffne(pfad);
  }
  /** Legt eine leere Session an und öffnet ihre Felder. */
  async function neu(name) {
    const nr = naechsteNummer(sessionsAus(f.liste()).map((x) => x.felder)), titel_ = typeof name === 'string' && name ? name : `Session ${nr}`, pfad = neuerPfad(f.welt(), 'protokoll', titel_);
    await tue([], () => speichere(pfad, schreibe({ felder: { art: 'protokoll', name: titel_, nummer: String(nr), tag: new Date().toLocaleDateString('sv') }, text: '' })), () => [pfad]);
    z.auf = new Set([pfad]); z.mit = z.wissen = z.suche = '';
    await f.oeffne(pfad);
    return pfad;
  }
  const aufVon = (alle) => z.auf ?? new Set(alle.length ? [alle.at(-1).pfad] : []);

  function zeichne() {
    const alle = sessionsAus(f.liste()), zahl = new Map(), kenner = new Set();
    for (const x of alle) for (const e of ereignisse(x)) { for (const k of new Set(e.betrifft.map((t) => { const y = ziel(t); return y && (y.x?.pfad ?? y.name); }).filter(Boolean))) zahl.set(k, (zahl.get(k) ?? 0) + 1); for (const w of e.wissen) kenner.add(w.wer); }
    if (z.mit && !zahl.has(z.mit)) z.mit = '';
    if (z.wissen && !kenner.has(z.wissen.slice(1))) z.wissen = '';
    const s = z.suche.trim().toLocaleLowerCase('de'), filtert = z.mit || z.wissen || s;
    const passt = (e) => (!z.mit || e.betrifft.some((t) => { const y = ziel(t); return y && (y.x?.pfad ?? y.name) === z.mit; })) && (!z.wissen || e.wissen.some((w) => w.wer === z.wissen.slice(1)) === (z.wissen[0] === '+')) && (!s || e.text.toLocaleLowerCase('de').includes(s));
    const auf = aufVon(alle), name = (k) => f.da(k)?.kurz ?? k;
    const sichtbar = alle.map((x) => [x, filtert ? ereignisse(x).flatMap((e, i) => (passt(e) ? [i] : [])) : null]).filter(([x, t]) => !t || t.length || form?.pfad === x.pfad);
    if (!z.alt) sichtbar.reverse();
    const wahl = (k, wort, optionen) => { const n = el('select', { 'data-k': `cw:${k}`, 'aria-label': wort, onchange: () => { z[k] = n.value; form = null; zeichne(); } }, ...optionen.map(([w, t]) => el('option', { value: w, selected: w === z[k] }, t))); return n; };
    const feld = wurzel.querySelector('[data-k=csuche]') ?? el('input', { type: 'search', placeholder: 'In der Chronik suchen', 'aria-label': 'In der Chronik suchen', 'data-k': 'csuche', autocomplete: 'off', oninput: () => { z.suche = feld.value; form = null; zeichne(); } });
    if (document.activeElement !== feld) feld.value = z.suche;
    const fokus = document.activeElement?.dataset?.k, inhalt = el('div', { className: 'csessions' }, ...sichtbar.map(([x, t]) => session(x, !!t || auf.has(x.pfad), t)));
    const leer = !alle.length ? el('p', { className: 'nichts' }, 'Noch keine Session. Der Nachtrag am Spieltisch legt eine an, oder du trägst hier eine nach.') : !sichtbar.length ? el('p', { className: 'nichts' }, 'Dazu steht nichts in der Chronik.') : null;
    if (wurzel.contains(feld) && document.activeElement === feld) { wurzel.querySelector('.csessions').replaceWith(inhalt); wurzel.querySelector('.cleer').replaceChildren(...[leer].filter(Boolean)); return; } // das Suchfeld bleibt stehen
    wurzel.replaceChildren(el('div', { className: 'ckopf' }, el('h1', {}, 'Chronik'), el('button', { className: 'haupt', 'data-k': 'cneu', onclick: neu }, '+ Session')),
      ...(alle.length ? [el('div', { className: 'cfilter' }, feld, wahl('mit', 'Wen oder was betrifft es?', [['', 'Alle Beteiligten'], ...[...zahl].sort((a, b) => b[1] - a[1] || name(a[0]).localeCompare(name(b[0]), 'de')).map(([k, n]) => [k, `${name(k)} (${n})`])]),
        kenner.size ? wahl('wissen', 'Wer weiß davon?', [['', 'Egal, wer davon weiß'], ...[...kenner].flatMap((k) => [[`+${k}`, `Das weiß ${k}`], [`-${k}`, `Das weiß ${k} nicht`]])]) : null,
        el('button', { 'data-k': 'cfolge', onclick: () => { z.alt = !z.alt; zeichne(); } }, z.alt ? 'Älteste zuerst' : 'Neueste zuerst'), filtert ? null : el('button', { className: 'leise', 'data-k': 'calle', onclick: () => { z.auf = new Set(auf.size === alle.length ? [] : alle.map((x) => x.pfad)); form = null; zeichne(); } }, auf.size === alle.length ? 'Alle zuklappen' : 'Alle aufklappen'))] : []),
      el('div', { className: 'cleer' }, leer), inhalt);
    if (fokus) wurzel.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    if (sprung) { const n = wurzel.querySelector(`[data-ereignis="${CSS.escape(sprung)}"]`) ?? wurzel.querySelector(`.csession[data-pfad="${CSS.escape(sprung.split('#')[0])}"]`); sprung = null; if (n) requestAnimationFrame(() => { n.scrollIntoView({ block: 'center' }); n.classList.add('gefunden'); }); }
  }
  let gezeichnet = [];
  return {
    wurzel, neu, ereignisse,
    /** wert: leer, eine Session oder „session.md#3“ für ihr viertes Ereignis. neuHier: gerade hergekommen. */
    zeige(wert, neuHier) {
      if (welt !== f.welt()) { welt = f.welt(); z.auf = null; z.mit = z.wissen = z.suche = ''; form = null; }
      if (neuHier && wert) { const [p] = wert.split('#'); z.auf = new Set([p]); z.mit = z.wissen = z.suche = ''; form = null; sprung = wert; }
      // Wer gerade schreibt, wird vom Abgleich nicht unterbrochen.
      if (!neuHier && ((form && wurzel.querySelector('.chronikform')) || (wurzel.contains(document.activeElement) && document.activeElement.matches('.chronikkopf input')))) return;
      const jetzt = f.liste();
      if (!neuHier && jetzt.length === gezeichnet.length && jetzt.every((x, i) => x === gezeichnet[i])) return; // nichts Neues: Aufgeklapptes bleibt, wie es ist
      gezeichnet = jetzt;
      zeichne();
      if (gleichNeu) { const p = gleichNeu; gleichNeu = null; sprung = null; schreibe_(p, -1); }
    },
    /** In einer Akte: was von ihr in der Chronik steht. */
    block(x) {
      const funde = sessionsAus(f.liste()).flatMap((s) => ereignisse(s).flatMap((e, i) => (trifft(e, x.pfad) ? [{ s, e, i }] : []))).reverse();
      if (!funde.length) return null;
      const zeile = ({ s, e, i }) => el('li', {}, el('button', { className: 'bezug', 'data-k': `cb:${s.pfad}#${i}`, title: 'In der Chronik zeigen', onclick: () => f.gehe('chronik', `${s.pfad}#${i}`) }, el('span', {}, el('b', {}, marke(s)), ` ${kurz(e.text)}`)));
      const rest = funde.slice(5);
      return el('section', { className: 'aktenteil inchronik', 'data-gruppe': 'Aus der Chronik' }, el('h3', {}, 'Aus der Chronik'), el('ul', {}, ...funde.slice(0, 5).map(zeile)), rest.length ? el('details', {}, el('summary', {}, `${rest.length} weitere`), el('ul', {}, ...rest.map(zeile))) : null);
    },
    abschriften: (feld) => teileAbschriften(feld, sessionsAus(f.liste()).map((x) => ({ felder: x.felder, text: x.roh }))),
    /** In der Akte einer Session: Nummer, Tag und ihre Ereignisse zum Lesen. Geschrieben werden sie in der Chronik. */
    kopf: (x) => kopffelder(x),
    inhalt: (x) => el('section', { className: 'aktenteil', 'data-gruppe': 'Ereignisse' }, el('h3', {}, 'Ereignisse'),
      el('ol', { className: 'cliste' }, ...ereignisse(x).map((e) => el('li', { className: 'cereignis' }, el('div', { className: 'ctext' }, ...alsElemente(e.text)), el('div', { className: 'cfuss' }, ...e.betrifft.map(chip).filter(Boolean), ...e.wissen.map(weissEs))))),
      x.tot ? null : el('div', { className: 'chips' }, el('button', { className: 'plus', 'data-k': 'cneuhier', onclick: () => { gleichNeu = x.pfad; f.gehe('chronik', x.pfad); } }, '+ Ereignis'), el('button', { 'data-k': 'cdort', onclick: () => f.gehe('chronik', x.pfad) }, 'In der Chronik zeigen'))),
  };
}
