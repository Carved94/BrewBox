// Der Regelkern für Daggerheart: liest und schreibt Regeldateien, rechnet Kampfpunkte, Phasen, Würfel und Loot. Ohne Oberfläche.
// Inhalte stehen hier keine, die liegen im privaten Repo unter „regelwerk/“. Alle Welten teilen sie sich.
import { lies, schreibe } from './eintrag.js';

export const REGELWERK = 'regelwerk';
export const istRegelwerk = (pfad) => pfad.startsWith(`${REGELWERK}/`);
export const REGELARTEN = new Set(['statblock', 'schauplatz', 'gegenstand', 'loot']);
/** [Typ, Kampfpunkte]. Für Kolosse nennt das Regelwerk keine. */
export const TYPEN = { 'Anführer*in': 3, Fernkampf: 2, Horde: 2, Lakai: 1, Leichtfuß: 2, Schwergewicht: 4, Solo: 5, Sozial: 1, Standard: 2, Unterstützung: 1, Koloss: null };
export const ORTSTYPEN = ['Gelände', 'Sozial', 'Erkundung', 'Ereignis'];
export const KATEGORIEN = ['Primärwaffe', 'Rollstuhl', 'Sekundärwaffe', 'Rüstung', 'Gegenstand', 'Verbrauchsgut'];
export const ATTRIBUTE = ['Agilität', 'Stärke', 'Geschick', 'Instinkt', 'Präsenz', 'Wissen', 'Zauberattribut'];
export const DISTANZEN = ['unmittelbar', 'sehr kurz', 'kurz', 'weit', 'sehr weit'];
export const ZUSTAENDE = { v: 'Verwundbar', g: 'Festgesetzt', h: 'Versteckt' };
export const istWaffe = (k) => k === 'Primärwaffe' || k === 'Sekundärwaffe' || k === 'Rollstuhl';
export const istAusruestung = (k) => istWaffe(k) || k === 'Rüstung';
const ganz = (t) => { const n = Number.parseInt(t, 10); return Number.isFinite(n) ? n : null; };

// ---- Fähigkeiten: „### Name | Aktion | Countdown 1W6 ↻ Totenruhe | aus Schatten“, darunter der Text, Fragen als Zitat am Ende ----
const ARTEN_F = ['Passiv', 'Aktion', 'Reaktion'];
export const FAEHIGKEITSARTEN = ARTEN_F;
export function titelAusFaehigkeit(f) {
  const sauber = (t) => t.replace(/\s*[|\n#]+\s*/g, ' ').trim();
  return [sauber(f.name) || 'Ohne Namen', f.art, f.countdown ? `Countdown ${f.countdown.start}${f.countdown.loop ? ' ↻' : ''}${f.countdown.name ? ` ${sauber(f.countdown.name)}` : ''}` : '', f.aus ? `aus ${sauber(f.aus)}` : ''].filter(Boolean).join(' | ');
}
export function faehigkeitAusTitel(titel) {
  const [name, ...rest] = titel.split(' | ').map((t) => t.trim()), f = { name, art: 'Passiv', countdown: null, aus: '' };
  for (const t of rest) {
    const c = t.match(/^Countdown (\S+)( ↻)?(?: (.+))?$/);
    if (ARTEN_F.includes(t)) f.art = t; else if (c) f.countdown = { start: c[1], loop: !!c[2], name: c[3] ?? '' }; else if (t.startsWith('aus ')) f.aus = t.slice(4);
  }
  return f;
}
export function faehigkeitenAus(text) {
  const aus = [];
  for (const z of (text ?? '').split('\n')) {
    const t = z.match(/^### (.+)$/), kurz = !aus.at(-1)?.lang && z.match(/^- \*\*(.+?)\*\* \((Passiv|Aktion|Reaktion)\): ?(.*)$/); // die kurze Schreibweise aus der ersten Etappe
    if (t) aus.push({ ...faehigkeitAusTitel(t[1]), lang: true, zeilen: [] });
    else if (kurz) aus.push({ name: kurz[1], art: kurz[2], countdown: null, aus: '', zeilen: [kurz[3]] });
    else aus.at(-1)?.zeilen.push(z);
  }
  return aus.map(({ zeilen, lang, ...f }) => {
    while (zeilen.length && !zeilen.at(-1).trim()) zeilen.pop();
    const fragen = [];
    while (zeilen.length && /^> ?/.test(zeilen.at(-1))) fragen.unshift(zeilen.pop().replace(/^> ?/, ''));
    return { ...f, text: zeilen.join('\n').trim(), fragen: fragen.join('\n') };
  });
}
export const faehigkeitText = (f) => [f.text.trim(), f.fragen?.trim() ? f.fragen.trim().split('\n').map((z) => `> ${z}`).join('\n') : ''].filter(Boolean).join('\n\n');
const alsFaehigkeiten = (fs) => fs.map((f) => `### ${titelAusFaehigkeit(f)}\n\n${faehigkeitText(f)}`.trim()).join('\n\n');

// ---- Datei in Seiten und Zeilen ----
function zerlege(text) {
  const { felder, text: inhalt } = lies(text), [vorn, ...rest] = `\n${inhalt}`.split(/\n## /), zeilen = {}, seiten = [];
  for (const z of vorn.split('\n')) { const m = z.match(/^([\p{L} ]+): (.*)$/u); if (m) zeilen[m[1]] = m[2].trim(); }
  for (const s of rest) { const i = `${s}\n`.indexOf('\n'); seiten.push([s.slice(0, i).trim(), s.slice(i + 1).trim()]); }
  return { felder, zeilen, seiten, seite: (n) => seiten.find(([k]) => k === n)?.[1] ?? '' };
}
const baue = (felder, zeilen, seiten) => schreibe({
  felder: Object.fromEntries(Object.entries(felder).filter(([, v]) => v !== '' && v != null && v !== false).map(([k, v]) => [k, v === true ? 'ja' : v])),
  text: [Object.entries(zeilen).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}: ${v}`).join('\n'), ...seiten.filter(([, t]) => t?.trim()).map(([n, t]) => `## ${n}\n\n${t.trim()}`)].filter(Boolean).join('\n\n'),
});

// ---- Statblock ----
const SEGMENTZEILEN = { anzahl: 'Anzahl', sg: 'SG', tp: 'Treffer', hinweis: 'Hinweis', angriff: 'Angriff', waffe: 'Waffe', reichweite: 'Reichweite', schaden: 'Schaden', angrenzend: 'Grenzt an' };
export function segmentAus(name, text) {
  const s = { name, anzahl: 1, sg: null, tp: null, hinweis: '', angriff: '', waffe: '', reichweite: '', schaden: '', angrenzend: '' }, i = text.search(/^### /m), oben = i < 0 ? text : text.slice(0, i);
  for (const z of oben.split('\n')) { const m = z.match(/^- ([^:]+): (.*)$/), k = m && Object.keys(SEGMENTZEILEN).find((x) => SEGMENTZEILEN[x] === m[1]); if (k) s[k] = ['anzahl', 'sg', 'tp'].includes(k) ? ganz(m[2]) : m[2].trim(); }
  return { ...s, anzahl: Math.max(1, s.anzahl ?? 1), faehigkeiten: i < 0 ? [] : faehigkeitenAus(text.slice(i)) };
}
export const segmentZeilen = (s) => Object.entries(SEGMENTZEILEN).filter(([k]) => s[k] !== '' && s[k] != null).map(([k, n]) => `- ${n}: ${s[k]}`).join('\n');
export function statblockAus(text) {
  const { felder: f, zeilen: z, seiten, seite } = zerlege(text), [m, s] = (z.Schwellen ?? '').split('/').map((t) => ganz(t));
  // „Rang 2 Standard“ als Unterart stammt aus der ersten Etappe.
  const alt = (f.unterart ?? '').match(/^Rang (\d) (.+)$/);
  return {
    name: f.name || 'Ohne Namen', rang: ganz(f.rang ?? alt?.[1]) ?? 1, typ: f.typ ?? alt?.[2] ?? 'Standard', zusatz: f.zusatz ?? '', englisch: f.englisch ?? '', tags: f.tags ?? '', phase2: f.phase2 ?? '', groesse: f.groesse ?? '', segmentliste: f.segmentliste ?? '', quelle: f.quelle ?? '', geprueft: f.geprueft === 'ja',
    sg: ganz(z.SG), schwelleM: m ?? null, schwelleS: s ?? null, tp: ganz(z.Treffer), stress: ganz(z.Stress),
    angriff: z.Angriff ?? '', waffe: f.waffe ?? '', reichweite: f.reichweite ?? '', schaden: f.schaden ?? '', erfahrungen: z.Erfahrungen ?? '',
    beschreibung: seite('Beschreibung'), ziele: seite('Ziele und Taktiken') || seite('Taktik'), notiz: seite('Notiz'), faehigkeiten: faehigkeitenAus(seite('Fähigkeiten')),
    segmente: seiten.filter(([n]) => n.startsWith('Segment: ')).map(([n, t]) => segmentAus(n.slice(9), t)),
  };
}
export function statblockText(o) {
  return baue({ art: 'statblock', name: o.name, rang: o.rang, typ: o.typ, zusatz: o.zusatz, waffe: o.waffe, reichweite: o.reichweite, schaden: o.schaden, groesse: o.groesse, segmentliste: o.segmentliste, phase2: o.phase2, tags: o.tags, englisch: o.englisch, quelle: o.quelle, geprueft: o.geprueft },
    { SG: o.sg, Schwellen: o.schwelleM == null && o.schwelleS == null ? '' : `${o.schwelleM ?? '—'} / ${o.schwelleS ?? '—'}`, Treffer: o.tp, Stress: o.stress, Angriff: o.angriff, Erfahrungen: o.erfahrungen },
    [['Beschreibung', o.beschreibung], ['Ziele und Taktiken', o.ziele], ['Fähigkeiten', alsFaehigkeiten(o.faehigkeiten)], ...o.segmente.map((s) => [`Segment: ${s.name}`, `${segmentZeilen(s)}\n\n${alsFaehigkeiten(s.faehigkeiten)}`]), ['Notiz', o.notiz]]);
}
export const schwellen = (o) => (o.schwelleM == null && o.schwelleS == null ? '—' : `${o.schwelleM ?? '—'} / ${o.schwelleS ?? '—'}`);
export const angriffZeile = (o) => [o.waffe, o.reichweite, o.schaden].filter(Boolean).join(' · ');

// ---- Schauplatz ----
export function schauplatzAus(text) {
  const { felder: f, zeilen: z, seite } = zerlege(text);
  return { name: f.name || 'Ohne Namen', rang: ganz(f.rang) ?? 1, typ: f.typ ?? 'Gelände', englisch: f.englisch ?? '', quelle: f.quelle ?? '', geprueft: f.geprueft === 'ja', sg: z.SG ?? '', beschreibung: seite('Beschreibung'), anregungen: seite('Anregungen'), gegner: seite('Mögliche Gegner'), notiz: seite('Notiz'), faehigkeiten: faehigkeitenAus(seite('Merkmale')) };
}
export const schauplatzText = (o) => baue({ art: 'schauplatz', name: o.name, rang: o.rang, typ: o.typ, englisch: o.englisch, quelle: o.quelle, geprueft: o.geprueft }, { SG: o.sg }, [['Beschreibung', o.beschreibung], ['Anregungen', o.anregungen], ['Mögliche Gegner', o.gegner], ['Merkmale', alsFaehigkeiten(o.faehigkeiten)], ['Notiz', o.notiz]]);

// ---- Gegenstand ----
export function gegenstandAus(text) {
  const { felder: f, seite } = zerlege(text), kategorie = KATEGORIEN.includes(f.kategorie) ? f.kategorie : 'Gegenstand';
  return { name: f.name || 'Ohne Namen', kategorie, rang: ganz(f.rang), nr: ganz(f.nr), attribut: f.attribut ?? '', distanz: f.distanz ?? '', schaden: f.schaden ?? '', fuehrung: f.fuehrung ?? '', magisch: f.magisch === 'ja', schwellen: f.schwellen ?? '', basiswert: ganz(f.basiswert), merkmal: f.merkmal ?? '', merkmaltext: seite('Merkmal'), beschreibung: seite('Beschreibung'), notiz: seite('Notiz'), quelle: f.quelle ?? '', geprueft: f.geprueft === 'ja', eigen: f.eigen === 'ja' };
}
export const gegenstandText = (o) => baue({ art: 'gegenstand', name: o.name, kategorie: o.kategorie, rang: o.rang, attribut: o.attribut, distanz: o.distanz, schaden: o.schaden, fuehrung: o.fuehrung, magisch: o.magisch, schwellen: o.schwellen, basiswert: o.basiswert, merkmal: o.merkmal, nr: o.nr, quelle: o.quelle, geprueft: o.geprueft, eigen: o.eigen }, {}, [['Merkmal', o.merkmaltext], ['Beschreibung', o.beschreibung], ['Notiz', o.notiz]]);
export const werteZeile = (o) => (istWaffe(o.kategorie) ? [o.attribut, o.distanz, o.schaden, o.fuehrung, o.magisch ? 'magisch' : 'physisch'] : o.kategorie === 'Rüstung' ? [`Basisschwellen ${o.schwellen || '—'}`, `Basiswert ${o.basiswert ?? '—'}`] : []).filter(Boolean).join(' · ');

// ---- Würfel ----
export function wuerfelAus(t) {
  const m = String(t ?? '').toUpperCase().replace(/D/g, 'W').replace(/−/g, '-').replace(/\s+/g, '').match(/^(\d*)W(\d+)([+-]\d+)?$/);
  if (!m) return null;
  const n = Number(m[1] || 1), f = Number(m[2]), k = Number(m[3] || 0);
  return n < 1 || n > 20 || f < 2 || f > 1000 ? null : { n, f, k, min: n + k, max: n * f + k };
}
export function wirf(t) {
  const w = wuerfelAus(t);
  if (!w) return null;
  const augen = Array.from({ length: w.n }, () => 1 + Math.floor(Math.random() * w.f));
  return { augen, k: w.k, summe: augen.reduce((a, b) => a + b, 0) + w.k };
}
/** Startwert eines Countdowns: eine Zahl gilt, ein Würfel wird geworfen. */
export const startwert = (t) => { const s = String(t ?? '').trim(); return /^\d+$/.test(s) ? Number(s) : Math.max(1, wirf(s)?.summe ?? 6); };

// ---- Loot-Tabelle ----
export function lootAus(text) {
  const { felder: f, seite } = zerlege(text);
  return {
    name: f.name || 'Ohne Namen', quelle: f.quelle ?? '', beschreibung: seite('Beschreibung'),
    wuerfel: (f.wuerfel ?? '').split('|').map((t) => t.trim()).filter(Boolean).map((t) => { const i = t.lastIndexOf('='); return i < 0 ? { name: '', wurf: t } : { name: t.slice(0, i).trim(), wurf: t.slice(i + 1).trim() }; }),
    eintraege: seite('Einträge').split('\n').map((z) => z.match(/^- (?:(\d+)(?:–(\d+))?|–): (.+)$/)).filter(Boolean).map((m) => ({ von: ganz(m[1]), bis: ganz(m[2] ?? m[1]), ziel: m[3].trim() })),
  };
}
export const lootText = (o) => baue({ art: 'loot', name: o.name, wuerfel: o.wuerfel.map((w) => (w.name ? `${w.name.replace(/[|=]/g, ' ')} = ${w.wurf}` : w.wurf)).join(' | '), quelle: o.quelle }, {}, [['Beschreibung', o.beschreibung], ['Einträge', o.eintraege.map((e) => `- ${e.von == null ? '–' : e.bis != null && e.bis !== e.von ? `${e.von}–${e.bis}` : e.von}: ${e.ziel}`).join('\n')]]);
export const treffer = (o, zahl) => o.eintraege.filter((e) => e.von != null && zahl >= e.von && zahl <= (e.bis ?? e.von));
const knapp = (zahlen) => { const s = [...new Set(zahlen)].sort((a, b) => a - b), r = []; for (const z of s) if (r.at(-1)?.[1] === z - 1) r.at(-1)[1] = z; else r.push([z, z]); return r.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(', '); };
/** Was an der Tabelle nicht stimmt: Würfe ohne Eintrag, doppelt belegte, fehlende Gegenstände. */
export function pruefeLoot(o, da) {
  const aus = [], w = o.wuerfel.map((x) => wuerfelAus(x.wurf)).filter(Boolean);
  if (!o.eintraege.length) return aus;
  if (o.wuerfel.some((x) => !wuerfelAus(x.wurf))) aus.push(`Kein gültiger Würfel: ${o.wuerfel.filter((x) => !wuerfelAus(x.wurf)).map((x) => x.wurf || 'leer').join(', ')}`);
  if (w.length) { const luecken = []; for (let z = Math.min(...w.map((x) => x.min)); z <= Math.max(...w.map((x) => x.max)); z++) if (!treffer(o, z).length) luecken.push(z); if (luecken.length) aus.push(`Ohne Eintrag: ${knapp(luecken)}`); }
  const schon = new Set(), doppelt = [];
  for (const e of o.eintraege) if (e.von != null) for (let z = e.von; z <= (e.bis ?? e.von); z++) { if (schon.has(z)) doppelt.push(z); schon.add(z); }
  if (doppelt.length) aus.push(`Doppelt belegt: ${knapp(doppelt)}`);
  const weg = o.eintraege.filter((e) => !da(e.ziel)).length;
  if (weg) aus.push(`${weg} ${weg === 1 ? 'Eintrag verweist' : 'Einträge verweisen'} auf etwas, das es nicht gibt`);
  return aus;
}
export function ziehe(o, wurf) {
  if (!wurf) { const e = o.eintraege[Math.floor(Math.random() * o.eintraege.length)]; return { wurf: '', augen: [], k: 0, summe: e?.von ?? null, ziel: e?.ziel ?? null }; }
  const w = wirf(wurf);
  if (!w) return { wurf, augen: [], k: 0, summe: null, ziel: null };
  const t = treffer(o, w.summe);
  return { wurf, ...w, ziel: t.length ? t[Math.floor(Math.random() * t.length)].ziel : null };
}

// ---- Encounter: gehört zur Welt. Je Gegner „- Pfad | Name | Marken | Kennung“. Der Stand des Kampfs steht nicht hier, sondern beim Abend. ----
export function encounterAus(text) {
  const { felder: f, seite, seiten } = zerlege(text), ja = (k) => f[k] === 'ja', gruppen = [];
  for (const z of seite('Gruppen').split('\n')) {
    const t = z.match(/^### (.+)$/), m = z.match(/^- (\S+\.md)(?: \| ([^|]*))?(?: \| ([^|]*))?(?: \| ([\w-]+))?\s*$/);
    if (t) gruppen.push({ name: t[1].trim(), gegner: [] });
    else if (m) { if (!gruppen.length) gruppen.push({ name: 'Gruppe 1', gegner: [] }); const marken = (m[3] ?? '').split(',').map((x) => x.trim().toLowerCase()); gruppen.at(-1).gegner.push({ pfad: m[1], name: (m[2] ?? '').trim(), gerufen: marken.includes('herbeigerufen'), start: Object.keys(ZUSTAENDE).filter((k) => marken.includes(ZUSTAENDE[k].toLowerCase())), id: m[4] ?? '' }); }
  }
  let nr = 0;
  for (const g of gruppen) for (const x of g.gegner) x.id ||= `n${++nr}`;
  return {
    name: f.name || 'Ohne Namen', ordner: f.ordner ?? '', sc: Math.max(1, ganz(f.sc) ?? 4), stufe: Math.min(10, Math.max(1, ganz(f.stufe) ?? 1)), leichter: ja('leichter'), schaden: ja('mehrschaden'), schwerer: ja('schwerer'), schauplatz: f.schauplatz ?? '', gruppen,
    countdowns: seite('Countdowns').split('\n').map((z) => z.match(/^- (.+?) \| (\S+?)( ↻)?(?: \| ([\w-]+))?\s*$/)).filter(Boolean).map((m, i) => ({ name: m[1], start: m[2], loop: !!m[3], id: m[4] ?? `c${i + 1}` })),
    rest: seiten.filter(([n]) => n !== 'Gruppen' && n !== 'Countdowns'),
  };
}
/** Schreibt nur Gruppen, Countdowns und die Angaben oben neu. Alles andere in der Datei bleibt. */
export function encounterText(alt, o) {
  const { felder, text: inhalt } = lies(alt), sauber = (t) => t.replace(/\s*[|\n#]+\s*/g, ' ').trim();
  const vorn = `\n${inhalt}`.split(/\n## /)[0].trim();
  for (const [k, v] of Object.entries({ name: o.name, ordner: o.ordner, sc: o.sc, stufe: o.stufe, leichter: o.leichter && 'ja', mehrschaden: o.schaden && 'ja', schwerer: o.schwerer && 'ja', schauplatz: o.schauplatz })) if (v) felder[k] = v; else delete felder[k];
  const gruppen = o.gruppen.map((g) => [`### ${sauber(g.name) || 'Gruppe'}`, ...g.gegner.map((m) => `- ${m.pfad} | ${sauber(m.name)} | ${[m.gerufen && 'herbeigerufen', ...m.start.map((k) => ZUSTAENDE[k].toLowerCase())].filter(Boolean).join(', ')} | ${m.id}`)].join('\n')).join('\n\n');
  const uhren = o.countdowns.map((c) => `- ${sauber(c.name) || 'Countdown'} | ${c.start}${c.loop ? ' ↻' : ''} | ${c.id}`).join('\n');
  return schreibe({ felder: { ...felder, art: 'encounter' }, text: [vorn, ...o.rest.filter(([, t]) => t.trim()).map(([n, t]) => `## ${n}\n\n${t.trim()}`), gruppen && `## Gruppen\n\n${gruppen}`, uhren && `## Countdowns\n\n${uhren}`].filter(Boolean).join('\n\n') });
}

// ---- Phasen: Ein Statblock kann auf den nächsten verweisen ----
/** sb(pfad) liefert den gelesenen Statblock oder null. */
export function kette(pfad, sb) { const aus = [], schon = new Set(); while (pfad && !schon.has(pfad) && sb(pfad)) { schon.add(pfad); aus.push({ pfad, ...sb(pfad) }); pfad = sb(pfad).phase2; } return aus; }
/** Der Anfang der Kette, für die Kampfpunkte. vorgaenger: Map Pfad -> Pfad der Phase davor. */
export function anfang(pfad, vorgaenger) { const schon = new Set(); while (vorgaenger.has(pfad) && !schon.has(pfad)) { schon.add(pfad); pfad = vorgaenger.get(pfad); } return pfad; }
export const rangDerStufe = (s) => (s <= 1 ? 1 : s <= 4 ? 2 : s <= 7 ? 3 : 4);

/** Kampfpunkte (GRW S. 197): (3 × SC) + 2, Lakaien je angefangene Gruppe in SC-Größe, Herbeigerufene zählen nicht, Phasen einmal. */
export function kampfpunkte(o, statblockVon, vorgaenger = new Map()) {
  const basis = 3 * o.sc + 2, rang = rangDerStufe(o.stufe), alle = o.gruppen.flatMap((g) => g.gegner).map((m) => ({ ...m, sb: statblockVon(m.pfad) })).filter((m) => m.sb);
  const zaehlt = alle.filter((m) => !m.gerufen).map((m) => statblockVon(anfang(m.sb.pfad ?? m.pfad, vorgaenger)) ?? m.sb), je = new Map();
  let ausgegeben = 0, ohne = 0, lakaien = 0;
  for (const s of zaehlt) {
    if (s.typ === 'Lakai') { lakaien++; continue; }
    const k = TYPEN[s.typ];
    if (k == null) { ohne++; continue; }
    ausgegeben += k;
    const t = je.get(s.typ) ?? { n: 0, k: 0 }; t.n++; t.k += k; je.set(s.typ, t);
  }
  const teile = [...je].map(([t, v]) => `${v.n}× ${t} ${v.k}`);
  if (lakaien) { const g = Math.ceil(lakaien / o.sc); ausgegeben += g * TYPEN.Lakai; teile.push(`${lakaien} Lakaien (${g} ${g === 1 ? 'Gruppe' : 'Gruppen'} à ${o.sc}) ${g * TYPEN.Lakai}`); }
  const mods = [];
  if (zaehlt.filter((s) => s.typ === 'Solo').length >= 2) mods.push(['zwei oder mehr Solos', -2]);
  if (zaehlt.some((s) => s.rang < rang)) mods.push(['niedrigerer Rang eingesetzt', 1]);
  if (zaehlt.length && !zaehlt.some((s) => ['Schwergewicht', 'Horde', 'Anführer*in', 'Solo'].includes(s.typ))) mods.push(['keine Schwergewichte, Horden, Anführer, Solos', 1]);
  if (o.leichter) mods.push(['leichter oder kürzer', -1]);
  if (o.schaden) mods.push(['alle +1W4 Schaden', -2]);
  if (o.schwerer) mods.push(['gefährlicher oder länger', 2]);
  return { basis, rang, ausgegeben, ohne, mods, teile, gesamt: basis + mods.reduce((s, [, n]) => s + n, 0), gerufen: alle.length - zaehlt.length };
}

// ---- Stand eines Gegners im laufenden Kampf: „tp=3 st=1 ph=1 z=vg cd0=4/6 s0-1=2 b0-1=1“ ----
const entziffere = (t) => { try { return decodeURIComponent(t); } catch { return ''; } };
/** e: frei benannte Effekte, nur bei Spielercharakteren. */
export function standAus(t) {
  const s = { tp: 0, st: 0, ph: 0, z: null, e: [], alt: {}, cd: {}, seg: {}, besch: {} };
  for (const w of (t ?? '').split(' ').filter(Boolean)) {
    const i = w.indexOf('='), k = w.slice(0, i), v = w.slice(i + 1);
    if (k === 'tp' || k === 'st' || k === 'ph') s[k] = Number(v) || 0; else if (k === 'z') s.z = [...v].filter((x) => x in ZUSTAENDE);
    else if (/^p\d+$/.test(k)) s.alt[k.slice(1)] = v.split('/').map((x) => Number(x) || 0);
    else if (k === 'e') s.e = v.split(',').map(entziffere).filter(Boolean);
    else if (/^cd/.test(k)) { const [jetzt, von] = v.split('/').map(Number); s.cd[k.slice(2)] = { jetzt, von }; } else if (/^s/.test(k)) s.seg[k.slice(1)] = Number(v) || 0; else if (/^b/.test(k)) s.besch[k.slice(1)] = v === '1';
  }
  return s;
}
export const standText = (s) => [s.tp && `tp=${s.tp}`, s.st && `st=${s.st}`, s.ph && `ph=${s.ph}`, ...Object.entries(s.alt).filter(([, w]) => w.some(Boolean)).map(([k, w]) => `p${k}=${w.join('/')}`), s.z && `z=${s.z.join('') || '-'}`, s.e.length && `e=${s.e.map(encodeURIComponent).join(',')}`, ...Object.entries(s.cd).map(([k, c]) => `cd${k}=${c.jetzt}/${c.von}`), ...Object.entries(s.seg).filter(([, n]) => n).map(([k, n]) => `s${k}=${n}`), ...Object.entries(s.besch).filter(([, n]) => n).map(([k]) => `b${k}=1`)].filter(Boolean).join(' ');
/** Effekte, die in den Texten dieser Gegner kursiv stehen („*Vergiftet*“). Gebeugte Formen, Verben und die drei Zustände, die es immer gibt, fallen weg. */
const KEIN_EFFEKT = new Set([...Object.values(ZUSTAENDE), 'Zerstört', 'Beschädigt', 'Festsetzt', 'Bricht']);
export const effekteAus = (texte) => [...new Set(texte.flatMap((t) => [...(t ?? '').matchAll(/(?<!\*)\*([A-ZÄÖÜ][a-zäöüß]+)[.,;:]?\*(?!\*)/g)].map((m) => m[1])))].filter((w) => /(t|d|los|mmen|ochen|angen|unden)$/.test(w) && !KEIN_EFFEKT.has(w)).sort((a, b) => a.localeCompare(b, 'de'));
/** In eine andere Phase, vor oder zurück. Treffer und Stress der verlassenen Phase bleiben gemerkt, falls es ein Versehen war. */
export function wechslePhase(s, ph) {
  s.alt[s.ph] = [s.tp, s.st];
  [s.tp, s.st] = s.alt[ph] ?? [0, 0];
  delete s.alt[ph];
  s.ph = ph; s.cd = {}; s.seg = {}; s.besch = {};
}
/** Jedes Segment einzeln: „Bein“ mal zwei sind Bein 1 und Bein 2. */
export const einzelneSegmente = (o) => o.segmente.flatMap((s, i) => Array.from({ length: s.anzahl }, (_, n) => ({ k: `${i}-${n}`, name: s.anzahl > 1 ? `${s.name} ${n + 1}` : s.name, s })));
/** „Tödlich“ auf einem Segment: Ist es zerstört, ist der ganze Koloss besiegt. */
export const istToedlich = (s) => s.faehigkeiten.some((f) => f.name.trim().toLowerCase() === 'tödlich');
export const aktuell = (ph, kt) => kt[Math.min(ph, kt.length - 1)] ?? null;
export function besiegt(stand, kt) {
  const o = aktuell(stand.ph, kt);
  if (!o) return false;
  if (o.typ === 'Koloss') { const e = einzelneSegmente(o), hin = (x) => x.s.tp != null && (stand.seg[x.k] ?? 0) >= x.s.tp; return e.some((x) => hin(x) && istToedlich(x.s)) || (e.some((x) => x.s.tp != null) && e.every((x) => x.s.tp == null || hin(x))); }
  return stand.tp >= (o.tp ?? 0) && stand.ph >= kt.length - 1;
}

// ---- Ändern: nur was die Regeldatei kennt, wird neu geschrieben. Bild, Verbindungen, Papierkorb und fremde Seiten bleiben. ----
const LESEN = { statblock: statblockAus, schauplatz: schauplatzAus, gegenstand: gegenstandAus, loot: lootAus, encounter: encounterAus };
const SCHREIBEN = { statblock: statblockText, schauplatz: schauplatzText, gegenstand: gegenstandText, loot: lootText };
const KOPF = {
  statblock: ['rang', 'typ', 'zusatz', 'waffe', 'reichweite', 'schaden', 'groesse', 'segmentliste', 'phase2', 'tags', 'englisch', 'quelle', 'geprueft'],
  schauplatz: ['rang', 'typ', 'englisch', 'quelle', 'geprueft'],
  gegenstand: ['kategorie', 'rang', 'attribut', 'distanz', 'schaden', 'fuehrung', 'magisch', 'schwellen', 'basiswert', 'merkmal', 'nr', 'quelle', 'geprueft', 'eigen'],
  loot: ['wuerfel', 'quelle'],
};
const SEITEN = {
  statblock: (n) => ['Beschreibung', 'Ziele und Taktiken', 'Taktik', 'Fähigkeiten', 'Notiz'].includes(n) || n.startsWith('Segment: '),
  schauplatz: (n) => ['Beschreibung', 'Anregungen', 'Mögliche Gegner', 'Merkmale', 'Notiz'].includes(n),
  gegenstand: (n) => ['Merkmal', 'Beschreibung', 'Notiz'].includes(n), loot: (n) => ['Beschreibung', 'Einträge'].includes(n),
};
export const liesArt = (art, text) => LESEN[art]?.(text) ?? null;
export function aendereRegel(text, f) {
  const { felder } = lies(text), art = felder.art, o = LESEN[art]?.(text);
  if (!o) return text;
  const vorher = JSON.stringify(o);
  f(o);
  if (JSON.stringify(o) === vorher) return text;
  if (art === 'encounter') return encounterText(text, o);
  const neu = lies(SCHREIBEN[art](o)), fremd = zerlege(text).seiten.filter(([n, t]) => t && !SEITEN[art](n));
  for (const [k, v] of Object.entries(felder)) if (!(k in neu.felder) && !KOPF[art].includes(k) && !(k === 'unterart' && art === 'statblock')) neu.felder[k] = v;
  return schreibe({ felder: neu.felder, text: [neu.text, ...fremd.map(([n, t]) => `## ${n}\n\n${t}`)].filter(Boolean).join('\n\n') });
}
export const neueRegel = (art, name) => (art === 'encounter' ? encounterText(`---\nart: encounter\n---\n`, { ...encounterAus(''), name, stufe: 1, sc: 4 })
  : SCHREIBEN[art]({ ...LESEN[art](`---\nart: ${art}\nname: ${name}\n---\n`), name, ...(art === 'gegenstand' ? { eigen: true } : {}) }));

// ---- Beute: wer hat wann was bekommen. Eine Datei je Welt: „- Datum | an | Anzahl | Pfad | Name | Notiz“ ----
export const BEUTE_MAX = 5; // Verbrauchsgüter: höchstens fünf gleiche (GRW)
export function beuteAus(text) {
  const { felder, text: t } = lies(text ?? '');
  return { gruppe: (felder.gruppe ?? '').split('|').map((x) => x.trim()).filter(Boolean), zeilen: t.split('\n').filter((z) => z.startsWith('- ')).map((z) => { const [datum = '', an = '', anzahl = '1', ziel = '', name = '', ...notiz] = z.slice(2).split('|').map((x) => x.trim()); return { datum, an, anzahl: Number(anzahl) || 1, ziel, name, notiz: notiz.join(', ') }; }) };
}
export function beuteText(alt, o) {
  const { felder } = lies(alt ?? ''), sauber = (t) => String(t ?? '').replace(/\s*[|\n]+\s*/g, ' ').trim();
  return schreibe({ felder: { ...felder, art: 'beute', name: 'Verteilte Beute', gruppe: o.gruppe.map(sauber).join(' | ') }, text: o.zeilen.map((z) => `- ${[z.datum, sauber(z.an), z.anzahl, z.ziel, sauber(z.name), sauber(z.notiz)].join(' | ')}`).join('\n') });
}
