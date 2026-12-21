// Ein neuer Name soll überall ankommen. Verweise im Fließtext hängen am Namen, deshalb werden sie auf Nachfrage mitgeschrieben.
import { hole } from './speicher.js';
import { speichereViele } from './abgleich.js';
import { lies, schreibe, el } from './eintrag.js';
import { VORLAGEN } from './akte.js';
import { fenster } from './zeit.js';
import { tue, sage } from './zurueck.js';

// Feldnamen am Zeilenanfang („Will: …“) bleiben stehen, auch wenn jemand so heißt.
const MARKEN = new Set(Object.values(VORLAGEN).flat().filter((v) => v.k.startsWith('zeile:')).map((v) => v.k.slice(6)));
const FEST = new Set(['art', 'name', 'alias', 'spielername', 'unterart', 'quelle', 'bild']);
const liste = (s) => (s ?? '').split(',').map((n) => n.trim()).filter(Boolean);
const maske = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** paare: Map alt -> neu. fremd: Namen anderer Akten, die unangetastet bleiben, auch wenn der alte Name in ihnen steckt. */
export function ersetzeNamen(roh, paare, fremd = []) {
  if (!paare.size) return roh;
  const alle = [...new Set([...paare.keys(), ...paare.values(), ...fremd])].sort((a, b) => b.length - a.length);
  const muster = new RegExp(`(?<![\\p{L}/])(?:${alle.map(maske).join('|')})(?=s?(?!\\p{L}))`, 'gu');
  const tausche = (t) => t.replace(muster, (m) => paare.get(m) ?? m);
  const { felder, text } = lies(roh);
  let anders = false;
  for (const [k, w] of Object.entries(felder)) if (!FEST.has(k) && tausche(w) !== w) { felder[k] = tausche(w); anders = true; }
  const neu = text.split('\n').map((z) => {
    if (z.startsWith('#')) return z;
    const marke = z.match(/^([^:\s]+): /);
    return marke && MARKEN.has(marke[1]) ? marke[0] + tausche(z.slice(marke[0].length)) : tausche(z);
  }).join('\n');
  return anders || neu !== text ? schreibe({ felder, text: neu }) : roh;
}

/** Nach dem Verlassen des Namensfelds. x: die Akte, alt: der Name davor, vorname: ihr eindeutiger Vorname davor, alle: lebende Akten. */
export async function nachUmbenennen({ x, alt, vorname, alle, zeige }) {
  const jetzt = await hole(x.pfad);
  if (!jetzt) return;
  const { felder } = lies(jetzt.text), neu = (felder.name ?? '').trim();
  if (alt.length < 3 || neu.length < 3 || neu === alt) return;
  const andere = alle.filter((y) => y.pfad !== x.pfad);
  if (andere.some((y) => y.rufe.includes(alt))) return; // den Namen trägt noch jemand: nichts raten
  const fremd = andere.flatMap((y) => y.rufe);
  const zweit = liste(felder.alias);
  // Orte zeigt die Leiste mit dem ersten Zweitnamen.
  const kurz = x.art === 'ort' && zweit[0] && zweit[0] !== alt && zweit[0] !== neu ? zweit[0] : '';
  const vorNeu = vorname && neu.match(/^(\p{Lu}[\p{L}-]{2,}) \p{L}/u)?.[1];

  const paare = (kurzNeu) => {
    const p = new Map([[alt, neu]]);
    if (vorNeu && vorNeu !== vorname && !fremd.includes(vorname)) p.set(vorname, vorNeu);
    if (kurz && kurzNeu && kurzNeu !== kurz && !fremd.includes(kurz)) p.set(kurz, kurzNeu);
    return p;
  };
  const vorschlag = kurz ? (neu.includes(kurz) ? kurz : neu) : '';
  const betroffen = async (p) => (await Promise.all(alle.map(async (y) => { const t = (await hole(y.pfad))?.text; return t && ersetzeNamen(t, p, fremd) !== t ? y : null; }))).filter(Boolean);

  const kopfMit = (t, namen) => { const l = lies(t); const n = [...new Set(namen.filter(Boolean))]; if (n.length) l.felder.alias = n.join(', '); else delete l.felder.alias; return schreibe(l); };
  const ueberall = async (kurzNeu) => {
    const p = paare(kurzNeu), treffer = await betroffen(p);
    const pfade = [...new Set([x.pfad, ...treffer.map((y) => y.pfad)])];
    await tue(pfade, async () => speichereViele(await Promise.all(pfade.map(async (pfad) => {
      let t = ersetzeNamen((await hole(pfad)).text, p, fremd);
      if (pfad === x.pfad) {
        const rest = zweit.map((n) => p.get(n) ?? n);
        t = kopfMit(t, (kurz ? [kurzNeu || neu, ...rest.slice(1)] : rest).filter((n, i) => i === 0 || n !== neu));
      }
      return [pfad, t];
    }))));
    await zeige();
    sage(treffer.length ? `Umbenannt, auch in ${treffer.length === 1 ? 'einer Akte' : `${treffer.length} Akten`} im Text` : 'Umbenannt');
  };

  const treffer = await betroffen(paare(vorschlag));
  if (!treffer.length && (!kurz || neu.includes(kurz))) {
    if (zweit.includes(alt)) await ueberall(kurz); // nur der Zweitname hieß noch alt
    return;
  }
  const feld = kurz ? el('input', { value: vorschlag, autocomplete: 'off', 'data-k': 'um:kurz' }) : null;
  const { zu } = fenster('Umbenennen', el('div', { className: 'zeitinhalt' },
    el('p', {}, `„${alt}“ heißt jetzt „${neu}“.`),
    treffer.length ? el('p', { className: 'frage' }, `Der alte Name steht noch im Text: ${treffer.slice(0, 8).map((y) => (y.pfad === x.pfad ? 'diese Akte' : y.name)).join(', ')}${treffer.length > 8 ? ` und ${treffer.length - 8} weitere` : ''}.`) : null,
    feld ? el('label', {}, 'Kurzname in der Leiste ', feld) : null,
    el('div', { className: 'chips' },
      el('button', { className: 'haupt', 'data-k': 'um:ueberall', onclick: async () => { const k = feld?.value.trim(); zu(); await ueberall(k); } }, 'Überall ersetzen'),
      el('button', { 'data-k': 'um:lassen', title: 'Die Texte bleiben, wie sie sind, und verweisen weiter hierher.', onclick: async () => {
        zu();
        await tue([x.pfad], async () => speichereViele([[x.pfad, kopfMit((await hole(x.pfad)).text, [...zweit, alt])]]));
        await zeige();
      } }, 'Texte lassen, alter Name verweist weiter'))));
}
