// Banner: ein Streifen aus einem Bild, überall im selben Maß (6 zu 1). Der gewählte Bereich steht als „ausschnitt: links | oben | breite“ neben dem Bild, je als Anteil von 0 bis 1.
// Das Bild selbst bleibt unverändert. Ohne Auswahl nimmt das Programm die Mitte, etwas über der Hälfte.
import { bildAdresse, bildElement, holeBild } from './bilder.js';
import { el } from './eintrag.js';
import { fenster } from './zeit.js';

export const MASS = 6;
export function ausschnittAus(text) {
  const t = (text ?? '').split('|').map((x) => Number(x.trim() || NaN));
  return t.length === 3 && t.every((x) => x >= 0 && x <= 1) && t[2] > 0 ? { x: t[0], y: t[1], b: t[2] } : null;
}
export const ausschnittText = (a) => [a.x, a.y, a.b].map((x) => x.toFixed(4).replace(/\.?0+$/, '')).join(' | ');
/** Hält den Bereich im Bild. seite: Breite durch Höhe des Bilds. */
export function passeEin(a, seite) {
  const b = Math.min(1, MASS / seite, Math.max(0.15, a.b)), h = (b * seite) / MASS;
  return { x: Math.min(1 - b, Math.max(0, a.x)), y: Math.min(1 - h, Math.max(0, a.y)), b, h };
}
const vonSelbst = (seite) => { const b = Math.min(1, MASS / seite), h = (b * seite) / MASS; return { x: (1 - b) / 2, y: (1 - h) * 0.4, b }; };

/** Der Streifen. .rollbild wandert beim Rollen, .bannerbild liegt darin auf dem gewählten Bereich. */
export function bannerBild(pfad, text) {
  const a = ausschnittAus(text), bild = bildElement(pfad, `bannerbild${a ? ' gewaehlt' : ''}`, '');
  if (a) { bild.style.width = `${100 / a.b}%`; bild.style.transform = `translate(${-a.x * 100}%, ${-a.y * 100}%)`; }
  return el('div', { className: 'bannerstreifen' }, el('div', { className: 'rollbild' }, bild));
}

/** Fenster zum Wählen: den Rahmen schieben, mit dem Regler größer und kleiner machen. tu('') heißt wieder von selbst. */
export async function waehleAusschnitt(pfad, text, tu) {
  const adresse = await bildAdresse(pfad);
  if (!adresse) return;
  const bild = el('img', { src: adresse, alt: 'Das ganze Bild', draggable: false });
  try { await bild.decode(); } catch { return; }
  const seite = bild.naturalWidth / bild.naturalHeight, rahmen = el('div', { className: 'ausschnittrahmen', tabindex: 0, role: 'group', 'aria-label': 'Gewählter Bereich. Pfeiltasten verschieben, Plus und Minus ändern die Größe.', 'data-k': 'ausschnittrahmen' }), flaeche = el('div', { className: 'ausschnittflaeche' }, bild, rahmen);
  flaeche.style.setProperty('--seite', seite);
  const groesste = Math.min(1, MASS / seite), regler = el('input', { type: 'range', min: 15, max: Math.max(16, Math.round(groesste * 100)), step: 1, 'aria-label': 'Größe des Bereichs', 'data-k': 'ausschnittgroesse' });
  let a = passeEin(ausschnittAus(text) ?? vonSelbst(seite), seite);
  const male = () => { Object.assign(rahmen.style, { left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${a.b * 100}%`, height: `${a.h * 100}%` }); regler.value = Math.round(a.b * 100); };
  const setze = (neu) => { a = passeEin({ ...a, ...neu }, seite); male(); };
  const groesse = (b) => { const n = passeEin({ ...a, b }, seite); setze({ b: n.b, x: a.x + (a.b - n.b) / 2, y: a.y + (a.h - n.h) / 2 }); }; // die Mitte bleibt, wo sie ist
  regler.addEventListener('input', () => groesse(Number(regler.value) / 100));
  flaeche.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault(); rahmen.focus({ preventScroll: true }); flaeche.setPointerCapture(e.pointerId);
    const r = flaeche.getBoundingClientRect(), bei = (ev) => [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height], [x, y] = bei(e);
    if (x < a.x || x > a.x + a.b || y < a.y || y > a.y + a.h) setze({ x: x - a.b / 2, y: y - a.h / 2 }); // daneben getippt: der Rahmen springt dorthin
    const dx = x - a.x, dy = y - a.y, bewege = (ev) => { const [mx, my] = bei(ev); setze({ x: mx - dx, y: my - dy }); };
    const ende = () => { flaeche.removeEventListener('pointermove', bewege); flaeche.removeEventListener('pointerup', ende); flaeche.removeEventListener('pointercancel', ende); };
    flaeche.addEventListener('pointermove', bewege); flaeche.addEventListener('pointerup', ende); flaeche.addEventListener('pointercancel', ende);
  });
  rahmen.addEventListener('keydown', (e) => {
    const um = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
    if (um) { e.preventDefault(); setze({ x: a.x + um[0], y: a.y + um[1] }); } else if (e.key === '+' || e.key === '-') { e.preventDefault(); groesse(a.b + (e.key === '+' ? 0.05 : -0.05)); }
  });
  male();
  const { zu } = fenster('Bereich für das Banner', el('div', { className: 'zeitinhalt ausschnittwahl' }, el('p', { className: 'frage' }, 'Schieb den Rahmen auf das, was oben zu sehen sein soll.'), flaeche, el('label', { className: 'ausschnittregler' }, 'Größe', regler),
    el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': 'ausschnittgut', onclick: () => { zu(); tu(ausschnittText(a)); } }, 'Übernehmen'), el('button', { className: 'leise', 'data-k': 'ausschnittselbst', onclick: () => { zu(); tu(''); } }, 'Automatisch'))));
  rahmen.focus({ preventScroll: true });
}

const weiche = new Map();
/** Adresse des verschwommenen Bereichs. Er wird einmal winzig gerechnet und wieder groß gezogen. So kostet die Unschärfe beim Rollen nichts, anders als ein Filter. */
export function weich(pfad, text) {
  const k = `${pfad}|${text ?? ''}`;
  if (!weiche.has(k)) {
    const fertig = (async () => {
      const b = await holeBild(pfad);
      if (!b) return null;
      const bild = new Image(); bild.src = await bildAdresse(pfad); await bild.decode();
      const W = bild.naturalWidth, H = bild.naturalHeight, a = passeEin(ausschnittAus(text) ?? vonSelbst(W / H), W / H);
      const blatt = (w, h, quelle, ...was) => { const c = el('canvas', { width: w, height: h }), s = c.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(quelle, ...was, 0, 0, w, h); return c; };
      // In Halbschritten kleiner, sonst überspringt der Browser Bildpunkte und es flimmert.
      let c = blatt(768, 432, bild, a.x * W, a.y * H, a.b * W, a.h * H);
      for (const w of [384, 192, 96, 48, 24, 48, 96, 192, 384, 768]) c = blatt(w, Math.round((w * 9) / 16), c);
      const daten = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
      return daten && URL.createObjectURL(daten);
    })().catch(() => null).then((u) => { if (!u) weiche.delete(k); return u; });
    weiche.set(k, fertig);
    if (weiche.size > 24) { const [alt, p] = weiche.entries().next().value; weiche.delete(alt); p.then((u) => u && setTimeout(() => URL.revokeObjectURL(u), 5000)); }
  }
  return weiche.get(k);
}
