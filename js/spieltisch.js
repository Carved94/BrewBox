import { sichtbare, hole, angabe, aendereAngabe, beiAenderung, melden } from './speicher.js';
import { artVon, lies, schreibe, symbol, el } from './eintrag.js';
import { karte, aufgeschlagen } from './karte.js';
import { LOSE, tisch, aendereTisch, spaltenAus, buendelAus, stuecke, folge, reihum, setzeSpalten, benenne, nimmLose, legeDazu, schalteHand, merkeAlsHand, karteInHand, playmat, neuerPfad } from './haende.js';
import { speichere } from './abgleich.js';
import { starte } from './rahmen.js';
import { tue, rueckKnopf, sage } from './zurueck.js';
import { mitChronik } from './chronik.js';
import { waehleKarte } from './neuekarte.js';
import { schalteSchirm, schirm, stelleSchirm, zeigbar } from './zeigen.js';
import { zug, stapelBei, markiere } from './ziehen.js';
import { leiste } from './leiste.js';
import { FURCHT_MAX, furcht, aendereFurcht, merkeLage, starteAbend } from './abend.js';
import { nachtrag } from './nachtrag.js';
import { weltDesAbends } from './abend.js';
import { holeLage, zeitText, zeitVergeht } from './zeit.js';
import { bildElement } from './bilder.js';
import { setzeFeld } from './akte.js';
import { liesRegel, passeEin, regelzugang, setzeZurueck } from './kampf.js';
import { legende } from './legende.js';
import { istRegelwerk } from './regeln.js';

const $ = (s) => document.querySelector(s);
const matte = $('#matte');
// Aus „Eigenes Fenster“: spieltisch.html#auf/hand/welt/art/name.md
const eigenesFenster = location.hash.startsWith('#auf/');
let bogen = eigenesFenster ? (([, hand, ...pfad]) => ({ hand: decodeURIComponent(hand), pfad: decodeURIComponent(pfad.join('/')) }))(location.hash.split('/')) : null, zieht = false, fokus = null; // bogen: die aufgeschlagene Karte als { hand, pfad }
let regel = null; // Zugang zu Werten und Kampfstand, bei jedem Zeichnen neu
let gezeigt = null; // was die Spieler gerade sehen
let lag = null; // was beim letzten Zeichnen offen war, um Neues ins Bild zu holen

// ---- Größe: gilt je Gerät ----
const DICHTEN = { kompakt: 'Kompakt', normal: 'Normal', gross: 'Groß' };
const dichte = () => { const d = localStorage.getItem('brewbox-dichte'); return d in DICHTEN ? d : innerWidth >= 1400 ? 'kompakt' : 'normal'; };
function zeigeDichte() { document.documentElement.dataset.dichte = dichte(); $('#dichte').textContent = `Größe: ${DICHTEN[dichte()]}`; }
$('#dichte').addEventListener('click', () => {
  const n = Object.keys(DICHTEN);
  localStorage.setItem('brewbox-dichte', n[(n.indexOf(dichte()) + 1) % n.length]);
  zeigeDichte();
});
zeigeDichte();

// Auf schmalen Geräten steht nur eine Reihe Knöpfe oben, der Rest steckt unter „Mehr“.
function mehrZu() { $('.mehr').classList.remove('auf'); $('#mehrknopf').setAttribute('aria-expanded', 'false'); }
$('#mehrknopf').addEventListener('click', () => { const auf = $('.mehr').classList.toggle('auf'); $('#mehrknopf').setAttribute('aria-expanded', String(auf)); });
const zeigeSeiten = () => { $('#seiten').textContent = `Seiten: ${reiterGewollt() ? 'Reiter' : 'offen'}`; };
$('#seiten').addEventListener('click', () => { localStorage.setItem('brewbox-seiten', reiterGewollt() ? 'offen' : 'reiter'); zeigeSeiten(); zeige(); });
queueMicrotask(zeigeSeiten);
$('#mehrliste').addEventListener('click', (e) => { if (!e.target.closest('#dichte, #licht, #seiten')) mehrZu(); });
addEventListener('pointerdown', (e) => { if (!e.target.closest('.mehr')) mehrZu(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('.mehr').classList.contains('auf')) { e.stopImmediatePropagation(); mehrZu(); $('#mehrknopf').focus(); } }, true);

rueckKnopf($('#rueck'));
$('#legende').addEventListener('click', legende);
$('#raeumen').addEventListener('click', () => tue([], () => aendereTisch(() => ({ reihe: [], lose: [] }))));

// ---- Furcht, Vollbild, Nachtrag ----
$('#furchtweg').addEventListener('click', () => aendereFurcht(-1));
$('#furchtdazu').addEventListener('click', () => aendereFurcht(1));
async function zeigeFurcht() {
  const f = await furcht();
  $('#furcht').replaceChildren(el('span', {}, 'Furcht '), el('b', {}, String(f)), el('span', {}, ` / ${FURCHT_MAX}`));
  $('#furchtweg').disabled = f <= 0;
  $('#furchtdazu').disabled = f >= FURCHT_MAX;
}
$('#zeitknopf').addEventListener('click', async () => zeitVergeht(await weltDesAbends(), { oeffne: (p) => zeigeKasten(`akte/${p}`) }));
async function zeigeZeit() {
  const { k, steht } = await holeLage(await weltDesAbends());
  $('#zeitknopf').replaceChildren(el('span', {}, zeitText(k, k.tag, k.stufe)), steht.length ? el('b', { className: 'stehtzahl', title: 'steht an' }, String(steht.length)) : '');
}
$('#vollbild').hidden = !document.documentElement.requestFullscreen;
$('#vollbild').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()));
document.addEventListener('fullscreenchange', () => { $('#vollbild').textContent = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild'; });
function nachtragZu() { $('#nachtrag').hidden = true; document.body.classList.remove('imnachtrag'); zeige(); $('#nachtragknopf').focus(); }
$('#nachtragknopf').addEventListener('click', async () => {
  if (!$('#nachtrag').hidden) return nachtragZu();
  if (bogen) await schlageAuf(null);
  await nachtrag($('#nachtrag'), { zu: nachtragZu });
  $('#nachtrag').hidden = false;
  document.body.classList.add('imnachtrag');
  scrollTo(0, 0);
});

// ---- Was die Spieler sehen ----
async function zeigeSchirm() {
  const p = await schirm(), e = p ? await hole(p) : null, name = e ? lies(e.text).felder.name || 'Ohne Namen' : '';
  $('#schirmknopf').hidden = !e;
  $('#schirmknopf').replaceChildren(el('span', { className: 'schirmname' }, `Spieler sehen: ${name}`), el('span', { 'aria-hidden': 'true' }, '✕'));
  $('#schirmknopf').title = 'Antippen: Die Spieler sehen wieder nichts';
}
$('#schirmknopf').addEventListener('click', () => stelleSchirm(null));
const zeigeknopf = (pfad, text, an) => (zeigbar(text) ? el('button', { 'data-k': 'zeigen', 'aria-pressed': String(an), title: 'Bild und Text „Für Spieler“ im Spielerfenster', onclick: async () => sage(await schalteSchirm(pfad)) }, an ? 'Nicht mehr zeigen' : 'Zeigen') : null);

// ---- Teleprompter: läuft von selbst, hält an Pausen. Die Lesezeile steht oben in der Mitte, dicht unter der Kamera. ----
const wert = (k, sonst) => { const w = Number(localStorage.getItem(`brewbox-prompter-${k}`)); return w || sonst; };
const prompter = { an: false, laeuft: false, tempo: wert('tempo', 4), schrift: wert('schrift', 40), ort: 0, halt: 0, vorher: 0, wach: null };
const LESEZEILE = 0.2; // Anteil der Höhe
function stellePrompter(neu) {
  Object.assign(prompter, neu);
  prompter.tempo = Math.min(12, Math.max(1, prompter.tempo)); prompter.schrift = Math.min(76, Math.max(26, prompter.schrift));
  localStorage.setItem('brewbox-prompter-tempo', prompter.tempo); localStorage.setItem('brewbox-prompter-schrift', prompter.schrift);
  document.body.classList.toggle('prompter', prompter.an);
  document.documentElement.style.setProperty('--prompter', `${prompter.schrift}px`);
  for (const [k, t] of Object.entries({ lauf: prompter.laeuft ? '⏸ Anhalten' : '▶ Laufen lassen', tempo: `Tempo ${prompter.tempo}`, prompter: prompter.an ? 'Teleprompter aus' : 'Teleprompter' })) { const n = $(`#bogen [data-p=${k}]`); if (n) n.textContent = t; }
  if (prompter.laeuft && !prompter.wach) { prompter.vorher = 0; prompter.halt = 0; prompter.wach = navigator.wakeLock?.request('screen').catch(() => null) ?? true; requestAnimationFrame(laufe); }
}
function haltePrompter() { const w = prompter.wach; prompter.wach = null; if (w?.then) w.then((x) => x?.release?.()); stellePrompter({ laeuft: false }); }
function laufe(jetzt) {
  const r = $('#bogen .rolle');
  if (!prompter.laeuft || !r || !prompter.an) { if (prompter.wach) haltePrompter(); return; }
  if (Math.abs(r.scrollTop - prompter.ort) > 3) prompter.ort = r.scrollTop; // von Hand gerollt: von dort weiter
  const dt = prompter.vorher ? Math.min(100, jetzt - prompter.vorher) : 0;
  prompter.vorher = jetzt;
  if (jetzt >= prompter.halt) {
    const zeile = r.getBoundingClientRect().top + r.clientHeight * LESEZEILE, weg = (prompter.tempo * prompter.schrift * 0.22 * dt) / 1000;
    for (const p of r.querySelectorAll('.pause')) { const o = p.getBoundingClientRect().top; if (o >= zeile && o - weg < zeile) prompter.halt = jetzt + (p.classList.contains('lang') ? 3500 : 1600); }
    prompter.ort += weg;
    r.scrollTop = prompter.ort;
    if (r.scrollTop + r.clientHeight >= r.scrollHeight - 1 && weg) return haltePrompter();
  }
  requestAnimationFrame(laufe);
}
const leser = () => [
  el('button', { 'data-p': 'prompter', 'data-k': 'p-an', onclick: () => { if (prompter.an) haltePrompter(); const r = $('#bogen .rolle'), anteil = r.scrollTop / r.scrollHeight; stellePrompter({ an: !prompter.an }); r.scrollTop = anteil * r.scrollHeight; prompter.ort = r.scrollTop; r.focus({ preventScroll: true }); } }, 'Teleprompter'),
  el('div', { className: 'prompterknoepfe' },
    el('button', { className: 'haupt', 'data-p': 'lauf', 'data-k': 'p-lauf', onclick: () => (prompter.laeuft ? haltePrompter() : stellePrompter({ laeuft: true, ort: $('#bogen .rolle').scrollTop })) }, '▶ Laufen lassen'),
    el('button', { 'data-k': 'p-l', 'aria-label': 'Langsamer', onclick: () => stellePrompter({ tempo: prompter.tempo - 1 }) }, '−'), el('span', { 'data-p': 'tempo' }), el('button', { 'data-k': 'p-s', 'aria-label': 'Schneller', onclick: () => stellePrompter({ tempo: prompter.tempo + 1 }) }, '+'),
    el('button', { 'data-k': 'p-k', 'aria-label': 'Kleinere Schrift', onclick: () => stellePrompter({ schrift: prompter.schrift - 4 }) }, 'A−'), el('button', { 'data-k': 'p-g', 'aria-label': 'Größere Schrift', onclick: () => stellePrompter({ schrift: prompter.schrift + 4 }) }, 'A+')),
];
addEventListener('keydown', (e) => {
  if (!prompter.an || !bogen || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, select, textarea')) return;
  const tu = { ' ': () => (prompter.laeuft ? haltePrompter() : stellePrompter({ laeuft: true, ort: $('#bogen .rolle').scrollTop })), ArrowUp: () => stellePrompter({ tempo: prompter.tempo + 1 }), ArrowDown: () => stellePrompter({ tempo: prompter.tempo - 1 }), '+': () => stellePrompter({ schrift: prompter.schrift + 4 }), '-': () => stellePrompter({ schrift: prompter.schrift - 4 }), Escape: () => { haltePrompter(); stellePrompter({ an: false }); } }[e.key];
  if (!tu) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  tu();
});

// ---- Kasten neben der Matte: derselbe Kasten, nur schmal. So gibt es Formulare und Suche am Tisch nicht doppelt. ----
const seite = $('#seitenkasten');
let rahmen = null;
function zeigeKasten(ziel = 'sammlung/jetzt') {
  if (!rahmen) { rahmen = el('iframe', { title: 'Kasten', src: `kasten.html?nur#${ziel}` }); seite.append(rahmen); }
  else rahmen.contentWindow.location.hash = `#${ziel}`;
  seite.hidden = false;
  document.body.classList.add('mitkasten');
  $('#kastenknopf').setAttribute('aria-expanded', 'true');
  zeige(true); // jetzt ist weniger Platz für die Karten
}
function kastenZu() {
  rahmen?.contentDocument?.activeElement?.blur(); // ein offenes Feld speichert beim Verlassen
  seite.hidden = true;
  document.body.classList.remove('mitkasten');
  $('#kastenknopf').setAttribute('aria-expanded', 'false');
  zeige(true);
}
$('#kastenknopf').addEventListener('click', () => (seite.hidden ? zeigeKasten() : kastenZu()));
$('#seitenzu').addEventListener('click', () => { kastenZu(); $('#kastenknopf').focus(); });
// Auf dem Tablet liegt der Kasten über dem Tisch. Hat er eine Karte hingelegt, ist seine Arbeit getan.
addEventListener('message', (e) => { if (e.origin === location.origin && e.data === 'brewbox-hingelegt' && innerWidth < 1400) kastenZu(); });

const NEUNAME = { person: 'Neue Person', ort: 'Neuer Ort', szene: 'Neue Szene', notiz: 'Neue Karte' };
/** Neue Karte, lose oder gleich in eine Hand. Ohne Namen wird er daneben im Kasten getippt. */
async function neueKarte(anker, hand = null) {
  const p = await playmat(), alles = await sichtbare(), welt = (hand ?? p?.pfad ?? alles.find((e) => !istRegelwerk(e.pfad))?.pfad ?? 'welt').split('/')[0];
  waehleKarte(anker, {
    vergeben: async () => alles.filter((e) => e.pfad.startsWith(`${welt}/`)).map((e) => lies(e.text).felder.name ?? '').join(' '),
    lege: async (art, name) => {
      const pfad = neuerPfad(welt, art, name || NEUNAME[art]);
      await speichere(pfad, schreibe({ felder: { art, name: name || NEUNAME[art], status: 'entwurf' }, text: '' }));
      await tue(hand ? [hand] : [], () => (hand ? karteInHand(hand, pfad) : legeDazu(pfad)));
      zeigeKasten(`${name ? 'akte' : 'neu'}/${pfad}`);
    },
  });
}
$('#neuekarte').addEventListener('click', (e) => neueKarte(e.currentTarget));

// ---- Aufbau ----
const merker = (pfad) => async (neu) => {
  await aendereAngabe('abend', (a = {}) => ({ ...a, [pfad]: { ...a[pfad], ...neu } }));
  melden({ art: 'tisch' });
};

/**
 * Ein Stück auf der Matte: eine Karte oder mehrere Akten hintereinander. Alle Reiter stehen wie in einem Register nebeneinander,
 * jeder mit Namen auf seinem festen Platz. Der vordere ist mit dem Blatt verwachsen.
 */
function legeStueck(pfade, da, id, abend) {
  if (pfade.length === 1) return lege(pfade[0], da.get(pfade[0]), id, abend);
  const b = el('div', { className: 'buendel', 'data-pfade': pfade.join(', ') }), hier = pfade.filter((p) => da.has(p));
  if (!hier.length) { b.hidden = true; return b; }
  // Wer vorn liegt, gilt für diesen Abend auf diesem Gerät.
  const gemerkt = abend[pfade[0]]?.vorn, vorn = hier.includes(gemerkt) ? gemerkt : hier[0], k = lege(vorn, da.get(vorn), id, abend);
  b.append(k);
  if (hier.length === 1) return b;
  const felder = new Map(hier.map((p) => [p, lies(da.get(p).text).felder])), name = (p) => felder.get(p).name || 'Ohne Namen';
  const gemischt = new Set(hier.map((p) => artVon(felder.get(p)))).size > 1; // gleiche Arten brauchen kein Zeichen, das Blatt nennt sie
  const schild = (p) => [gemischt ? symbol(artVon(felder.get(p))) : null, el('b', {}, name(p))].filter(Boolean);
  // Art, Zustand und Pegel wandern vom Reiter aufs Blatt, auf dem Reiter steht der Name.
  const kopf = k.querySelector('header');
  k.querySelector('.leib').prepend(el('div', { className: 'artzeile' }, ...kopf.childNodes, el('button', { className: 'einzeln', 'data-k': 'loesen', title: 'Diese Akte einzeln hinlegen', onclick: () => loese(b, vorn) }, 'Einzeln legen')));
  kopf.replaceChildren(...schild(vorn));
  kopf.title = `${name(vorn)}: ziehen verschiebt alle Akten zusammen`;
  const reiter = hier.map((p) => (p === vorn ? kopf : el('button', {
    className: 'hinten', 'data-pfad': p, 'data-art': artVon(felder.get(p)), 'aria-label': `${name(p)} nach vorn holen`, title: `${name(p)}: antippen holt nach vorn, ziehen löst heraus`,
    onclick: () => { fokus = { was: '.griff', in: '.karte', feld: 'pfad', wert: p }; return merker(pfade[0])({ vorn: p }); },
  }, ...schild(p))));
  // Zwei oder drei Reiter je Reihe. Die Reihe mit der offenen Akte liegt vorn, die übrigen schauen darüber heraus.
  const breit = hier.length === 2 || hier.length === 4 ? 2 : 3, reihen = [];
  for (let i = 0; i < reiter.length; i += breit) reihen.push(reiter.slice(i, i + breit));
  reihen.sort((x, y) => x.includes(kopf) - y.includes(kopf));
  k.prepend(el('div', { className: 'register', 'data-schnitt': String(breit) }, ...reihen.map((r) => el('div', { className: 'registerreihe' }, ...r))));
  return b;
}

function lege(pfad, eintrag, gruppe, abend) {
  if (!eintrag) return el('article', { className: 'karte', hidden: true, 'data-pfad': pfad }); // gelöscht: Platz in der Hand bleibt gemerkt
  const { felder } = lies(eintrag.text);
  const k = karte(eintrag.text, {
    abend: abend[pfad],
    merke: merker(pfad),
    offen: seitenOffen,
    regel: regel(pfad, { oeffne: () => schlageAuf({ hand: gruppe, pfad }) }),
    stift: () => zeigeKasten(`akte/${pfad}`),
    knoepfe: [
      el('button', { className: 'auf', 'data-k': 'auf', onclick: () => schlageAuf({ hand: gruppe, pfad }) }, artVon(felder) === 'skript' ? 'Vorlesen' : 'Aufschlagen'),
      zeigeknopf(pfad, eintrag.text, gezeigt === pfad),
      artVon(felder) === 'handout' ? el('button', { 'data-k': 'austeilen', 'aria-pressed': String(!!felder.ausgeteilt), onclick: () => tue([pfad], async () => speichere(pfad, setzeFeld((await hole(pfad)).text, 'kopf:ausgeteilt', felder.ausgeteilt ? '' : new Date().toLocaleDateString('sv')))) }, felder.ausgeteilt ? 'Doch nicht ausgeteilt' : 'Austeilen') : null,
      gruppe === LOSE
        ? el('button', { 'data-k': 'weg', onclick: () => tue([], () => nimmLose(pfad)) }, 'Zurücklegen')
        : el('button', { 'data-k': 'raus', onclick: () => tue([gruppe], async () => {
          await setzeSpalten(gruppe, spaltenAus((await hole(gruppe)).text).map((s) => s.filter((p) => p !== pfad)));
          await legeDazu(pfad);
        }) }, 'Aus der Hand'),
    ].filter(Boolean),
  });
  k.dataset.pfad = pfad;
  if (felder.bild && !abend[pfad]?.zu) k.querySelector('.titelzeile').prepend(bildElement(felder.bild, 'kartenbild', ''));
  k.dataset.seite = [abend[pfad]?.zu, abend[pfad]?.seite, abend[pfad]?.variante].join();
  const kopf = k.querySelector('header');
  kopf.classList.add('griff');
  kopf.tabIndex = 0;
  kopf.dataset.k = 'griff';
  kopf.setAttribute('aria-label', `${felder.name ?? 'Karte'} verschieben, auch mit den Pfeiltasten${k.matches('.akte') ? '. Umschalt und Pfeil hoch legt sie hinter die Akte darüber, Umschalt und Pfeil runter löst sie' : ''}`);
  if (k.matches('.akte')) kopf.title = 'Auf den Reiter einer anderen Akte ziehen: legt beide hintereinander';
  return k;
}

// ---- Aufschlagen: eine Karte über die ganze Fläche, die übrigen bleiben links zum Weiterblättern ----
let tischRolle = 0;
const gleich = (a, b) => a.pfad === b.pfad && a.hand === b.hand; // dieselbe Karte kann in zwei Händen liegen
async function schlageAuf(ziel) {
  if (!bogen) tischRolle = scrollY;
  const war = bogen;
  bogen = ziel;
  await zeige();
  if (bogen) { $('#bogen .rolle').scrollTop = 0; $('#bogen .rolle').focus({ preventScroll: true }); }
  else {
    scrollTo(0, tischRolle);
    [...matte.querySelectorAll('.auf')].find((b) => war && gleich(war, { hand: gruppeVon(b).dataset.id, pfad: b.closest('.karte').dataset.pfad }))?.focus({ preventScroll: true });
  }
}
function zeigeBogen(da, gruppen, abend) {
  const feld = $('#bogen'), reihe = gruppen.flatMap((g) => g.karten.map((pfad) => ({ hand: g.id, pfad })));
  const i = bogen ? reihe.findIndex((x) => gleich(x, bogen)) : -1;
  if (i < 0) bogen = null;
  document.body.classList.toggle('aufgeschlagen', !!bogen);
  if (!bogen) { feld.replaceChildren(); if (prompter.an) { haltePrompter(); stellePrompter({ an: false }); } return; }
  const alt = feld.querySelector('.bogen'), oben = alt?.dataset.pfad === bogen.pfad ? feld.querySelector('.rolle').scrollTop : 0;
  const randOben = feld.querySelector('.tischrand')?.scrollTop ?? 0, k = feld.contains(document.activeElement) ? document.activeElement.dataset.k ?? 'rolle' : null;
  const name = (p) => lies(da.get(p).text).felder.name || 'Ohne Namen';
  const text = da.get(bogen.pfad).text, buehne = artVon(lies(text).felder) === 'szene';
  const b = aufgeschlagen(text, {
    abend: abend[bogen.pfad],
    merke: merker(bogen.pfad),
    regel: regel(bogen.pfad, { akte: (p) => zeigeKasten(`akte/${p}`), zurueck: () => { const p = bogen.pfad; tue([], () => setzeZurueck(p, liesRegel(p, da.get(p).text), regel(p).n, regel(p).gruppe)); } }),
    leser: leser(),
    // Zur Szene gehören die Personen, die mit ihr in derselben Hand liegen.
    dabei: buehne ? reihe.filter((x) => x.hand === bogen.hand && artVon(lies(da.get(x.pfad).text).felder) === 'person').map((x) => ({ text: da.get(x.pfad).text, oeffne: () => schlageAuf(x) })) : [],
    knoepfe: [
      zeigeknopf(bogen.pfad, text, gezeigt === bogen.pfad),
      // Auf einem zweiten Monitor bleibt der Kampf offen, während hier die Szene liegt.
      innerWidth >= 1100 && matchMedia('(pointer: fine)').matches && !eigenesFenster ? el('button', { 'data-k': 'fenster', title: 'In einem eigenen Fenster offen halten, etwa auf dem zweiten Monitor', onclick: () => { if (window.open(`spieltisch.html#auf/${encodeURIComponent(bogen.hand)}/${bogen.pfad}`, '_blank', 'popup,width=1280,height=900')) schlageAuf(null); } }, 'Eigenes Fenster') : null,
      el('button', { 'data-k': 'stift', 'aria-label': 'Karte bearbeiten', title: 'Felder bearbeiten', onclick: () => zeigeKasten(`akte/${bogen.pfad}`) }, '✎'),
      el('button', { 'data-k': 'vor', disabled: i === 0, 'aria-label': 'Vorige Karte', title: i ? name(reihe[i - 1].pfad) : '', onclick: () => schlageAuf(reihe[i - 1]) }, '‹'),
      el('button', { 'data-k': 'nach', disabled: i === reihe.length - 1, 'aria-label': 'Nächste Karte', title: i < reihe.length - 1 ? name(reihe[i + 1].pfad) : '', onclick: () => schlageAuf(reihe[i + 1]) }, '›'),
      el('button', { 'data-k': 'zurueck', className: 'schliesse', onclick: () => schlageAuf(null) }, 'Zurück zum Tisch'),
    ].filter(Boolean),
  });
  b.dataset.pfad = bogen.pfad;
  const bildPfad = lies(text).felder.bild;
  if (bildPfad) (b.querySelector('.fuehrung') ?? b.querySelector('.plan') ?? b.querySelector('.rolle')).prepend(bildElement(bildPfad, 'bogenbild', name(bogen.pfad)));
  feld.replaceChildren(
    el('nav', { className: 'tischrand', 'aria-label': 'Karten auf dem Tisch' }, ...gruppen.filter((g) => g.karten.length).flatMap((g) => [
      el('h3', {}, g.name || 'Lose Karten'),
      ...g.karten.map((p) => { const art = artVon(lies(da.get(p).text).felder); return el('button', { 'data-art': art, 'data-k': `rand:${g.id}|${p}`, 'aria-current': String(gleich(bogen, { hand: g.id, pfad: p })), onclick: () => schlageAuf({ hand: g.id, pfad: p }) }, symbol(art), el('span', {}, name(p))); }),
    ])), b);
  passeEin(feld.querySelector('.rolle'));
  feld.querySelector('.rolle').scrollTop = oben;
  feld.querySelector('.tischrand').scrollTop = randOben;
  stellePrompter(artVon(lies(text).felder) === 'skript' ? {} : { an: false, laeuft: false });
  if (k) (k === 'rolle' ? feld.querySelector('.rolle') : [...feld.querySelectorAll('[data-k]')].find((x) => x.dataset.k === k))?.focus({ preventScroll: true });
}
addEventListener('keydown', (e) => {
  if (!bogen || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, select, .leiste-haende')) return;
  const knopf = { Escape: 'zurueck', ArrowLeft: 'vor', ArrowRight: 'nach' }[e.key];
  if (!knopf) return;
  e.preventDefault();
  $(`#bogen [data-k=${knopf}]`)?.click();
});

function gruppe(id, name, spalten, buendel, da, nr, abend) {
  const lose = id === LOSE;
  const feld = el('input', { className: 'name', value: name, placeholder: lose ? 'Lose Karten: Name für neue Hand' : '', 'aria-label': 'Name der Hand', autocomplete: 'off' });
  const speichern = async () => { const n = feld.value.trim(); if (!n) return; feld.blur(); const p = await playmat(); await tue(p ? [p.pfad] : [], () => merkeAlsHand(n)); };
  feld.addEventListener('keydown', (e) => e.key === 'Enter' && (lose ? speichern() : feld.blur()));
  if (!lose) feld.addEventListener('change', () => tue([id], () => benenne(id, feld.value.trim())));
  return el('section', { className: 'gruppe', 'data-id': id, 'data-ton': lose ? 'lose' : String(nr % 4) },
    el('div', { className: 'kopf' },
      el('button', { className: 'ganz', 'aria-label': `${name || 'Lose Karten'} als Ganzes verschieben, auch mit den Pfeiltasten`, title: 'Ganze Hand verschieben' }, '⠿'),
      feld,
      el('button', { onclick: () => ordneNeu(id, -1), 'aria-label': 'Schmaler', title: 'Eine Spalte weniger' }, '−'),
      el('button', { onclick: () => ordneNeu(id, 0), title: 'Karten so verteilen, dass wenig Lücken bleiben' }, 'Ordnen'),
      el('button', { onclick: () => ordneNeu(id, 1), 'aria-label': 'Breiter', title: 'Eine Spalte mehr' }, '+'),
      lose ? el('button', { className: 'haupt', onclick: () => (feld.value.trim() ? speichern() : feld.focus()) }, 'Als Hand merken')
        : el('button', { onclick: (e) => neueKarte(e.currentTarget, id), title: 'Neue Karte in dieser Hand' }, '+ Karte'),
      lose ? null : el('button', { onclick: () => tue([], () => schalteHand(id)) }, 'Einpacken')),
    el('div', { className: 'spalten' },
      ...stuecke(spalten, buendel).map((s) => el('div', { className: 'spalte' }, ...s.map((x) => legeStueck(x, da, id, abend)))),
      el('div', { className: 'spalte neu' })));
}

/**
 * Ist auf einem großen Bildschirm Platz übrig, werden die Karten breiter, in Stufen und nur, solange alles nebeneinander passt.
 * Reicht es für die doppelte Breite, stehen die Seiten einer Karte nebeneinander statt hinter Reitern. `spalten`: Zahl der Spalten je Gruppe.
 */
let seitenOffen = false;
const reiterGewollt = () => localStorage.getItem('brewbox-seiten') === 'reiter';
function stelleBreite(spalten) {
  matte.style.removeProperty('--breite');
  seitenOffen = false;
  const grund = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--breite')), gruppen = spalten.filter(Boolean);
  if (innerWidth < 1400 || !gruppen.length || !grund) return;
  // Gemessen wird am Fenster: Liegt gerade eine Karte aufgeschlagen darüber, hat die Matte selbst keine Breite.
  const s = getComputedStyle(matte), rand = getComputedStyle(document.body), zahl = (x) => Number.parseFloat(x) || 0, frei = document.body.clientWidth - zahl(rand.paddingLeft) - zahl(rand.paddingRight) - zahl(s.paddingLeft) - zahl(s.paddingRight) - 2, luecke = Number.parseFloat(s.columnGap) || 0;
  const passt = (f) => gruppen.reduce((sum, n) => sum + n * grund * f + (n - 1) * 10 + 22, 0) + (gruppen.length - 1) * luecke <= frei;
  const f = (reiterGewollt() ? [] : [2.4, 2.1]).concat([1.5, 1.3, 1.15]).find(passt);
  if (!f) return;
  seitenOffen = f > 2;
  matte.style.setProperty('--breite', `${Math.round(grund * f)}px`);
}
let messen = null;
addEventListener('resize', () => { clearTimeout(messen); messen = setTimeout(() => zeige(true), 200); });

/** Passt der Text nicht auf die Karte, sagt sie das und blättert auf Knopfdruck weiter. */
function weiter(k, inhalt) {
  const knopf = el('button', { className: 'weiter', 'data-k': 'weiter', onclick: () => {
    const ende = inhalt.scrollTop + inhalt.clientHeight >= inhalt.scrollHeight - 4;
    inhalt.scrollTop = ende ? 0 : inhalt.scrollTop + inhalt.clientHeight - 40;
  } });
  const pruefe = () => {
    knopf.hidden = inhalt.scrollHeight <= inhalt.clientHeight + 4;
    knopf.textContent = inhalt.scrollTop + inhalt.clientHeight >= inhalt.scrollHeight - 4 ? '▴ Anfang' : '▾ Weiter';
  };
  // Fehlen nur ein paar Zeilen, wächst die Karte. Für so wenig soll niemand in einem Kästchen rollen.
  if (inhalt.scrollHeight - inhalt.clientHeight > 4 && (inhalt.scrollHeight - inhalt.clientHeight < 170 || inhalt.clientHeight < 150)) k.classList.add('waechst');
  k.querySelector('footer').append(knopf);
  inhalt.addEventListener('scroll', pruefe, { passive: true });
  new ResizeObserver(pruefe).observe(inhalt);
  pruefe();
}

// Solange ein Finger oder die Maus unten ist, wartet jede Meldung von außen. Sonst ginge der nächste schnelle Tipp ins Leere.
let gedrueckt = false, wartend = false;
for (const was of ['change', 'focusout']) addEventListener(was, (ev) => { if (ev.target.matches?.('select')) setTimeout(() => { gedrueckt = false; if (wartend) { wartend = false; zeige(true); } }, 0); }, true);
addEventListener('pointerdown', () => { gedrueckt = true; }, true);
for (const was of ['pointerup', 'pointercancel']) addEventListener(was, () => setTimeout(() => { gedrueckt = false; if (wartend) { wartend = false; zeige(true); } }, 0), true);
async function zeige(nebenbei = false) {
  if (zieht || zug.aktiv) return;
  if (nebenbei === true && gedrueckt) { wartend = true; return; }
  const [liste, t, abend = {}, sicht] = await Promise.all([sichtbare(), tisch(), angabe('abend'), schirm()]);
  const aktiv = document.activeElement;
  if (zieht || (aktiv?.classList.contains('name') && aktiv.value !== aktiv.defaultValue)) return;
  gezeigt = sicht;
  const gespielt = mitChronik(liste), da = new Map(liste.map((e) => [e.pfad, gespielt(e)]));
  regel = await regelzugang(new Map(liste.map((e) => [e.pfad, e.text])));
  if (zieht) return;
  if (nebenbei === true && gedrueckt) { wartend = true; return; }
  const reihe = t.reihe.filter((id) => id === LOSE || da.has(id));
  $('#leer').hidden = reihe.length > 0;
  $('#raeumen').disabled = !reihe.length;
  // Beim Neuzeichnen bleiben Leseposition und Tastaturfokus, wo sie waren.
  const schluessel = (k) => `${k.closest('.gruppe').dataset.id}|${k.dataset.pfad}`;
  const stand = new Map([...matte.querySelectorAll('.karte:not([hidden])')].map((k) => [schluessel(k), { seite: k.dataset.seite, oben: k.querySelector('.inhalt').scrollTop }]));
  const wo = aktiv?.dataset?.k && aktiv.closest('.karte') ? { karte: schluessel(aktiv.closest('.karte')), knopf: aktiv.dataset.k } : null;
  if (!fokus && aktiv?.matches('.ganz')) fokus = { was: '.ganz', in: '.gruppe', feld: 'id', wert: gruppeVon(aktiv).dataset.id };
  if (!fokus && aktiv?.matches('.hinten')) fokus = { was: '.hinten', in: '.hinten', feld: 'pfad', wert: aktiv.dataset.pfad };
  const imNamen = aktiv?.matches('.gruppe .name') ? { id: gruppeVon(aktiv).dataset.id, marke: [aktiv.selectionStart, aktiv.selectionEnd] } : null;
  const seiteOben = scrollY;
  stelleBreite(reihe.map((id) => (id === LOSE ? stuecke(t.lose, t.buendel) : stuecke(spaltenAus(da.get(id).text), buendelAus(da.get(id).text))).length));
  let nr = 0;
  matte.replaceChildren(...reihe.map((id) => (id === LOSE ? gruppe(id, '', t.lose, t.buendel, da, 0, abend)
    : gruppe(id, lies(da.get(id).text).felder.name ?? '', spaltenAus(da.get(id).text), buendelAus(da.get(id).text), da, nr++, abend))));
  matte.querySelectorAll('.name').forEach((f) => {
    f.defaultValue = f.value;
    if (imNamen?.id === gruppeVon(f).dataset.id) { f.focus({ preventScroll: true }); f.setSelectionRange(...imNamen.marke); }
  });
  zeigeBogen(da, reihe.map((id) => ({ id, name: id === LOSE ? '' : lies(da.get(id).text).felder.name, karten: (id === LOSE ? folge(t.lose, t.buendel) : folge(spaltenAus(da.get(id).text), buendelAus(da.get(id).text))).filter((p) => da.has(p)) })), abend);
  for (const k of matte.querySelectorAll('.karte:not([hidden], .zu)')) {
    const alt = stand.get(schluessel(k)), inhalt = k.querySelector('.inhalt');
    if (alt?.seite === k.dataset.seite) inhalt.scrollTop = alt.oben;
    weiter(k, inhalt);
  }
  if (wo) { const k = [...matte.querySelectorAll('.karte:not([hidden])')].find((x) => schluessel(x) === wo.karte); [...k?.querySelectorAll('[data-k]') ?? []].find((x) => x.dataset.k === wo.knopf)?.focus({ preventScroll: true }); }
  scrollTo(0, seiteOben);
  const neu = lag && reihe.find((id) => !lag.includes(id));
  if (neu && !bogen) [...matte.children].find((g) => g.dataset.id === neu)?.scrollIntoView({ block: 'nearest' });
  lag = reihe;
  merkeLage();
  zeigeFurcht();
  zeigeZeit();
  zeigeSchirm();
  if (fokus) { [...matte.querySelectorAll(fokus.was)].find((x) => x.closest(fokus.in)?.dataset[fokus.feld] === fokus.wert)?.focus(); fokus = null; }
}

// ---- Anordnen ----
const gruppeVon = (x) => x.closest('.gruppe');
const stueckVon = (x) => x.closest('.buendel') ?? x.closest('.karte');
const pfadeVon = (s) => (s.matches('.buendel') ? s.dataset.pfade.split(', ').filter(Boolean) : [s.dataset.pfad]);
const setzePfade = (s, pfade) => { s.dataset.pfade = pfade.join(', '); };
const stueckeIn = (g) => [...g.querySelectorAll('.spalte')].map((s) => [...s.querySelectorAll(':scope > :is(.karte, .buendel)')]).filter((s) => s.length);
const spaltenIn = (g) => stueckeIn(g).map((s) => s.flatMap(pfadeVon)).filter((s) => s.length);
const buendelIn = (g) => stueckeIn(g).flat().map(pfadeVon).filter((b) => b.length > 1);
const istAkte = (s) => !!s && !s.hidden && (s.matches('.buendel') || s.matches('.akte'));
/** Ein Platzhalter für die Reihenfolge, gezeichnet wird er nie: Nach dem Speichern entsteht der Tisch neu. */
const alsStueck = (pfade) => { const b = el('div', { className: 'buendel', hidden: true }); setzePfade(b, pfade); return b; };
/** Nimmt Karten aus einer Gruppe heraus, aus Bündeln wie einzeln. */
function nimmHeraus(g, pfade, ausser = null) {
  for (const s of stueckeIn(g).flat()) {
    if (s === ausser) continue;
    const rest = pfadeVon(s).filter((p) => !pfade.includes(p));
    if (!rest.length) s.remove(); else if (rest.length < pfadeVon(s).length) setzePfade(s, rest);
  }
}
/** Löst eine Akte aus ihrem Bündel und legt sie direkt darunter. */
async function loese(b, pfad) {
  const g = gruppeVon(b);
  setzePfade(b, pfadeVon(b).filter((p) => p !== pfad));
  b.after(alsStueck([pfad]));
  fokus = { was: '.griff', in: '.karte', feld: 'pfad', wert: pfad };
  await tue([g.dataset.id].filter((x) => x !== LOSE), () => sichereGruppen(g));
}

/** Verteilt die Karten der Reihe nach auf die jeweils kürzeste Spalte. */
async function ordneNeu(id, dazu) {
  const g = [...matte.children].find((x) => x.dataset.id === id);
  if (!g.querySelector('.karte')) return;
  const jetzt = stueckeIn(g), reihenfolge = reihum(jetzt), buendel = buendelIn(g);
  const zahl = Math.min(reihenfolge.length, Math.max(1, jetzt.length + dazu));
  const neu = Array.from({ length: zahl }, () => ({ h: 0, p: [] }));
  for (const x of reihenfolge) { const s = neu.reduce((a, b) => (b.h < a.h ? b : a)); s.p.push(...pfadeVon(x)); s.h += x.offsetHeight + 10; }
  await tue([id], () => setzeSpalten(id, neu.map((s) => s.p), buendel));
}

async function sichereGruppen(...gs) {
  for (const g of new Set(gs)) await setzeSpalten(g.dataset.id, spaltenIn(g), buendelIn(g));
}
const sichereReihe = () => { const r = [...matte.children].map((g) => g.dataset.id); return aendereTisch((t) => ({ ...t, reihe: r })); };

// ---- Ziehen mit Maus und Finger ----
matte.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || e.target.closest('button:not(.ganz, .hinten), input')) return;
  const reiter = e.target.closest('.hinten'), griff = reiter ?? e.target.closest('.griff'), ganz = e.target.closest('.ganz');
  if (!griff && !ganz) return;
  // Ein hinterer Reiter zieht nur seine Akte heraus, der vordere das ganze Bündel.
  const ding = reiter ?? (griff ? stueckVon(griff) : gruppeVon(ganz)), von = gruppeVon(ding), pfade = ganz ? [] : reiter ? [reiter.dataset.pfad] : pfadeVon(ding);
  const akte = !ganz && (reiter || istAkte(ding));
  const x0 = e.clientX, y0 = e.clientY, r = ding.getBoundingClientRect(), zeiger = e.pointerId;
  let geist = null, luecke = null, rolle = 0, letzt = e, stapel = null, davor = null;

  function beginne() {
    if (!ding.isConnected) return ende(null, false); // inzwischen neu gezeichnet
    zieht = true;
    document.body.classList.add('zieht');
    if (ganz) { ding.classList.add('wandert'); return; }
    geist = el('div', { className: 'geist' }, ding.cloneNode(true));
    geist.style.width = `${r.width}px`;
    luecke = el('div', { className: 'luecke' });
    luecke.style.height = `${r.height}px`;
    if (reiter) ding.classList.add('gezogen'); else { ding.after(luecke); ding.hidden = true; }
    document.body.append(geist);
  }
  function bewege(ev) {
    if (ev.pointerId !== zeiger) return;
    letzt = ev; // hintere Reiter sind vor allem zum Antippen da, darum brauchen sie mehr Weg
    if (!zieht) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < (reiter ? 24 : 6)) return; beginne(); if (!zieht) return; }
    ev.preventDefault();
    ziele();
  }
  function ziele() {
    const { clientX: x, clientY: y } = letzt;
    if (geist) geist.style.transform = `translate(${r.left + x - x0}px, ${r.top + y - y0}px)`;
    // Über einem geschlossenen Stapel: Die Karte geht hinein, ohne ihn zu öffnen.
    stapel = geist ? stapelBei(x, y) : null;
    markiere(stapel);
    // Auf dem Reiter einer anderen Akte: dahinterlegen. Solange rückt nichts.
    davor = akte && !stapel ? davorBei(x, y) : null;
    for (const s of matte.querySelectorAll('.davor')) if (s !== davor) s.classList.remove('davor');
    davor?.classList.add('davor');
    geist?.classList.toggle('dahinter', !!davor);
    if (stapel || davor) return;
    // Ein verwackelter Tipp löst nichts heraus: Erst neben dem eigenen Bündel entsteht eine Lücke.
    if (reiter && innen(ding.closest('.buendel'), x, y)) { luecke.remove(); return; }
    // Knapp daneben zählt auch: sonst muss man auf den Millimeter in die Hand treffen.
    const weit = (n) => { const q = n.getBoundingClientRect(); return Math.hypot(Math.max(q.left - x, x - q.right, 0), Math.max(q.top - y, y - q.bottom, 0)); };
    const g = [...matte.children].reduce((a, b) => (weit(b) < weit(a) ? b : a));
    if (weit(g) > 220) return;
    if (ganz) {
      if (g === ding) return;
      const q = g.getBoundingClientRect();
      // erst tauschen, wenn die Mitte überschritten ist, sonst flackert es
      const hinter = !!(ding.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING);
      const neben = Math.abs(q.top - ding.getBoundingClientRect().top) < 40;
      if (!neben || (hinter ? x > q.left + q.width / 2 : x < q.left + q.width / 2)) g[hinter ? 'after' : 'before'](ding);
      return;
    }
    const spalten = [...g.querySelectorAll('.spalte')];
    const abstand = (s) => { const q = s.getBoundingClientRect(); return Math.max(q.left - x, x - q.right, 0) + (y < q.top - 60 ? 1e4 : 0) + (spalten.length > 1 && y > q.bottom + 400 ? 10 : 0); };
    const s = spalten.reduce((a, b) => (abstand(b) < abstand(a) ? b : a));
    // Akte auf Akte: darüber heißt davor, auf dem Reiter dahinterlegen, auf dem Blatt darunter. So läuft der Reiter nie vor dem Zeiger weg.
    const vor = [...s.querySelectorAll(':scope > :is(.karte, .buendel):not([hidden])')].find((k) => { const q = k.getBoundingClientRect(); return y < q.top + (akte && istAkte(k) ? 0 : q.height / 2); });
    if (vor ? luecke.nextElementSibling !== vor : luecke.parentNode !== s || s.lastElementChild !== luecke) {
      s.insertBefore(luecke, vor ?? null);
      if (akte) luecke.style.height = `${Math.min(r.height, 60)}px`; // schmal, damit die Reiter darunter nicht weit wegrücken
    }
  }
  const innen = (n, x, y) => { const q = n.getBoundingClientRect(); return x >= q.left && x <= q.right && y >= q.top && y <= q.bottom; };
  /** Die Akte, deren Reiter unter dem Zeiger liegt. Aus dem eigenen Bündel heraus zählt erst ein anderes Ziel. */
  function davorBei(x, y) {
    const kopf = document.elementsFromPoint(x, y).map((n) => n.closest('#matte :is(.karte.akte > header, .register)')).find(Boolean), s = kopf && stueckVon(kopf);
    return s && s !== ding && !s.contains(ding) && istAkte(s) ? s : null;
  }
  const uhr = setInterval(() => {
    if (!zieht) return;
    rolle = letzt.clientY < 70 ? -14 : !stapel && letzt.clientY > (unten.getBoundingClientRect().top || innerHeight) - 50 ? 14 : 0;
    if (rolle) { scrollBy(0, rolle); ziele(); }
  }, 16);
  async function ende(ev, gilt) {
    if (ev && ev.pointerId !== undefined && ev.pointerId !== zeiger) return;
    clearInterval(uhr);
    removeEventListener('pointermove', bewege); removeEventListener('pointerup', hoch); removeEventListener('pointercancel', weg); removeEventListener('keydown', esc, true);
    if (!zieht) return;
    try {
      if (gilt && ganz) await tue([], sichereReihe);
      else if (gilt && stapel) {
        const ziel = stapel.dataset.pfad, her = von.dataset.id;
        if (ziel !== her) {
          await tue([her, ziel].filter((x) => x !== LOSE), async () => {
            await karteInHand(ziel, ...pfade);
            nimmHeraus(von, pfade);
            await sichereGruppen(von);
          });
        }
      } else if (gilt && (davor || luecke.isConnected)) {
        const ziel = davor ?? luecke, nach = gruppeVon(ziel);
        nimmHeraus(von, pfade);
        // liegt die Karte dort schon, bleibt sie nur einmal
        nimmHeraus(nach, pfade, davor);
        if (davor) { const neu = alsStueck([...new Set([...pfadeVon(davor), ...pfade])]); davor.replaceWith(neu); }
        else luecke.replaceWith(alsStueck(pfade));
        await tue([von.dataset.id, nach.dataset.id].filter((x) => x !== LOSE), () => sichereGruppen(von, nach));
      }
    } finally {
      geist?.remove();
      markiere(null);
      document.body.classList.remove('zieht');
      zieht = false;
      await zeige();
    }
  }
  const hoch = (ev) => ende(ev, true), weg = (ev) => ende(ev, false);
  const esc = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ende(null, false); } };
  addEventListener('pointermove', bewege, { passive: false });
  addEventListener('pointerup', hoch); addEventListener('pointercancel', weg); addEventListener('keydown', esc, true);
});

// ---- Verschieben mit der Tastatur ----
matte.addEventListener('keydown', async (e) => {
  if (!e.key.startsWith('Arrow')) return;
  const griff = e.target.matches('.griff') ? e.target : null, ganz = e.target.closest('.ganz');
  if (!griff && !ganz) return;
  e.preventDefault();
  const zurueckHin = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
  if (ganz) {
    const g = gruppeVon(ganz), n = zurueckHin ? g.previousElementSibling : g.nextElementSibling;
    if (!n) return;
    n[zurueckHin ? 'before' : 'after'](g);
    fokus = { was: '.ganz', in: '.gruppe', feld: 'id', wert: g.dataset.id };
    await tue([], sichereReihe);
    return;
  }
  const karte = griff.closest('.karte'), k = stueckVon(griff), g = gruppeVon(k), s = k.parentNode;
  if (e.shiftKey && e.key === 'ArrowDown') { if (k.matches('.buendel')) await loese(k, karte.dataset.pfad); return; }
  if (e.shiftKey && e.key === 'ArrowUp') {
    const vor = k.previousElementSibling;
    if (!istAkte(k) || !istAkte(vor)) return;
    vor.replaceWith(alsStueck([...pfadeVon(vor), ...pfadeVon(k)]));
    k.remove();
    // Jetzt liegt die obere vorn, dorthin geht auch der Fokus.
    fokus = { was: '.griff', in: '.karte', feld: 'pfad', wert: (vor.querySelector('.karte') ?? vor).dataset.pfad };
    await tue([g.dataset.id].filter((x) => x !== LOSE), () => sichereGruppen(g));
    return;
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    const n = zurueckHin ? k.previousElementSibling : k.nextElementSibling;
    if (!n) return;
    n[zurueckHin ? 'before' : 'after'](k);
  } else {
    const ziel = zurueckHin ? s.previousElementSibling : s.nextElementSibling;
    if (!ziel || (ziel.classList.contains('neu') && s.children.length === 1)) return;
    ziel.insertBefore(k, ziel.children[[...s.children].indexOf(k)] ?? null);
  }
  fokus = { was: '.griff', in: '.karte', feld: 'pfad', wert: karte.dataset.pfad };
  await tue([g.dataset.id].filter((x) => x !== LOSE), () => sichereGruppen(g));
});

// ---- Hände unten: geschlossen bereit, einklappbar ----
const unten = $('#leiste');
new ResizeObserver(() => document.documentElement.style.setProperty('--unten', `${unten.offsetHeight}px`)).observe(unten);

beiAenderung((w) => w.art !== 'stand' && zeige(true));
if (await starte()) {
  leiste(unten, 'spieltisch');
  starteAbend();
  await zeige();
  document.fonts.ready.then(() => zeige()); // mit der echten Schrift passt anders viel auf eine Karte
}
