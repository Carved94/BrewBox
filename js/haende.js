// Eine Hand ist eine Datei (art: hand): je Spalte eine Überschrift, darunter die Pfade der Karten.
// So öffnet sie überall im selben Raster. Der Tisch selbst gilt nur auf diesem Gerät.
import { angabe, aendereAngabe, alle, hole, melden } from './speicher.js';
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
export const schalteHand = (pfad) => aendereTisch((t) => ({ ...t, reihe: t.reihe.includes(pfad) ? t.reihe.filter((x) => x !== pfad) : [...t.reihe, pfad] }));

export async function merkeAlsHand(name) {
  const { lose } = await tisch();
  const kurz = name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const pfad = `${WELT}/hand/${kurz || 'hand'}-${crypto.randomUUID().slice(0, 6)}.md`;
  await speichere(pfad, schreibe({ felder: { art: 'hand', name }, text: alsText(lose) }));
  await aendereTisch((t) => ({ reihe: t.reihe.map((x) => (x === LOSE ? pfad : x)), lose: [] }));
}

/** Wo liegt die Karte? LOSE, Pfad einer offenen Hand oder null. */
export async function ortVon(pfad) {
  const t = await tisch();
  if (t.reihe.includes(pfad)) return pfad;
  if (t.lose.flat().includes(pfad)) return LOSE;
  for (const h of t.reihe) if (h !== LOSE && spaltenAus((await hole(h))?.text ?? '').flat().includes(pfad)) return h;
  return null;
}
export const alleHaende = async () => (await alle()).map((e) => ({ pfad: e.pfad, ...lies(e.text) })).filter((e) => e.felder.art === 'hand')
  .sort((a, b) => (a.felder.name ?? '').localeCompare(b.felder.name ?? '', 'de'));
