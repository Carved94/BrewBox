// „Rückgängig“ für alle Fenster dieses Geräts. Gemerkt wird je Handgriff: der Tisch und die betroffenen Dateien, vorher und nachher.
// Treffer, Stress, Countdowns und Furcht merken sich nur ihren eigenen alten Wert. So nimmt ein Fehltipp im Kampf nie etwas anderes zurück.
import { angabe, aendereAngabe, hole, beiAenderung, melden } from './speicher.js';
import { speichere } from './abgleich.js';
import { inKorb, LOSE } from './haende.js';
import { lies, el } from './eintrag.js';

const WIEVIELE = 60;
const texte = async (pfade) => Object.fromEntries(await Promise.all(pfade.map(async (p) => [p, (await hole(p))?.text])));

/** Führt f aus und macht es umkehrbar. `pfade` sind die Dateien, die f ändern darf, `dazu()` nennt danach die neu angelegten. */
export async function tue(pfade, f, dazu = () => []) {
  pfade = [...new Set(pfade)];
  const tisch = await angabe('tisch'), playmat = await angabe('playmat'), vor = await texte(pfade), kampfVor = (await angabe('kampf')) ?? {};
  const ergebnis = await f();
  const neu = dazu().filter(Boolean), nach = await texte([...pfade, ...neu]);
  for (const p of neu) vor[p] = null;
  const kampfNach = (await angabe('kampf')) ?? {}, kampf = Object.fromEntries([...new Set([...Object.keys(kampfVor), ...Object.keys(kampfNach)])].filter((k) => kampfVor[k] !== kampfNach[k]).map((k) => [k, [kampfVor[k] ?? '', kampfNach[k] ?? '']]));
  await aendereAngabe('zurueck', (z = []) => [...z, { tisch, playmat, vor, nach, kampf }].slice(-WIEVIELE));
  melden({ art: 'tisch' });
  return ergebnis;
}

/** Ein kleiner Handgriff ohne Tisch und Dateien: { kampf: { schlüssel: [alt, neu] } } oder { furcht: [alt, neu] }, dazu `wort` für die Meldung. */
export async function merkeSchritt(schritt) {
  await aendereAngabe('zurueck', (z = []) => [...z, schritt].slice(-WIEVIELE));
}

/** Kurze Meldung unten im Bild. Sie hält niemanden auf und verschwindet von selbst. */
let meldung = null, weg = null;
export function sage(text) {
  if (!meldung?.isConnected) { meldung = el('p', { className: 'kurzmeldung', role: 'status' }); document.body.append(meldung); }
  clearTimeout(weg);
  meldung.textContent = text;
  meldung.classList.add('da');
  weg = setTimeout(() => meldung.classList.remove('da'), 3500);
}
/** In Worten, was gerade zurückgenommen wurde. */
async function inWorten(s, jetzt) {
  if (s.wort) return s.wort;
  const name = async (p) => { const e = await hole(p); return e ? `„${lies(e.text).felder.name || 'Ohne Namen'}“` : ''; };
  const liegt = (t) => new Set([...(t?.reihe ?? []).filter((x) => x !== LOSE), ...(t?.lose ?? []).flat()]), alt = liegt(s.tisch), neu = liegt(jetzt);
  const hin = [...neu].filter((p) => !alt.has(p)), her = [...alt].filter((p) => !neu.has(p));
  if (hin.length + her.length === 1) return hin.length ? `${await name(hin[0])} liegt nicht mehr auf dem Tisch` : `${await name(her[0])} liegt wieder auf dem Tisch`;
  if (hin.length + her.length > 1) return 'der Tisch liegt wieder wie davor';
  const dateien = Object.keys(s.vor ?? {}).filter((p) => s.vor[p] !== s.nach[p]);
  return dateien.length === 1 ? `Änderung an ${await name(dateien[0])}` : dateien.length ? `Änderung an ${dateien.length} Einträgen` : 'letzter Handgriff';
}

export async function nimmZurueck() {
  let s;
  await aendereAngabe('zurueck', (z = []) => { s = z.at(-1); return z.slice(0, -1); });
  if (!s) return;
  const wort = await inWorten(s, await angabe('tisch'));
  // Wurde eine Datei inzwischen anders geändert, etwa am iPad, bleibt sie wie sie ist.
  for (const [p, text] of Object.entries(s.vor ?? {})) {
    if ((await hole(p))?.text !== s.nach[p]) continue;
    if (text) await speichere(p, text); else if (text === null) await inKorb(p); // neu Angelegtes wandert in den Papierkorb
  }
  if (Object.keys(s.kampf ?? {}).length) await aendereAngabe('kampf', (k = {}) => { const neu = { ...k }; for (const [x, [alt, war]] of Object.entries(s.kampf)) if ((neu[x] ?? '') === war) { if (alt) neu[x] = alt; else delete neu[x]; } return neu; });
  if (s.furcht) await aendereAngabe('furcht', (f = 0) => (f === s.furcht[1] ? s.furcht[0] : f));
  if ('tisch' in s) {
    await aendereAngabe('tisch', () => s.tisch);
    await aendereAngabe('playmat', () => s.playmat);
  }
  melden({ art: 'tisch' });
  sage(`Zurückgenommen: ${wort}`);
}

export function rueckKnopf(knopf) {
  const zeige = async () => { knopf.disabled = !((await angabe('zurueck')) ?? []).length; };
  knopf.addEventListener('click', nimmZurueck);
  beiAenderung((w) => w.art === 'tisch' && zeige());
  zeige();
}
