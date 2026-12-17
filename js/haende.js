// Eine Hand ist eine Datei (art: hand): je Spalte eine Überschrift, darunter die Pfade der Karten.
// So öffnet sie überall im selben Raster. Eine Playmat ist eine Datei (art: playmat): je Zwischenüberschrift die Pfade der Hände.
// Dieselbe Hand darf in mehreren Playmats liegen. Der Tisch selbst und die gewählte Playmat gelten nur auf diesem Gerät.
import { angabe, setzeAngabe, aendereAngabe, sichtbare, hole, imKorb, melden } from './speicher.js';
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
    if (neu.lose.length && !neu.reihe.includes(LOSE)) neu.reihe.push(LOSE);
    if (!neu.lose.length) neu.reihe = neu.reihe.filter((x) => x !== LOSE);
    return neu;
  });
  melden({ art: 'tisch' });
}

export async function setzeSpalten(gruppe, spalten) {
  if (gruppe === LOSE) return aendereTisch((t) => ({ ...t, lose: spalten }));
  const e = await hole(gruppe);
  if (e) await speichere(gruppe, schreibe({ felder: lies(e.text).felder, text: alsText(spalten) }));
}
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
    : { reihe: [...t.reihe, pfad], lose: t.lose.map((s) => s.filter((p) => !eigene.has(p))) }));
}

/** Legt eine Karte in eine Hand, auch in eine geschlossene: unter die Spalte mit den wenigsten Karten. */
export async function karteInHand(hand, karte) {
  const spalten = spaltenAus((await hole(hand))?.text ?? '');
  if (spalten.flat().includes(karte)) return;
  if (spalten.length < 3) spalten.push([karte]);
  else spalten.reduce((a, b) => (b.length < a.length ? b : a)).push(karte);
  await setzeSpalten(hand, spalten);
}

export const neuerPfad = (welt, art, name) => {
  const kurz = name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return `${welt}/${art}/${kurz || art}-${crypto.randomUUID().slice(0, 6)}.md`;
};

/** Legt eine neue Hand an und hängt sie an die gewählte Playmat. */
export async function neueHand(name, spalten = [], welt = null) {
  let p = await playmat();
  if (p && welt && p.pfad.split('/')[0] !== welt) p = null; // Welten bleiben getrennt
  const pfad = neuerPfad(welt ?? (p ? p.pfad.split('/')[0] : WELT), 'hand', name);
  await speichere(pfad, schreibe({ felder: { art: 'hand', name }, text: alsText(spalten) }));
  if (p) await inPlaymat(p.pfad, pfad);
  return pfad;
}
export async function merkeAlsHand(name) {
  const { lose } = await tisch();
  const pfad = await neueHand(name, lose);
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
const nachArt = async (art) => {
  const da = await sichtbare(), ruhend = new Set(da.filter((e) => e.pfad.endsWith('/stimmung/stimmung.md') && lies(e.text).felder.ruht).map((e) => e.pfad.split('/')[0])); // weggelegte Welten bringen nichts mit
  return da.filter((e) => !ruhend.has(e.pfad.split('/')[0])).map((e) => ({ pfad: e.pfad, ...lies(e.text) })).filter((e) => e.felder.art === art)
    .sort((a, b) => (a.felder.name ?? '').localeCompare(b.felder.name ?? '', 'de', { numeric: true }));
};
export const alleHaende = () => nachArt('hand');
export const allePlaymats = () => nachArt('playmat');

/** Die gewählte Playmat oder null für „Alle Hände“. Ohne Wahl gilt die erste. */
export async function playmat() {
  const wahl = await angabe('playmat');
  if (wahl === ALLE) return null;
  const da = await allePlaymats();
  return da.find((p) => p.pfad === wahl) ?? da[0] ?? null;
}
/** Legt einen Eintrag in den Papierkorb oder holt ihn zurück. Hände merken sich seinen Platz. */
export async function inKorb(pfad, hinein = true) {
  const e = await hole(pfad);
  if (!e || imKorb(e.text) === hinein) return;
  const { felder, text } = lies(e.text);
  if (hinein) felder.papierkorb = new Date().toLocaleDateString('sv'); else delete felder.papierkorb;
  await speichere(pfad, schreibe({ felder, text }));
  if (hinein) await aendereTisch((t) => ({ reihe: t.reihe.filter((x) => x !== pfad), lose: t.lose.map((s) => s.filter((x) => x !== pfad)) }));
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
export async function waehlePlaymat(pfad) { await setzeAngabe('playmat', pfad); melden({ art: 'tisch' }); }
export async function neuePlaymat(name, welt = null) {
  const p = await playmat(), pfad = neuerPfad(welt || (p ? p.pfad.split('/')[0] : WELT), 'playmat', name);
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
