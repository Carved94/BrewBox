// „Session vorbereiten“: links alle Einträge, rechts die Hände der Playmat als Spalten. Hier wird verteilt, am Tisch wird angeordnet.
import { sichtbare } from './speicher.js';
import { ARTEN, INTERN, artVon, lies, symbol, el } from './eintrag.js';
import { ALLE, spaltenAus, folgeAus, karteInHand, nimmAusHand, neueHand, alleHaende, allePlaymats, playmat, waehlePlaymat, abschnitteAus, tischPlaymat, legeAuf, weltname } from './haende.js';
import { tue } from './zurueck.js';
import { archivGefuellt, legeInsArchiv, zeigeArchiv } from './archiv.js';
import { zug, ziehbar } from './ziehen.js';
import { istRegelwerk } from './regeln.js';
import { nachAbend } from './chronik.js';
import { alleFaeden } from './zeit.js';
import { alsElemente } from './schreibfeld.js';

const feldWertAus = (text, seite) => (`${lies(text).text}\n## `.match(new RegExp(`(?:^|\\n)## ${seite}\\n([\\s\\S]*?)\\n## `))?.[1] ?? '').trim();

export const ANREDEN = new Set(['Vater', 'Mutter', 'Baron', 'Baronin', 'Herr', 'Frau', 'Bruder', 'Schwester', 'Hauptmann', 'Fürst', 'Fürstin', 'König', 'Königin', 'Magd', 'Wirt']);
/** Woran man einen Eintrag im Text erkennt: voller Name, bei Personen auch jeder eindeutige Namensteil. */
function rufnamen(eintraege) {
  const zahl = new Map(), teile = (e) => (e.art === 'person' || e.art === 'sc' ? (e.name.match(/\p{Lu}[\p{L}-]{3,}/gu) ?? []).filter((w) => !ANREDEN.has(w)) : []);
  for (const e of eintraege) for (const w of new Set(teile(e))) zahl.set(w, (zahl.get(w) ?? 0) + 1);
  return eintraege.map((e) => ({ ...e, worte: new Set([e.name, ...teile(e).filter((w) => zahl.get(w) === 1)]) }));
}
const maskiere = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * auswahl: Set der links gewählten Pfade. f.welt() ist die Welt, für die vorbereitet wird. f.geaendert() nach dem Verteilen, f.zeige(pfad) für die Vorschau.
 */
export function vorbereiten(wurzel, auswahl, f) {
  const wahl = el('select', { 'aria-label': 'Playmat wählen', onchange: () => { const w = wahl.value; wahl.blur(); if (w === 'archiv') { wahl.value = gewaehlt; return zeigeArchiv(); } return waehlePlaymat(w); } });
  let gewaehlt = ALLE;
  const weglegen = el('button', { hidden: true, title: 'Gespielt? Verschwindet samt ihren Händen aus allen Listen und lässt sich jederzeit zurückholen.', onclick: () => legeInsArchiv(gewaehlt, wahl.selectedOptions[0].textContent) }, 'Ins Archiv');
  const stand = el('span', { className: 'verteilt', role: 'status' });
  const zwecke = el('span', { className: 'verteilt zwecke' });
  const gruppe = el('div', { className: 'gruppenblick' });
  const brett = el('div', { className: 'brett' }), anderswo = el('p', { className: 'anderswo', hidden: true, role: 'status' });
  const feld = el('input', { placeholder: 'Neue Hand, z. B. Tag 3', 'aria-label': 'Name der neuen Hand', autocomplete: 'off' });
  const anlegen = el('button', { className: 'haupt' });
  const neu = el('form', { className: 'neuehand', onsubmit: async (e) => {
    e.preventDefault();
    const name = feld.value.trim();
    if (!name) return feld.focus();
    feld.value = '';
    const p = await playmat(), karten = [...auswahl];
    auswahl.clear();
    await tue(p ? [p.pfad] : [], () => neueHand(name, karten.reduce((s, k, i) => { (s[i % 3] ??= []).push(k); return s; }, [])));
    f.geaendert();
  } }, feld, anlegen);
  wurzel.replaceChildren(el('div', { className: 'brettkopf' }, wahl, weglegen, stand, zwecke, neu), anderswo, gruppe, brett);

  async function lege(hand, karten) {
    auswahl.clear();
    await tue([hand], async () => { for (const k of karten) await karteInHand(hand, k); });
    f.geaendert();
  }

  async function zeige() {
    if (zug.aktiv || wurzel.hidden) return;
    const [liste, haende, playmats, p] = await Promise.all([sichtbare(), alleHaende(), allePlaymats(), playmat()]), welt = f.welt(), amTisch = await tischPlaymat(), fremd = amTisch && amTisch.pfad.split('/')[0] !== welt ? await weltname(amTisch.pfad.split('/')[0]) : '';
    const archiv = await archivGefuellt();
    if (zug.aktiv) return;
    anderswo.hidden = !fremd;
    anderswo.replaceChildren(...(fremd ? [`Auf dem Spieltisch liegt gerade „${amTisch.felder.name || 'Playmat'}“ aus ${fremd}. Deine Vorbereitung hier stört das nicht.`, p ? el('button', { 'data-k': 'auflegen', onclick: () => tue([], () => legeAuf(p.pfad)) }, `„${p.felder.name || 'Playmat'}“ auf den Spieltisch`) : ''] : []));
    const da = new Map(liste.map((e) => { const { felder, text } = lies(e.text); return [e.pfad, { pfad: e.pfad, text, art: artVon(felder), name: felder.name || 'Ohne Namen' }]; }));
    const karten = rufnamen([...da.values()].filter((e) => !INTERN.has(e.art) && !istRegelwerk(e.pfad) && e.pfad.split('/')[0] === welt)), nachPfad = new Map(haende.map((h) => [h.pfad, h]));
    const abschnitte = (p ? abschnitteAus(liste.find((e) => e.pfad === p.pfad).text) : [{ name: '', haende: haende.map((h) => h.pfad) }])
      .map((a) => ({ ...a, haende: a.haende.filter((h) => nachPfad.has(h)) })).filter((a) => a.haende.length);
    wahl.replaceChildren(...playmats.map((x) => el('option', { value: x.pfad }, x.felder.name || 'Playmat')), el('option', { value: ALLE }, 'Alle Hände'), ...(archiv ? [el('option', { value: 'archiv' }, 'Archiv …')] : []));
    wahl.value = gewaehlt = p?.pfad ?? ALLE;
    weglegen.hidden = !p;
    const verteilt = new Set(abschnitte.flatMap((a) => a.haende.flatMap((h) => spaltenAus(nachPfad.get(h).text).flat())));
    stand.textContent = `${[...verteilt].filter((x) => da.has(x) && !istRegelwerk(x)).length} von ${karten.length} Karten verteilt`;
    // Ein Abend nur aus Dread ermüdet. Die Zählung zeigt, ob die Mischung stimmt.
    const szenen = [...verteilt].map((x) => liste.find((e) => e.pfad === x)).filter((e) => e && lies(e.text).felder.art === 'szene').map((e) => lies(e.text).felder.zweck || 'ohne Zweck');
    const zahl = new Map(); for (const z of szenen) zahl.set(z, (zahl.get(z) ?? 0) + 1);
    zwecke.textContent = szenen.length ? `Szenen: ${[...zahl].sort((a, b) => b[1] - a[1]).map(([z, n]) => `${n} × ${z}`).join(', ')}` : '';
    // Wer aus der Gruppe kommt an diesem Abend vor? Gezählt wird, welche verteilten Karten den Charakter nennen oder mit ihm verbunden sind.
    const roh = new Map(liste.map((e) => [e.pfad, e.text])), scs = karten.filter((k) => k.art === 'sc' && !['verstorben', 'ausgestiegen'].includes(lies(roh.get(k.pfad)).felder.zustand));
    const bezug = (k) => [...verteilt].filter((x) => x !== k.pfad && da.has(x) && ((roh.get(x) ?? '').includes(k.pfad) || roh.get(k.pfad).includes(x) || [...k.worte].some((w) => new RegExp(`(?<!\\p{L})${maskiere(w)}s?(?!\\p{L})`, 'u').test(da.get(x).text)))).map((x) => da.get(x).name);
    const letzter = liste.filter((e) => e.pfad.startsWith(`${welt}/protokoll/`)).map((e) => ({ ...e, art: 'protokoll', felder: lies(e.text).felder })).sort(nachAbend).at(-1), steht = letzter ? feldWertAus(letzter.text, 'Was ansteht') : '', offen = alleFaeden([...da.values()].filter((x) => x.pfad.startsWith(`${welt}/`)).map((x) => { const roh = liste.find((e) => e.pfad === x.pfad).text; return { ...x, roh, felder: lies(roh).felder }; })).filter((x) => !x.fertig);
    gruppe.replaceChildren(...[
      scs.length ? el('div', { className: 'chips' }, el('span', {}, 'Die Gruppe:'), ...scs.map((k) => { const b = bezug(k); return el('button', { 'data-art': 'sc', className: b.length ? '' : 'ohnebezug', title: b.length ? `Kommt vor in: ${b.join(', ')}` : 'An diesem Abend hat noch keine Karte mit dieser Figur zu tun', onclick: () => f.zeige(k.pfad) }, symbol('sc'), k.name, el('small', {}, b.length ? `${b.length} ${b.length === 1 ? 'Karte' : 'Karten'}` : 'noch ohne Bezug')); })) : null,
      steht ? el('details', { className: 'stehtan' }, el('summary', {}, 'Vom letzten Abend steht an'), ...alsElemente(steht)) : null,
      offen.length ? el('details', { className: 'stehtan', 'data-k': 'offenefaeden' }, el('summary', {}, `Offene Fäden (${offen.length})`), el('ul', {}, ...offen.map((x) => el('li', {}, ...alsElemente(x.text), el('small', {}, `aus: ${x.woher}`))))) : null].filter(Boolean));
    anlegen.textContent = auswahl.size ? `Hand mit ${auswahl.size} ${auswahl.size === 1 ? 'Karte' : 'Karten'} anlegen` : 'Hand anlegen';

    const spalte = (pfad) => {
      const h = nachPfad.get(pfad), drin = folgeAus(h.text).filter((x) => da.has(x)), name = h.felder.name || 'Hand';
      const text = drin.map((x) => `${da.get(x).name}\n${da.get(x).text}`).join('\n');
      // Wer im Text vorkommt, aber nicht dabei ist, fehlt am Abend am ehesten.
      const fehlt = karten.filter((k) => !drin.includes(k.pfad) && [...k.worte].some((w) => new RegExp(`(?<!\\p{L})${maskiere(w)}s?(?!\\p{L})`, 'u').test(text)));
      const neue = [...auswahl].filter((x) => !drin.includes(x));
      return el('section', { className: `handspalte${auswahl.size ? ' bereit' : ''}`, 'data-pfad': pfad, 'aria-label': name },
        el('h3', {}, name, el('span', {}, String(drin.length))),
        auswahl.size ? el('button', { className: 'hierher', disabled: !neue.length, onclick: () => lege(pfad, neue) }, neue.length ? `${neue.length === 1 ? 'Karte' : `${neue.length} Karten`} hierher` : 'Schon dabei') : null,
        el('ul', {}, ...drin.map((x) => {
          const k = da.get(x);
          return el('li', { className: 'verteilkarte', 'data-pfad': x, 'data-art': k.art },
            el('button', { className: 'ansehen', 'data-art': k.art, onclick: () => f.zeige(x) }, symbol(k.art), el('span', {}, k.name)),
            el('button', { className: 'heraus', 'aria-label': `${k.name} aus ${name} nehmen`, title: 'Aus dieser Hand nehmen', onclick: async () => { await tue([pfad], () => nimmAusHand(pfad, x)); f.geaendert(); } }, '✕'));
        })),
        drin.length ? null : el('p', { className: 'nichts' }, 'Noch leer. Karten links antippen, dann hierher legen.'),
        fehlt.length ? el('div', { className: 'fehlt' }, el('span', {}, 'Erwähnt, aber nicht dabei:'), ...fehlt.slice(0, 5).map((k) => el('button', { 'data-art': k.art, title: `${ARTEN[k.art].name} in diese Hand legen`, onclick: () => lege(pfad, [k.pfad]) }, symbol(k.art), k.name))) : null);
    };
    const oben = brett.scrollTop;
    brett.replaceChildren(...abschnitte.map((a) => el('div', { className: 'brettteil', 'data-zahl': String(Math.min(8, a.haende.length)) }, a.name ? el('h2', {}, a.name) : null, el('div', { className: 'brettreihe' }, ...a.haende.map(spalte)))),
      ...(abschnitte.length ? [] : [el('p', { className: 'nichts' }, p ? 'Diese Playmat hat noch keine Hände. Leg oben die erste an.' : 'In dieser Welt gibt es noch keine Hände. Leg oben die erste an.')]));
    brett.scrollTop = oben;
  }

  // Ziehen: aus der Liste (dort verdrahtet) oder von Hand zu Hand
  const spalteBei = (x, y) => document.elementsFromPoint(x, y).map((e) => e.closest('.handspalte')).find(Boolean) ?? null;
  const markiere = (s) => { brett.querySelectorAll('.ziel').forEach((z) => z !== s && z.classList.remove('ziel')); s?.classList.add('ziel'); };
  ziehbar(brett, '.verteilkarte', {
    bewege: (x, y) => markiere(spalteBei(x, y)),
    ende: async (gilt, x, y, ding) => {
      const nach = spalteBei(x, y)?.dataset.pfad, von = ding.closest('.handspalte').dataset.pfad, karte = ding.dataset.pfad;
      markiere(null);
      if (gilt && nach && nach !== von) await tue([von, nach], async () => { await karteInHand(nach, karte); await nimmAusHand(von, karte); });
    },
    fertig: () => { f.geaendert(); },
  });
  return { zeige, spalteBei, markiere };
}

/** In welchen Händen liegt welche Karte? Für die Liste links. */
export async function verteilung() {
  const p = await playmat(), haende = await alleHaende();
  const gilt = p ? new Set(abschnitteAus((await sichtbare()).find((e) => e.pfad === p.pfad).text).flatMap((a) => a.haende)) : null;
  const wo = new Map();
  for (const h of haende) if (!gilt || gilt.has(h.pfad)) for (const k of spaltenAus(h.text).flat()) wo.set(k, [...(wo.get(k) ?? []), h.felder.name || 'Hand']);
  return wo;
}
