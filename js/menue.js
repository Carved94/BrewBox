// Die linke Leiste und die Spaltenbreiten: einklappen, breiter ziehen, Gruppen und Zeilen ordnen. Alles gilt je Gerät und steht in keiner Datei.
import { zeichen, el } from './eintrag.js';

const lese = (k, sonst) => { try { return { ...sonst, ...JSON.parse(localStorage.getItem(k) ?? '{}') }; } catch { return { ...sonst }; } };
const merke = (k, w) => { try { localStorage.setItem(k, JSON.stringify(w)); } catch { /* ohne Speicher geht es auch */ } };

/** Bringt Schlüssel in die gemerkte Reihenfolge. Neues, das die Reihenfolge nicht kennt, bleibt hinter seinem Vorgänger. */
export function geordnet(schluessel, folge = []) {
  const aus = folge.filter((k) => schluessel.includes(k));
  schluessel.forEach((k, i) => { if (!aus.includes(k)) aus.splice(i ? aus.indexOf(schluessel[i - 1]) + 1 : 0, 0, k); });
  return aus;
}

/** Zeichnet die Leiste. gruppen: [{ k, name, inhalt }] (fester Inhalt) oder [{ k, name, zeilen: [{ k, name, knopf, leer, hier }] }] */
export function menue(wurzel, { tausche }) {
  const leer = { folge: [], zeilen: {}, weg: [], zu: [], alle: [] };
  let m = lese('brewbox-menue', leer), passtAn = false, stand = null;
  const setze = (neu, fokus) => { m = { ...m, ...neu }; merke('brewbox-menue', m); male(); if (fokus) wurzel.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true }); };
  const wechsle = (liste, k) => (liste.includes(k) ? liste.filter((x) => x !== k) : [...liste, k]);
  const rueckt = (liste, k, um) => { const i = liste.indexOf(k), n = [...liste]; if (n[i + um] === undefined) return n; [n[i], n[i + um]] = [n[i + um], n[i]]; return n; };
  const pfeile = (name, marke, liste, k, tu) => [['hoch', -1, '↑'], ['runter', 1, '↓']].map(([w, um, z]) => el('button', { className: 'rueckt', 'data-k': `${marke}:${w}`, 'aria-label': `${name} nach ${um < 0 ? 'oben' : 'unten'}`, disabled: liste[liste.indexOf(k) + um] === undefined, onclick: () => tu(rueckt(liste, k, um), `${marke}:${w}`) }, z));
  function male() {
    if (!stand) return;
    const { oben, gruppen, unten } = stand, folge = geordnet(gruppen.map((g) => g.k), m.folge), oben_ = wurzel.scrollTop;
    const gruppe = (k) => {
      const g = gruppen.find((x) => x.k === k), zu = m.zu.includes(k) && !passtAn;
      const kopf = passtAn ? el('div', { className: 'gruppenkopf' }, el('h2', {}, g.name), ...pfeile(g.name, `g:${k}`, folge, k, (folge_, f) => setze({ folge: folge_ }, f)))
        : el('h2', {}, el('button', { className: 'gruppenkopf', 'data-k': `gruppe:${k}`, 'aria-expanded': String(!zu), onclick: () => setze({ zu: wechsle(m.zu, k) }, `gruppe:${k}`) }, el('span', {}, g.name), el('i', { 'aria-hidden': 'true' }, zu ? '▸' : '▾')));
      if (zu) return [kopf];
      if (!g.zeilen) return [kopf, ...(passtAn ? [] : g.inhalt)];
      const reihe = geordnet(g.zeilen.map((z) => z.k), m.zeilen[k]), finde = (z) => g.zeilen.find((x) => x.k === z);
      if (passtAn) {
        return [kopf, ...reihe.map((z) => { const weg = m.weg.includes(z), { name } = finde(z); return el('div', { className: `ordnezeile${weg ? ' weg' : ''}` }, el('span', {}, name), el('button', { className: 'rueckt', 'data-k': `weg:${z}`, title: weg ? 'Einblenden' : 'Ausblenden', 'aria-label': `${name} ${weg ? 'einblenden' : 'ausblenden'}`, onclick: () => setze({ weg: wechsle(m.weg, z) }, `weg:${z}`) }, zeichen(weg ? BILDER.zu : BILDER.auge)), ...pfeile(name, `z:${z}`, reihe, z, (neu, f) => setze({ zeilen: { ...m.zeilen, [k]: neu } }, f))); })];
      }
      // Was man ausgeblendet hat, bleibt weg. Leeres wartet hinter einem Knopf. Wo man gerade ist, steht immer da.
      const da = reihe.map(finde).filter((z) => z.hier || !m.weg.includes(z.k)), leere = da.filter((z) => z.leer && !z.hier), alles = m.alle.includes(k);
      return [kopf, ...da.filter((z) => alles || !leere.includes(z)).map((z) => z.knopf), leere.length ? el('button', { className: 'leere', 'data-k': `leere:${k}`, 'aria-expanded': String(alles), title: leere.map((z) => z.name).join(', '), onclick: () => setze({ alle: wechsle(m.alle, k) }, `leere:${k}`) }, alles ? 'Leere ausblenden' : `${leere.length} leere zeigen`) : null];
    };
    wurzel.classList.toggle('passtan', passtAn);
    wurzel.replaceChildren(...[passtAn ? el('p', { className: 'frage' }, 'Ordne die Leiste, wie du sie brauchst. Das gilt nur auf diesem Gerät.') : null, ...(passtAn ? [] : oben), ...folge.map((k) => el('section', { className: 'menuegruppe', 'data-gruppe': k }, ...gruppe(k).filter(Boolean))), ...(passtAn ? [] : unten),
      el('div', { className: 'menuefuss' }, passtAn ? el('button', { 'data-k': 'seitentausch', onclick: tausche }, 'Leiste auf die andere Seite') : null, passtAn ? el('button', { className: 'leise', 'data-k': 'menuezurueck', onclick: () => setze({ ...leer }, 'menuezurueck') }, 'Wie am Anfang') : null,
        el('button', { className: passtAn ? 'haupt' : 'leise', 'data-k': 'menueanpassen', onclick: () => { passtAn = !passtAn; male(); wurzel.scrollTop = passtAn ? 0 : oben_; wurzel.querySelector('[data-k=menueanpassen]').focus({ preventScroll: true }); } }, passtAn ? 'Fertig' : 'Leiste anpassen'))].filter(Boolean));
    wurzel.scrollTop = oben_;
  }
  return { zeige(neu) { stand = neu; male(); } };
}

const SPANNE = { links: [190, 520, 290], rechts: [240, 620, 340] }; // kleinste, größte und übliche Breite
/** Breiten, Einklappen und Seitentausch der drei Spalten. breit(seite): steht die Leiste gerade fest da oder ist sie eine Schublade? */
export function spalten(wurzel) {
  let s = lese('brewbox-spalten', { links: SPANNE.links[2], rechts: SPANNE.rechts[2], linksZu: false, rechtsZu: false, getauscht: false });
  const fest = { links: matchMedia('(min-width: 1001px)'), rechts: matchMedia('(min-width: 1301px)') }, melder = [];
  const zieher = Object.fromEntries(['links', 'rechts'].map((x) => [x, document.querySelector(`#zieh${x}`)]));
  function stelle(neu = {}) {
    s = { ...s, ...neu }; merke('brewbox-spalten', s);
    wurzel.style.setProperty('--links', `${s.links}px`); wurzel.style.setProperty('--rechts', `${s.rechts}px`);
    wurzel.classList.toggle('links-zu', s.linksZu); wurzel.classList.toggle('rechts-zu', s.rechtsZu); wurzel.classList.toggle('getauscht', s.getauscht);
    for (const x of ['links', 'rechts']) { const [a, b] = SPANNE[x]; for (const [k, w] of Object.entries({ valuenow: s[x], valuemin: a, valuemax: b })) zieher[x].setAttribute(`aria-${k}`, w); }
    for (const f of melder) f();
  }
  const breite = (x, w) => { const [a, b] = SPANNE[x]; return Math.round(Math.min(b, Math.max(a, w))); };
  for (const x of ['links', 'rechts']) {
    const z = zieher[x], leiste = document.querySelector(x === 'links' ? '#welt' : '#zusammen');
    const richtung = () => ((x === 'links') !== s.getauscht ? 1 : -1); // liegt der Anfasser rechts oder links von seiner Leiste?
    z.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault(); z.setPointerCapture(e.pointerId); z.classList.add('zieht-breite');
      const von = e.clientX, start = leiste.offsetWidth, r = richtung();
      const bewege = (ev) => wurzel.style.setProperty(`--${x}`, `${breite(x, start + (ev.clientX - von) * r)}px`);
      const ende = (ev) => { z.removeEventListener('pointermove', bewege); z.removeEventListener('pointerup', ende); z.removeEventListener('pointercancel', ende); z.classList.remove('zieht-breite'); stelle(ev.type === 'pointerup' && ev.clientX !== von ? { [x]: breite(x, start + (ev.clientX - von) * r) } : {}); };
      z.addEventListener('pointermove', bewege); z.addEventListener('pointerup', ende); z.addEventListener('pointercancel', ende);
    });
    z.addEventListener('dblclick', () => stelle({ [x]: SPANNE[x][2] }));
    z.addEventListener('keydown', (e) => { const um = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (um) { e.preventDefault(); stelle({ [x]: breite(x, leiste.offsetWidth + um * richtung()) }); } });
    fest[x].addEventListener('change', () => stelle());
  }
  stelle();
  return {
    fest: (x) => fest[x].matches, zu: (x) => s[`${x}Zu`],
    klappe: (x, zu = !s[`${x}Zu`]) => stelle({ [`${x}Zu`]: zu }),
    /** Strg+Punkt: Ist etwas offen, geht alles zu, sonst kommt alles zurück. */
    beide() { const offen = !s.linksZu || (fest.rechts.matches && !s.rechtsZu); stelle({ linksZu: offen, rechtsZu: offen }); },
    tausche: () => stelle({ getauscht: !s.getauscht }), beiWechsel: (f) => melder.push(f),
  };
}

/** Zeichen der Menüzeilen, die keine Kartenart sind. */
const BILDER = {
  uhr: 'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2', review: 'M4 5h16v14H4zM8 12l3 3 5-6', eingang: 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5', alle: 'M4 6h16M4 12h16M4 18h16', jetzt: 'M12 3v18M5 10l7-7 7 7', spieler: 'M9 5a3 3 0 1 0 .1 0M3 19q0-6 6-6t6 6M16 6a3 3 0 0 1 0 5M18 14q3 1 3 5',
  druck: 'M7 9V3h10v6M4 9h16v8h-3M4 9v8h3M7 14h10v7H7z', auge: 'M2 12q10-13 20 0-10 13-20 0M12 10a2 2 0 1 0 .1 0', zu: 'M2 12q10-13 20 0-10 13-20 0M4 20L20 4', korb: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', zwei: 'M4 4h10v12H4zM10 8h10v12H10z',
};
/** Eine Zeile der Leiste: Zeichen, Name, Zahl. */
export const menuezeile = ({ k, name, bild, zahl, marke, hier, tu, klasse = '', id }) => el('button', { className: `sammlung ${klasse}`.trim(), 'data-k': k, 'aria-current': String(!!hier), ...(id ? { id } : {}), onclick: tu },
  zeichen(BILDER[bild] ?? bild), el('span', {}, name), ' ', zahl == null ? null : el('small', {}, String(zahl)), marke ? el('b', { className: 'stehtzahl', title: marke[1] }, String(marke[0])) : null);
