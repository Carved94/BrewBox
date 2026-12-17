// Malt die einfachen SVG-Teile aus kartenbilder.js direkt auf eine Leinwand.
// Der Weg über ein Bild wäre kürzer, geht aber nicht in jedem WebKit. Auf dem iPad darf kein Rahmen fehlen.
const ERBE = { fill: '#000000', stroke: 'none', 'stroke-width': '1', opacity: '1', 'fill-opacity': '1', 'stroke-opacity': '1', 'stroke-linejoin': 'miter', 'fill-rule': 'nonzero' };
const zahl = (n, k) => Number.parseFloat(n.getAttribute(k) ?? 0) || 0;
function form(n) {
  const p = new Path2D();
  if (n.tagName === 'path') return new Path2D(n.getAttribute('d'));
  if (n.tagName === 'circle') p.arc(zahl(n, 'cx'), zahl(n, 'cy'), zahl(n, 'r'), 0, 7);
  else if (n.tagName === 'ellipse') p.ellipse(zahl(n, 'cx'), zahl(n, 'cy'), zahl(n, 'rx'), zahl(n, 'ry'), 0, 0, 7);
  else if (n.tagName === 'rect') { const m = [zahl(n, 'x'), zahl(n, 'y'), zahl(n, 'width'), zahl(n, 'height')]; if (zahl(n, 'rx')) p.roundRect(...m, zahl(n, 'rx')); else p.rect(...m); } else return null;
  return p;
}
function drehe(g, t) { const m = t?.match(/^rotate\(([^)]+)\)$/); if (!m) return; const [w, x = 0, y = 0] = m[1].split(/[ ,]+/).map(Number); g.translate(x, y); g.rotate(w * Math.PI / 180); g.translate(-x, -y); }
/** faktor: Bildpunkte je Einheit der Zeichnung. */
export function maleSvg(g, teile, faktor) {
  const wurzel = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${teile}</svg>`, 'image/svg+xml').documentElement, da = new Map([...wurzel.querySelectorAll('[id]')].map((n) => [n.id, n])), kacheln = new Map();
  const ziel = (t) => da.get(t?.match(/#([\w-]+)/)?.[1]);
  function kachel(n) {
    if (!kacheln.has(n)) {
      const s = Math.max(1, Math.ceil(faktor)), c = document.createElement('canvas'); c.width = zahl(n, 'width') * s; c.height = zahl(n, 'height') * s;
      const k = c.getContext('2d'); k.scale(s, s); for (const m of n.children) male(k, m, ERBE);
      const muster = g.createPattern(c, 'repeat'), w = Number(n.getAttribute('patternTransform')?.match(/rotate\((-?[\d.]+)\)/)?.[1] ?? 0); muster.setTransform(new DOMMatrix().rotate(w).scale(1 / s)); kacheln.set(n, muster);
    }
    return kacheln.get(n);
  }
  function male(k, n, erbe) {
    if (['defs', 'clipPath', 'pattern'].includes(n.tagName)) return;
    const s = { ...erbe, opacity: '1' }; for (const a of Object.keys(ERBE)) if (n.hasAttribute(a)) s[a] = n.getAttribute(a);
    k.save(); k.globalAlpha *= Number(s.opacity); drehe(k, n.getAttribute('transform'));
    const schnitt = ziel(n.getAttribute('clip-path')); if (schnitt) k.clip(form(schnitt.firstElementChild));
    if (n.tagName === 'g') for (const m of n.children) male(k, m, s);
    else if (n.tagName === 'use') male(k, ziel(n.getAttribute('href')), s);
    else {
      const p = form(n), alpha = k.globalAlpha;
      if (p && s.fill !== 'none') { k.fillStyle = s.fill.startsWith('url') ? kachel(ziel(s.fill)) : s.fill; k.globalAlpha = alpha * Number(s['fill-opacity']); k.fill(p, s['fill-rule']); }
      if (p && s.stroke !== 'none') { k.strokeStyle = s.stroke; k.lineWidth = Number(s['stroke-width']); k.lineJoin = s['stroke-linejoin']; k.globalAlpha = alpha * Number(s['stroke-opacity']); k.stroke(p); }
    }
    k.restore();
  }
  g.save(); g.scale(faktor, faktor); for (const n of wurzel.children) male(g, n, ERBE); g.restore();
}
