// Entwürfe für Spielkarten und Handouts: vier feste, dazu eigene aus dem Baukasten (welt/kartenstil/name.md).
// Alles landet auf der Leinwand, darum zeigt die Vorschau genau das, was gedruckt wird.
import { el, lies } from './eintrag.js';
import { holeBild } from './bilder.js';
import { gegenstandAus, istWaffe } from './regeln.js';
import { fuerSpieler, ueberschrift } from './fuerspieler.js';
import { ARTEN } from './eintrag.js';
import { FAMILIEN, MM, PT, ausgeglichen, brich, hoehe, nimm, satz, schriftart, setze } from './satz.js';
import { maleSvg } from './svgmalen.js';
import { SIEGEL, grundTeile, rahmenTeile, rueckTeile, zeichnungSvg } from './kartenbilder.js';

// ---- Bausteine ----
/** [Anzeige, CSS-Familie, Größenfaktor, Zeilenhöhe, Titel fett] */
export const SCHRIFT = {
  literata: ['Literata', 'Literata, Georgia, serif', 1, 1.36, true], sans: ['Source Sans', '"Source Sans 3", sans-serif', 1, 1.28, true], marcellus: ['Marcellus', 'Marcellus, serif', 1, 1.3], asans: ['Alegreya Sans', '"Alegreya Sans", sans-serif', 1.04, 1.22, true], spectral: ['Spectral', 'Spectral, serif', 0.96, 1.32, true], fraktur: ['Unifraktur', 'Unifraktur, serif', 1.12, 1.25], garamond: ['EB Garamond', '"EB Garamond", serif', 1.06, 1.22], fell: ['Fell English', 'Fell, serif', 1.04, 1.2], federo: ['Federo', 'Federo, serif', 1, 1.3], elite: ['Schreibmaschine', 'Elite, monospace', 0.9, 1.3], kalam: ['Handschrift', 'Kalam, cursive', 0.95, 1.35, true], grenze: ['Grenze Gotisch', 'Grenze, serif', 1.2, 1.1], barlow: ['Barlow schmal', 'Barlow, sans-serif', 1.1, 1.15], petit: ['Feder', 'Petit, cursive', 0.86, 1.6],
};
for (const [k, s] of Object.entries(SCHRIFT)) FAMILIEN[k] = [s[1], ['literata', 'sans'].includes(k) ? 650 : 700, k === 'petit' ? 0.022 : 0]; // die Feder ist sehr dünn und bekommt etwas Kraft
export const ACHSEN = {
  aufbau: { name: 'Aufbau', werte: { zeile: 'Klassisch', buehne: 'Bild oben randlos', voll: 'Bild überall', bogen: 'Bild vorn, Text hinten', werte: 'Werte zuerst', notiz: 'Skizze im Text' } },
  rahmen: { name: 'Rahmen', werte: { ohne: 'Ohne', linie: 'Linie', doppel: 'Doppelt', ecken: 'Ecken', ranke: 'Ranke', holz: 'Holzschnitt', riss: 'Gerissen', anhaenger: 'Anhänger', heft: 'Heft' } },
  bild: { name: 'Bilder', werte: { farbe: 'Farbig', ein: 'In deiner Farbe', strich: 'Strichzeichnung' } },
  ruecken: { name: 'Rückseite', werte: { raute: 'Rauten', strahlen: 'Strahlen', schuppen: 'Schuppen', mond: 'Auge und Mond', flecht: 'Geflecht', kratzer: 'Kratzer', schild: 'Schilde' } },
  satz: { name: 'Text', werte: { links: 'Linksbündig', mitte: 'Mittig' } },
  extra: { name: 'Beigabe', werte: { ohne: 'Keine', initiale: 'Große Initiale', stempel: 'Stempel', schraeg: 'Schräger Titel' } },
};
export const SCHRIFTFELDER = { titel: 'Titel', text: 'Kartentext', hand: 'Brief und Tagebuch' };
export const FARBFELDER = { grund: 'Papier', tinte: 'Tinte', akzent: 'Akzent', zweit: 'Ranke' };
export const ENTWUERFE = [
  { id: 'nachtpapier', name: 'Nachtpapier Plus', aufbau: 'zeile', rahmen: 'linie', bild: 'farbe', ruecken: 'raute', satz: 'links', extra: 'ohne', titel: 'literata', text: 'sans', hand: 'literata', grund: '#ffffff', tinte: '#15191c', akzent: '#24506e', zweit: '#8db7ce' },
  { id: 'buehne', name: 'Bildbühne', aufbau: 'buehne', rahmen: 'ohne', bild: 'farbe', ruecken: 'strahlen', satz: 'mitte', extra: 'ohne', titel: 'marcellus', text: 'asans', hand: 'petit', grund: '#ffffff', tinte: '#1c2426', akzent: '#0c6468', zweit: '#e4572e' },
  { id: 'nachtbild', name: 'Nachtbild', aufbau: 'voll', rahmen: 'linie', bild: 'farbe', ruecken: 'schuppen', satz: 'links', extra: 'ohne', titel: 'spectral', text: 'spectral', hand: 'petit', grund: '#141a20', tinte: '#f1ebdd', akzent: '#a9c6d8', zweit: '#5f7c8e' },
  { id: 'arkana', name: 'Arkana', aufbau: 'bogen', rahmen: 'ecken', bild: 'ein', ruecken: 'mond', satz: 'mitte', extra: 'ohne', titel: 'federo', text: 'asans', hand: 'federo', grund: '#15392f', tinte: '#f6e9cb', akzent: '#e39c63', zweit: '#7fae98' },
];
export const STILFELDER = [...Object.keys(ACHSEN), ...Object.keys(SCHRIFTFELDER), ...Object.keys(FARBFELDER)];
/** Liest einen eigenen Entwurf. Was fehlt oder unbekannt ist, kommt von seinem Ausgangspunkt. */
export function stilAus(pfad, felder) {
  const start = ENTWUERFE.find((e) => e.id === felder.basis) ?? ENTWUERFE[0], c = { ...start, id: pfad, basis: start.id, name: felder.name || 'Ohne Namen' };
  for (const k of STILFELDER) { const w = felder[k]; if (k in ACHSEN ? Object.hasOwn(ACHSEN[k].werte, w) : k in SCHRIFTFELDER ? Object.hasOwn(SCHRIFT, w) : /^#[\da-f]{6}$/i.test(w ?? '')) c[k] = w.toLowerCase(); }
  return c;
}
const licht = (f) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const kontrast = (a, b) => { const [x, y] = [licht(a), licht(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const istDunkel = (c) => licht(c.grund) < 0.2;
/** Derselbe Entwurf ohne Farbe: weißes Papier, schwarze Schrift. Auch dunkle Entwürfe sparen so Tinte. */
export const inSchwarzweiss = (c) => c && { ...c, grund: '#ffffff', tinte: '#111111', akzent: '#333333', zweit: '#777777', sw: true };
const farben = (c) => ({ ...c, auf: kontrast(c.akzent, '#ffffff') > kontrast(c.akzent, '#111111') ? '#ffffff' : '#111111', rgrund: istDunkel(c) ? c.grund : c.akzent, rmuster: istDunkel(c) ? c.akzent : c.grund, wachs: istDunkel(c) ? c.akzent : '#8e1f1f', ...(c.sw ? { rgrund: '#ffffff', rmuster: '#111111', wachs: '#222222' } : {}) });
export const ladeSchriften = (c) => Promise.all([c.titel, c.text, c.hand, 'elite'].flatMap((k) => ['', 'bold ', 'italic '].map((s) => document.fonts.load(`${s}20px ${SCHRIFT[k][1]}`, 'Aä1'))));

// ---- Bilder vorbereiten ----
const lager = new Map();
/** Merkt sich die letzten Ergebnisse, damit beim Gestalten nicht jedes Mal alles neu entsteht. */
async function einmal(kennung, f) {
  if (lager.has(kennung)) { const w = lager.get(kennung); lager.delete(kennung); lager.set(kennung, w); return w; }
  const w = f(); lager.set(kennung, w);
  if (lager.size > 48) lager.delete(lager.keys().next().value);
  try { return await w; } catch (x) { lager.delete(kennung); throw x; }
}
const leinwand = (b, h) => { const c = document.createElement('canvas'); c.width = Math.round(b); c.height = Math.round(h); return c; };
/** Zeichnungen und Rahmen auf eine Leinwand. breit, hoch: ihre Maße. px: Breite in Bildpunkten. */
const ausSvg = (teile, breit, hoch, px) => einmal(`${px}|${teile}`, () => { const c = leinwand(px, px * hoch / breit); maleSvg(c.getContext('2d'), teile, px / breit); return c; });
/** Ein Foto, so wie der Entwurf es will: unverändert, in einer Farbe oder als Holzschnitt. */
async function foto(daten, kennung, c) {
  if (c.bild === 'farbe') return einmal(`foto|${kennung}`, () => createImageBitmap(daten));
  return einmal(`foto|${kennung}|${c.bild}|${c.grund}|${c.tinte}|${c.akzent}`, async () => {
    const q = await createImageBitmap(daten), b = Math.min(1100, q.width), h = Math.round(b * q.height / q.width), k = leinwand(b, h), g = k.getContext('2d', { willReadFrequently: true });
    g.drawImage(q, 0, 0, b, h); q.close?.();
    const d = g.getImageData(0, 0, b, h), n = b * h, v = new Uint8Array(n), rgb = (f) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));
    for (let p = 0; p < n; p++) v[p] = d.data[p * 4] * 0.3 + d.data[p * 4 + 1] * 0.59 + d.data[p * 4 + 2] * 0.11;
    if (c.bild === 'ein') {
      const a = rgb(c.akzent), tafel = Array.from({ length: 256 }, (_, i) => a.map((x) => { const t = i / 255, voll = t < 0.55 ? x * t / 0.55 : x + (255 - x) * (t - 0.55) / 0.45; return voll * 0.82 + i * 0.18; }));
      for (let p = 0; p < n; p++) [d.data[p * 4], d.data[p * 4 + 1], d.data[p * 4 + 2]] = tafel[v[p]];
    } else {
      // Drei Stufen: Fläche, Linien, Papier. Die Schwellen richten sich nach dem Bild, sonst wäre ein Nachtbild nur schwarz.
      const w = new Uint8Array(n), zahl = new Float64Array(257), hell = rgb(c.grund), dunkel = rgb(c.tinte);
      for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { let s = 0, m = 0; for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j += 2) for (let i = Math.max(0, x - 2); i <= Math.min(b - 1, x + 2); i += 2) { s += v[j * b + i]; m++; } w[y * b + x] = s / m; }
      for (let p = 0; p < n; p++) zahl[w[p] + 1]++;
      for (let i = 1; i < 257; i++) zahl[i] += zahl[i - 1];
      // Bei dunkler Karte ist die Tinte hell. Dann werden die hellen Stellen gedruckt, nicht die dunklen.
      const umgekehrt = istDunkel(c);
      for (let p = 0; p < n; p++) { const r = umgekehrt ? 1 - zahl[w[p] + 1] / n : zahl[w[p] + 1] / n, x = p % b, y = (p / b) | 0, voll = r < 0.36 || (r < 0.68 && (y + x * 0.35) % 9 < 9 * (0.78 - r)); [d.data[p * 4], d.data[p * 4 + 1], d.data[p * 4 + 2]] = voll ? dunkel : hell; }
    }
    g.putImageData(d, 0, 0);
    return k;
  });
}
const ZEICHNUNG = { Primärwaffe: 'waffe', Sekundärwaffe: 'waffe', Rollstuhl: 'rad', Rüstung: 'ruestung', Gegenstand: 'gegenstand', Verbrauchsgut: 'verbrauchsgut' };
/** Das Bild einer Karte: erst das eigene, sonst auf Wunsch eine Zeichnung. eigenes: Blob aus dem Baukasten. */
async function motiv(stoff, c, { bilder = true, zeichnungen = true, eigenes = null } = {}) {
  if (!bilder && !eigenes) return null;
  const daten = eigenes ?? (stoff.bild ? (await holeBild(stoff.bild).catch(() => null))?.daten : null);
  if (daten) return { q: await foto(daten, eigenes ? `eigen${daten.size}:${daten.lastModified ?? ''}` : `${stoff.bild}:${daten.size}`, c), echt: true };
  if (!zeichnungen || !stoff.zeichnung) return null;
  return { q: await ausSvg(zeichnungSvg(stoff.zeichnung, c.bild, c), 200, 200, 1100), echt: false };
}

// ---- Was auf die Karte kommt. Nur, was die Spieler wissen dürfen ----
const schraeg = (t) => t.split(/\n{2,}/).map((a) => (/[*\n]|^[-|#>]/.test(a) ? a : `*${a}*`)).join('\n\n');
export function stoffAus(x) {
  if (x.art === 'gegenstand') {
    const o = gegenstandAus(x.roh), waffe = istWaffe(o.kategorie);
    const werte = (waffe ? [['Schaden', o.schaden], ['Distanz', o.distanz], ['Attribut', o.attribut], ['Führung', o.fuehrung]] : o.kategorie === 'Rüstung' ? [['Schwellen', o.schwellen], ['Basiswert', o.basiswert]] : []).filter(([, w]) => w !== '' && w != null);
    // Ob eine Waffe magisch ist, steht meist schon beim Schaden. Sonst gehört es in die Zeile mit der Art.
    const art = [o.kategorie, o.rang ? `Rang ${o.rang}` : '', waffe && o.magisch && !/mag/i.test(o.schaden) ? 'magisch' : ''].filter(Boolean).join(', ');
    return { name: o.name, art, werte, text: [o.merkmaltext && `**${o.merkmal || 'Merkmal'}.** ${o.merkmaltext}`, o.beschreibung && (o.merkmaltext ? schraeg(o.beschreibung) : o.beschreibung)].filter(Boolean).join('\n\n'), bild: x.felder.bild, zeichnung: ZEICHNUNG[o.kategorie] };
  }
  const sorte = x.art === 'handout' ? x.felder.unterart ?? '' : '';
  return { name: ueberschrift(x), art: x.art === 'handout' ? sorte : ARTEN[x.art].name, werte: [], text: fuerSpieler(x.roh), bild: x.felder.bild, zeichnung: { person: 'person', ort: 'ort', fraktion: 'fraktion', handout: sorte === 'Plakat' ? 'sonne' : null }[x.art] ?? (x.art === 'handout' ? null : 'gegenstand'), sorte, kennung: x.art };
}

// ---- Malen ----
/** Bild füllt das Feld. hoehe: worauf es beim Beschneiden ankommt, 0 oben bis 1 unten. */
function decke(g, q, x, y, b, h, auge = 0.35) { const f = Math.max(b / q.width, h / q.height), w = q.width * f, hh = q.height * f; g.drawImage(q, x + (b - w) / 2, y + (h - hh) * auge, w, hh); }
const weg = (g, punkte) => { g.beginPath(); punkte.forEach(([x, y], i) => (i ? g.lineTo(x * MM, y * MM) : g.moveTo(x * MM, y * MM))); g.closePath(); };
const breiteVon = (zeilen) => zeilen.breite ?? 0;
const masse = leinwand(1, 1).getContext('2d');
const textbreite = (t, font) => { masse.font = font; return masse.measureText(t).width; };
function titelzeilen(t, breit, c, pt, o = {}) {
  const gr = pt * PT * SCHRIFT[c.titel][2], fett = !!SCHRIFT[c.titel][4], z = t ? ausgeglichen(el('p', {}, t), breit, { gr, familie: c.titel, fett, zeile: 1.12, farbe: c.tinte, mitte: c.satz === 'mitte', ...o }) : [];
  z.breite = Math.min(breit, textbreite(t ?? '', schriftart(gr, fett, false, c.titel)));
  return z;
}
const artzeile = (t, breit, c, o = {}) => { const gr = 6.8 * PT * SCHRIFT[c.text][2], z = t ? brich(el('p', {}, t), breit, { gr, familie: c.text, zeile: 1.3, farbe: c.akzent, mitte: c.satz === 'mitte', ...o }) : []; z.breite = Math.min(breit, textbreite(t ?? '', schriftart(gr, false, false, c.text))); return z; };
/** Werte als zwei Spalten: links das Wort, rechts die Zahl. */
function wertetafel(paare, breit, c) {
  if (!paare.length) return { h: 0, male() {} };
  const lueckeX = 3 * MM, halb = paare.length > 1 ? (breit - lueckeX) / 2 : breit, voll = 7 * PT * SCHRIFT[c.text][2];
  const braucht = Math.max(...paare.map(([a, b]) => textbreite(a, schriftart(voll, false, false, c.text)) + textbreite(String(b), schriftart(voll, true, false, c.text)) + 1.2 * MM)), gr = voll * Math.min(1, halb / braucht), zh = voll * 1.3 + 0.7 * MM;
  return { h: Math.ceil(paare.length / 2) * zh + 1.6 * MM, male(g, x, y) { paare.forEach(([a, b], i) => { const px = x + (i % 2) * (halb + lueckeX), py = y + Math.floor(i / 2) * zh; g.fillStyle = c.tinte; g.globalAlpha = 0.75; g.font = schriftart(gr, false, false, c.text); g.fillText(a, px, py + voll * 1.05); g.globalAlpha = 1; g.font = schriftart(gr, true, false, c.text); g.textAlign = 'right'; g.fillText(String(b), px + halb, py + voll * 1.05); g.textAlign = 'left'; g.globalAlpha = 0.35; g.fillRect(px, py + zh - 0.25 * MM, halb, 0.15 * MM); g.globalAlpha = 1; }); } };
}
/** Große Initiale: nimmt den ersten Buchstaben heraus und lässt zwei Zeilen um ihn laufen. */
function textzeilen(t, breit, c, gr, { familie = c.text, mitte = c.satz === 'mitte', form = null, zeile = SCHRIFT[familie][3], ausgleich = false } = {}) {
  const o = { gr, familie, zeile, farbe: c.tinte, mitte, form, ausgleich }, erster = c.extra === 'initiale' && !form ? /^\p{L}/u.exec(t)?.[0] : null;
  if (!erster) return satz(t, breit, o);
  const gross = gr * (zeile + 0.72) / 0.7, font = schriftart(gross, false, false, c.titel), ein = textbreite(erster, font) + gr * 0.28, zeilen = satz(t.slice(erster.length), breit, { ...o, mitte: false, form: (y, h) => (y < h * 1.5 ? [ein, breit - ein] : [0, breit]) });
  if (zeilen.length) { const alt = zeilen[0].male; zeilen[0] = { ...zeilen[0], male(g, x, y) { g.font = font; g.fillStyle = c.akzent; g.fillText(erster, x, y + gr * (1 + zeile)); alt(g, x, y); } }; }
  if (zeilen.length === 1) zeilen[0].h *= 2;
  return zeilen;
}
const B = 63, H = 88;
/** Setzt eine Spielkarte. Liefert { vorn, hinten, pt, gekuerzt, ohneBild }. hinten ist null, wenn dort nur das Muster liegt. */
export async function setzeKarte(stoff, roh, o = {}) {
  const c = farben(roh), px = Math.round(B * MM), m = await motiv(stoff, c, o), q = m?.q ?? null, rand = { ranke: 7.4, holz: 7.4 }[c.rahmen] ?? 6, links = c.rahmen === 'heft' ? 8 : rand, innen = (B - links - rand) * MM, mitte = c.satz === 'mitte', fx = SCHRIFT[c.text];
  const [rahmen, unten] = await Promise.all([ausSvg(rahmenTeile(c.rahmen, B, H, c), B, H, px), c.rahmen === 'heft' ? ausSvg(grundTeile('heft', B, H, c), B, H, px) : null]);
  const auge = !m?.echt && stoff.zeichnung === 'person' ? 0.1 : 0.4, loch = c.rahmen === 'anhaenger' ? 8 * MM : 0;
  const bildfeld = (x, y, b, h) => (g) => { g.save(); g.beginPath(); g.rect(x * MM, y * MM, b * MM, h * MM); g.clip(); decke(g, q, x * MM, y * MM, b * MM, h * MM, auge); g.restore(); if (c.rahmen === 'holz' || c.rahmen === 'ranke' || c.rahmen === 'anhaenger') { g.strokeStyle = c.rahmen === 'anhaenger' ? '#ffffff' : c.rahmen === 'holz' ? c.tinte : c.akzent; g.lineWidth = (c.rahmen === 'anhaenger' ? 1 : 0.4) * MM; g.strokeRect(x * MM, y * MM, b * MM, h * MM); } };
  /** Ein Aufbau bei Bildgröße f. Liefert { text: [x, y, b, h] in mm, male, form }. */
  const plaene = {
    zeile(f) {
      const t = titelzeilen(stoff.name, innen - loch, c, 13.5), a = artzeile(stoff.art, innen - loch, c), w = wertetafel(stoff.werte, innen, c), mal = [];
      let y = rand * MM; const y0 = y; mal.push((g) => setze(g, a, links * MM, setze(g, t, links * MM, y0))); y += hoehe(t) + hoehe(a) + 1.6 * MM;
      if (q && f) { mal.push(bildfeld(links, y / MM, innen / MM, 25 * f)); y += (25 * f + 1.6) * MM; }
      const yw = y; mal.push((g) => w.male(g, links * MM, yw)); y += w.h;
      return { text: [links, y / MM, innen / MM, H - rand - y / MM], mal };
    },
    buehne(f) {
      const hb = q && f ? 42 * f : 0, kipp = c.extra === 'schraeg', mal = [], w = wertetafel(stoff.werte, innen, c);
      let y;
      if (hb) mal.push((g) => { g.save(); weg(g, [[0, 0], [B, 0], [B, hb * 0.88], [B / 2, hb], [0, hb * 0.88]]); g.clip(); decke(g, q, 0, 0, B * MM, hb * MM, auge); g.restore(); });
      if (kipp) y = kippkopf(mal, hb ? hb - 5.7 : rand); else {
        const a = artzeile(stoff.art, innen - 5 * MM, c, { farbe: c.auf, mitte: false }), t = titelzeilen(stoff.name, innen, c, 13.5), hp = hoehe(a) + 0.9 * MM, bp = breiteVon(a) + 5 * MM, py = (hb ? hb - 2.6 : rand) * MM, xp = mitte ? (B * MM - bp) / 2 : links * MM;
        if (a.length) mal.push((g) => { g.fillStyle = c.akzent; g.beginPath(); g.roundRect(xp, py, bp, hp, hp / 2); g.fill(); setze(g, a, xp + 2.5 * MM, py + 0.35 * MM); });
        const yt = (a.length ? py + hp : (hb + 1.8) * MM) + 0.9 * MM; mal.push((g) => setze(g, t, links * MM, yt)); y = (yt + hoehe(t)) / MM + 1.3;
      }
      const yw = y; mal.push((g) => w.male(g, links * MM, yw * MM)); y += w.h / MM;
      return { text: [links, y, innen / MM, H - rand + 0.5 - y], mal };
    },
    voll(f) {
      const t = titelzeilen(stoff.name, innen, c, 13.5), a = artzeile(stoff.art, innen, c), w = wertetafel(stoff.werte, innen, c), kopf = (hoehe(t) + hoehe(a)) / MM + 1 + w.h / MM;
      // Der Text steht unten. Wie hoch das dunkle Feld wird, hängt deshalb vom Text ab.
      return { text: [links, 0, innen / MM, (q && f ? 48.5 : 74) - kopf], mal: [], spaeter(h) {
        const oben = H - 5.5 - h - kopf;
        return { y: oben + kopf, mal: [(g) => { if (q) { g.save(); g.beginPath(); g.rect(0, 0, B * MM, H * 0.85 * MM); g.clip(); const bis = Math.min(H * 0.85, Math.max(oben + 6, 50)); decke(g, q, 0, 0, B * MM, bis * MM, auge); g.restore(); const v = g.createLinearGradient(0, (oben - 8) * MM, 0, (oben - 0.8) * MM); v.addColorStop(0, `${c.grund}00`); v.addColorStop(1, c.grund); g.fillStyle = v; g.fillRect(0, (oben - 8) * MM, B * MM, (H - oben + 8) * MM); } let y = oben * MM; y = setze(g, a, links * MM, y); y = setze(g, t, links * MM, y); w.male(g, links * MM, y + MM); }] };
      } };
    },
    werte(f) {
      const t = titelzeilen(stoff.name, (B - 21) * MM, c, 14, { farbe: c.auf, mitte: false }), a = artzeile(stoff.art, (B - 21) * MM, c, { farbe: c.auf, mitte: false }), hk = Math.max(15, (hoehe(t) + hoehe(a)) / MM + 5.2), mal = [], reihen = Math.ceil(stoff.werte.length / 2), zh = 7.6;
      mal.push((g) => { g.fillStyle = c.akzent; g.fillRect(0, 0, B * MM, hk * MM); const oben = (hk - 12) / 2; g.fillStyle = c.grund; weg(g, [[4, oben], [14.5, oben], [14.5, oben + 7.5], [9.25, oben + 12], [4, oben + 7.5]]); g.fill(); g.save(); g.translate(5.5 * MM, (oben + 0.9) * MM); g.scale(7.5 * MM / 24, 7.5 * MM / 24); g.strokeStyle = c.akzent; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(WAPPEN[stoff.zeichnung] ?? ARTEN[stoff.kennung ?? 'gegenstand'].bild)); g.restore(); setze(g, a, 17 * MM, setze(g, t, 17 * MM, (hk * MM - hoehe(t) - hoehe(a)) / 2)); });
      let y = hk;
      stoff.werte.forEach(([n, w], i) => { const bx = (i % 2) * B / 2, by = hk + Math.floor(i / 2) * zh, allein = i === stoff.werte.length - 1 && i % 2 === 0; mal.push((g) => { g.fillStyle = c.tinte; g.globalAlpha = 0.75; g.font = schriftart(6.4 * PT * fx[2], false, false, c.text); g.fillText(n, (bx + 4) * MM, (by + 2.7) * MM); g.globalAlpha = 1; const platz = (B / 2 - 6) * MM; let gr = 10.2 * PT * fx[2]; g.font = schriftart(gr, true, false, c.text); gr *= Math.min(1, platz / g.measureText(String(w)).width); g.font = schriftart(gr, true, false, c.text); g.fillText(String(w), (bx + 4) * MM, (by + 6.3) * MM); g.globalAlpha = 0.35; g.fillRect(bx * MM, (by + zh - 0.15) * MM, (allein ? B : B / 2) * MM, 0.15 * MM); if (i % 2 === 0 && !allein) g.fillRect(B / 2 * MM, by * MM, 0.15 * MM, zh * MM); g.globalAlpha = 1; }); });
      y += reihen * zh;
      if (q && f) { mal.push(((yy) => (g) => { g.save(); g.beginPath(); g.rect(0, yy * MM, B * MM, 20 * f * MM); g.clip(); decke(g, q, 0, yy * MM, B * MM, 20 * f * MM, auge); g.restore(); })(y)); y += 20 * f; }
      return { text: [Math.max(4, links - 2), y + 2.2, B - 2 * Math.max(4, links - 2), H - Math.max(4, rand - 2) - y - 2.2], mal };
    },
    notiz(f) {
      const t = titelzeilen(stoff.name, innen - loch, c, 13.5), a = artzeile(stoff.art, innen - loch, c), w = wertetafel(stoff.werte, innen, c), mal = [], y0 = rand * MM, yt = y0 + hoehe(a);
      mal.push((g) => { setze(g, a, links * MM, y0); setze(g, t, links * MM, yt); g.fillStyle = c.akzent; const b = breiteVon(t); g.fillRect(links * MM + (mitte ? (innen - b) / 2 : 0), yt + hoehe(t) + 0.1 * MM, b, 0.5 * MM); });
      const yw = yt + hoehe(t) + 1.8 * MM; mal.push((g) => w.male(g, links * MM, yw));
      const y = (yw + w.h) / MM, bb = 20 * f, bh = 24 * f;
      if (!q || !f) return { text: [links, y, innen / MM, H - rand - y], mal };
      mal.push((g) => { g.save(); g.beginPath(); g.ellipse((B - rand - bb / 2) * MM, (y + bh / 2) * MM, bb / 2 * MM, bh / 2 * MM, 0, 0, 7); g.clip(); decke(g, q, (B - rand - bb) * MM, y * MM, bb * MM, bh * MM, auge); g.restore(); });
      return { text: [links, y, innen / MM, H - rand - y], mal, mindest: bh, form: (yy) => (yy < (bh + 0.6) * MM ? [0, innen - (bb + 1.6) * MM] : [0, innen]) };
    },
    /** Rückseite von „Bild vorn, Text hinten“. */
    bogen() {
      const t = titelzeilen(stoff.name, innen, c, 15), a = artzeile(stoff.art, innen, c), w = wertetafel(stoff.werte, innen, c), y0 = (rand + 1.5) * MM, yw = y0 + hoehe(a) + hoehe(t) + 2 * MM;
      return { text: [links, (yw + w.h) / MM, innen / MM, H - rand - 1 - (yw + w.h) / MM], mal: [(g) => { setze(g, t, links * MM, setze(g, a, links * MM, y0)); w.male(g, links * MM, yw); }] };
    },
  };
  /** Schräger Titel: ein Streifen je Zeile, darüber die Art. Liefert die Höhe, auf der es weitergeht. */
  function kippkopf(mal, y) {
    const t = titelzeilen(stoff.name, innen - 5 * MM, c, 15, { farbe: c.auf, mitte: false }), a = artzeile(stoff.art, innen - 5 * MM, c, { farbe: c.grund, mitte: false }), ha = a.length ? hoehe(a) + 0.4 * MM : 0;
    mal.push((g) => { g.save(); g.translate(links * MM, y * MM + ha + hoehe(t)); g.rotate(-0.06); g.translate(0, -ha - hoehe(t)); if (ha) { g.fillStyle = c.tinte; g.fillRect(0, 0, breiteVon(a) + 3 * MM, ha); setze(g, a, 1.5 * MM, 0.2 * MM); } g.fillStyle = c.akzent; const zeilen = t.length; g.fillRect(0, ha, (zeilen > 1 ? innen - 2 * MM : breiteVon(t) + 3 * MM), hoehe(t) + 0.6 * MM); setze(g, t, 1.5 * MM, ha + 0.2 * MM); g.restore(); });
    return y + (ha + hoehe(t)) / MM + 2;
  }
  const bau = plaene[c.aufbau], luft = { zeile: 1.9, buehne: 1.3, werte: 2.2, notiz: 1.45 }[c.aufbau] ?? 1, deckel = c.extra === 'stempel' ? 1.45 : 9;
  const stufen = !q || c.aufbau === 'bogen' ? [0] : c.aufbau === 'voll' ? [1, 0] : [...[1, 0.8, 0.6, 0.4, 0.2].map((f) => 1 + (luft - 1) * f).filter((f) => f > 1.01 && f <= deckel), 1, 0.75, 0.55, 0];
  let plan, zeilen, pt, passt = false, stufe = 0;
  for (const f of stufen) {
    plan = bau(f); stufe = f;
    const [, , b, h] = plan.text;
    for (pt = 9.5; pt >= (f > 1 ? 9.5 : 6.5); pt -= 0.25) { zeilen = stoff.text ? textzeilen(stoff.text, b * MM, c, pt * PT * fx[2], { form: plan.form }) : []; if (Math.max(hoehe(zeilen), (plan.mindest ?? 0) * MM) <= h * MM) { passt = true; break; } }
    if (passt) break;
  }
  if (passt && mitte && !plan.form && stoff.text) zeilen = textzeilen(stoff.text, plan.text[2] * MM, c, pt * PT * fx[2], { ausgleich: true });
  if (!passt) { pt = 6.5; zeilen = [...nimm(zeilen, (plan.text[3] - 3) * MM)[0], ...brich(el('p', {}, '…'), innen, { gr: 6.5 * PT, familie: c.text, farbe: c.tinte })]; }
  let mal = plan.mal, [tx, ty] = plan.text;
  if (plan.spaeter) { const s = plan.spaeter(hoehe(zeilen) / MM); mal = s.mal; ty = s.y; }
  const stempel = c.extra === 'stempel' && (plan.text[1] + plan.text[3]) - ty - hoehe(zeilen) / MM > 9;
  const blatt = (inhalt) => (g, x, y) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, B * MM, H * MM); g.clip(); g.fillStyle = c.grund; g.fillRect(0, 0, B * MM, H * MM); if (unten) g.drawImage(unten, 0, 0, B * MM, H * MM); inhalt(g); g.drawImage(rahmen, 0, 0, B * MM, H * MM); g.restore(); };
  const textseite = blatt((g) => { for (const f of mal) f(g); setze(g, zeilen, tx * MM, ty * MM); if (stempel) { g.save(); g.translate((B - 16) * MM, (H - 10) * MM); g.rotate(-0.19); g.strokeStyle = g.fillStyle = c.akzent; g.globalAlpha = 0.8; g.lineWidth = 0.6 * MM; g.beginPath(); g.roundRect(-11.5 * MM, -3 * MM, 23 * MM, 6 * MM, MM); g.stroke(); g.font = schriftart(9 * PT, false, false, 'elite'); g.textAlign = 'center'; g.fillText('Fundstück', 0, 1.1 * MM); g.textAlign = 'left'; g.restore(); } });
  const fertig = { pt, gekuerzt: !passt, ohneBild: !!m?.echt && !stufe && !['voll', 'bogen'].includes(c.aufbau), c };
  if (c.aufbau !== 'bogen') return { ...fertig, vorn: textseite, hinten: null };
  const t = titelzeilen(stoff.name, innen, c, 15), a = artzeile(stoff.art, innen, c), hk = (hoehe(t) + hoehe(a)) / MM, r = Math.max(rand, 6.5), hb = H - 2 * r - hk - 2.4;
  const tor = (g) => { const [x, y, b, h] = [r * MM, r * MM, (B - 2 * r) * MM, hb * MM]; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + b / 2); g.arc(x + b / 2, y + b / 2, b / 2, Math.PI, 0); g.lineTo(x + b, y + h); g.closePath(); };
  return { ...fertig, hinten: textseite, vorn: blatt((g) => { g.save(); tor(g); g.clip(); if (q) decke(g, q, r * MM, r * MM, (B - 2 * r) * MM, hb * MM, auge); else { g.translate(B / 2 * MM - 14 * MM, (r + hb / 2 - 10) * MM); g.scale(28 * MM / 24, 28 * MM / 24); g.strokeStyle = c.akzent; g.lineWidth = 1.2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(WAPPEN[stoff.zeichnung] ?? ARTEN[stoff.kennung ?? 'gegenstand'].bild)); } g.restore(); tor(g); g.strokeStyle = c.akzent; g.lineWidth = 0.5 * MM; g.stroke(); setze(g, t, links * MM, setze(g, a, links * MM, (r + hb + 2.4) * MM)); }) };
}
const WAPPEN = { waffe: 'M14 4H20V10L10 20M14 4 4 14M7 11l6 6M4 20l4.500-4.500', ruestung: 'M12 3l8 3v6q0 6-8 9-8-3-8-9V6z', rad: 'M12 3a9 9 0 1 0 .1 0M12 3v18M3 12h18M5.600 5.600l12.800 12.800M18.400 5.600L5.600 18.400', verbrauchsgut: 'M9 3h6M10 3v6q-5 2-5 7 0 5 7 5t7-5q0-5-5-7V3M6 15h12' };
/** Das Muster auf dem Rücken, mit dem Namen der Welt. */
export async function setzeRuecken(roh, welt) {
  const c = farben(roh), q = await ausSvg(rueckTeile(c.ruecken, c), B, H, Math.round(B * MM));
  return (g, x, y) => { g.save(); g.drawImage(q, x, y, B * MM, H * MM); const gr = 13 * PT * SCHRIFT[c.titel][2]; g.font = schriftart(gr, !!SCHRIFT[c.titel][4], false, c.titel); const b = Math.min(44 * MM, g.measureText(welt).width + 6 * MM); g.fillStyle = c.rgrund; g.fillRect(x + (B * MM - b) / 2, y + (H / 2 - 4.5) * MM, b, 9 * MM); g.fillStyle = c.rmuster; g.textAlign = 'center'; g.fillText(welt, x + B / 2 * MM, y + H / 2 * MM + gr * 0.33, b - 2 * MM); g.restore(); };
}
/** Farbe, die am Rand des Bogens ein Stück über die Karte hinausgeht. So bleibt beim Schneiden kein weißer Strich. */
export const randfarbe = (roh, hinten) => { const c = farben(roh); return hinten ? c.rgrund : c.rahmen === 'holz' ? c.tinte : c.rahmen === 'riss' ? c.akzent : c.grund; };

/** Setzt ein Handout auf ein Blatt von W × L Millimetern. Liefert { seiten: [male(g, x, y)], pt }. */
export async function setzeHandout(stoff, roh, W, L, o = {}) {
  const c = farben(roh), k = W / 98.7, R = 17 * W / 148, gross = W > 180 ? 1.18 : W < 125 ? 0.88 : 1, sorte = stoff.sorte, plakat = sorte === 'Plakat', schild = sorte === 'Inschrift';
  const m = schild ? null : await motiv(stoff, c, o), q = m?.q, px = Math.round(W * MM), links = c.rahmen === 'heft' ? R * 1.18 : R, innen = (W - links - R) * MM;
  const [rahmen, unten, siegel] = await Promise.all([ausSvg(rahmenTeile(c.rahmen, W, L, c), W, L, px), c.rahmen === 'heft' ? ausSvg(grundTeile('heft', W, L, c), W, L, px) : null, sorte === 'Brief' ? ausSvg(SIEGEL(c), 40, 40, 400) : null]);
  const band = !schild && (c.aufbau === 'werte' || (c.aufbau === 'buehne' && c.rahmen === 'ohne')) ? 10 * k : 0, mitte = plakat || schild, familie = schild ? c.titel : plakat ? c.text : c.hand, kipp = c.extra === 'schraeg' && !schild;
  const c2 = { ...c, extra: c.extra === 'initiale' && !mitte ? 'initiale' : 'ohne' };
  const oben = Math.max(R, band ? band + 10 * k * 0.66 : 0), kopf = !schild && o.titel !== false ? titelzeilen(stoff.name, innen - (kipp ? 8 * MM : 0), c, (plakat ? 38 : 25) * gross, { mitte, ...(kipp ? { farbe: c.auf } : {}) }) : [], hk = kopf.length ? hoehe(kopf) / MM + 6 * gross : 0, hoch = L - oben - R;
  const setzeText = (pt) => (stoff.text ? textzeilen(stoff.text, innen, c2, pt * PT * SCHRIFT[familie][2], { familie, mitte, zeile: SCHRIFT[familie][3] * (schild ? 1.05 : 1.12) }) : []);
  const bildhoehe = (f) => (q ? Math.min((plakat ? 0.42 : 0.4) * hoch * f, innen / MM * q.height / q.width, stoff.text ? 999 : hoch - hk) : 0);
  const von = (schild ? 21 : plakat ? 19 : 16) * gross, bis = (schild ? 13 : 12) * gross;
  let zeilen = [], pt = von, hb = 0, passt = false;
  for (const f of q ? [1, 0.75, 0.55] : [0]) { hb = stoff.text ? bildhoehe(f) : Math.min(hoch - hk, q ? innen / MM * q.height / q.width : 0); for (pt = von; pt >= bis - 0.01; pt -= 0.5) { zeilen = setzeText(pt); if (hoehe(zeilen) <= (hoch - hk - (hb ? hb + 6 * gross : 0)) * MM) { passt = true; break; } } if (passt) break; }
  if (mitte && passt && stoff.text) zeilen = textzeilen(stoff.text, innen, c2, pt * PT * SCHRIFT[familie][2], { familie, mitte, zeile: SCHRIFT[familie][3] * (schild ? 1.05 : 1.12), ausgleich: true });
  const seiten = []; let rest = zeilen, erste = true;
  while (erste || rest.length) {
    const start = erste, hk1 = start ? hk : 0, hb1 = start ? hb : 0, frei = (hoch - hk1 - (hb1 ? hb1 + 6 * gross : 0)) * MM, [jetzt, spaeter] = rest.length ? nimm(rest, frei) : [[], []], letzte = !spaeter.length, ty = schild ? (L * MM - hoehe(jetzt)) / 2 : (oben + hk1 + (hb1 ? hb1 + 6 * gross : 0)) * MM, luft = (L - R) * MM - ty - hoehe(jetzt);
    rest = spaeter; erste = false;
    seiten.push((g, x, y) => {
      g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W * MM, L * MM); g.clip(); g.fillStyle = c.grund; g.fillRect(0, 0, W * MM, L * MM); if (unten) g.drawImage(unten, 0, 0, W * MM, L * MM);
      if (band) { g.fillStyle = c.akzent; if (c.aufbau === 'werte') g.fillRect(0, 0, W * MM, band * MM); else { weg(g, [[0, 0], [W, 0], [W, band * 0.45], [W / 2, band], [0, band * 0.45]]); g.fill(); } }
      if (start && kopf.length) {
        g.save();
        if (kipp) { const b = kopf.length > 1 ? innen : breiteVon(kopf) + 8 * MM; g.translate((links * MM) + (mitte ? (innen - b) / 2 : 0), oben * MM + hoehe(kopf)); g.rotate(-0.045); g.fillStyle = c.akzent; g.fillRect(0, -hoehe(kopf) - MM, b, hoehe(kopf) + 2.5 * MM); setze(g, kopf, mitte && kopf.length === 1 ? (b - innen) / 2 + 4 * MM : 4 * MM, -hoehe(kopf)); } else setze(g, kopf, links * MM, oben * MM);
        g.restore();
      }
      if (hb1) { const yb = (oben + hk1) * MM, voll = plakat || !m.echt; g.save(); g.beginPath(); g.rect(links * MM, yb, innen, hb1 * MM); g.clip(); if (voll) decke(g, q, links * MM, yb, innen, hb1 * MM, 0.45); else { const f = Math.min(innen / q.width, hb1 * MM / q.height); g.drawImage(q, links * MM + (innen - q.width * f) / 2, yb, q.width * f, q.height * f); } g.restore(); }
      setze(g, jetzt, links * MM, ty);
      if (siegel && letzte && luft > 24 * gross * MM) g.drawImage(siegel, (W - R - 26 * gross) * MM, (L - R - 25 * gross) * MM, 26 * gross * MM, 26 * gross * MM);
      g.drawImage(rahmen, 0, 0, W * MM, L * MM); g.restore();
    });
  }
  return { seiten, pt, c };
}
export const liesStile = (eintraege) => eintraege.map((e) => ({ pfad: e.pfad, ...lies(e.text) })).filter((e) => e.felder.art === 'kartenstil' && !e.felder.papierkorb).map((e) => stilAus(e.pfad, e.felder)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
