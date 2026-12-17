// Der laufende Abend als Datei (welt/abend/jetzt.md), damit Tisch, Pegel und Furcht auf allen Geräten gleich sind.
// Je Zeile ein Stück: „- schlüssel | Zeitpunkt | Wert“. Treffen zwei Fassungen aufeinander, gilt je Stück die spätere Änderung.
// Das ist die einzige Datei, bei der das Programm selbst entscheidet: Eine Rückfrage mitten im Spiel hülfe niemandem.
import { angabe, setzeAngabe, aendereAngabe, aendere, hole, alle, sichtbare, beiAenderung, melden } from './speicher.js';
import { bald } from './abgleich.js';
import { lies, schreibe } from './eintrag.js';
import { tisch, tischPlaymat, spaltenAus, liesBuendel, schreibeBuendel, LOSE } from './haende.js';
import { istRegelwerk } from './regeln.js';
import { merkeSchritt } from './zurueck.js';

export const istAbend = (pfad) => /\/abend\/jetzt\.md$/.test(pfad);
const stuecke = (text) => {
  const aus = new Map();
  for (const z of lies(text ?? '').text.split('\n')) { const m = z.match(/^- (.+?) \| (\d+) \| ?(.*)$/); if (m) aus.set(m[1], { zeit: Number(m[2]), wert: m[3] }); }
  return aus;
};
const alsDatei = (s) => schreibe({ felder: { art: 'abend', name: 'Laufender Abend' }, text: [...s].sort((a, b) => a[0].localeCompare(b[0])).map(([k, x]) => `- ${k} | ${x.zeit} | ${x.wert}`).join('\n') });
/** Zwei Fassungen zu einer: je Stück die spätere. */
export function mische(a, b) {
  const s = stuecke(a);
  for (const [k, x] of stuecke(b)) if (!s.has(k) || s.get(k).zeit < x.zeit) s.set(k, x);
  return alsDatei(s);
}

// ---- Was auf allen Geräten gleich ist, als Schlüssel und Text ----
const GETEILT = ['pegel', 'variante'];
async function hier() {
  const t = await tisch(), abend = (await angabe('abend')) ?? {}, lag = (await angabe('lag')) ?? {}, s = new Map();
  s.set('furcht', String((await angabe('furcht')) ?? 0));
  s.set('beginn', (await angabe('beginn')) ?? '');
  const p = await angabe('playmat');
  if (p) s.set('playmat', p);
  s.set('tisch', `${t.reihe.join(', ')} ; ${t.lose.map((x) => x.join(', ')).join(' / ')}`.trim());
  if (t.buendel?.length) s.set('buendel', schreibeBuendel(t.buendel));
  for (const [k, w] of Object.entries(abend)) { const x = GETEILT.filter((g) => w?.[g] != null).map((g) => `${g}=${w[g]}`).join(', '); if (x) s.set(`karte:${k}`, x); }
  for (const k of Object.keys(lag)) if (lag[k]) s.set(`lag:${k}`, 'ja');
  for (const [k, w] of Object.entries((await angabe('kampf')) ?? {})) if (w) s.set(`kampf:${k}`, w);
  return s;
}
const LEER = { furcht: '0', beginn: '', tisch: ';', playmat: '' };
async function uebernimm(k, wert) {
  const liste = (x) => x.split(', ').map((y) => y.trim()).filter(Boolean);
  if (k === 'furcht') return setzeAngabe('furcht', Number(wert) || 0);
  if (k === 'beginn') return setzeAngabe('beginn', wert);
  if (k === 'playmat') return wert ? setzeAngabe('playmat', wert) : null;
  if (k === 'tisch') { const i = wert.indexOf(';'); const neu = { reihe: liste(wert.slice(0, i)), lose: wert.slice(i + 1).split(' / ').map(liste).filter((x) => x.length) }; return aendereAngabe('tisch', (t) => ({ ...neu, buendel: t?.buendel ?? [] })); }
  if (k === 'buendel') return aendereAngabe('tisch', (t = {}) => ({ reihe: [], lose: [], ...t, buendel: liesBuendel(wert) }));
  if (k.startsWith('kampf:')) return aendereAngabe('kampf', (l = {}) => { const n = { ...l }; if (wert) n[k.slice(6)] = wert; else delete n[k.slice(6)]; return n; });
  if (k.startsWith('lag:')) return aendereAngabe('lag', (l = {}) => { const n = { ...l }; if (wert) n[k.slice(4)] = true; else delete n[k.slice(4)]; return n; });
  if (k.startsWith('karte:')) {
    const neu = Object.fromEntries(wert.split(', ').filter(Boolean).map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]));
    return aendereAngabe('abend', (a = {}) => { const alt = { ...a[k.slice(6)] }; for (const g of GETEILT) delete alt[g]; if (neu.pegel != null) alt.pegel = Number(neu.pegel); if (neu.variante) alt.variante = neu.variante; return { ...a, [k.slice(6)]: alt }; });
  }
}

/** In welcher Welt wird gespielt? Nach ihr richtet sich die Datei. */
export async function weltDesAbends() {
  const p = await tischPlaymat();
  if (p) return p.pfad.split('/')[0];
  const t = await tisch();
  return (t.reihe.find((x) => x !== LOSE) ?? t.lose.flat().find((x) => !istRegelwerk(x)) ?? (await sichtbare()).find((x) => !istRegelwerk(x.pfad))?.pfad ?? '').split('/')[0];
}

/** Gleicht dieses Gerät und die Datei ab, in beide Richtungen. Läuft immer nur in einem Fenster gleichzeitig. */
async function gleiche() {
  if (!await angabe('schluessel') || !(await angabe('stand'))?.zeit) return; // erst nach dem ersten Abgleich, sonst gewänne der leere Tisch
  let gemerkt = false;
  await navigator.locks.request('brewbox-abend', async () => {
    const welt = await weltDesAbends();
    if (!welt) return;
    const pfad = `${welt}/abend/jetzt.md`, datei = stuecke((await hole(pfad))?.text), gesehen = (await angabe('abendzeiten'))?.[welt] ?? {}, l = await hier(), neu = new Map();
    for (const k of new Set([...datei.keys(), ...l.keys()])) {
      const d = datei.get(k), eigen = l.get(k) ?? LEER[k] ?? '';
      // Eigene Handgriffe kommen sofort in die Datei. Weicht hier etwas vom zuletzt Gesehenen ab, ist es also gerade erst passiert und gilt.
      const frisch = eigen !== (gesehen[k]?.wert ?? LEER[k] ?? '');
      if (d && d.zeit > (gesehen[k]?.zeit ?? 0) && !frisch) { // anderswo geändert
        if (d.wert !== eigen) { await uebernimm(k, d.wert); gemerkt = true; }
        gesehen[k] = { zeit: d.zeit, wert: d.wert };
      } else if (eigen !== (d?.wert ?? LEER[k] ?? '')) { const zeit = Math.max(Date.now(), (d?.zeit ?? 0) + 1); neu.set(k, { zeit, wert: eigen }); gesehen[k] = { zeit, wert: eigen }; }
      else if (d) gesehen[k] = { zeit: d.zeit, wert: d.wert };
    }
    if (neu.size) {
      await aendere(pfad, (e) => {
        const s = stuecke(e?.text);
        for (const [k, x] of neu) s.set(k, x);
        return { ...(e ?? { pfad }), text: alsDatei(s), wartet: true };
      });
      bald();
    }
    await aendereAngabe('abendzeiten', (z = {}) => ({ ...z, [welt]: gesehen }));
  });
  if (gemerkt) melden({ art: 'tisch' });
}
let uhr = null;
export function starteAbend() {
  const spaeter = () => { clearTimeout(uhr); uhr = setTimeout(gleiche, 300); };
  beiAenderung(spaeter);
  spaeter();
}

// ---- Furcht und wer heute dabei war ----
export const FURCHT_MAX = 12;
export const furcht = async () => (await angabe('furcht')) ?? 0;
export async function aendereFurcht(um) {
  let alt = 0, neu = 0;
  await aendereAngabe('furcht', (f = 0) => { alt = f; neu = Math.min(FURCHT_MAX, Math.max(0, f + um)); return neu; });
  if (alt !== neu) await merkeSchritt({ furcht: [alt, neu], wort: `Furcht steht wieder auf ${alt}` });
  melden({ art: 'tisch' });
}
/** Merkt sich, welche Karten heute offen lagen. Daraus entsteht der Nachtrag. */
export async function merkeLage() {
  const t = await tisch(), offen = new Set(t.lose.flat());
  for (const h of t.reihe) if (h !== LOSE) for (const p of spaltenAus((await hole(h))?.text ?? '').flat()) offen.add(p);
  const lag = (await angabe('lag')) ?? {}, neu = [...offen].filter((p) => !lag[p]);
  if (!neu.length) return;
  await aendereAngabe('lag', (l = {}) => ({ ...l, ...Object.fromEntries(neu.map((p) => [p, true])) }));
  if (!await angabe('beginn')) await setzeAngabe('beginn', new Date().toLocaleDateString('sv'));
  melden({ art: 'tisch' });
}
export async function dabeigewesen() { const da = new Set((await alle()).map((e) => e.pfad)); return Object.keys((await angabe('lag')) ?? {}).filter((p) => da.has(p)); }
/** Abend zu Ende: Tisch leer, Pegel und Varianten auf Anfang. Die Furcht bleibt stehen, sie gehört dir bis zum nächsten Mal. */
export async function neuerAbend() {
  await setzeAngabe('tisch', { reihe: [], lose: [] });
  await setzeAngabe('abend', {});
  await setzeAngabe('lag', {});
  await setzeAngabe('beginn', '');
  await setzeAngabe('schirm', null); // die Spieler sehen beim nächsten Mal nicht noch das letzte Bild
  await setzeAngabe('zurueck', []); // sonst brächte „Rückgängig“ den alten Tisch zurück
  melden({ art: 'tisch' });
}
