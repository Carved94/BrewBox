// Das Beziehungsnetz. Es wird nie gezeichnet, es entsteht aus den Akten: Punkte sind Einträge, Linien ihre Verbindungen.
// Drei Blicke auf dieselben Daten: Überblick (Gruppen als Punkte mit Zahl), Gruppen (alle Punkte) und „Rund um“ (einer in der Mitte).
// Eigene Netze sind Dateien (art: netz) mit einer Liste von Einträgen: eine Auswahl, keine Kopie.
import { ARTEN, symbol, el } from './eintrag.js';
import { BEZIEHUNG } from './akte.js';
import { zoomen } from './zoomen.js';
import { alsElemente } from './schreibfeld.js';
import { bildElement } from './bilder.js';

const NS = 'http://www.w3.org/2000/svg';
const sv = (name, eig = {}, ...kinder) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(eig)) if (v != null) { if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
  n.append(...kinder.filter((x) => x != null));
  return n;
};
const R = 17, OHNE = '·ohne';
/** Diese beiden stehen nicht als Verbindung in den Akten, sie ergeben sich: aus Ort und Fraktion und aus Namen im Text eines Plots. */
const ABGELEITET = { gehoert: 'Gehört zu', erwaehnt: 'Im Text erwähnt' };
const LINIEN = { ...BEZIEHUNG, eigene: 'Eigene', ...ABGELEITET };
const TYPEN = [['person', 'Personen'], ['sc', 'Die Gruppe'], ['fraktion', 'Fraktionen'], ['ort', 'Orte'], ['plot', 'Plots']];
const sorte = (art) => (art in LINIEN ? art : 'eigene');
const kurz = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Verteilt Punkte: Gruppen halten zusammen und überlappen nicht, Verbundenes rückt zueinander. Gleiche Daten ergeben immer dasselbe Bild. */
export function verteile(punkte, linien, fest = new Map()) {
  const gruppen = new Map();
  for (const p of punkte) gruppen.set(p.gruppe, [...(gruppen.get(p.gruppe) ?? []), p]);
  const gs = [...gruppen].map(([id, m], i) => { const w = i * 2.4, r = 150 * Math.sqrt(i); return { id, m, r: 46 + 40 * Math.sqrt(m.length), x: Math.cos(w) * r * 1.5, y: Math.sin(w) * r }; });
  for (const g of gs) g.m.forEach((p, i) => { const w = i * 2.4, r = 60 * Math.sqrt(i); const f = fest.get(p.id); p.fest = !!f; p.x = f ? f[0] : g.x + Math.cos(w) * r; p.y = f ? f[1] : g.y + Math.sin(w) * r; });
  const nach = new Map(punkte.map((p) => [p.id, p])), paare = linien.map((l) => [nach.get(l.von), nach.get(l.nach)]).filter(([a, b]) => a && b && a !== b);
  const schiebe = (p, dx, dy) => { if (!p.fest) { p.x += dx; p.y += dy; } };
  for (let t = 0; t < 320; t++) {
    const k = 1 - t / 340;
    for (const [a, b] of paare) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, w = ((d - 120) / d) * (a.gruppe === b.gruppe ? 0.06 : 0.012) * k; schiebe(a, dx * w, dy * w); schiebe(b, -dx * w, -dy * w); }
    for (let i = 0; i < punkte.length; i++) for (let j = i + 1; j < punkte.length; j++) {
      const a = punkte[i], b = punkte[j]; let dx = b.x - a.x, dy = b.y - a.y; const breit = 0.62; // Namen stehen darunter und brauchen Breite
      dx *= breit; const d = Math.hypot(dx, dy) || 0.1;
      if (d < 82) { const w = ((82 - d) / d) * 0.5; schiebe(a, (-dx * w) / breit, -dy * w); schiebe(b, (dx * w) / breit, dy * w); }
    }
    for (const g of gs) {
      g.x = g.m.reduce((s, p) => s + p.x, 0) / g.m.length; g.y = g.m.reduce((s, p) => s + p.y, 0) / g.m.length;
      for (const p of g.m) schiebe(p, (g.x - p.x) * 0.05 * k, (g.y - p.y) * 0.07 * k);
      g.r = Math.max(g.m[0].art === 'gruppe' ? 92 : 60, ...g.m.map((p) => Math.hypot(p.x - g.x, p.y - g.y) + 52));
    }
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
      const a = gs[i], b = gs[j], dx = b.x - a.x || 1, dy = b.y - a.y || 1, d = Math.hypot(dx, dy), soll = a.r + b.r + 34;
      if (d < soll) { const w = ((soll - d) / d) * 0.5; for (const p of a.m) schiebe(p, -dx * w, -dy * w); for (const p of b.m) schiebe(p, dx * w, dy * w); a.x -= dx * w; a.y -= dy * w; b.x += dx * w; b.y += dy * w; }
      else schiebe_(a, b, 0.004 * k);
    }
  }
  function schiebe_(a, b, w) { const dx = (b.x - a.x) * w, dy = (b.y - a.y) * w * 3; for (const p of a.m) schiebe(p, dx, dy); for (const p of b.m) schiebe(p, -dx, -dy); }
  return gs;
}

/** Einer steht in der Mitte, seine Verbindungen im Kreis darum, deren Verbindungen im zweiten Kreis nahe bei ihrem Anlass. */
export function verteileKreis(punkte, linien, mitte, artVon) {
  const da = new Map(punkte.map((p) => [p.id, p])), nachbarn = (id) => linien.flatMap((l) => (l.von === id ? [[l.nach, l]] : l.nach === id ? [[l.von, l]] : [])).filter(([n]) => da.has(n) && n !== id);
  const m = da.get(mitte), ring = new Map([[mitte, 0]]), erste = [], zweite = [], reihe = Object.keys(LINIEN);
  for (const [n, l] of nachbarn(mitte)) if (!ring.has(n)) { ring.set(n, 1); erste.push({ p: da.get(n), rang: reihe.indexOf(sorte(l.art)) }); }
  erste.sort((a, b) => artVon(a.p) - artVon(b.p) || a.rang - b.rang || a.p.name.localeCompare(b.p.name, 'de'));
  for (const { p } of erste) for (const [n] of nachbarn(p.id)) if (!ring.has(n)) { ring.set(n, 2); zweite.push({ p: da.get(n), von: p }); }
  const r1 = Math.max(210, (erste.length * 112) / (2 * Math.PI)), r2 = Math.max(r1 + 170, (zweite.length * 108) / (2 * Math.PI));
  Object.assign(m, { x: 0, y: 0, ring: 0 });
  erste.forEach(({ p }, i) => { const w = -Math.PI / 2 + (i / erste.length) * 2 * Math.PI; Object.assign(p, { w, x: Math.cos(w) * r1 * 1.25, y: Math.sin(w) * r1, ring: 1 }); });
  // Im zweiten Kreis zieht jeden Punkt der Mittelwert seiner Nachbarn an, danach wird gleichmäßig verteilt.
  for (const z of zweite) { const ws = nachbarn(z.p.id).map(([n]) => da.get(n)).filter((q) => q.ring === 1); z.w = Math.atan2(ws.reduce((s, q) => s + Math.sin(q.w), 0), ws.reduce((s, q) => s + Math.cos(q.w), 0)); }
  zweite.sort((a, b) => a.w - b.w);
  const schritt = (2 * Math.PI) / Math.max(zweite.length, 1), eng = Math.min(schritt, 108 / r2);
  for (let t = 0; t < 60; t++) for (let i = 0; i < zweite.length; i++) { const a = zweite[i], b = zweite[(i + 1) % zweite.length]; if (a === b) break; let d = b.w - a.w + (i === zweite.length - 1 ? 2 * Math.PI : 0); if (d < eng) { const s = (eng - d) / 2; a.w -= s; b.w += s; } }
  for (const { p, w } of zweite) Object.assign(p, { x: Math.cos(w) * r2 * 1.25, y: Math.sin(w) * r2, ring: 2 });
  return [{ id: OHNE, m: punkte.filter((p) => ring.has(p.id)), r: 0, x: 0, y: 0 }];
}
/** Kürzester Weg von a nach b über sichtbare Linien, als Liste von Linien. */
export function weg(linien, a, b) {
  const kam = new Map([[a, null]]), schlange = [a];
  while (schlange.length && !kam.has(b)) {
    const x = schlange.shift();
    for (const l of linien) { const y = l.von === x ? l.nach : l.nach === x ? l.von : null; if (y && !kam.has(y)) { kam.set(y, l); schlange.push(y); } }
  }
  if (!kam.has(b)) return null;
  const aus = [];
  for (let x = b; kam.get(x);) { const l = kam.get(x); aus.unshift(l); x = l.von === x ? l.nach : l.von; }
  return aus;
}

/**
 * f: oeffne(pfad), tisch(pfad), verbinde(von, nach, art, worte), plaetze(netz|null, gruppierung, pfad, [x, y]|null), erwaehnt(eintrag) -> Pfade,
 *    netzNeu(name, pfade) -> Pfad, netzSetze(pfad, { name, mitglieder }), netzWeg(pfad), quellen() -> [{ name, pfade }], gehe(pfad | null)
 * zeige(liste, { fest, ziel, netze }): netze sind die eigenen Netze [{ pfad, name, mitglieder, plaetze }].
 */
export function netz(f) {
  const merk = (k, w) => { try { if (w === undefined) return JSON.parse(localStorage.getItem(`brewbox-netz-${k}`)); localStorage.setItem(`brewbox-netz-${k}`, JSON.stringify(w)); } catch { /* ohne Speicher geht es auch */ } return null; };
  let blick = merk('blick') ?? 'ueberblick', nach = merk('nach') ?? 'fraktion', aus = new Set(merk('linienaus') ?? []);
  let typen = new Set(merk('typen') ?? ['person', 'sc']), typenKreis = new Set(merk('typenkreis') ?? ['person', 'sc', 'fraktion', 'ort', 'plot']);
  let offenG = new Set(); // im Überblick aufgeklappte Gruppen
  let gewaehlt = null, zentrum = null, schritte = 1, ziehtLinie = false, frage = null; // frage: neue Verbindung { von, nach }
  let gelesen = ''; // Fassung der Akte, die rechts zu sehen ist
  let wegVon = null, pfadweg = null, buendel = null, formular = null, linienAuf = false; // pfadweg: gezeigter Weg, buendel: angetippte Linie, formular: 'neu' | 'dazu'
  let daten = [], da = new Map(), fest = {}, netze = [], eigen = null, punkte = [], linien = [], gruppen = [], abdruck = '', bild = null, erstes = true;
  const ebene = sv('g'), faden = sv('line', { class: 'faden', visibility: 'hidden' }), flaeche = sv('svg', { class: 'netzbild', tabindex: 0, role: 'group', 'aria-label': 'Beziehungsnetz. Pfeiltasten verschieben, Plus und Minus zoomen.' }, ebene);
  const oben = el('div', { className: 'netzoben' }), seite = el('div', { className: 'netzseite nicht-ziehen' }), knoepfe = el('div', { className: 'netzzoom nicht-ziehen' }), leer = el('p', { className: 'netzleer' });
  const wurzel = el('div', { className: 'netz' }, oben, el('div', { className: 'netzfeld' }, flaeche, leer, knoepfe, seite));
  const zoom = zoomen(flaeche, ({ x, y, z }) => {
    ebene.setAttribute('transform', `translate(${x} ${y}) scale(${z})`);
    flaeche.style.setProperty('--z', z);
    flaeche.dataset.stufe = z < 0.62 ? 'fern' : z > 1.35 ? 'nah' : 'mittel';
  }, {
    min: 0.15, max: 3,
    tippe: (ev) => { const l = ev.target.closest('[data-linie]'); if (l) { buendel = linien[Number(l.dataset.linie)]; frage = null; male(); return; } if (frage || gewaehlt || buendel || pfadweg) { frage = null; waehle(null); } },
    greife: (ev) => {
      const n = ev.target.closest('[data-id]');
      if (!n) return null;
      const p = punkte.find((q) => q.id === n.dataset.id);
      if (!p) return null;
      if (ziehtLinie && p.art !== 'gruppe') {
        for (const [k, w] of Object.entries({ x1: p.x, y1: p.y, x2: p.x, y2: p.y, visibility: 'visible' })) faden.setAttribute(k, w);
        return {
          bewege: (_, __, e) => { const [x, y] = zoom.hinein(e); faden.setAttribute('x2', x); faden.setAttribute('y2', y); const t = unter(e); ebene.querySelectorAll('.ziel').forEach((q) => q.classList.remove('ziel')); if (t && t !== p.id) ebene.querySelector(`[data-id="${CSS.escape(t)}"]`)?.classList.add('ziel'); },
          ende: (bewegt, e) => { faden.setAttribute('visibility', 'hidden'); const t = bewegt ? unter(e) : null; if (t && t !== p.id && da.has(t) && !punkte.find((q) => q.id === t && q.art === 'gruppe')) { frage = { von: p.id, nach: t }; gewaehlt = p.id; male(); } else if (!bewegt) waehle(p.id); },
        };
      }
      const [x0, y0] = [p.x, p.y];
      return {
        bewege: (dx, dy) => { p.x = x0 + dx / zoom.stand.z; p.y = y0 + dy / zoom.stand.z; ruecke(); },
        ende: (bewegt) => {
          if (!bewegt) { if (p.art === 'gruppe') klappe(p.id); else waehle(p.id); return; }
          if (blick === 'kreis') return; // die Kreise ordnen sich immer neu
          if (p.art !== 'gruppe') { p.fest = true; f.plaetze(eigen?.pfad ?? null, nach || 'frei', p.id, [Math.round(p.x), Math.round(p.y)]); }
        },
      };
    },
  });
  const unter = (ev) => document.elementsFromPoint(ev.clientX, ev.clientY).map((n) => n.closest?.('[data-id]')).find(Boolean)?.dataset.id;
  ebene.append(faden);
  knoepfe.append(...[['+', 'Näher', () => zoom.naeher()], ['−', 'Weiter weg', () => zoom.weiter()], ['Alles', 'Alles zeigen', () => passe()]].map(([t, n, tu]) => el('button', { 'aria-label': n, title: n, onclick: tu }, t)));

  function waehle(id) {
    frage = null; buendel = null;
    if (wegVon && id && id !== wegVon) { pfadweg = { von: wegVon, nach: id, linien: weg(linien, wegVon, id) }; wegVon = null; gewaehlt = null; male(); return; }
    wegVon = null; pfadweg = null; gewaehlt = id;
    male();
    if (id) holeVor(id);
  }
  /** Die Kurzakte soll nichts verdecken: War vorher alles zu sehen, passt es danach daneben. Wer nah dran ist, behält seinen Ausschnitt, nur der angetippte Punkt rückt hervor. */
  function holeVor(id) {
    const p = punkte.find((q) => q.id === id);
    if (!p || seite.hidden || flaeche.clientWidth < 800) return;
    const { x, y, z } = zoom.stand, rand = seite.offsetLeft - 30, b = flaeche.clientWidth, h = flaeche.clientHeight, lage = punkte.map((q) => [x + q.x * z, y + q.y * z]);
    if (!lage.some(([u]) => u > rand)) return;
    if (lage.every(([u, v]) => u > 0 && u < b && v > 0 && v < h)) return passe();
    const zuviel = x + p.x * z + 20 - rand;
    if (zuviel > 0) zoom.setze({ x: x - zuviel });
  }
  /** Die Akte in Kurzform: Bild, die Zeilen oben, der erste Abschnitt. Alles Weitere klappt auf. */
  function kurzakte(x) {
    const [vorn, ...rest] = `\n${x.text}`.split(/\n## /), seiten = rest.map((s) => { const i = s.indexOf('\n'); return [i < 0 ? s : s.slice(0, i), i < 0 ? '' : s.slice(i + 1).trim()]; }).filter(([, t]) => t);
    const zeilen = vorn.split('\n').map((z) => z.match(/^([\p{L} ]{2,24}): (.+)$/u)).filter(Boolean);
    return el('div', { className: 'kurzakte' }, x.felder.bild ? bildElement(x.felder.bild, 'kurzbild', x.name) : null,
      ...zeilen.map(([, k, w]) => el('p', {}, el('b', {}, `${k}: `), w)), ...(zeilen.length ? [] : alsElemente(vorn.trim())),
      ...seiten.map(([n, t], i) => (i ? el('details', {}, el('summary', {}, n), ...alsElemente(t)) : el('section', {}, el('h4', {}, n), ...alsElemente(t)))),
      x.text.trim() ? null : el('p', { className: 'frage' }, 'In dieser Akte steht noch nichts.'));
  }
  const inGruppe = (x) => (nach && da.has(x.felder[nach]) ? x.felder[nach] : OHNE);
  const meineTypen = () => (blick === 'kreis' ? typenKreis : typen);

  /** Alle Linien, die es in den Daten gibt, auch die abgeleiteten. */
  function alleLinien() {
    const aus_ = [];
    for (const x of daten) {
      if (!TYPEN.some(([t]) => t === x.art)) continue; // Szenen, Notizen und Ereignisse sind keine Punkte
      const schon = new Set();
      for (const v of x.verbindungen) if (da.has(v.ziel)) { aus_.push({ von: x.pfad, nach: v.ziel, art: v.art, worte: v.worte }); schon.add(v.ziel); }
      for (const k of ['fraktion', 'ort']) if (da.has(x.felder[k]) && x.felder[k] !== x.pfad) aus_.push({ von: x.pfad, nach: x.felder[k], art: 'gehoert', worte: '' });
      if (x.art === 'plot') for (const p of f.erwaehnt(x)) if (!schon.has(p)) aus_.push({ von: x.pfad, nach: p, art: 'erwaehnt', worte: '' });
    }
    return aus_;
  }
  /** Wählt aus, was zu sehen ist, und stellt Punkte und Linien neu auf. */
  function rechne() {
    const t = meineTypen(), roh = alleLinien().filter((l) => !aus.has(sorte(l.art))), mitglied = eigen ? new Set(eigen.mitglieder) : null;
    let sicht = daten.filter((x) => (mitglied ? mitglied.has(x.pfad) : (t.has(x.art) && !(blick !== 'kreis' && x.art === nach))));
    if (blick === 'kreis') {
      if (!da.has(zentrum)) zentrum = null;
      if (!zentrum) { punkte = []; linien = []; return; }
      const erlaubt = new Set([...sicht.map((x) => x.pfad), zentrum]), nahe = new Set([zentrum]);
      const gut = roh.filter((l) => erlaubt.has(l.von) && erlaubt.has(l.nach));
      for (let i = 0; i < schritte; i++) { const neu = []; for (const l of gut) { if (i && ABGELEITET[l.art]) continue; if (nahe.has(l.von)) neu.push(l.nach); if (nahe.has(l.nach)) neu.push(l.von); } neu.forEach((p) => nahe.add(p)); }
      sicht = daten.filter((x) => nahe.has(x.pfad));
    }
    const gebuendelt = blick === 'ueberblick' && nach, zusammen = new Map();
    punkte = [];
    for (const x of sicht) {
      const g = blick === 'kreis' ? OHNE : inGruppe(x);
      if (gebuendelt && g !== OHNE && !offenG.has(g)) {
        const k = zusammen.get(g) ?? { id: g, name: da.get(g).kurz, art: 'gruppe', gruppe: g, zahl: 0 };
        k.zahl++;
        if (!zusammen.has(g)) { zusammen.set(g, k); punkte.push(k); }
      } else punkte.push({ id: x.pfad, name: x.name, art: x.art, gruppe: g });
    }
    const wo = new Map(punkte.map((p) => [p.id, p.id]));
    for (const x of sicht) if (!wo.has(x.pfad)) wo.set(x.pfad, inGruppe(x));
    // Eine Verbindung zur Fraktion oder zum Ort selbst endet an der ganzen Gruppe.
    const offen = new Set(punkte.filter((p) => p.art !== 'gruppe').map((p) => p.gruppe)), gesammelt = new Map();
    for (const l of roh) {
      const a = wo.get(l.von) ?? (offen.has(l.von) ? `G:${l.von}` : null), b = wo.get(l.nach) ?? (offen.has(l.nach) ? `G:${l.nach}` : null);
      if (!a || !b || a === b || (l.art === 'gehoert' && (a.startsWith('G:') || b.startsWith('G:') || zusammen.has(a) || zusammen.has(b)))) continue;
      const zug = a.startsWith('G:') || b.startsWith('G:') || zusammen.has(a) || zusammen.has(b), k = zug ? `${[a, b].sort().join('|')}|${sorte(l.art)}` : `${a}|${b}|${l.art}|${l.worte}`;
      const alt = gesammelt.get(k);
      if (alt) alt.teile.push(l); else gesammelt.set(k, { von: a, nach: b, art: l.art, worte: l.worte, teile: [l] });
    }
    linien = [...gesammelt.values()].map((l) => ({ ...l, zahl: l.teile.length }));
  }
  function baue() {
    rechne();
    const plaetze = eigen ? eigen.plaetze : fest;
    gruppen = !punkte.length ? [] : blick === 'kreis' ? verteileKreis(punkte, linien, zentrum, (p) => TYPEN.findIndex(([t]) => t === p.art)) : verteile(punkte, linien, new Map(Object.entries(plaetze[nach || 'frei'] ?? {})));
    if (blick === 'kreis' && gruppen.length) punkte = gruppen[0].m;
    buendel = null; pfadweg = null;
    if (gewaehlt && !punkte.some((p) => p.id === gewaehlt)) gewaehlt = blick === 'kreis' ? zentrum : null;
    male();
  }
  const mitte = (id) => { if (id.startsWith('G:')) { const g = gruppen.find((x) => x.id === id.slice(2)); return g && [g.x, g.y - g.r, g]; } const p = punkte.find((q) => q.id === id); return p && [p.x, p.y, null, p]; };
  const halb = (p) => (p?.art === 'gruppe' ? radius(p) : R);
  const radius = (p) => R + 4 + Math.min(20, p.zahl * 1.6);
  function bahn(l, i) {
    const a = mitte(l.von), b = mitte(l.nach);
    if (!a || !b) return null;
    // Leicht gebogen, damit zwei Linien zwischen denselben Punkten nebeneinander liegen.
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, bg = ((blick === 'kreis' ? 0.03 : 0.1) + 0.12 * i) * d, qx = (a[0] + b[0]) / 2 - (dy / d) * bg, qy = (a[1] + b[1]) / 2 + (dx / d) * bg;
    const rand = (p, r) => { const ex = qx - p[0], ey = qy - p[1], e = Math.hypot(ex, ey) || 1; return [p[0] + (ex / e) * r, p[1] + (ey / e) * r]; };
    const s = rand(a, a[2] ? 0 : halb(a[3]) + 2), t = rand(b, b[2] ? 0 : halb(b[3]) + 5), o = blick === 'kreis' && a[3]?.ring === 1 && b[3]?.ring === 0 ? 0.36 : blick === 'kreis' && a[3]?.ring === 0 ? 0.64 : 0.5;
    const auf = (u, v, w) => (1 - o) ** 2 * u + 2 * o * (1 - o) * v + o * o * w;
    return { d: `M${s[0].toFixed(1)} ${s[1].toFixed(1)}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${t[0].toFixed(1)} ${t[1].toFixed(1)}`, x: auf(a[0], qx, b[0]), y: auf(a[1], qy, b[1]), lang: d };
  }
  function ruecke() {
    if (blick !== 'kreis') for (const g of gruppen) {
      g.x = g.m.reduce((s, p) => s + p.x, 0) / g.m.length; g.y = g.m.reduce((s, p) => s + p.y, 0) / g.m.length;
      g.r = Math.max(60, ...g.m.map((p) => Math.hypot(p.x - g.x, p.y - g.y) + 48));
      g.k?.setAttribute('cx', g.x); g.k?.setAttribute('cy', g.y); g.k?.setAttribute('r', g.r); g.t?.setAttribute('x', g.x); g.t?.setAttribute('y', g.y - g.r + 4);
    }
    for (const p of punkte) p.k?.setAttribute('transform', `translate(${p.x} ${p.y})`);
    const zahl = new Map();
    for (const l of linien) {
      const k = [l.von, l.nach].sort().join('|'), i = zahl.get(k) ?? 0, b = bahn(l, i);
      zahl.set(k, i + 1);
      if (!b) continue;
      l.k?.setAttribute('d', b.d); l.griff?.setAttribute('d', b.d); l.t?.classList.toggle('eng', b.lang < 150 && l.zahl < 2); l.t?.setAttribute('x', b.x); l.t?.setAttribute('y', b.y - 3);
    }
  }
  function male() {
    const aufWeg = pfadweg?.linien ? new Set(pfadweg.linien) : null, nahe = new Set(gewaehlt ? [gewaehlt] : []);
    if (gewaehlt) for (const l of linien) { if (l.von === gewaehlt) nahe.add(l.nach); if (l.nach === gewaehlt) nahe.add(l.von); }
    if (aufWeg) for (const l of aufWeg) { nahe.add(l.von); nahe.add(l.nach); }
    const betont = aufWeg || (gewaehlt && blick !== 'kreis'), blass = (id) => (betont && !nahe.has(id) ? ' blass' : '');
    const hellL = (l) => (aufWeg ? aufWeg.has(l) : gewaehlt && (l.von === gewaehlt || l.nach === gewaehlt));
    const aufGruppen = [], aufLinien = [], aufGriffen = [], aufWorten = [], aufPunkten = [];
    for (const g of gruppen) {
      g.k = g.t = null;
      if (g.m[0]?.art === 'gruppe' || blick === 'kreis' || !nach) continue;
      const name = g.id === OHNE ? `Ohne ${nach === 'ort' ? 'Ort' : 'Fraktion'}` : da.get(g.id)?.kurz ?? '?', zuklappbar = blick === 'ueberblick' && g.id !== OHNE;
      g.k = sv('circle', { class: `netzgruppe${g.id === OHNE ? ' ohne' : ''}` });
      g.t = sv('text', { class: `gruppenname${betont && blass(`G:${g.id}`) ? ' blass' : ''}`, ...(zuklappbar ? { tabindex: 0, role: 'button', 'aria-label': `${name} zuklappen, ${g.m.length} Einträge`, onclick: () => klappe(g.id), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); klappe(g.id); } } } : {}) }, `${name} (${g.m.length})${zuklappbar ? ' −' : ''}`);
      aufGruppen.push(g.k); aufWorten.push(g.t);
    }
    const gr_ = Object.fromEntries(punkte.filter((p) => p.art === 'gruppe').map((p) => [p.id, 1]));
    linien.forEach((l, i) => {
      const hell = hellL(l), stand = betont ? (hell ? ' hell' : ' blass') : hell ? ' hell' : blick === 'kreis' ? ' fern' : '', buendelnd = l.von in gr_ || l.nach in gr_;
      l.k = sv('path', { class: `linie ${sorte(l.art)}${stand}${l === buendel ? ' offen' : ''}`, 'marker-end': l.zahl === 1 && l.art === 'dienst' ? 'url(#pfeil)' : null });
      if (l.zahl > 1) l.k.style.strokeWidth = `${Math.min(7, 1.8 + l.zahl)}px`;
      l.griff = sv('path', { class: 'liniengriff', 'data-linie': i }, sv('title', {}, l.zahl > 1 ? `${l.zahl} × ${LINIEN[sorte(l.art)]}, antippen zeigt alle` : [LINIEN[l.art] ?? l.art, l.worte].filter(Boolean).join(': ')));
      l.t = (l.worte && !(buendelnd && !hell)) || l.zahl > 1 ? sv('text', { class: `linienwort${stand}${l.zahl > 1 ? ' zahl' : ''}` }, l.zahl > 1 ? `${l.zahl}` : kurz(l.worte, 30)) : null;
      aufLinien.push(l.k); aufGriffen.push(l.griff);
      if (l.t) aufWorten.push(l.t);
    });
    for (const p of punkte) {
      const gr = p.art === 'gruppe', was = () => (gr ? klappe(p.id) : waehle(p.id)), s = gr ? null : symbol(p.art), r = gr ? radius(p) : blick === 'kreis' && p.id === zentrum ? R + 8 : R;
      if (s) for (const [k, w] of Object.entries({ x: -10, y: -10, width: 20, height: 20 })) s.setAttribute(k, w);
      p.k = sv('g', { class: `punkt${blick === 'kreis' && p.ring < 2 ? ' nahbei' : ''}${p.id === gewaehlt ? ' gewaehlt' : blass(p.id)}${gr ? ' gruppe_' : ''}${da.get(p.id)?.felder.zustand === 'verstorben' ? ' tot' : ''}`, 'data-id': p.id, 'data-art': p.art, tabindex: 0, role: 'button', 'aria-label': gr ? `${p.name}, ${p.zahl} Einträge, aufklappen` : p.name, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); was(); } } },
        sv('circle', { class: 'tippfeld', r: r + 9 }), sv('circle', { class: 'scheibe', r }), s ?? sv('text', { class: 'gruppenzahl', y: 6 }, String(p.zahl)), sv('text', { class: 'punktname', y: r + 17 }, kurz(p.name, 26)));
      aufPunkten.push(p.k);
    }
    ebene.replaceChildren(sv('defs', {}, sv('marker', { id: 'pfeil', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' }, sv('path', { d: 'M0 0L8 4L0 8z', class: 'pfeilspitze' }))), ...aufGruppen, ...aufLinien, ...aufGriffen, ...aufPunkten, ...aufWorten, faden);
    ruecke();
    leer.hidden = punkte.length > 0;
    leer.textContent = blick === 'kreis' ? 'Wen möchtest du in die Mitte stellen? Such oben nach einem Namen.' : eigen ? 'Dieses Netz ist noch leer. Hol oben mit „+ Hinzufügen“ jemanden dazu.' : 'Hier ist nichts zu sehen. Schalte oben eine Art ein.';
    wurzel.dataset.blick = blick;
    wurzel.classList.toggle('linienzug', ziehtLinie);
    wurzel.classList.toggle('suchtweg', !!wegVon);
    maleOben();
    maleSeite();
  }
  function klappe(g) { offenG.has(g) ? offenG.delete(g) : offenG.add(g); baue(); passe(); }
  const schalter = (text, an, tu, mehr = {}) => el('button', { 'aria-pressed': String(an), onclick: tu, ...mehr }, text);
  function zuBlick(b) {
    if (b === 'kreis' && !zentrum) zentrum = gewaehlt;
    if (b === 'kreis') gewaehlt = zentrum;
    blick = b; merk('blick', b); offenG.clear(); wegVon = null; baue(); passe();
    if (b === 'kreis' && !zentrum) oben.querySelector('.netzsuche input')?.focus();
  }

  /** Suche mit Vorschlägen, für „in die Mitte“ und „Hinzufügen“. Das Feld bleibt beim Neuzeichnen stehen. */
  function sucher(platz, name, nimm, erlaubt = () => true) {
    const feld = el('input', { type: 'search', placeholder: platz, 'aria-label': name, autocomplete: 'off' }), liste = el('div', { className: 'netzvorschlag', hidden: true });
    const fuelle = () => {
      const s = feld.value.trim().toLocaleLowerCase('de'), rang = (x) => Number(!x.name.toLocaleLowerCase('de').startsWith(s));
      const t = s ? daten.filter((x) => TYPEN.some(([a]) => a === x.art) && erlaubt(x) && [x.name, ...x.rufe].some((n) => n.toLocaleLowerCase('de').includes(s))).sort((a, b) => rang(a) - rang(b) || a.name.localeCompare(b.name, 'de')).slice(0, 8) : [];
      liste.replaceChildren(...t.map((x) => el('button', { className: 'bezug', 'data-art': x.art, onmousedown: (e) => e.preventDefault(), onclick: () => { feld.value = ''; fuelle(); nimm(x); } }, symbol(x.art), el('span', {}, x.name))));
      liste.hidden = !t.length;
    };
    feld.addEventListener('input', fuelle);
    feld.addEventListener('keydown', (e) => { if (e.key === 'Enter') liste.querySelector('button')?.click(); if (e.key === 'Escape') { e.stopPropagation(); feld.value = ''; fuelle(); feld.blur(); } });
    feld.addEventListener('blur', () => setTimeout(() => { liste.hidden = true; }, 150));
    feld.addEventListener('focus', fuelle);
    return el('div', { className: 'netzsuche' }, feld, liste);
  }
  const finde = (x) => {
    if (blick === 'kreis') { zentrum = gewaehlt = x.pfad; baue(); passe(); return; }
    const g = inGruppe(x);
    if (!eigen && x.art !== nach && !typen.has(x.art)) { typen.add(x.art); merk('typen', [...typen]); }
    if (blick === 'ueberblick') offenG.add(x.art === nach ? x.pfad : g);
    gewaehlt = x.pfad; baue();
    const p = punkte.find((q) => q.id === x.pfad) ?? gruppen.find((q) => q.id === x.pfad);
    if (p) zoom.passe(p.x - 260, p.y - 200, 520, 400, 10, 1.3, seite.hidden || flaeche.clientWidth < 800 ? 0 : seite.offsetWidth + 24);
  };
  const dasSuchfeld = sucher('Jemanden finden', 'Im Netz suchen', finde);

  function maleOben() {
    const fokus = oben.contains(document.activeElement) && !document.activeElement.matches('input') ? document.activeElement.dataset.k : null, tippt = oben.querySelector('input:focus');
    if (tippt && formular) return; // wer gerade einen Namen tippt, wird nicht unterbrochen
    const welches = el('select', { 'aria-label': 'Welches Netz', 'data-k': 'welches', onchange: () => {
      const w = welches.value;
      if (w === '+') { welches.value = eigen?.pfad ?? ''; formular = 'neu'; maleOben(); oben.querySelector('.netzformular input')?.focus(); } else { welches.blur(); f.gehe(w || null); }
    } }, el('option', { value: '' }, 'Ganze Welt'), ...netze.map((n) => el('option', { value: n.pfad }, n.name)), el('option', { value: '+' }, '+ Eigenes Netz …'));
    welches.value = eigen?.pfad ?? '';
    const t = meineTypen(), vorhanden = new Set(alleLinien().map((l) => sorte(l.art)));
    const typ = ([a, n]) => { const flaecheStatt = blick !== 'kreis' && a === nach; return schalter(n, flaecheStatt || t.has(a), () => { t.has(a) ? t.delete(a) : t.add(a); merk(blick === 'kreis' ? 'typenkreis' : 'typen', [...t]); baue(); passe(); }, { 'data-k': `t:${a}`, 'data-art': a, disabled: flaecheStatt, title: flaecheStatt ? 'Steht schon als Fläche im Bild' : '' }); };
    const zeile1 = el('div', { className: 'netzleiste' }, welches,
      el('div', { className: 'modus', role: 'group', 'aria-label': 'Blick' }, ...[['ueberblick', 'Überblick'], ['gruppen', 'Alle'], ['kreis', 'Rund um …']].map(([k, n]) => schalter(n, blick === k, () => zuBlick(k), { 'data-k': `blick:${k}` }))),
      dasSuchfeld,
      blick === 'kreis' ? el('div', { className: 'modus', role: 'group', 'aria-label': 'Wie weit' }, ...[[1, '1 Schritt'], [2, '2 Schritte']].map(([n, s]) => schalter(s, schritte === n, () => { schritte = n; baue(); passe(); }, { 'data-k': `s:${n}` })))
        : el('div', { className: 'modus', role: 'group', 'aria-label': 'Flächen' }, ...[['fraktion', 'Nach Fraktion'], ['ort', 'Nach Ort'], ...(blick === 'gruppen' ? [['', 'Ohne Flächen']] : [])].map(([k, n]) => schalter(n, nach === k, () => { nach = k; merk('nach', k); offenG.clear(); baue(); passe(); }, { 'data-k': `nach:${k}` }))),
      schalter('Linie ziehen', ziehtLinie, () => { ziehtLinie = !ziehtLinie; male(); }, { 'data-k': 'linie', title: 'Von einem Punkt zum anderen ziehen' }));
    const zeile2 = el('div', { className: 'netzleiste' },
      eigen ? null : el('div', { className: 'typen', role: 'group', 'aria-label': 'Was zu sehen ist' }, ...TYPEN.map(typ)),
      eigen ? el('button', { 'data-k': 'dazu', onclick: () => { formular = formular === 'dazu' ? null : 'dazu'; maleOben(); oben.querySelector('.netzformular input')?.focus(); } }, '+ Hinzufügen') : null,
      eigen ? el('button', { className: 'leise', 'data-k': 'netzweg', onclick: () => f.netzWeg(eigen.pfad) }, 'Netz löschen') : null,
      schalter('Linien', linienAuf, () => { linienAuf = !linienAuf; maleOben(); }, { 'data-k': 'linien', className: 'linienknopf' }),
      el('div', { className: `legende${linienAuf ? ' auf' : ''}`, role: 'group', 'aria-label': 'Beziehungen ein- und ausblenden' }, ...Object.entries(LINIEN).filter(([a]) => vorhanden.has(a)).map(([a, n]) => { const b = schalter('', !aus.has(a), () => { aus.has(a) ? aus.delete(a) : aus.add(a); merk('linienaus', [...aus]); baue(); }, { 'data-k': `l:${a}`, 'aria-label': n }); b.append(sv('svg', { class: 'muster', viewBox: '0 0 34 10' }, sv('path', { class: `linie ${a}`, d: 'M1 5H33' })), n); return b; })));
    for (const b of zeile2.querySelectorAll('.typen button')) b.prepend(symbol(b.dataset.art));
    const stand = [zeile1, zeile2, formular === 'neu' ? neuFormular() : formular === 'dazu' && eigen ? el('div', { className: 'netzformular' }, sucher('Wer gehört in dieses Netz?', 'Zum Netz hinzufügen', (x) => { formular = null; f.netzSetze(eigen.pfad, { mitglieder: [...eigen.mitglieder, x.pfad] }); }, (x) => !eigen.mitglieder.includes(x.pfad)), el('button', { className: 'leise', onclick: () => { formular = null; maleOben(); } }, 'Fertig')) : null].filter(Boolean);
    oben.replaceChildren(...stand);
    if (tippt && dasSuchfeld.contains(tippt)) tippt.focus();
    if (fokus) oben.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus();
  }
  function neuFormular() {
    const name = el('input', { placeholder: 'Wofür? z. B. Wer will den Thron', 'aria-label': 'Name des Netzes', autocomplete: 'off' }), quellen = f.quellen();
    const mit = el('select', { 'aria-label': 'Beginnen mit' }, el('option', { value: 'sicht' }, gewaehlt ? `Mit ${da.get(gewaehlt)?.kurz} und allem Verbundenen` : 'Mit dem, was gerade zu sehen ist'), el('option', { value: 'leer' }, 'Leer'), ...quellen.map((q, i) => el('option', { value: String(i) }, q.name)));
    const lege = async () => {
      const n = name.value.trim();
      if (!n) { name.focus(); return; }
      const nachbarn = gewaehlt ? [gewaehlt, ...linien.filter((l) => l.von === gewaehlt || l.nach === gewaehlt).flatMap((l) => [l.von, l.nach])] : null;
      const menge = mit.value === 'leer' ? [] : mit.value === 'sicht' ? (nachbarn ?? punkte.map((p) => p.id)) : quellen[Number(mit.value)].pfade;
      const m = [...new Set(menge.map((p) => p.replace(/^G:/, '')))].filter((p) => da.has(p));
      formular = null;
      name.blur();
      const p = await f.netzNeu(n, m);
      blick = 'gruppen'; merk('blick', blick); gewaehlt = null; zentrum = null;
      f.gehe(p);
    };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') lege(); if (e.key === 'Escape') { e.stopPropagation(); formular = null; name.blur(); maleOben(); } });
    return el('div', { className: 'netzformular' }, name, mit, el('button', { className: 'haupt', onclick: lege }, 'Anlegen'), el('button', { className: 'leise', onclick: () => { formular = null; document.activeElement?.blur(); maleOben(); } }, 'Abbrechen'));
  }

  const wortlaut = (l) => `${LINIEN[l.art] ?? l.art}${l.worte ? `: ${l.worte}` : ''}`, rufname = (id) => da.get(id.replace(/^G:/, ''))?.kurz ?? '?';
  function maleSeite() {
    const x = da.get(gewaehlt);
    seite.hidden = !x && !buendel && !pfadweg;
    if (seite.hidden) return;
    if (seite.contains(document.activeElement) && document.activeElement.matches('input') && !frage) return;
    const zu = el('button', { className: 'seitezu', 'aria-label': 'Schließen', onclick: () => { buendel = null; pfadweg = null; if (blick !== 'kreis') gewaehlt = null; frage = null; male(); } }, '✕');
    if (frage) {
      const y = da.get(frage.nach), worte = el('input', { placeholder: 'Ein paar Worte dazu', 'aria-label': 'Ein paar Worte dazu', autocomplete: 'off' }), { von, nach: hin } = frage;
      seite.replaceChildren(el('h3', {}, `${x.kurz} und ${y?.kurz ?? '?'}`), worte, el('div', { className: 'chips' }, ...Object.entries(BEZIEHUNG).map(([a, n]) => el('button', { onclick: () => { frage = null; f.verbinde(von, hin, a, worte.value.trim()); } }, n))), el('button', { className: 'leise', onclick: () => { frage = null; male(); } }, 'Abbrechen'));
      worte.focus();
      return;
    }
    if (buendel) {
      seite.replaceChildren(zu, el('h3', {}, `${rufname(buendel.von)} und ${rufname(buendel.nach)}`), el('ul', {}, ...buendel.teile.map((l) => el('li', { className: 'bund' }, el('b', {}, `${rufname(l.von)} → ${rufname(l.nach)}`), el('small', {}, wortlaut(l))))),
        el('div', { className: 'tunreihe' }, ...[...new Set(buendel.teile.flatMap((l) => [l.von, l.nach]))].slice(0, 6).map((p) => el('button', { onclick: () => f.oeffne(p) }, rufname(p)))));
      return;
    }
    if (pfadweg) {
      let von = pfadweg.von;
      seite.replaceChildren(zu, el('h3', {}, `Von ${rufname(pfadweg.von)} zu ${rufname(pfadweg.nach)}`), pfadweg.linien ? el('ol', {}, ...pfadweg.linien.map((l) => { const a = von, b = l.von === von ? l.nach : l.von; von = b; return el('li', { className: 'bund' }, el('b', {}, `${rufname(a)} – ${rufname(b)}`), el('small', {}, l.zahl > 1 ? `${l.zahl} Verbindungen` : wortlaut(l))); })) : el('p', { className: 'frage' }, 'Über die sichtbaren Linien gibt es keinen Weg. Vielleicht hilft es, oben weitere Arten einzuschalten.'));
      return;
    }
    const meine = linien.filter((l) => l.von === x.pfad || l.nach === x.pfad), dieselbe = seite.dataset.pfad === x.pfad, oben_ = dieselbe ? seite.scrollTop : 0, auf = dieselbe ? new Set([...seite.querySelectorAll('.kurzakte details[open] > summary')].map((s) => s.textContent)) : new Set();
    seite.dataset.pfad = x.pfad;
    seite.replaceChildren(...[zu, el('div', { className: 'kurzkopf' }, el('h3', {}, x.name), el('button', { 'data-k': 'volleakte', title: 'Die ganze Akte öffnen und bearbeiten', onclick: () => f.oeffne(x.pfad) }, 'Volle Akte')), x.felder.rolle || x.felder.zustand ? el('p', { className: 'frage' }, [x.felder.rolle, x.felder.zustand].filter(Boolean).join(' · ')) : null,
      wegVon ? el('p', { className: 'hinweis' }, 'Tipp jetzt an, zu wem der Weg führen soll.') : null,
      kurzakte(x), meine.length ? el('h4', {}, 'Verbindungen') : null,
      el('ul', {}, ...meine.map((l) => { const hin = l.von === x.pfad, id = (hin ? l.nach : l.von).replace(/^G:/, ''), y = da.get(id); return el('li', {}, el('button', { className: 'bezug', 'data-art': y?.art ?? 'notiz', onclick: () => waehle(punkte.some((p) => p.id === id && p.art !== 'gruppe') ? id : gewaehlt) }, symbol(y?.art ?? 'notiz'), el('span', {}, y?.kurz ?? '?', el('small', {}, l.zahl > 1 ? `${l.zahl} Verbindungen` : `${LINIEN[l.art] ?? l.art} ${l.worte ? `${hin ? '→' : '←'} ${l.worte}` : ''}`)))); })),
      meine.length ? null : el('p', { className: 'frage' }, 'Hier ohne sichtbare Verbindung.'),
      el('div', { className: 'tunreihe' }, blick === 'kreis' && zentrum === x.pfad ? null : el('button', { className: 'haupt', 'data-k': 'seinnetz', title: `Alles rund um ${x.kurz}`, onclick: () => { zentrum = x.pfad; zuBlick('kreis'); } }, 'Netz ansehen'), el('button', { onclick: () => f.tisch(x.pfad) }, 'Auf den Tisch'),
        el('button', { 'aria-pressed': String(wegVon === x.pfad), onclick: () => { wegVon = wegVon ? null : x.pfad; male(); } }, 'Weg zu …'),
        eigen && eigen.mitglieder.includes(x.pfad) ? el('button', { onclick: () => { gewaehlt = null; f.netzSetze(eigen.pfad, { mitglieder: eigen.mitglieder.filter((p) => p !== x.pfad) }); } }, 'Herausnehmen') : null,
        eigen ? el('button', { onclick: () => { const dazu = alleLinien().filter((l) => !aus.has(sorte(l.art)) && l.art !== 'gehoert').flatMap((l) => (l.von === x.pfad ? [l.nach] : l.nach === x.pfad ? [l.von] : [])); f.netzSetze(eigen.pfad, { mitglieder: [...new Set([...eigen.mitglieder, ...dazu])] }); } }, 'Verbundene dazuholen') : null,
        blick !== 'kreis' && punkte.find((p) => p.id === x.pfad)?.fest ? el('button', { onclick: () => f.plaetze(eigen?.pfad ?? null, nach || 'frei', x.pfad, null) }, 'Platz freigeben') : null)].filter(Boolean));
    for (const d of seite.querySelectorAll('.kurzakte details')) d.open = auf.has(d.querySelector('summary').textContent);
    seite.scrollTop = oben_;
  }
  function passe() {
    if (!punkte.length) return;
    const k = blick === 'kreis' || !nach ? punkte.map((p) => ({ ...p, r: 60 })) : gruppen.map((g) => (g.m[0]?.art === 'gruppe' ? { x: g.x, y: g.y, r: 64 } : g));
    const x = Math.min(...k.map((g) => g.x - g.r)), y = Math.min(...k.map((g) => g.y - g.r)), X = Math.max(...k.map((g) => g.x + g.r)), Y = Math.max(...k.map((g) => g.y + g.r));
    zoom.passe(x, y - 20, X - x, Y - y + 30, 20, 1.5, seite.hidden || flaeche.clientWidth < 800 ? 0 : seite.offsetWidth + 24);
  }
  return {
    wurzel,
    /** ziel: Pfad eines eigenen Netzes oder eines Eintrags, der in die Mitte soll. */
    zeige(liste, { fest: neuFest = {}, ziel = null, netze: neuNetze = [] } = {}) {
      const eigenNeu = neuNetze.find((n) => n.pfad === ziel) ?? null;
      const neu = JSON.stringify([liste.map((x) => [x.pfad, x.name, x.felder.ort, x.felder.fraktion, x.felder.zustand, x.verbindungen, x.art === 'plot' ? x.text : '']), neuFest, neuNetze, eigenNeu?.pfad ?? null]);
      daten = liste; da = new Map(liste.map((x) => [x.pfad, x])); netze = neuNetze;
      if (ziel !== bild) {
        erstes = true; abdruck = ''; formular = null; offenG.clear(); buendel = pfadweg = wegVon = null; gewaehlt = null;
        if (eigenNeu) { if (blick === 'kreis') blick = 'gruppen'; } else if (ziel && da.has(ziel)) { blick = 'kreis'; zentrum = gewaehlt = ziel; schritte = 1; }
      }
      bild = ziel; eigen = eigenNeu;
      if (neu === abdruck) { if (da.has(gewaehlt) && da.get(gewaehlt).roh !== gelesen) maleSeite(); gelesen = da.get(gewaehlt)?.roh; return; }
      abdruck = neu; fest = neuFest;
      if (gewaehlt && !da.has(gewaehlt)) gewaehlt = null;
      baue();
      if (erstes) { erstes = false; requestAnimationFrame(() => requestAnimationFrame(passe)); }
    },
  };
}
