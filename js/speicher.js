// Kopie auf dem Gerät (IndexedDB). Jede Änderung landet zuerst hier und wird allen offenen Fenstern gemeldet.
import { alleBilderVergessen } from './bilder.js';

const kanal = new BroadcastChannel('brewbox');
const hoerer = new Set();
kanal.onmessage = (e) => hoerer.forEach((f) => f(e.data));

/** Ruft f bei jeder Änderung auf, egal in welchem Fenster sie passiert ist. */
export const beiAenderung = (f) => hoerer.add(f);
export function melden(was) {
  kanal.postMessage(was);
  hoerer.forEach((f) => f(was));
}

const warte = (anfrage) => new Promise((ok, fehler) => {
  anfrage.onsuccess = () => ok(anfrage.result);
  anfrage.onerror = () => fehler(anfrage.error);
});

let offen;
function db() {
  return offen ??= new Promise((ok, fehler) => {
    const a = indexedDB.open('brewbox', 1);
    a.onupgradeneeded = () => {
      a.result.createObjectStore('eintraege', { keyPath: 'pfad' });
      a.result.createObjectStore('angaben');
    };
    a.onsuccess = () => ok(a.result);
    a.onerror = () => fehler(a.error);
  });
}
const lager = async (name, art = 'readonly') => (await db()).transaction(name, art).objectStore(name);

export const alle = async () => warte((await lager('eintraege')).getAll());
/** Alles außer dem Papierkorb. Gelöschtes trägt oben in der Datei die Zeile „papierkorb: Datum“. */
export const imKorb = (text) => /^---\n(?:(?!---\n)[^\n]*\n)*?papierkorb: /.test(text);
export const sichtbare = async () => (await alle()).filter((e) => !imKorb(e.text));
export const hole = async (pfad) => warte((await lager('eintraege')).get(pfad));
export const angabe = async (name) => warte((await lager('angaben')).get(name));
export const setzeAngabe = async (name, wert) => warte((await lager('angaben', 'readwrite')).put(wert, name));

/** Liest und schreibt einen Eintrag in einem Zug. f bekommt den alten Stand; undefined = nichts tun, null = löschen. */
export async function aendere(pfad, f) {
  const l = await lager('eintraege', 'readwrite');
  return new Promise((ok, fehler) => {
    const a = l.get(pfad);
    a.onsuccess = () => {
      const neu = f(a.result);
      if (neu === null) l.delete(pfad);
      else if (neu) l.put(neu);
    };
    l.transaction.oncomplete = () => ok();
    l.transaction.onerror = l.transaction.onabort = () => fehler(l.transaction.error);
  });
}

/** Ändert eine Angabe (z. B. den Tisch) in einem Zug, damit sich zwei Fenster nicht überschreiben. */
export async function aendereAngabe(name, f) {
  const l = await lager('angaben', 'readwrite');
  return new Promise((ok, fehler) => {
    const a = l.get(name);
    a.onsuccess = () => l.put(f(a.result), name);
    l.transaction.oncomplete = () => ok();
    l.transaction.onerror = l.transaction.onabort = () => fehler(l.transaction.error);
  });
}

export async function allesVergessen() {
  await alleBilderVergessen();
  const t = (await db()).transaction(['eintraege', 'angaben'], 'readwrite');
  t.objectStore('eintraege').clear();
  t.objectStore('angaben').clear();
  await new Promise((ok, fehler) => { t.oncomplete = ok; t.onerror = () => fehler(t.error); });
}
