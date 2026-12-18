// Regelkarten am Tisch: Gegner mit Treffern und Stress, Kolosse, Encounter, Schauplätze, Gegenstände, Loot.
// Der Stand eines Kampfs gehört zum Abend (abend.js), nie in die Akte. Schlüssel: „encounter.md#kennung“, bei Personen und einzelnen Gegnern „datei.md#“.
import { angabe, aendereAngabe, melden } from './speicher.js';
import { artVon, lies, el } from './eintrag.js';
import { alsElemente } from './schreibfeld.js';
import { merkeSchritt } from './zurueck.js';
import { klappeAuf, klappeOffen, klappeZu } from './klappe.js';
import { ZUSTAENDE, aktuell, angriffZeile, besiegt, effekteAus, einzelneSegmente, encounterAus, gegenstandAus, istToedlich, kampfpunkte, kette, lootAus, schauplatzAus, schwellen, standAus, standText, startwert, statblockAus, wechslePhase, werteZeile } from './regeln.js';

// ---- Nachschlagen: gelesen wird jede Datei nur einmal, solange sie sich nicht ändert ----
const LESER = { statblock: statblockAus, schauplatz: schauplatzAus, gegenstand: gegenstandAus, loot: lootAus, encounter: encounterAus };
const gelesen = new Map();
export function liesRegel(pfad, text) {
  const alt = gelesen.get(pfad);
  if (alt?.text === text) return alt.o;
  const art = artVon(lies(text).felder), o = LESER[art] ? { ...LESER[art](text), pfad, art } : null;
  gelesen.set(pfad, { text, o });
  return o;
}
/** holeText(pfad) liefert den Dateitext oder undefined. Papierkorb zählt als nicht da. */
export function nachschlagen(holeText) {
  const von = (p, art) => { const t = p && holeText(p); const o = t ? liesRegel(p, t) : null; return o && (!art || o.art === art) ? o : null; };
  const sb = (p) => von(p, 'statblock');
  /** Hinter einem Gegner steht ein Statblock oder eine Person, die auf einen verweist. */
  const werteVon = (p) => { const t = p && holeText(p); if (!t) return []; const { felder } = lies(t); return artVon(felder) === 'person' ? (felder.werte ?? '').split('|').map((x) => x.trim()).filter((x) => sb(x)) : sb(p) ? [p] : []; };
  const name = (p) => { const t = p && holeText(p); return t ? lies(t).felder.name || 'Ohne Namen' : ''; };
  /** Was die Person ausmacht, steht in ihrer Akte, nie im Statblock: Den teilen sich vielleicht viele. */
  const wesen = (p) => { const t = lies(holeText(p) ?? '').text; return ['Stimme', 'Geste', 'Will'].map((k) => [k, t.match(new RegExp(`^${k}: (.+)$`, 'm'))?.[1]]).filter(([, w]) => w); };
  return { von, sb, werteVon, name, wesen, istPerson: (p) => { const t = p && holeText(p); return !!t && artVon(lies(t).felder) === 'person'; }, kette: (p, welche = 0) => { const w = werteVon(p); return kette(w[Math.min(welche, w.length - 1)], sb); } };
}

// ---- Stand ändern ----
export const schluesselVon = (encounter, m, n) => (n.istPerson(m.pfad) ? `${m.pfad}#` : `${encounter}#${m.id}`);
export const kampfstand = async () => (await angabe('kampf')) ?? {};
const WORTE = { tp: 'Treffer', seg: 'Treffer', st: 'Stress', ph: 'Phase', z: 'Zustand', e: 'Effekt', besch: 'Zustand', cd: 'Countdown' };
/** name: wer getroffen wurde, für die Meldung beim Zurücknehmen. */
export async function aendereStand(key, f, name = '') {
  let schritt = null;
  await aendereAngabe('kampf', (k = {}) => {
    const s = standAus(k[key]), vorher = structuredClone(s);
    f(s);
    const t = standText(s), neu = { ...k };
    if (t) neu[key] = t; else delete neu[key];
    if ((k[key] ?? '') !== (t || '')) {
      const was = WORTE[['ph', 'tp', 'st', 'seg', 'besch', 'z', 'e', 'cd'].find((x) => JSON.stringify(vorher[x]) !== JSON.stringify(s[x]))] ?? 'Stand';
      schritt = { kampf: { [key]: [k[key] ?? '', t || ''] }, wort: name ? `${was} bei ${name}` : was };
    }
    return neu;
  });
  if (schritt) await merkeSchritt(schritt);
  melden({ art: 'tisch' });
}
const setzeUhr = async (key, c, name) => { let alt = ''; const wert = c ? `${c.jetzt}/${c.von}` : ''; await aendereAngabe('kampf', (k = {}) => { const neu = { ...k }; alt = k[key] ?? ''; if (wert) neu[key] = wert; else delete neu[key]; return neu; }); if (alt !== wert) await merkeSchritt({ kampf: { [key]: [alt, wert] }, wort: `Countdown ${name}` }); melden({ art: 'tisch' }); };
const uhrAus = (t) => { const [jetzt, von] = (t ?? '').split('/').map(Number); return Number.isFinite(jetzt) && Number.isFinite(von) && t ? { jetzt, von } : null; };
/** Alles auf Anfang: Treffer, Stress, Phase, Zustände, Countdowns, auch die Effekte der Gruppe. Würfel-Countdowns werden neu geworfen. */
export async function setzeZurueck(encounter, o, n, gruppe = []) {
  angesehen.clear();
  const personen = new Set([...gruppe.map((x) => x.key), ...o.gruppen.flatMap((g) => g.gegner).filter((m) => n.istPerson(m.pfad)).map((m) => `${m.pfad}#`)]);
  await aendereAngabe('kampf', (k = {}) => Object.fromEntries(Object.entries(k).filter(([x]) => !x.startsWith(`${encounter}#`) && !personen.has(x))));
  melden({ art: 'tisch' });
}

// ---- Bausteine ----
const text = (t) => alsElemente(t ?? '');
const wert = (n, w) => el('div', { className: 'rwert' }, el('b', {}, String(w ?? '—')), el('span', {}, n));
export function faehigkeit(f) {
  const t = text(f.text), vorn = el('span', { className: 'fname' }, el('b', {}, f.name), ` ${f.art}`, f.countdown ? el('em', {}, ` Countdown ${f.countdown.start}${f.countdown.loop ? ' ↻' : ''}${f.countdown.name ? ` ${f.countdown.name}` : ''}`) : null);
  return el('div', { className: `faehigkeit ${f.art.toLowerCase()}` }, vorn, ...t, f.fragen ? el('div', { className: 'fragen' }, ...text(f.fragen)) : null);
}
/** Kästchen zum Abhaken. Ein Tipp füllt bis dorthin, ein Tipp auf das letzte volle nimmt es zurück. */
const reihe = (name, voll, von, klasse, setze, k) => el('div', { className: `spur ${klasse}`, role: 'group', 'aria-label': `${name}: ${voll} von ${von} markiert` }, el('span', {}, name), el('div', {}, ...Array.from({ length: von }, (_, i) => el('button', { className: i < voll ? 'voll' : '', 'data-k': `${k}:${i}`, 'aria-pressed': String(i < voll), 'aria-label': `${name} ${i + 1}`, onclick: (ev) => {
  // Sofort zeigen, gespeichert wird danach. Gezählt wird, was zu sehen ist, so stimmt es auch bei schnellen Tipps.
  const alleK = [...ev.currentTarget.parentNode.children], n = alleK.filter((b) => b.classList.contains('voll')).length, neu = n === i + 1 ? i : i + 1;
  alleK.forEach((b, j) => { b.classList.toggle('voll', j < neu); b.setAttribute('aria-pressed', String(j < neu)); });
  setze(neu);
} }))));
function uhr({ name, start, loop, k }, jetzt, setze) {
  const wuerfel = !/^\d+$/.test(start), c = jetzt ?? (wuerfel ? null : { jetzt: Number(start), von: Number(start) }), neu = () => { const w = wuerfel ? startwert(start) : c?.von ?? Number(start); return { jetzt: w, von: w }; };
  return el('div', { className: `kuhr${c?.jetzt === 0 ? ' aus' : ''}` }, el('span', { className: 'kname' }, name, loop ? ' ↻' : ''),
    c ? el('button', { 'data-k': `${k}-`, 'aria-label': `${name} herunter`, disabled: c.jetzt <= 0, onclick: () => setze({ ...c, jetzt: Math.max(0, c.jetzt - 1) }) }, '−') : null,
    c ? el('b', {}, String(c.jetzt)) : null,
    c ? el('button', { 'data-k': `${k}+`, 'aria-label': `${name} hinauf`, onclick: () => setze({ ...c, jetzt: Math.min(99, c.jetzt + 1) }) }, '+') : el('button', { 'data-k': `${k}w`, onclick: () => setze(neu()) }, `${start} würfeln`),
    c?.jetzt === 0 ? el('button', { className: 'ausgeloest', 'data-k': `${k}n`, onclick: () => setze(neu()) }, loop ? 'Ausgelöst, neu starten' : 'Ausgelöst, zurücksetzen') : null);
}

/** Welche Phase gerade nur angesehen wird: Schlüssel -> Nummer. Gilt, bis das Fenster zugeht oder die Phase wirklich wechselt. */
const angesehen = new Map();
/**
 * Ein Gegner mit allem, was der Kampf braucht. kt: Phasen, stand: gelesener Stand, offen: Fähigkeiten zeigen.
 * tu(f) ändert den Stand. start: Zustände, mit denen er beginnt.
 */
export function gegner(alles) {
  const { key, titel, unter = '', kt, stand, offen, klappe = null, tu, start = [], marke = '', knoepfe = [], person = null } = alles, gilt = Math.min(stand.ph, kt.length - 1);
  const blick = offen && kt[angesehen.get(key)] ? angesehen.get(key) : gilt, fremd = blick !== gilt, lesen = !!alles.lesen || fremd; // eine fremde Phase wird nur gelesen, gezählt wird in der laufenden
  const o = kt[blick] ?? null;
  if (!o) return el('article', { className: 'gegner fehlt' }, el('b', {}, titel || 'Gegner'), el('p', {}, 'Der Statblock dazu fehlt.'));
  const tot = !lesen && besiegt(stand, kt), koloss = o.typ === 'Koloss', z = stand.z ?? start, tp = o.tp ?? 0, voll = !koloss && tp > 0 && stand.tp >= tp, uhren = o.faehigkeiten.map((f, i) => ({ f, i })).filter(({ f }) => f.countdown);
  const kopf = el('div', { className: 'gkopf' }, klappe ? el('button', { className: 'gname', 'data-k': `auf:${key}`, 'aria-expanded': String(offen), onclick: klappe }, offen ? '▾ ' : '▸ ', titel || o.name) : el('b', { className: 'gname' }, titel || o.name),
    kt.length > 1 && offen ? el('span', { className: 'phasenwahl', role: 'group', 'aria-label': 'Phase ansehen' }, ...kt.map((p, i) => el('button', { 'data-k': `${key}phase${i}`, 'aria-pressed': String(i === blick), title: `${p.name}${i === gilt && !alles.lesen ? ', läuft gerade' : ', nur ansehen'}`, onclick: (ev) => {
      const alt = ev.currentTarget.closest('.gegner'), rolle = alt.closest('.rolle');
      angesehen.set(key, i);
      const neu = gegner(alles);
      alt.replaceWith(neu);
      if (rolle) passeEin(rolle);
      [...neu.querySelectorAll('.phasenwahl button')][i].focus({ preventScroll: true });
    } }, `Phase ${i + 1}`, i === gilt && !alles.lesen ? el('small', {}, ' läuft') : null)), fremd && !alles.lesen ? el('button', { className: 'phasenwechsel', 'data-k': `${key}wechsel`, onclick: () => { angesehen.delete(key); tu((x) => wechslePhase(x, blick)); } }, `${blick < gilt ? 'Zurück auf' : 'Wechseln auf'} Phase ${blick + 1}`) : null)
      : kt.length > 1 ? el('span', { className: 'gmarke phase' }, `Phase ${gilt + 1} von ${kt.length}`) : null, marke ? el('span', { className: 'gmarke' }, marke) : null, tot ? el('span', { className: 'gmarke tot' }, 'Besiegt') : null, ...knoepfe);
  return el('article', { className: `gegner${fremd ? ' nuransicht' : ''}${tot ? ' besiegt' : ''}${offen ? ' offen' : ''}`, 'data-key': key }, kopf,
    el('p', { className: 'gunter' }, [titel && titel !== o.name ? o.name : unter, `Rang ${o.rang} ${o.typ}${o.zusatz ? ` ${o.zusatz}` : ''}`].filter(Boolean).join(' · ')),
    el('div', { className: 'rwerte' }, koloss ? null : wert('SG', o.sg), wert('Schwellen', schwellen(o)), koloss ? null : wert('Angriff', o.angriff || '—'), lesen && !koloss ? wert('Treffer', o.tp) : null, lesen ? wert('Stress', o.stress) : null),
    angriffZeile(o) ? el('p', { className: 'gangriff' }, angriffZeile(o)) : null,
    koloss ? el('div', { className: 'segmente' }, ...(lesen ? o.segmente.map((s, i) => ({ k: `${i}-0`, name: s.anzahl > 1 ? `${s.anzahl}× ${s.name}` : s.name, s })) : einzelneSegmente(o)).map(({ k, name, s }) => {
      const n = stand.seg[k] ?? 0, weg = s.tp != null && n >= s.tp;
      return el('section', { className: `segment${weg ? ' zerstoert' : ''}${stand.besch[k] ? ' beschaedigt' : ''}` }, el('div', { className: 'segkopf' }, el('b', {}, name), el('span', {}, `SG ${s.sg ?? '—'}`), istToedlich(s) ? el('span', { className: 'gmarke', title: 'Wird es zerstört, ist der Koloss besiegt' }, 'Tödlich') : null, weg ? el('span', { className: 'gmarke tot' }, 'Zerstört') : null, lesen ? null : el('button', { className: 'gzustand', 'data-k': `${key}b${k}`, 'aria-pressed': String(!!stand.besch[k]), onclick: () => tu((x) => { x.besch[k] = !x.besch[k]; }) }, 'Beschädigt')),
        s.tp == null ? el('p', { className: 'gunter' }, 'Immun gegen Schaden') : lesen ? el('p', { className: 'gunter' }, `${s.tp} Treffer${s.hinweis ? `, ${s.hinweis.replace(/^\((.*)\)$/, '$1')}` : ''}`) : reihe('Treffer', n, s.tp, 'tp', (w) => tu((x) => { x.seg[k] = w; }), `${key}s${k}`),
        angriffZeile(s) ? el('p', { className: 'gangriff' }, `${s.angriff ? `${s.angriff} ` : ''}${angriffZeile(s)}`) : null,
        offen && /-0$/.test(k) ? el('div', {}, s.angrenzend ? el('p', { className: 'gunter' }, `Grenzt an: ${s.angrenzend}`) : null, ...s.faehigkeiten.map(faehigkeit)) : null);
    })) : tp && !lesen ? reihe('Treffer', stand.tp, tp, 'tp', (w) => tu((x) => { x.tp = w; }), `${key}t`) : null,
    o.stress && !lesen ? reihe('Stress', stand.st, o.stress, 'st', (w) => tu((x) => { x.st = w; }), `${key}s`) : null,
    lesen ? null : el('div', { className: 'gzustaende' }, ...Object.entries(ZUSTAENDE).map(([k, n]) => el('button', { className: 'gzustand', 'data-k': `${key}z${k}`, 'aria-pressed': String(z.includes(k)), onclick: () => tu((x) => { const jetzt = x.z ?? start; x.z = jetzt.includes(k) ? jetzt.filter((y) => y !== k) : [...jetzt, k]; }) }, n))),
    !lesen && voll && stand.ph < kt.length - 1 ? el('button', { className: 'phasenknopf', 'data-k': `${key}ph`, onclick: () => { angesehen.delete(key); tu((x) => wechslePhase(x, x.ph + 1)); } }, `Phase ${stand.ph + 2}: ${kt[stand.ph + 1].name}`) : null,
    ...(lesen ? [] : uhren).map(({ f, i }) => uhr({ name: f.countdown.name || f.name, start: f.countdown.start, loop: f.countdown.loop, k: `${key}cd${i}` }, stand.cd[i], (c) => tu((x) => { x.cd[i] = c; }))),
    offen ? el('div', { className: 'gmehr' }, ...(person ?? []).map(([k, w]) => el('p', {}, el('b', {}, `${k}: `), w)), o.ziele && !person ? el('p', {}, el('b', {}, 'Ziele: '), o.ziele) : null, o.erfahrungen ? el('p', {}, el('b', {}, 'Erfahrungen: '), o.erfahrungen) : null, o.groesse ? el('p', {}, el('b', {}, 'Größe: '), o.groesse) : null, ...o.faehigkeiten.map(faehigkeit), o.beschreibung && !person ? el('div', { className: 'gbeschreibung' }, ...text(o.beschreibung)) : null, o.notiz && !person ? el('div', { className: 'fragen' }, ...text(o.notiz)) : null, el('p', { className: 'gunter' }, [o.quelle, o.geprueft ? '' : 'ungeprüft'].filter(Boolean).join(' · '))) : null);
}

/** Ein Schauplatz zum Nachschlagen. */
export const schauplatz = (o, notiz = null) => el('div', { className: 'ortswerte' }, el('p', { className: 'gunter' }, `Rang ${o.rang} ${o.typ}`), el('div', { className: 'rwerte' }, /^\d+$/.test(o.sg) ? wert('SG', o.sg) : null), o.sg && !/^\d+$/.test(o.sg) ? el('p', {}, el('b', {}, 'SG: '), o.sg) : null, notiz,
  ...text(o.beschreibung), o.anregungen ? el('p', {}, el('b', {}, 'Anregungen: '), o.anregungen) : null, ...o.faehigkeiten.map(faehigkeit), o.gegner ? el('p', {}, el('b', {}, 'Mögliche Gegner: '), o.gegner) : null, o.notiz ? el('div', { className: 'fragen' }, ...text(o.notiz)) : null, el('p', { className: 'gunter' }, [o.quelle, o.geprueft ? '' : 'ungeprüft'].filter(Boolean).join(' · ')));
export const gegenstand = (o, mitNotiz = true) => el('div', { className: 'dingwerte' }, el('p', { className: 'gunter' }, [o.kategorie, o.rang ? `Rang ${o.rang}` : ''].filter(Boolean).join(' · ')), werteZeile(o) ? el('p', { className: 'dingzeile' }, werteZeile(o)) : null, o.merkmal || o.merkmaltext ? el('div', { className: 'faehigkeit' }, el('span', { className: 'fname' }, el('b', {}, o.merkmal || 'Merkmal')), ...text(o.merkmaltext)) : null, ...text(o.beschreibung), mitNotiz && o.notiz ? el('div', { className: 'fragen' }, ...text(o.notiz)) : null, o.quelle ? el('p', { className: 'gunter' }, o.quelle) : null);

const lebende = (g, pfad, n, kampf) => g.gegner.filter((m) => !besiegt(standAus(kampf[schluesselVon(pfad, m, n)]), n.kette(m.pfad))).length;
export const punkteVon = (o, n, vorgaenger) => kampfpunkte(o, (p) => n.kette(p)[0] ?? null, vorgaenger);

/** Alles, was eine Karte zum Nachschlagen und Mitzählen braucht. texte: Map Pfad -> Dateitext, ohne Papierkorb. */
export async function regelzugang(texte) {
  const n = nachschlagen((p) => texte.get(p)), kampf = await kampfstand();
  let vor = null;
  const vorgaenger = () => (vor ??= new Map([...texte.keys()].filter((p) => p.includes('/statblock/')).map((p) => [n.sb(p)?.phase2, p]).filter(([z]) => z)));
  /** Die Spielercharaktere der Welt, aus der die Karte stammt. */
  const gruppe = (welt) => [...texte].filter(([p]) => p.startsWith(`${welt}/sc/`)).map(([p, t]) => ({ ...lies(t), key: `${p}#` })).filter((x) => x.felder.art === 'sc' && !['verstorben', 'ausgestiegen'].includes(x.felder.zustand)).map((x) => {
    const w = (k) => x.text.match(new RegExp(`^${k}: (.+)$`, 'm'))?.[1];
    return { key: x.key, name: x.felder.name || 'Ohne Namen', werte: [['Ausweichen', w('Ausweichen')], ['Schwellen', w('Schwellen')], ['Rüstung', w('Rüstung')]].filter(([, y]) => y).map((y) => y.join(' ')).join(' · ') };
  }).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return (pfad, mehr = {}) => ({ pfad, n, kampf, get gruppe() { return gruppe(pfad.split('/')[0]); }, get vorgaenger() { return vorgaenger(); }, ...mehr });
}
export const istRegelkarte = (art) => art in LESER;
/** Eine Zeile für die eingeklappte Karte. */
export function regelkurz(o, r) {
  if (o.art === 'statblock') { const kt = r.n.kette(r.pfad), s = standAus(r.kampf[`${r.pfad}#`]), a = aktuell(s.ph, kt); return besiegt(s, kt) ? 'Besiegt' : a.typ === 'Koloss' ? `Rang ${a.rang} Koloss` : `SG ${a.sg ?? '—'}, ${s.tp} von ${a.tp ?? 0} Treffern, ${s.st} von ${a.stress ?? 0} Stress`; }
  if (o.art === 'encounter') return `${o.gruppen.reduce((s, g) => s + lebende(g, r.pfad, r.n, r.kampf), 0)} von ${o.gruppen.reduce((s, g) => s + g.gegner.length, 0)} Gegnern stehen`;
  if (o.art === 'gegenstand') return werteZeile(o) || o.merkmal || o.kategorie;
  return o.art === 'loot' ? `${o.eintraege.length} Einträge` : `Rang ${o.rang} ${o.typ}`;
}

/** Was auf einer Regelkarte steht. r: { pfad, n, kampf, vorgaenger, oeffne, lesen }. */
export function regelleib(o, r, { gross = false } = {}) {
  if (o.art === 'statblock') { const key = `${r.pfad}#`; return [gegner({ lesen: r.lesen, key, titel: '', kt: r.n.kette(r.pfad), stand: standAus(r.kampf[key]), offen: true, tu: (f) => aendereStand(key, f, o.name) })]; }
  if (o.art === 'schauplatz') return [schauplatz(o)];
  if (o.art === 'gegenstand') return [gegenstand(o)];
  if (o.art === 'loot') return [...text(o.beschreibung), el('p', { className: 'gunter' }, `${o.eintraege.length} Einträge${o.wuerfel.length ? ` · ${[...new Set(o.wuerfel.map((w) => w.wurf))].join(', ')}` : ''}`), el('p', {}, 'Gezogen wird im Kasten: Stift antippen.')];
  if (o.art === 'encounter' && !gross) {
    const kp = punkteVon(o, r.n, r.vorgaenger);
    return [el('p', { className: 'gunter' }, `${o.sc} SC, Stufe ${o.stufe} · ${kp.ausgegeben} von ${kp.gesamt} Kampfpunkten`), el('ul', { className: 'egruppen' }, ...o.gruppen.map((g) => el('li', {}, el('b', {}, g.name), el('span', {}, `${lebende(g, r.pfad, r.n, r.kampf)} von ${g.gegner.length}`), el('small', {}, [...new Set(g.gegner.map((m) => m.name.replace(/ \d+$/, '') || r.n.name(m.pfad) || 'fehlt'))].join(', '))))), o.gruppen.length ? null : el('p', { className: 'gunter' }, 'Noch keine Gegner.'),
      r.oeffne && el('button', { className: 'haupt kampfauf', 'data-k': 'kampf', onclick: r.oeffne }, 'Kampf öffnen')].filter(Boolean);
  }
  return [];
}
/** Die Seite „Werte“ einer Person. Derselbe Stand wie im Encounter. */
export function werteSeite(pfad, r, { welche = 0, waehle = null, offen = true } = {}) {
  const w = r.n.werteVon(pfad), key = `${pfad}#`;
  return [w.length > 1 && waehle ? el('div', { className: 'reiter' }, ...w.map((p, i) => el('button', { 'aria-pressed': String(i === welche), 'data-k': `werte:${i}`, onclick: () => waehle(i) }, r.n.name(p)))) : null, gegner({ lesen: r.lesen, person: [], key, titel: '', kt: r.n.kette(pfad, welche), stand: standAus(r.kampf[key]), offen, tu: (f) => aendereStand(key, f, r.n.name(pfad)) })].filter(Boolean);
}

// ---- Die Gruppe im Kampf: Werte und was auf jedem liegt ----
/** Die drei Zustände mit einem Tipp, alles andere über „+ Effekt“. angebot: Effekte, die diese Gegner verteilen. */
function scFeld(x, kampf, gruppe, angebot) {
  const s = standAus(kampf[x.key]), z = s.z ?? [], tu = (f) => aendereStand(x.key, f, x.name);
  const lege = (w) => { const sauber = w.replace(/\s+/g, ' ').trim().slice(0, 40); klappeZu(); if (sauber) tu((y) => { if (!y.e.some((v) => v.toLowerCase() === sauber.toLowerCase())) y.e.push(sauber); }); };
  const waehle = (ev) => {
    if (klappeOffen(x.key)) return klappeZu();
    // Was schon auf anderen liegt, steht vorn: Ein Effekt trifft oft mehrere.
    const liste = [...new Set([...gruppe.flatMap((y) => standAus(kampf[y.key]).e), ...angebot])].filter((w) => !s.e.includes(w));
    const feld = el('input', { type: 'text', maxLength: 40, 'aria-label': 'Eigener Effekt', placeholder: 'Eigener, etwa „Brennt, 2 Runden“', autocomplete: 'off' });
    klappeAuf(ev.currentTarget, x.key, `Effekt für ${x.name}`, el('b', {}, `Effekt für ${x.name}`), liste.length ? el('div', { className: 'chips' }, ...liste.map((w) => el('button', { className: 'effektwahl', onclick: () => lege(w) }, w))) : null,
      el('form', { className: 'effektform', onsubmit: (e) => { e.preventDefault(); lege(feld.value); } }, feld, el('button', { className: 'haupt' }, 'Festhalten')));
  };
  return el('div', { className: `scfeld${z.length || s.e.length ? ' betroffen' : ''}`, role: 'group', 'aria-label': x.name, 'data-key': x.key }, el('p', {}, el('b', {}, x.name), x.werte ? ` ${x.werte}` : ''),
    el('div', { className: 'gzustaende' }, ...Object.entries(ZUSTAENDE).map(([k, n]) => el('button', { className: 'gzustand', 'data-k': `${x.key}z${k}`, 'aria-pressed': String(z.includes(k)), onclick: () => tu((y) => { const neu = (y.z ?? []).includes(k) ? y.z.filter((v) => v !== k) : [...(y.z ?? []), k]; y.z = neu.length ? neu : null; }) }, n)),
      ...s.e.map((w) => el('button', { className: 'gzustand effekt', 'data-k': `${x.key}e${w}`, 'aria-pressed': 'true', 'aria-label': `${w} aufheben`, title: 'Antippen hebt den Effekt auf', onclick: () => tu((y) => { y.e = y.e.filter((v) => v !== w); }) }, w, el('span', { 'aria-hidden': 'true' }, ' ✕'))),
      el('button', { className: 'gzustand', 'data-k': `${x.key}+`, 'aria-haspopup': 'dialog', 'aria-label': `Effekt für ${x.name} hinzufügen`, onclick: waehle }, '+', el('span', {}, ' Effekt'))));
}

// ---- Kampfbrett: der aufgeschlagene Encounter ----
/** abend: { ansicht: 0 zu, 1 halb, 2 offen; auf: { key: bool }; ort: bool }, merke(neu) speichert es auf diesem Gerät. bearbeite() öffnet die Akte. */
export function kampfbrett(o, r, { abend = {}, merke = () => {} }) {
  const { n, kampf, pfad } = r, kp = punkteVon(o, n, r.vorgaenger), ansicht = abend.sicht ?? 0, auf = abend.auf ?? {}, ort = n.von(o.schauplatz, 'schauplatz'), gruppe = r.gruppe ?? [];
  const angebot = effekteAus([...new Set(o.gruppen.flatMap((g) => g.gegner).map((m) => m.pfad))].flatMap((p) => n.kette(p)).concat(ort ?? []).flatMap((s) => [...(s.faehigkeiten ?? []), ...(s.segmente ?? []).flatMap((x) => x.faehigkeiten)].map((f) => f.text)));
  // Übersicht: links alle Gegner in Zeilen, rechts der gewählte mit allem, was er kann. Auf schmalen Geräten klappt die Zeile stattdessen auf.
  const tafel = ansicht === 0 && innerWidth >= 1300, alleG = o.gruppen.flatMap((g) => g.gegner).map((m) => ({ m, key: schluesselVon(pfad, m, n) }));
  const gewaehlt = tafel ? alleG.find((x) => x.key === abend.wahl) ?? alleG.find(({ m, key }) => !besiegt(standAus(kampf[key]), n.kette(m.pfad))) ?? alleG[0] : null;
  const einer = ({ m, key }, offen, klappe) => { const stand = standAus(kampf[key]), kt = n.kette(m.pfad), istP = n.istPerson(m.pfad), titel = m.name || (istP ? n.name(m.pfad) : ''); return gegner({ key, titel, kt, stand, offen, start: m.start, marke: m.gerufen ? 'herbeigerufen' : '', person: istP ? n.wesen(m.pfad) : null, knoepfe: istP && offen && r.akte ? [el('button', { className: 'gzustand', 'data-k': `akte:${key}`, onclick: () => r.akte(m.pfad) }, 'Akte')] : [], klappe, tu: (f) => aendereStand(key, f, titel || aktuell(stand.ph, kt)?.name) }); };
  let sicher = null;
  const neu = el('button', { 'data-k': 'kneu', onclick: () => {
    if (sicher) { clearTimeout(sicher); sicher = null; r.zurueck(); return; }
    neu.textContent = 'Wirklich alles auf Anfang?'; neu.classList.add('warnt');
    sicher = setTimeout(() => { sicher = null; neu.textContent = 'Neu beginnen'; neu.classList.remove('warnt'); }, 4000);
  } }, 'Neu beginnen');
  return el('div', { className: 'kampfbrett' },
    el('div', { className: 'kampfleiste' },
      el('span', { className: `kpunkte${kp.ausgegeben > kp.gesamt ? ' drueber' : ''}`, title: [`Basis ${kp.basis}`, ...kp.mods.map(([t, z]) => `${z > 0 ? '+' : '−'}${Math.abs(z)} ${t}`), kp.teile.join(', ')].join('\n') }, 'Kampfpunkte ', el('b', {}, `${kp.ausgegeben} / ${kp.gesamt}`), kp.ohne ? ` (+${kp.ohne} ohne Wert)` : ''),
      o.schaden ? el('span', { className: 'gmarke phase' }, 'Gegner +1W4 Schaden') : null,
      el('div', { className: 'modus', role: 'group', 'aria-label': 'Wie viel zeigen' }, ...[innerWidth >= 1300 ? 'Übersicht' : 'Zu', 'Halb', 'Offen'].map((t, i) => el('button', { 'aria-pressed': String(ansicht === i), 'data-k': `ansicht:${i}`, onclick: () => merke({ sicht: i, auf: {} }) }, t))),
      ort ? el('button', { 'aria-pressed': String(!!abend.ort), className: abend.ort ? 'an' : '', 'data-k': 'kort', onclick: () => merke({ ort: !abend.ort }) }, `Schauplatz: ${ort.name}`) : null, neu),
    // Würfe gegen die Gruppe gehen auf ihr Ausweichen, Schaden auf ihre Schwellen. Beides steht darum im Kampf mit da.
    gruppe.length ? el('section', { className: 'kampfgruppenwerte', 'aria-label': 'Die Gruppe' }, ...gruppe.map((x) => scFeld(x, kampf, gruppe, angebot))) : el('p', { className: 'gunter' }, 'Noch keine Spielercharaktere in dieser Welt. Im Kasten anlegen, dann stehen hier ihre Werte und Effekte.'),
    o.countdowns.length ? el('div', { className: 'kampfuhren' }, ...o.countdowns.map((c) => uhr({ name: c.name, start: c.start, loop: c.loop, k: `eu${c.id}` }, uhrAus(kampf[`${pfad}#uhr-${c.id}`]), (x) => setzeUhr(`${pfad}#uhr-${c.id}`, x, c.name)))) : null,
    el('div', { className: `kampfflaeche${tafel ? ' kampfsicht' : ort && abend.ort ? ' mitort' : ''}` },
      el('div', { className: 'kampfgruppen' }, ...o.gruppen.map((g) => el('section', { className: 'kampfgruppe', 'data-zahl': String(Math.min(8, g.gegner.length)) }, el('h3', {}, g.name, el('small', {}, `${lebende(g, pfad, n, kampf)} von ${g.gegner.length}`)), ...g.gegner.map((m) => {
        const key = schluesselVon(pfad, m, n), stand = standAus(kampf[key]), kt = n.kette(m.pfad), istP = n.istPerson(m.pfad), titel = m.name || (istP ? n.name(m.pfad) : ''), offen = auf[key] ?? ansicht === 2;
        const waehle = () => merke(tafel ? { wahl: key, ort: false } : { auf: { ...auf, [key]: true } });
        if (ansicht === 0 && (tafel || !auf[key])) { const s = aktuell(stand.ph, kt); const tu = (f) => aendereStand(key, f, titel || s?.name), koloss = s?.typ === 'Koloss', bereit = !koloss && s?.tp > 0 && stand.tp >= s.tp && stand.ph < kt.length - 1;
          // Auch zugeklappt zählt ein Tipp: So passt auf dem Tablet der ganze Kampf auf einen Blick.
          return el('div', { className: `gzeile${besiegt(stand, kt) ? ' besiegt' : ''}${tafel && gewaehlt?.key === key && !abend.ort ? ' gewaehlt' : ''}`, 'data-key': key },
            el('button', { className: 'gname', 'data-k': `auf:${key}`, ...(tafel ? { 'aria-pressed': String(gewaehlt?.key === key && !abend.ort) } : { 'aria-expanded': 'false' }), onclick: waehle }, tafel ? null : '▸ ', el('b', {}, titel || s?.name || 'fehlt')),
            s ? el('span', { className: 'gkurz' }, koloss ? 'Koloss, zum Zählen öffnen' : [`SG ${s.sg ?? '—'}`, schwellen(s) !== '—' ? schwellen(s) : '', s.angriff ? `Angriff ${s.angriff}` : '', kt.length > 1 ? `Phase ${stand.ph + 1}` : '', ...(stand.z ?? m.start ?? []).map((x) => ZUSTAENDE[x])].filter(Boolean).join(' · ')) : null,
            !koloss && s?.tp ? reihe('Treffer', stand.tp, s.tp, 'tp', (w) => tu((x) => { x.tp = w; }), `${key}t`) : null,
            !koloss && s?.stress ? reihe('Stress', stand.st, s.stress, 'st', (w) => tu((x) => { x.st = w; }), `${key}s`) : null,
            bereit ? el('button', { className: 'phasenhinweis', 'data-k': `auf2:${key}`, onclick: waehle }, 'Nächste Phase bereit') : null); }
        return einer({ m, key }, offen, () => merke({ auf: { ...auf, [key]: !offen } }));
      }), g.gegner.length ? null : el('p', { className: 'gunter' }, 'Leer.')))),
      tafel ? el('aside', { className: 'kampftafel', 'aria-label': 'Ausgewählt' }, ort && abend.ort ? el('div', { className: 'kampfort' }, el('h3', {}, ort.name), schauplatz(ort)) : gewaehlt ? einer(gewaehlt, true, null) : el('p', { className: 'gunter' }, 'Noch keine Gegner.')) : null,
      !tafel && ort && abend.ort ? el('aside', { className: 'kampfort' }, el('h3', {}, ort.name), schauplatz(ort)) : null),
    ...o.rest.filter(([, t]) => t.trim()).map(([t, inhalt]) => (tafel ? el('details', { className: 'kampfnotiz' }, el('summary', {}, t), ...text(inhalt)) : el('section', { className: 'kampfnotiz' }, el('h3', {}, t), ...text(inhalt)))));
}
/** Passt der Kampf nicht auf einmal auf den Schirm, rückt er stufenweise zusammen, bis alles zu sehen ist. Kleiner als gut lesbar wird er nie. */
export function passeEin(rolle) {
  const brett = rolle.querySelector('.kampfbrett');
  if (!brett?.querySelector('.kampfsicht')) return;
  for (const stufe of ['', '1', '2', '3']) { brett.dataset.eng = stufe; if (rolle.scrollHeight <= rolle.clientHeight + 2) return; }
}
/** Wer in einem laufenden Kampf zu Boden ging. Für den Nachtrag: Personen. */
export async function gefallenePersonen(holeText) {
  const n = nachschlagen(holeText), aus = [];
  for (const [k, t] of Object.entries(await kampfstand())) if (k.endsWith('#') && n.istPerson(k.slice(0, -1)) && besiegt(standAus(t), n.kette(k.slice(0, -1)))) aus.push(k.slice(0, -1));
  return aus;
}
