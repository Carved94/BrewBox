// Das Beziehungsnetz. Es wird nie gezeichnet, es entsteht aus den Akten: Punkte sind Einträge, Linien ihre Verbindungen.
import { ARTEN, symbol, el } from './eintrag.js';
import { BEZIEHUNG } from './akte.js';
import { zoomen } from './zoomen.js';

const NS = 'http://www.w3.org/2000/svg';
const sv = (name, eig = {}, ...kinder) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(eig)) if (v != null) { if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
  n.append(...kinder.filter((x) => x != null));
  return n;
};
const R = 17, OHNE = '·ohne';
const sorte = (art) => (art in BEZIEHUNG ? art : 'eigene');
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
      g.r = Math.max(60, ...g.m.map((p) => Math.hypot(p.x - g.x, p.y - g.y) + 52));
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

/**
 * f.oeffne(pfad), f.verbinde(von, nach, art, worte), f.plaetze(gruppierung, pfad, [x, y] | null), f.tisch(pfad).
 * zeige(liste, { fest, ziel }): liste sind die Einträge der Welt, fest die festgehaltenen Plätze je Gruppierung.
 */
export function netz(f) {
  const merk = (k, w) => { try { if (w === undefined) return JSON.parse(localStorage.getItem(`brewbox-netz-${k}`)); localStorage.setItem(`brewbox-netz-${k}`, JSON.stringify(w)); } catch { /* ohne Speicher geht es auch */ } return null; };
  let nach = merk('nach') ?? 'fraktion', aus = new Set(merk('aus') ?? ['plot']), dazu = new Set(merk('dazu') ?? []), zu = new Set(merk('zu') ?? []);
  let gewaehlt = null, schritte = 0, ziehtLinie = false, ausschnitt = '', frage = null; // frage: neue Verbindung { von, nach }
  let daten = [], da = new Map(), fest = {}, punkte = [], linien = [], gruppen = [], abdruck = '', bild = null, erstes = true;
  const ebene = sv('g'), faden = sv('line', { class: 'faden', visibility: 'hidden' }), flaeche = sv('svg', { class: 'netzbild', tabindex: 0, role: 'group', 'aria-label': 'Beziehungsnetz. Pfeiltasten verschieben, Plus und Minus zoomen.' }, ebene);
  const oben = el('div', { className: 'netzleiste' }), seite = el('div', { className: 'netzseite nicht-ziehen' }), knoepfe = el('div', { className: 'netzzoom nicht-ziehen' });
  const wurzel = el('div', { className: 'netz' }, oben, el('div', { className: 'netzfeld' }, flaeche, knoepfe, seite));
  const zoom = zoomen(flaeche, ({ x, y, z }) => {
    ebene.setAttribute('transform', `translate(${x} ${y}) scale(${z})`);
    flaeche.style.setProperty('--z', z);
    flaeche.dataset.stufe = z < 0.62 ? 'fern' : z > 1.35 ? 'nah' : 'mittel';
  }, {
    min: 0.15, max: 3,
    tippe: () => { if (frage || gewaehlt) { frage = null; waehle(null); } },
    greife: (ev) => {
      const n = ev.target.closest('[data-id]');
      if (!n) return null;
      const p = punkte.find((q) => q.id === n.dataset.id);
      if (!p) return null;
      if (ziehtLinie) {
        for (const [k, w] of Object.entries({ x1: p.x, y1: p.y, x2: p.x, y2: p.y, visibility: 'visible' })) faden.setAttribute(k, w);
        return {
          bewege: (_, __, e) => { const [x, y] = zoom.hinein(e); faden.setAttribute('x2', x); faden.setAttribute('y2', y); const t = unter(e); ebene.querySelectorAll('.ziel').forEach((q) => q.classList.remove('ziel')); if (t && t !== p.id) ebene.querySelector(`[data-id="${CSS.escape(t)}"]`)?.classList.add('ziel'); },
          ende: (bewegt, e) => { faden.setAttribute('visibility', 'hidden'); const t = bewegt ? unter(e) : null; if (t && t !== p.id) { frage = { von: p.id, nach: t }; gewaehlt = p.id; male(); } else if (!bewegt) waehle(p.id); },
        };
      }
      const [x0, y0] = [p.x, p.y];
      return {
        bewege: (dx, dy) => { p.x = x0 + dx / zoom.stand.z; p.y = y0 + dy / zoom.stand.z; ruecke(); },
        ende: (bewegt) => { if (bewegt && p.art !== 'gruppe') { p.fest = true; f.plaetze(nach, p.id, [Math.round(p.x), Math.round(p.y)]); } else if (p.art === 'gruppe') klappe(p.id); else waehle(p.id); },
      };
    },
  });
  const unter = (ev) => document.elementsFromPoint(ev.clientX, ev.clientY).map((n) => n.closest?.('[data-id]')).find(Boolean)?.dataset.id;
  flaeche.append(); ebene.append(faden);
  knoepfe.append(...[['+', 'Näher', () => zoom.naeher()], ['−', 'Weiter weg', () => zoom.weiter()], ['Alles', 'Alles zeigen', () => passe()]].map(([t, n, tu]) => el('button', { 'aria-label': n, title: n, onclick: tu }, t)));

  function waehle(id) { gewaehlt = id; frage = null; if (!id) schritte = 0; male(); }
  const inGruppe = (x) => (da.has(x.felder[nach]) ? x.felder[nach] : OHNE);

  /** Wählt aus, was zu sehen ist, und stellt Punkte und Linien neu auf. */
  function rechne() {
    const arten = new Set(['person', ...dazu]);
    let sicht = daten.filter((x) => arten.has(x.art));
    if (ausschnitt) sicht = sicht.filter((x) => x.felder.ort === ausschnitt || x.felder.fraktion === ausschnitt || x.pfad === ausschnitt);
    const roh = daten.flatMap((x) => x.verbindungen.map((v) => ({ von: x.pfad, nach: v.ziel, art: v.art, worte: v.worte }))).filter((l) => !aus.has(sorte(l.art)));
    if (schritte && gewaehlt) {
      const nahe = new Set([gewaehlt]);
      for (let i = 0; i < schritte; i++) for (const l of roh.filter((m) => nahe.has(m.von) || nahe.has(m.nach))) { nahe.add(l.von); nahe.add(l.nach); }
      sicht = sicht.filter((x) => nahe.has(x.pfad));
    }
    const zusammen = new Map();
    punkte = [];
    for (const x of sicht) {
      const g = inGruppe(x);
      if (zu.has(g) && g !== OHNE) { const k = zusammen.get(g) ?? { id: g, name: da.get(g)?.kurz ?? 'Ohne', art: 'gruppe', gruppe: g, zahl: 0 }; k.zahl++; if (!zusammen.has(g)) { zusammen.set(g, k); punkte.push(k); } } else punkte.push({ id: x.pfad, name: x.name, art: x.art, gruppe: g });
    }
    const wo = new Map(punkte.map((p) => [p.id, p.id]));
    for (const x of sicht) if (!wo.has(x.pfad)) wo.set(x.pfad, inGruppe(x));
    // Eine Verbindung zur Fraktion oder zum Ort selbst endet an der ganzen Gruppe.
    const offen = new Set(punkte.filter((p) => p.art !== 'gruppe').map((p) => p.gruppe));
    const buendel = new Map();
    for (const l of roh) {
      const a = wo.get(l.von) ?? (offen.has(l.von) ? `G:${l.von}` : null), b = wo.get(l.nach) ?? (offen.has(l.nach) ? `G:${l.nach}` : null);
      if (!a || !b || a === b) continue;
      const zug = a.startsWith('G:') || b.startsWith('G:') || zusammen.has(a) || zusammen.has(b), k = zug ? `${[a, b].sort().join('|')}|${sorte(l.art)}` : `${a}|${b}|${l.art}|${l.worte}`;
      const alt = buendel.get(k);
      if (alt) alt.zahl++; else buendel.set(k, { von: a, nach: b, art: l.art, worte: l.worte, zahl: 1 });
    }
    linien = [...buendel.values()];
  }
  function baue() {
    rechne();
    gruppen = verteile(punkte, linien, new Map(Object.entries(fest[nach] ?? {})));
    male();
  }
  const mitte = (id) => { if (id.startsWith('G:')) { const g = gruppen.find((x) => x.id === id.slice(2)); return g && [g.x, g.y - g.r, g]; } const p = punkte.find((q) => q.id === id); return p && [p.x, p.y]; };
  function bahn(l, i) {
    const a = mitte(l.von), b = mitte(l.nach);
    if (!a || !b) return null;
    // Leicht gebogen, damit zwei Linien zwischen denselben Punkten nebeneinander liegen.
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, bg = (0.1 + 0.12 * i) * d, qx = (a[0] + b[0]) / 2 - (dy / d) * bg, qy = (a[1] + b[1]) / 2 + (dx / d) * bg;
    const rand = (p, r) => { const ex = qx - p[0], ey = qy - p[1], e = Math.hypot(ex, ey) || 1; return [p[0] + (ex / e) * r, p[1] + (ey / e) * r]; };
    const s = rand(a, a[2] ? 0 : R + 2), t = rand(b, b[2] ? 0 : R + 5);
    return { d: `M${s[0].toFixed(1)} ${s[1].toFixed(1)}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${t[0].toFixed(1)} ${t[1].toFixed(1)}`, x: (a[0] + b[0] + 2 * qx) / 4, y: (a[1] + b[1] + 2 * qy) / 4, lang: d };
  }
  function ruecke() {
    for (const g of gruppen) {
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
      l.k?.setAttribute('d', b.d); l.t?.classList.toggle('eng', b.lang < 150); l.t?.setAttribute('x', b.x); l.t?.setAttribute('y', b.y - 3);
    }
  }
  function male() {
    const nahe = new Set(gewaehlt ? [gewaehlt] : []);
    if (gewaehlt) for (const l of linien) { if (l.von === gewaehlt) nahe.add(l.nach); if (l.nach === gewaehlt) nahe.add(l.von); }
    const blass = (id) => (gewaehlt && !nahe.has(id) ? ' blass' : '');
    const aufGruppen = [], aufLinien = [], aufWorten = [], aufPunkten = [];
    for (const g of gruppen) {
      if (g.m[0]?.art === 'gruppe') { g.k = g.t = null; continue; }
      const name = g.id === OHNE ? `Ohne ${nach === 'ort' ? 'Ort' : 'Fraktion'}` : da.get(g.id)?.kurz ?? '?';
      g.k = sv('circle', { class: `netzgruppe${g.id === OHNE ? ' ohne' : ''}` });
      g.t = sv('text', { class: `gruppenname${blass(`G:${g.id}`) && gewaehlt ? ' blass' : ''}`, ...(g.id === OHNE ? {} : { tabindex: 0, role: 'button', 'aria-label': `${name} zusammenklappen, ${g.m.length} Einträge`, onclick: () => klappe(g.id), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); klappe(g.id); } } }) }, `${name} (${g.m.length})`);
      aufGruppen.push(g.k); aufWorten.push(g.t);
    }
    for (const l of linien) {
      const hell = gewaehlt && (l.von === gewaehlt || l.nach === gewaehlt);
      l.k = sv('path', { class: `linie ${sorte(l.art)}${gewaehlt ? (hell ? ' hell' : ' blass') : ''}`, 'marker-end': l.zahl === 1 && l.art === 'dienst' ? 'url(#pfeil)' : null, 'stroke-width': l.zahl > 1 ? Math.min(7, 1.5 + l.zahl) : null }, sv('title', {}, [BEZIEHUNG[l.art] ?? l.art, l.worte].filter(Boolean).join(': ')));
      l.t = l.worte || l.zahl > 1 ? sv('text', { class: `linienwort${gewaehlt ? (hell ? ' hell' : ' blass') : ''}` }, l.zahl > 1 ? `${l.zahl} ×` : kurz(l.worte, 34)) : null;
      aufLinien.push(l.k);
      if (l.t) aufWorten.push(l.t);
    }
    for (const p of punkte) {
      const gr = p.art === 'gruppe', was = () => (gr ? klappe(p.id) : waehle(p.id)), s = gr ? null : symbol(p.art);
      if (s) for (const [k, w] of Object.entries({ x: -10, y: -10, width: 20, height: 20 })) s.setAttribute(k, w);
      p.k = sv('g', { class: `punkt${p.id === gewaehlt ? ' gewaehlt' : blass(p.id)}${gr ? ' gruppe_' : ''}`, 'data-id': p.id, 'data-art': p.art, tabindex: 0, role: 'button', 'aria-label': gr ? `${p.name}, ${p.zahl} Einträge, aufklappen` : p.name, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); was(); } } },
        sv('circle', { class: 'tippfeld', r: 26 }), sv('circle', { class: 'scheibe', r: gr ? R + Math.min(16, p.zahl) : R }), s ?? sv('text', { class: 'gruppenzahl', y: 6 }, String(p.zahl)), sv('text', { class: 'punktname', y: gr ? R + 34 : R + 17 }, kurz(p.name, 24)));
      aufPunkten.push(p.k);
    }
    ebene.replaceChildren(sv('defs', {}, sv('marker', { id: 'pfeil', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' }, sv('path', { d: 'M0 0L8 4L0 8z', class: 'pfeilspitze' }))), ...aufGruppen, ...aufLinien, ...aufPunkten, ...aufWorten, faden);
    ruecke();
    maleOben();
    maleSeite();
    wurzel.classList.toggle('linienzug', ziehtLinie);
  }
  function klappe(g) { zu.has(g) ? zu.delete(g) : zu.add(g); merk('zu', [...zu]); baue(); }
  const schalter = (text, an, tu, mehr = {}) => el('button', { 'aria-pressed': String(an), onclick: tu, ...mehr }, text);
  function maleOben() {
    const fokus = oben.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const wahl = el('select', { 'aria-label': 'Ausschnitt', 'data-k': 'ausschnitt', onchange: () => { ausschnitt = wahl.value; erstes = true; baue(); passe(); } }, el('option', { value: '' }, 'Ganze Welt'), ...['ort', 'fraktion'].flatMap((a) => daten.filter((x) => x.art === a && daten.some((y) => y.art === 'person' && y.felder[a] === x.pfad)).map((x) => el('option', { value: x.pfad }, `${ARTEN[a].name}: ${x.kurz}`))));
    wahl.value = ausschnitt;
    oben.replaceChildren(
      el('div', { className: 'modus' }, ...[['fraktion', 'Nach Fraktion'], ['ort', 'Nach Ort']].map(([k, t]) => schalter(t, nach === k, () => { nach = k; merk('nach', k); zu.clear(); merk('zu', []); baue(); passe(); }, { 'data-k': `nach:${k}` }))), wahl,
      schalter('Linie ziehen', ziehtLinie, () => { ziehtLinie = !ziehtLinie; male(); }, { 'data-k': 'linie', title: 'Von einer Person zur anderen ziehen' }),
      el('div', { className: 'legende', role: 'group', 'aria-label': 'Beziehungen ein- und ausblenden' }, ...[...Object.entries(BEZIEHUNG), ['eigene', 'Eigene']].filter(([a]) => daten.some((x) => x.verbindungen.some((v) => sorte(v.art) === a))).map(([a, n]) => schalter('', !aus.has(a), () => { aus.has(a) ? aus.delete(a) : aus.add(a); if (a === 'plot') { aus.has(a) ? dazu.delete('plot') : dazu.add('plot'); merk('dazu', [...dazu]); } merk('aus', [...aus]); baue(); }, { 'data-k': `l:${a}`, 'aria-label': n })),
      ));
    oben.querySelectorAll('.legende button').forEach((b) => { const a = b.dataset.k.slice(2); b.append(sv('svg', { class: 'muster', viewBox: '0 0 34 10' }, sv('path', { class: `linie ${a}`, d: 'M1 5H33' })), BEZIEHUNG[a] ?? 'Eigene'); });
    if (fokus) oben.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus();
  }
  function maleSeite() {
    const x = da.get(gewaehlt);
    seite.hidden = !x;
    if (!x) return;
    if (seite.contains(document.activeElement) && document.activeElement.matches('input') && !frage) return;
    if (frage) {
      const y = da.get(frage.nach), worte = el('input', { placeholder: 'Ein paar Worte dazu', 'aria-label': 'Ein paar Worte dazu', autocomplete: 'off' }), { von, nach: hin } = frage;
      seite.replaceChildren(el('h3', {}, `${x.kurz} und ${y?.kurz ?? '?'}`), worte, el('div', { className: 'chips' }, ...Object.entries(BEZIEHUNG).map(([a, n]) => el('button', { onclick: () => { frage = null; f.verbinde(von, hin, a, worte.value.trim()); } }, n))), el('button', { className: 'leise', onclick: () => { frage = null; male(); } }, 'Abbrechen'));
      worte.focus();
      return;
    }
    const meine = linien.filter((l) => l.von === x.pfad || l.nach === x.pfad), setzeSchritte = (n) => { schritte = n; baue(); passe(); };
    seite.replaceChildren(...[el('h3', {}, x.name), x.felder.rolle ? el('p', { className: 'frage' }, x.felder.rolle) : null,
      el('ul', {}, ...meine.map((l) => { const hin = l.von === x.pfad, id = (hin ? l.nach : l.von).replace(/^G:/, ''), y = da.get(id); return el('li', {}, el('button', { className: 'bezug', 'data-art': y?.art ?? 'notiz', onclick: () => waehle(punkte.some((p) => p.id === id) ? id : gewaehlt) }, symbol(y?.art ?? 'notiz'), el('span', {}, y?.kurz ?? '?', el('small', {}, l.zahl > 1 ? `${l.zahl} Verbindungen` : `${BEZIEHUNG[l.art] ?? l.art} ${l.worte ? `${hin ? '→' : '←'} ${l.worte}` : ''}`)))); })),
      meine.length ? null : el('p', { className: 'frage' }, 'Hier ohne sichtbare Verbindung.'),
      el('div', { className: 'chips', role: 'group', 'aria-label': 'Umkreis' }, ...[['Alle', 0], ['1 Schritt', 1], ['2 Schritte', 2]].map(([t, n]) => schalter(t, schritte === n, () => setzeSchritte(n)))),
      el('div', { className: 'tunreihe' }, el('button', { className: 'haupt', onclick: () => f.oeffne(x.pfad) }, 'Akte öffnen'), el('button', { onclick: () => f.tisch(x.pfad) }, 'Auf den Tisch'), punkte.find((p) => p.id === x.pfad)?.fest ? el('button', { onclick: () => f.plaetze(nach, x.pfad, null) }, 'Platz freigeben') : null)].filter(Boolean));
  }
  function passe() {
    if (!gruppen.length) return;
    const x = Math.min(...gruppen.map((g) => g.x - g.r)), y = Math.min(...gruppen.map((g) => g.y - g.r)), X = Math.max(...gruppen.map((g) => g.x + g.r)), Y = Math.max(...gruppen.map((g) => g.y + g.r));
    zoom.passe(x, y - 20, X - x, Y - y + 30, 20, 1.2, seite.hidden || flaeche.clientWidth < 800 ? 0 : 350);
  }
  return {
    wurzel,
    zeige(liste, { fest: neuFest = {}, ziel = null } = {}) {
      const neu = JSON.stringify([liste.map((x) => [x.pfad, x.name, x.felder.ort, x.felder.fraktion, x.verbindungen]), neuFest]);
      if (ziel && ziel !== bild) {
        const z = liste.find((x) => x.pfad === ziel), ganz = z && (z.art === 'ort' || z.art === 'fraktion');
        zu.clear(); erstes = true; abdruck = '';
        ausschnitt = ganz ? ziel : ''; gewaehlt = ganz ? null : ziel; schritte = ganz ? 0 : 1;
        if (z?.art === 'plot') { dazu.add('plot'); aus.delete('plot'); }
      }
      bild = ziel;
      if (neu === abdruck) return;
      abdruck = neu;
      daten = liste; da = new Map(liste.map((x) => [x.pfad, x])); fest = neuFest;
      if (gewaehlt && !da.has(gewaehlt)) { gewaehlt = null; schritte = 0; }
      baue();
      if (erstes) { erstes = false; requestAnimationFrame(() => requestAnimationFrame(passe)); }
    },
    vergiss() { bild = null; gewaehlt = null; schritte = 0; ausschnitt = ''; erstes = true; abdruck = ''; },
  };
}
