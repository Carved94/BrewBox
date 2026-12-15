// Macht aus dem Text eines Eintrags eine Karte für den Spieltisch. Schreibweise: siehe README, „So liest die Karte den Text“.
import { ARTEN, artVon, lies, symbol, el } from './eintrag.js';

const FELD = /^(Stimme|Geste|Will|Anker|Zweck|Pegel|Tabubruch|Wer|SG|Schwellen|Treffer|Stress|Angriff|Erfahrungen): (.+)$/;
const KACHELN = ['SG', 'Schwellen', 'Treffer', 'Stress'];

/** Fett, kursiv und Formel. Alles andere bleibt Text. */
function zeile(text) {
  return text.split(/(\*\*.+?\*\*|==.+?==|\*[^*\s][^*]*\*)/).filter(Boolean).map((t) => {
    if (/^\*\*.+\*\*$/.test(t)) return el('b', {}, t.slice(2, -2));
    if (/^==.+==$/.test(t)) return el('mark', {}, t.slice(2, -2));
    if (/^\*.+\*$/.test(t)) return el('i', {}, t.slice(1, -1));
    return t;
  });
}

/** Zerlegt Text in Felder, Listen, Überschriften und Absätze. */
function bausteine(text) {
  const liste = [];
  let frei = true; // nach einer Leerzeile beginnt ein neuer Absatz
  for (const z of text.split('\n')) {
    const letzter = liste.at(-1), feld = z.match(FELD);
    if (!z.trim()) { frei = true; continue; }
    if (feld) liste.push({ t: 'feld', name: feld[1], wert: feld[2] });
    else if (z.startsWith('### ')) liste.push({ t: 'titel', text: z.slice(4) });
    else if (z.startsWith('- ')) letzter?.t === 'liste' ? letzter.punkte.push(z.slice(2)) : liste.push({ t: 'liste', punkte: [z.slice(2)] });
    else if (!frei && letzter?.t === 'absatz') letzter.text += `\n${z}`;
    else liste.push({ t: 'absatz', text: z });
    frei = false;
  }
  return liste;
}

/** Teilt am Zeichen ##. Was davor steht, ist immer sichtbar, jeder Abschnitt wird eine Seite der Karte. */
function seiten(text) {
  const [vorn, ...rest] = `\n${text}`.split(/\n## /);
  return { vorn, seiten: rest.map((s) => { const i = `${s}\n`.indexOf('\n'); return { name: s.slice(0, i).trim(), text: s.slice(i + 1) }; }) };
}

const feldZeile = (b) => el('div', { className: 'feld' }, el('dt', {}, b.name), el('dd', {}, ...zeile(b.wert)));

function zeichne(liste, pegel) {
  return liste.map((b) => {
    if (b.t === 'titel') return el('h4', {}, b.text);
    if (b.t === 'liste') return el('ul', {}, ...b.punkte.map((p) => el('li', {}, ...zeile(p))));
    if (b.t === 'absatz') return el('p', {}, ...zeile(b.text));
    if (b.name === 'Tabubruch' && pegel < 3) return el('dl', { className: 'achtung' }, feldZeile({ name: 'Tabubruch', wert: 'verdeckt bis Pegel 3' }));
    return el('dl', { className: b.name === 'Tabubruch' ? 'achtung' : '' }, feldZeile(b));
  });
}

/** Der Pegel des Abends, sonst der aus der Datei. */
export const pegelVon = (text, abend = {}) => Math.min(3, Math.max(0, abend.pegel ?? (Number.parseInt(text.match(/^Pegel: (\d)/m)?.[1], 10) || 0)));

/** Skript: Sprecher, Atemzug, Pause, Regie, Formel, Variante. Nach einer Zeile --- folgt, was nie vorgelesen wird. */
function skript(text, variante, regie) {
  const teile = text.split(/\n---\n/), ziel = [], stimmen = [];
  let nur = null, wer = '';
  for (const roh of teile[0].split('\n')) {
    const z = roh.trim(), block = z.match(/^:::\s*(.*)$/), name = z.match(/^\*\*([^*⏸]+)\*\*$/);
    if (block) { nur = block[1] || null; continue; }
    if (!z || (nur && nur !== variante)) continue;
    if (z.startsWith('## ')) ziel.push(el('h3', {}, z.slice(3)));
    else if (name) {
      wer = name[1];
      if (!stimmen.includes(wer)) stimmen.push(wer);
      ziel.push(el('div', { className: 'sprecher', 'data-stimme': stimmen.indexOf(wer) % 3 }, wer));
    } else if (z.startsWith('>')) {
      if (regie) ziel.push(el('p', { className: 'regie' }, el('span', { className: 'wort' }, 'Regie'), z.replace(/^>\s*/, '').replace(/^\*|\*$/g, '')));
    } else if (z.includes('⏸')) {
      const lang = z.includes('⏸⏸');
      ziel.push(el('div', { className: `pause${lang ? ' lang' : ''}` }, lang ? 'Lange Pause' : 'Pause'));
    } else {
      const formel = /^==.+==$/.test(z);
      ziel.push(el('p', { className: formel ? 'formel' : 'atem', 'data-stimme': Math.max(0, stimmen.indexOf(wer)) % 3 }, ...(formel ? [z.slice(2, -2)] : zeile(z))));
    }
  }
  if (teile[1]?.trim()) ziel.push(el('details', { className: 'amtisch' }, el('summary', {}, 'Am Tisch (nicht vorlesen)'), ...zeichne(bausteine(teile.slice(1).join('\n')), 0)));
  return ziel;
}

/**
 * Baut die Karte. `abend` hält, was nur für diesen Abend gilt: offene Seite, Variante, Regie, Pegel.
 * `merke(aenderung)` speichert davon etwas, `knoepfe` kommen in die Fußzeile.
 */
export function karte(text, { gross = false, abend = {}, merke, knoepfe = [] }) {
  const { felder, text: inhalt } = lies(text), art = artVon(felder), { familie, name } = ARTEN[art];
  const { vorn, seiten: alleSeiten } = seiten(inhalt);
  const liste = bausteine(vorn), kopf = liste.filter((b) => b.t === 'feld' && b.name !== 'Pegel');
  const pegelFeld = liste.find((b) => b.name === 'Pegel'), pegel = pegelVon(inhalt, abend);
  const reiter = (namen, aktiv, feld) => el('nav', { className: 'reiter' }, ...namen.map((n) => el('button', {
    'aria-pressed': String(n === aktiv), 'data-k': `${feld}:${n}`, onclick: () => merke({ [feld]: n }),
  }, n)));

  let leiste = null, mitte;
  if (art === 'skript') {
    const varianten = (felder.varianten ?? '').split('|').map((v) => v.trim()).filter(Boolean);
    const variante = varianten.includes(abend.variante) ? abend.variante : varianten[0];
    const regie = abend.regie !== false;
    if (varianten.length > 1) leiste = reiter(varianten, variante, 'variante');
    mitte = skript(inhalt, variante, regie);
    knoepfe = [...knoepfe, el('button', { 'data-k': 'regie', onclick: () => merke({ regie: !regie }) }, regie ? 'Regie aus' : 'Regie an')];
  } else {
    const offen = alleSeiten.find((s) => s.name === abend.seite) ?? alleSeiten[0];
    const sichtbar = gross ? alleSeiten : offen ? [offen] : [];
    if (!gross && alleSeiten.length > 1) leiste = reiter(alleSeiten.map((s) => s.name), offen.name, 'seite');
    const frei = zeichne(liste.filter((b) => b.t !== 'feld'), pegel);
    mitte = [
      ...(frei.length ? [el('div', { className: art === 'szene' ? 'vorlesen' : '' }, ...frei)] : []),
      ...sichtbar.map((s) => el('section', { className: s.name === 'Vorlesen' ? 'vorlesen' : '' },
        gross || alleSeiten.length === 1 ? el('h3', {}, s.name) : null, ...zeichne(bausteine(s.text), pegel))),
    ];
  }

  const kacheln = kopf.filter((b) => KACHELN.includes(b.name)), reihen = kopf.filter((b) => !KACHELN.includes(b.name));
  return el('article', { className: `karte ${familie}${gross ? ' gross' : ''}`, 'data-art': art },
    el('header', {}, symbol(art), el('span', { className: 'was' }, el('b', {}, name), felder.unterart ? ` · ${felder.unterart}` : ''),
      pegelFeld || abend.pegel != null ? el('button', {
        className: 'pegel', 'data-k': 'pegel', 'aria-label': `Pegel ${pegel} von 3, weiterstellen`, onclick: () => merke({ pegel: (pegel + 1) % 4 }),
      }, 'Pegel ', el('span', { 'aria-hidden': 'true' }, '●'.repeat(pegel) + '○'.repeat(3 - pegel))) : null),
    el('div', { className: 'leib' },
      el('h2', {}, felder.name || 'Ohne Namen'),
      kacheln.length ? el('dl', { className: 'kacheln' }, ...kacheln.map(feldZeile)) : null,
      reihen.length ? el('dl', { className: 'fest' }, ...reihen.map(feldZeile)) : null,
      leiste,
      el('div', { className: 'inhalt' }, ...mitte),
      el('footer', {}, ...knoepfe)));
}
