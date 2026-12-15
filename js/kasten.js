import { WELT } from './config.js';
import { alle, sichtbare, imKorb, hole, beiAenderung } from './speicher.js';
import { LOSE, tisch, ortVon, legeDazu, nimmLose, schalteHand, alleHaende, spaltenAus, karteInHand, inKorb } from './haende.js';
import { leiste } from './leiste.js';
import { vorbereiten, verteilung } from './vorbereiten.js';
import { karte } from './karte.js';
import { tue, rueckKnopf } from './zurueck.js';
import { zug, ziehbar, stapelBei, markiere } from './ziehen.js';
import { speichere, entscheide } from './abgleich.js';
import { ARTEN, artVon, lies, schreibe, symbol, el } from './eintrag.js';
import { starte } from './rahmen.js';

const $ = (s) => document.querySelector(s);
let offen = null;      // Pfad des geöffneten Eintrags
let geladen = '';      // Dateitext, aus dem die Felder zuletzt gefüllt wurden
let tippUhr = null;
let korb = false;      // zeigt die Liste den Papierkorb?
let vorschau = null;   // Pfad der Karte in der Vorschau, nur beim Vorbereiten
const auswahl = new Set(), filter = new Set(); // gewählte Karten und Arten beim Vorbereiten
const modus = () => (localStorage.getItem('brewbox-modus') === 'session' ? 'session' : 'welt');

async function zeigeListe() {
  if (zug.aktiv) return;
  const suche = $('#suche').value.trim().toLocaleLowerCase('de');
  const t = await tisch(), haende = await alleHaende();
  const liegen = new Set([...t.reihe, ...t.lose.flat(), ...haende.filter((h) => t.reihe.includes(h.pfad)).flatMap((h) => spaltenAus(h.text).flat())]);
  const session = modus() === 'session', wo = session ? await verteilung() : new Map();
  const roh = await alle(), weg = roh.filter((e) => imKorb(e.text));
  if (!weg.length) korb = false;
  // Treffer im Namen zuerst, bloße Erwähnungen danach.
  const rang = (e) => { const n = (e.felder.name ?? '').toLocaleLowerCase('de').indexOf(suche); return n === 0 ? 0 : n > 0 ? 1 : 2; };
  const eintraege = (korb ? weg : roh.filter((e) => !imKorb(e.text))).map((e) => ({ ...e, ...lies(e.text), roh: e.text, art: artVon(lies(e.text).felder) }))
    .filter((e) => korb || (e.art !== 'playmat' && !(session && e.art === 'hand')));
  const treffer = eintraege
    .filter((e) => !suche || e.roh.toLocaleLowerCase('de').includes(suche))
    .filter((e) => !session || ((!filter.has('offen') || !wo.has(e.pfad)) && (![...filter].some((x) => x !== 'offen') || filter.has(e.art))))
    .sort((a, b) => rang(a) - rang(b) || (a.felder.name ?? '').localeCompare(b.felder.name ?? '', 'de'));
  $('#liste').replaceChildren(...treffer.map((e) => {
    const gewaehlt = session && auswahl.has(e.pfad);
    const zusatz = session ? [wo.get(e.pfad)?.join(', ') ?? 'noch nicht verteilt'] : [liegen.has(e.pfad) && 'auf dem Tisch', korb && `gelöscht am ${e.felder.papierkorb.split('-').reverse().join('.')}`, e.konflikt && 'zwei Fassungen'];
    return el('li', {}, el('button', {
      className: `treffer${gewaehlt ? ' gewaehlt' : ''}`, 'data-art': e.art, 'data-pfad': e.pfad,
      onclick: () => (session ? waehle(e.pfad) : oeffne(e.pfad)), ...(session ? { 'aria-pressed': String(gewaehlt) } : { 'aria-current': String(e.pfad === offen) }),
    }, symbol(e.art), el('span', {}, el('b', {}, e.felder.name || 'Ohne Namen'), el('small', {}, [ARTEN[e.art].name, ...zusatz].filter(Boolean).join(', '))),
    session ? el('span', { className: 'haken', 'aria-hidden': 'true' }, gewaehlt ? '✓' : '') : null));
  }));
  $('#leer').hidden = treffer.length > 0;
  $('#leer').textContent = suche ? `Nichts zu „${$('#suche').value.trim()}“ gefunden.` : session && filter.size ? 'Kein Eintrag passt zu diesem Filter.' : 'Noch keine Einträge. Leg eine Notiz an oder warte auf den ersten Abgleich.';
  $('#korb').hidden = session || !weg.length;
  $('#korb').textContent = korb ? 'Papierkorb verlassen' : `Papierkorb (${weg.length})`;
  $('#korbhinweis').hidden = !korb;
  $('#arten').hidden = !session;
  const arten = Object.keys(ARTEN).filter((a) => eintraege.some((e) => e.art === a));
  $('#arten').replaceChildren(...[['offen', 'Noch nicht verteilt'], ...arten.map((a) => [a, ARTEN[a].name])].map(([a, name]) => el('button', {
    'data-art': a, 'aria-pressed': String(filter.has(a)), onclick: () => { filter.has(a) ? filter.delete(a) : filter.add(a); zeigeListe(); },
  }, a === 'offen' ? null : symbol(a), name)));
}

// ---- Session vorbereiten ----
function waehle(pfad) {
  if (auswahl.has(pfad)) auswahl.delete(pfad); else { auswahl.add(pfad); vorschau = pfad; }
  zeigeAlles();
}
async function zeigeVorschau() {
  const e = modus() === 'session' && vorschau ? await hole(vorschau) : null, da = e && !imKorb(e.text);
  $('#vorschau').hidden = !da;
  if (!da) return;
  const k = karte(e.text, { abend: vorschauStand, merke: (neu) => { Object.assign(vorschauStand, neu); zeigeVorschau(); },
    knoepfe: [el('button', { onclick: async () => { const p = vorschau; await stelleModus('welt'); await oeffne(p); } }, 'Im Kasten bearbeiten')] });
  $('#vorschau').replaceChildren(k);
}
let vorschauStand = {};
async function stelleModus(m) {
  await sichere();
  localStorage.setItem('brewbox-modus', m);
  korb = false;
  await zeigeAlles();
}
async function zeigeAlles() {
  const session = modus() === 'session';
  document.body.classList.toggle('session', session);
  document.querySelectorAll('[data-modus]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modus === modus())));
  $('#vorbereitung').hidden = !session;
  await Promise.all([zeigeListe(), zeigeAkte(), brett?.zeige(), zeigeVorschau()]);
}
document.querySelectorAll('[data-modus]').forEach((b) => b.addEventListener('click', () => stelleModus(b.dataset.modus)));

async function zeigeAkte() {
  const e = modus() === 'welt' && offen && await hole(offen);
  $('#akte').hidden = !e;
  document.body.classList.toggle('akte-offen', !!e);
  if (!e) { if (modus() === 'welt') offen = null; return; }
  if (e.text !== geladen && !tippUhr) {
    const { felder, text } = lies(e.text);
    geladen = e.text;
    if ($('#name').value !== (felder.name ?? '')) $('#name').value = felder.name ?? '';
    if ($('#text').value !== text) $('#text').value = text;
  }
  const art = artVon(lies(e.text).felder);
  $('#akte').dataset.art = $('#art').dataset.art = art;
  $('#art').replaceChildren(symbol(art), ARTEN[art].name);
  const ort = await ortVon(offen), hand = art === 'hand', inHand = ort && ort !== LOSE && ort !== offen;
  $('#tisch').textContent = inHand ? `Liegt in „${lies((await hole(ort)).text).felder.name ?? 'Hand'}“` : !ort ? 'Auf den Tisch' : hand ? 'Einpacken' : 'Zurücklegen';
  $('#tisch').disabled = !!inHand;
  const tot = imKorb(e.text);
  $('#tisch').hidden = tot;
  $('#inhand').hidden = hand || tot;
  $('#loeschen').textContent = tot ? 'Wiederherstellen' : 'In den Papierkorb';
  $('#name').disabled = $('#text').disabled = tot;
  if (!hand && document.activeElement !== $('#inhand')) {
    $('#inhand').replaceChildren(el('option', { value: '' }, 'In Hand legen …'), ...(await alleHaende()).map((h) => {
      const drin = spaltenAus(h.text).flat().includes(offen);
      return el('option', { value: h.pfad, disabled: drin }, `${h.felder.name || 'Hand'}${drin ? ' ✓' : ''}`);
    }));
  }
  $('#text').hidden = $('[for=text]').hidden = hand;
  $('#inhalt').hidden = !hand;
  if (hand) {
    const namen = new Map((await sichtbare()).map((x) => [x.pfad, lies(x.text).felder.name]));
    $('#inhalt').replaceChildren(...spaltenAus(e.text).flat().map((p) => el('li', {}, el('button', { className: 'leise', onclick: () => oeffne(p) }, namen.get(p) ?? 'Fehlender Eintrag'))));
  }
  $('#konflikt').hidden = !e.konflikt;
  if (e.konflikt) {
    $('#hier').textContent = lies(e.text).text;
    $('#dort').textContent = lies(e.konflikt.text).text;
  }
}

async function sichere() {
  if (!tippUhr) return;
  clearTimeout(tippUhr);
  tippUhr = null;
  const pfad = offen, e = await hole(pfad);
  if (!e) return;
  const neu = schreibe({ felder: { ...lies(e.text).felder, name: $('#name').value.trim() }, text: artVon(lies(e.text).felder) === 'hand' ? lies(e.text).text : $('#text').value });
  geladen = neu;
  await speichere(pfad, neu);
}
function getippt() {
  clearTimeout(tippUhr);
  tippUhr = setTimeout(sichere, 400);
}

async function oeffne(pfad) {
  await sichere();
  offen = pfad;
  geladen = null;
  await Promise.all([zeigeAkte(), zeigeListe()]);
}

$('#suche').addEventListener('input', zeigeListe);
$('#name').addEventListener('input', getippt);
$('#text').addEventListener('input', getippt);
addEventListener('pagehide', sichere);
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && sichere());
$('#zurueck').addEventListener('click', () => oeffne(null));
$('#neu').addEventListener('click', async () => {
  const jetzt = new Date(), zwei = (n) => String(n).padStart(2, '0');
  const tag = `${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())}`;
  const pfad = `${WELT}/notiz/${tag}-${crypto.randomUUID().slice(0, 8)}.md`;
  const suche = $('#suche').value.trim();
  $('#suche').value = '';
  await speichere(pfad, schreibe({ felder: { art: 'notiz', name: suche || 'Neue Notiz' }, text: '' }));
  await oeffne(pfad);
  (suche ? $('#text') : $('#name')).focus();
  if (!suche) $('#name').select();
});
$('#tisch').addEventListener('click', async () => {
  await sichere();
  const pfad = offen;
  const ort = await ortVon(pfad);
  const hand = artVon(lies((await hole(pfad)).text).felder) === 'hand';
  if (hand || ort === LOSE || !ort) await tue([], () => (hand ? schalteHand : ort === LOSE ? nimmLose : legeDazu)(pfad));
});
$('#inhand').addEventListener('change', async (e) => {
  const hand = e.target.value;
  e.target.value = '';
  e.target.blur();
  if (hand) await tue([hand], () => karteInHand(hand, offen));
});
// Treffer auf einen geschlossenen Stapel ziehen
ziehbar($('#liste'), '.treffer:not([data-art=hand])', {
  bewege: (x, y) => { const s = stapelBei(x, y); markiere(s); brett.markiere(s ? null : brett.spalteBei(x, y)); },
  ende: async (gilt, x, y, ding) => {
    const hand = (stapelBei(x, y) ?? brett.spalteBei(x, y))?.dataset.pfad, pfad = ding.dataset.pfad;
    markiere(null);
    brett.markiere(null);
    if (!gilt || !hand) return;
    const karten = auswahl.has(pfad) ? [...auswahl] : [pfad]; // gehört sie zur Auswahl, kommt die ganze Auswahl mit
    auswahl.clear();
    await tue([hand], async () => { for (const k of karten) await karteInHand(hand, k); });
  },
  fertig: () => { zeigeAlles(); haendeleiste?.zeige(); },
});
$('#loeschen').addEventListener('click', async () => {
  await sichere();
  const pfad = offen, hinein = !imKorb((await hole(pfad)).text);
  offen = null;
  await tue([pfad], () => inKorb(pfad, hinein));
});
$('#korb').addEventListener('click', () => { korb = !korb; oeffne(null); });

// ---- Fenster „Hände bearbeiten“: schwebt über dem Kasten, die Liste bleibt zum Ziehen erreichbar ----
let haendeleiste = null;
function zeigeFenster(auf) {
  $('#fenster').hidden = !auf;
  $('#haendeknopf').setAttribute('aria-expanded', String(auf));
  if (auf) { haendeleiste ??= leiste($('#leiste'), 'kasten', { klappbar: false, bearbeiten: true }); haendeleiste.zeige(); }
}
$('#haendeknopf').addEventListener('click', () => zeigeFenster($('#fenster').hidden));
$('#fensterzu').addEventListener('click', () => { zeigeFenster(false); $('#haendeknopf').focus(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !zug.aktiv && !$('#fenster').hidden) $('#fensterzu').click(); });

$('#nimm-hier').addEventListener('click', () => entscheide(offen, 'hier'));
$('#nimm-dort').addEventListener('click', () => entscheide(offen, 'dort'));

let brett;
beiAenderung((w) => { if (w.art !== 'stand') zeigeAlles(); });
if (await starte()) {
  rueckKnopf($('#rueck'));
  brett = vorbereiten($('#vorbereitung'), auswahl, { geaendert: zeigeAlles, zeige: (p) => { vorschau = p; vorschauStand = {}; zeigeVorschau(); } });
  zeigeAlles();
}
