// Claude-Aufträge: In der Akte steht ein Wunsch („auftrag: …“), Claude legt seine Fassung als Vorschlag daneben (welt/vorschlag/name.md).
// Übernommen wird nur, was Daniel antippt, Feld für Feld. Das Programm selbst spricht nie mit Claude.
import { hole } from './speicher.js';
import { speichere } from './abgleich.js';
import { ARTEN, artVon, lies, schreibe, symbol, el } from './eintrag.js';
import { felderVon, setzeFeld } from './akte.js';
import { inKorb, neuerPfad } from './haende.js';
import { tue } from './zurueck.js';
import { alsElemente } from './schreibfeld.js';

export const WUENSCHE = ['Rechtschreibung prüfen', 'Kürzen', 'Ausarbeiten', 'Widersprüche suchen', 'Ideen vorschlagen'];
const TRENNER = '\n=== NEU ===\n';
/** Ein Vorschlag: oben ziel, auftrag und begruendung, dann die Fassung, von der Claude ausging, dann die neue. Bei einem neuen Eintrag ist die erste leer. */
export function vorschlagAus(roh) {
  const { felder, text } = lies(roh), t = `\n${text}\n`, i = t.indexOf(TRENNER);
  return { ziel: felder.ziel ?? '', auftrag: felder.auftrag ?? '', grund: felder.begruendung ?? '', alt: i < 0 ? '' : `${t.slice(0, i).trim()}\n`.replace(/^\n$/, ''), neu: `${(i < 0 ? t : t.slice(i + TRENNER.length)).trim()}\n` };
}
const KOPFNAME = { name: 'Name', rolle: 'Rolle', alias: 'Rufnamen', ort: 'Ort', fraktion: 'Fraktion', unterart: 'Sorte', zustand: 'Zustand', zweck: 'Zweck', werte: 'Werte', status: 'Stand' };
const STILL = new Set(['art', 'auftrag', 'papierkorb', 'gedruckt', 'ausgeteilt']); // die ändert nie ein Vorschlag
/** Alles, worin sich zwei Fassungen unterscheiden: [{ k, name, alt, neu, jetzt }]. jetzt: was inzwischen in der Akte steht. */
export function unterschiede(v, aktuell) {
  const karte = (t) => { const m = new Map(); if (!t) return m; const { felder } = lies(t); for (const [k, w] of Object.entries(felder)) if (!STILL.has(k)) m.set(`kopf:${k}`, { name: KOPFNAME[k] ?? (/^verbindung/.test(k) ? 'Verbindung' : k), wert: w }); for (const x of felderVon(t)) if (!x.k.startsWith('kopf:') && x.wert) m.set(x.k, { name: x.name ? (x.gruppe && x.gruppe !== x.name ? `${x.gruppe}: ${x.name}` : x.name) : x.gruppe, wert: x.wert }); return m; };
  const a = karte(v.alt), b = karte(v.neu), j = karte(aktuell), aus = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) { const alt = a.get(k)?.wert ?? '', neu = b.get(k)?.wert ?? '', jetzt = j.get(k)?.wert ?? ''; if (alt !== neu && jetzt !== neu) aus.push({ k, name: (b.get(k) ?? a.get(k)).name, alt, neu, jetzt }); }
  return aus;
}
/** Wortweiser Vergleich: [[sorte, text]], sorte: '=', '-', '+'. Sehr lange Texte werden als Ganzes gezeigt. */
export function vergleiche(a, b) {
  const teile = (t) => t.split(/(\s+|[.,;:!?…„“"()*|])/).filter(Boolean), x = teile(a), y = teile(b);
  if (!x.length || !y.length || x.length * y.length > 4e6) return [...(a ? [['-', a]] : []), ...(b ? [['+', b]] : [])];
  let von = 0, hx = x.length, hy = y.length;
  while (von < hx && von < hy && x[von] === y[von]) von++;
  while (hx > von && hy > von && x[hx - 1] === y[hy - 1]) { hx--; hy--; }
  const n = hx - von, m = hy - von, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = x[von + i] === y[von + j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const aus = [], dazu = (s, w) => { if (aus.at(-1)?.[0] === s) aus.at(-1)[1] += w; else aus.push([s, w]); };
  if (von) dazu('=', x.slice(0, von).join(''));
  let i = 0, j = 0;
  while (i < n || j < m) { if (i < n && j < m && x[von + i] === y[von + j]) { dazu('=', x[von + i]); i++; j++; } else if (i < n && (j >= m || t[i + 1][j] >= t[i][j + 1])) dazu('-', x[von + i++]); else dazu('+', y[von + j++]); }
  if (hx < x.length) dazu('=', x.slice(hx).join(''));
  return aus;
}

/** f: oeffne(pfad), zeige(), welt(), alle() lebende Einträge, vorschlaege() [{ pfad, roh }], da(pfad) */
export function auftraege(f) {
  const weg = new Map(), wurzel = el('div', { className: 'auftraege' }); // weg: Vorschlag -> Felder, die nicht übernommen werden
  let offen = null;
  const setzeAuftrag = (pfad, wunsch) => tue([pfad], async () => speichere(pfad, setzeFeld((await hole(pfad)).text, 'kopf:auftrag', wunsch)));
  /** Knopf und Formular in der Akte. */
  function block(x) {
    const wunsch = x.felder.auftrag, v = f.vorschlaege().filter((y) => vorschlagAus(y.roh).ziel === x.pfad);
    if (v.length) return el('button', { className: 'haupt', 'data-k': 'zumvorschlag', onclick: () => f.gehe() }, 'Vorschlag von Claude ansehen');
    if (wunsch && offen !== x.pfad) return el('div', { className: 'wunsch' }, el('p', {}, el('b', {}, 'Für Claude: '), wunsch), el('div', { className: 'chips' }, el('button', { 'data-k': 'wunschneu', onclick: () => { offen = x.pfad; f.zeige(); } }, 'Ändern'), el('button', { 'data-k': 'wunschweg', onclick: () => setzeAuftrag(x.pfad, '') }, 'Zurückziehen')));
    if (offen !== x.pfad) return el('button', { 'data-k': 'fuerclaude', onclick: (ev) => { offen = x.pfad; const b = formular(x, wunsch); ev.currentTarget.replaceWith(b); b.querySelector('input').focus(); } }, 'Für Claude …');
    return formular(x, wunsch);
  }
  function formular(x, wunsch = '') {
    const feld = el('input', { value: wunsch ?? '', placeholder: 'Was soll Claude tun?', 'aria-label': 'Wunsch an Claude', autocomplete: 'off' }), zu = () => { offen = null; document.activeElement?.blur(); f.zeige(); };
    const fertig = async (w) => { offen = null; document.activeElement?.blur(); await setzeAuftrag(x.pfad, w); f.zeige(); };
    const form = el('form', { className: 'wunschform', onsubmit: (ev) => { ev.preventDefault(); if (feld.value.trim()) fertig(feld.value.trim()); } }, el('div', { className: 'chips' }, ...WUENSCHE.map((w) => el('button', { type: 'button', onclick: () => fertig(w) }, w))), feld, el('div', { className: 'chips' }, el('button', { className: 'haupt' }, 'Vormerken'), el('button', { type: 'button', className: 'leise', onclick: zu }, 'Abbrechen')));
    form.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); zu(); } });
    return form;
  }
  async function uebernimm(y, v, felder) {
    const neuer = !f.da(v.ziel);
    await tue([y.pfad, v.ziel], async () => {
      let t = neuer ? null : (await hole(v.ziel)).text;
      if (neuer) t = v.neu; else for (const u of felder) t = setzeFeld(t, u.k, u.neu);
      const l = lies(t); delete l.felder.auftrag;
      await speichere(v.ziel, schreibe(l));
      await inKorb(y.pfad);
    }, () => (neuer ? [v.ziel] : []));
    weg.delete(y.pfad);
  }
  const verwirf = (y, v, behalte) => tue([y.pfad, v.ziel], async () => { await inKorb(y.pfad); if (!behalte && f.da(v.ziel)) await speichere(v.ziel, setzeFeld((await hole(v.ziel)).text, 'kopf:auftrag', '')); });
  function vorschlag(y) {
    const v = vorschlagAus(y.roh), x = f.da(v.ziel), neuer = !x, us = neuer ? [] : unterschiede(v, x.roh), aus = weg.get(y.pfad) ?? new Set(us.filter((u) => u.jetzt !== u.alt).map((u) => u.k)), art = artVon(lies(neuer ? v.neu : x.roh).felder), name = neuer ? lies(v.neu).felder.name : x.name;
    const an = us.filter((u) => !aus.has(u.k)), um = (k) => { aus.has(k) ? aus.delete(k) : aus.add(k); weg.set(y.pfad, aus); f.zeige(); };
    return el('article', { className: 'vorschlag', 'data-pfad': y.pfad }, el('h3', {}, el('button', { className: 'bezug', 'data-art': art, disabled: neuer, onclick: () => f.oeffne(v.ziel) }, symbol(art), el('span', {}, name, el('small', {}, neuer ? `Neu: ${ARTEN[art].name}` : v.auftrag)))), v.grund ? el('p', {}, v.grund) : null,
      ...(neuer ? [el('div', { className: 'neufassung wert' }, ...alsElemente(lies(v.neu).text))] : us.map((u) => el('section', { className: `aenderung${aus.has(u.k) ? ' aus' : ''}` }, el('div', { className: 'aenderungskopf' }, el('h4', {}, u.name), el('button', { 'aria-pressed': String(!aus.has(u.k)), 'data-k': `uv:${y.pfad}:${u.k}`, onclick: () => um(u.k) }, aus.has(u.k) ? 'bleibt wie es ist' : 'übernehmen')),
        u.jetzt !== u.alt ? el('p', { className: 'hinweis' }, 'Das hast du inzwischen selbst geändert. Verglichen wird mit deiner Fassung.') : null,
        el('p', { className: 'vergleich' }, ...vergleiche(u.jetzt, u.neu).map(([s, t]) => (s === '=' ? t : el(s === '-' ? 'del' : 'ins', {}, t))))))),
      neuer || us.length ? null : el('p', { className: 'frage' }, 'Es gibt nichts mehr zu ändern, deine Akte ist schon so.'),
      el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': `ja:${y.pfad}`, disabled: !neuer && !an.length && !!us.length, onclick: () => uebernimm(y, v, an) }, neuer ? 'Anlegen' : !us.length ? 'Erledigt' : an.length === us.length ? 'Alles übernehmen' : `${an.length} von ${us.length} übernehmen`), el('button', { 'data-k': `nein:${y.pfad}`, onclick: () => verwirf(y, v, false) }, 'Verwerfen'), neuer || !x.felder.auftrag ? null : el('button', { 'data-k': `noch:${y.pfad}`, onclick: () => verwirf(y, v, true) }, 'Nochmal versuchen')));
  }
  const frei = el('input', { placeholder: 'Freier Auftrag, z. B. drei Gerüchte für den Markt', 'aria-label': 'Freier Auftrag an Claude', autocomplete: 'off' });
  const freiform = el('form', { className: 'stapelname', onsubmit: async (ev) => { ev.preventDefault(); const w = frei.value.trim(); if (!w) return; frei.value = ''; const p = neuerPfad(f.welt(), 'auftrag', w); await tue([], () => speichere(p, schreibe({ felder: { art: 'auftrag', name: w }, text: '' })), () => [p]); f.zeige(); } }, frei, el('button', {}, 'Vormerken'));
  const kopf = el('div', {}), liste = el('div', {}), meldung = el('p', { className: 'frage', role: 'status' });
  wurzel.append(kopf, liste);
  const offene = () => f.alle().filter((x) => x.felder.auftrag && !f.vorschlaege().some((y) => vorschlagAus(y.roh).ziel === x.pfad));
  return {
    wurzel, block,
    zahl: () => offene().length + f.freie().length + f.vorschlaege().length, vorschlaege: () => f.vorschlaege().length,
    zeige() {
      const o = offene(), fr = f.freie(), vs = f.vorschlaege(), satz = 'Arbeite meine Aufträge ab.';
      kopf.replaceChildren(el('h1', { className: 'listentitel' }, 'Für Claude'), el('p', { className: 'frage' }, 'Merk in einer Akte vor, was Claude tun soll. Danach schreibst du Claude im Projekt einen Satz, und die Vorschläge erscheinen hier. Übernommen wird nur, was du antippst.'));
      liste.replaceChildren(...[vs.length ? el('h3', {}, `Vorschläge (${vs.length})`) : null, ...vs.map(vorschlag), el('h3', {}, `Vorgemerkt (${o.length + fr.length})`),
        o.length + fr.length ? el('ul', { className: 'beuteliste' }, ...o.map((x) => el('li', {}, el('button', { className: 'bezug', 'data-art': x.art, onclick: () => f.oeffne(x.pfad) }, symbol(x.art), el('span', {}, x.name, el('small', {}, x.felder.auftrag))), el('button', { className: 'leise', onclick: () => setzeAuftrag(x.pfad, '') }, 'Zurückziehen'))), ...fr.map((x) => el('li', {}, el('span', {}, x.name), el('button', { className: 'leise', onclick: () => tue([x.pfad], () => inKorb(x.pfad)) }, 'Zurückziehen')))) : el('p', { className: 'frage' }, 'Nichts. In jeder Akte steht rechts „Für Claude …“.'),
        freiform, o.length + fr.length ? el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': 'satzkopieren', onclick: async () => { try { await navigator.clipboard.writeText(satz); meldung.textContent = 'Kopiert. Jetzt im Chat des Projekts einfügen.'; } catch { meldung.textContent = `Schreib im Chat: ${satz}`; } } }, `„${satz}“ kopieren`)) : null, meldung].filter(Boolean));
    },
  };
}
