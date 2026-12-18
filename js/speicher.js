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

let offen = null;
const offene = new Set(); // laufende Vorgänge
let verlassen = false, bleibt = null, warten = null;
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
/** Liest in einem eigenen Vorgang. Auch der bleibt sonst in WebKit offen, wenn die Seite mittendrin wechselt, und blockiert das Schreiben. */
async function liesAus(name, frage) {
  await db();
  while (verlassen) await warten;
  const t = (await db()).transaction(name);
  offene.add(t);
  t.oncomplete = t.onabort = () => offene.delete(t);
  const a = frage(t.objectStore(name));
  t.commit?.();
  return warte(a);
}

/** Für das Bilderlager (bilder.js): dieselben Regeln beim Verlassen der Seite. */
export const bereit = async () => { while (verlassen) await warten; };
export function verfolge(t) {
  offene.add(t);
  for (const was of ['complete', 'abort']) t.addEventListener(was, () => offene.delete(t));
  return t;
}

export const alle = async () => liesAus('eintraege', (l) => l.getAll());
/** Alles außer dem Papierkorb. Gelöschtes trägt oben in der Datei die Zeile „papierkorb: Datum“. */
export const imKorb = (text) => /^---\n(?:(?!---\n)[^\n]*\n)*?papierkorb: /.test(text);
/** Gespielte Hände und Playmats liegen im Archiv: aus dem Weg, aber nicht weg. */
export const imArchiv = (text) => /^---\n(?:(?!---\n)[^\n]*\n)*?archiv: /.test(text);
export const sichtbare = async () => (await alle()).filter((e) => !imKorb(e.text));
export const hole = async (pfad) => liesAus('eintraege', (l) => l.get(pfad));
export const angabe = async (name) => liesAus('angaben', (l) => l.get(name));

// Wechselt die Seite mitten in einem Schreibvorgang, lässt WebKit ihn offen liegen, und die nächste Seite wartet ewig auf den Speicher.
// Darum beginnt beim Verlassen nichts Neues mehr, jeder Vorgang schließt sich ausdrücklich ab (commit), und was dann noch läuft, bricht ab.
// Der Abgleich holt beim nächsten Mal nach, Getipptes liegt in der Notablage (notablage.js).
const gehe = () => { if (!verlassen) warten = new Promise((ok) => { bleibt = ok; }); verlassen = true; };
const bleibe = () => { if (verlassen) { verlassen = false; bleibt(); } };
addEventListener('pagehide', () => { gehe(); for (const t of offene) try { t.abort(); } catch { /* schon fertig */ } offen?.then((d) => d.close()); offen = null; });
addEventListener('pageshow', bleibe);
// beforeunload kommt früher, noch bevor offene Anfragen abreißen. Bleibt die Seite doch stehen, geht es gleich weiter.
addEventListener('beforeunload', () => { gehe(); setTimeout(bleibe, 1500); });

/** Beginnt einen Schreibvorgang: tu(lager, fertig) stellt die Anfragen und ruft fertig(), wenn die letzte gestellt ist. */
async function schreibe(name, tu) {
  await db();
  while (verlassen) await warten;
  const t = (await db()).transaction(name, 'readwrite');
  offene.add(t);
  const ende = new Promise((ok, fehler) => {
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => fehler(t.error ?? new Error('abgebrochen'));
  });
  tu(t.objectStore(name), () => t.commit?.());
  return ende.finally(() => offene.delete(t));
}
/** schritte: [[schlüssel, f], …]. f bekommt den alten Stand; undefined = nichts tun, null = löschen. */
async function wandle(name, schritte, lege) {
  if (!schritte.length) return;
  await schreibe(name, (l, fertig) => {
    let fehlt = schritte.length;
    for (const [k, f] of schritte) {
      const a = l.get(k);
      a.onsuccess = () => {
        const neu = f(a.result);
        if (neu === null) l.delete(k); else if (neu !== undefined) lege(l, k, neu);
        if (!--fehlt) fertig();
      };
    }
  });
}
const legeEintrag = (l, _, neu) => l.put(neu);

/** Liest und schreibt einen Eintrag in einem Zug. f bekommt den alten Stand; undefined = nichts tun, null = löschen. */
export const aendere = (pfad, f) => wandle('eintraege', [[pfad, f]], legeEintrag);
/** Viele Einträge in einem einzigen Zug, für den Abgleich. */
export const aendereViele = (schritte) => wandle('eintraege', schritte, legeEintrag);
/** Ändert eine Angabe (z. B. den Tisch) in einem Zug, damit sich zwei Fenster nicht überschreiben. */
export const aendereAngabe = (name, f) => wandle('angaben', [[name, f]], (l, k, neu) => l.put(neu, k));
export const setzeAngabe = (name, wert) => schreibe('angaben', (l, fertig) => { l.put(wert, name); fertig(); });

export async function allesVergessen() {
  await alleBilderVergessen();
  for (const k of Object.keys(localStorage)) if (k.startsWith('brewbox-offen:')) localStorage.removeItem(k);
  const t = (await db()).transaction(['eintraege', 'angaben'], 'readwrite');
  t.objectStore('eintraege').clear();
  t.objectStore('angaben').clear();
  await new Promise((ok, fehler) => { t.oncomplete = ok; t.onerror = () => fehler(t.error); });
}
