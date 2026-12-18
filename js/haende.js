// Eine Hand ist eine Datei (art: hand): je Spalte eine Überschrift, darunter die Pfade der Karten.
// So öffnet sie überall im selben Raster. Eine Playmat ist eine Datei (art: playmat): je Zwischenüberschrift die Pfade der Hände.
// Dieselbe Hand darf in mehreren Playmats liegen. Der Tisch selbst und die gewählte Playmat gelten nur auf diesem Gerät.
import { angabe, setzeAngabe, aendereAngabe, sichtbare, hole, imKorb, imArchiv, melden } from './speicher.js';
import { speichere } from './abgleich.js';
import { WELT } from './config.js';
import { lies, schreibe } from './eintrag.js';

export const LOSE = '*'; // Karten auf dem Tisch, die zu keiner Hand gehören

export function spaltenAus(text) {
  const s = [];
  for (const z of lies(text).text.split('\n')) {
    if (z.startsWith('## ')) s.push([]);
    else if (z.startsWith('- ')) { if (!s.length) s.push([]); s.at(-1).push(z.slice(2).trim()); }
  }
  return s.filter((x) => x.length);
}
// ---- Bündel: Akten, die hintereinander liegen. Sie stehen im Kopf der Hand (buendel: a, b / c, d), die Spalten bleiben einfache Listen. ----
export const liesBuendel = (wert) => (wert ?? '').split(' / ').map((b) => b.split(', ').map((p) => p.trim()).filter(Boolean)).filter((b) => b.length > 1);
export const schreibeBuendel = (liste) => liste.map((b) => b.join(', ')).join(' / ');
export const buendelAus = (text) => liesBuendel(lies(text).felder.buendel);
/** Nur was noch in der Hand liegt, jede Karte höchstens einmal. Ein Bündel aus einer Karte ist keines. */
function gueltige(buendel, spalten) {
  const da = new Set(spalten.flat());
  return (buendel ?? []).map((b) => b.filter((p) => da.delete(p))).filter((b) => b.length > 1);
}
/** Spalten aus Stücken: ein Stück ist eine Karte oder ein ganzes Bündel, dort wo dessen erste Karte liegt. */
export function stuecke(spalten, buendel) {
  const zu = new Map(gueltige(buendel, spalten).flatMap((b) => b.map((p) => [p, b]))), fertig = new Set();
  return spalten.map((s) => s.map((p) => zu.get(p) ?? [p]).filter((x) => !fertig.has(x[0]) && fertig.add(x[0]))).filter((s) => s.length);
}
/** Alle Karten einer Hand in Leserichtung, Gebündeltes beieinander. */
export const folge = (spalten, buendel) => reihum(stuecke(spalten, buendel)).flat();
export const folgeAus = (text) => folge(spaltenAus(text), buendelAus(text));

/** Alle Karten in Leserichtung: Zeile für Zeile über die Spalten. */
export function reihum(spalten) {
  const aus = [];
  for (let i = 0; i < Math.max(0, ...spalten.map((s) => s.length)); i++) for (const s of spalten) if (s[i]) aus.push(s[i]);
  return aus;
}
const alsText = (spalten) => spalten.filter((x) => x.length).map((s, i) => `## Spalte ${i + 1}\n${s.map((p) => `- ${p}`).join('\n')}`).join('\n\n');

const ordne = (t) => (Array.isArray(t) ? { reihe: [LOSE], lose: t.length ? [t] : [] } : t ?? { reihe: [], lose: [] });
export const tisch = async () => ordne(await angabe('tisch'));
export async function aendereTisch(f) {
  await aendereAngabe('tisch', (t) => {
    const neu = f(structuredClone(ordne(t)));
    neu.lose = neu.lose.filter((x) => x.length);
    neu.buendel = gueltige(neu.buendel, neu.lose);
    if (neu.lose.length && !neu.reihe.includes(LOSE)) neu.reihe.push(LOSE);
    if (!neu.lose.length) neu.reihe = neu.reihe.filter((x) => x !== LOSE);
    return neu;
  });
  melden({ art: 'tisch' });
}

/** Ohne `buendel` bleiben die Bündel, wie sie sind. */
export async function setzeSpalten(gruppe, spalten, buendel = null) {
  if (gruppe === LOSE) return aendereTisch((t) => ({ ...t, lose: spalten, buendel: buendel ?? t.buendel }));
  const e = await hole(gruppe);
  if (e) await speichere(gruppe, schreibe({ felder: mitBuendel(lies(e.text).felder, gueltige(buendel ?? buendelAus(e.text), spalten)), text: alsText(spalten) }));
}
function mitBuendel({ buendel: _, ...felder }, liste) { return liste.length ? { ...felder, buendel: schreibeBuendel(liste) } : felder; }
export async function benenne(gruppe, name) {
  const e = await hole(gruppe);
  if (e && name) await speichere(gruppe, schreibe({ felder: { ...lies(e.text).felder, name }, text: lies(e.text).text }));
}

/** Legt eine lose Karte dazu: erst nebeneinander bis drei Spalten, danach unter die kürzeste. */
export const legeDazu = (pfad) => aendereTisch((t) => {
  if (t.lose.flat().includes(pfad)) return t;
  if (t.lose.length < 3) t.lose.push([pfad]);
  else t.lose.reduce((a, b) => (b.length < a.length ? b : a)).push(pfad);
  return t;
});
export const nimmLose = (pfad) => aendereTisch((t) => ({ ...t, lose: t.lose.map((s) => s.filter((p) => p !== pfad)) }));
/** Öffnet eine Hand oder packt sie ein. Lose Karten, die zu ihr gehören, gehen beim Öffnen mit hinein. */
export async function schalteHand(pfad) {
  const eigene = new Set(spaltenAus((await hole(pfad))?.text ?? '').flat());
  await aendereTisch((t) => (t.reihe.includes(pfad) ? { ...t, reihe: t.reihe.filter((x) => x !== pfad) }
    : { ...t, reihe: [...t.reihe, pfad], lose: t.lose.map((s) => s.filter((p) => !eigene.has(p))) }));
}

/** Legt eine Karte in eine Hand, auch in eine geschlossene: unter die Spalte mit den wenigsten Karten. */
export async function karteInHand(hand, ...karten) {
  const text = (await hole(hand))?.text ?? '', spalten = spaltenAus(text), neu = karten.filter((k) => !spalten.flat().includes(k));
  if (!neu.length) return;
  if (spalten.length < 3) spalten.push(neu);
  else spalten.reduce((a, b) => (b.length < a.length ? b : a)).push(...neu);
  await setzeSpalten(hand, spalten, [...buendelAus(text), neu]); // mehrere auf einmal waren ein Bündel und bleiben eines
}

export const neuerPfad = (welt, art, name) => {
  const kurz = name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return `${welt}/${art}/${kurz || art}-${crypto.randomUUID().slice(0, 6)}.md`;
};

/** Legt eine neue Hand an und hängt sie an die gewählte Playmat. */
export async function neueHand(name, spalten = [], welt = null, buendel = []) {
  let p = await playmat();
  if (p && welt && p.pfad.split('/')[0] !== welt) p = null; // Welten bleiben getrennt
  const pfad = neuerPfad(welt ?? (p ? weltVon(p.pfad) : gebunden() ?? WELT), 'hand', name);
  await speichere(pfad, schreibe({ felder: mitBuendel({ art: 'hand', name }, gueltige(buendel, spalten)), text: alsText(spalten) }));
  if (p) await inPlaymat(p.pfad, pfad);
  return pfad;
}
export async function merkeAlsHand(name) {
  const { lose, buendel } = await tisch();
  const pfad = await neueHand(name, lose, null, buendel);
  await aendereTisch((t) => ({ reihe: t.reihe.map((x) => (x === LOSE ? pfad : x)), lose: [] }));
}

// ---- Playmat: der vorbereitete Abend ----
export const ALLE = '*'; // statt einer Playmat: alle Hände

export function abschnitteAus(text) {
  const a = [{ name: '', haende: [] }];
  for (const z of lies(text).text.split('\n')) {
    if (z.startsWith('## ')) a.push({ name: z.slice(3).trim(), haende: [] });
    else if (z.startsWith('- ')) a.at(-1).haende.push(z.slice(2).trim());
  }
  return a.filter((x, i) => i > 0 || x.haende.length);
}
/** Ohne Überschrift darf nur der erste Abschnitt sein. Verliert ein späterer seine, rutschen seine Hände in den davor. */
const alsPlaymat = (abschnitte) => {
  const zeilen = [];
  for (const a of abschnitte) zeilen.push(...(a.name ? ['', `## ${a.name}`] : []), ...a.haende.map((h) => `- ${h}`));
  return zeilen.join('\n').trim();
};
export async function setzeAbschnitte(pfad, abschnitte, name) {
  const e = await hole(pfad);
  if (!e) return;
  const { felder } = lies(e.text);
  await speichere(pfad, schreibe({ felder: name ? { ...felder, name } : felder, text: alsPlaymat(abschnitte) }));
}
/** Hängt eine Hand ans Ende der Playmat. */
export async function inPlaymat(pfad, hand) {
  const a = abschnitteAus((await hole(pfad)).text);
  if (a.some((x) => x.haende.includes(hand))) return;
  if (!a.length) a.push({ name: '', haende: [] });
  a.at(-1).haende.push(hand);
  await setzeAbschnitte(pfad, a);
}
// Der Kasten bindet sich an die Welt, an der gerade gearbeitet wird. Dann kennt er nur deren Hände und Playmats. Der Spieltisch ist an nichts gebunden.
let gebunden = () => null;
export const bindeWelt = (f) => { gebunden = f; };
const weltVon = (pfad) => pfad.split('/')[0];
const nachArt = async (art) => {
  const da = await sichtbare(), ruhend = new Set(da.filter((e) => e.pfad.endsWith('/stimmung/stimmung.md') && lies(e.text).felder.ruht).map((e) => e.pfad.split('/')[0])); // weggelegte Welten bringen nichts mit
  return da.filter((e) => !ruhend.has(e.pfad.split('/')[0])).map((e) => ({ pfad: e.pfad, ...lies(e.text) })).filter((e) => e.felder.art === art)
    .sort((a, b) => (a.felder.name ?? '').localeCompare(b.felder.name ?? '', 'de', { numeric: true }));
};
const inWelt = (liste) => { const w = gebunden(); return w ? liste.filter((e) => weltVon(e.pfad) === w) : liste; };
const aktive = async (art) => (await nachArt(art)).filter((e) => !e.felder.archiv);
export const alleHaende = async () => inWelt(await aktive('hand'));
export const allePlaymats = async () => inWelt(await aktive('playmat'));

// ---- Archiv: gespielte Hände und Playmats. Im Kopf steht „archiv: Datum“, sonst ändert sich nichts. ----
export const archivierte = async (art) => inWelt(await nachArt(art)).filter((e) => e.felder.archiv);
/** Was mit ins Archiv geht oder mit zurückkommt: bei einer Playmat auch ihre Hände, außer eine andere aktive Playmat braucht sie noch. */
export async function mitgehende(pfad, hinein = true) {
  const e = await hole(pfad);
  if (!e || lies(e.text).felder.art !== 'playmat') return e ? [pfad] : [];
  const eigene = [...new Set(abschnitteAus(e.text).flatMap((a) => a.haende))], gebraucht = new Set(hinein ? (await aktive('playmat')).filter((p) => p.pfad !== pfad).flatMap((p) => abschnitteAus(schreibe(p)).flatMap((a) => a.haende)) : []);
  const da = await Promise.all(eigene.map(async (p) => [p, (await hole(p))?.text]));
  return [pfad, ...da.filter(([p, t]) => t && !imKorb(t) && imArchiv(t) !== hinein && !gebraucht.has(p)).map(([p]) => p)];
}
export async function setzeArchiv(pfade, hinein = true) {
  for (const p of pfade) {
    const e = await hole(p);
    if (!e) continue;
    const { felder, text } = lies(e.text);
    if (hinein) felder.archiv = new Date().toLocaleDateString('sv'); else delete felder.archiv;
    await speichere(p, schreibe({ felder, text }));
  }
  if (hinein) await aendereTisch((t) => ({ ...t, reihe: t.reihe.filter((x) => !pfade.includes(x)) }));
}
/** Angezeigter Name einer Welt. */
export async function weltname(welt) {
  const t = (await hole(`${welt}/stimmung/stimmung.md`))?.text;
  return (t && lies(t).felder.weltname) || welt.charAt(0).toLocaleUpperCase('de') + welt.slice(1);
}

/** Die gewählte Playmat oder null für „Alle Hände“. Ohne Wahl gilt die erste. */
export async function tischPlaymat() {
  const wahl = await angabe('playmat');
  if (wahl === ALLE) return null;
  const da = await aktive('playmat');
  return da.find((p) => p.pfad === wahl) ?? da[0] ?? null;
}
/** Dasselbe für dieses Fenster. Im Kasten: was in dieser Welt auf dem Tisch liegt, sonst was dort zuletzt gewählt war. */
export async function playmat() {
  const welt = gebunden();
  if (!welt) return tischPlaymat();
  const da = await allePlaymats(), [tisch_, hier] = await Promise.all([angabe('playmat'), angabe(`playmat:${welt}`)]);
  const liegt = da.find((p) => p.pfad === tisch_);
  if (liegt) return liegt;
  if (hier === ALLE || (tisch_ === ALLE && !hier)) return null;
  return da.find((p) => p.pfad === hier) ?? da[0] ?? null;
}
/** Legt einen Eintrag in den Papierkorb oder holt ihn zurück. Hände merken sich seinen Platz. */
export async function inKorb(pfad, hinein = true) {
  const e = await hole(pfad);
  if (!e || imKorb(e.text) === hinein) return;
  const { felder, text } = lies(e.text);
  if (hinein) felder.papierkorb = new Date().toLocaleDateString('sv'); else delete felder.papierkorb;
  await speichere(pfad, schreibe({ felder, text }));
  if (hinein) await aendereTisch((t) => ({ ...t, reihe: t.reihe.filter((x) => x !== pfad), lose: t.lose.map((s) => s.filter((x) => x !== pfad)) }));
}
/** Neue Playmat mit denselben Händen. Die Hände werden nicht kopiert, sie liegen dann in beiden. */
export async function dupliziere(pfad) {
  const { felder, text } = lies((await hole(pfad)).text), name = `${felder.name} (Kopie)`, neu = neuerPfad(pfad.split('/')[0], 'playmat', name);
  await speichere(neu, schreibe({ felder: { ...felder, name }, text }));
  await waehlePlaymat(neu);
}
export async function nimmAusHand(hand, karte) {
  const e = await hole(hand);
  if (e) await setzeSpalten(hand, spaltenAus(e.text).map((s) => s.filter((p) => p !== karte)));
}
/** Am Tisch gilt die Wahl sofort. Im Kasten nur, solange dort dieselbe Welt liegt: Wer eine andere Welt vorbereitet, räumt keinen laufenden Abend ab. */
export async function waehlePlaymat(pfad) {
  const welt = gebunden(), liegt = welt ? await tischPlaymat() : null;
  if (welt) await setzeAngabe(`playmat:${welt}`, pfad);
  if (!welt || !liegt || weltVon(liegt.pfad) === welt) await setzeAngabe('playmat', pfad);
  melden({ art: 'tisch' });
}
export async function legeAuf(pfad) { await setzeAngabe('playmat', pfad); melden({ art: 'tisch' }); }
export async function neuePlaymat(name) {
  const p = await playmat(), pfad = neuerPfad(gebunden() ?? (p ? weltVon(p.pfad) : WELT), 'playmat', name);
  await speichere(pfad, schreibe({ felder: { art: 'playmat', name }, text: '' }));
  await waehlePlaymat(pfad);
}

/** Wo liegt die Karte? LOSE, Pfad einer offenen Hand oder null. */
export async function ortVon(pfad) {
  const t = await tisch();
  if (t.reihe.includes(pfad)) return pfad;
  if (t.lose.flat().includes(pfad)) return LOSE;
  for (const h of t.reihe) if (h !== LOSE && spaltenAus((await hole(h))?.text ?? '').flat().includes(pfad)) return h;
  return null;
}
