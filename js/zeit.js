// Die Zeit einer Welt: Kalender, Ereignisse, Countdowns. Gerechnet wird nur mit Tagen und Tageszeiten, Namen sind reine Anzeige.
// Nichts geschieht von selbst: Was fällig ist, steht an, bis Daniel entscheidet.
import { hole, sichtbare } from './speicher.js';
import { speichere } from './abgleich.js';
import { artVon, lies, schreibe, symbol, el } from './eintrag.js';
import { feldWert, setzeFeld, verbinde } from './akte.js';
import { neuerPfad } from './haende.js';
import { tue, sage } from './zurueck.js';

// ---- Kalender: eine Datei je Welt. Ohne Datei gilt eine schlichte Vorgabe. ----
const VORGABE = { tag: 1, stufe: 0, zeiten: ['Morgen', 'Mittag', 'Abend', 'Nacht'], woche: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'], monate: ['Erster', 'Zweiter', 'Dritter', 'Vierter', 'Fünfter', 'Sechster', 'Siebter', 'Achter', 'Neunter', 'Zehnter', 'Elfter', 'Zwölfter'].map((n) => ({ name: `${n} Mond`, tage: 28 })), erster: [1, 1, 1] };
export const kalenderPfad = (welt) => `${welt}/zeit/kalender.md`;
const teile = (s) => (s ?? '').split('|').map((x) => x.trim()).filter(Boolean);
const ganz = (s, sonst) => { const n = Number.parseInt(s, 10); return Number.isFinite(n) ? n : sonst; };
export function kalenderAus(text) {
  if (!text) return { ...VORGABE, da: false };
  const { felder: f } = lies(text), zeiten = teile(f.tageszeiten), woche = teile(f.woche);
  const monate = teile(f.monate).map((m) => { const x = m.match(/^(.*?)\s*=\s*(\d+)$/); return x ? { name: x[1], tage: Math.max(1, Number(x[2])) } : { name: m, tage: 28 }; });
  const k = { da: true, tag: ganz(f.tag, 1), zeiten: zeiten.length ? zeiten : VORGABE.zeiten, woche: woche.length ? woche : VORGABE.woche, monate: monate.length ? monate : VORGABE.monate };
  const e = teile(f.erster).map(Number);
  k.stufe = Math.min(Math.max(0, ganz(f.stufe, 0)), k.zeiten.length - 1);
  k.erster = e.length === 3 && e.every(Number.isFinite) ? [e[0], Math.min(e[1], k.monate.length), e[2]] : [1, 1, 1];
  k.anfang = ganz(f.anfang, null); // Wo die Zeitleiste beginnt: Jahre seit Beginn eurer Geschichte. Leer: beim frühesten Eintrag
  return k;
}
export const kalenderText = (k) => schreibe({ felder: { art: 'zeit', name: 'Kalender', tag: k.tag, stufe: k.stufe, tageszeiten: k.zeiten.join(' | '), woche: k.woche.join(' | '), monate: k.monate.map((m) => `${m.name} = ${m.tage}`).join(' | '), erster: k.erster.join(' | '), ...(k.anfang == null ? {} : { anfang: k.anfang }) }, text: '' });

export const punkt = (k, tag, stufe = 0) => tag * k.zeiten.length + stufe;
export const ausPunkt = (k, p) => [Math.floor(p / k.zeiten.length), ((p % k.zeiten.length) + k.zeiten.length) % k.zeiten.length];
const jahrLang = (k) => k.monate.reduce((s, m) => s + m.tage, 0);
/** Tag der Geschichte -> Datum im Kalender der Welt. */
export function datum(k, tag) {
  const [t0, m0, j0] = k.erster, lang = jahrLang(k);
  const abs = j0 * lang + k.monate.slice(0, m0 - 1).reduce((s, m) => s + m.tage, 0) + (t0 - 1) + (tag - 1);
  let rest = ((abs % lang) + lang) % lang, m = 0;
  while (rest >= k.monate[m].tage) rest -= k.monate[m++].tage;
  return { tag: rest + 1, monat: m, jahr: Math.floor(abs / lang), woche: ((abs % k.woche.length) + k.woche.length) % k.woche.length };
}
export const datumText = (k, tag) => { const d = datum(k, tag); return `${d.tag}. ${k.monate[d.monat].name}`; };
export const zeitText = (k, tag, stufe) => `Tag ${tag}${stufe == null ? '' : ` · ${k.zeiten[Math.min(stufe, k.zeiten.length - 1)]}`}`;

// ---- Ereignisse und Countdowns ----
/** Ein Satz, worum es geht: für Überschriften, die man nach drei Wochen nicht mehr zuordnen kann. x: { felder, roh } */
export function worum(x, lang = 170) {
  const f = (k) => feldWert(x.roh, k), t = (f('seite:Auf einen Blick') || f('frei') || f('zeile:Anker') || x.felder.rolle || f('seite:Auslöser') || f('zeile:Will') || f('zeile:Wer') || '').replace(/\*\*|==|^\s*[-*>] /gm, '').replace(/\s+/g, ' ').trim();
  return t.length > lang ? `${t.slice(0, lang).replace(/\s+\S*$/, '')} …` : t;
}
export const STAENDE = { passiert: 'Passiert', verhindert: 'Ausgefallen' };
function ereignisAus(x, k) {
  const f = x.felder, tag = f.tag == null || f.tag === '' ? null : ganz(f.tag, null), stufe = Math.min(Math.max(0, ganz(f.stufe, 0)), k.zeiten.length - 1);
  return { x, pfad: x.pfad, name: x.name, tag, stufe, punkt: tag == null ? null : punkt(k, tag, stufe), stand: STAENDE[f.stand] ? f.stand : '', allein: f.laeuft !== 'gruppe', bekannt: f.wissen === 'bekannt', nach: f.nach ?? '' };
}
// ---- Offene Fäden: was aus Gespieltem noch folgt. Ein Faden steht dort, wo er herkommt: in der Session oder im Ereignis, unter „Offene Fäden“. ----
const FADEN = 'seite:Offene Fäden';
export const fadenText = (l) => l.map((f) => `- ${f.fertig ? '**Erledigt:** ' : ''}${f.text}`).join('\n');
export const faedenAus = (roh) => feldWert(roh, FADEN).split('\n').map((z) => z.replace(/^\s*[-*] /, '').trim()).filter(Boolean).map((z) => { const m = z.match(/^\*\*Erledigt:\*\* ?(.*)$/); return { text: m ? m[1] : z, fertig: !!m }; });
const mitFaeden = (roh, l) => setzeFeld(roh, FADEN, fadenText(l));
const folgenVon = (roh, stand) => (STAENDE[stand] ? feldWert(roh, stand === 'passiert' ? 'seite:Wenn nicht' : 'seite:Wenn die Gruppe eingreift').split('\n').map((z) => z.replace(/^\s*[-*] /, '').trim()).filter(Boolean) : []);
/** Entschieden: Aus „Wenn nicht“ oder „Wenn die Gruppe eingreift“ werden offene Fäden. Wird die Entscheidung geändert, gehen die der alten wieder, außer sie sind schon erledigt. */
export function mitStand(roh, stand) {
  const alt = folgenVon(roh, lies(roh).felder.stand), neu = folgenVon(roh, stand), da = faedenAus(roh).filter((f) => f.fertig || !alt.includes(f.text) || neu.includes(f.text));
  return mitFaeden(setzeFeld(roh, 'kopf:stand', stand), [...da, ...neu.filter((t) => !da.some((f) => f.text === t)).map((text) => ({ text, fertig: false }))]);
}
const aendereFaeden = (pfad, wie) => tue([pfad], async () => { const t = (await hole(pfad)).text; await speichere(pfad, mitFaeden(t, wie(faedenAus(t)))); });
export const neuerFaden = (pfad, text) => aendereFaeden(pfad, (l) => [...l, { text: text.replace(/\s*\n\s*/g, ' ').trim(), fertig: false }]);
export const erledigeFaden = (pfad, text, fertig = true) => aendereFaeden(pfad, (l) => l.map((f) => (f.text === text ? { ...f, fertig } : f)));
/** Alle Fäden einer Welt, die jüngste Session zuerst. */
export const alleFaeden = (liste) => liste.filter((x) => x.art === 'protokoll' || x.art === 'ereignis').sort((a, b) => (Number(b.felder.welttag ?? b.felder.tag) || 0) - (Number(a.felder.welttag ?? a.felder.tag) || 0) || (Number(b.felder.nummer) || 0) - (Number(a.felder.nummer) || 0))
  .flatMap((x) => (x.roh.includes('## Offene Fäden') ? faedenAus(x.roh).map((f) => ({ ...f, pfad: x.pfad, woher: x.art === 'protokoll' && x.felder.nummer ? `Session ${x.felder.nummer}` : x.name })) : []));
export const letzteSession = (liste) => liste.filter((x) => x.art === 'protokoll').sort((a, b) => (Number(b.felder.nummer) || 0) - (Number(a.felder.nummer) || 0) || (b.felder.tag ?? '').localeCompare(a.felder.tag ?? ''))[0] ?? null;

const zeilen = (t) => t.split('\n').map((z) => z.replace(/^\s*(?:[-*]|\d+\.(?=\s))\s*/, '').trim()).filter(Boolean);
/** `uhr: 3 | 6` heißt: noch 3 von 6. Phasen „3: Text“ geschehen, wenn noch 3 übrig sind. Ausgänge „2: Text“ zählen doppelt beim Würfeln. */
export function uhrAus(x) {
  const [rest, lang] = teile(x.felder.uhr).map((n) => ganz(n, 0));
  if (!lang) return null;
  const schon = new Set((x.felder.phasenda ?? '').split(' ').filter(Boolean).map(Number));
  const phasen = zeilen(feldWert(x.roh, 'seite:Phasen')).map((z) => { const m = z.match(/^(\d+)\s*[:.]\s*(.+)$/); return m ? { bei: Number(m[1]), text: m[2] } : null; }).filter(Boolean).sort((a, b) => b.bei - a.bei);
  const ausgaenge = zeilen(feldWert(x.roh, 'seite:Ausgänge')).map((z) => { const m = z.match(/^(\d+)\s*[:×x]\s*(.+)$/); return m ? { gewicht: Math.max(1, Number(m[1])), text: m[2] } : { gewicht: 1, text: z }; });
  return { x, pfad: x.pfad, name: x.name, rest: Math.max(0, Math.min(rest, lang)), lang, takt: ['tag', 'stufe', 'hand'].includes(x.felder.takt) ? x.felder.takt : 'tag', wartet: !!(x.felder.bedingung || x.felder.startnach) && x.felder.bedingungda !== 'ja', bedingung: x.felder.bedingung ?? '', startnach: x.felder.startnach ?? '', fertig: x.felder.uhrende === 'ja', phasen, schon, ausgaenge };
}
export const dringend = (u) => !u.wartet && u.rest <= Math.max(1, u.lang / 3);
export const naechstePhase = (u) => u.phasen.find((p) => p.bei < u.rest)?.text ?? (u.ausgaenge.length === 1 ? u.ausgaenge[0].text : 'Zeit abgelaufen');

/** Alles Zeitliche einer Welt. liste: [{ pfad, name, kurz, art, felder, roh }] */
export function zeitlage(liste, kalendertext) {
  const k = kalenderAus(kalendertext), jetzt = punkt(k, k.tag, k.stufe);
  const ereignisse = liste.filter((x) => x.art === 'ereignis').map((x) => ereignisAus(x, k)).sort((a, b) => (a.punkt ?? Infinity) - (b.punkt ?? Infinity) || a.name.localeCompare(b.name, 'de'));
  const da = new Map(ereignisse.map((e) => [e.pfad, e])), uhren = liste.map(uhrAus).filter(Boolean);
  // „Startet mit“: Ist das Ereignis passiert, läuft der Countdown. Gespeichert wird dafür nichts.
  for (const u of uhren) { u.start = da.get(u.startnach) ?? null; if (u.start?.stand === 'passiert') u.wartet = false; else if (u.startnach && !u.start && !u.bedingung) u.wartet = false; }
  uhren.sort((a, b) => a.wartet - b.wartet || a.rest - b.rest);
  for (const e of ereignisse) { e.vorher = da.get(e.nach) ?? null; e.pruefen = !e.stand && e.vorher?.stand === 'verhindert' && e.x.felder.geprueft !== 'ja'; }
  const steht = [
    ...ereignisse.filter((e) => !e.stand && e.punkt != null && e.punkt <= jetzt).map((e) => ({ was: 'ereignis', e, name: e.name })),
    ...uhren.filter((u) => !u.fertig && !u.wartet).flatMap((u) => [...u.phasen.filter((p) => p.bei >= u.rest && p.bei > 0 && !u.schon.has(p.bei)).map((p) => ({ was: 'phase', u, p, name: p.text })), ...(u.rest === 0 ? [{ was: 'ende', u, name: `${u.name}: abgelaufen` }] : [])]),
  ];
  return { k, jetzt, ereignisse, uhren, steht, kommt: ereignisse.filter((e) => !e.stand && e.punkt != null && e.punkt > jetzt), ohneZeit: ereignisse.filter((e) => !e.stand && e.punkt == null), gewesen: ereignisse.filter((e) => e.stand === 'passiert'), faeden: alleFaeden(liste) };
}
/** Dasselbe, wenn gerade keine Liste zur Hand ist (Spieltisch). */
export async function holeLage(welt) {
  const liste = (await sichtbare()).filter((x) => x.pfad.startsWith(`${welt}/`)).map((x) => { const { felder } = lies(x.text); return { pfad: x.pfad, name: felder.name || 'Ohne Namen', kurz: felder.alias?.split(',')[0] || felder.name, art: artVon(felder), felder, roh: x.text }; });
  return { ...zeitlage(liste, (await hole(kalenderPfad(welt)))?.text), liste };
}

// ---- Ändern. Jeder Schritt ist mit „Rückgängig“ umkehrbar. ----
const setze = async (pfad, neu) => { let t = (await hole(pfad)).text; for (const [k, w] of Object.entries(neu)) t = setzeFeld(t, `kopf:${k}`, String(w)); await speichere(pfad, t); };
export const aendereKopf = (pfad, neu) => tue([pfad], () => setze(pfad, neu));
/** Ohne Datei ließe sich der erste Schritt nicht zurücknehmen. */
const legeKalenderAn = async (p) => { if (!await hole(p)) await speichere(p, kalenderText(VORGABE)); };
export async function speichereKalender(welt, k) { const p = kalenderPfad(welt); await legeKalenderAn(p); await tue([p], () => speichere(p, kalenderText(k))); }
/** Wie viele Schritte ein Countdown zwischen zwei Zeitpunkten rückt. */
const schritte = (u, k, von, bis) => (u.fertig || u.wartet || u.takt === 'hand' ? 0 : Math.max(0, u.takt === 'stufe' ? bis - von : ausPunkt(k, bis)[0] - ausPunkt(k, von)[0]));
export const rueckt = (l, bis) => l.uhren.map((u) => ({ u, neu: Math.max(0, u.rest - schritte(u, l.k, l.jetzt, bis)) })).filter((x) => x.neu !== x.u.rest);
export async function stelleZeit(welt, l, bis) {
  const [tag, stufe] = ausPunkt(l.k, bis), vor = rueckt(l, bis), p = kalenderPfad(welt);
  await legeKalenderAn(p);
  await tue([p, ...vor.map((x) => x.u.pfad)], async () => {
    await speichere(p, kalenderText({ ...kalenderAus((await hole(p))?.text), tag, stufe }));
    for (const { u, neu } of vor) await setze(u.pfad, { uhr: `${neu} | ${u.lang}` });
  });
}
/** Hält fest, dass etwas geschehen ist. Daraus wird ein ganz normales Ereignis. */
async function halteFest(welt, l, { text, plot, ort, bekannt = false, eingriff = false }) {
  const name = text.length > 70 ? `${text.slice(0, 68).replace(/\s+\S*$/, '')} …` : text, pfad = neuerPfad(welt, 'ereignis', name);
  let t = schreibe({ felder: { art: 'ereignis', name, tag: l.k.tag, stufe: l.k.stufe, ...(ort ? { ort } : {}), laeuft: eingriff ? 'gruppe' : 'allein', stand: 'passiert', wissen: bekannt ? 'bekannt' : 'verborgen' }, text: '' });
  if (name !== text) t = setzeFeld(t, 'seite:Auf einen Blick', text);
  if (bekannt) t = setzeFeld(t, 'seite:Für Spieler', text);
  if (plot) t = verbinde(t, 'plot', plot);
  await speichere(pfad, t);
  return pfad;
}
export async function entscheideEreignis(e, stand) {
  await tue([e.pfad], async () => speichere(e.pfad, mitStand((await hole(e.pfad)).text, stand)));
  sage(stand ? `„${e.name}“ ist ${stand === 'passiert' ? 'passiert' : 'ausgefallen'}. Zurück geht es mit „Rückgängig“ oder unter „Schon entschieden“.` : `„${e.name}“ ist wieder offen.`);
}
export async function verschiebe(l, e, um) {
  const [tag, stufe] = ausPunkt(l.k, Math.max(e.punkt, l.jetzt) + um);
  await aendereKopf(e.pfad, { tag, stufe });
}
async function entscheidePhase(welt, l, { u, p }, passiert) {
  let neu;
  await tue([u.pfad], async () => {
    if (passiert) neu = await halteFest(welt, l, { text: p.text, plot: u.x.art === 'plot' ? u.pfad : '', ort: u.x.felder.ort });
    await setze(u.pfad, { phasenda: [...u.schon, p.bei].join(' ') });
  }, () => [neu]);
}
async function entscheideEnde(welt, l, u, text) {
  let neu;
  await tue([u.pfad], async () => {
    if (text) neu = await halteFest(welt, l, { text, plot: u.x.art === 'plot' ? u.pfad : '', ort: u.x.felder.ort });
    await setze(u.pfad, { uhrende: 'ja' });
  }, () => [neu]);
}
const wuerfle = (liste) => { let w = Math.random() * liste.reduce((s, a) => s + a.gewicht, 0); return liste.find((a) => (w -= a.gewicht) < 0) ?? liste.at(-1); };

// ---- Was ansteht: dieselbe Liste in Weltenuhr, Kasten und Spieltisch ----
const gezogen = new Map(); // gewürfelter, noch nicht bestätigter Ausgang je Countdown
export function anstehendes(welt, l, { oeffne, neu }) {
  const knopf = (k, t, tu, klasse = '') => el('button', { 'data-k': k, className: klasse, onclick: async (ev) => { ev.currentTarget.disabled = true; await tu(); neu?.(); } }, t);
  const offene = l.steht.filter((s) => s.was === 'ereignis').map((s) => s.e);
  const alle = (stand) => tue(offene.map((e) => e.pfad), async () => { for (const e of offene) await speichere(e.pfad, mitStand((await hole(e.pfad)).text, stand)); });
  const vieles = offene.length > 3 ? [el('li', { className: 'steht vieles' }, el('span', {}), el('div', {}, el('span', { className: 'stehttitel' }, `${offene.length} Ereignisse auf einmal`), el('div', { className: 'chips' }, knopf('alleja', 'Alle passiert', () => alle('passiert')), knopf('allenein', 'Alle ausgefallen', () => alle('verhindert')))))] : [];
  return [...vieles, ...l.steht.map((s) => {
    const pfad = s.was === 'ereignis' ? s.e.pfad : s.u.pfad, id = `${s.was}:${pfad}:${s.p?.bei ?? ''}`;
    const titel = oeffne ? el('button', { className: 'stehttitel', 'data-k': `auf:${id}`, onclick: () => oeffne(pfad) }, s.name) : el('b', { className: 'stehttitel' }, s.name);
    if (s.was === 'ereignis') {
      const { e } = s, wann = e.punkt === l.jetzt ? 'jetzt' : `war für ${zeitText(l.k, e.tag, e.stufe)} geplant`;
      return el('li', { className: 'steht', 'data-was': 'ereignis' }, symbol('ereignis'), el('div', {}, titel, worum(e.x) ? el('p', { className: 'worum' }, worum(e.x)) : null, el('small', {}, ['Noch offen', e.allein ? 'läuft von allein' : 'wartet auf die Gruppe', wann, e.vorher && !e.vorher.stand ? `erst nach: ${e.vorher.name}` : '', e.pruefen ? `prüfen, „${e.vorher.name}“ ist ausgefallen` : ''].filter(Boolean).join(' · ')),
        el('div', { className: 'chips' }, knopf(`ja:${id}`, 'Ist passiert', () => entscheideEreignis(e, 'passiert')), knopf(`nein:${id}`, 'Fällt aus', () => entscheideEreignis(e, 'verhindert')), knopf(`spaeter:${id}`, 'Später', () => verschiebe(l, e, 1)))));
    }
    if (s.was === 'phase') return el('li', { className: 'steht', 'data-was': 'phase' }, symbol('plot'), el('div', {}, titel, el('small', {}, `${s.u.name}, noch ${s.u.rest} von ${s.u.lang}`), el('div', { className: 'chips' }, knopf(`ja:${id}`, 'Ist passiert', () => entscheidePhase(welt, l, s, true)), knopf(`nein:${id}`, 'Fällt aus', () => entscheidePhase(welt, l, s, false)))));
    const { u } = s, g = gezogen.get(u.pfad);
    return el('li', { className: 'steht', 'data-was': 'ende' }, symbol('plot'), el('div', {}, titel, el('small', {}, u.ausgaenge.length ? 'Wie geht es aus? Erst deine Wahl gilt.' : 'Die Zeit ist um.'),
      el('div', { className: 'ausgaenge' }, ...u.ausgaenge.map((a, i) => { const b = knopf(`aus:${id}:${i}`, a.text, async () => { gezogen.delete(u.pfad); await entscheideEnde(welt, l, u, a.text); }, g === a.text ? 'gezogen' : ''); if (u.ausgaenge.length > 1) b.append(el('small', {}, ` ${a.gewicht}×`)); return b; })),
      el('div', { className: 'chips' }, u.ausgaenge.length > 1 ? el('button', { 'data-k': `wurf:${id}`, onclick: () => { gezogen.set(u.pfad, wuerfle(u.ausgaenge).text); neu?.(); } }, g ? 'Noch einmal würfeln' : 'Würfeln') : null, knopf(`ab:${id}`, u.ausgaenge.length ? 'Nichts davon' : 'Abhaken', () => { gezogen.delete(u.pfad); return entscheideEnde(welt, l, u, ''); }))));
  })];
}

// ---- Fenster: „Zeit vergeht“ und „Eingriff der Spieler“ ----
let kommtGleich = false; // ein zweiter Tipp, während das erste Fenster noch lädt, öffnet kein weiteres
const einmal = (f) => async (...a) => { if (kommtGleich || document.querySelector('.zeitfenster')) return; kommtGleich = true; try { await f(...a); } finally { kommtGleich = false; } };
export function fenster(titel, ...inhalt) {
  const d = el('dialog', { className: 'zeitfenster', 'aria-label': titel });
  const zu = () => { d.close(); d.remove(); };
  d.append(el('div', { className: 'fensterkopf' }, el('h2', {}, titel), el('button', { onclick: zu, 'data-k': 'fensterzu' }, 'Schließen')), ...inhalt);
  d.addEventListener('click', (e) => { if (e.target === d) zu(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return { d, zu };
}
export const zeitVergeht = einmal(async (welt, { oeffne } = {}) => {
  let l = await holeLage(welt), art = 'lang', tage = 2, eigen = null;
  const feld = el('div', { className: 'zeitinhalt' }), { zu } = fenster('Zeit vergeht', feld);
  const ziel = () => { const { k, jetzt } = l; return eigen ?? (art === 'kurz' ? jetzt : art === 'lang' ? punkt(k, k.tag + 1, 0) : jetzt + tage * k.zeiten.length); };
  const geh = (p) => { zu(); oeffne(p); };
  function male() {
    const { k, jetzt } = l, bis = ziel(), [bt, bs] = ausPunkt(k, bis), vor = rueckt(l, bis), kommt = l.kommt.filter((e) => e.punkt <= bis);
    const wahl = (a, t) => el('button', { 'aria-pressed': String(art === a), 'data-k': `rast:${a}`, onclick: () => { art = a; eigen = null; male(); } }, t);
    const tagfeld = el('input', { type: 'number', inputMode: 'numeric', min: k.tag, value: bt, 'aria-label': 'Bis Tag', 'data-k': 'bistag', onchange: () => { eigen = Math.max(jetzt, punkt(k, Number(tagfeld.value) || k.tag, bs)); male(); } });
    const stufe = el('select', { 'aria-label': 'Bis Tageszeit', 'data-k': 'bisstufe', onchange: () => { eigen = Math.max(jetzt, punkt(k, bt, Number(stufe.value))); male(); } }, ...k.zeiten.map((z, i) => el('option', { value: i }, z)));
    stufe.value = String(bs);
    const fokus = document.activeElement?.dataset?.k;
    feld.replaceChildren(...[
      el('div', { className: 'chips rast', role: 'group', 'aria-label': 'Wie viel Zeit' }, wahl('kurz', 'Kurze Rast'), wahl('lang', 'Lange Rast'), wahl('tage', 'Tage vergehen')),
      art === 'kurz' ? el('div', { className: 'chips' }, el('button', { 'aria-pressed': String(bis === jetzt), 'data-k': 'bleibt', onclick: () => { eigen = null; male(); } }, 'Tageszeit bleibt'), el('button', { 'aria-pressed': String(bis === jetzt + 1), 'data-k': 'weiter', onclick: () => { eigen = jetzt + 1; male(); } }, 'Eine Stufe weiter')) : null,
      art === 'tage' ? el('div', { className: 'chips' }, ...[1, 2, 3, 5, 7].map((n) => el('button', { 'aria-pressed': String(!eigen && tage === n), 'data-k': `tage:${n}`, onclick: () => { tage = n; eigen = null; male(); } }, n === 1 ? '1 Tag' : `${n} Tage`))) : null,
      el('p', { className: 'vonbis' }, 'Von: ', el('b', {}, zeitText(k, k.tag, k.stufe)), ` (${datumText(k, k.tag)})`),
      el('p', { className: 'vonbis' }, 'Bis: Tag ', tagfeld, ' ', stufe, ` (${datumText(k, bt)})`),
      vor.length ? el('div', { className: 'vorschau' }, el('h3', {}, vor.length === 1 ? '1 Countdown rückt vor' : `${vor.length} Countdowns rücken vor`), el('ul', {}, ...vor.map(({ u, neu }) => el('li', {}, `${u.name}: ${u.rest} → ${neu}`)))) : el('p', { className: 'frage' }, 'Kein Countdown rückt vor.'),
      kommt.length ? el('div', { className: 'vorschau' }, el('h3', {}, 'Bis dahin steht an'), el('ul', {}, ...kommt.map((e) => el('li', {}, `${zeitText(k, e.tag, e.stufe)}: ${e.name}`)))) : null,
      el('button', { className: 'haupt gross', 'data-k': 'uebernehmen', onclick: async (ev) => { ev.currentTarget.disabled = true; await stelleZeit(welt, l, bis); await danach(); } }, 'Übernehmen')].filter(Boolean));
    if (fokus) feld.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus();
  }
  async function danach() {
    l = await holeLage(welt);
    if (!l.steht.length) { zu(); return; }
    feld.replaceChildren(el('p', { className: 'vonbis' }, 'Jetzt: ', el('b', {}, zeitText(l.k, l.k.tag, l.k.stufe))), el('h3', {}, 'Das steht an'), el('ul', { className: 'stehtliste' }, ...anstehendes(welt, l, { oeffne: oeffne && geh, neu: danach })), el('button', { onclick: zu, 'data-k': 'spaeterentscheiden' }, 'Später entscheiden'));
  }
  male();
});
export const eingriff = einmal(async (welt) => {
  const l = await holeLage(welt), text = el('textarea', { rows: 3, placeholder: 'Was haben die Spieler verändert?', 'aria-label': 'Was haben die Spieler verändert?' });
  const offen = [...l.steht.filter((s) => s.was === 'ereignis').map((s) => s.e), ...l.kommt, ...l.ohneZeit], uhren = l.uhren.filter((u) => !u.fertig);
  const wahl = el('select', { 'aria-label': 'Was ändert sich dadurch?' }, el('option', { value: '' }, 'Nichts Geplantes ändert sich'), ...offen.map((e, i) => el('option', { value: `e${i}` }, `Fällt aus: ${e.name}`)), ...uhren.flatMap((u, i) => [el('option', { value: `p${i}` }, `${u.name}: 1 Schritt mehr Zeit`), el('option', { value: `m${i}` }, `${u.name}: 1 Schritt weniger`), el('option', { value: `s${i}` }, `${u.name}: Countdown beendet`)]));
  const ort = el('select', { 'aria-label': 'Wo?' }, el('option', { value: '' }, 'Wo? (kann leer bleiben)'), ...l.liste.filter((x) => x.art === 'ort').sort((a, b) => a.name.localeCompare(b.name, 'de')).map((x) => el('option', { value: x.pfad }, x.name)));
  const { zu } = fenster('Eingriff der Spieler', el('div', { className: 'zeitinhalt' }, text, wahl, ort, el('p', { className: 'frage' }, 'Wird als bekanntes Ereignis festgehalten. Das lässt sich in der Akte ändern.'), el('button', { className: 'haupt gross', 'data-k': 'festhalten', onclick: async (ev) => {
    const t = text.value.trim().replace(/\s*\n\s*/g, ' '), w = wahl.value, i = Number(w.slice(1)), e = w[0] === 'e' ? offen[i] : null, u = w && !e ? uhren[i] : null;
    if (!t) { text.focus(); return; }
    ev.currentTarget.disabled = true;
    let neu;
    await tue([e?.pfad, u?.pfad].filter(Boolean), async () => {
      neu = await halteFest(welt, l, { text: t, ort: ort.value, plot: u?.x.art === 'plot' ? u.pfad : '', bekannt: true, eingriff: true });
      if (e) await setze(e.pfad, { stand: 'verhindert' });
      if (u) await setze(u.pfad, w[0] === 's' ? { uhrende: 'ja' } : { uhr: `${Math.min(u.lang, Math.max(0, u.rest + (w[0] === 'p' ? 1 : -1)))} | ${u.lang}` });
    }, () => [neu]);
    zu();
  } }, 'Festhalten')));
  text.focus();
});
