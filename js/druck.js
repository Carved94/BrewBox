// Druck: Kartenbogen, Karteikarten, Handouts und Landkarten als PDF in echten Millimetern.
// Jede Seite wird auf eine Leinwand gesetzt und als Bild ins PDF gelegt. So sieht sie auf jedem Gerät gleich aus, egal was Browser und Druckertreiber mit Rändern machen.
import { ARTEN, lies, symbol, el } from './eintrag.js';
import { MM, PT, TINTE, LEISE, bildVon, brich, hoehe, legeBild, nimm, rahmen, satz, schriftart, setze, zeichen } from './satz.js';
import { LANG } from './leitfragen.js';
import { fuerSpieler, gibDatei, ueberschrift } from './fuerspieler.js';
import { ENTWUERFE, inSchwarzweiss, ladeSchriften, randfarbe, setzeHandout, setzeKarte, setzeRuecken, stoffAus } from './kartenstil.js';
import { kartenwerkstatt } from './kartenwerkstatt.js';
import { encounterAus, gegenstandAus, schauplatzAus, schwellen, statblockAus, angriffZeile, werteZeile, einzelneSegmente } from './regeln.js';

const HOECHSTENS = 16e6; // Safari verträgt höchstens 16 Millionen Bildpunkte
export const VORLAGEN = {
  bogen: { name: 'Spielkarten', satz: 'Neun Karten zu 63 × 88 mm auf A4, mit Schnittmarken. Nur was die Spieler wissen dürfen.', spieler: true },
  kartei: { name: 'Karteikarten', satz: 'Vier Karten in A6 auf A4, für dich am Tisch. Mit Geheimnissen!', spieler: false },
  handout: { name: 'Handout', satz: 'Briefe, Plakate, Tagebuchseiten zum Austeilen.', spieler: true },
  landkarte: { name: 'Landkarte', satz: 'Ein Bild so groß wie das Papier.', spieler: true },
};
const FORMATE = { A4: [210, 297], A5: [148, 210], A3: [297, 420], 'A3+': [329, 483] };

/** Die Auswahl neben den vier Entwürfen: wie BrewBox bis Dezember 2026 gedruckt hat. */
const SCHLICHT = 'schlicht';

// ---- PDF: ein Bild je Seite, sonst nichts ----
/** seiten: [{ breit, hoch (mm), b, h (Pixel), jpeg: Uint8Array }] */
export function alsPdf(seiten, titel = 'BrewBox') {
  const teile = [], orte = [], kodiere = new TextEncoder();
  let lang = 0;
  const schreib = (x) => { const d = typeof x === 'string' ? kodiere.encode(x) : x; teile.push(d); lang += d.length; };
  const objekt = (nr, kopf, strom) => { orte[nr] = lang; schreib(`${nr} 0 obj\n${kopf}\n`); if (strom) { schreib('stream\n'); schreib(strom); schreib('\nendstream\n'); } schreib('endobj\n'); };
  const pt = (mm) => (mm * 72 / 25.4).toFixed(3), hex = [...titel].reduce((s, z) => { for (let i = 0; i < z.length; i++) s += z.charCodeAt(i).toString(16).padStart(4, '0'); return s; }, 'feff');
  schreib('%PDF-1.4\n'); schreib(new Uint8Array([37, 226, 227, 207, 211, 10]));
  objekt(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objekt(2, `<< /Type /Pages /Count ${seiten.length} /Kids [${seiten.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`);
  objekt(3, `<< /Title <${hex}> /Producer (BrewBox) >>`);
  seiten.forEach((s, i) => {
    const n = 4 + i * 3, inhalt = `q ${pt(s.breit)} 0 0 ${pt(s.hoch)} 0 0 cm /B Do Q`;
    objekt(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(s.breit)} ${pt(s.hoch)}] /Resources << /XObject << /B ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    objekt(n + 1, `<< /Type /XObject /Subtype /Image /Width ${s.b} /Height ${s.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${s.jpeg.length} >>`, s.jpeg);
    objekt(n + 2, `<< /Length ${inhalt.length} >>`, kodiere.encode(inhalt));
  });
  const start = lang;
  schreib(`xref\n0 ${orte.length}\n0000000000 65535 f \n${orte.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${orte.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(teile, { type: 'application/pdf' });
}

// ---- Was auf die Karte kommt ----
/** Für die Spieler: nie Notizen, nie Geheimnisse. */
export function spielertext(x) {
  if (x.art === 'gegenstand') { const o = gegenstandAus(x.roh); return { name: o.name, unter: [o.kategorie, o.rang ? `Rang ${o.rang}` : ''].filter(Boolean).join(', '), text: [werteZeile(o) && `**${werteZeile(o)}**`, o.merkmaltext && `**${o.merkmal || 'Merkmal'}:** ${o.merkmaltext}`, o.beschreibung].filter(Boolean).join('\n\n') }; }
  return { name: ueberschrift(x), unter: x.art === 'handout' ? '' : ARTEN[x.art].name, text: fuerSpieler(x.roh) };
}
const faehigkeiten = (fs) => fs.map((f) => `**${f.name}** (${f.art}${f.countdown ? `, Countdown ${f.countdown.start}${f.countdown.loop ? ' ↻' : ''}` : ''}): ${f.text}`).join('\n\n');
const kaesten = (n) => '☐'.repeat(Math.max(0, n ?? 0));
/** Für dich: dasselbe wie auf der Karte am Tisch. */
export function leitertext(x, holeX = () => null) {
  const { felder, text } = lies(x.roh);
  if (x.art === 'statblock') { const o = statblockAus(x.roh); return { unter: `Rang ${o.rang} ${o.typ}`, text: [o.typ === 'Koloss' ? `**Schwellen** ${schwellen(o)}` : `**SG** ${o.sg ?? '—'} · **Schwellen** ${schwellen(o)} · **Angriff** ${o.angriff || '—'}\n${angriffZeile(o)}`, [o.tp && `Treffer ${kaesten(o.tp)}`, o.stress && `Stress ${kaesten(o.stress)}`].filter(Boolean).join('\n'), faehigkeiten(o.faehigkeiten), ...einzelneSegmente(o).map(({ name, s, k }) => `**${name}**, SG ${s.sg ?? '—'}: ${s.tp == null ? 'immun' : kaesten(s.tp)}${angriffZeile(s) ? `\n${s.angriff} ${angriffZeile(s)}` : ''}${/-0$/.test(k) && s.faehigkeiten.length ? `\n\n${faehigkeiten(s.faehigkeiten)}` : ''}`), o.ziele && `**Ziele:** ${o.ziele}`].filter(Boolean).join('\n\n') }; }
  if (x.art === 'schauplatz') { const o = schauplatzAus(x.roh); return { unter: `Rang ${o.rang} ${o.typ}, SG ${o.sg || '—'}`, text: [o.beschreibung, o.anregungen && `**Anregungen:** ${o.anregungen}`, faehigkeiten(o.faehigkeiten)].filter(Boolean).join('\n\n') }; }
  if (x.art === 'gegenstand') { const s = spielertext(x), o = gegenstandAus(x.roh); return { unter: s.unter, text: [s.text, o.notiz && `*${o.notiz.replace(/\*/g, '')}*`].filter(Boolean).join('\n\n') }; }
  if (x.art === 'encounter') { const o = encounterAus(x.roh); return { unter: `${o.sc} SC, Stufe ${o.stufe}`, text: [...o.rest.map(([n, t]) => `### ${n}\n${t}`), ...o.gruppen.map((gr) => `### ${gr.name}\n${gr.gegner.map((m) => { const y = holeX(m.pfad), s = y && (y.art === 'person' ? holeX((y.felder.werte ?? '').split('|')[0].trim()) : y), w = s ? statblockAus(s.roh) : null; return `- ${m.name || y?.name || 'fehlt'}${w ? `: SG ${w.sg ?? '—'}, ${schwellen(w)}, ${kaesten(w.tp)}` : ''}`; }).join('\n')}`), ...o.countdowns.map((c) => `${c.name}: ${/^\d+$/.test(c.start) ? kaesten(Number(c.start)) : c.start}`)].join('\n\n') }; }
  // Regieanweisungen bleiben als Zitat stehen. Lange Texte bleiben wie am Tisch in der Akte.
  const seiten = `\n${text}`.split(/\n## /), inhalt = seiten.filter((s, i) => !i || !s.startsWith(`${LANG}\n`)).map((s, i) => (i ? `### ${s}` : s)).join('\n\n').replace(/^([\p{L}]+): (.+)$/gmu, '**$1:** $2').replace(/^:::.*$/gm, '').replace(/^---$/gm, '');
  return { unter: [felder.unterart, felder.rolle, felder.zustand].filter(Boolean).join(', '), text: inhalt.replace(/^(\*\*[^*\n]+:\*\* .+)\n(?=\*\*[^*\n]+:\*\*)/gm, '$1\n\n').trim() };
}

// ---- Die vier Vorlagen. Jede liefert Seiten: { breit, hoch, male(g) }, dazu Hinweise ----
async function bogen(stuecke, o) {
  const B = 63, H = 88, X = (210 - 3 * B) / 2, Y = (297 - 3 * H) / 2, karten = [], hinweise = [];
  for (const { x, n, c } of stuecke) {
    if (c) {
      const k = await setzeKarte(stoffAus(x), c, { bilder: o.bilder, zeichnungen: o.zeichnungen });
      if (k.gekuerzt) hinweise.push(`„${x.name}“ ist zu lang für eine Spielkarte, der Rest fehlt. Als Handout oder Karteikarte passt es.`); else if (k.ohneBild) hinweise.push(`„${x.name}“: Für das Bild war neben dem Text kein Platz.`); else if (k.pt < 7) hinweise.push(`„${x.name}“ braucht sehr kleine Schrift (${k.pt.toLocaleString('de')} pt). Ein anderer Entwurf hat mehr Platz.`);
      const ruecken = k.hinten ?? (o.rueckseite ? await setzeRuecken(c, o.welt) : null);
      for (let i = 0; i < n; i++) karten.push({ vorn: k.vorn, hinten: ruecken, pflicht: !!k.hinten, rand: [randfarbe(c), k.hinten ? randfarbe(c) : randfarbe(c, true)] });
      continue;
    }
    const t = spielertext(x), q = o.bilder ? await bildVon(x.felder.bild) : null, innen = (B - 12) * MM;
    const kopf = t.name ? brich(el('p', {}, t.name), innen, { gr: 11.5 * PT, familie: 'lesen', fett: true, zeile: 1.15 }) : [], unter = t.unter ? brich(el('p', {}, t.unter), innen, { gr: 6.5 * PT, familie: 'sans', farbe: LEISE }) : [];
    const hk = hoehe(kopf) + hoehe(unter) + (kopf.length ? 1.5 * MM : 0);
    // Die Schrift wird nur so klein wie nötig. Passt es dann noch nicht, weicht das Bild, erst danach wird gewarnt.
    let hb = q ? 34 * MM : 0, gr = 9, zeilen, passt = false;
    for (const b of q ? [34 * MM, 22 * MM, 0] : [0]) { hb = b; for (gr = 10; gr >= 6.5; gr -= 0.25) { zeilen = satz(t.text, innen, { gr: gr * PT, familie: 'sans', zeile: 1.28 }); if (hoehe(zeilen) <= (H - 11) * MM - hk - (hb ? hb + 2 * MM : 0)) { passt = true; break; } } if (passt) break; }
    if (!passt) { hinweise.push(`„${x.name}“ ist zu lang für eine Spielkarte, der Rest fehlt. Als Handout oder Karteikarte passt es.`); const [erste] = nimm(zeilen, (H - 14) * MM - hk); zeilen = [...erste, ...brich(el('p', {}, '…'), innen, { gr: 6.5 * PT, familie: 'sans' })]; hb = 0; } else if (q && !hb) hinweise.push(`„${x.name}“: Für das Bild war neben dem Text kein Platz.`);
    const karte = (g, px, py) => { rahmen(g, px + 3 * MM, py + 3 * MM, (B - 6) * MM, (H - 6) * MM, 2.5 * MM, 0.35 * MM); let y = py + 5.5 * MM; const l = px + 6 * MM; y = setze(g, kopf, l, y); y = setze(g, unter, l, y); if (kopf.length) y += 1.5 * MM; if (hb) { y += legeBild(g, q, l, y, innen, hb, true) + 2 * MM; } setze(g, zeilen, l, y); };
    for (let i = 0; i < n; i++) karten.push({ vorn: karte, hinten: o.rueckseite ? (g, px, py) => ruecken(g, px, py, B * MM, H * MM, o.welt) : null });
  }
  if (!o.rueckseite && karten.some((k) => k.pflicht)) hinweise.push('Bei „Bild vorn, Text hinten“ kommt die Rückseite immer mit. Sonst fehlt der Text.');
  const marken = (g) => { g.strokeStyle = LEISE; g.lineWidth = 0.2 * MM; g.beginPath(); for (let i = 0; i < 4; i++) { const px = (X + i * B) * MM, py = (Y + i * H) * MM; for (const [a, b] of [[Y - 7, Y - 2], [Y + 3 * H + 2, Y + 3 * H + 7]]) { g.moveTo(px, a * MM); g.lineTo(px, b * MM); } for (const [a, b] of [[X - 7, X - 2], [X + 3 * B + 2, X + 3 * B + 7]]) { g.moveTo(a * MM, py); g.lineTo(b * MM, py); } } g.stroke(); };
  const seiten = [];
  for (let i = 0; i < karten.length; i += 9) {
    const teil = karten.slice(i, i + 9), ort = (j, hinten) => [(X + (hinten ? 2 - (j % 3) : j % 3) * B) * MM, (Y + Math.floor(j / 3) * H) * MM];
    // Farbige Karten laufen außen 1,5 mm über, dann bleibt beim Schneiden kein weißer Strich.
    const male = (hinten) => (g) => { marken(g); teil.forEach((k, j) => { if (k.rand && k[hinten ? 'hinten' : 'vorn']) { const [x, y] = ort(j, hinten); g.fillStyle = k.rand[hinten ? 1 : 0]; g.fillRect(x - 1.5 * MM, y - 1.5 * MM, (B + 3) * MM, (H + 3) * MM); } }); teil.forEach((k, j) => k[hinten ? 'hinten' : 'vorn']?.(g, ...ort(j, hinten))); };
    seiten.push({ breit: 210, hoch: 297, name: `Bogen ${i / 9 + 1}`, male: male(false) });
    // Die Rückseite ist gespiegelt: Beim Wenden über die lange Kante liegt Spalte 1 hinter Spalte 3.
    if (teil.some((k) => k.hinten)) seiten.push({ breit: 210, hoch: 297, name: `Rückseite ${i / 9 + 1}`, male: male(true) });
  }
  return { seiten, hinweise };
}
/** Rückseite: ein ruhiges Rautenmuster, rundum gleich, damit man die Karten am Rücken nicht erkennt. */
function ruecken(g, x, y, b, h, welt) {
  g.save(); g.fillStyle = '#26323b'; g.fillRect(x, y, b, h); g.beginPath(); g.rect(x + 4 * MM, y + 4 * MM, b - 8 * MM, h - 8 * MM); g.clip(); g.strokeStyle = '#8db7ce'; g.lineWidth = 0.18 * MM; g.beginPath();
  for (let i = -h; i < b + h; i += 4 * MM) { g.moveTo(x + i, y); g.lineTo(x + i + h * 0.6, y + h); g.moveTo(x + b - i, y); g.lineTo(x + b - i - h * 0.6, y + h); }
  g.stroke(); g.restore(); rahmen(g, x + 4 * MM, y + 4 * MM, b - 8 * MM, h - 8 * MM, 2 * MM, 0.5 * MM, '#e8e1d3');
  g.font = schriftart(12 * PT, true, false, 'lesen'); const w = Math.min(b - 14 * MM, g.measureText(welt).width + 6 * MM); g.fillStyle = '#26323b'; g.fillRect(x + (b - w) / 2, y + h / 2 - 4.5 * MM, w, 9 * MM); g.fillStyle = '#e8e1d3'; g.textAlign = 'center'; g.fillText(welt, x + b / 2, y + h / 2 + 1.5 * MM, w - 2 * MM); g.textAlign = 'left';
}
/** Kopffarben der Karteikarten, dieselben wie am Tisch: [Fläche, Schrift]. Alles andere ist grau. */
const KOPF = { person: ['#24506e', '#e8f3fa'], sc: ['#d9d2c0', '#23282d'], fraktion: ['#8a5a36', '#fff4e8'], plot: ['#1f6f6a', '#e9fbf8'], lore: ['#b7c48a', '#1f2610'], geschichte: ['#5f6b35', '#f7fae9'], landkarte: ['#86c4b0', '#0e2a22'], handout: ['#f3ecd9', '#2a2418'], ereignis: ['#b8a9c9', '#231a2e'], ort: ['#8db7ce', '#0d222e'], szene: ['#e9bd55', '#2b2005'], skript: ['#6a4a80', '#f5edfa'], ...Object.fromEntries(['statblock', 'schauplatz', 'gegenstand', 'loot'].map((a) => [a, ['#dc8a72', '#2c0f07']])), encounter: ['#a83e2a', '#fff0ea'] };
async function kartei(stuecke, o) {
  const B = 105, H = 148.5, R = 8, karten = [];
  for (const { x, n } of stuecke) {
    const t = leitertext(x, o.hole), innen = (B - 2 * R) * MM, [kopfgrund, kopftinte] = o.farbig ? KOPF[x.art] ?? ['#414c55', '#f0ebe0'] : [null, TINTE], familie = x.art === 'skript' ? 'lesen' : 'sans', q = o.bilder ? await bildVon(x.felder.bild) : null;
    let rest = satz(t.text || '*Noch leer*', innen, { gr: 9.5 * PT, familie, zeile: 1.28 }), nr = 0;
    const blaetter = [];
    if (hoehe(rest) > (H - 2 * R - 16) * MM) { const enger = satz(t.text, innen, { gr: 8.5 * PT, familie, zeile: 1.24 }); if (hoehe(enger) <= (H - 2 * R - 16) * MM) rest = enger; }
    while (rest.length || !nr) {
      const titel = brich(el('p', {}, x.name), innen - 8 * MM, { gr: 13 * PT, familie: 'sans', fett: true, zeile: 1.15, farbe: kopftinte }), unter = !nr && t.unter ? brich(el('p', {}, t.unter), innen, { gr: 8 * PT, familie: 'sans', farbe: kopfgrund ? kopftinte : LEISE }) : [], hk = hoehe(titel) + hoehe(unter) + 3 * MM, hb = q && !nr ? 32 * MM : 0;
      const [jetzt, spaeter] = nimm(rest, (H - 2 * R - 5) * MM - hk - hb), k = ++nr; rest = spaeter;
      blaetter.push((g, px, py, von) => { const l = px + R * MM; let y = py + R * MM; if (kopfgrund) { g.fillStyle = kopfgrund; g.fillRect(px, py, B * MM, R * MM + hoehe(titel) + hoehe(unter) + 1.2 * MM); } zeichen(g, x.art, px + (B - R) * MM - 5.5 * MM, y, 5.5 * MM, kopftinte); y = setze(g, titel, l, y); y = setze(g, unter, l, y); if (!kopfgrund) { g.fillStyle = TINTE; g.fillRect(l, y + 0.8 * MM, innen, 0.4 * MM); } y += 3 * MM; if (hb) y += legeBild(g, q, l, y, innen, hb - 2 * MM, true) + 2 * MM; setze(g, jetzt, l, y); g.font = schriftart(6.5 * PT, false, false, 'sans'); g.fillStyle = LEISE; g.fillText(`${ARTEN[x.art].name} · nur für die Spielleitung${von > 1 ? ` · ${k} von ${von}` : ''}`, l, py + (H - R + 2.5) * MM); });
    }
    for (let i = 0; i < n; i++) for (const b of blaetter) karten.push((g, px, py) => b(g, px, py, blaetter.length));
  }
  const seiten = [];
  for (let i = 0; i < karten.length; i += 4) { const teil = karten.slice(i, i + 4); seiten.push({ breit: 210, hoch: 297, name: `Bogen ${i / 4 + 1}`, male: (g) => { g.strokeStyle = LEISE; g.lineWidth = 0.15 * MM; g.setLineDash([2 * MM, 2 * MM]); g.beginPath(); g.moveTo(B * MM, 0); g.lineTo(B * MM, 297 * MM); g.moveTo(0, H * MM); g.lineTo(210 * MM, H * MM); g.stroke(); g.setLineDash([]); teil.forEach((k, j) => k(g, (j % 2) * B * MM, Math.floor(j / 2) * H * MM)); } }); }
  return { seiten, hinweise: [] };
}
const STILE = { Plakat: { gr: 19, titel: 38, mitte: true }, Brief: { gr: 13, titel: 18, schraeg: true }, Tagebuch: { gr: 12.5, titel: 17, schraeg: true } };
async function handout(stuecke, o) {
  const doppelt = o.format === 'A5 doppelt', [B, H] = FORMATE[doppelt ? 'A5' : o.format] ?? FORMATE.A4, R = Number(o.rand) || 15, blaetter = [], klein = B < 200 ? 0.85 : 1;
  for (const { x, n, c } of stuecke) {
    if (c) {
      // Der Rand bleibt weiß, der Entwurf füllt den Rest. So geht auch Fine-Art-Papier.
      const r = Number(o.srand) || 0, { seiten: s } = await setzeHandout(stoffAus(x), c, B - 2 * r, H - 2 * r, { bilder: o.bilder, zeichnungen: o.zeichnungen, titel: o.titel });
      for (let i = 0; i < n; i++) blaetter.push(...s.map((m) => (g, px, py) => m(g, px + r * MM, py + r * MM)));
      continue;
    }
    const t = spielertext(x), s = STILE[x.felder.unterart] ?? { gr: 12, titel: 22 }, innen = (B - 2 * R) * MM, basis = { familie: 'lesen', mitte: s.mitte, schraeg: s.schraeg }, q = o.bilder ? await bildVon(x.felder.bild) : null, eigene = [];
    const kopf = t.name && o.titel ? brich(el('p', {}, t.name), innen, { ...basis, gr: s.titel * klein * PT, fett: true, schraeg: false, zeile: 1.2 }) : [];
    let rest = t.text ? satz(t.text, innen, { ...basis, gr: s.gr * klein * PT, zeile: 1.5 }) : [], erste = true;
    while (erste || rest.length) {
      const hk = erste ? hoehe(kopf) + (kopf.length ? 5 * MM : 0) : 0, frei = (H - 2 * R) * MM - hk, hb = erste && q ? Math.min(frei * (rest.length ? 0.5 : 1), innen * q.height / q.width) : 0, [jetzt, spaeter] = rest.length ? nimm(rest, frei - (hb ? hb + 5 * MM : 0)) : [[], []], k = erste ? kopf : [];
      rest = spaeter; erste = false;
      eigene.push((g, px, py) => { let y = setze(g, k, px + R * MM, py + R * MM); if (k.length) y += 5 * MM; if (hb) y += legeBild(g, q, px + R * MM, y, innen, hb, false) + 5 * MM; setze(g, jetzt, px + R * MM, y); if (x.felder.unterart === 'Plakat') rahmen(g, px + (R - 6) * MM, py + (R - 6) * MM, (B - 2 * R + 12) * MM, (H - 2 * R + 12) * MM, 0, 0.8 * MM); });
    }
    for (let i = 0; i < n; i++) blaetter.push(...eigene);
  }
  const seiten = [];
  if (doppelt) for (let i = 0; i < blaetter.length; i += 2) seiten.push({ breit: 297, hoch: 210, name: `Blatt ${i / 2 + 1}`, male: (g) => { blaetter[i](g, 0, 0); blaetter[i + 1]?.(g, 148.5 * MM, 0); g.strokeStyle = LEISE; g.lineWidth = 0.2 * MM; g.beginPath(); for (const [a, b] of [[0, 6], [204, 210]]) { g.moveTo(148.5 * MM, a * MM); g.lineTo(148.5 * MM, b * MM); } g.stroke(); } });
  else blaetter.forEach((b, i) => seiten.push({ breit: B, hoch: H, name: `Seite ${i + 1}`, male: (g) => b(g, 0, 0) }));
  return { seiten, hinweise: [] };
}
async function landkarte(stuecke, o) {
  const seiten = [], hinweise = [];
  for (const { x, n } of stuecke) {
    const q = await bildVon(x.felder.bild);
    if (!q) { hinweise.push(`„${x.name}“: Das Bild ist noch nicht auf diesem Gerät.`); continue; }
    const [k, l] = FORMATE[o.format] ?? FORMATE.A3, quer = q.width > q.height, [B, H] = quer ? [l, k] : [k, l], R = Number(o.rand) || 10, b = B - 2 * R, h = H - 2 * R, f = Math.min(b / q.width, h / q.height), dichte = Math.round(25.4 / f);
    if (dichte < 130) hinweise.push(`„${x.name}“ hat auf ${o.format} nur ${dichte} Punkte je Zoll und wird weich. Ab 150 sieht es gut aus.`);
    for (let i = 0; i < n; i++) seiten.push({ breit: B, hoch: H, name: x.name, male: (g) => legeBild(g, q, (B - q.width * f) / 2 * MM, (H - q.height * f) / 2 * MM, q.width * f * MM, q.height * f * MM, false) });
  }
  return { seiten, hinweise };
}
const BAU = { bogen, kartei, handout, landkarte };
/** Nimmt die Farbe heraus, streifenweise, denn am iPad ist der Speicher knapp. */
function entfaerbe(g, b, h) {
  for (let y = 0; y < h; y += 256) { const d = g.getImageData(0, y, b, Math.min(256, h - y)), p = d.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114; g.putImageData(d, 0, y); }
}
/** Malt eine Seite. faktor 1 heißt 300 Punkte je Zoll. */
function aufLeinwand(s, faktor) {
  const c = document.createElement('canvas'), b = s.breit * MM, h = s.hoch * MM, f = Math.min(faktor, Math.sqrt(HOECHSTENS / (b * h)));
  c.width = Math.round(b * f); c.height = Math.round(h * f);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(f, f); g.textBaseline = 'alphabetic';
  s.male(g);
  if (s.grau) entfaerbe(g, c.width, c.height);
  return c;
}
/** Kurzer Fingerabdruck dessen, was auf dem Papier steht. Daran erkennt die Akte, dass sich seitdem etwas geändert hat. */
export function abdruck(x) { const t = spielertext(x), s = JSON.stringify([t.name, t.text, x.felder.bild ?? '', x.felder.unterart ?? '']); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
export const gedruckt = (x) => { const [tag, a] = (x.felder.gedruckt ?? '').split('|').map((t) => t.trim()); return tag ? { tag, geaendert: a !== abdruck(x) } : null; };

// ---- Die Ansicht ----
const lager = (k, w) => { try { if (w === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(w)); } catch { /* geht auch ohne */ } return null; };
/** f: oeffne(pfad), merke(pfade) vermerkt den Druck in den Akten. */
export function druckansicht(f) {
  const stand = { vorlage: 'bogen', stuecke: [], format: 'A5', karte: 'A3', rand: '15', srand: '5', stil: 'nachtpapier', bilder: true, zeichnungen: true, rueckseite: false, titel: true, ...lager('brewbox-druck') };
  const inhalt = el('div', { className: 'spielerexport druckansicht' }), wurzel = el('div', {}, inhalt), links = el('div', { className: 'exportliste druckwahl' }), blatt = el('div', { className: 'druckseiten' }), meldung = el('p', { className: 'frage', role: 'status' }), knoepfe = el('div', { className: 'chips exportknoepfe' });
  const suche = el('input', { type: 'search', placeholder: 'Dazu: Name tippen', 'aria-label': 'Eintrag zum Drucken suchen', autocomplete: 'off', 'data-k': 'drucksuche', oninput: () => treffer() }), ergebnis = el('div', { className: 'chips' });
  let alle = [], haende = [], matten = [], welt = '', lauf = 0, fertig = null, zuletzt = '';
  const darf = (x) => ({ bogen: () => x.art === 'gegenstand' || !!fuerSpieler(x.roh), kartei: () => true, handout: () => !!fuerSpieler(x.roh), landkarte: () => !!x.felder.bild })[stand.vorlage]();
  const da = (p) => alle.find((x) => x.pfad === p), gewaehlt = () => stand.stuecke.map((s) => ({ ...s, x: da(s.pfad) })).filter((s) => s.x);
  const dabei = () => gewaehlt().filter((s) => darf(s.x));
  // Entwürfe gelten für Spielkarten und Handouts. Jedes Stück darf vom gemeinsamen abweichen.
  const stile = () => [...ENTWUERFE, ...f.stile()], mitStil = () => ['bogen', 'handout'].includes(stand.vorlage), stilVon = (id) => stile().find((s) => s.id === id) ?? null;
  const gemeinsam = () => (stand.stil === SCHLICHT ? null : stilVon(stand.stil) ?? ENTWUERFE[0]), fuerStueck = (s) => (!mitStil() ? null : s.stil === SCHLICHT ? null : stilVon(s.stil) ?? gemeinsam());
  const werkstatt = kartenwerkstatt({ stile, liste: () => gewaehlt().map((s) => s.x).filter((x) => x.art === 'gegenstand' || !!fuerSpieler(x.roh)), welt: () => weltname(), lege: f.lege, weg: f.weg, zurueck: (id) => { if (id) stand.stil = id; sichere(); wurzel.replaceChildren(inhalt); zuletzt = ''; male(); } });
  // Farbe oder Schwarzweiß merkt sich jede Vorlage für sich. Nur Karteikarten beginnen schwarzweiß.
  const farbig = () => stand.farbe?.[stand.vorlage] ?? stand.vorlage !== 'kartei', faerbe = (c) => (farbig() ? c : inSchwarzweiss(c));
  const weltname = () => welt.charAt(0).toLocaleUpperCase('de') + welt.slice(1);
  const gestalte = () => { wurzel.replaceChildren(werkstatt.wurzel); werkstatt.oeffne(stand.stil === SCHLICHT ? null : gemeinsam().id); wurzel.parentElement?.scrollTo?.(0, 0); };
  const sichere = () => lager('brewbox-druck', stand);
  const aendere = (neu) => { Object.assign(stand, neu); sichere(); male(); };
  const dazu = (pfade) => { for (const p of pfade) if (!stand.stuecke.some((s) => s.pfad === p)) stand.stuecke.push({ pfad: p, n: 1 }); sichere(); };
  const chips = (name, feld, werte) => el('div', { className: 'chips', role: 'group', 'aria-label': name }, el('span', {}, name), ...werte.map(([w, t]) => el('button', { 'aria-pressed': String(stand[feld] === w), 'data-k': `druck:${feld}:${w}`, onclick: () => aendere({ [feld]: w }) }, t ?? w)));
  const schalter = (feld, t) => el('button', { 'aria-pressed': String(!!stand[feld]), 'data-k': `druck:${feld}`, onclick: () => aendere({ [feld]: !stand[feld] }) }, t);
  function treffer() {
    const s = suche.value.trim().toLocaleLowerCase('de');
    ergebnis.replaceChildren(...(s ? alle.filter((x) => darf(x) && x.name.toLocaleLowerCase('de').includes(s) && !stand.stuecke.some((y) => y.pfad === x.pfad)).sort((a, b) => Number(!a.name.toLocaleLowerCase('de').startsWith(s)) - Number(!b.name.toLocaleLowerCase('de').startsWith(s)) || a.name.localeCompare(b.name, 'de')).slice(0, 8).map((x) => el('button', { 'data-art': x.art, onclick: () => { dazu([x.pfad]); suche.value = ''; male(); } }, symbol(x.art), x.name)) : []));
    if (s && !ergebnis.children.length) ergebnis.append(el('span', { className: 'frage' }, stand.vorlage === 'kartei' ? 'Nichts gefunden.' : stand.vorlage === 'landkarte' ? 'Nichts mit Bild gefunden.' : 'Nichts gefunden, das einen Text „Für Spieler“ hat.'));
  }
  function maleLinks() {
    const fokus = document.activeElement?.dataset?.k, v = VORLAGEN[stand.vorlage], raus = gewaehlt().filter((s) => !darf(s.x));
    const anzahl = (s, um) => () => { const y = stand.stuecke.find((z) => z.pfad === s.pfad); y.n = Math.min(99, Math.max(1, y.n + um)); sichere(); male(); };
    links.replaceChildren(...[
      el('div', { className: 'chips', role: 'group', 'aria-label': 'Vorlage' }, ...Object.entries(VORLAGEN).map(([k, t]) => el('button', { 'aria-pressed': String(k === stand.vorlage), 'data-k': `vorlage:${k}`, onclick: () => aendere({ vorlage: k }) }, t.name))), el('p', { className: 'frage' }, v.satz),
      el('div', { className: 'chips', role: 'group', 'aria-label': 'Farbe' }, el('span', {}, 'Druck'), ...[[true, 'Farbe'], [false, 'Schwarzweiß']].map(([w, n]) => el('button', { 'aria-pressed': String(farbig() === w), 'data-k': `druck:farbe:${w ? 'an' : 'aus'}`, onclick: () => aendere({ farbe: { ...stand.farbe, [stand.vorlage]: w } }) }, n))),
      mitStil() ? el('div', { className: 'chips', role: 'group', 'aria-label': 'Entwurf' }, el('span', {}, 'Entwurf'), ...[...stile(), { id: SCHLICHT, name: 'Schlicht' }].map((s) => el('button', { 'aria-pressed': String((gemeinsam()?.id ?? SCHLICHT) === s.id), 'data-k': `druck:stil:${s.id}`, onclick: () => aendere({ stil: s.id }) }, s.name)), el('button', { 'data-k': 'gestalten', onclick: gestalte }, 'Gestalten …')) : null,
      stand.vorlage === 'handout' ? chips('Papier', 'format', [['A5'], ['A4'], ['A5 doppelt', '2 × A5 auf A4']]) : null, stand.vorlage === 'landkarte' ? chips('Papier', 'karte', [['A4'], ['A3'], ['A3+']]) : null,
      stand.vorlage === 'handout' && dabei().some(fuerStueck) ? chips('Rand', 'srand', [['0', 'Randlos'], ['5', '5 mm'], ['25', '25 mm, Fine Art']]) : null,
      stand.vorlage === 'landkarte' || (stand.vorlage === 'handout' && dabei().some((s) => !fuerStueck(s))) ? chips(stand.vorlage === 'handout' && dabei().some(fuerStueck) ? 'Schlicht' : 'Rand', 'rand', [['10', '10 mm'], ['15', '15 mm'], ['25', '25 mm, Fine Art']]) : null,
      stand.vorlage === 'landkarte' ? null : el('div', { className: 'chips' }, schalter('bilder', 'Mit Bildern'), mitStil() && stand.bilder && dabei().some(fuerStueck) ? schalter('zeichnungen', 'Zeichnung, wo ein Bild fehlt') : null, stand.vorlage === 'bogen' ? schalter('rueckseite', 'Mit Rückseiten') : null, stand.vorlage === 'handout' ? schalter('titel', 'Mit Überschrift') : null),
      suche, ergebnis,
      haende.length && stand.vorlage !== 'landkarte' ? el('select', { 'aria-label': 'Ganzen Stapel dazu', 'data-k': 'druckstapel', onchange: (ev) => { const h = haende.find((y) => y.pfad === ev.target.value); ev.target.blur(); if (h) { dazu(h.karten); male(); } } }, el('option', { value: '' }, 'Ganzen Stapel dazu …'), ...haende.map((h) => el('option', { value: h.pfad }, `${h.name} (${h.karten.length})`))) : null,
      matten.length && stand.vorlage === 'kartei' ? el('select', { 'aria-label': 'Ganze Playmat dazu', 'data-k': 'druckplaymat', onchange: (ev) => { const m = matten.find((y) => y.pfad === ev.target.value); ev.target.blur(); if (m) { dazu(m.karten); male(); } } }, el('option', { value: '' }, 'Ganze Playmat dazu, als Rückfall auf Papier …'), ...matten.map((m) => el('option', { value: m.pfad }, `${m.name} (${m.karten.length})`))) : null,
      dabei().length ? el('ul', { className: 'druckliste' }, ...dabei().map((s) => el('li', {}, el('button', { className: 'bezug', 'data-art': s.x.art, onclick: () => f.oeffne(s.pfad) }, symbol(s.x.art), el('span', {}, s.x.name)), mitStil() && dabei().length > 1 ? el('select', { className: 'stueckstil', 'aria-label': `Entwurf für ${s.x.name}`, 'data-k': `ds:${s.pfad}`, onchange: (ev) => { const y = stand.stuecke.find((q) => q.pfad === s.pfad); if (ev.target.value) y.stil = ev.target.value; else delete y.stil; sichere(); male(); } }, ...[{ id: '', name: 'wie oben' }, ...stile(), { id: SCHLICHT, name: 'Schlicht' }].map((q) => el('option', { value: q.id, selected: (s.stil === SCHLICHT || stilVon(s.stil) ? s.stil : '') === q.id }, q.name))) : null, el('div', { className: 'zaehler' }, el('button', { 'aria-label': `${s.x.name} weniger`, 'data-k': `d-:${s.pfad}`, disabled: s.n < 2, onclick: anzahl(s, -1) }, '−'), el('b', {}, String(s.n)), el('button', { 'aria-label': `${s.x.name} mehr`, 'data-k': `d+:${s.pfad}`, onclick: anzahl(s, 1) }, '+')), el('button', { className: 'leise', 'aria-label': `${s.x.name} herausnehmen`, onclick: () => { stand.stuecke = stand.stuecke.filter((z) => z.pfad !== s.pfad); sichere(); male(); } }, '✕')))) : el('p', { className: 'nichts' }, 'Noch nichts ausgewählt.'),
      raus.length ? el('p', { className: 'frage' }, `${raus.length === 1 ? `„${raus[0].x.name}“ passt` : `${raus.length} Einträge passen`} nicht zu dieser Vorlage${v.spieler && stand.vorlage !== 'landkarte' ? ', dort fehlt der Text „Für Spieler“' : ''}.`) : null,
      stand.stuecke.length ? el('button', { className: 'leise', 'data-k': 'druckleer', onclick: () => { stand.stuecke = []; sichere(); male(); } }, 'Liste leeren') : null].filter(Boolean));
    if (fokus && !links.contains(document.activeElement)) links.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
  }
  async function male() {
    maleLinks(); treffer();
    const s = dabei().map((y) => ({ ...y, c: faerbe(fuerStueck(y)) })), nr = ++lauf, kennung = JSON.stringify([stand, s.map((y) => [y.x.roh, y.c])]);
    if (kennung === zuletzt) return;
    if (!s.length) { fertig = null; zuletzt = kennung; blatt.replaceChildren(el('p', { className: 'frage' }, 'Hier erscheint die Vorschau.')); knoepfe.replaceChildren(); meldung.textContent = ''; return; }
    await Promise.all(['650 40px Literata', 'italic 400 30px Literata', '400 30px Literata', '400 30px "Source Sans 3"', '650 30px "Source Sans 3"'].map((x) => document.fonts.load(x)).concat([...new Set(s.map((y) => y.c).filter(Boolean))].map(ladeSchriften)));
    const bau = await BAU[stand.vorlage](s, { ...stand, format: stand.vorlage === 'landkarte' ? stand.karte : stand.format, welt: weltname(), hole: da, farbig: farbig() });
    if (!farbig()) for (const y of bau.seiten) y.grau = true;
    if (nr !== lauf) return; // inzwischen wurde weiter getippt
    fertig = { ...bau, stuecke: s, vorlage: stand.vorlage }; zuletzt = kennung;
    const z = bau.seiten.length, papier = bau.seiten[0] ? `${bau.seiten[0].breit} × ${bau.seiten[0].hoch} mm` : '';
    blatt.replaceChildren(...bau.hinweise.map((t) => el('p', { className: 'hinweis' }, t)), ...bau.seiten.slice(0, 12).map((y) => { const c = aufLeinwand(y, 0.36); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Vorschau ${y.name}`); return el('figure', {}, c, el('figcaption', {}, y.name)); }), ...(z > 12 ? [el('p', { className: 'frage' }, `Dazu ${z - 12} weitere Seiten im PDF.`)] : []));
    knoepfe.replaceChildren(el('button', { className: 'haupt', 'data-k': 'pdf', disabled: !z, onclick: sicherePdf }, `PDF sichern (${z} ${z === 1 ? 'Seite' : 'Seiten'})`), el('p', { className: 'frage' }, papier));
  }
  async function sicherePdf(ev) {
    const b = ev.currentTarget, was = fertig, seiten = [];
    b.disabled = true;
    try {
      for (const [i, s] of was.seiten.entries()) {
        meldung.textContent = `Seite ${i + 1} von ${was.seiten.length} …`;
        await new Promise((ok) => setTimeout(ok)); // das Programm bleibt dabei bedienbar
        const c = aufLeinwand(s, 1), blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
        if (!blob) throw new Error('Diese Seite ist für das Gerät zu groß.');
        seiten.push({ breit: s.breit, hoch: s.hoch, b: c.width, h: c.height, jpeg: new Uint8Array(await blob.arrayBuffer()) });
        c.width = c.height = 0; // gibt den Speicher sofort frei, am iPad ist er knapp
      }
      const name = was.stuecke.length === 1 ? was.stuecke[0].x.name : `${VORLAGEN[was.vorlage].name} ${new Date().toLocaleDateString('sv')}`;
      await gibDatei(alsPdf(seiten, name), name, 'pdf');
      meldung.textContent = 'Fertig. Beim Drucken „Tatsächliche Größe“ oder 100 % wählen, nicht „An Seite anpassen“.';
      if (VORLAGEN[was.vorlage].spieler && was.vorlage !== 'landkarte') await f.merke(was.stuecke.map((s) => s.x));
    } catch (x) { meldung.textContent = x?.name === 'AbortError' ? '' : x?.message || 'Das hat nicht geklappt.'; }
    b.disabled = false;
  }
  inhalt.append(el('h1', {}, 'Drucken'), el('div', { className: 'exportspalten' }, links, el('div', { className: 'druckrechts' }, knoepfe, meldung, blatt)));
  return {
    wurzel,
    zeige(eintraege, stapel, w, playmats = []) { alle = eintraege; haende = stapel; matten = playmats; welt = w; werkstatt.frisch(); if (!wurzel.contains(inhalt)) return; if (document.activeElement === suche) return treffer(); male(); },
    /** Aus einer Akte heraus: genau dieser Eintrag, in der Vorlage, die zu ihm passt. */
    waehle(x) { wurzel.replaceChildren(inhalt); stand.stuecke = [{ pfad: x.pfad, n: 1 }]; stand.vorlage = x.art === 'landkarte' ? 'landkarte' : x.art === 'handout' ? 'handout' : x.art === 'gegenstand' || (fuerSpieler(x.roh) && x.art !== 'protokoll') ? 'bogen' : fuerSpieler(x.roh) ? 'handout' : 'kartei'; sichere(); },
  };
}
