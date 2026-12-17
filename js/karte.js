// Macht aus dem Text eines Eintrags eine Karte für den Spieltisch. Schreibweise: siehe README, „So liest die Karte den Text“.
import { LANG } from './leitfragen.js';
import { istRegelkarte, kampfbrett, liesRegel, regelkurz, regelleib, werteSeite } from './kampf.js';
import { ARTEN, artVon, lies, symbol, el, LINK, link, istLink, zellen, istTrenner } from './eintrag.js';

const FELD = /^(Stimme|Geste|Will|Anker|Zweck|Pegel|Tabubruch|Wer|SG|Schwellen|Treffer|Stress|Angriff|Erfahrungen|Ausweichen|Rüstung): (.+)$/;
const KACHELN = ['SG', 'Ausweichen', 'Schwellen', 'Rüstung', 'Treffer', 'Stress'];

/** Fett, kursiv und Formel. Alles andere bleibt Text. */
function zeile(text) {
  return text.split(LINK).filter(Boolean).flatMap((s) => (istLink(s) ? [link(s)] : s.split(/(\*\*.+?\*\*|==.+?==|\*[^*\s][^*]*\*)/).filter(Boolean))).map((t) => {
    if (typeof t !== 'string') return t;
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
    else if (/^\d+\. /.test(z)) { const p = z.replace(/^\d+\. /, ''); letzter?.t === 'nummern' ? letzter.punkte.push(p) : liste.push({ t: 'nummern', punkte: [p] }); }
    else if (/^\|.*\|\s*$/.test(z)) { if (!istTrenner(z)) letzter?.t === 'tabelle' && !frei ? letzter.zeilen.push(zellen(z)) : liste.push({ t: 'tabelle', zeilen: [zellen(z)] }); }
    else if (/^> ?/.test(z)) { const q = z.replace(/^> ?/, ''); letzter?.t === 'zitat' && !frei ? letzter.text += `\n${q}` : liste.push({ t: 'zitat', text: q }); }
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
    if (b.t === 'liste') return el('ul', {}, ...b.punkte.map((p) => { const h = p.match(/^\[([ xX])\] (.*)$/); return h ? el('li', { className: `haken-${h[1] === ' ' ? 'leer' : 'voll'}` }, ...zeile(h[2])) : el('li', {}, ...zeile(p)); }));
    if (b.t === 'nummern') return el('ol', {}, ...b.punkte.map((p) => el('li', {}, ...zeile(p))));
    if (b.t === 'zitat') return el('blockquote', {}, ...zeile(b.text));
    if (b.t === 'tabelle') return el('div', { className: 'tabelle' }, el('table', {}, el('tbody', {}, ...b.zeilen.map((r, i) => el('tr', {}, ...r.map((x) => el(i ? 'td' : 'th', {}, ...zeile(x))))))));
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

/** Was Karte und aufgeschlagene Karte gemeinsam brauchen. */
function zerlege(text, abend, merke, regel) {
  const { felder, text: inhalt } = lies(text), art = artVon(felder), { familie, name } = ARTEN[art];
  const { vorn, seiten: roheSeiten } = seiten(inhalt), liste = bausteine(vorn);
  // Lange Texte bleiben in der Akte. Auf den Tisch kommt nur, was man in fünf Sekunden liest.
  const alleSeiten = art === 'skript' ? roheSeiten : roheSeiten.filter((s) => s.name !== LANG).map((s) => ((art === 'lore' || art === 'geschichte') && s.name === 'Geheimnisse' ? { ...s, name: 'Häppchen' } : s));
  const o = regel && istRegelkarte(art) ? liesRegel(regel.pfad, text) : null;
  if (regel && art === 'person' && regel.n.werteVon(regel.pfad).length) alleSeiten.push({ name: 'Werte', text: '', werte: () => werteSeite(regel.pfad, regel, { welche: abend.welche ?? 0, waehle: (i) => merke({ welche: i }) }) });
  const varianten = art === 'skript' ? (felder.varianten ?? '').split('|').map((v) => v.trim()).filter(Boolean) : [];
  const variante = varianten.includes(abend.variante) ? abend.variante : varianten[0], regie = abend.regie !== false;
  const pegel = pegelVon(inhalt, abend), hatPegel = liste.some((b) => b.name === 'Pegel') || abend.pegel != null;
  const kopf = liste.filter((b) => b.t === 'feld' && b.name !== 'Pegel');
  return {
    o, felder, inhalt, art, familie, artname: name, alleSeiten, varianten, variante, regie, pegel,
    frei: liste.filter((b) => b.t !== 'feld'),
    kacheln: o ? [] : kopf.filter((b) => KACHELN.includes(b.name)), reihen: o ? [] : kopf.filter((b) => !KACHELN.includes(b.name)),
    reiter: (namen, aktiv, feld) => el('nav', { className: 'reiter' }, ...namen.map((n) => el('button', {
      'aria-pressed': String(n === aktiv), 'data-k': `${feld}:${n}`, onclick: () => merke({ [feld]: n }),
    }, n))),
    pegelknopf: hatPegel ? el('button', {
      className: 'pegel', 'data-k': 'pegel', 'aria-label': `Pegel ${pegel} von 3, weiterstellen`, onclick: () => merke({ pegel: (pegel + 1) % 4 }),
    }, 'Pegel ', el('span', { 'aria-hidden': 'true' }, '●'.repeat(pegel) + '○'.repeat(3 - pegel))) : null,
    regieknopf: art === 'skript' ? el('button', { 'data-k': 'regie', onclick: () => merke({ regie: !regie }) }, regie ? 'Regie aus' : 'Regie an') : null,
  };
}

/**
 * Baut die Karte. `abend` hält, was nur für diesen Abend gilt: eingeklappt, offene Seite, Variante, Regie, Pegel.
 * `merke(aenderung)` speichert davon etwas, `knoepfe` kommen in die Fußzeile. `offen`: alle Seiten nebeneinander statt hinter Reitern.
 */
export function karte(text, { abend = {}, merke = () => {}, knoepfe = [], stift = null, regel = null, offen: alleOffen = false } = {}) {
  const k = zerlege(text, abend, merke, regel), titel = k.felder.name || 'Ohne Namen', zu = !!abend.zu;
  const klappe = el('button', { className: 'einklappen', 'data-k': 'zu', 'aria-expanded': String(!zu), 'aria-label': `${titel} ${zu ? 'ausklappen' : 'einklappen'}`, title: zu ? 'Ausklappen' : 'Einklappen', onclick: () => merke({ zu: !zu }) }, zu ? '▸' : '▾');
  const huelle = (...leib) => el('article', { className: `karte ${k.familie}${zu ? ' zu' : ''}`, 'data-art': k.art },
    el('header', {}, symbol(k.art), el('span', { className: 'was' }, el('b', {}, k.artname), k.felder.unterart ? ` · ${k.felder.unterart}` : ''), k.felder.zustand ? el('span', { className: 'zustandsmarke' }, k.felder.zustand) : null, k.art === 'handout' ? el('span', { className: 'zustandsmarke' }, k.felder.ausgeteilt ? 'ausgeteilt' : 'noch nicht ausgeteilt') : null, k.pegelknopf),
    el('div', { className: 'leib' }, el('div', { className: 'titelzeile' }, el('h2', {}, titel), stift ? el('button', { className: 'kartenstift', 'data-k': 'stift', 'aria-label': `${titel} bearbeiten`, title: 'Felder bearbeiten', onclick: stift }, '✎') : null, klappe), ...leib));
  if (zu) {
    // Eine Zeile reicht zum Wiedererkennen: Anker der Szene, Stimme der Person, sonst das erste Feld.
    const satz = k.o ? regelkurz(k.o, regel) : k.reihen[0]?.wert ?? k.kacheln.map((b) => `${b.name} ${b.wert}`).join(', ') ?? '';
    return huelle(satz ? el('p', { className: 'kurz' }, ...zeile(satz)) : null, el('div', { className: 'inhalt', hidden: true }));
  }
  let leiste = null, mitte;
  if (k.o) mitte = regelleib(k.o, regel);
  else if (k.art === 'skript') {
    if (k.varianten.length > 1) leiste = k.reiter(k.varianten, k.variante, 'variante');
    mitte = skript(k.inhalt, k.variante, k.regie);
    knoepfe = [...knoepfe, k.regieknopf];
  } else if (alleOffen && k.alleSeiten.length > 1) {
    mitte = [k.frei.length ? el('div', { className: k.art === 'szene' ? 'vorlesen' : '' }, ...zeichne(k.frei, k.pegel)) : null,
      el('div', { className: 'seitenreihe' }, ...k.alleSeiten.map((s) => el('section', { className: s.name === 'Vorlesen' ? 'vorlesen' : '' }, el('h3', { className: 'seitenname' }, s.name), ...(s.werte?.() ?? zeichne(bausteine(s.text), k.pegel)))))].filter(Boolean);
  } else {
    const offen = k.alleSeiten.find((s) => s.name === abend.seite) ?? k.alleSeiten[0], eine = k.alleSeiten.length === 1;
    if (k.alleSeiten.length > 1) leiste = k.reiter(k.alleSeiten.map((s) => s.name), offen.name, 'seite');
    mitte = [
      k.frei.length ? el('div', { className: k.art === 'szene' ? 'vorlesen' : '' }, ...zeichne(k.frei, k.pegel)) : null,
      offen ? el('section', { className: offen.name === 'Vorlesen' ? 'vorlesen' : '' }, eine ? el('h3', {}, offen.name) : null, ...(offen.werte?.() ?? zeichne(bausteine(offen.text), k.pegel))) : null,
    ].filter(Boolean);
  }
  return huelle(
    k.kacheln.length ? el('dl', { className: 'kacheln' }, ...k.kacheln.map(feldZeile)) : null,
    k.reihen.length ? el('dl', { className: 'fest' }, ...k.reihen.map(feldZeile)) : null,
    leiste, el('div', { className: 'inhalt' }, ...mitte), el('footer', {}, ...knoepfe));
}

// ---- Aufgeschlagen: jede Information hat ihren festen Platz ----

/** „**Wenn:** dann“ wird zur Tabelle, sobald alle Punkte einer Liste so gebaut sind. */
const FOLGE = /^\*\*(.+?):?\*\*\s*(\([^)]*\))?\s*:?\s*(.+)$/s;
function breit(liste, pegel) {
  const aus = [];
  const folgen = (paare) => el('dl', { className: 'folgen' }, ...paare.flatMap(([, wenn, zusatz, dann]) => [el('dt', {}, wenn, zusatz ? el('small', {}, ` ${zusatz}`) : null), el('dd', {}, ...zeile(dann))]));
  for (let i = 0; i < liste.length; i++) {
    const b = liste[i];
    if (b.t === 'liste' && b.punkte.length > 1 && b.punkte.every((p) => FOLGE.test(p))) { aus.push(folgen(b.punkte.map((p) => p.match(FOLGE)))); continue; }
    let j = i;
    while (liste[j]?.t === 'absatz' && FOLGE.test(liste[j].text)) j++;
    if (j - i > 1) { aus.push(folgen(liste.slice(i, j).map((x) => x.text.match(FOLGE)))); i = j - 1; continue; }
    aus.push(...zeichne([b], pegel));
  }
  return aus;
}

/** Zerlegt die Seiten in Felder: jede Zwischenüberschrift wird eines, Tabubruch und Zweck stehen für sich. */
function felderAus(k) {
  const aus = [];
  const neu = (name, klasse = '') => { const f = { name, klasse, liste: [] }; aus.push(f); return f; };
  if (k.frei.length) neu('', k.art === 'szene' ? 'vorlesen' : '').liste = k.frei;
  for (const s of k.alleSeiten) {
    let f = null;
    if (s.werte) { neu(s.name, 'werte').inhalt = s.werte(); continue; }
    for (const b of bausteine(s.text)) {
      if (b.t === 'titel') f = neu(b.text);
      else if (b.name === 'Tabubruch' || b.name === 'Zweck') { neu(b.name, b.name.toLowerCase()).liste.push({ t: 'absatz', text: b.name === 'Tabubruch' && k.pegel < 3 ? 'Verdeckt bis Pegel 3.' : b.wert }); f = null; }
      else (f ??= neu(s.name, s.name === 'Vorlesen' ? 'vorlesen' : '')).liste.push(b);
    }
  }
  return aus.sort((a, b) => (a.klasse === 'zweck') - (b.klasse === 'zweck') || (a.klasse === 'tabubruch') - (b.klasse === 'tabubruch'));
}

/** Regiebuch: in der Mitte nur Gesprochenes, links der Sprecher, rechts die Regie auf Höhe der Zeile, zu der sie gehört. */
function regiebuch(k) {
  const buch = el('div', { className: 'regiebuch' }), raender = [];
  let reihe = 1, regie = null;
  for (const e of skript(k.inhalt, k.variante, k.regie)) {
    if (e.matches('.regie')) {
      e.querySelector('.wort').remove();
      if (!regie) { regie = el('aside', { className: 'rand' }); raender.push([regie, reihe]); buch.append(regie); }
      regie.append(e);
      continue;
    }
    if (e.matches('.sprecher')) { e.style.gridRow = String(reihe); buch.append(e); continue; }
    regie = null;
    e.style.gridRow = String(reihe++);
    buch.append(e);
  }
  // Eine Randnotiz darf so weit reichen, bis die nächste kommt. So schiebt sie den Text nicht auseinander.
  raender.forEach(([r, von], i) => { r.style.gridRow = `${von} / ${Math.max(von + 1, raender[i + 1]?.[1] ?? reihe)}`; });
  return buch;
}

/** Die aufgeschlagene Karte. `knoepfe` stehen rechts oben, `dabei` sind Personen derselben Hand: { text, oeffne }. */
export function aufgeschlagen(text, { abend = {}, merke = () => {}, knoepfe = [], dabei = [], leser = [], regel = null } = {}) {
  const k = zerlege(text, abend, merke, regel), buch = k.art === 'skript' ? regiebuch(k) : null;
  const teile = buch ? [...buch.querySelectorAll('h3')] : [];
  const felder = buch || k.o ? [] : felderAus(k);
  return el('article', { className: `bogen ${k.familie}`, 'data-art': k.art },
    el('header', {}, el('span', { className: 'marke' }, symbol(k.art), k.artname), el('h2', {}, k.felder.name || 'Ohne Namen'), k.felder.zustand ? el('span', { className: 'zustandsmarke' }, k.felder.zustand) : null, k.pegelknopf, el('div', { className: 'bogenknoepfe' }, ...knoepfe)),
    buch ? el('div', { className: 'buchleiste' },
      k.varianten.length > 1 ? k.reiter(k.varianten, k.variante, 'variante') : null,
      el('div', { className: 'spruenge' }, ...teile.map((h) => el('button', { onclick: () => h.scrollIntoView({ block: 'start' }) }, h.textContent))), k.regieknopf, ...leser) : null,
    el('div', { className: 'rolle', tabIndex: 0, 'aria-label': 'Inhalt der Karte' }, k.o ? (k.art === 'encounter' ? kampfbrett(k.o, regel, { abend, merke }) : el('div', { className: 'regelbogen' }, ...regelleib(k.o, regel, { gross: true }))) : buch ?? el('div', { className: 'plan', 'data-felder': String(Math.min(4, felder.filter((f) => !f.klasse).length)) },
      k.kacheln.length || k.reihen.length ? el('div', { className: 'fuehrung' },
        k.kacheln.length ? el('dl', { className: 'kacheln' }, ...k.kacheln.map(feldZeile)) : null,
        k.reihen.length ? el('dl', {}, ...k.reihen.map(feldZeile)) : null) : null,
      el('div', { className: 'felder' }, ...felder.map((f) => el('section', { className: f.klasse, 'data-feld': f.name }, f.name ? el('h3', {}, f.name) : null, ...(f.inhalt ?? breit(f.liste, k.pegel))))),
      dabei.length ? el('div', { className: 'dabei' }, ...dabei.map((p) => {
        const { felder: pf, text: pt } = lies(p.text), name = pf.name || 'Ohne Namen';
        return el('section', {}, el('button', { 'data-art': artVon(pf), 'data-k': `dabei:${name}`, title: `${name} aufschlagen`, onclick: p.oeffne }, symbol(artVon(pf)), name),
          el('dl', {}, ...bausteine(seiten(pt).vorn).filter((b) => ['Stimme', 'Geste', 'Will'].includes(b.name)).map(feldZeile)));
      })) : null)));
}
