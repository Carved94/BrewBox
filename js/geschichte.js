// Die Vergangenheit einer Welt als Zeitleiste, nach dem Vorbild von LegendKeeper: Balken und Punkte in Gruppen, dahinter die Zeitalter.
// Gespeichert wird der Abstand zum Jahr, in dem eure Geschichte beginnt. Ändert sich dieses Jahr, stimmen alle Abstände weiter.
import { el, symbol } from './eintrag.js';
import { feldWert } from './akte.js';
import { datum, aendereKopf, speichereKalender, zeitText } from './zeit.js';

// ---- Rechnen. Eine Stelle ist { jahr, monat, tag, genau }, p ist dasselbe als Kommazahl in Jahren. ----
const mod = (a, b) => ((a % b) + b) % b;
const jahrLang = (k) => k.monate.reduce((s, m) => s + m.tage, 0);
const vorMonat = (k, m) => k.monate.slice(0, m).reduce((s, x) => s + x.tage, 0);
export const heute = (k) => { const d = datum(k, k.tag); return { jahr: d.jahr, monat: d.monat, tag: d.tag, genau: 'tag' }; };
export const punktVon = (k, s) => s.jahr + (s.genau === 'jahr' ? 0 : vorMonat(k, s.monat) + (s.genau === 'tag' ? s.tag - 1 : 0)) / jahrLang(k);
/** Jetzt, samt Tageszeit. */
const jetztPunkt = (k) => punktVon(k, heute(k)) + k.stufe / k.zeiten.length / jahrLang(k);
const endeVon = (k, s) => punktVon(k, s) + (s.genau === 'jahr' ? 1 : (s.genau === 'monat' ? k.monate[s.monat].tage : 1) / jahrLang(k));
/** „-400“, „-400/2“ oder „-400/2/14“: Jahre seit Beginn eurer Geschichte, Monat, Tag. */
export function stelleAus(k, t) {
  const m = (t ?? '').trim().match(/^(-?\d+)(?:\/(\d+))?(?:\/(\d+))?$/);
  if (!m) return null;
  const monat = m[2] ? Math.min(k.monate.length, Math.max(1, Number(m[2]))) - 1 : 0;
  return { jahr: Number(m[1]) + k.erster[2], monat, tag: m[3] ? Math.min(k.monate[monat].tage, Math.max(1, Number(m[3]))) : 1, genau: m[3] ? 'tag' : m[2] ? 'monat' : 'jahr' };
}
export const stelleText = (k, s) => [s.jahr - k.erster[2], ...(s.genau === 'jahr' ? [] : [s.monat + 1]), ...(s.genau === 'tag' ? [s.tag] : [])].join('/');
const abTag = (k, s) => s.jahr * jahrLang(k) + vorMonat(k, s.monat) + s.tag - 1;
function ausAbTag(k, n) { const l = jahrLang(k); let r = mod(n, l), m = 0; while (r >= k.monate[m].tage) r -= k.monate[m++].tage; return { jahr: Math.floor(n / l), monat: m, tag: r + 1, genau: 'tag' }; }
/** Tag eurer Geschichte, für den Monatskalender. */
export const alsTag = (k, s) => abTag(k, s) - abTag(k, { jahr: k.erster[2], monat: k.erster[1] - 1, tag: k.erster[0] }) + 1;
/** Rückt um so viele Jahre, wie die Maus meint, in der Genauigkeit, die der Eintrag hat. */
function rueck(k, s, um) {
  if (s.genau === 'jahr') return { ...s, jahr: s.jahr + Math.round(um) };
  if (s.genau === 'monat') { const n = s.jahr * k.monate.length + s.monat + Math.round(um * k.monate.length); return { ...s, jahr: Math.floor(n / k.monate.length), monat: mod(n, k.monate.length) }; }
  return ausAbTag(k, abTag(k, s) + Math.round(um * jahrLang(k)));
}
// In Listen steht Vergangenes in der Reihenfolge, in der es geschah, hinter allem anderen. Ohne Zeitpunkt zuletzt.
const rangZeit = (x) => (x.art !== 'geschichte' ? -Infinity : /^-?\d/.test(x.felder.von ?? '') ? x.felder.von.split('/').map(Number).reduce((s, n, i) => s + (i ? n / 100 ** i : n), 0) : Infinity);
export const nachZeit = (a, b) => { const p = rangZeit(a), q = rangZeit(b); return p === q ? 0 : p < q ? -1 : 1; };
export const lesbar = (k, s) => (s.genau === 'jahr' ? `Jahr ${s.jahr}` : `${s.genau === 'tag' ? `${s.tag}. ` : ''}${k.monate[s.monat].name} ${s.jahr}`);
const kurz = (k, s) => (s.genau === 'jahr' ? String(s.jahr) : lesbar(k, s));
/** Was im Feld steht, so wie man es wieder eintippen könnte. */
const tippbar = (k, s, um) => (s ? `${um ? 'um ' : ''}${kurz(k, s)}` : '');
export function abstand(k, s) {
  const n = heute(k).jahr - s.jahr;
  return n === 0 ? 'in diesem Jahr' : n > 0 ? `vor ${n} ${n === 1 ? 'Jahr' : 'Jahren'}` : `in ${-n} ${n === -1 ? 'Jahr' : 'Jahren'}`;
}
/** Liest „335“, „um 335“, „vor 400 Jahren“, „Frost 335“, „3. Frost 335“, „3.2.335“. Sonst null. */
export function liesWann(k, text) {
  let t = text.trim().replace(/\s+/g, ' ');
  const um = /^(um|ca\.?|circa|etwa|ungefähr|~) ?/i.test(t);
  t = t.replace(/^(um|ca\.?|circa|etwa|ungefähr|~) ?/i, '').replace(/^(im |das )?jahre? /i, '');
  const gib = (s) => ({ s: { monat: 0, tag: 1, genau: 'jahr', ...s }, um });
  let m;
  if (/^(heute|jetzt)$/i.test(t)) return { s: heute(k), um };
  if ((m = t.match(/^vor (?:etwa |rund )?(\d+)(?: (jahr\w*))?$/i))) { const n = Number(m[1]) * (/jahrhundert/i.test(m[2] ?? '') ? 100 : /jahrtausend/i.test(m[2] ?? '') ? 1000 : /jahrzehnt/i.test(m[2] ?? '') ? 10 : 1); return gib({ jahr: heute(k).jahr - n }); }
  if ((m = t.match(/^in (\d+)(?: jahr\w*)?$/i))) return gib({ jahr: heute(k).jahr + Number(m[1]) });
  if ((m = t.match(/^(-?\d+)$/))) return gib({ jahr: Number(m[1]) });
  if ((m = t.match(/^(\d+)\. ?(\d+)\. ?(-?\d+)$/)) && m[2] >= 1 && m[2] <= k.monate.length && m[1] >= 1 && m[1] <= k.monate[m[2] - 1].tage) return gib({ jahr: Number(m[3]), monat: m[2] - 1, tag: Number(m[1]), genau: 'tag' });
  if ((m = t.match(/^(?:(\d+)\. ?)?(.+?) (-?\d+)$/))) {
    const i = k.monate.findIndex((x) => x.name.toLocaleLowerCase('de') === m[2].toLocaleLowerCase('de'));
    if (i >= 0 && (!m[1] || (m[1] >= 1 && m[1] <= k.monate[i].tage))) return gib({ jahr: Number(m[3]), monat: i, tag: Number(m[1] ?? 1), genau: m[1] ? 'tag' : 'monat' });
  }
  return null;
}
/** Beides aus einem Feld: „335 bis 340“. */
function liesSpanne(k, text) {
  const teile = text.split(/\s+bis\s+|\s*–\s*/);
  if (teile.length > 2) return null;
  const a = liesWann(k, teile[0]), b = teile[1] ? liesWann(k, teile[1]) : null;
  return !a || (teile[1] && !b) ? null : { von: a, bis: b };
}

/** Zeichen für Ereignisse. Sie helfen beim Wiederfinden, der Name steht immer daneben. */
const ZEICHEN = {
  Krieg: 'M5 4l14 16M19 4L5 20M4 15l5 5M20 15l-5 5', Herrschaft: 'M4 18V7l4 4 4-6 4 6 4-4v11z', Untergang: 'M12 3q5 5 5 10a5 5 0 0 1-10 0q0-2 2-4 1 2 2 2 2-3 1-8', Gründung: 'M4 20V10l8-6 8 6v10zM10 20v-6h4v6',
  Pakt: 'M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0M3 12h5M16 12h5', Tod: 'M7 21V9a5 5 0 0 1 10 0v12M4 21h16M12 9v6M10 11h4', Entdeckung: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
};
export const zeichen = (name) => { const s = symbol('geschichte'); if (ZEICHEN[name]) s.firstChild.setAttribute('d', ZEICHEN[name]); return s; };

const EUCH = 'Eure Geschichte', HAUPT = 'Welt';
const lager = (k, w) => { try { if (w === undefined) return localStorage.getItem(k); localStorage.setItem(k, w); } catch { /* ohne Speicher geht es auch */ } return null; };

/** f: oeffne(pfad), gehe(was, wert), zeige(), neu(felder) -> Pfad, kalender(tag), da(pfad) -> Eintrag */
export function geschichte(f) {
  let k = null, welt = '', alle = [], alter = [], ohneZeit = [], bezuege = new Map();
  let ansicht = lager('brewbox-geschichte') === 'liste' ? 'liste' : 'balken', s = null, gewaehlt = null, setzt = false, entwurf = null, seite = 'nichts';
  const aus = new Set(), klein = new Set(); // aus: ganz weg. klein: zugeklappt, der Name bleibt stehen.

  // ---- Bestand ----
  function rechne(liste, l, w) {
    if (w !== welt) { s = null; gewaehlt = null; buendel = null; entwurf = null; seite = 'nichts'; setzt = false; aus.clear(); klein.clear(); try { for (const g of JSON.parse(lager(`brewbox-klein-${w}`) ?? '[]')) klein.add(g); } catch { /* dann ist alles offen */ } try { s = JSON.parse(lager(`brewbox-leiste-${w}`) ?? 'null'); } catch { s = null; } }
    k = l.k; welt = w; alle = []; alter = []; ohneZeit = []; bezuege = new Map();
    const haengt = (a, b) => bezuege.set(a, [...(bezuege.get(a) ?? []), b]);
    for (const x of liste) for (const v of x.verbindungen) if (x.art === 'geschichte' || f.da(v.ziel)?.art === 'geschichte') { haengt(x.pfad, v.ziel); haengt(v.ziel, x.pfad); }
    for (const x of liste.filter((y) => y.art === 'geschichte')) {
      const von = stelleAus(k, x.felder.von), bis = stelleAus(k, x.felder.bis), e = { x, pfad: x.pfad, name: x.name, von, bis: von && bis && punktVon(k, bis) >= punktVon(k, von) ? bis : null, um: x.felder.ungefaehr === 'ja', gruppe: x.felder.gruppe || HAUPT, zeichen: x.felder.zeichen ?? '', zeitalter: x.felder.zeitalter === 'ja' };
      if (!von) { ohneZeit.push(e); continue; }
      e.p0 = punktVon(k, von); e.p1 = !e.bis ? e.p0 : e.zeitalter ? Math.max(punktVon(k, e.bis), e.p0 + 1 / jahrLang(k)) : endeVon(k, e.bis); // ein Zeitalter endet, wo das nächste beginnt
      (e.zeitalter ? alter : alle).push(e);
    }
    alter.sort((a, b) => a.p0 - b.p0);
    // Ein offenes Zeitalter reicht bis zum nächsten, das letzte bis heute.
    alter.forEach((e, i) => { if (!e.bis) { e.offen = true; e.p1 = alter.slice(i + 1).find((y) => y.p0 > e.p0)?.p0 ?? Math.max(e.p0 + 1, jetztPunkt(k)); } });
    for (const y of l.ereignisse) {
      if (y.tag == null || y.stand === 'verhindert') continue;
      const d = datum(k, y.tag), von = { jahr: d.jahr, monat: d.monat, tag: d.tag, genau: 'tag' }, p0 = punktVon(k, von) + y.stufe / k.zeiten.length / jahrLang(k);
      alle.push({ x: y.x, pfad: y.pfad, name: y.name, von, bis: null, p0, p1: p0, gruppe: EUCH, zeichen: '', euch: true, tag: y.tag, stufe: y.stufe, kommt: !y.stand });
    }
    alle.sort((a, b) => a.p0 - b.p0 || b.p1 - a.p1 || a.name.localeCompare(b.name, 'de'));
  }
  const gruppen = () => { const g = new Set(alle.map((e) => e.gruppe)); return [...[HAUPT].filter((x) => g.has(x)), ...[...g].filter((x) => x !== HAUPT && x !== EUCH).sort((a, b) => a.localeCompare(b, 'de')), ...[EUCH].filter((x) => g.has(x))]; };
  const finde = (p) => [...alle, ...alter, ...ohneZeit].find((e) => e.pfad === p) ?? null;
  const wannText = (e) => (!e.von ? 'ohne Zeitpunkt' : e.euch ? `${zeitText(k, e.tag, e.stufe)}, ${lesbar(k, e.von)}` : `${e.um ? 'um ' : ''}${lesbar(k, e.von)}${e.bis ? ` bis ${kurz(k, e.bis)}` : e.offen ? ', offenes Ende' : ''}`);
  const dauer = (e) => { if (!e.bis || e.bis.genau !== 'jahr' || e.von.genau !== 'jahr') return ''; const n = e.bis.jahr - e.von.jahr; return n ? `${n} ${n === 1 ? 'Jahr' : 'Jahre'}` : ''; };

  // ---- Balkenansicht: s.ab ist das Jahr am linken Rand, s.z sind Bildpunkte je Jahr ----
  const achse = el('div', { className: 'zlachse' }), baender = el('div', { className: 'zlbaender' }), inhalt = el('div', { className: 'zlinhalt' }), rolle = el('div', { className: 'zlrolle' }, inhalt), strich = el('div', { className: 'zljetzt' }, el('b', {}, 'heute')), geist = el('div', { className: 'zlgeist', hidden: true }), rand = el('div', { className: 'zlrand', title: 'Hier beginnt die Zeitleiste' }), schluss = el('div', { className: 'zlrand zlschluss' });
  const rahmen = el('div', { className: 'zeitleiste', tabIndex: 0, role: 'group', 'aria-label': 'Zeitleiste. Ziehen verschiebt, Mausrad oder zwei Finger zoomen, Pfeiltasten und Plus und Minus gehen auch.' }, rand, schluss, baender, achse, rolle, strich, geist);
  const stift = document.createElement('canvas').getContext('2d'), breiten = new Map();
  const breite = (t) => { if (!breiten.has(t)) { stift.font = '600 16px "Source Sans 3", sans-serif'; breiten.set(t, stift.measureText(t).width); } return breiten.get(t); };
  const b = () => rahmen.clientWidth || 800;
  const zMax = () => jahrLang(k) * 70, zMin = () => 0.002;
  const sicht = () => alle.filter((e) => !aus.has(e.gruppe));
  // Die Leiste hat einen Anfang und ein Ende: vom festgelegten Beginn oder dem frühesten Eintrag bis heute oder zum letzten. Weiter lässt sie sich weder schieben noch zoomen.
  const LINKS = 40, RECHTS = () => Math.min(b() * 0.3, 320);
  function grenzen() {
    const liste = [...alle, ...alter], h = jetztPunkt(k), p1 = Math.max(h, ...liste.map((e) => e.p1)), frueh = Math.min(h, ...liste.map((e) => e.p0)), fest = k.anfang == null ? Infinity : k.erster[2] + k.anfang;
    const p0 = Math.min(fest, liste.length > 1 ? frueh : frueh - 100);
    return [p0, Math.max(p1, p0 + 2 / jahrLang(k))];
  }
  function halte() {
    const [p0, p1] = grenzen();
    s.z = Math.min(zMax(), Math.max(s.z, (b() - LINKS - RECHTS()) / (p1 - p0)));
    s.ab = Math.max(p0 - LINKS / s.z, Math.min(s.ab, p1 + (RECHTS() - b()) / s.z));
    return [p0, p1];
  }
  const passe = () => { s = { z: 0, ab: -Infinity }; halte(); }; // alles auf einen Blick
  function zoom(um, x = b() / 2) { const z = Math.min(zMax(), Math.max(zMin(), s.z * um)), p = s.ab + x / s.z; s = { z, ab: p - x / z }; male(); }
  let merkUhr = null;
  function male() {
    if (!rahmen.isConnected || rahmen.hidden || !k || !s) return;
    const [beginn, ende] = halte(), x = (p) => (p - s.ab) * s.z, w = b();
    rand.hidden = x(beginn) <= 0; rand.style.width = `${Math.max(0, x(beginn))}px`;
    schluss.hidden = x(ende) >= w; schluss.style.left = `${Math.max(0, x(ende))}px`;
    clearTimeout(merkUhr); merkUhr = setTimeout(() => lager(`brewbox-leiste-${welt}`, JSON.stringify(s)), 400);
    // Zeitalter als Flächen. Überschneiden sie sich, stehen ihre Namen untereinander.
    const enden = [];
    baender.replaceChildren(...alter.flatMap((e, i) => {
      const l = x(e.p0), r = x(e.p1);
      let reihe = enden.findIndex((z) => z <= l + 1);
      if (reihe < 0) reihe = enden.push(0) - 1;
      enden[reihe] = r;
      if (r < 0 || l > w) return [];
      const vl = Math.max(0, l), vr = Math.min(w, r), n = el('button', { className: `zlalter ton${i % 4}${e.pfad === gewaehlt ? ' gewaehlt' : ''}`, 'data-k': `zl:${e.pfad}`, title: `${e.name}\n${wannText(e)}`, onclick: () => waehle(e.pfad) }, vr - vl > 46 ? el('span', {}, e.name) : null), flaeche = el('i', { className: `ton${i % 4}` });
      for (const q of [n, flaeche]) { q.style.left = `${vl}px`; q.style.width = `${Math.max(3, vr - vl)}px`; }
      n.style.top = `${reihe * 30}px`;
      return [flaeche, n];
    }));
    const kopf = enden.length * 30;
    rahmen.style.setProperty('--kopf', `${kopf}px`);
    maleAchse(x, w, beginn, ende);
    const jetzt = x(jetztPunkt(k));
    strich.hidden = jetzt < 0 || jetzt > w; strich.style.left = `${jetzt}px`;
    // Je Gruppe eine Bahn. Gepackt wird über alles, nicht nur das Sichtbare, sonst spränge es beim Schieben.
    // Passt nicht alles untereinander ins Bild, wird eng Liegendes großzügiger zu einer Zahl gebündelt. So sieht man jede Gruppe ohne zu scrollen.
    const breiteVon = (t, e) => breite(t.e ? e.name : `${t.haufen.length} Ereignisse`) + 42;
    function packe(eng) {
      let oben = 6;
      const bahnen = gruppen().filter((y) => !aus.has(y)).map((g) => {
        const es = klein.has(g) ? [] : alle.filter((e) => e.gruppe === g), stuecke = [], enden_ = [], von = oben;
        for (let i = 0; i < es.length; i++) { // drei und mehr Punkte fast auf derselben Stelle werden eine Zahl
          let j = i;
          while (es[j + 1] && es[j].pfad !== gewaehlt && es[j + 1].pfad !== gewaehlt && es[j].p0 === es[j].p1 && es[j + 1].p0 === es[j + 1].p1 && x(es[j + 1].p0) - x(es[j].p0) < eng) j++;
          if (j - i > 2 || (eng > 14 && j > i)) { stuecke.push({ haufen: es.slice(i, j + 1) }); i = j; } else stuecke.push({ e: es[i] });
        }
        for (const t of stuecke) {
          const e = t.e ?? t.haufen[0], l = x(e.p0), bb = t.e && e.p1 > e.p0 ? Math.max(6, (e.p1 - e.p0) * s.z) : 0, lb = breiteVon(t, e), r = l + (bb > lb ? bb : bb + lb);
          t.reihe = enden_.findIndex((z) => z < l - 10);
          if (t.reihe < 0) t.reihe = enden_.push(0) - 1;
          enden_[t.reihe] = r;
        }
        oben += 26 + enden_.length * 38 + 12;
        return { g, von, stuecke };
      });
      return { bahnen, oben };
    }
    const platz = rahmen.clientHeight - kopf - 34;
    const pack = [14, 26, 44, 70, 110].reduce((da, eng) => (da.oben <= platz ? da : packe(eng)), { oben: Infinity }), gut = pack.oben <= platz ? pack : packe(26);
    const teile = [], { bahnen, oben: hoehe } = gut;
    for (const { g, von: oben, stuecke } of bahnen) {
      const gi = gruppen().indexOf(g);
      const zu = klein.has(g), zahl = alle.filter((e) => e.gruppe === g).length;
      teile.push(Object.assign(el('button', { className: 'zlgruppe', 'data-k': `zk:${g}`, 'aria-expanded': String(!zu), title: zu ? 'Aufklappen' : 'Zuklappen', onclick: () => { zu ? klein.delete(g) : klein.add(g); lager(`brewbox-klein-${welt}`, JSON.stringify([...klein])); male(); } }, `${zu ? '▸' : '▾'} ${g}${zu ? ` (${zahl})` : ''}`), { style: `top:${oben}px` }));
      for (const t of stuecke) {
        const e = t.e ?? t.haufen[0], l = x(e.p0), text = t.e ? e.name : `${t.haufen.length} Ereignisse`, balken = t.e && e.p1 > e.p0, bb = balken ? Math.max(6, (e.p1 - e.p0) * s.z) : 0, lb = breiteVon(t, e), drin = bb > lb, r = l + (drin ? bb : bb + lb);
        const { reihe } = t;
        if (r < -40 || l > w + 40) continue;
        const n = el('button', { className: `zlding g${gi % 5}${balken ? ' balken_' : ''}${drin ? ' drin' : ''}${e.um ? ' ungefaehr' : ''}${t.haufen ? ' haufen' : ''}${e.kommt ? ' kommt_' : ''}${t.e && e.pfad === gewaehlt ? ' gewaehlt' : ''}`, 'data-k': `zl:${t.haufen ? 'h' : ''}${e.pfad}`, 'data-pfad': t.haufen ? '' : e.pfad, title: t.haufen ? t.haufen.slice(0, 12).map((y) => y.name).join('\n') : `${e.name}\n${wannText(e)}`, onclick: () => { if (t.haufen) zeigeBuendel(t.haufen); else waehle(e.pfad); } },
          balken ? el('i', { className: 'zlbalken' }) : null, el('span', { className: 'zlmarke' }, t.haufen ? '⋯' : zeichen(e.zeichen)), el('span', { className: 'zlname' }, text));
        const bl = Math.max(l, -6000), br = Math.min(l + bb, w + 6000); // sehr lange Balken kappen, sonst rechnet der Browser mit Millionen Punkten
        n.style.left = `${bl}px`; n.style.top = `${oben + 26 + reihe * 38}px`; n.style.width = `${drin ? br - bl : (balken ? br - bl : 0) + lb}px`;
        if (balken) { n.firstChild.style.width = `${br - bl}px`; n.style.paddingLeft = `${drin ? Math.min(Math.max(0, 4 - bl), Math.max(0, br - bl - lb)) : br - bl + 4}px`; /* der Name bleibt im Bild oder steht hinter dem kurzen Balken */ }
        teile.push(n);
      }
    }
    const fokus = document.activeElement?.dataset?.k, drin = rahmen.contains(document.activeElement);
    inhalt.replaceChildren(...teile); inhalt.style.height = `${hoehe}px`;
    if (drin && fokus) rahmen.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    if (drin && !rahmen.contains(document.activeElement)) rahmen.focus({ preventScroll: true });
  }
  function maleAchse(x, w, beginn, ende) {
    const lang = jahrLang(k), striche = [], jahr0 = Math.floor(s.ab), jahr1 = Math.ceil(s.ab + w / s.z), strichAn = (p, t, dick, l = x(p)) => { if (l < -120 || l > w || p > ende || (p < beginn && x(beginn) > l + 1)) return; const n = el('span', { className: dick ? 'dick' : '' }, t); n.style.left = `${l}px`; striche.push(n); };
    const tagpx = s.z / lang, monpx = s.z / k.monate.length;
    if (tagpx >= 9 || monpx >= 74) {
      const jeder = [1, 2, 5, 10].find((n) => n * tagpx >= 30) ?? 0;
      for (let j = jahr0; j <= jahr1; j++) for (let m = 0; m < k.monate.length; m++) {
        const p = j + vorMonat(k, m) / lang;
        if (x(p) > w || x(p) + k.monate[m].tage * tagpx < -120) continue;
        // Ganz nah dran liegt der Monatsanfang oft links draußen. Dann bleibt der Name am Rand stehen, sonst sähe man nur Tage.
        const name = `${k.monate[m].name} ${j}`, l = Math.max(x(p), Math.min(0, x(p) + k.monate[m].tage * tagpx - breite(name) - 8));
        strichAn(p, name, true, l);
        if (jeder && tagpx >= 9) for (let t = jeder === 1 ? 2 : jeder; t <= k.monate[m].tage; t += jeder) if (x(p + (t - 1) / lang) - l > breite(name) + 8) strichAn(p + (t - 1) / lang, `${t}.`, false);
      }
    } else {
      const schritt = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 50000].find((n) => n * s.z >= 64) ?? 100000;
      for (let j = Math.floor(jahr0 / schritt) * schritt; j <= jahr1; j += schritt) strichAn(j, String(j), j % (schritt * 5) === 0);
    }
    achse.replaceChildren(...striche);
  }
  const naheran = (es) => { const p0 = es[0].p0, p1 = es.at(-1).p0, sp = Math.max(p1 - p0, 1 / jahrLang(k)); s = { z: Math.min(zMax(), (b() * 0.7) / sp), ab: 0 }; s.ab = p0 - 60 / s.z; male(); };
  const hin = (e) => { if (!e?.von) return; s ??= { z: 4, ab: 0 }; const x0 = (e.p0 - s.ab) * s.z; if (x0 < 10 || x0 > b() - Math.min(b() * 0.6, breite(e.name) + 60)) s.ab = e.p0 - (b() * 0.35) / s.z; };
  let buendel = null; // Pfade: was in dem angetippten Bündel steckt
  /** Am selben Tag hilft kein Heranzoomen mehr. Darum steht alles aus dem Bündel als Liste daneben. */
  function zeigeBuendel(es) { buendel = es.map((e) => e.pfad); gewaehlt = null; entwurf = null; maleSeite(true); male(); }
  function waehle(pfad) { gewaehlt = gewaehlt === pfad && !entwurf ? null : pfad; entwurf = null; maleSeite(true); if (gewaehlt && ansicht === 'balken' && !finde(gewaehlt)?.zeitalter) hin(finde(gewaehlt)); male(); if (ansicht === 'liste') maleListe(); }

  // ---- Zeigen mit Maus, Finger und Tasten ----
  const zeiger = new Map();
  let start = null, zieht = null;
  const ort = (ev) => { const r = rahmen.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  /** Wie genau ein Punkt auf dem Bild sein kann, hängt davon ab, wie nah man dran ist. */
  function stelleBei(x) {
    const p = s.ab + x / s.z, lang = jahrLang(k);
    if (s.z / lang >= 7) return ausAbTag(k, Math.floor(p * lang + 1e-6));
    if (s.z / k.monate.length >= 12) return { ...ausAbTag(k, Math.floor(p * lang + 1e-6)), tag: 1, genau: 'monat' };
    const r = [1, 5, 10, 50, 100, 500, 1000].find((n) => n * s.z >= 4) ?? 5000;
    return { jahr: r === 1 ? Math.floor(p) : Math.round(p / r) * r, monat: 0, tag: 1, genau: 'jahr' };
  }
  rahmen.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const f_ = ev.deltaMode ? 30 : 1;
    // Geht es unten weiter, rollt das Rad. Gezoomt wird dann mit Strg oder über der Jahresleiste oben.
    const rollt = rolle.scrollHeight > rolle.clientHeight + 1 && !ev.ctrlKey && !ev.metaKey && ort(ev)[1] >= rolle.offsetTop;
    if (ev.shiftKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { s.ab += ((ev.deltaX || ev.deltaY) * f_) / s.z; male(); } else if (rollt) rolle.scrollTop += ev.deltaY * f_; else zoom(Math.exp(-ev.deltaY * f_ * 0.0018), ort(ev)[0]);
  }, { passive: false });
  rahmen.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0) return;
    zeiger.set(ev.pointerId, ort(ev));
    if (zeiger.size > 1) { zieht = null; geist.hidden = true; return; }
    start = { x: ort(ev)[0], y: ort(ev)[1], ab: s.ab, oben: rolle.scrollTop, bewegt: false };
    const d = ev.target.closest('.zlding.gewaehlt'), e = d && finde(d.dataset.pfad);
    zieht = setzt ? { was: 'neu' } : e && !e.euch ? { was: 'ding', e, d, links: Number.parseFloat(d.style.left) } : { was: 'schieben' };
  });
  rahmen.addEventListener('pointermove', (ev) => {
    if (!zeiger.has(ev.pointerId)) return;
    const alt = zeiger.get(ev.pointerId), neu = ort(ev);
    if (zeiger.size === 2) {
      const [, c] = [...zeiger].find(([id]) => id !== ev.pointerId), vor = Math.abs(alt[0] - c[0]), nach = Math.abs(neu[0] - c[0]);
      zeiger.set(ev.pointerId, neu); start.bewegt = true;
      s.ab -= (neu[0] - alt[0]) / 2 / s.z;
      if (vor > 12 && nach > 12) zoom(nach / vor, (neu[0] + c[0]) / 2); else male();
      return;
    }
    zeiger.set(ev.pointerId, neu);
    const dx = neu[0] - start.x, dy = neu[1] - start.y;
    if (!zieht || (!start.bewegt && Math.hypot(dx, dy) < 6)) return;
    if (!start.bewegt) { start.bewegt = true; try { rahmen.setPointerCapture(ev.pointerId); } catch { /* Zeiger schon weg */ } }
    if (zieht.was === 'schieben') { s.ab = start.ab - dx / s.z; rolle.scrollTop = start.oben - dy; male(); }
    if (zieht.was === 'ding') { const z = rueck(k, zieht.e.von, dx / s.z); zieht.d.style.left = `${zieht.links + dx}px`; zeigeGeist(neu[0], neu[0], lesbar(k, z)); }
    if (zieht.was === 'neu') { const [l, r] = [start.x, neu[0]].sort((p, q) => p - q); zeigeGeist(l, r, `${kurz(k, stelleBei(l))} bis ${kurz(k, stelleBei(r))}`); }
  });
  const zeigeGeist = (l, r, t) => { geist.hidden = false; geist.style.left = `${l}px`; geist.style.width = `${Math.max(2, r - l)}px`; geist.replaceChildren(el('b', {}, t)); };
  const los = (gilt) => (ev) => {
    if (!zeiger.delete(ev.pointerId) || zeiger.size) return;
    const z = zieht, bewegt = start.bewegt, x = ort(ev)[0];
    zieht = null; geist.hidden = true;
    if (bewegt || z?.was === 'neu') { // Das Loslassen nach dem Ziehen ist kein Klick
      const still = (c) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener('click', still, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', still, { capture: true }), 50);
    }
    if (z?.was === 'neu' && gilt) {
      const [l, r] = [start.x, x].sort((p, q) => p - q), a = stelleBei(l), c = stelleBei(r);
      setzt = false;
      schreibe({ wann: kurz(k, a), bis: bewegt && kurz(k, c) !== kurz(k, a) ? kurz(k, c) : '' });
    }
    if (z?.was === 'ding' && bewegt) {
      const um = (x - start.x) / s.z, { e } = z, von = stelleText(k, rueck(k, e.von, um)), weit = punktVon(k, rueck(k, e.von, um)) - punktVon(k, e.von);
      if (gilt && von !== e.x.felder.von) aendereKopf(e.pfad, { von, ...(e.bis ? { bis: stelleText(k, rueck(k, e.bis, weit)) } : {}) }); else male();
    }
  };
  rahmen.addEventListener('pointerup', los(true));
  rahmen.addEventListener('pointercancel', los(false));
  rahmen.addEventListener('keydown', (ev) => {
    const weg = { ArrowLeft: -80, ArrowRight: 80 }[ev.key];
    if (weg) { s.ab += weg / s.z; male(); } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') rolle.scrollTop += ev.key === 'ArrowUp' ? -60 : 60; else if (ev.key === '+') zoom(1.4); else if (ev.key === '-') zoom(1 / 1.4); else if (ev.key === 'Escape' && setzt) { setzt = false; maleKopf(); } else return;
    ev.preventDefault();
  });
  new ResizeObserver(() => { if (s) male(); }).observe(rahmen);

  // ---- Formular und Einzelheiten neben der Leiste ----
  const neben = el('aside', { className: 'zlseite', 'aria-label': 'Ereignis' });
  function schreibe(neu) { entwurf = { pfad: null, name: '', wann: '', bis: '', gruppe: '', zeichen: '', zeitalter: false, zu: [], ...neu }; gewaehlt = entwurf.pfad; seite = ''; maleKopf(); maleSeite(true); male(); }
  function bearbeite(e) { schreibe({ pfad: e.pfad, name: e.name, wann: tippbar(k, e.von, e.um), bis: tippbar(k, e.bis), gruppe: e.x.felder.gruppe ?? '', zeichen: e.zeichen, zeitalter: e.zeitalter }); }
  const wahl = (n, an, tu, kind) => el('button', { type: 'button', 'aria-pressed': String(an), 'data-k': `zw:${n}`, onclick: tu }, kind ?? null, n);
  function formular() {
    const d = entwurf, eingabe = (n, name, platz, mehr = {}) => { const i = el('input', { value: d[n], placeholder: platz, 'data-k': `zf:${n}`, autocomplete: 'off', oninput: () => { d[n] = i.value; meldung.textContent = ''; }, ...mehr }); return el('label', {}, name, i); };
    const meldung = el('p', { className: 'bildmeldung', role: 'status' }), wunsch = el('div', { className: 'chips auswahl', role: 'group', 'aria-label': 'Zeichen' });
    const maleZ = () => wunsch.replaceChildren(...Object.keys(ZEICHEN).map((n) => wahl(n, d.zeichen === n, () => { d.zeichen = d.zeichen === n ? '' : n; maleZ(); }, zeichen(n))));
    const schalter = el('div', { className: 'chips auswahl', role: 'group', 'aria-label': 'Was ist es?' }), maleA = () => { schalter.replaceChildren(wahl('Ereignis', !d.zeitalter, () => { d.zeitalter = false; maleA(); }), wahl('Zeitalter', d.zeitalter, () => { d.zeitalter = true; maleA(); })); nurEreignis.hidden = d.zeitalter; };
    const nurEreignis = el('div', {}, eingabe('gruppe', 'Gruppe, frei wählbar', 'z. B. Kriege, Adel, Kirche', { onfocus: () => { vorschlag.hidden = false; } }));
    const bekannte = gruppen().filter((g) => g !== EUCH && g !== HAUPT), vorschlag = el('div', { className: 'chips', hidden: !bekannte.length }, ...bekannte.map((g) => el('button', { type: 'button', onclick: () => { d.gruppe = g; nurEreignis.querySelector('input').value = g; } }, g)));
    nurEreignis.append(vorschlag, el('label', {}, 'Zeichen'), wunsch);
    maleZ(); maleA();
    return el('form', { onsubmit: async (ev) => {
      ev.preventDefault();
      const w = d.wann.trim() ? liesSpanne(k, d.wann) : null, bis = d.bis.trim() ? liesWann(k, d.bis) : w?.bis ?? null;
      if (!d.name.trim()) { meldung.textContent = 'Es braucht einen Namen.'; form(ev).querySelector('input').focus(); return; }
      if ((d.wann.trim() && !w) || (d.bis.trim() && !bis)) { meldung.textContent = `Das verstehe ich nicht als Zeit: „${d.wann.trim() && !w ? d.wann : d.bis}“. Es geht zum Beispiel: ${beispiele()}.`; return; }
      if (w && bis && endeVon(k, bis.s) <= punktVon(k, w.von.s)) { meldung.textContent = 'Das Ende liegt vor dem Anfang.'; return; }
      ev.submitter?.setAttribute('disabled', '');
      const felder = { von: w ? stelleText(k, w.von.s) : '', bis: w && bis ? stelleText(k, bis.s) : '', ungefaehr: w?.von.um ? 'ja' : '', gruppe: d.zeitalter ? '' : d.gruppe.trim(), zeichen: d.zeitalter ? '' : d.zeichen, zeitalter: d.zeitalter ? 'ja' : '' };
      document.activeElement?.blur();
      entwurf = null;
      if (d.pfad) { gewaehlt = d.pfad; await aendereKopf(d.pfad, { name: d.name.trim(), ...felder }); } else { const zu = d.zu; gewaehlt = await f.neu({ name: d.name.trim(), ...Object.fromEntries(Object.entries(felder).filter(([, y]) => y)) }, zu); }
      seite = ''; nachher = true;
      f.zeige();
    } }, el('h2', {}, d.pfad ? 'Bearbeiten' : 'Neu in der Geschichte'), d.zu.length ? el('p', { className: 'frage' }, `Wird verknüpft mit ${d.zu.map((q) => f.da(q)?.name).join(', ')}.`) : null, schalter, eingabe('name', 'Name', d.zeitalter ? 'z. B. Zeit der Asche' : 'Was geschah?'), el('div', { className: 'zwei' }, eingabe('wann', 'Wann', 'Jahr oder „vor 400 Jahren“'), eingabe('bis', 'Bis (kann leer sein)', '')),
    el('p', { className: 'frage klein' }, `Es geht: ${beispiele()}.`), nurEreignis, meldung, el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': 'zfertig' }, d.pfad ? 'Sichern' : 'Eintragen'), el('button', { type: 'button', className: 'leise', 'data-k': 'zfab', onclick: () => { entwurf = null; maleSeite(true); male(); } }, 'Abbrechen')));
  }
  const form = (ev) => ev.target.closest('form');
  const beispiele = () => { const j = heute(k).jahr; return `${j - 20}, um ${j - 300}, vor 400 Jahren, ${k.monate[0].name} ${j - 1}, 3. ${k.monate[0].name} ${j - 1}`; };
  let nachher = false; // nach dem Eintragen dorthin schieben
  function maleSeite(jetzt = false) {
    const e = gewaehlt ? finde(gewaehlt) : null, marke = entwurf ? `form:${entwurf.pfad}` : e ? `${e.pfad}|${e.x.roh}|${(bezuege.get(e.pfad) ?? []).map((p) => f.da(p)?.name).join()}|${k.erster.join()}` : buendel ? `buendel:${buendel.map((p) => `${finde(p)?.name}${finde(p)?.kommt}`).join('|')}` : 'leer';
    if (!jetzt && marke === seite) return; // ein Abgleich reißt niemandem das Formular weg
    if (!jetzt && entwurf) return;
    const drin = (buendel ?? []).map(finde).filter(Boolean);
    seite = marke; neben.hidden = !entwurf && !e && !drin.length;
    haupt.classList.toggle('mitseite', !neben.hidden);
    if (entwurf) { neben.replaceChildren(formular()); const i = neben.querySelector('[data-k="zf:name"]'); i.focus({ preventScroll: false }); return; }
    if (!e) {
      neben.replaceChildren(...(drin.length ? [el('div', { className: 'zlkopf' }, el('h2', {}, `${drin.length} Ereignisse`), el('button', { className: 'leise', 'aria-label': 'Schließen', 'data-k': 'zlzu', onclick: () => { buendel = null; maleSeite(true); male(); } }, '✕')),
        drin.at(-1).p0 - drin[0].p0 > 1 / jahrLang(k) ? el('div', { className: 'chips' }, el('button', { 'data-k': 'zlnaheran', onclick: () => naheran(drin) }, 'Näher heran')) : null,
        el('div', { className: 'zlbuendel' }, ...drin.map((y) => el('button', { className: `treffer${y.kommt ? ' kommt_' : ''}`, 'data-k': `zbu:${y.pfad}`, onclick: () => waehle(y.pfad) }, zeichen(y.zeichen), el('span', {}, el('b', {}, y.name), el('small', {}, [wannText(y), y.kommt && 'steht noch aus'].filter(Boolean).join(' · '))))))].filter(Boolean) : []));
      return;
    }
    const blick = feldWert(e.x.roh, 'seite:Auf einen Blick') || feldWert(e.x.roh, 'teil:Ausführlich/Verlauf'), text = blick.replace(/\*\*|==|^- /gm, '');
    const da = [...new Set(bezuege.get(e.pfad) ?? [])].map(f.da).filter((y) => y && !y.tot);
    neben.replaceChildren(...[buendel?.includes(e.pfad) ? el('button', { className: 'leise', 'data-k': 'zlbuendel', onclick: () => waehle(e.pfad) }, `‹ Alle ${buendel.length} Ereignisse`) : null, el('div', { className: 'zlkopf' }, zeichen(e.zeichen), el('h2', {}, e.name), el('button', { className: 'leise', 'aria-label': 'Schließen', 'data-k': 'zlzu', onclick: () => { buendel = null; waehle(e.pfad); } }, '✕')),
      el('p', { className: 'zlwann' }, el('b', {}, wannText(e)), e.von && !e.euch ? el('span', {}, [abstand(k, e.von), dauer(e)].filter(Boolean).join(' · ')) : null), e.zeitalter || e.euch ? el('p', { className: 'frage' }, e.euch ? EUCH : 'Zeitalter') : el('p', { className: 'frage' }, `Gruppe: ${e.gruppe}`),
      text ? el('p', {}, text.length > 320 ? `${text.slice(0, 320).replace(/\s+\S*$/, '')} …` : text) : el('p', { className: 'frage' }, 'Noch nicht beschrieben.'),
      da.length ? el('div', { className: 'chips' }, ...da.map((y) => el('button', { 'data-art': y.art, 'data-k': `zb:${y.pfad}`, onclick: () => f.oeffne(y.pfad) }, symbol(y.art), y.kurz))) : null,
      el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': 'zlakte', onclick: () => f.oeffne(e.pfad) }, 'Akte öffnen'), e.euch ? null : el('button', { 'data-k': 'zlbearbeiten', onclick: () => bearbeite(e) }, 'Zeit ändern'), e.von?.genau === 'tag' ? el('button', { 'data-k': 'zlkalender', onclick: () => f.kalender(e.euch ? e.tag : alsTag(k, e.von)) }, 'Im Kalender') : null),
      e.von && !e.euch && !e.zeitalter && ansicht === 'balken' ? el('p', { className: 'frage klein' }, 'Solange es ausgewählt ist, lässt es sich auf der Leiste verschieben.') : null].filter(Boolean));
  }

  // ---- Liste: von früher nach heute, unter den Zeitaltern ----
  const listenplatz = el('div', { className: 'zlliste' });
  function maleListe() {
    const h = jetztPunkt(k), reihe = [...alter.map((e) => ({ p: e.p0, r: 0, e })), ...sicht().map((e) => ({ p: e.p0, r: 1, e })), { p: h, r: 2, heute: true }].sort((a, c) => a.p - c.p || a.r - c.r);
    const zeile = (e) => el('li', { className: e.pfad === gewaehlt ? 'gewaehlt' : '' }, el('small', {}, e.von ? `${e.um ? 'um ' : ''}${kurz(k, e.von)}${e.bis ? ` bis ${kurz(k, e.bis)}` : ''}` : ''), el('button', { className: `treffer${e.kommt ? ' kommt_' : ''}`, 'data-k': `zli:${e.pfad}`, onclick: () => waehle(e.pfad) }, zeichen(e.zeichen), el('span', {}, el('b', {}, e.name), el('small', {}, [e.gruppe !== HAUPT && e.gruppe, e.kommt && 'steht noch aus', feldWert(e.x.roh, 'seite:Auf einen Blick').replace(/\*\*|==/g, '').replace(/\s+/g, ' ').slice(0, 140)].filter(Boolean).join(' · ')))));
    listenplatz.replaceChildren(el('ol', {}, ...reihe.map((t) => (t.heute ? el('li', { className: 'zlheute' }, el('span', {}, `heute, ${lesbar(k, heute(k))}`)) : t.r === 0 ? el('li', { className: 'zlalterkopf' }, el('button', { 'data-k': `zli:${t.e.pfad}`, onclick: () => waehle(t.e.pfad) }, el('b', {}, t.e.name), el('small', {}, wannText(t.e)))) : zeile(t.e)))));
  }

  // ---- Kopf und Rahmen ----
  const kopf = el('div', { className: 'zlleiste' }), tipps = el('p', { className: 'frage klein zltipp' }), losePlatz = el('div', {}), haupt = el('div', { className: 'zlhaupt' }, el('div', { className: 'zlfeld' }, rahmen, listenplatz), neben), leer = el('div', { className: 'zlleer' });
  const wurzel = el('section', { className: 'tafel geschichte' }, kopf, leer, haupt, tipps, losePlatz);
  function maleKopf() {
    const g = gruppen(), jahr = el('input', { type: 'number', inputMode: 'numeric', value: k.erster[2], 'aria-label': 'In welchem Jahr beginnt eure Geschichte?', 'data-k': 'zljahr', onchange: async () => { const n = Number.parseInt(jahr.value, 10); if (!Number.isFinite(n) || n === k.erster[2]) return; const um = n - k.erster[2]; if (s) s.ab += um; jahr.blur(); await speichereKalender(welt, { ...k, erster: [k.erster[0], k.erster[1], n] }); f.zeige(); } });
    const modus = (a, n) => el('button', { 'aria-pressed': String(ansicht === a), 'data-k': `zla:${a}`, onclick: () => { ansicht = a; setzt = false; lager('brewbox-geschichte', a); zeichne(); } }, n);
    const anfang = el('input', { type: 'number', inputMode: 'numeric', value: k.anfang == null ? '' : k.erster[2] + k.anfang, placeholder: s || alle.length + alter.length ? String(Math.floor(grenzen()[0])) : '', title: 'Leer heißt: beim frühesten Eintrag. Liegt ein Eintrag noch davor, beginnt sie dort.', 'aria-label': 'In welchem Jahr beginnt die Zeitleiste?', 'data-k': 'zlanfang', onchange: async () => { const n = Number.parseInt(anfang.value, 10), neu = Number.isFinite(n) ? n - k.erster[2] : null; if (neu === k.anfang) return; anfang.blur(); await speichereKalender(welt, { ...k, anfang: neu }); s = null; f.zeige(); } });
    if (['zljahr', 'zlanfang'].some((n) => document.activeElement === kopf.querySelector(`[data-k=${n}]`))) return;
    kopf.replaceChildren(...[el('div', { className: 'modus', role: 'group', 'aria-label': 'Darstellung' }, modus('balken', 'Zeitleiste'), modus('liste', 'Liste')),
      el('button', { className: 'haupt', 'data-k': 'zlneu', onclick: () => schreibe({}) }, '+ Eintragen'),
      ansicht === 'balken' && alle.length + alter.length ? el('button', { 'aria-pressed': String(setzt), className: setzt ? 'an' : '', 'data-k': 'zlsetzen', onclick: () => { setzt = !setzt; maleKopf(); } }, setzt ? 'Abbrechen' : 'Auf die Leiste zeichnen') : null,
      ansicht === 'balken' && alle.length + alter.length ? el('div', { className: 'zlzoom' }, el('button', { 'aria-label': 'Weiter weg', 'data-k': 'zlweg', onclick: () => zoom(1 / 1.6) }, '−'), el('button', { 'aria-label': 'Näher heran', 'data-k': 'zlnah', onclick: () => zoom(1.6) }, '+'), el('button', { 'data-k': 'zlalles', onclick: () => { passe(); male(); } }, 'Alles'), el('button', { 'data-k': 'zlheute', onclick: () => { const h = jetztPunkt(k); s.z = Math.max(s.z, jahrLang(k) * 2); s.ab = h - b() * 0.5 / s.z; male(); } }, 'Heute')) : null,
      ansicht === 'balken' ? el('label', { className: 'zljahr' }, 'Leiste ab Jahr', anfang) : null, el('label', { className: 'zljahr' }, 'Eure Geschichte beginnt im Jahr', jahr),
      g.length > 1 ? el('div', { className: 'chips zlgruppen', role: 'group', 'aria-label': 'Gruppen zeigen' }, ...g.map((n, i) => el('button', { 'aria-pressed': String(!aus.has(n)), 'data-k': `zg:${n}`, onclick: () => { aus.has(n) ? aus.delete(n) : aus.add(n); zeichne(); } }, el('i', { className: `g${i % 5}` }), n))) : null].filter(Boolean));
    rahmen.classList.toggle('setzt', setzt);
    tipps.hidden = ansicht !== 'balken' || !(alle.length + alter.length); tipps.textContent = setzt ? 'Antippen setzt einen Zeitpunkt, ziehen eine Dauer. Je näher du heranzoomst, desto genauer: Jahre, Monate, Tage.' : 'Ziehen verschiebt, Mausrad oder zwei Finger zoomen, von Jahrhunderten bis zum einzelnen Tag.';
  }
  function zeichne() {
    maleKopf();
    const nichts = !alle.some((e) => !e.euch) && !alter.length;
    leer.hidden = !nichts || !!entwurf;
    if (nichts) leer.replaceChildren(el('h2', {}, 'Womit anfangen?'), el('p', {}, 'Von hinten nach vorn geht es am leichtesten: erst die Wunde, dann ihr Grund. Fünf Einträge reichen für eine Welt, die sich alt anfühlt.'),
      el('ol', {}, ...[['Was ist das schlimmste Ereignis, an das sich die Ältesten erinnern?', { zeichen: 'Untergang', wann: 'vor 60 Jahren' }], ['Wer hat dieses Land gegründet oder erobert, und wen hat es das gekostet?', { zeichen: 'Gründung', wann: 'vor 400 Jahren' }], ['Welche Zeit nennen alle die gute alte?', { zeitalter: true, wann: 'vor 300 Jahren', bis: 'vor 60 Jahren' }], ['Welcher Krieg, welcher Pakt bestimmt bis heute, wer wen hasst?', { zeichen: 'Krieg', wann: 'vor 100 Jahren' }], ['Was liegt so weit zurück, dass es nur noch Legende ist?', { zeichen: 'Entdeckung', wann: 'um -1000' }]].map(([t, d], i) => el('li', {}, t, ' ', el('button', { className: 'plus', 'data-k': `zlstart:${i}`, onclick: () => schreibe(d) }, '+ Eintragen')))));
    rahmen.hidden = ansicht !== 'balken' || (nichts && !alle.length); listenplatz.hidden = ansicht !== 'liste' || nichts;
    if (ansicht === 'balken' && !rahmen.hidden) { if (!s || !Number.isFinite(s.z) || !Number.isFinite(s.ab)) passe(); if (nachher) hin(finde(gewaehlt)); male(); }
    nachher = false;
    if (ansicht === 'liste') maleListe();
    maleSeite();
    losePlatz.replaceChildren(...(ohneZeit.length ? [el('h3', {}, 'Noch ohne Zeitpunkt'), el('div', { className: 'chips' }, ...ohneZeit.map((e) => el('button', { 'data-k': `zo:${e.pfad}`, onclick: () => bearbeite(e) }, zeichen(e.zeichen), e.name)))] : []));
  }

  // ---- In der Akte ----
  const listeFuer = (pfad) => [...new Set(bezuege.get(pfad) ?? [])].map(finde).filter((e) => e && !e.euch).sort((a, c) => (a.p0 ?? Infinity) - (c.p0 ?? Infinity));
  return {
    rechne, wurzel, zeichne,
    wann: (pfad) => { const e = finde(pfad); return e?.von ? wannText(e) : ''; },
    amTag: (t) => alle.filter((e) => !e.euch && e.von.genau === 'tag' && alsTag(k, e.von) === t),
    /** Wann? In der Akte eines Ereignisses der Vergangenheit. */
    zeitblock(x) {
      const e = finde(x.pfad);
      if (!e) return null;
      return el('section', { className: 'aktenteil zeitblock', 'data-gruppe': 'Wann' }, el('h3', {}, 'Wann'), el('p', { className: 'zlwann' }, el('b', {}, e.von ? wannText(e) : 'Noch ohne Zeitpunkt'), e.von ? el('span', {}, [abstand(k, e.von), dauer(e), e.zeitalter ? 'Zeitalter' : `Gruppe: ${e.gruppe}`].filter(Boolean).join(' · ')) : null),
        el('div', { className: 'chips' }, el('button', { 'data-k': 'zbaendern', onclick: () => { bearbeite(e); f.gehe('geschichte', ''); } }, e.von ? 'Zeit ändern' : 'Zeitpunkt eintragen'), e.von ? el('button', { 'data-k': 'zbzeigen', onclick: () => { ansicht = 'balken'; entwurf = null; gewaehlt = e.pfad; seite = ''; nachher = true; f.gehe('geschichte', ''); } }, 'Auf der Zeitleiste') : null));
    },
    /** Was in der Vergangenheit mit dieser Akte zu tun hat. */
    block(x) {
      const es = listeFuer(x.pfad);
      return el('section', { className: `aktenteil${es.length ? '' : ' leise-teil'}`, 'data-gruppe': 'Vergangenes' }, el('h3', {}, 'In der Geschichte der Welt'),
        ...es.map((e) => el('div', { className: 'kommt' }, el('small', {}, e.von ? `${e.um ? 'um ' : ''}${kurz(k, e.von)}${e.bis ? ` bis ${kurz(k, e.bis)}` : ''}` : 'ohne Zeit'), el('button', { className: 'ereignis', 'data-k': `gz:${e.pfad}`, onclick: () => f.oeffne(e.pfad) }, zeichen(e.zeichen), el('span', {}, e.name)))),
        el('div', { className: 'chips' }, el('button', { className: 'plus', 'data-k': 'gzneu', onclick: () => { schreibe({ zu: [x.pfad] }); f.gehe('geschichte', ''); } }, '+ Vergangenes')));
    },
  };
}
