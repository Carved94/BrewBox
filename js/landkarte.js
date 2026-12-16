// Eine Landkarte ist ein Eintrag mit großem Bild und Pins: im Kopf der Datei „pin1: pfad | x | y“, x und y als Anteil von 0 bis 1.
import { ARTEN, symbol, el, lies, schreibe } from './eintrag.js';
import { zoomen } from './zoomen.js';

export const pinsAus = (felder) => Object.entries(felder).filter(([k]) => /^pin\d+$/.test(k)).map(([k, v]) => { const [ziel = '', x, y] = v.split('|').map((t) => t.trim()); return { k, ziel, x: Number(x), y: Number(y) }; }).filter((p) => p.ziel && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1);
/** Setzt, verschiebt oder entfernt (ort = null) einen Pin. Ohne k kommt ein neuer dazu. */
export function setzePin(text, k, ziel, ort) {
  const { felder, text: t } = lies(text);
  k ??= `pin${Math.max(0, ...Object.keys(felder).filter((x) => /^pin\d+$/.test(x)).map((x) => Number(x.slice(3)))) + 1}`;
  if (ort) felder[k] = `${ziel} | ${ort[0].toFixed(4)} | ${ort[1].toFixed(4)}`; else delete felder[k];
  return schreibe({ felder, text: t });
}

/** f.oeffne(pfad), f.pin(k, ziel, ort), f.suche(text) -> Einträge, f.lege(name, ort), f.planVon(pfad) -> Pfad der Karte dieses Orts. */
export function landkarte(f) {
  let x = null, da = new Map(), auf = null, setzt = false, schiebt = false, neu = null, adresse = '', stand = new Map();
  const bild = el('img', { alt: '', draggable: false }), pins = el('div', { className: 'pins' }), blatt = el('div', { className: 'kartenblatt' }, bild), feld = el('div', { className: 'kartenfeld', tabIndex: 0, role: 'group', 'aria-label': 'Landkarte. Pfeiltasten verschieben, Plus und Minus zoomen.' }, blatt, pins);
  const leiste = el('div', { className: 'netzleiste' }), knoepfe = el('div', { className: 'netzzoom nicht-ziehen' }), wurzel = el('div', { className: 'landkarte' }, leiste, el('div', { className: 'netzfeld' }, feld, knoepfe));
  const b = () => bild.naturalWidth || 1, h = () => bild.naturalHeight || 1;
  const ruecke = (n, px, py) => { const s = zoom.stand; n.style.left = `${s.x + px * b() * s.z}px`; n.style.top = `${s.y + py * h() * s.z}px`; };
  const zoom = zoomen(feld, (s) => {
    blatt.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.z})`;
    for (const n of pins.children) ruecke(n, Number(n.dataset.x), Number(n.dataset.y));
    if (x) stand.set(x.pfad, s);
  }, {
    min: 0.03, max: 4,
    tippe: (ev) => {
      if (!setzt) { if (auf) { auf = null; male(); } return; }
      const [px, py] = zoom.hinein(ev), ort = [px / b(), py / h()];
      if (ort.some((o) => o < 0 || o > 1)) return;
      setzt = false; neu = ort; auf = null; male();
      pins.querySelector('.neuerpin input')?.focus();
    },
    greife: (ev) => {
      const n = ev.target.closest('.pin');
      if (!n || !schiebt) return null;
      const p = pinsAus(x.felder).find((q) => q.k === n.dataset.k);
      let ort = null;
      return { bewege: (_, __, e) => { const [px, py] = zoom.hinein(e); ort = [px / b(), py / h()].map((o) => Math.min(1, Math.max(0, o))); n.dataset.x = ort[0]; n.dataset.y = ort[1]; ruecke(n, ...ort); }, ende: (bewegt) => { if (bewegt && ort) f.pin(p.k, p.ziel, ort); } };
    },
  });
  const passe = () => zoom.passe(0, 0, b(), h(), 8);
  knoepfe.append(...[['+', 'Näher', () => zoom.naeher()], ['−', 'Weiter weg', () => zoom.weiter()], ['Alles', 'Ganze Karte zeigen', passe]].map(([t, n, tu]) => el('button', { 'aria-label': n, title: n, onclick: tu }, t)));
  bild.addEventListener('load', () => { const s = stand.get(x?.pfad); if (s) zoom.setze(s); else passe(); });

  function male() {
    const liste = pinsAus(x.felder).filter((p) => da.has(p.ziel) && !da.get(p.ziel).tot);
    leiste.replaceChildren(
      el('button', { 'data-k': 'pinneu', 'aria-pressed': String(setzt), disabled: !adresse, onclick: () => { setzt = !setzt; neu = null; male(); } }, setzt ? 'Jetzt auf die Karte tippen' : '+ Pin'),
      el('button', { 'data-k': 'pinschieben', 'aria-pressed': String(schiebt), disabled: !liste.length, onclick: () => { schiebt = !schiebt; auf = null; male(); } }, schiebt ? 'Fertig mit Verschieben' : 'Pins verschieben'),
      el('span', { className: 'frage' }, `${liste.length} ${liste.length === 1 ? 'Pin' : 'Pins'}`));
    wurzel.classList.toggle('setzt', setzt);
    wurzel.classList.toggle('schiebt', schiebt);
    pins.replaceChildren(...liste.map((p) => {
      const y = da.get(p.ziel), offen = auf === p.k, plan = f.planVon(p.ziel);
      return el('div', { className: `pin${offen ? ' offen' : ''}`, 'data-k': p.k, 'data-x': p.x, 'data-y': p.y },
        el('button', { className: 'pinkopf', 'data-art': y.art, 'data-k': `pin:${p.k}`, 'aria-expanded': String(offen), onclick: () => { if (schiebt) return; auf = offen ? null : p.k; male(); } }, symbol(y.art), el('span', {}, y.kurz)),
        offen ? el('div', { className: 'pinkasten nicht-ziehen' }, el('b', {}, y.name), y.felder.rolle ? el('small', {}, y.felder.rolle) : null, el('button', { className: 'haupt', onclick: () => f.oeffne(p.ziel) }, 'Akte öffnen'), plan && plan !== x.pfad ? el('button', { onclick: () => f.oeffne(plan) }, 'Karte davon öffnen') : null, el('button', { className: 'leise', onclick: () => { auf = null; f.pin(p.k, p.ziel, null); } }, 'Pin entfernen')) : null);
    }), ...(neu ? [neuerPin()] : []));
    for (const n of pins.children) ruecke(n, Number(n.dataset.x), Number(n.dataset.y));
  }
  function neuerPin() {
    const ort = neu, treffer = el('div', { className: 'chips' }), eingabe = el('input', { placeholder: 'Was liegt hier? Name tippen', 'aria-label': 'Was liegt hier?', autocomplete: 'off' });
    const zu = () => { neu = null; eingabe.blur(); male(); };
    const fuelle = () => {
      const s = eingabe.value.trim();
      treffer.replaceChildren(...f.suche(s).slice(0, 6).map((y) => el('button', { 'data-art': y.art, onclick: () => { zu(); f.pin(null, y.pfad, ort); } }, symbol(y.art), y.kurz)), ...(s ? [el('button', { className: 'plus', onclick: () => { zu(); f.lege(s, ort); } }, `„${s}“ als neuen Ort`)] : []));
    };
    eingabe.addEventListener('input', fuelle);
    eingabe.addEventListener('keydown', (e) => { if (e.key === 'Enter') treffer.querySelector('button')?.click(); if (e.key === 'Escape') { e.stopPropagation(); zu(); } });
    fuelle();
    return el('div', { className: 'pin offen neuerpin nicht-ziehen', 'data-x': ort[0], 'data-y': ort[1] }, el('div', { className: 'pinkasten' }, eingabe, treffer, el('button', { className: 'leise', onclick: zu }, 'Abbrechen')));
  }
  return {
    wurzel,
    zeige(eintrag, alle, url) {
      if (x?.pfad !== eintrag.pfad) { auf = null; neu = null; setzt = schiebt = false; }
      x = eintrag; da = alle;
      if (url !== adresse) { adresse = url ?? ''; if (url) bild.src = url; else bild.removeAttribute('src'); }
      if (!pins.querySelector('.neuerpin input:focus')) male();
    },
  };
}
