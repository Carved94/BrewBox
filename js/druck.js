// Druck: Kartenbogen, Karteikarten, Handouts und Landkarten als PDF in echten Millimetern.
// Jede Seite wird auf eine Leinwand gesetzt und als Bild ins PDF gelegt. So sieht sie auf jedem Gerät gleich aus, egal was Browser und Druckertreiber mit Rändern machen.
import { ARTEN, lies, symbol, el } from './eintrag.js';
import { alsElemente } from './schreibfeld.js';
import { holeBild } from './bilder.js';
import { LANG } from './leitfragen.js';
import { fuerSpieler, gibDatei, ueberschrift } from './fuerspieler.js';
import { encounterAus, gegenstandAus, schauplatzAus, schwellen, statblockAus, angriffZeile, werteZeile, einzelneSegmente } from './regeln.js';

const MM = 300 / 25.4, PT = 300 / 72, TINTE = '#15191c', LEISE = '#59626a', HOECHSTENS = 16e6; // Safari verträgt höchstens 16 Millionen Bildpunkte
export const VORLAGEN = {
  bogen: { name: 'Spielkarten', satz: 'Neun Karten zu 63 × 88 mm auf A4, mit Schnittmarken. Nur was die Spieler wissen dürfen.', spieler: true },
  kartei: { name: 'Karteikarten', satz: 'Vier Karten in A6 auf A4, für dich am Tisch. Mit Geheimnissen!', spieler: false },
  handout: { name: 'Handout', satz: 'Briefe, Plakate, Tagebuchseiten zum Austeilen.', spieler: true },
  landkarte: { name: 'Landkarte', satz: 'Ein Bild so groß wie das Papier.', spieler: true },
};
const FORMATE = { A4: [210, 297], A5: [148, 210], A3: [297, 420], 'A3+': [329, 483] };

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

// ---- Satz: Text wird zu Zeilen, die sich auf Karten und Seiten verteilen lassen ----
const mass = document.createElement('canvas').getContext('2d');
const schriftart = (gr, fett, schraeg, familie) => `${schraeg ? 'italic ' : ''}${fett ? 650 : 400} ${gr}px ${familie === 'lesen' ? 'Literata, Georgia, serif' : '"Source Sans 3", system-ui, sans-serif'}`;
/** Ein Element in Zeilen: [{ h, vor, male(g, x, y) }]. vor: Abstand davor, entfällt am Anfang einer Karte. */
function brich(n, breit, { gr, familie, x = 0, fett = false, schraeg = false, farbe = TINTE, zeile = 1.35, vor = 0, mitte = false, marke = '' }) {
  const woerter = [], aus = [];
  (function gehe(k, f, s) { for (const m of k.childNodes) { if (m.nodeType === 3) for (const w of m.data.split(/(\s+)/)) { if (w) woerter.push({ w: /^\s+$/.test(w) ? ' ' : w, f, s }); } else if (m.tagName === 'BR') woerter.push({ um: true }); else gehe(m, f || /^(B|MARK)$/.test(m.tagName), s || m.tagName === 'I'); } })(n, fett, schraeg);
  let jetzt = [], cx = 0;
  const platz = breit - x, fertig = () => {
    while (jetzt.at(-1)?.w === ' ') cx -= jetzt.pop().b;
    const stuecke = jetzt, weg = mitte ? (platz - cx) / 2 : 0, erste = !aus.length;
    aus.push({ h: gr * zeile, vor: erste ? vor : 0, male: (g, px, py) => { g.fillStyle = farbe; if (erste && marke) { g.font = schriftart(gr, false, false, familie); g.fillText(marke, px + x - gr * 1.05, py + gr); } for (const t of stuecke) { g.font = t.font; g.fillText(t.w, px + x + weg + t.x, py + gr); } } });
    jetzt = []; cx = 0;
  };
  for (let { w, f, s, um } of woerter) {
    if (um) { fertig(); continue; }
    const font = schriftart(gr, f, s, familie);
    mass.font = font;
    let b = mass.measureText(w).width;
    if (cx + b > platz && cx > 0 && w !== ' ') fertig();
    if (w === ' ' && !cx) continue;
    while (b > platz && w.length > 1) { let i = w.length - 1; while (i > 1 && mass.measureText(w.slice(0, i)).width > platz) i--; jetzt.push({ w: w.slice(0, i), x: cx, b: platz, font }); cx = platz; fertig(); w = w.slice(i); b = mass.measureText(w).width; }
    jetzt.push({ w, x: cx, b, font }); cx += b;
  }
  if (jetzt.length || !aus.length) fertig();
  aus[0].erste = true; aus.at(-1).letzte = true;
  return aus;
}
function satz(text, breit, o) {
  const aus = [], { gr } = o, ab = gr * 0.5;
  for (const n of alsElemente(text)) {
    if (/^(UL|OL)$/.test(n.tagName)) [...n.children].forEach((li, i) => aus.push(...brich(li, breit, { ...o, mitte: false, x: gr * 1.25, vor: i ? gr * 0.12 : ab, marke: li.dataset.haken ? (li.dataset.haken === '1' ? '☑' : '☐') : n.tagName === 'OL' ? `${i + 1}.` : '•' })));
    else if (n.tagName === 'TABLE') [...n.rows].forEach((tr, i) => { const p = el('p'); [...tr.cells].forEach((z, j) => p.append(...(j ? ['  ·  '] : []), ...z.childNodes)); aus.push(...brich(p, breit, { ...o, fett: !i, vor: i ? gr * 0.1 : ab })); });
    else if (n.tagName === 'BLOCKQUOTE') aus.push(...brich(n, breit, { ...o, x: gr * 0.9, schraeg: true, vor: ab }));
    else if (n.tagName === 'H5') aus.push(...brich(n, breit, { ...o, gr: gr * 1.08, fett: true, vor: gr * 0.8 }).map((z) => ({ ...z, kopf: true })));
    else aus.push(...brich(n, breit, { ...o, vor: ab }));
  }
  return aus;
}
const hoehe = (zeilen) => zeilen.reduce((s, z, i) => s + z.h + (i ? z.vor : 0), 0);
function setze(g, zeilen, x, y) { zeilen.forEach((z, i) => { if (i) y += z.vor; z.male(g, x, y); y += z.h; }); return y; }
/** Nimmt so viele Zeilen, wie passen. Eine Zwischenüberschrift bleibt nie allein unten stehen. */
function nimm(zeilen, hoch) {
  let h = 0, i = 0;
  for (; i < zeilen.length; i++) { const z = zeilen[i].h + (i ? zeilen[i].vor : 0); if (h + z > hoch) break; h += z; }
  if (i < zeilen.length && i > 3) {
    // Keine einzelne Zeile bleibt allein: weder die erste eines Absatzes unten noch die letzte oben.
    if (zeilen[i].letzte && !zeilen[i].erste && !zeilen[i - 1].erste) i--;
    if (zeilen[i - 1].erste && !zeilen[i - 1].letzte) i--;
  }
  if (i < zeilen.length) while (i > 1 && zeilen[i - 1].kopf) i--;
  return [zeilen.slice(0, Math.max(1, i)), zeilen.slice(Math.max(1, i))];
}
async function bildVon(pfad) { const b = pfad ? await holeBild(pfad).catch(() => null) : null; return b ? createImageBitmap(b.daten) : null; }
/** fuellen: Bild deckt das Feld und wird beschnitten. Sonst ist es ganz zu sehen. Liefert die benutzte Höhe. */
function legeBild(g, q, x, y, b, h, fuellen) {
  const f = (fuellen ? Math.max : Math.min)(b / q.width, h / q.height), [w, hh] = [q.width * f, q.height * f];
  g.save(); g.beginPath(); g.rect(x, y, b, fuellen ? h : hh); g.clip(); g.drawImage(q, x + (b - w) / 2, fuellen ? y + (h - hh) / 3 : y, w, hh); g.restore();
  return fuellen ? h : hh;
}
const rahmen = (g, x, y, b, h, r, dick, farbe = TINTE) => { g.strokeStyle = farbe; g.lineWidth = dick; g.beginPath(); g.roundRect(x, y, b, h, r); g.stroke(); };
function zeichen(g, art, x, y, gr) { g.save(); g.translate(x, y); g.scale(gr / 24, gr / 24); g.strokeStyle = TINTE; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ARTEN[art].bild)); g.restore(); }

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
  for (const { x, n } of stuecke) {
    const t = spielertext(x), q = o.bilder ? await bildVon(x.felder.bild) : null, innen = (B - 12) * MM;
    const kopf = t.name ? brich(el('p', {}, t.name), innen, { gr: 11.5 * PT, familie: 'lesen', fett: true, zeile: 1.15 }) : [], unter = t.unter ? brich(el('p', {}, t.unter), innen, { gr: 6.5 * PT, familie: 'sans', farbe: LEISE }) : [];
    const hk = hoehe(kopf) + hoehe(unter) + (kopf.length ? 1.5 * MM : 0);
    // Die Schrift wird nur so klein wie nötig. Passt es dann noch nicht, weicht das Bild, erst danach wird gewarnt.
    let hb = q ? 34 * MM : 0, gr = 9, zeilen, passt = false;
    for (const b of q ? [34 * MM, 22 * MM, 0] : [0]) { hb = b; for (gr = 10; gr >= 6.5; gr -= 0.25) { zeilen = satz(t.text, innen, { gr: gr * PT, familie: 'sans', zeile: 1.28 }); if (hoehe(zeilen) <= (H - 11) * MM - hk - (hb ? hb + 2 * MM : 0)) { passt = true; break; } } if (passt) break; }
    if (!passt) { hinweise.push(`„${x.name}“ ist zu lang für eine Spielkarte, der Rest fehlt. Als Handout oder Karteikarte passt es.`); const [erste] = nimm(zeilen, (H - 14) * MM - hk); zeilen = [...erste, ...brich(el('p', {}, '…'), innen, { gr: 6.5 * PT, familie: 'sans' })]; hb = 0; } else if (q && !hb) hinweise.push(`„${x.name}“: Für das Bild war neben dem Text kein Platz.`);
    const karte = (g, px, py) => { rahmen(g, px + 3 * MM, py + 3 * MM, (B - 6) * MM, (H - 6) * MM, 2.5 * MM, 0.35 * MM); let y = py + 5.5 * MM; const l = px + 6 * MM; y = setze(g, kopf, l, y); y = setze(g, unter, l, y); if (kopf.length) y += 1.5 * MM; if (hb) { y += legeBild(g, q, l, y, innen, hb, true) + 2 * MM; } setze(g, zeilen, l, y); };
    for (let i = 0; i < n; i++) karten.push(karte);
  }
  const marken = (g) => { g.strokeStyle = LEISE; g.lineWidth = 0.2 * MM; g.beginPath(); for (let i = 0; i < 4; i++) { const px = (X + i * B) * MM, py = (Y + i * H) * MM; for (const [a, b] of [[Y - 7, Y - 2], [Y + 3 * H + 2, Y + 3 * H + 7]]) { g.moveTo(px, a * MM); g.lineTo(px, b * MM); } for (const [a, b] of [[X - 7, X - 2], [X + 3 * B + 2, X + 3 * B + 7]]) { g.moveTo(a * MM, py); g.lineTo(b * MM, py); } } g.stroke(); };
  const seiten = [];
  for (let i = 0; i < karten.length; i += 9) {
    const teil = karten.slice(i, i + 9);
    seiten.push({ breit: 210, hoch: 297, name: `Bogen ${i / 9 + 1}`, male: (g) => { marken(g); teil.forEach((k, j) => k(g, (X + (j % 3) * B) * MM, (Y + Math.floor(j / 3) * H) * MM)); } });
    // Die Rückseite ist gespiegelt: Beim Wenden über die lange Kante liegt Spalte 1 hinter Spalte 3.
    if (o.rueckseite) seiten.push({ breit: 210, hoch: 297, name: `Rückseite ${i / 9 + 1}`, male: (g) => teil.forEach((_, j) => ruecken(g, (X + (2 - (j % 3)) * B) * MM, (Y + Math.floor(j / 3) * H) * MM, B * MM, H * MM, o.welt)) });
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
async function kartei(stuecke, o) {
  const B = 105, H = 148.5, R = 8, karten = [];
  for (const { x, n } of stuecke) {
    const t = leitertext(x, o.hole), innen = (B - 2 * R) * MM, familie = x.art === 'skript' ? 'lesen' : 'sans', q = o.bilder ? await bildVon(x.felder.bild) : null;
    let rest = satz(t.text || '*Noch leer*', innen, { gr: 9.5 * PT, familie, zeile: 1.28 }), nr = 0;
    const blaetter = [];
    if (hoehe(rest) > (H - 2 * R - 16) * MM) { const enger = satz(t.text, innen, { gr: 8.5 * PT, familie, zeile: 1.24 }); if (hoehe(enger) <= (H - 2 * R - 16) * MM) rest = enger; }
    while (rest.length || !nr) {
      const titel = brich(el('p', {}, x.name), innen - 8 * MM, { gr: 13 * PT, familie: 'sans', fett: true, zeile: 1.15 }), unter = !nr && t.unter ? brich(el('p', {}, t.unter), innen, { gr: 8 * PT, familie: 'sans', farbe: LEISE }) : [], hk = hoehe(titel) + hoehe(unter) + 3 * MM, hb = q && !nr ? 32 * MM : 0;
      const [jetzt, spaeter] = nimm(rest, (H - 2 * R - 5) * MM - hk - hb), k = ++nr; rest = spaeter;
      blaetter.push((g, px, py, von) => { const l = px + R * MM; let y = py + R * MM; zeichen(g, x.art, px + (B - R) * MM - 5.5 * MM, y, 5.5 * MM); y = setze(g, titel, l, y); y = setze(g, unter, l, y); g.fillStyle = TINTE; g.fillRect(l, y + 0.8 * MM, innen, 0.4 * MM); y += 3 * MM; if (hb) y += legeBild(g, q, l, y, innen, hb - 2 * MM, true) + 2 * MM; setze(g, jetzt, l, y); g.font = schriftart(6.5 * PT, false, false, 'sans'); g.fillStyle = LEISE; g.fillText(`${ARTEN[x.art].name} · nur für die Spielleitung${von > 1 ? ` · ${k} von ${von}` : ''}`, l, py + (H - R + 2.5) * MM); });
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
  for (const { x, n } of stuecke) {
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
/** Malt eine Seite. faktor 1 heißt 300 Punkte je Zoll. */
function aufLeinwand(s, faktor) {
  const c = document.createElement('canvas'), b = s.breit * MM, h = s.hoch * MM, f = Math.min(faktor, Math.sqrt(HOECHSTENS / (b * h)));
  c.width = Math.round(b * f); c.height = Math.round(h * f);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(f, f); g.textBaseline = 'alphabetic';
  s.male(g);
  return c;
}
/** Kurzer Fingerabdruck dessen, was auf dem Papier steht. Daran erkennt die Akte, dass sich seitdem etwas geändert hat. */
export function abdruck(x) { const t = spielertext(x), s = JSON.stringify([t.name, t.text, x.felder.bild ?? '', x.felder.unterart ?? '']); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
export const gedruckt = (x) => { const [tag, a] = (x.felder.gedruckt ?? '').split('|').map((t) => t.trim()); return tag ? { tag, geaendert: a !== abdruck(x) } : null; };

// ---- Die Ansicht ----
const lager = (k, w) => { try { if (w === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(w)); } catch { /* geht auch ohne */ } return null; };
/** f: oeffne(pfad), merke(pfade) vermerkt den Druck in den Akten. */
export function druckansicht(f) {
  const stand = { vorlage: 'bogen', stuecke: [], format: 'A5', karte: 'A3', rand: '15', bilder: true, rueckseite: false, titel: true, ...lager('brewbox-druck') };
  const wurzel = el('div', { className: 'spielerexport druckansicht' }), links = el('div', { className: 'exportliste druckwahl' }), blatt = el('div', { className: 'druckseiten' }), meldung = el('p', { className: 'frage', role: 'status' }), knoepfe = el('div', { className: 'chips exportknoepfe' });
  const suche = el('input', { type: 'search', placeholder: 'Dazu: Name tippen', 'aria-label': 'Eintrag zum Drucken suchen', autocomplete: 'off', 'data-k': 'drucksuche', oninput: () => treffer() }), ergebnis = el('div', { className: 'chips' });
  let alle = [], haende = [], welt = '', lauf = 0, fertig = null, zuletzt = '';
  const darf = (x) => ({ bogen: () => x.art === 'gegenstand' || !!fuerSpieler(x.roh), kartei: () => true, handout: () => !!fuerSpieler(x.roh), landkarte: () => !!x.felder.bild })[stand.vorlage]();
  const da = (p) => alle.find((x) => x.pfad === p), gewaehlt = () => stand.stuecke.map((s) => ({ ...s, x: da(s.pfad) })).filter((s) => s.x);
  const dabei = () => gewaehlt().filter((s) => darf(s.x));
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
      stand.vorlage === 'handout' ? chips('Papier', 'format', [['A5'], ['A4'], ['A5 doppelt', '2 × A5 auf A4']]) : null, stand.vorlage === 'landkarte' ? chips('Papier', 'karte', [['A4'], ['A3'], ['A3+']]) : null,
      ['handout', 'landkarte'].includes(stand.vorlage) ? chips('Rand', 'rand', [['10', '10 mm'], ['15', '15 mm'], ['25', '25 mm, Fine Art']]) : null,
      stand.vorlage === 'landkarte' ? null : el('div', { className: 'chips' }, schalter('bilder', 'Mit Bildern'), stand.vorlage === 'bogen' ? schalter('rueckseite', 'Mit Rückseiten') : null, stand.vorlage === 'handout' ? schalter('titel', 'Mit Überschrift') : null),
      suche, ergebnis,
      haende.length && stand.vorlage !== 'landkarte' ? el('select', { 'aria-label': 'Ganzen Stapel dazu', 'data-k': 'druckstapel', onchange: (ev) => { const h = haende.find((y) => y.pfad === ev.target.value); ev.target.blur(); if (h) { dazu(h.karten); male(); } } }, el('option', { value: '' }, 'Ganzen Stapel dazu …'), ...haende.map((h) => el('option', { value: h.pfad }, `${h.name} (${h.karten.length})`))) : null,
      dabei().length ? el('ul', { className: 'druckliste' }, ...dabei().map((s) => el('li', {}, el('button', { className: 'bezug', 'data-art': s.x.art, onclick: () => f.oeffne(s.pfad) }, symbol(s.x.art), el('span', {}, s.x.name)), el('div', { className: 'zaehler' }, el('button', { 'aria-label': `${s.x.name} weniger`, 'data-k': `d-:${s.pfad}`, disabled: s.n < 2, onclick: anzahl(s, -1) }, '−'), el('b', {}, String(s.n)), el('button', { 'aria-label': `${s.x.name} mehr`, 'data-k': `d+:${s.pfad}`, onclick: anzahl(s, 1) }, '+')), el('button', { className: 'leise', 'aria-label': `${s.x.name} herausnehmen`, onclick: () => { stand.stuecke = stand.stuecke.filter((z) => z.pfad !== s.pfad); sichere(); male(); } }, '✕')))) : el('p', { className: 'nichts' }, 'Noch nichts ausgewählt.'),
      raus.length ? el('p', { className: 'frage' }, `${raus.length === 1 ? `„${raus[0].x.name}“ passt` : `${raus.length} Einträge passen`} nicht zu dieser Vorlage${v.spieler && stand.vorlage !== 'landkarte' ? ', dort fehlt der Text „Für Spieler“' : ''}.`) : null,
      stand.stuecke.length ? el('button', { className: 'leise', 'data-k': 'druckleer', onclick: () => { stand.stuecke = []; sichere(); male(); } }, 'Liste leeren') : null].filter(Boolean));
    if (fokus && !links.contains(document.activeElement)) links.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
  }
  async function male() {
    maleLinks(); treffer();
    const s = dabei(), nr = ++lauf, kennung = JSON.stringify([stand, s.map((y) => y.x.roh)]);
    if (kennung === zuletzt) return;
    if (!s.length) { fertig = null; zuletzt = kennung; blatt.replaceChildren(el('p', { className: 'frage' }, 'Hier erscheint die Vorschau.')); knoepfe.replaceChildren(); meldung.textContent = ''; return; }
    await Promise.all(['650 40px Literata', 'italic 400 30px Literata', '400 30px Literata', '400 30px "Source Sans 3"', '650 30px "Source Sans 3"'].map((x) => document.fonts.load(x)));
    const bau = await BAU[stand.vorlage](s, { ...stand, format: stand.vorlage === 'landkarte' ? stand.karte : stand.format, welt: welt.charAt(0).toLocaleUpperCase('de') + welt.slice(1), hole: da });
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
  wurzel.append(el('h1', {}, 'Drucken'), el('div', { className: 'exportspalten' }, links, el('div', { className: 'druckrechts' }, knoepfe, meldung, blatt)));
  return {
    wurzel,
    zeige(eintraege, stapel, w) { alle = eintraege; haende = stapel; welt = w; if (document.activeElement === suche) return treffer(); male(); },
    /** Aus einer Akte heraus: genau dieser Eintrag, in der Vorlage, die zu ihm passt. */
    waehle(x) { stand.stuecke = [{ pfad: x.pfad, n: 1 }]; stand.vorlage = x.art === 'landkarte' ? 'landkarte' : x.art === 'handout' ? 'handout' : x.art === 'gegenstand' || (fuerSpieler(x.roh) && x.art !== 'protokoll') ? 'bogen' : fuerSpieler(x.roh) ? 'handout' : 'kartei'; sichere(); },
  };
}
