// Das Regelwerk im Kasten: Listen mit Filtern, Gegner, Schauplätze, Gegenstände, Loot, Encounter und die verteilte Beute.
// Gelesen wird wie auf der Karte, geändert erst nach „Bearbeiten“. Jedes Feld speichert von selbst und fasst nur seine Stelle an.
import { hole } from './speicher.js';
import { schreibeStelle, speichere } from './abgleich.js';
import { schreibe, symbol, el } from './eintrag.js';
import { setzeFeld } from './akte.js';
import { alsBild, gibDatei } from './fuerspieler.js';
import { legeDazu, neueHand, neuerPfad } from './haende.js';
import { faehigkeit, gegenstand, gegner, liesRegel, nachschlagen, punkteVon, schauplatz } from './kampf.js';
import { ATTRIBUTE, BEUTE_MAX, DISTANZEN, FAEHIGKEITSARTEN, KATEGORIEN, ORTSTYPEN, REGELWERK, TYPEN, ZUSTAENDE, aendereRegel, beuteAus, beuteText, istAusruestung, istRegelwerk, istWaffe, neueRegel, pruefeLoot, standAus, werteZeile, wuerfelAus, ziehe } from './regeln.js';
import { fenster } from './zeit.js';
import { tue } from './zurueck.js';

export const REGELLISTEN = [['gegner', 'Gegner', 'statblock', 'Neuer Gegner'], ['schauplaetze', 'Schauplätze', 'schauplatz', 'Neuer Schauplatz'], ['gegenstaende', 'Gegenstände', 'gegenstand', 'Neuer Gegenstand'], ['loottabellen', 'Loot-Tabellen', 'loot', 'Neue Loot-Tabelle']];
const ganz = (t) => { const n = Number.parseInt(t, 10); return Number.isFinite(n) ? n : null; };
const deutsch = (a, b) => a.localeCompare(b, 'de', { numeric: true });
const klein = (t) => String(t ?? '').toLocaleLowerCase('de');
const kennung = () => crypto.randomUUID().slice(0, 8);
const heute = () => new Date().toLocaleDateString('sv');

/** f: da() Map Pfad -> Eintrag (Welt und Regelwerk, auch Gelöschtes), welt(), oeffne(pfad), gehe(was, wert), zeige(). */
export function regelakte(f) {
  let bearbeitet = null; // Pfad, der gerade im Formular steht
  const auf = new Set(), filter = {}, gezogen = new Map(); // gezogen: Loot-Tabelle -> [{ wurf, summe, ziel }]
  const lebt = (p) => { const x = f.da().get(p); return x && !x.tot ? x : null; };
  const alle = (art) => [...f.da().values()].filter((x) => x.art === art && !x.tot).sort((a, b) => deutsch(a.name, b.name));
  const n = () => nachschlagen((p) => lebt(p)?.roh);
  const o_ = (x) => liesRegel(x.pfad, x.roh);
  const beuteDatei = () => `${f.welt()}/beute/verteilt.md`;

  // ---- Felder: speichern beim Tippen nach kurzer Pause und beim Verlassen ----
  const offen = new Set();
  addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && offen.forEach((s) => s()));
  const setze = (pfad, tu) => schreibeStelle(pfad, (t) => aendereRegel(t, tu), (t) => t);
  const klick = (pfad, tu) => tue([pfad], () => setze(pfad, tu));
  function feld(pfad, k, name, wert, tu, { lang = false, wahl = null, zahl = false, platz = '', breit = false, liste = null } = {}) {
    const start = wert ?? '', i = wahl ? el('select', { 'aria-label': name, 'data-k': `r:${k}` }, ...wahl.map((w) => { const [v, t] = Array.isArray(w) ? w : [w, w || '—']; return el('option', { value: v }, t); })) : el(lang ? 'textarea' : 'input', { 'aria-label': name, 'data-k': `r:${k}`, placeholder: platz, autocomplete: 'off', ...(lang ? { rows: Math.min(14, Math.max(2, Math.ceil(String(start).length / 70) + String(start).split('\n').length - 1)) } : {}), ...(zahl ? { inputMode: 'numeric' } : {}) });
    i.value = String(start);
    if (liste) i.setAttribute('list', liste);
    let zuletzt = i.value, uhr = null;
    const sichere = async () => { clearTimeout(uhr); offen.delete(sichere); if (i.value === zuletzt) return; zuletzt = i.value; const w = i.value.trim(); await setze(pfad, (o) => tu(o, zahl ? ganz(w) : w)); };
    i.addEventListener('input', () => { offen.add(sichere); clearTimeout(uhr); uhr = setTimeout(sichere, 500); });
    if (wahl) i.addEventListener('change', async () => { i.blur(); await sichere(); f.zeige(); });
    else i.addEventListener('blur', async () => { await sichere(); f.zeige(); });
    if (!lang && !wahl) i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') i.blur(); });
    return el('label', { className: `rfeld${lang || breit ? ' breit' : ''}${zahl ? ' zahl' : ''}` }, el('span', {}, name), i);
  }
  const knopf = (k, text, tu, mehr = {}) => el('button', { 'data-k': `r:${k}`, onclick: tu, ...mehr }, text);
  const schalter = (k, text, an, tu) => knopf(k, text, tu, { 'aria-pressed': String(!!an) });
  const teil = (titel, ...kinder) => el('section', { className: 'aktenteil', 'data-gruppe': titel }, titel ? el('h3', {}, titel) : null, ...kinder);
  const formular = (x, ...kinder) => el('div', { className: 'regelform', 'data-pfad': x.pfad }, ...kinder);
  const knoepfe = (x, ...mehr) => el('div', { className: 'chips regeltun' }, knopf('bearbeiten', bearbeitet === x.pfad ? 'Fertig' : 'Bearbeiten', () => { bearbeitet = bearbeitet === x.pfad ? null : x.pfad; f.zeige(); }, { className: bearbeitet === x.pfad ? 'haupt' : '' }), ...mehr);
  const geprueft = (x, o) => schalter('geprueft', 'Mit dem Buch verglichen', o.geprueft, () => klick(x.pfad, (y) => { y.geprueft = !y.geprueft; }));
  const verschiebe = (liste, i, um) => { const j = i + um; if (j >= 0 && j < liste.length) [liste[i], liste[j]] = [liste[j], liste[i]]; };

  async function kopie(pfad, name, mehr = () => {}) {
    const x = lebt(pfad), neu = neuerPfad(istRegelwerk(pfad) ? REGELWERK : f.welt(), x.art, name);
    let t = aendereRegel(x.roh, (o) => { o.name = name; if ('geprueft' in o) o.geprueft = false; if (o.kategorie) { o.eigen = true; o.nr = null; } mehr(o); });
    if (x.art === 'encounter') t = aendereRegel(t, (o) => { for (const g of o.gruppen) for (const m of g.gegner) m.id = kennung(); for (const c of o.countdowns) c.id = kennung(); });
    await speichere(neu, t);
    return neu;
  }
  const eigeneKopie = (x) => knopf('kopie', x.art === 'encounter' ? 'Duplizieren' : 'Eigene Kopie', async () => { let p = null; await tue([], async () => { p = await kopie(x.pfad, `${x.name} (${x.art === 'encounter' ? 'Kopie' : 'eigen'})`); }, () => [p]); bearbeitet = p; f.oeffne(p); });

  // ---- Auswahl: eine Liste mit Suche und Filtern in einem Fenster ----
  /** eintraege: [{ name, unter, text, werte: { Rang: 2 } }], zeile(e) liefert die Knöpfe. */
  function auswahl(titel, eintraege, knopfe, { arten = [], imText = false } = {}) {
    const wahl = {}, suche = el('input', { type: 'search', placeholder: 'Suchen …', 'aria-label': 'Suchen', autocomplete: 'off', oninput: () => male() }), zeilen = el('div', { className: 'auswahlliste' }), filterfeld = el('div', { className: 'auswahlfilter' }), zahl = el('p', { className: 'frage', role: 'status' });
    let tief = false;
    function male() {
      const s = klein(suche.value.trim()), t = eintraege.filter((e) => arten.every((a) => !wahl[a] || String(e.werte[a]) === wahl[a]) && (!s || klein(e.name).includes(s) || klein(e.unter).includes(s) || (tief && klein(e.text).includes(s)))).sort((a, b) => Number(!klein(a.name).startsWith(s)) - Number(!klein(b.name).startsWith(s)) || deutsch(a.name, b.name));
      zahl.textContent = t.length > 80 ? `${t.length} passen, gezeigt sind 80. Such genauer.` : t.length === 1 ? '1 passt' : `${t.length} passen`;
      zeilen.replaceChildren(...t.slice(0, 80).map((e) => el('div', { className: 'auswahlzeile' }, el('div', {}, el('b', {}, e.name), el('small', {}, e.unter), e.vorschau?.()), el('div', { className: 'chips' }, ...knopfe(e, zu)))));
    }
    filterfeld.append(...arten.map((a) => { const werte = [...new Set(eintraege.map((e) => e.werte[a]).filter((w) => w != null && w !== ''))].map(String).sort(deutsch), w = el('select', { 'aria-label': a, onchange: () => { wahl[a] = w.value; male(); } }, el('option', { value: '' }, `${a}: alle`), ...werte.map((v) => el('option', { value: v }, a === 'Rang' ? `Rang ${v}` : v))); return w; }),
      ...(imText ? [el('button', { 'aria-pressed': 'false', onclick: (ev) => { tief = !tief; ev.currentTarget.setAttribute('aria-pressed', String(tief)); male(); } }, 'Auch im Text suchen')] : []));
    const { zu } = fenster(titel, el('div', { className: 'zeitinhalt auswahlfenster' }, suche, filterfeld, zahl, zeilen));
    male();
    if (!matchMedia('(pointer: coarse)').matches) suche.focus();
  }
  const statbloecke = () => { const folge = new Set(alle('statblock').map((x) => o_(x).phase2).filter(Boolean)); return alle('statblock').filter((x) => !folge.has(x.pfad)).map((x) => { const o = o_(x); return { pfad: x.pfad, o, name: o.name, unter: `Rang ${o.rang} ${o.typ}${o.sg ? ` · SG ${o.sg}` : ''}`, text: x.text, werte: { Rang: o.rang, Typ: o.typ } }; }); };
  const gegenstaende = () => alle('gegenstand').map((x) => { const o = o_(x); return { pfad: x.pfad, o, name: o.name, unter: [o.kategorie, o.rang ? `Rang ${o.rang}` : '', werteZeile(o)].filter(Boolean).join(' · '), text: x.text, werte: { Kategorie: o.kategorie, Rang: o.rang } }; });

  // ---- Fähigkeiten ----
  /** holen(o) liefert die Liste im Objekt: die des Gegners, eines Segments oder die Merkmale eines Schauplatzes. */
  function faehigkeitenform(x, fs, holen, k, titel = 'Fähigkeiten') {
    return teil(titel, ...fs.map((y, i) => {
      const in_ = (tu) => (o, w) => { const z = holen(o)[i]; if (z) tu(z, w); }, q = `${k}:${i}`, mit = (tu) => klick(x.pfad, (o) => tu(holen(o)));
      return el('div', { className: 'faehigkeitform' }, el('div', { className: 'rreihe' },
        feld(x.pfad, `${q}n`, 'Name', y.name, in_((z, w) => { z.name = w || 'Ohne Namen'; }), { breit: true }), feld(x.pfad, `${q}a`, 'Art', y.art, in_((z, w) => { z.art = w; }), { wahl: FAEHIGKEITSARTEN }),
        feld(x.pfad, `${q}c`, 'Countdown', y.countdown?.start ?? '', in_((z, w) => { const s = w.replace(/\s/g, '').toUpperCase().replace(/D/g, 'W'); z.countdown = !s ? null : /^\d+$/.test(s) || wuerfelAus(s) ? { loop: false, name: '', ...z.countdown, start: s } : z.countdown; }), { platz: '5 oder 1W6' }),
        y.countdown ? schalter(`${q}l`, '↻ Schleife', y.countdown.loop, () => mit((l) => { l[i].countdown.loop = !l[i].countdown.loop; })) : null),
      feld(x.pfad, `${q}t`, 'Text', y.text, in_((z, w) => { z.text = w; }), { lang: true }), feld(x.pfad, `${q}f`, 'Fragen an die Gruppe', y.fragen, in_((z, w) => { z.fragen = w; }), { breit: true }),
      el('div', { className: 'chips' }, knopf(`${q}h`, '↑', () => mit((l) => verschiebe(l, i, -1)), { disabled: !i, 'aria-label': `${y.name} nach oben` }), knopf(`${q}r`, '↓', () => mit((l) => verschiebe(l, i, 1)), { disabled: i === fs.length - 1, 'aria-label': `${y.name} nach unten` }), knopf(`${q}w`, 'Entfernen', () => mit((l) => l.splice(i, 1))), y.aus ? el('small', { className: 'frage' }, `aus ${y.aus}`) : null));
    }), el('div', { className: 'chips' }, knopf(`${k}neu`, `+ ${titel === 'Merkmale' ? 'Merkmal' : 'Fähigkeit'}`, () => klick(x.pfad, (o) => holen(o).push({ name: titel === 'Merkmale' ? 'Neues Merkmal' : 'Neue Fähigkeit', art: 'Aktion', text: '', fragen: '', countdown: null, aus: '' }))), knopf(`${k}bib`, 'Übernehmen aus …', () => bibliothek(x, holen))));
  }
  function bibliothek(x, holen) {
    const quelle = (art) => alle(art).filter((y) => y.pfad !== x.pfad).flatMap((y) => { const o = o_(y); return [...o.faehigkeiten.map((z) => [z, o.name]), ...(o.segmente ?? []).flatMap((s) => s.faehigkeiten.map((z) => [z, `${o.name}, ${s.name}`]))].map(([z, aus]) => ({ z, aus, name: z.name, unter: `${z.art} · ${aus} · Rang ${o.rang} ${o.typ}`, text: z.text, vorschau: () => el('details', {}, el('summary', {}, 'Lesen'), faehigkeit(z)), werte: { Art: z.art, Rang: o.rang, Typ: o.typ } })); });
    auswahl('Fähigkeit übernehmen', quelle(x.art === 'schauplatz' ? 'schauplatz' : 'statblock'), ({ z, aus }) => [el('button', { onclick: async (ev) => { const b = ev.currentTarget; await klick(x.pfad, (o) => holen(o).push({ ...structuredClone(z), aus })); b.textContent = 'Übernommen ✓'; } }, 'Übernehmen')], { arten: ['Art', 'Typ', 'Rang'], imText: true });
  }

  // ---- Gegner ----
  const leer = standAus('');
  function statblockSeite(x) {
    const o = o_(x), p = x.pfad, kt = n().kette(p), vorher = alle('statblock').find((y) => o_(y).phase2 === p);
    const genutzt = alle('encounter').filter((y) => y.roh.includes(`- ${p} |`)), personen = alle('person').filter((y) => (y.felder.werte ?? '').split('|').some((w) => w.trim() === p));
    const kopf = knoepfe(x, eigeneKopie(x), geprueft(x, o));
    const verweise = [vorher && ['Phase davor', vorher], kt[1] && ['Nächste Phase', lebt(kt[1].pfad)], ...genutzt.map((y) => ['Encounter', y]), ...personen.map((y) => ['Werte von', y])].filter(Boolean);
    const unten = verweise.length ? teil('Kommt vor in', el('div', { className: 'chips' }, ...verweise.map(([w, y]) => el('button', { 'data-art': y.art, 'data-k': `r:v:${y.pfad}`, onclick: () => f.oeffne(y.pfad) }, symbol(y.art), `${w}: ${y.name}`)))) : null;
    if (bearbeitet !== p) return [kopf, gegner({ lesen: true, key: p, titel: '', kt: [o], stand: leer, offen: true, tu: () => {} }), unten];
    const s = (k, name, opt) => feld(p, k, name, o[k], (y, w) => { y[k] = w; }, opt), z = { zahl: true };
    return [kopf, formular(x, el('div', { className: 'rreihe' }, s('rang', 'Rang', { wahl: ['1', '2', '3', '4'] }), s('typ', 'Typ', { wahl: Object.keys(TYPEN) }), s('zusatz', 'Zusatz', { platz: '(3/TP)' }), s('sg', 'SG', z), s('schwelleM', '1. Schwelle', z), s('schwelleS', '2. Schwelle', z), s('tp', 'Treffer', z), s('stress', 'Stress', z)),
      el('div', { className: 'rreihe' }, s('angriff', 'Angriff', { platz: '+2' }), s('waffe', 'Waffe'), s('reichweite', 'Reichweite', { liste: 'rw-liste' }), s('schaden', 'Schaden', { platz: '1W8+3 phy' }), s('erfahrungen', 'Erfahrungen', { breit: true }), distanzliste()),
      s('beschreibung', 'Beschreibung', { lang: true }), s('ziele', 'Ziele und Taktiken', { lang: true }),
      feld(p, 'phase2', 'Nächste Phase', o.phase2, (y, w) => { y.phase2 = w; }, { wahl: [['', 'keine'], ...alle('statblock').filter((y) => y.pfad !== p).map((y) => [y.pfad, y.name])] }),
      faehigkeitenform(x, o.faehigkeiten, (y) => y.faehigkeiten, 'f'),
      o.typ === 'Koloss' || o.segmente.length ? segmentform(x, o) : null,
      s('notiz', 'Notiz', { lang: true }), el('div', { className: 'rreihe' }, s('tags', 'Schlagwörter', { breit: true }), s('groesse', 'Größe'), s('englisch', 'Englischer Name'), s('quelle', 'Quelle', { platz: 'GRW S. 210' }))), unten];
  }
  const distanzliste = () => el('datalist', { id: 'rw-liste' }, ...DISTANZEN.map((d) => el('option', { value: d })));
  function segmentform(x, o) {
    return el('div', { className: 'segmentform' }, ...o.segmente.map((s, i) => {
      const g = (k, name, opt) => feld(x.pfad, `s${i}${k}`, name, s[k], (y, w) => { if (y.segmente[i]) y.segmente[i][k] = k === 'anzahl' ? Math.max(1, w ?? 1) : w; }, opt), z = { zahl: true };
      return el('section', { className: 'aktenteil segmentkasten' }, el('h3', {}, `Segment: ${s.name}`), el('div', { className: 'rreihe' }, g('name', 'Name', { breit: true }), g('anzahl', 'Anzahl', z), g('sg', 'SG', z), g('tp', 'Treffer', { zahl: true, platz: 'leer: immun' }), g('hinweis', 'Hinweis'), g('angriff', 'Angriff'), g('waffe', 'Waffe'), g('reichweite', 'Reichweite'), g('schaden', 'Schaden'), g('angrenzend', 'Grenzt an', { breit: true })),
        faehigkeitenform(x, s.faehigkeiten, (y) => y.segmente[i]?.faehigkeiten ?? [], `s${i}f`), el('div', { className: 'chips' }, knopf(`s${i}hoch`, 'Segment nach oben', () => klick(x.pfad, (y) => verschiebe(y.segmente, i, -1)), { disabled: !i }), knopf(`s${i}weg`, 'Segment entfernen', () => klick(x.pfad, (y) => y.segmente.splice(i, 1)))));
    }), el('div', { className: 'chips' }, knopf('segneu', '+ Segment', () => klick(x.pfad, (y) => y.segmente.push({ name: 'Neues Segment', anzahl: 1, sg: 14, tp: 5, hinweis: '', angriff: '', waffe: '', reichweite: '', schaden: '', angrenzend: '', faehigkeiten: [] })))));
  }

  // ---- Schauplatz ----
  function schauplatzSeite(x) {
    const o = o_(x), p = x.pfad, kopf = knoepfe(x, eigeneKopie(x), geprueft(x, o));
    if (bearbeitet !== p) return [kopf, schauplatz(o)];
    const s = (k, name, opt) => feld(p, k, name, o[k], (y, w) => { y[k] = w; }, opt);
    return [kopf, formular(x, el('div', { className: 'rreihe' }, s('rang', 'Rang', { wahl: ['1', '2', '3', '4'] }), s('typ', 'Typ', { wahl: ORTSTYPEN }), s('sg', 'SG'), s('quelle', 'Quelle'), s('englisch', 'Englischer Name')), s('beschreibung', 'Beschreibung', { lang: true }), s('anregungen', 'Anregungen', { lang: true }), s('gegner', 'Mögliche Gegner', { lang: true }), faehigkeitenform(x, o.faehigkeiten, (y) => y.faehigkeiten, 'f', 'Merkmale'), s('notiz', 'Notiz', { lang: true }))];
  }

  // ---- Gegenstand und Beute ----
  const liesBeute = () => beuteAus(lebt(beuteDatei())?.roh);
  const setzeBeute = (tu) => { const p = beuteDatei(); return tue([p], async () => { const t = (await hole(p))?.text, o = beuteAus(t); tu(o); await speichere(p, beuteText(t, o)); }); };
  /** dinge: [{ ziel, name }]. fertig() läuft nach dem Ausgeben. */
  function gibAus(dinge, fertig = () => {}) {
    const b = liesBeute(), wer = [...new Set([...b.gruppe, ...b.zeilen.map((z) => z.an)])].sort(deutsch), verbrauch = dinge.length === 1 && n().von(dinge[0].ziel, 'gegenstand')?.kategorie === 'Verbrauchsgut';
    let an = wer.length === 1 ? wer[0] : '', anzahl = 1;
    const namen = el('div', { className: 'chips', role: 'group', 'aria-label': 'Wer bekommt es?' }), neu = el('input', { placeholder: 'Anderer Name', 'aria-label': 'Anderer Name', autocomplete: 'off', oninput: () => { an = neu.value.trim(); male(); } }), notiz = el('input', { placeholder: 'Woher, z. B. Truhe im Keller', 'aria-label': 'Woher', autocomplete: 'off' });
    const zahl = el('b', {}), weniger = el('button', { 'aria-label': 'Weniger', onclick: () => { anzahl = Math.max(1, anzahl - 1); male(); } }, '−'), mehr = el('button', { 'aria-label': 'Mehr', onclick: () => { anzahl = Math.min(verbrauch ? BEUTE_MAX : 99, anzahl + 1); male(); } }, '+'), hinweis = el('p', { className: 'hinweis' });
    const los = el('button', { className: 'haupt', onclick: async () => { const t = an; zu(); await setzeBeute((o) => { if (!o.gruppe.includes(t)) o.gruppe.push(t); for (const d of dinge) o.zeilen.push({ datum: heute(), an: t, anzahl, ziel: d.ziel, name: d.name, notiz: notiz.value }); }); fertig(); f.zeige(); } });
    function male() {
      namen.replaceChildren(...wer.map((w) => el('button', { 'aria-pressed': String(w === an), onclick: () => { an = w; neu.value = ''; male(); } }, w)));
      zahl.textContent = String(anzahl); los.disabled = !an; los.textContent = an ? `An ${an} geben` : 'Wer bekommt es?';
      const hat = verbrauch && an ? b.zeilen.filter((z) => z.an === an && z.ziel === dinge[0].ziel).reduce((s, z) => s + z.anzahl, 0) : 0;
      hinweis.textContent = hat + anzahl > BEUTE_MAX ? `${an} hat laut Liste schon ${hat}. Erlaubt sind ${BEUTE_MAX} gleiche.` : ''; hinweis.hidden = !hinweis.textContent;
    }
    const { zu } = fenster('Ausgeben', el('div', { className: 'zeitinhalt' }, el('p', {}, el('b', {}, dinge.map((d) => d.name).join(', '))), namen, neu, dinge.length === 1 ? el('div', { className: 'zaehler' }, 'Anzahl', weniger, zahl, mehr) : null, hinweis, notiz, los));
    male();
  }
  async function bildVon(o) {
    const daten = await alsBild(o.name, [{ name: '', bild: o.bild, text: [`*${[o.kategorie, o.rang ? `Rang ${o.rang}` : ''].filter(Boolean).join(', ')}*`, werteZeile(o) && `**${werteZeile(o)}**`, o.merkmaltext && `**${o.merkmal || 'Merkmal'}:** ${o.merkmaltext}`, o.beschreibung].filter(Boolean).join('\n\n') }]);
    await gibDatei(daten, o.name, 'png').catch(() => {});
  }
  function gegenstandSeite(x) {
    const o = o_(x), p = x.pfad, hat = liesBeute().zeilen.filter((z) => z.ziel === p);
    const kopf = knoepfe(x, knopf('aus', 'Ausgeben', () => gibAus([{ ziel: p, name: o.name }]), { className: 'haupt' }), knopf('bild', 'Als Bild sichern', () => bildVon({ ...o, bild: x.felder.bild })), eigeneKopie(x), geprueft(x, o));
    const vergeben = hat.length ? teil('Verteilt', el('ul', { className: 'beuteliste' }, ...hat.map((z) => el('li', {}, `${z.anzahl > 1 ? `${z.anzahl}× ` : ''}${z.an}, ${z.datum.split('-').reverse().join('.')}${z.notiz ? `, ${z.notiz}` : ''}`)))) : null;
    if (bearbeitet !== p) return [kopf, gegenstand(o), vergeben];
    const s = (k, name, opt) => feld(p, k, name, o[k], (y, w) => { y[k] = w; }, opt);
    return [kopf, formular(x, el('div', { className: 'rreihe' }, s('kategorie', 'Kategorie', { wahl: KATEGORIEN }), s('rang', 'Rang', { zahl: true }),
      ...(istWaffe(o.kategorie) ? [s('attribut', 'Attribut', { wahl: ['', ...ATTRIBUTE] }), s('distanz', 'Distanz', { wahl: ['', ...DISTANZEN] }), s('schaden', 'Schaden', { platz: 'W8+2 phy' }), s('fuehrung', 'Führung', { wahl: ['', 'einhändig', 'zweihändig'] }), schalter('magisch', 'magisch', o.magisch, () => klick(p, (y) => { y.magisch = !y.magisch; }))] : o.kategorie === 'Rüstung' ? [s('schwellen', 'Basisschwellen', { platz: '7 / 15' }), s('basiswert', 'Basiswert', { zahl: true })] : [])),
    istAusruestung(o.kategorie) || o.merkmal || o.merkmaltext ? s('merkmal', 'Merkmal', { breit: true }) : null, istAusruestung(o.kategorie) || o.merkmaltext ? s('merkmaltext', 'Was das Merkmal tut', { lang: true }) : null, s('beschreibung', 'Beschreibung', { lang: true }), s('notiz', 'Notiz, nur für dich', { lang: true }), s('quelle', 'Quelle', { breit: true })), vergeben];
  }
  /** Die Sammlung „Beute“. */
  function beuteSeite() {
    const b = liesBeute(), wer = [...new Set([...b.gruppe, ...b.zeilen.map((z) => z.an)])].sort(deutsch);
    const name = el('input', { placeholder: 'Name in der Gruppe', 'aria-label': 'Name in der Gruppe', autocomplete: 'off' });
    return [el('h1', { className: 'listentitel' }, 'Beute'), el('p', { className: 'frage' }, 'Was die Gruppe bekommen hat. Ausgegeben wird bei einem Gegenstand oder einer Loot-Tabelle.'),
      ...wer.map((w) => { const zeilen = b.zeilen.map((z, i) => ({ ...z, i })).filter((z) => z.an === w).reverse(); return el('section', { className: 'aktenteil', 'data-gruppe': w }, el('h3', {}, w, zeilen.length ? null : el('button', { className: 'leise', 'data-k': `r:bg:${w}`, onclick: () => setzeBeute((o) => { o.gruppe = o.gruppe.filter((y) => y !== w); }) }, 'Entfernen')), zeilen.length ? el('ul', { className: 'beuteliste' }, ...zeilen.map((z) => el('li', {}, el('span', {}, z.anzahl > 1 ? `${z.anzahl}× ` : '', lebt(z.ziel) ? el('a', { className: 'verweis', href: `#akte/${z.ziel}`, onclick: (ev) => { ev.preventDefault(); f.oeffne(z.ziel); } }, z.name) : z.name, el('small', {}, [z.datum.split('-').reverse().join('.'), z.notiz].filter(Boolean).join(', '))), el('button', { className: 'leise', 'data-k': `r:bz:${z.i}`, onclick: () => setzeBeute((o) => { const i = o.zeilen.findIndex((y) => JSON.stringify(y) === JSON.stringify(b.zeilen[z.i])); if (i >= 0) o.zeilen.splice(i, 1); }) }, 'Zurücknehmen')))) : el('p', { className: 'frage' }, 'Noch nichts.')); }),
      el('form', { className: 'stapelname', onsubmit: (ev) => { ev.preventDefault(); const w = name.value.trim(); if (w) { name.blur(); setzeBeute((o) => { if (!o.gruppe.includes(w)) o.gruppe.push(w); }); } } }, name, el('button', {}, 'In die Gruppe'))];
  }

  // ---- Loot-Tabelle ----
  function lootSeite(x) {
    const o = o_(x), p = x.pfad, w = pruefeLoot(o, (z) => !!lebt(z)), raus = gezogen.get(p) ?? [], setzeRaus = (l) => { gezogen.set(p, l); f.zeige(); }, nameVon = (z) => lebt(z)?.name ?? 'fehlt';
    let menge = 1;
    const zahl = el('b', {}, '1'), um = (d) => { menge = Math.min(10, Math.max(1, menge + d)); zahl.textContent = String(menge); }, wuerfle = (wurf) => { const neu = Array.from({ length: menge }, () => ziehe(o, wurf)); setzeRaus([...raus, ...neu]); };
    const kopf = knoepfe(x, eigeneKopie(x)), warnung = w.length ? el('ul', { className: 'lootwarnung' }, ...w.map((t) => el('li', {}, t))) : o.eintraege.length ? el('p', { className: 'frage' }, '✓ Keine Lücke, kein doppelter Wurf.') : null;
    const ziehen = el('section', { className: 'aktenteil', 'data-gruppe': 'Ziehen' }, el('h3', {}, 'Ziehen'), el('div', { className: 'zaehler' }, 'Wie oft', el('button', { 'aria-label': 'Weniger', onclick: () => um(-1) }, '−'), zahl, el('button', { 'aria-label': 'Mehr', onclick: () => um(1) }, '+')),
      el('div', { className: 'chips' }, ...o.wuerfel.map((y, i) => knopf(`w${i}`, `${y.name ? `${y.name}: ` : ''}${y.wurf}`, () => wuerfle(y.wurf), { className: 'wurfknopf', disabled: !wuerfelAus(y.wurf) })), o.eintraege.length ? knopf('zufall', 'Irgendeiner', () => wuerfle('')) : null),
      raus.length ? el('ul', { className: 'gezogen' }, ...raus.map((g, i) => el('li', {}, el('span', { className: 'wurf' }, g.summe == null ? '—' : String(g.summe)), el('span', {}, g.ziel ? el('a', { className: 'verweis', href: `#akte/${g.ziel}`, onclick: (ev) => { ev.preventDefault(); f.oeffne(g.ziel); } }, nameVon(g.ziel)) : 'Kein Eintrag für diesen Wurf', el('small', {}, g.augen.length > 1 ? g.augen.join(' + ') : '', g.ausgegeben ? ' ausgegeben ✓' : '')),
        el('div', { className: 'chips' }, g.ziel && !g.ausgegeben ? knopf(`g${i}a`, 'Ausgeben', () => gibAus([{ ziel: g.ziel, name: nameVon(g.ziel) }], () => { g.ausgegeben = true; })) : null, g.ausgegeben ? null : knopf(`g${i}n`, 'Neu würfeln', () => { raus[i] = ziehe(o, g.wurf); setzeRaus([...raus]); }), knopf(`g${i}w`, 'Weg', () => setzeRaus(raus.filter((_, j) => j !== i))))))) : null,
      raus.some((g) => g.ziel) ? el('div', { className: 'chips' }, knopf('stapel', 'Als Stapel auf die Playmat', async (ev) => { const b = ev.currentTarget, karten = [...new Set(raus.map((g) => g.ziel).filter(Boolean))]; let h = null; await tue((await matten()), async () => { h = await neueHand(`Beute ${new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}`, [karten], f.welt()); }, () => [h]); b.textContent = 'Liegt bereit ✓'; b.disabled = true; }), knopf('leeren', 'Alles weg', () => setzeRaus([]))) : null);
    const matten = async () => [...f.da().values()].filter((y) => y.art === 'playmat' && !y.tot).map((y) => y.pfad);
    const bereich = (e) => (e.von == null ? '–' : e.bis != null && e.bis !== e.von ? `${e.von}–${e.bis}` : String(e.von));
    if (bearbeitet !== p) return [kopf, o.beschreibung ? el('p', {}, o.beschreibung) : null, warnung, ziehen, teil('Einträge', el('ol', { className: 'lootliste' }, ...o.eintraege.map((e) => el('li', {}, el('span', { className: 'wurf' }, bereich(e)), lebt(e.ziel) ? el('a', { className: 'verweis', href: `#akte/${e.ziel}`, onclick: (ev) => { ev.preventDefault(); f.oeffne(e.ziel); } }, nameVon(e.ziel)) : el('span', {}, 'fehlt')))), o.quelle ? el('p', { className: 'gunter' }, o.quelle) : null)];
    return [kopf, warnung, formular(x, feld(p, 'beschreibung', 'Beschreibung', o.beschreibung, (y, t) => { y.beschreibung = t; }, { lang: true }),
      teil('Würfel', ...o.wuerfel.map((y, i) => el('div', { className: 'rreihe' }, feld(p, `wn${i}`, 'Wofür', y.name, (z, t) => { if (z.wuerfel[i]) z.wuerfel[i].name = t; }), feld(p, `ww${i}`, 'Würfel', y.wurf, (z, t) => { if (z.wuerfel[i]) z.wuerfel[i].wurf = t.toUpperCase().replace(/D/g, 'W').replace(/\s/g, ''); }, { platz: '2W12' }), knopf(`wx${i}`, 'Entfernen', () => klick(p, (z) => z.wuerfel.splice(i, 1))))), el('div', { className: 'chips' }, knopf('wneu', '+ Würfel', () => klick(p, (z) => z.wuerfel.push({ name: '', wurf: '1W12' }))))),
      teil('Einträge', ...o.eintraege.map((e, i) => el('div', { className: 'rreihe lootzeile' }, feld(p, `ev${i}`, 'Von', e.von, (z, t) => { const y = z.eintraege[i]; if (!y) return; if (y.bis == null || y.bis === y.von || (t ?? 0) > y.bis) y.bis = t; y.von = t; }, { zahl: true }), feld(p, `eb${i}`, 'Bis', e.bis, (z, t) => { if (z.eintraege[i]) z.eintraege[i].bis = t ?? z.eintraege[i].von; }, { zahl: true }), el('b', {}, nameVon(e.ziel)), knopf(`ex${i}`, 'Entfernen', () => klick(p, (z) => z.eintraege.splice(i, 1))))),
        el('div', { className: 'chips' }, knopf('eneu', '+ Gegenstand', () => auswahl('Gegenstand in die Tabelle', gegenstaende(), (g) => [el('button', { onclick: async (ev) => { const b = ev.currentTarget; await klick(p, (z) => { const nr = Math.max(0, ...z.eintraege.map((y) => y.bis ?? y.von ?? 0)) + 1; z.eintraege.push({ von: nr, bis: nr, ziel: g.pfad }); }); b.textContent = 'Dabei ✓'; } }, 'Dazu')], { arten: ['Kategorie', 'Rang'] })))))];
  }

  // ---- Encounter ----
  function encounterSeite(x) {
    const o = o_(x), p = x.pfad, nach = n(), vor = new Map(alle('statblock').map((y) => [o_(y).phase2, y.pfad]).filter(([z]) => z)), kp = punkteVon(o, nach, vor), mit = (tu) => klick(p, tu);
    const gesamt = o.gruppen.reduce((s, g) => s + g.gegner.length, 0), zaehler = (k, name, wert, min, max) => el('div', { className: 'zaehler' }, name, knopf(`${k}-`, '−', () => mit((y) => { y[k] = Math.max(min, y[k] - 1); }), { disabled: wert <= min, 'aria-label': `${name} weniger` }), el('b', {}, String(wert)), knopf(`${k}+`, '+', () => mit((y) => { y[k] = Math.min(max, y[k] + 1); }), { disabled: wert >= max, 'aria-label': `${name} mehr` }));
    const gname = (m) => m.name || nach.name(m.pfad) || 'fehlt';
    const gegnerzeile = (g, gi, m, mi) => {
      const sb = nach.kette(m.pfad)[0], person = nach.istPerson(m.pfad), k = `m${m.id}`, finde = (y) => y.gruppen.flatMap((z) => z.gegner).find((z) => z.id === m.id), offen_ = auf.has(m.id);
      return el('div', { className: 'gegnerzeile' }, el('div', { className: 'gegnerkopf' }, knopf(k, `${offen_ ? '▾' : '▸'} ${gname(m)}`, () => { offen_ ? auf.delete(m.id) : auf.add(m.id); f.zeige(); }, { className: 'gname', 'aria-expanded': String(offen_) }), el('small', {}, [sb ? `${sb.name !== gname(m) ? `${sb.name}, ` : ''}Rang ${sb.rang} ${sb.typ}` : 'Statblock fehlt', person && 'Person', m.gerufen && 'herbeigerufen', ...m.start.map((z) => ZUSTAENDE[z])].filter(Boolean).join(' · ')), knopf(`${k}x`, '✕', () => mit((y) => { for (const z of y.gruppen) z.gegner = z.gegner.filter((a) => a.id !== m.id); }), { 'aria-label': `${gname(m)} entfernen`, className: 'leise' })),
        offen_ ? el('div', { className: 'gegnermehr' }, person ? null : feld(p, `${k}n`, 'Name im Kampf', m.name, (y, w) => { const z = finde(y); if (z) z.name = w; }, { platz: sb?.name ?? '' }),
          el('div', { className: 'chips' }, schalter(`${k}g`, 'Herbeigerufen, zählt nicht', m.gerufen, () => mit((y) => { const z = finde(y); z.gerufen = !z.gerufen; })), ...Object.entries(ZUSTAENDE).map(([z, t]) => schalter(`${k}${z}`, `Beginnt ${t.toLowerCase()}`, m.start.includes(z), () => mit((y) => { const a = finde(y); a.start = a.start.includes(z) ? a.start.filter((b) => b !== z) : [...a.start, z]; })))),
          el('div', { className: 'chips' }, o.gruppen.length > 1 ? el('select', { 'aria-label': 'In eine andere Gruppe', 'data-k': `r:${k}v`, onchange: (ev) => { const ziel = Number(ev.target.value); ev.target.blur(); mit((y) => { const z = finde(y); for (const a of y.gruppen) a.gegner = a.gegner.filter((b) => b.id !== m.id); y.gruppen[ziel]?.gegner.push(z); }); } }, ...o.gruppen.map((z, i) => el('option', { value: String(i), selected: i === gi }, z.name))) : null,
            person ? null : knopf(`${k}d`, 'Verdoppeln', () => mit((y) => { const z = y.gruppen[gi].gegner; z.splice(mi + 1, 0, { ...structuredClone(m), id: kennung(), name: '' }); benenne(z, m.pfad, sb?.name); })),
            person ? null : knopf(`${k}i`, 'Ist …', () => istPerson(x, m), { title: 'Mit einer vorhandenen Person verknüpfen' }), person ? null : knopf(`${k}p`, 'Wird neue Person', () => werdePerson(x, m, gname(m))), knopf(`${k}o`, person ? 'Person öffnen' : 'Statblock öffnen', () => f.oeffne(m.pfad)))) : null);
    };
    return [el('div', { className: 'chips regeltun' }, knopf('tischauf', 'Kampf auf den Tisch', () => tue([], () => legeDazu(p)), { className: 'haupt' }), eigeneKopie(x)),
      formular(x, el('div', { className: 'kpkasten' }, el('p', { className: `kpunkte${kp.ausgegeben > kp.gesamt ? ' drueber' : ''}` }, el('b', {}, `${kp.ausgegeben} von ${kp.gesamt}`), ' Kampfpunkten', kp.ohne ? `, dazu ${kp.ohne} ohne Wert (Koloss)` : '', kp.gerufen ? `, ${kp.gerufen} herbeigerufen` : ''),
        el('p', { className: 'gunter' }, [`Basis ${kp.basis}`, ...kp.mods.map(([t, z]) => `${z > 0 ? '+' : '−'}${Math.abs(z)} ${t}`)].join(', ')), kp.teile.length ? el('p', { className: 'gunter' }, kp.teile.join(', ')) : null,
        el('div', { className: 'rreihe' }, zaehler('sc', 'SC', o.sc, 1, 8), zaehler('stufe', 'Stufe', o.stufe, 1, 10)),
        el('div', { className: 'chips' }, schalter('leichter', 'Leichter oder kürzer −1', o.leichter, () => mit((y) => { y.leichter = !y.leichter; })), schalter('schaden', 'Alle +1W4 Schaden −2', o.schaden, () => mit((y) => { y.schaden = !y.schaden; })), schalter('schwerer', 'Gefährlicher oder länger +2', o.schwerer, () => mit((y) => { y.schwerer = !y.schwerer; })))),
      el('div', { className: 'rreihe' }, feld(p, 'schauplatz', 'Schauplatz', o.schauplatz, (y, w) => { y.schauplatz = w; }, { wahl: [['', 'keiner'], ...alle('schauplatz').map((y) => [y.pfad, `${y.name} (Rang ${o_(y).rang})`])], breit: true }), feld(p, 'ordner', 'Ordner', o.ordner, (y, w) => { y.ordner = w; }, { liste: 'ordner-liste', platz: 'z. B. Todeshaus' }), el('datalist', { id: 'ordner-liste' }, ...[...new Set(alle('encounter').map((y) => y.felder.ordner).filter(Boolean))].map((t) => el('option', { value: t })))),
      ...o.gruppen.map((g, gi) => el('section', { className: 'aktenteil', 'data-gruppe': g.name }, el('div', { className: 'rreihe gruppenkopf' }, feld(p, `g${gi}`, 'Gruppe', g.name, (y, w) => { if (y.gruppen[gi]) y.gruppen[gi].name = w || `Gruppe ${gi + 1}`; }, { breit: true }), knopf(`g${gi}add`, '+ Gegner', () => waehleGegner(x, gi)), g.gegner.length ? null : knopf(`g${gi}weg`, 'Gruppe entfernen', () => mit((y) => y.gruppen.splice(gi, 1)))), ...g.gegner.map((m, mi) => gegnerzeile(g, gi, m, mi)), g.gegner.length ? null : el('p', { className: 'frage' }, 'Noch leer.'))),
      el('div', { className: 'chips' }, knopf('gneu', '+ Gruppe', () => mit((y) => y.gruppen.push({ name: `Gruppe ${y.gruppen.length + 1}`, gegner: [] }))), gesamt || o.gruppen.length ? null : knopf('erste', '+ Gegner', async () => { await mit((y) => y.gruppen.push({ name: 'Gruppe 1', gegner: [] })); waehleGegner(x, 0); }, { className: 'haupt' })),
      teil('Countdowns', ...o.countdowns.map((c, i) => el('div', { className: 'rreihe' }, feld(p, `c${i}n`, 'Name', c.name, (y, w) => { if (y.countdowns[i]) y.countdowns[i].name = w || 'Countdown'; }, { breit: true }), feld(p, `c${i}s`, 'Start', c.start, (y, w) => { const s = w.replace(/\s/g, '').toUpperCase().replace(/D/g, 'W'); if (y.countdowns[i] && (/^\d+$/.test(s) || wuerfelAus(s))) y.countdowns[i].start = s; }, { platz: '6 oder 1W8' }), schalter(`c${i}l`, '↻ Schleife', c.loop, () => mit((y) => { y.countdowns[i].loop = !y.countdowns[i].loop; })), knopf(`c${i}x`, 'Entfernen', () => mit((y) => y.countdowns.splice(i, 1))))), el('div', { className: 'chips' }, knopf('cneu', '+ Countdown', () => mit((y) => y.countdowns.push({ name: 'Neuer Countdown', start: '6', loop: false, id: kennung() }))))),
      feld(p, 'notiz', 'Notiz', o.rest.find(([t]) => t === 'Notiz')?.[1] ?? '', (y, w) => { const i = y.rest.findIndex(([t]) => t === 'Notiz'); if (i < 0) { if (w) y.rest.push(['Notiz', w]); } else if (w) y.rest[i][1] = w; else y.rest.splice(i, 1); }, { lang: true, platz: 'Auslöser, Taktik, was danach passiert' }))];
  }
  /** Mehrere vom selben Schlag bekommen Nummern. Eigene Namen bleiben. */
  function benenne(liste, pfad, name) {
    const gleiche = liste.filter((m) => m.pfad === pfad && (!m.name || m.name.replace(/ \d+$/, '') === name));
    if (gleiche.length < 2) return;
    let nr = Math.max(0, ...gleiche.map((m) => Number(m.name.match(/ (\d+)$/)?.[1] ?? 0)));
    for (const m of gleiche) if (!/ \d+$/.test(m.name)) m.name = `${name} ${++nr}`;
  }
  function waehleGegner(x, gi) {
    const sc = o_(x).sc, personen = alle('person').filter((y) => n().werteVon(y.pfad).length).map((y) => { const s = n().kette(y.pfad)[0]; return { pfad: y.pfad, o: s, person: true, name: y.name, unter: `Person · Rang ${s.rang} ${s.typ}`, text: '', werte: { Rang: s.rang, Typ: s.typ } }; });
    const dazu = (e, zahl) => async (ev) => { const b = ev.currentTarget; await klick(x.pfad, (o) => { const g = o.gruppen[gi]; if (!g || (e.person && o.gruppen.some((z) => z.gegner.some((m) => m.pfad === e.pfad)))) return; for (let i = 0; i < zahl; i++) g.gegner.push({ pfad: e.pfad, name: '', gerufen: false, start: [], id: kennung() }); if (!e.person) benenne(o.gruppen.flatMap((z) => z.gegner), e.pfad, e.name); }); b.textContent = `+${zahl} ✓`; setTimeout(() => { b.textContent = `+${zahl}`; }, 900); };
    auswahl('Gegner dazu', [...personen, ...statbloecke()], (e) => [el('button', { onclick: dazu(e, 1) }, '+1'), e.o.typ === 'Lakai' && sc > 1 && !e.person ? el('button', { onclick: dazu(e, sc) }, `+${sc}`) : null].filter(Boolean), { arten: ['Rang', 'Typ'] });
  }
  /** Dieser Gegner ist jemand, den es schon gibt. Hat die Person noch keine Werte, bekommt sie diesen Statblock. */
  function istPerson(x, m) {
    const drin = new Set(o_(x).gruppen.flatMap((g) => g.gegner.map((y) => y.pfad)));
    auswahl('Wer ist das?', alle('person').filter((y) => !drin.has(y.pfad)).map((y) => { const s = n().werteVon(y.pfad); return { pfad: y.pfad, name: y.name, unter: [y.felder.rolle, s.length ? `Werte: ${s.map((z) => n().name(z)).join(', ')}` : 'noch ohne Werte'].filter(Boolean).join(' · '), text: '', werte: {} }; }), (e, zu) => [el('button', { onclick: async () => {
      zu();
      await tue([x.pfad, e.pfad], async () => {
        if (!n().werteVon(e.pfad).length) await speichere(e.pfad, setzeFeld((await hole(e.pfad)).text, 'kopf:werte', m.pfad));
        await setze(x.pfad, (o) => { const z = o.gruppen.flatMap((g) => g.gegner).find((y) => y.id === m.id); if (z) { z.pfad = e.pfad; z.name = ''; } });
      });
      f.zeige();
    } }, 'Nehmen')]);
  }
  async function werdePerson(x, m, name) {
    const neu = neuerPfad(f.welt(), 'person', name);
    await tue([x.pfad], async () => { await speichere(neu, schreibe({ felder: { art: 'person', name, status: 'entwurf', werte: m.pfad }, text: '' })); await setze(x.pfad, (o) => { const z = o.gruppen.flatMap((g) => g.gegner).find((y) => y.id === m.id); if (z) { z.pfad = neu; z.name = ''; } }); }, () => [neu]);
    f.oeffne(neu);
  }

  // ---- Werte an einer Person ----
  function werteblock(x) {
    const nach = n(), w = nach.werteVon(x.pfad), schreibeWerte = (l) => tue([x.pfad], async () => speichere(x.pfad, setzeFeld((await hole(x.pfad)).text, 'kopf:werte', l.join(' | '))));
    const nimm = (titel) => auswahl(titel, statbloecke(), (e, zu) => [el('button', { onclick: async () => { zu(); await schreibeWerte([...w, e.pfad]); } }, 'Nehmen')], { arten: ['Rang', 'Typ'] });
    if (!w.length) return el('section', { className: 'aktenteil leise-teil', 'data-gruppe': 'Werte' }, el('h3', {}, 'Werte'), el('div', { className: 'chips' }, knopf('werteneu', '+ Werte', () => nimm('Werte für diese Person'), { className: 'plus', title: 'Statblock für den Kampf' })));
    return el('section', { className: 'aktenteil', 'data-gruppe': 'Werte' }, el('h3', {}, 'Werte'), ...w.map((p) => el('div', { className: 'wertekasten' }, gegner({ lesen: true, person: [], key: p, titel: '', kt: nach.kette(p).slice(0, 1), stand: leer, offen: auf.has(`w${p}`), klappe: () => { auf.has(`w${p}`) ? auf.delete(`w${p}`) : auf.add(`w${p}`); f.zeige(); }, tu: () => {} }),
      el('div', { className: 'chips' }, knopf(`wa${p}`, 'Anpassen', async () => { let neu = null; const eigen = klein(nach.name(p)).startsWith(klein(x.name)); if (eigen) { bearbeitet = p; return f.oeffne(p); } await tue([x.pfad], async () => { neu = await kopie(p, x.name); await speichere(x.pfad, setzeFeld((await hole(x.pfad)).text, 'kopf:werte', w.map((y) => (y === p ? neu : y)).join(' | '))); }, () => [neu]); bearbeitet = neu; f.oeffne(neu); }, { title: 'Eigene Kopie für diese Person, das Original bleibt' }), knopf(`wo${p}`, 'Öffnen', () => f.oeffne(p)), knopf(`wx${p}`, 'Entfernen', () => schreibeWerte(w.filter((y) => y !== p)))))), el('div', { className: 'chips' }, knopf('wertemehr', '+ Weitere Werte', () => nimm('Weitere Werte, etwa eine andere Gestalt'), { className: 'plus' })));
  }

  // ---- Kampf aus dem Jetzt: wer Werte hat und gerade auf dem Tisch liegt ----
  const kaempfer = (pfade) => pfade.filter((p) => lebt(p) && ((lebt(p).art === 'person' && n().werteVon(p).length) || lebt(p).art === 'statblock'));
  async function kampfAus(pfade) {
    const name = `Kampf ${new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}`, p = neuerPfad(f.welt(), 'encounter', name);
    await tue([], async () => { await speichere(p, aendereRegel(neueRegel('encounter', name), (o) => { o.gruppen.push({ name: 'Auf dem Tisch', gegner: kaempfer(pfade).map((z) => ({ pfad: z, name: '', gerufen: false, start: [], id: kennung() })) }); })); await legeDazu(p); }, () => [p]);
    f.oeffne(p);
  }

  // ---- Listen ----
  async function lege(art, name) {
    const pfad = neuerPfad(art === 'encounter' ? f.welt() : REGELWERK, art, name);
    await tue([], () => speichere(pfad, neueRegel(art, name)), () => [pfad]);
    bearbeitet = pfad;
    return pfad;
  }
  const zeile = (x, unter) => el('button', { className: 'treffer', 'data-art': x.art, 'data-pfad': x.pfad, 'data-k': `t:${x.pfad}`, onclick: () => f.oeffne(x.pfad) }, symbol(x.art), el('span', {}, el('b', {}, x.name), el('small', {}, unter)));
  function unterzeile(x) {
    const o = o_(x);
    if (x.art === 'statblock') return `Rang ${o.rang} ${o.typ}${o.tags ? ` · ${o.tags}` : ''}`;
    if (x.art === 'schauplatz') return `Rang ${o.rang} ${o.typ}`;
    if (x.art === 'gegenstand') return [o.kategorie, o.rang ? `Rang ${o.rang}` : '', istAusruestung(o.kategorie) ? werteZeile(o) : ''].filter(Boolean).join(' · ');
    return x.art === 'loot' ? `${o.eintraege.length} Einträge` : `${o.gruppen.reduce((s, g) => s + g.gegner.length, 0)} Gegner, ${o.sc} SC, Stufe ${o.stufe}`;
  }
  function liste(k) {
    const [, titel, art, neu] = REGELLISTEN.find(([x]) => x === k), w = (filter[k] ??= {}), alles = alle(art).map((x) => ({ x, o: o_(x) }));
    const feldnamen = { gegner: [['rang', 'Rang'], ['typ', 'Typ']], schauplaetze: [['rang', 'Rang'], ['typ', 'Typ']], gegenstaende: [['kategorie', 'Kategorie'], ['rang', 'Rang']], loottabellen: [] }[k];
    let hier = alles;
    const zeilen = feldnamen.map(([a, name]) => { const werte = [...new Set(alles.map(({ o }) => o[a]).filter((v) => v != null && v !== ''))].sort((p, q) => (a === 'kategorie' ? KATEGORIEN.indexOf(p) - KATEGORIEN.indexOf(q) : deutsch(String(p), String(q)))); hier = hier.filter(({ o }) => w[a] == null || o[a] === w[a]); return el('div', { className: 'chips', role: 'group', 'aria-label': `Nach ${name} filtern` }, el('span', {}, name), ...werte.map((v) => schalter(`l:${a}:${v}`, String(v), w[a] === v, () => { w[a] = w[a] === v ? null : v; f.zeige(); }))); });
    const ungeprueft = alles.filter(({ o }) => o.geprueft === false && !o.eigen).length;
    if (w.offen) hier = hier.filter(({ o }) => !o.geprueft && !o.eigen);
    if (w.eigen) hier = hier.filter(({ o }) => o.eigen);
    return [el('h1', { className: 'listentitel' }, titel, el('small', {}, hier.length === alles.length ? String(alles.length) : `${hier.length} von ${alles.length}`)), ...zeilen,
      el('div', { className: 'chips' }, knopf('lneu', `+ ${neu}`, async () => f.oeffne(await lege(art, neu)), { className: 'plus' }), ungeprueft && k !== 'loottabellen' ? schalter('loffen', `Noch nicht mit dem Buch verglichen (${ungeprueft})`, w.offen, () => { w.offen = !w.offen; f.zeige(); }) : null, k === 'gegenstaende' ? schalter('leigen', 'Eigene', w.eigen, () => { w.eigen = !w.eigen; f.zeige(); }) : null),
      el('div', { className: 'listen' }, ...hier.map(({ x }) => zeile(x, unterzeile(x)))), hier.length ? null : el('p', { className: 'frage' }, alles.length ? 'Nichts passt zu diesem Filter.' : 'Noch nichts da.')];
  }
  function encounterListe() {
    const xs = alle('encounter'), ordner = [...new Set(xs.map((x) => x.felder.ordner ?? ''))].sort((a, b) => Number(!a) - Number(!b) || deutsch(a, b));
    return [el('h1', { className: 'listentitel' }, 'Encounter', el('small', {}, String(xs.length))), el('div', { className: 'chips' }, knopf('eneu', '+ Neuer Encounter', async () => f.oeffne(await lege('encounter', 'Neuer Encounter')), { className: 'plus' })),
      ...ordner.flatMap((t) => [ordner.length > 1 || t ? el('h3', {}, t || 'Ohne Ordner') : null, el('div', { className: 'listen' }, ...xs.filter((x) => (x.felder.ordner ?? '') === t).map((x) => zeile(x, unterzeile(x))))]), xs.length ? null : el('p', { className: 'frage' }, 'Noch kein Encounter in dieser Welt.')];
  }
  const SEITEN = { statblock: statblockSeite, schauplatz: schauplatzSeite, gegenstand: gegenstandSeite, loot: lootSeite, encounter: encounterSeite };
  const gut = (l) => l.filter(Boolean);
  return {
    kennt: (art) => art in SEITEN, lege, unterzeile, werteblock, kaempfer, kampfAus,
    seite: (x) => (x.tot ? gut([el('p', { className: 'nichts' }, 'Liegt im Papierkorb.')]) : gut(SEITEN[x.art](x))),
    liste: (k) => gut(k === 'encounter' ? encounterListe() : k === 'beute' ? beuteSeite() : liste(k)),
    /** Wer tippt gerade in einem Formular? Dann bleibt die Mitte stehen. */
    tippt: (pfad) => { const a = document.activeElement; return !!a?.matches?.('.regelform input, .regelform textarea') && a.closest('.regelform').dataset.pfad === pfad; },
    zahl: (art) => alle(art).length, beutezahl: () => liesBeute().zeilen.length,
  };
}
