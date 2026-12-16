// Getipptes liegt sofort hier, bis es gespeichert ist. Schließt jemand das Fenster mitten im Wort, holt der nächste Start es nach.
// localStorage, weil nur das beim Schließen noch zuverlässig schreibt.
import { feldWert, setzeFeld } from './akte.js';
import { schreibeStelle } from './abgleich.js';

const VORNE = 'brewbox-offen:', meins = VORNE + Math.random().toString(36).slice(2);
/** basen: alles, was vor dieser Änderung an der Stelle gestanden haben darf. */
export function legeAb(pfad, k, basen, neu) { try { localStorage.setItem(meins, JSON.stringify({ pfad, k, basen, neu })); } catch { /* voll oder gesperrt: dann bleibt das normale Speichern */ } }
/** Nimmt die Ablage weg, wenn seither nichts Neues getippt wurde. */
export function raeumeAb(neu) { try { if (JSON.parse(localStorage.getItem(meins) ?? 'null')?.neu === neu) localStorage.removeItem(meins); } catch { /* nichts da */ } }

/** Setzt ein Feld, wenn dort noch einer der erwarteten Stände steht. Sonst hat es jemand anders geändert, und beide Fassungen bleiben. */
export const setzeStelle = (pfad, k, basen, neu) => schreibeStelle(pfad, (t) => {
  const jetzt = feldWert(t, k).trim();
  if (jetzt === neu.trim()) return t;
  return basen.some((b) => b.trim() === jetzt) ? setzeFeld(t, k, neu) : null;
}, (t) => setzeFeld(t, k, neu));

export async function holeNach() {
  let liegt = [];
  try { liegt = Object.keys(localStorage).filter((s) => s.startsWith(VORNE) && s !== meins); } catch { return; }
  for (const s of liegt) {
    const roh = localStorage.getItem(s);
    try { const { pfad, k, basen, neu } = JSON.parse(roh); await setzeStelle(pfad, k, basen, neu); } catch (f) { console.warn('Nachholen', f); }
    if (localStorage.getItem(s) === roh) localStorage.removeItem(s); // ein anderes Fenster schreibt vielleicht gerade weiter
  }
}
