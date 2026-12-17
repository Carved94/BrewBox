// Satz für den Druck: Text wird zu Zeilen, Zeilen kommen auf eine Leinwand. Maße in Pixeln bei 300 Punkten je Zoll.
import { ARTEN, el } from './eintrag.js';
import { alsElemente } from './schreibfeld.js';
import { holeBild } from './bilder.js';

export const MM = 300 / 25.4, PT = 300 / 72, TINTE = '#15191c', LEISE = '#59626a';

// ---- Satz: Text wird zu Zeilen, die sich auf Karten und Seiten verteilen lassen ----
const mass = document.createElement('canvas').getContext('2d');
/** Kennung: [Familie, Gewicht für fett, Verstärkung]. Die Entwürfe für Karten tragen hier ihre Schriften ein. */
export const FAMILIEN = { lesen: ['Literata, Georgia, serif', 650], sans: ['"Source Sans 3", system-ui, sans-serif', 650] };
export const schriftart = (gr, fett, schraeg, familie) => `${schraeg ? 'italic ' : ''}${fett ? FAMILIEN[familie][1] : 400} ${gr}px ${FAMILIEN[familie][0]}`;
/** Ein Element in Zeilen: [{ h, vor, male(g, x, y) }]. vor: Abstand davor, entfällt am Anfang einer Karte.
 *  form(y, h) liefert [Einzug, Breite] für die Zeile auf Höhe y. So läuft Text um ein Bild oder eine Initiale. oben: Höhe, auf der das Element beginnt. */
export function brich(n, breit, { gr, familie, x = 0, fett = false, schraeg = false, farbe = TINTE, zeile = 1.35, vor = 0, mitte = false, marke = '', form = null, oben = 0 }) {
  const woerter = [], aus = [];
  (function gehe(k, f, s) { for (const m of k.childNodes) { if (m.nodeType === 3) for (const w of m.data.split(/(\s+)/)) { if (w) woerter.push({ w: /^\s+$/.test(w) ? ' ' : w, f, s }); } else if (m.tagName === 'BR') woerter.push({ um: true }); else gehe(m, f || /^(B|MARK)$/.test(m.tagName), s || m.tagName === 'I'); } })(n, fett, schraeg);
  let jetzt = [], cx = 0, rein = 0, platz = breit - x;
  const richte = () => { if (form) { const [e, b] = form(oben + aus.length * gr * zeile, gr * zeile); rein = e; platz = b - x; } };
  richte();
  const fertig = () => {
    while (jetzt.at(-1)?.w === ' ') cx -= jetzt.pop().b;
    const stuecke = jetzt, weg = rein + (mitte ? (platz - cx) / 2 : 0), erste = !aus.length;
    aus.push({ h: gr * zeile, vor: erste ? vor : 0, male: (g, px, py) => { g.fillStyle = farbe; if (erste && marke) { g.font = schriftart(gr, false, false, familie); g.fillText(marke, px + x - gr * 1.05, py + gr); } const kraft = FAMILIEN[familie][2]; if (kraft) { g.strokeStyle = farbe; g.lineWidth = gr * kraft; g.lineJoin = 'round'; } for (const t of stuecke) { g.font = t.font; g.fillText(t.w, px + x + weg + t.x, py + gr); if (kraft) g.strokeText(t.w, px + x + weg + t.x, py + gr); } } });
    jetzt = []; cx = 0; richte();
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
/** Wie brich, aber die Zeilen werden ähnlich lang. So bleibt in Überschriften und mittigem Text kein Wort allein. */
export function ausgeglichen(n, breit, o) {
  let z = brich(n, breit, o);
  if (z.length < 2 || z.length > 9) return z;
  mass.font = schriftart(o.gr, true, !!o.schraeg, o.familie);
  let unten = Math.max(breit * 0.4, ...n.textContent.split(/\s+/).map((w) => mass.measureText(w).width * 1.05)), oben = breit; const zeilen = z.length;
  for (let i = 0; i < 6 && unten < oben; i++) { const b = (unten + oben) / 2, neu = brich(n, breit, { ...o, form: () => [o.mitte ? (breit - b) / 2 : 0, b] }); if (neu.length <= zeilen) { z = neu; oben = b; } else unten = b; }
  return z;
}
export function satz(text, breit, o) {
  const aus = [], { gr } = o, ab = gr * 0.5;
  for (const n of alsElemente(text)) {
    if (o.form) o = { ...o, oben: hoehe(aus) + (aus.length ? ab : 0) };
    if (/^(UL|OL)$/.test(n.tagName)) [...n.children].forEach((li, i) => aus.push(...brich(li, breit, { ...o, oben: o.form ? hoehe(aus) : 0, mitte: false, x: gr * 1.25, vor: i ? gr * 0.12 : ab, marke: li.dataset.haken ? (li.dataset.haken === '1' ? '☑' : '☐') : n.tagName === 'OL' ? `${i + 1}.` : '•' })));
    else if (n.tagName === 'TABLE') [...n.rows].forEach((tr, i) => { const p = el('p'); [...tr.cells].forEach((z, j) => p.append(...(j ? ['  ·  '] : []), ...z.childNodes)); aus.push(...brich(p, breit, { ...o, fett: !i, vor: i ? gr * 0.1 : ab })); });
    else if (n.tagName === 'BLOCKQUOTE') aus.push(...brich(n, breit, { ...o, x: gr * 0.9, schraeg: true, vor: ab }));
    else if (n.tagName === 'H5') aus.push(...brich(n, breit, { ...o, gr: gr * 1.08, fett: true, vor: gr * 0.8 }).map((z) => ({ ...z, kopf: true })));
    else aus.push(...(o.ausgleich ? ausgeglichen : brich)(n, breit, { ...o, vor: ab }));
  }
  return aus;
}
export const hoehe = (zeilen) => zeilen.reduce((s, z, i) => s + z.h + (i ? z.vor : 0), 0);
export function setze(g, zeilen, x, y) { zeilen.forEach((z, i) => { if (i) y += z.vor; z.male(g, x, y); y += z.h; }); return y; }
/** Nimmt so viele Zeilen, wie passen. Eine Zwischenüberschrift bleibt nie allein unten stehen. */
export function nimm(zeilen, hoch) {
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
export async function bildVon(pfad) { const b = pfad ? await holeBild(pfad).catch(() => null) : null; return b ? createImageBitmap(b.daten) : null; }
/** fuellen: Bild deckt das Feld und wird beschnitten. Sonst ist es ganz zu sehen. Liefert die benutzte Höhe. */
export function legeBild(g, q, x, y, b, h, fuellen) {
  const f = (fuellen ? Math.max : Math.min)(b / q.width, h / q.height), [w, hh] = [q.width * f, q.height * f];
  g.save(); g.beginPath(); g.rect(x, y, b, fuellen ? h : hh); g.clip(); g.drawImage(q, x + (b - w) / 2, fuellen ? y + (h - hh) / 3 : y, w, hh); g.restore();
  return fuellen ? h : hh;
}
export const rahmen = (g, x, y, b, h, r, dick, farbe = TINTE) => { g.strokeStyle = farbe; g.lineWidth = dick; g.beginPath(); g.roundRect(x, y, b, h, r); g.stroke(); };
export function zeichen(g, art, x, y, gr, farbe = TINTE) { g.save(); g.translate(x, y); g.scale(gr / 24, gr / 24); g.strokeStyle = farbe; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ARTEN[art].bild)); g.restore(); }
