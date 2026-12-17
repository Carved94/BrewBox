// „Rückgängig“ für alle Fenster dieses Geräts. Gemerkt wird je Handgriff: der Tisch und die betroffenen Dateien, vorher und nachher.
import { angabe, aendereAngabe, hole, beiAenderung, melden } from './speicher.js';
import { speichere } from './abgleich.js';
import { inKorb } from './haende.js';

const texte = async (pfade) => Object.fromEntries(await Promise.all(pfade.map(async (p) => [p, (await hole(p))?.text])));

/** Führt f aus und macht es umkehrbar. `pfade` sind die Dateien, die f ändern darf, `dazu()` nennt danach die neu angelegten. */
export async function tue(pfade, f, dazu = () => []) {
  pfade = [...new Set(pfade)];
  const tisch = await angabe('tisch'), playmat = await angabe('playmat'), vor = await texte(pfade), kampfVor = (await angabe('kampf')) ?? {};
  const ergebnis = await f();
  const neu = dazu().filter(Boolean), nach = await texte([...pfade, ...neu]);
  for (const p of neu) vor[p] = null;
  const kampfNach = (await angabe('kampf')) ?? {}, kampf = Object.fromEntries([...new Set([...Object.keys(kampfVor), ...Object.keys(kampfNach)])].filter((k) => kampfVor[k] !== kampfNach[k]).map((k) => [k, [kampfVor[k] ?? '', kampfNach[k] ?? '']]));
  await aendereAngabe('zurueck', (z = []) => [...z, { tisch, playmat, vor, nach, kampf }].slice(-30));
  melden({ art: 'tisch' });
  return ergebnis;
}

export async function nimmZurueck() {
  let s;
  await aendereAngabe('zurueck', (z = []) => { s = z.at(-1); return z.slice(0, -1); });
  if (!s) return;
  // Wurde eine Datei inzwischen anders geändert, etwa am iPad, bleibt sie wie sie ist.
  for (const [p, text] of Object.entries(s.vor)) {
    if ((await hole(p))?.text !== s.nach[p]) continue;
    if (text) await speichere(p, text); else if (text === null) await inKorb(p); // neu Angelegtes wandert in den Papierkorb
  }
  if (Object.keys(s.kampf ?? {}).length) await aendereAngabe('kampf', (k = {}) => { const neu = { ...k }; for (const [x, [alt, war]] of Object.entries(s.kampf)) if ((neu[x] ?? '') === war) { if (alt) neu[x] = alt; else delete neu[x]; } return neu; });
  await aendereAngabe('tisch', () => s.tisch);
  await aendereAngabe('playmat', () => s.playmat);
  melden({ art: 'tisch' });
}

export function rueckKnopf(knopf) {
  const zeige = async () => { knopf.disabled = !((await angabe('zurueck')) ?? []).length; };
  knopf.addEventListener('click', nimmZurueck);
  beiAenderung((w) => w.art === 'tisch' && zeige());
  zeige();
}
