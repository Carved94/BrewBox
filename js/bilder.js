// Bilder: auf dem Gerät in einem eigenen Lager, im Repo als JPEG unter welt/bild/. Der Eintrag nennt nur den Pfad („bild: …“).
// Ein eigenes Lager, weil ein Umbau des alten erst ginge, wenn alle offenen Fenster der vorigen Fassung zu sind.
import { bereit, verfolge } from './speicher.js';

const LANG = 2000; // längste Seite in Pixeln, reicht auch für einen Ausdruck in A5

const warte = (a) => new Promise((ok, fehler) => { a.onsuccess = () => ok(a.result); a.onerror = () => fehler(a.error); });
let offen;
const db = () => offen ??= new Promise((ok, fehler) => {
  const a = indexedDB.open('brewbox-bilder', 1);
  a.onupgradeneeded = () => a.result.createObjectStore('bilder', { keyPath: 'pfad' });
  a.onsuccess = () => ok(a.result);
  a.onerror = () => fehler(a.error);
});
async function schreib(f) {
  await db();
  await bereit();
  const t = verfolge((await db()).transaction('bilder', 'readwrite'));
  f(t.objectStore('bilder'));
  t.commit?.();
  return new Promise((ok, fehler) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => fehler(t.error); });
}
const lager = async () => { await db(); await bereit(); return verfolge((await db()).transaction('bilder')).objectStore('bilder'); };
export const holeBild = async (pfad) => warte((await lager()).get(pfad));
export const bildPfade = async () => warte((await lager()).getAllKeys());
export const legeBild = (b) => schreib((l) => l.put(b));
export const vergissBild = (pfad) => schreib((l) => l.delete(pfad));
export const alleBilderVergessen = () => schreib((l) => l.clear());
/** Pfade der Bilder, die noch nicht auf GitHub sind. Liest ohne die Bilddaten im Speicher zu sammeln. */
export async function wartendeBilder() {
  const l = await lager(), aus = [];
  return new Promise((ok, fehler) => {
    const a = l.openCursor();
    a.onsuccess = () => { const c = a.result; if (!c) return ok(aus); if (c.value.wartet) aus.push(c.key); c.continue(); };
    a.onerror = () => fehler(a.error);
  });
}

const adressen = new Map();
/** Adresse zum Anzeigen oder null, wenn das Bild noch nicht auf dem Gerät ist. */
export async function bildAdresse(pfad) {
  if (!adressen.has(pfad)) {
    const b = await holeBild(pfad);
    if (!b) return null;
    if (!adressen.has(pfad)) adressen.set(pfad, URL.createObjectURL(b.daten));
  }
  return adressen.get(pfad);
}

/** Ein <img>, das sich füllt, sobald das Bild da ist. Beim zweiten Mal sofort, damit beim Neuzeichnen nichts springt. */
export function bildElement(pfad, klasse, alt) {
  const b = new Image();
  b.className = klasse; b.alt = alt; b.draggable = false;
  if (adressen.has(pfad)) { b.decoding = 'sync'; b.src = adressen.get(pfad); } // sonst zeigt Firefox kurz ein leeres Feld
  else { b.hidden = true; bildAdresse(pfad).then((a) => { if (a) { b.src = a; b.hidden = false; } }); }
  return b;
}

/** Verkleinert eine Bilddatei. Dabei fallen auch Aufnahmeort und andere Angaben aus dem Foto weg. */
export async function verkleinere(datei, lang = LANG) {
  const adresse = URL.createObjectURL(datei);
  try {
    const bild = new Image();
    bild.src = adresse;
    try { await bild.decode(); } catch { throw new Error('Dieses Bild kann der Browser nicht lesen. Speichere es als JPEG oder PNG und versuch es noch einmal.'); }
    const b = bild.naturalWidth || lang, h = bild.naturalHeight || lang, f = Math.min(1, lang / Math.max(b, h));
    const flaeche = document.createElement('canvas');
    flaeche.width = Math.max(1, Math.round(b * f));
    flaeche.height = Math.max(1, Math.round(h * f));
    const stift = flaeche.getContext('2d');
    stift.fillStyle = '#fff'; // durchsichtige Stellen würden sonst schwarz
    stift.fillRect(0, 0, flaeche.width, flaeche.height);
    stift.drawImage(bild, 0, 0, flaeche.width, flaeche.height);
    const daten = await new Promise((ok) => flaeche.toBlob(ok, 'image/jpeg', 0.86));
    if (!daten) throw new Error('Das Bild ließ sich nicht verkleinern.');
    return daten;
  } finally { URL.revokeObjectURL(adresse); }
}
export const inB64 = (daten) => new Promise((ok, fehler) => {
  const l = new FileReader();
  l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1));
  l.onerror = () => fehler(l.error);
  l.readAsDataURL(daten);
});
export const ausB64 = (s) => new Blob([Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0))], { type: 'image/jpeg' });
