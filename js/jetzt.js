// Was hängt mit den Karten zusammen, die gerade auf dem Tisch liegen?
import { tisch, spaltenAus, LOSE } from './haende.js';
import { hole } from './speicher.js';
import { verbindungenAus } from './akte.js';

export async function karten() {
  const t = await tisch(), aus = new Set(t.lose.flat());
  for (const h of t.reihe) if (h !== LOSE) for (const p of spaltenAus((await hole(h))?.text ?? '').flat()) aus.add(p);
  return aus;
}
/** `liste`: Einträge einer Welt mit pfad und felder. Was öfter verbunden ist, steht weiter oben. */
export async function jetztVerbunden(liste) {
  const liegt = await karten(), da = new Map(liste.map((x) => [x.pfad, x])), zahl = new Map();
  const zaehle = (p) => { if (da.has(p) && !liegt.has(p)) zahl.set(p, (zahl.get(p) ?? 0) + 1); };
  for (const x of liste) {
    const ziele = [x.felder.ort, x.felder.fraktion, ...verbindungenAus(x.felder).map((v) => v.ziel)].filter(Boolean);
    if (liegt.has(x.pfad)) ziele.forEach(zaehle); else if (ziele.some((z) => liegt.has(z))) zaehle(x.pfad);
  }
  let zuletzt = [];
  try { zuletzt = JSON.parse(localStorage.getItem('brewbox-zuletzt') ?? '[]'); } catch { /* leer */ }
  return { nah: [...zahl].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([p]) => da.get(p)), zuletzt: zuletzt.filter((p) => da.has(p) && !liegt.has(p)).slice(0, 6).map((p) => da.get(p)) };
}
/** Alles, was mit den Karten, ihrem Ort, den Orten darüber oder ihrer Fraktion verbunden ist. */
export async function umDasJetzt(liste) {
  const liegt = await karten(), da = new Map(liste.map((x) => [x.pfad, x])), um = new Set();
  const dazu = (p) => { while (p && !um.has(p)) { um.add(p); p = da.get(p)?.felder.ort; } };
  for (const p of liegt) { dazu(p); dazu(da.get(p)?.felder.fraktion); }
  return liste.filter((x) => um.has(x.pfad) || verbindungenAus(x.felder).some((v) => um.has(v.ziel)));
}
