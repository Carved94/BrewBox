// Die Weltenuhr im Kasten: was gerade läuft, der Kalender und der Ablaufplan. Alle drei zeigen dieselben Ereignisse.
import { symbol, el } from './eintrag.js';
import { pinsAus } from './landkarte.js';
import { bildElement } from './bilder.js';
import { alsElemente } from './schreibfeld.js';
import { STAENDE, aendereKopf, anstehendes, ausPunkt, datum, datumText, dringend, eingriff, entscheideEreignis, erledigeFaden, fenster, kalenderText, kalenderAus, letzteSession, naechstePhase, neuerFaden, speichereKalender, worum, zeitText, zeitVergeht, zeitlage } from './zeit.js';

// Was zugeklappt ist, merkt sich jedes Gerät selbst.
const gemerkt = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) ?? '[]')); } catch { return new Set(); } };
const merke = (k, s) => { try { localStorage.setItem(k, JSON.stringify([...s])); } catch { /* ohne Speicher geht es auch */ } };
const ANSICHTEN = [['uhr', 'Weltenuhr'], ['kalender', 'Kalender'], ['ablauf', 'Ablaufplan'], ['karte', 'Landkarte'], ['geschichte', 'Geschichte']];
export const istUhr = (was) => ANSICHTEN.some(([k]) => k === was);

/** f: oeffne(pfad), gehe(was, wert), lege(felder) legt ein Ereignis an, zeige() zeichnet neu, planVon(pfad), eingang() -> Zahl, zuletzt() -> Eintrag, abend() -> Text */
export function weltenuhr(f) {
  let monat = null, gewaehlt = null, reihen = 'ort', nur = '', erledigt = false, l = null, welt = ''; // monat: [Index, Jahr] im Kalender, gewaehlt: ein Tag
  const ereignisKnopf = (e, klasse = '') => el('button', { className: `ereignis ${e.stand || 'offen'}${e.allein ? '' : ' gruppe'}${e.pruefen ? ' pruefen' : ''} ${klasse}`, 'data-k': `e:${e.pfad}`, title: `${e.name}\n${[e.punkt == null ? 'ohne Zeitpunkt' : zeitText(l.k, e.tag, e.stufe), STAENDE[e.stand] ?? (e.allein ? 'läuft von allein' : 'wartet auf die Gruppe'), e.pruefen ? 'prüfen' : ''].filter(Boolean).join(' · ')}`, onclick: () => f.oeffne(e.pfad) },
    el('span', { className: 'emarke', 'aria-hidden': 'true' }, e.stand === 'passiert' ? '✓' : e.stand === 'verhindert' ? '✕' : e.pruefen ? '!' : e.allein ? '▸' : '◇'), el('span', {}, e.name));

  function leiste(was) {
    const { k } = l;
    return el('div', { className: 'uhrleiste' }, el('div', { className: 'uhrjetzt' }, el('b', {}, zeitText(k, k.tag, k.stufe)), el('small', {}, `${k.woche[datum(k, k.tag).woche]}, ${datumText(k, k.tag)}`)),
      el('div', { className: 'modus', role: 'group', 'aria-label': 'Ansicht' }, ...ANSICHTEN.map(([a, n]) => el('button', { 'aria-pressed': String(was === a), 'data-k': `ansicht:${a}`, onclick: () => f.gehe(a, '') }, n))),
      el('div', { className: 'chips' }, el('button', { 'data-k': 'eingriff', onclick: () => eingriff(welt) }, 'Eingriff der Spieler'), el('button', { className: 'haupt', 'data-k': 'zeitvergeht', onclick: () => zeitVergeht(welt, { oeffne: f.oeffne }) }, 'Zeit vergeht')));
  }
  const steht = () => (l.steht.length ? el('section', { className: 'tafel stehtan' }, el('h2', {}, 'Steht an', el('small', {}, 'Nichts geschieht, bevor du es bestätigst')), el('ul', { className: 'stehtliste' }, ...anstehendes(welt, l, { oeffne: f.oeffne, neu: f.zeige }))) : null);

  // ---- Landkarte: eigener Reiter, damit die Weltenuhr dem Geschehen gehört ----
  let blatt = '';
  function karte(liste) {
    const da = new Map(liste.map((x) => [x.pfad, x])), karten = liste.filter((x) => x.art === 'landkarte' && x.felder.bild);
    // Die Übersichtskarte: zuerst eine ohne Ort, sonst die mit den meisten Pins.
    karten.sort((a, b) => Number(!!a.felder.ort) - Number(!!b.felder.ort) || pinsAus(b.felder).length - pinsAus(a.felder).length);
    const k = karten.find((x) => x.pfad === blatt) ?? karten[0];
    const wahl = karten.length > 1 ? el('div', { className: 'chips', role: 'group', 'aria-label': 'Welche Karte' }, ...karten.map((x) => el('button', { 'aria-pressed': String(x === k), 'data-k': `blatt:${x.pfad}`, onclick: () => { blatt = x.pfad; f.zeige(); } }, x.name))) : null;
    const unter = (ort, gesehen = new Set()) => { if (!gesehen.has(ort)) { gesehen.add(ort); for (const x of liste) if (x.art === 'ort' && x.felder.ort === ort) unter(x.pfad, gesehen); } return gesehen; };
    const laufend = l.uhren.filter((u) => !u.fertig && !u.wartet);
    /** Alles, was an einem Ort samt Unterorten läuft, ansteht oder kommt. */
    const was = (ort) => {
      const orte = unter(ort), hier = (y) => orte.has(y.x.felder.ort) || y.pfad === ort, u = laufend.filter(hier), s = l.steht.filter((y) => y.was === 'ereignis' && hier(y.e)).map((y) => y.e), k_ = l.kommt.filter(hier);
      return { zahl: u.length + s.length + k_.length, eilig: s.length > 0 || u.some(dringend), text: [...s.map((e) => `Steht an: ${e.name}`), ...u.map((y) => `${y.name}: noch ${y.rest} von ${y.lang}`), ...k_.map((e) => `${zeitText(l.k, e.tag, e.stufe)}: ${e.name}`)].join('\n') };
    };
    if (k) {
      return el('section', { className: 'tafel uhrkarte' }, el('h2', {}, 'Landkarte', el('small', {}, 'Zahl im Pin: wie viel dort ansteht oder kommt')), wahl,
        el('div', { className: 'uhrkartenbild' }, bildElement(k.felder.bild, '', k.name), ...pinsAus(k.felder).filter((p) => da.has(p.ziel)).map((p) => {
          const y = da.get(p.ziel), w = was(p.ziel), plan = f.planVon(p.ziel), n = el('div', { className: 'uhrpin' },
            el('button', { className: w.zahl ? (w.eilig ? 'eilig' : 'laeuft') : '', 'data-art': y.art, 'data-k': `pin:${p.k}`, title: w.text || y.name, ...(w.zahl ? { 'aria-label': `${y.name}, ${w.zahl} ${w.zahl === 1 ? 'Sache' : 'Sachen'}` } : {}), onclick: () => f.oeffne(y.pfad) }, w.zahl ? el('b', {}, String(w.zahl)) : symbol(y.art), el('span', {}, y.kurz)),
            plan && plan !== k.pfad ? el('button', { className: 'plan', 'data-k': `plan:${p.k}`, 'aria-label': `Karte von ${y.name} öffnen`, title: 'Karte davon', onclick: () => f.oeffne(plan) }, symbol('landkarte')) : null);
          n.style.left = `${p.x * 100}%`; n.style.top = `${p.y * 100}%`;
          return n;
        })), el('button', { className: 'leise', 'data-k': 'kartenakte', onclick: () => f.oeffne(k.pfad) }, 'Karte bearbeiten'));
    }
    const orte = liste.filter((x) => x.art === 'ort').map((x) => ({ x, u: laufend.filter((u) => u.x.felder.ort === x.pfad)[0], n: l.kommt.filter((e) => e.x.felder.ort === x.pfad).length + l.steht.filter((s) => s.e?.x.felder.ort === x.pfad).length })).filter((o) => o.u || o.n).sort((a, b) => b.n - a.n);
    return el('section', { className: 'tafel' }, el('h2', {}, 'Wo etwas ansteht'),
      orte.length ? el('ul', { className: 'ortliste' }, ...orte.map(({ x, u, n }) => el('li', {}, el('button', { className: 'treffer', 'data-art': 'ort', 'data-k': `o:${x.pfad}`, onclick: () => f.oeffne(x.pfad) }, symbol('ort'), el('span', {}, el('b', {}, x.name), el('small', {}, [n ? `${n} ${n === 1 ? 'Ereignis' : 'Ereignisse'}` : '', u ? `${u.name}: noch ${u.rest}` : ''].filter(Boolean).join(' · '))))))) : el('p', { className: 'frage' }, 'Sobald ein Ereignis oder Countdown einen Ort hat, steht er hier.'),
      el('button', { className: 'plus', 'data-k': 'karteneu', onclick: () => f.neueKarte() }, '+ Landkarte anlegen'));
  }
  // ---- Wie weit voraus: gilt für Weltenuhr und Ablaufplan, je Gerät gemerkt ----
  const VORAUS = 'brewbox-voraus';
  const voraus = () => { try { const w = localStorage.getItem(VORAUS); return w === 'alles' ? Infinity : Math.max(0, Number.parseInt(w ?? '3', 10) || 0); } catch { return 3; } };
  const imBlick = (e) => e.punkt == null || e.tag <= l.k.tag + voraus();
  function zeitraum() {
    const n = voraus(), setze = (w) => { try { localStorage.setItem(VORAUS, String(w)); } catch { /* dann gilt es bis zum Neuladen nicht */ } f.zeige(); }, tage = Number.isFinite(n) && n > 0;
    const feld = el('input', { type: 'number', inputMode: 'numeric', min: 1, value: tage ? n : 3, 'aria-label': 'Wie viele Tage voraus', 'data-k': 'voraustage', onchange: () => setze(Math.max(1, Number.parseInt(feld.value, 10) || 1)) });
    return el('div', { className: 'chips vorauswahl', role: 'group', 'aria-label': 'Zeitraum' }, el('button', { 'aria-pressed': String(n === 0), 'data-k': 'voraus:0', onclick: () => setze(0) }, 'Heute'),
      el('div', { className: `vorausfeld${tage ? ' an' : ''}` }, el('button', { 'aria-pressed': String(tage), 'data-k': 'voraus:n', onclick: () => setze(Math.max(1, Number.parseInt(feld.value, 10) || 1)) }, 'Nächste'), feld, 'Tage'),
      el('button', { 'aria-pressed': String(n === Infinity), 'data-k': 'voraus:alles', onclick: () => setze('alles') }, 'Alles'));
  }
  const inTagen = (e) => { const n = e.tag - l.k.tag; return n <= 0 ? 'heute' : n === 1 ? 'noch 1 Tag' : `noch ${n} Tage`; };
  function kommendes() {
    const da = l.kommt.filter(imBlick), spaeter = l.kommt.length - da.length;
    return el('section', { className: 'tafel kommendes' }, el('h2', {}, 'Kommt als Nächstes'), zeitraum(),
      ...da.map((e) => el('div', { className: 'kommt mitsatz' }, el('small', {}, zeitText(l.k, e.tag, e.stufe), el('b', {}, inTagen(e))), el('div', {}, ereignisKnopf(e), worum(e.x) ? el('p', { className: 'worum' }, worum(e.x)) : null))),
      ...l.ohneZeit.map((e) => el('div', { className: 'kommt' }, el('small', {}, e.vorher ? `nach: ${e.vorher.name}` : 'ohne Zeit'), ereignisKnopf(e))),
      da.length || l.ohneZeit.length ? null : el('p', { className: 'frage' }, 'In diesem Zeitraum ist nichts geplant.'),
      spaeter ? el('p', { className: 'frage' }, `${spaeter} ${spaeter === 1 ? 'weiteres' : 'weitere'} später.`) : null,
      el('div', { className: 'chips' }, el('button', { className: 'plus', 'data-k': 'ereignisneu', onclick: () => f.lege({ tag: l.k.tag, stufe: l.k.stufe }) }, '+ Ereignis')));
  }

  // ---- Läuft gerade: jeder Countdown, dazu was Daniel selbst hierher holt ----
  const uhrVon = (x) => l.uhren.find((u) => u.pfad === x.pfad && !u.fertig);
  /** uhrzeigen: „ja“ holt etwas auch ohne Countdown hierher, „nein“ blendet einen Countdown aus. Leer heißt: Countdowns ja, alles andere nein. */
  const zeigbarkeit = (x, an) => aendereKopf(x.pfad, { uhrzeigen: an ? 'ja' : uhrVon(x) ? 'nein' : '' });
  function uhren(liste) {
    const alle = l.uhren.filter((u) => !u.fertig), will = (u) => u.x.felder.uhrzeigen, weg = alle.filter((u) => will(u) === 'nein'), da = alle.filter((u) => will(u) !== 'nein');
    const offen = da.filter((u) => !u.wartet || will(u) === 'ja'), wartend = da.filter((u) => !offen.includes(u)), ohne = liste.filter((x) => x.felder.uhrzeigen === 'ja' && !uhrVon(x));
    const weg_ = (x) => el('button', { className: 'leise', 'data-k': `ux:${x.pfad}`, title: 'Von der Weltenuhr nehmen. Die Akte bleibt, wie sie ist.', 'aria-label': `${x.name} von der Weltenuhr nehmen`, onclick: () => zeigbarkeit(x, false) }, '✕');
    const zeile = (u) => { const balken = el('span', {}); balken.style.width = `${(u.rest / u.lang) * 100}%`; return el('div', { className: 'uhrzeile' }, el('button', { className: `uhr${dringend(u) ? ' eilig' : ''}${u.wartet ? ' wartet' : ''}`, 'data-k': `u:${u.pfad}`, onclick: () => f.oeffne(u.pfad) }, el('b', {}, u.name), el('em', {}, u.wartet ? 'wartet' : `noch ${u.rest} von ${u.lang}`), u.wartet ? null : el('i', { className: 'balken' }, balken), el('small', {}, u.wartet ? (u.start ? `Startet mit: ${u.start.name}` : `Bedingung offen: ${u.bedingung}`) : `Als Nächstes: ${naechstePhase(u)}`)), will(u) === 'nein' ? el('button', { className: 'leise', 'data-k': `ua:${u.pfad}`, onclick: () => zeigbarkeit(u.x, true) }, 'Zeigen') : weg_(u.x)); };
    const schlicht = (x) => {
      const n = [...l.steht.filter((s) => s.was === 'ereignis').map((s) => s.e), ...l.kommt, ...l.ohneZeit].find((e) => e.x.felder.ort === x.pfad || e.x.verbindungen.some((v) => v.ziel === x.pfad));
      return el('div', { className: 'uhrzeile' }, el('button', { className: 'uhr ohneuhr', 'data-k': `u:${x.pfad}`, 'data-art': x.art, onclick: () => f.oeffne(x.pfad) }, el('b', {}, x.name), el('small', {}, n ? `Als Nächstes: ${n.tag == null ? '' : `${zeitText(l.k, n.tag, n.stufe)}, `}${n.name}` : 'Kein Countdown, kein Ereignis geplant')), weg_(x));
    };
    const auf = gemerkt('brewbox-uhrauf');
    /** Eine zugeklappte Gruppe: antippen zeigt sie, und so bleibt sie auf diesem Gerät. */
    const fach = (k, name, es) => (es.length ? [el('button', { className: 'leise zuklapp', 'data-k': `fach:${k}`, 'aria-expanded': String(auf.has(k)), onclick: () => { auf.has(k) ? auf.delete(k) : auf.add(k); merke('brewbox-uhrauf', auf); f.zeige(); } }, `${auf.has(k) ? '▾' : '▸'} ${name} (${es.length})`), ...(auf.has(k) ? es.map(zeile) : [])] : []);
    const schon = new Set([...offen.map((u) => u.pfad), ...ohne.map((x) => x.pfad)]);
    const wahl = el('select', { className: 'holewahl', 'data-k': 'uhrholen', 'aria-label': 'Etwas auf die Weltenuhr holen', onchange: () => { const x = liste.find((y) => y.pfad === wahl.value); if (x) zeigbarkeit(x, true); } }, el('option', { value: '' }, '+ Hierher holen …'),
      ...[['plot', 'Plots'], ['fraktion', 'Fraktionen'], ['person', 'Personen'], ['ort', 'Orte']].map(([a, n]) => el('optgroup', { label: n }, ...liste.filter((x) => x.art === a && !schon.has(x.pfad)).sort((x, y) => x.name.localeCompare(y.name, 'de')).map((x) => el('option', { value: x.pfad }, x.name)))).filter((g) => g.children.length));
    return el('section', { className: 'tafel laufendes' }, el('h2', {}, 'Läuft gerade', el('small', {}, 'Countdowns und was du selbst hierher holst')),
      ...offen.map(zeile), ...ohne.map(schlicht), offen.length || ohne.length ? null : el('p', { className: 'frage' }, 'Hier liegt gerade nichts.'),
      el('div', { className: 'chips' }, wahl), ...fach('wartet', 'Wartet auf eine Bedingung', wartend), ...fach('weg', 'Ausgeblendet', weg));
  }

  /** Offene Folgen aus gespielten Sessions und entschiedenen Ereignissen. */
  function faeden(liste, amTisch = false) {
    const offen = l.faeden.filter((x) => !x.fertig), fertig = l.faeden.filter((x) => x.fertig), session = letzteSession(liste), nenne = f.nenne(), auf = gemerkt('brewbox-uhrauf');
    const zeile = (x) => el('li', { className: x.fertig ? 'fertig' : '' }, el('button', { className: 'fadenhaken', 'aria-pressed': String(x.fertig), 'aria-label': x.fertig ? 'Wieder offen' : 'Erledigt', title: x.fertig ? 'Wieder offen' : 'Erledigt', 'data-k': `fd:${x.pfad}:${x.text}`, onclick: () => erledigeFaden(x.pfad, x.text, !x.fertig) }, x.fertig ? '✓' : ''), el('div', {}, ...alsElemente(x.text, nenne), el('button', { className: 'leise', 'data-k': `fw:${x.pfad}:${x.text}`, onclick: () => f.oeffne(x.pfad) }, `aus: ${x.woher}`)));
    const feld = el('input', { placeholder: 'Neuer Faden, ein Satz', 'aria-label': 'Neuer offener Faden', autocomplete: 'off', 'data-k': 'fadenfeld' });
    const zeigeFertige = auf.has('fertig');
    if (amTisch) return offen.length ? [el('h3', {}, 'Offene Fäden'), el('ul', { className: 'faeden' }, ...offen.map(zeile))] : [];
    return el('section', { className: 'tafel' }, el('h2', {}, 'Offene Fäden', el('small', {}, 'Folgen aus Gespieltem')),
      offen.length ? el('ul', { className: 'faeden' }, ...offen.map(zeile)) : el('p', { className: 'frage' }, 'Nichts offen. Neue Fäden trägst du im Nachtrag ein oder hier.'),
      fertig.length ? el('button', { className: 'leise zuklapp', 'data-k': 'fach:fertig', 'aria-expanded': String(zeigeFertige), onclick: () => { zeigeFertige ? auf.delete('fertig') : auf.add('fertig'); merke('brewbox-uhrauf', auf); f.zeige(); } }, `${zeigeFertige ? '▾' : '▸'} Erledigt (${fertig.length})`) : null, zeigeFertige ? el('ul', { className: 'faeden' }, ...fertig.map(zeile)) : null,
      session ? el('form', { className: 'fadenneu', onsubmit: async (ev) => { ev.preventDefault(); const t = feld.value.trim(); if (!t) return feld.focus(); feld.value = ''; feld.blur(); await neuerFaden(session.pfad, t); f.zeige(); } }, feld, el('button', { 'data-k': 'fadendazu' }, '+ Faden')) : null);
  }

  // ---- Schon entschieden: hier kommt jeder Fehltipp zurück ----
  let ganz_ = false;
  function entschieden() {
    const alle = l.ereignisse.filter((e) => e.stand).sort((a, b) => (b.punkt ?? -Infinity) - (a.punkt ?? -Infinity)), heute = alle.filter((e) => e.tag === l.k.tag), kurz = alle.slice(0, Math.max(8, Math.min(20, heute.length)));
    return el('section', { className: 'tafel entschieden' }, el('h2', {}, 'Schon entschieden', el('small', {}, 'Versehentlich abgehakt? „Doch offen“ holt es zurück.')),
      alle.length ? el('ul', { className: 'gewesen' }, ...(ganz_ ? alle : kurz).map((e) => el('li', {}, el('small', {}, e.tag == null ? '' : `Tag ${e.tag}`), ereignisKnopf(e, 'schlicht'),
        el('span', { className: 'gewesentun' }, e.stand === 'passiert' ? el('button', { className: `wissen${e.bekannt ? ' bekannt' : ''}`, title: 'Wissen die Spieler davon? Antippen wechselt.', 'aria-pressed': String(e.bekannt), 'data-k': `w:${e.pfad}`, onclick: () => aendereKopf(e.pfad, { wissen: e.bekannt ? 'verborgen' : 'bekannt' }) }, e.bekannt ? 'Spieler wissen es' : 'nur du weißt es') : el('small', {}, 'ausgefallen'),
          el('button', { className: 'wissen', 'data-k': `offen:${e.pfad}`, onclick: () => entscheideEreignis(e, '') }, 'Doch offen'))))) : el('p', { className: 'frage' }, 'Was du als passiert oder ausgefallen abhakst, sammelt sich hier.'),
      alle.length > kurz.length ? el('button', { className: 'leise', 'data-k': 'entschiedenalle', onclick: () => { ganz_ = !ganz_; f.zeige(); } }, ganz_ ? 'Weniger zeigen' : `Alle ${alle.length} zeigen`) : null);
  }
  async function weiter() {
    const n = f.eingang(), z = f.zuletzt(), a = await f.abend();
    return el('section', { className: 'tafel weiterarbeiten' }, el('h2', {}, 'Weiterarbeiten'),
      el('button', { className: 'bezug', 'data-k': 'w:eingang', onclick: () => f.gehe('sammlung', 'eingang') }, n ? `Eingang: ${n} ${n === 1 ? 'Notiz' : 'Notizen'} einordnen` : 'Eingang ist leer'),
      z ? el('button', { className: 'bezug', 'data-k': 'w:zuletzt', onclick: () => f.oeffne(z.pfad) }, `Zuletzt: ${z.name}`) : null,
      a ? el('button', { className: 'bezug', 'data-k': 'w:abend', onclick: () => f.vorbereiten() }, `Nächster Abend: ${a}`) : null);
  }

  // ---- Kalender ----
  function kalender(liste) {
    const { k } = l, heute = datum(k, k.tag);
    monat ??= [heute.monat, heute.jahr];
    const [m, j] = monat;
    // Erster Tag des Monats als Tag der Geschichte
    const jahr = k.monate.reduce((s, x) => s + x.tage, 0), vorn = (x, y) => y * jahr + k.monate.slice(0, x).reduce((s, n) => s + n.tage, 0);
    const start = vorn(m, j) - (vorn(k.erster[1] - 1, k.erster[2]) + k.erster[0] - 1) + 1, leer = datum(k, start).woche;
    const abende = liste.filter((x) => x.art === 'protokoll' && x.felder.welttag), amTag = (t) => ({ g: f.vergangen(t), e: l.ereignisse.filter((e) => e.tag === t), p: abende.filter((x) => Number(x.felder.welttag) === t) });
    const blaettere = (um) => { let [a, b] = monat; a += um; if (a < 0) { a = k.monate.length - 1; b--; } if (a >= k.monate.length) { a = 0; b++; } monat = [a, b]; f.zeige(); };
    const zellen = [...Array.from({ length: leer }, () => el('span', {})), ...Array.from({ length: k.monate[m].tage }, (_, i) => {
      const t = start + i, { e, p, g } = amTag(t), war = e.filter((x) => x.stand === 'passiert').length + p.length + g.length, offen = e.filter((x) => !x.stand);
      return el('button', { className: `tag${t === k.tag ? ' heute' : ''}${t < k.tag ? ' vorbei' : ''}${t === gewaehlt ? ' gewaehlt' : ''}`, 'data-k': `tag:${t}`, 'data-tag': t, 'aria-label': `${i + 1}. ${k.monate[m].name}, Tag ${t}${war ? `, ${war} passiert` : ''}${offen.length ? `, ${offen.length} steht an` : ''}`, onclick: () => { gewaehlt = gewaehlt === t ? null : t; f.zeige(); } },
        el('b', {}, String(i + 1)), t === k.tag ? el('small', {}, 'heute') : null, el('span', { className: 'punkte' }, ...Array.from({ length: Math.min(3, war) }, () => el('i', { className: 'war' })), ...Array.from({ length: Math.min(3, offen.length) }, () => el('i', { className: 'frist' }))),
        offen[0] ? el('span', { className: 'taginhalt' }, offen[0].name) : null);
    })];
    const gitter = el('div', { className: 'monat' }, ...k.woche.map((w) => el('span', { className: 'wtag' }, w)), ...zellen), t = gewaehlt ?? k.tag, hier = amTag(t);
    gitter.style.gridTemplateColumns = `repeat(${k.woche.length}, minmax(0, 1fr))`;
    return el('div', { className: 'uhrspalten kalender' }, el('section', { className: 'tafel' },
      el('div', { className: 'monatskopf' }, el('button', { 'aria-label': 'Voriger Monat', 'data-k': 'mvor', onclick: () => blaettere(-1) }, '‹'), el('h2', {}, `${k.monate[m].name}, Jahr ${j}`), el('button', { 'aria-label': 'Nächster Monat', 'data-k': 'mnach', onclick: () => blaettere(1) }, '›'), el('button', { className: 'leise', 'data-k': 'heute', onclick: () => { monat = null; gewaehlt = null; f.zeige(); } }, 'Heute'), el('button', { className: 'leise', 'data-k': 'namen', onclick: namen }, 'Namen ändern')),
      gitter, el('p', { className: 'frage kalenderlegende' }, el('i', { className: 'war' }), ' gespielt oder passiert ', el('i', { className: 'frist' }), ' steht an')),
    el('section', { className: 'tafel' }, el('h2', {}, t === k.tag ? 'Heute' : `Tag ${t}`, el('small', {}, `${k.woche[datum(k, t).woche]}, ${datumText(k, t)}`)),
      ...hier.g.map((e) => el('div', { className: 'kommt' }, el('small', {}, 'Vergangenes'), el('button', { className: 'ereignis passiert', 'data-k': `v:${e.pfad}`, onclick: () => f.oeffne(e.pfad) }, el('span', {}, e.name)))),
      ...hier.p.map((x) => el('button', { className: 'treffer', 'data-art': 'protokoll', 'data-k': `p:${x.pfad}`, onclick: () => f.oeffne(x.pfad) }, symbol('protokoll'), el('span', {}, el('b', {}, x.name)))),
      ...hier.e.map((e) => el('div', { className: 'kommt' }, el('small', {}, k.zeiten[e.stufe]), ereignisKnopf(e))), hier.e.length || hier.p.length || hier.g.length ? null : el('p', { className: 'frage' }, 'An diesem Tag steht nichts.'),
      el('button', { className: 'plus', 'data-k': 'amtag', onclick: () => f.lege({ tag: t, stufe: t === k.tag ? k.stufe : 0 }) }, '+ Ereignis an diesem Tag'),
      l.kommt.length ? el('h3', {}, 'Kommt als Nächstes') : null, ...l.kommt.slice(0, 6).map((e) => el('div', { className: 'kommt' }, el('small', {}, `${datumText(k, e.tag)}, ${k.zeiten[e.stufe]}`), ereignisKnopf(e)))));
  }
  function namen() {
    const { k } = l, feld = (n, w, r) => el('textarea', { rows: r, value: w, 'aria-label': n, spellcheck: false });
    const monate = feld('Monate', k.monate.map((m) => `${m.name} ${m.tage}`).join('\n'), 8), woche = feld('Wochentage', k.woche.join('\n'), 7), zeiten = feld('Tageszeiten', k.zeiten.join('\n'), 4);
    const [t0, m0, j0] = k.erster, zahl = (n, w) => el('input', { type: 'number', value: w, 'aria-label': n }), et = zahl('Tag im Monat', t0), em = zahl('Welcher Monat', m0), ej = zahl('Jahr', j0), meldung = el('p', { className: 'frage', role: 'status' });
    const { zu } = fenster('Kalender der Welt', el('div', { className: 'zeitinhalt' }, el('p', { className: 'frage' }, 'Eine Zeile je Name. Umbenennen ist gefahrlos, das Programm zählt innen nur Tage.'),
      el('div', { className: 'namensfelder' }, el('label', {}, 'Monate, dahinter ihre Länge', monate), el('label', {}, 'Wochentage', woche), el('label', {}, 'Tageszeiten, die erste ist der Morgen', zeiten)),
      el('label', {}, 'Tag 1 eurer Geschichte ist der'), el('div', { className: 'ersterTag' }, et, ' . Tag im ', em, ' . Monat, Jahr ', ej), meldung,
      el('button', { className: 'haupt gross', 'data-k': 'kalendersichern', onclick: async () => {
        const z = (t) => t.value.split('\n').map((x) => x.replace(/[|=]/g, ' ').trim()).filter(Boolean), ms = z(monate).map((x) => { const r = x.match(/^(.*?)\s+(\d+)$/); return r ? { name: r[1], tage: Math.min(400, Math.max(1, Number(r[2]))) } : { name: x, tage: 28 }; });
        if (!ms.length || !z(woche).length || !z(zeiten).length) { meldung.textContent = 'Es braucht mindestens einen Monat, einen Wochentag und eine Tageszeit.'; return; }
        const mon = Math.min(ms.length, Math.max(1, Number(em.value) || 1));
        const neu = kalenderAus(kalenderText({ ...k, monate: ms, woche: z(woche), zeiten: z(zeiten), erster: [Math.min(ms[mon - 1].tage, Math.max(1, Number(et.value) || 1)), mon, Number(ej.value) || 0] }));
        monat = null;
        await speichereKalender(welt, neu);
        zu();
      } }, 'Sichern')));
  }

  // ---- Ablaufplan: Zeilen sind Orte oder Plots, Spalten die Zeitpunkte, an denen etwas liegt ----
  function ablauf(liste) {
    const { k } = l, da = new Map(liste.map((x) => [x.pfad, x])), plots = (e) => e.x.verbindungen.map((v) => v.ziel).filter((p) => da.get(p)?.art === 'plot');
    const zeilenVon = (e) => { const z = reihen === 'ort' ? [e.x.felder.ort].filter((p) => da.has(p)) : plots(e); return z.length ? z : ['']; };
    // Von Haus aus steht hier nur, was noch aussteht. Erledigtes kommt auf Wunsch dazu.
    const gezeigt = l.ereignisse.filter((e) => (erledigt || !e.stand) && imBlick(e));
    const spalten = [...new Set([...gezeigt.map((e) => e.punkt).filter((p) => p != null), l.jetzt])].sort((a, b) => a - b), ohne = gezeigt.some((e) => e.punkt == null);
    const zeilen = new Map();
    for (const e of gezeigt) for (const z of zeilenVon(e)) { if (!zeilen.has(z)) zeilen.set(z, []); zeilen.get(z).push(e); }
    const erstes = (es) => Math.min(...es.map((e) => e.punkt ?? Infinity)), reihe = [...zeilen].filter(([z]) => !nur || z === nur).sort((a, b) => Number(!a[0]) - Number(!b[0]) || erstes(a[1]) - erstes(b[1]) || (da.get(a[0])?.name ?? '').localeCompare(da.get(b[0])?.name ?? '', 'de'));
    if (nur && !zeilen.has(nur)) nur = '';
    const knapp = gemerkt('brewbox-ablaufzu');
    const klappe = (z) => { const k = `${welt}|${reihen}|${z}`; knapp.has(k) ? knapp.delete(k) : knapp.add(k); merke('brewbox-ablaufzu', knapp); f.zeige(); };
    const ist = (z) => knapp.has(`${welt}|${reihen}|${z}`), sicht = reihe.filter(([z]) => !ist(z)), zu = reihe.filter(([z]) => ist(z)), ohneName = reihen === 'ort' ? 'Ohne Ort' : 'Ohne Plot';
    const tage = [];
    for (const p of spalten) { const [t] = ausPunkt(k, p); if (tage.at(-1)?.t === t) tage.at(-1).n++; else tage.push({ t, n: 1 }); }
    const schalter = (w, n) => el('button', { 'aria-pressed': String(reihen === w), 'data-k': `reihen:${w}`, onclick: () => { reihen = w; nur = ''; f.zeige(); } }, n);
    const wahl = el('select', { 'aria-label': reihen === 'ort' ? 'Welcher Ort' : 'Welcher Plot', 'data-k': 'ablaufnur', onchange: () => { nur = wahl.value; wahl.blur(); f.zeige(); } }, el('option', { value: '' }, reihen === 'ort' ? 'Alle Orte' : 'Alle Plots'), ...[...zeilen.keys()].filter(Boolean).map((z) => el('option', { value: z }, da.get(z).name)));
    wahl.value = nur;
    return el('section', { className: 'tafel ablauf' }, el('div', { className: 'ablaufkopf' }, el('div', { className: 'modus', role: 'group', 'aria-label': 'Zeilen' }, schalter('ort', 'Nach Ort'), schalter('plot', 'Nach Plot')), wahl, el('button', { className: 'plus', 'data-k': 'ablaufneu', onclick: () => f.lege({ tag: k.tag, stufe: k.stufe, ...(nur && reihen === 'ort' ? { ort: nur } : {}) }, nur && reihen === 'plot' ? nur : null) }, '+ Ereignis'),
      el('button', { 'aria-pressed': String(erledigt), 'data-k': 'erledigt', onclick: () => { erledigt = !erledigt; f.zeige(); } }, 'Auch Erledigtes'), zeitraum(),
      zu.length ? el('div', { className: 'chips zugeklappt', role: 'group', 'aria-label': 'Zugeklappt' }, el('span', {}, 'Zugeklappt'), ...zu.map(([z, es]) => el('button', { 'data-k': `zz:${z}`, 'aria-expanded': 'false', title: 'Wieder aufklappen', onclick: () => klappe(z) }, `▸ ${z ? da.get(z).kurz : ohneName} (${es.length})`))) : null,
      el('p', { className: 'frage ablauflegende' }, '▸ läuft von allein   ◇ wartet auf die Gruppe   ✓ passiert   ✕ ausgefallen   ! prüfen')),
    gezeigt.length ? el('div', { className: 'ablaufrolle', tabIndex: 0, 'aria-label': 'Ablaufplan, seitlich verschiebbar' }, el('table', {},
      el('thead', {}, el('tr', {}, el('td', { rowSpan: 2 }), ...tage.map(({ t, n }) => el('th', { colSpan: n, scope: 'colgroup', className: t === k.tag ? 'heute' : '' }, `Tag ${t}`, el('small', {}, ` ${datumText(k, t)}`))), ohne ? el('th', { rowSpan: 2 }, 'Ohne Zeit') : null),
        el('tr', {}, ...spalten.map((p) => el('th', { scope: 'col', className: p === l.jetzt ? 'jetzt' : '' }, k.zeiten[ausPunkt(k, p)[1]], p === l.jetzt ? el('b', {}, 'jetzt') : null)))),
      el('tbody', {}, ...sicht.map(([z, es]) => el('tr', {}, el('th', { scope: 'row' }, el('div', { className: 'zeilenkopf' }, el('button', { className: 'leise zeilenklappe', 'data-k': `zz:${z}`, 'aria-expanded': 'true', title: 'Zeile zuklappen', onclick: () => klappe(z) }, '▾'), z ? el('button', { className: 'bezug', 'data-art': da.get(z).art, 'data-k': `z:${z}`, onclick: () => f.oeffne(z) }, symbol(da.get(z).art), el('span', {}, da.get(z).kurz)) : el('span', { className: 'frage' }, ohneName))),
        ...[...spalten, ...(ohne ? [null] : [])].map((p) => el('td', { className: p === l.jetzt ? 'jetzt' : p != null && p < l.jetzt ? 'vorbei' : '' }, ...es.filter((e) => e.punkt === p).map((e) => ereignisKnopf(e))))))))) : el('p', { className: 'frage' }, l.ereignisse.length ? 'In diesem Zeitraum steht nichts aus.' : 'Noch kein Ereignis. Der Plan füllt sich mit allem, was du mit einem Zeitpunkt anlegst.'));
  }

  // ---- In der Akte: Wann und Countdown ----
  const wahlknoepfe = (name, werte, ist, tu) => el('div', { className: 'chips auswahl', role: 'group', 'aria-label': name }, el('span', {}, name), ...werte.map(([w, t]) => el('button', { 'aria-pressed': String(ist === w), 'data-k': `${name}:${w}`, onclick: () => tu(w) }, t)));
  function zeitblock(x) {
    const e = l.ereignisse.find((y) => y.pfad === x.pfad);
    if (!e) return null;
    const { k } = l, setze = (neu) => aendereKopf(x.pfad, neu);
    const tag = el('input', { type: 'number', inputMode: 'numeric', value: e.tag ?? '', placeholder: 'offen', 'aria-label': 'Tag', 'data-k': 'ereignistag', onchange: () => setze({ tag: tag.value.trim(), stufe: e.stufe }) });
    const stufe = el('select', { 'aria-label': 'Tageszeit', 'data-k': 'ereignisstufe', onchange: () => setze({ stufe: stufe.value, ...(e.tag == null ? { tag: k.tag } : {}) }) }, ...k.zeiten.map((z, i) => el('option', { value: i }, z)));
    stufe.value = String(e.stufe);
    const nach = el('select', { 'aria-label': 'Erst nach', 'data-k': 'ereignisnach', onchange: () => setze({ nach: nach.value, geprueft: '' }) }, el('option', { value: '' }, 'hängt an nichts'), ...l.ereignisse.filter((y) => y !== e && y.nach !== e.pfad).map((y) => el('option', { value: y.pfad }, `${y.tag == null ? '' : `Tag ${y.tag}: `}${y.name}`)));
    nach.value = e.nach;
    return el('section', { className: 'aktenteil zeitblock', 'data-gruppe': 'Wann' }, el('h3', {}, 'Wann'),
      e.pruefen ? el('p', { className: 'pruefen' }, el('b', {}, 'Prüfen: '), `„${e.vorher.name}“ ist ausgefallen. Passiert das hier trotzdem? `, el('span', { className: 'chips' }, el('button', { 'data-k': 'bleibtso', onclick: () => setze({ geprueft: 'ja' }) }, 'Ja, bleibt'), el('button', { 'data-k': 'faelltaus', onclick: () => entscheideEreignis(e, 'verhindert') }, 'Nein, fällt aus'))) : null,
      el('div', { className: 'wann' }, 'Tag ', tag, stufe, e.tag == null ? null : el('small', {}, datumText(k, e.tag))),
      wahlknoepfe('Läuft', [['allein', 'von allein'], ['gruppe', 'wartet auf die Gruppe']], e.allein ? 'allein' : 'gruppe', (w) => setze({ laeuft: w })),
      wahlknoepfe('Stand', [['', 'steht aus'], ['passiert', 'passiert'], ['verhindert', 'ausgefallen']], e.stand, (w) => entscheideEreignis(e, w)),
      wahlknoepfe('Die Spieler', [['verborgen', 'wissen nichts'], ['bekannt', 'wissen davon']], e.bekannt ? 'bekannt' : 'verborgen', (w) => setze({ wissen: w })),
      el('label', { className: 'nachwahl' }, 'Erst nach', nach),
      ...l.ereignisse.filter((y) => y.nach === e.pfad).map((y) => el('div', { className: 'kommt' }, el('small', {}, 'danach'), ereignisKnopf(y))));
  }
  const aufDerUhr = (x) => wahlknoepfe('Auf der Weltenuhr', [['ja', 'zeigen'], ['nein', 'ausblenden']], x.felder.uhrzeigen || (uhrVon(x) ? 'ja' : 'nein'), (w) => zeigbarkeit(x, w === 'ja'));
  function uhrblock(x) {
    const u = l.uhren.find((y) => y.pfad === x.pfad), setze = (neu) => aendereKopf(x.pfad, neu);
    if (!u) return el('section', { className: 'aktenteil leise-teil', 'data-gruppe': 'Countdown' }, el('h3', {}, 'Countdown'), el('div', { className: 'chips' }, el('span', {}, 'Starten mit'), ...[3, 4, 6, 8, 12].map((n) => el('button', { className: 'plus', 'data-k': `uhr:${n}`, onclick: () => setze({ uhr: `${n} | ${n}`, takt: x.felder.takt ?? 'tag', uhrende: '', phasenda: '' }) }, String(n)))), aufDerUhr(x));
    const stelle = (n) => setze({ uhr: `${Math.min(u.lang, Math.max(0, n))} | ${u.lang}` });
    const bed = el('input', { value: u.bedingung, placeholder: 'Läuft sofort. Oder: erst wenn …', 'aria-label': 'Bedingung', 'data-k': 'uhrbedingung', autocomplete: 'off', onchange: () => setze({ bedingung: bed.value.trim(), bedingungda: '' }), onkeydown: (ev) => { if (ev.key === 'Enter') bed.blur(); } });
    const start = el('select', { 'aria-label': 'Startet mit', 'data-k': 'uhrstart', onchange: () => setze({ startnach: start.value }) }, el('option', { value: '' }, 'keinem Ereignis'), ...l.ereignisse.filter((y) => !y.stand || y.pfad === u.startnach).map((y) => el('option', { value: y.pfad }, `${y.tag == null ? '' : `Tag ${y.tag}: `}${y.name}`)));
    start.value = u.startnach;
    return el('section', { className: `aktenteil uhrblock${dringend(u) ? ' eilig' : ''}`, 'data-gruppe': 'Countdown' }, el('h3', {}, 'Countdown', u.fertig ? el('small', {}, ' beendet') : null),
      el('div', { className: 'felderuhr', role: 'group', 'aria-label': `Noch ${u.rest} von ${u.lang}` }, el('button', { 'aria-label': 'Einen Schritt weniger Zeit', 'data-k': 'uhrweg', onclick: () => stelle(u.rest - 1) }, '−'), ...Array.from({ length: u.lang }, (_, i) => el('button', { className: i < u.rest ? 'voll' : '', 'aria-label': `Noch ${i + 1}`, title: u.phasen.find((p) => p.bei === i)?.text ?? '', 'data-k': `uhrfeld:${i}`, onclick: () => stelle(i + 1 === u.rest ? i : i + 1) })), el('button', { 'aria-label': 'Einen Schritt mehr Zeit', 'data-k': 'uhrdazu', onclick: () => stelle(u.rest + 1) }, '+'), el('b', {}, `noch ${u.rest} von ${u.lang}`)),
      wahlknoepfe('Rückt', [['tag', 'je Tag'], ['stufe', 'je Tageszeit'], ['hand', 'nur von Hand']], u.takt, (w) => setze({ takt: w })),
      el('label', { className: 'nachwahl' }, 'Wartet, bis', bed), el('label', { className: 'nachwahl' }, 'Startet mit', start), u.bedingung || u.startnach ? wahlknoepfe('Bedingung', [['', 'noch offen'], ['ja', 'erfüllt, läuft']], u.wartet ? '' : 'ja', (w) => setze({ bedingungda: w })) : null,
      aufDerUhr(x),
      el('div', { className: 'chips' }, u.fertig ? el('button', { 'data-k': 'uhrneu', onclick: () => setze({ uhr: `${u.lang} | ${u.lang}`, uhrende: '', phasenda: '' }) }, 'Neu starten') : el('button', { 'data-k': 'uhrende', onclick: () => setze({ uhrende: 'ja' }) }, 'Beenden'), el('button', { className: 'leise', 'data-k': 'uhrloeschen', onclick: () => setze({ uhr: '', takt: '', bedingung: '', bedingungda: '', startnach: '', phasenda: '', uhrende: '' }) }, 'Countdown entfernen')));
  }

  return {
    /** Vor jedem Zeichnen: rechnet die Lage der Welt neu. */
    rechne(liste, kalendertext, w) { if (w !== welt) { monat = gewaehlt = null; nur = ''; } welt = w; l = zeitlage(liste, kalendertext); return l; },
    async zeige(was, liste) {
      const kopf = leiste(was);
      if (was === 'kalender') return [kopf, steht(), kalender(liste)].filter(Boolean);
      if (was === 'ablauf') return [kopf, ablauf(liste)];
      if (was === 'karte') return [kopf, karte(liste)];
      if (was === 'geschichte') return [kopf];
      return [kopf, steht(), el('div', { className: 'uhrspalten' }, el('div', { className: 'uhrspalte' }, kommendes(), entschieden()), el('div', { className: 'uhrspalte' }, faeden(liste), uhren(liste), await weiter()))].filter(Boolean);
    },
    /** Der Kalender schlägt diesen Tag auf, auch weit in der Vergangenheit. */
    zumTag(t) { const d = datum(l.k, t); monat = [d.monat, d.jahr]; gewaehlt = t; },
    /** Für „Passend zum Tisch“ am Tisch. */
    alsNaechstes: (liste) => { const n = l.kommt.filter((e) => e.allein).slice(0, 5); return [steht(), n.length ? el('h3', {}, 'Als Nächstes, wenn niemand eingreift') : null, ...n.map((e) => el('div', { className: 'kommt' }, el('small', {}, zeitText(l.k, e.tag, e.stufe)), ereignisKnopf(e))), ...faeden(liste, true)].filter(Boolean); },
    zeitblock, uhrblock,
  };
}
