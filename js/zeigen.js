// Was die Spieler gerade sehen. Gezeigt wird nur, was ausdrücklich angetippt wurde, und davon nur Bild und Text „Für Spieler“.
import { angabe, setzeAngabe, hole, melden } from './speicher.js';
import { lies } from './eintrag.js';
import { fuerSpieler } from './fuerspieler.js';

export const SCHLOSS = 'brewbox-spielerfenster'; // hält das Spielerfenster, solange es offen ist
export const zeigbar = (text) => !!lies(text).felder.bild || !!fuerSpieler(text);
export const schirm = async () => (await angabe('schirm')) ?? null;
export const istOffen = async () => ((await navigator.locks.query()).held ?? []).some((s) => s.name === SCHLOSS);
/** Zeigt einen Eintrag oder mit null wieder nichts. */
export async function stelleSchirm(pfad) { await setzeAngabe('schirm', pfad); melden({ art: 'schirm' }); }
/** Antippen zeigt, noch einmal antippen nimmt es weg. Liefert den Satz für die Meldung. */
export async function schalteSchirm(pfad) {
  if (await schirm() === pfad) { await stelleSchirm(null); return 'Die Spieler sehen jetzt nichts mehr.'; }
  await stelleSchirm(pfad);
  const e = await hole(pfad), name = e ? lies(e.text).felder.name : '';
  return await istOffen() ? `Die Spieler sehen „${name}“.` : `„${name}“ liegt bereit. Öffne dafür das Spielerfenster.`;
}
