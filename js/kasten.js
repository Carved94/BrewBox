// Der Kasten hat zwei Arbeitsweisen: „Welt bauen“ ist die Werkstatt, „Session vorbereiten“ verteilt Karten auf Hände.
import { alle, angabe, hole, imKorb, beiAenderung } from './speicher.js';
import { tisch, alleHaende, spaltenAus, karteInHand, bindeWelt } from './haende.js';
import { leiste } from './leiste.js';
import { vorbereiten, verteilung } from './vorbereiten.js';
import { werkstatt } from './werkstatt.js';
import { karte } from './karte.js';
import { tue, rueckKnopf } from './zurueck.js';
import { zug, ziehbar, stapelBei, markiere } from './ziehen.js';
import { ARTEN, INTERN, artVon, lies, symbol, el, tausche } from './eintrag.js';
import { starte } from './rahmen.js';
import { starteAbend } from './abend.js';
import { regelzugang } from './kampf.js';
import { istRegelwerk } from './regeln.js';
import { legende } from './legende.js';

const $ = (s) => document.querySelector(s);
// Im Spieltisch steckt der Kasten als schmale Spalte: nur Suche und Akte, ohne die zweite Arbeitsweise.
const nur = new URLSearchParams(location.search).has('nur');
document.body.classList.toggle('nur', nur);
let vorschau = null, vorschauStand = {}; // Karte in der Vorschau beim Vorbereiten
const auswahl = new Set(), filter = new Set(); // gewählte Karten und Arten beim Vorbereiten
const modus = () => (!nur && localStorage.getItem('brewbox-modus') === 'session' ? 'session' : 'welt');

// ---- Session vorbereiten: die Liste links ----
async function zeigeListe() {
  if (zug.aktiv || modus() !== 'session') return;
  const suche = $('#suche').value.trim().toLocaleLowerCase('de');
  const t = await tisch(), haende = await alleHaende(), welt = bau?.welt(), wo = await verteilung();
  const liegen = new Set([...t.reihe, ...t.lose.flat(), ...haende.filter((h) => t.reihe.includes(h.pfad)).flatMap((h) => spaltenAus(h.text).flat())]);
  // Treffer im Namen zuerst, bloße Erwähnungen danach.
  const rang = (e) => { const n = (e.felder.name ?? '').toLocaleLowerCase('de').indexOf(suche); return n === 0 ? 0 : n > 0 ? 1 : 2; };
  const eintraege = (await alle()).filter((e) => !imKorb(e.text) && (istRegelwerk(e.pfad) || e.pfad.split('/')[0] === welt)) // Welten bleiben getrennt
    .map((e) => ({ ...e, ...lies(e.text), roh: e.text, art: artVon(lies(e.text).felder) })).filter((e) => !INTERN.has(e.art));
  const treffer = eintraege
    .filter((e) => !suche || (istRegelwerk(e.pfad) ? e.felder.name ?? '' : e.roh).toLocaleLowerCase('de').includes(suche))
    .filter((e) => !istRegelwerk(e.pfad) || suche || filter.has(e.art)) // das Regelwerk ist groß, es zeigt sich nur auf Nachfrage
    .filter((e) => (!filter.has('offen') || !wo.has(e.pfad)) && (![...filter].some((x) => x !== 'offen') || filter.has(e.art)))
    .sort((a, b) => rang(a) - rang(b) || (a.felder.name ?? '').localeCompare(b.felder.name ?? '', 'de'));
  tausche($('#kartenliste'), treffer.map((e) => {
    const gewaehlt = auswahl.has(e.pfad), zusatz = [wo.get(e.pfad)?.join(', ') ?? 'noch nicht verteilt', liegen.has(e.pfad) && 'auf dem Tisch', e.konflikt && 'zwei Fassungen'];
    return el('li', {}, el('button', { className: `treffer${gewaehlt ? ' gewaehlt' : ''}`, 'data-art': e.art, 'data-pfad': e.pfad, onclick: () => waehle(e.pfad), 'aria-pressed': String(gewaehlt) },
      symbol(e.art), el('span', {}, el('b', {}, e.felder.name || 'Ohne Namen'), el('small', {}, [ARTEN[e.art].name, ...zusatz].filter(Boolean).join(', '))), el('span', { className: 'haken', 'aria-hidden': 'true' }, gewaehlt ? '✓' : '')));
  }));
  $('#leer').hidden = treffer.length > 0;
  $('#leer').textContent = suche ? `Nichts zu „${$('#suche').value.trim()}“ gefunden.` : filter.size ? 'Kein Eintrag passt zu diesem Filter.' : 'Noch keine Einträge in dieser Welt.';
  const arten = Object.keys(ARTEN).filter((a) => eintraege.some((e) => e.art === a));
  $('#arten').replaceChildren(...[['offen', 'Noch nicht verteilt'], ...arten.map((a) => [a, ARTEN[a].name])].map(([a, name]) => el('button', {
    'data-art': a, 'aria-pressed': String(filter.has(a)), onclick: () => { filter.has(a) ? filter.delete(a) : filter.add(a); zeigeListe(); },
  }, a === 'offen' ? null : symbol(a), name)));
}
function waehle(pfad) {
  if (auswahl.has(pfad)) auswahl.delete(pfad); else { auswahl.add(pfad); vorschau = pfad; }
  zeigeAlles();
}
async function zeigeVorschau() {
  const e = modus() === 'session' && vorschau ? await hole(vorschau) : null, da = e && !imKorb(e.text);
  $('#vorschau').hidden = !da;
  if (!da) return;
  const zugang = await regelzugang(new Map((await alle()).filter((x) => !imKorb(x.text)).map((x) => [x.pfad, x.text])));
  const k = karte(e.text, { regel: zugang(vorschau, { lesen: true }), abend: vorschauStand, merke: (neu) => { Object.assign(vorschauStand, neu); zeigeVorschau(); },
    knoepfe: [el('button', { onclick: async () => { const p = vorschau; await stelleModus('welt'); await bau.oeffne(p); } }, 'Im Kasten bearbeiten')] });
  $('#vorschau').replaceChildren(k);
}

// ---- Beide Arbeitsweisen ----
async function stelleModus(m) {
  await bau.sichere();
  localStorage.setItem('brewbox-modus', m);
  $('#suche').value = '';
  await zeigeAlles();
}
async function zeigeAlles() {
  const session = modus() === 'session';
  document.body.classList.toggle('session', session);
  document.querySelectorAll('[data-modus]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modus === modus())));
  $('#vorbereitung').hidden = $('.finden').hidden = !session;
  $('#werkstatt').hidden = session;
  // Die Suche gibt es nur einmal, sie zieht mit um. Alles andere bleibt in beiden Arbeitsweisen an seinem Platz.
  const platz = session ? $('.finden') : $('#suchplatz');
  if ($('#suche').parentElement !== platz) platz.prepend($('#suche'));
  if (session) { $('#mitte').replaceChildren(); await bau?.lade(); } // die Vorbereitung folgt der gewählten Welt
  await Promise.all(session ? [zeigeListe(), brett?.zeige(), zeigeVorschau()] : [bau?.zeige()]);
}
document.querySelectorAll('[data-modus]').forEach((b) => b.addEventListener('click', () => stelleModus(b.dataset.modus)));
$('#suche').addEventListener('input', () => (modus() === 'session' ? zeigeListe() : bau.zeige()));

// Treffer auf einen geschlossenen Stapel oder eine Hand ziehen
const fachBei = (x, y) => document.elementsFromPoint(x, y).map((e) => e.closest('.fach:not(.geist *)')).find(Boolean) ?? null;
const markiereFach = (s) => { document.querySelectorAll('.fach.ziel').forEach((z) => z !== s && z.classList.remove('ziel')); s?.classList.add('ziel'); };
ziehbar($('main'), '.treffer:not([data-art=hand])', {
  bewege: (x, y) => { const s = stapelBei(x, y); markiere(s); brett.markiere(s ? null : brett.spalteBei(x, y)); markiereFach(s ? null : fachBei(x, y)); },
  ende: async (gilt, x, y, ding) => {
    const hand = (stapelBei(x, y) ?? brett.spalteBei(x, y))?.dataset.pfad, pfad = ding.dataset.pfad, fach = hand ? null : fachBei(x, y);
    markiere(null); markiereFach(null);
    if (gilt && fach && fach !== ding.closest('.fach')) return bau.fallen(fach, pfad);
    brett.markiere(null);
    if (!gilt || !hand) return;
    const karten = auswahl.has(pfad) ? [...auswahl] : [pfad]; // gehört sie zur Auswahl, kommt die ganze Auswahl mit
    auswahl.clear();
    await tue([hand], async () => { for (const k of karten) await karteInHand(hand, k); });
  },
  fertig: () => { zeigeAlles(); haendeleiste?.zeige(); },
});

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

$('#legende').addEventListener('click', legende);

let brett, bau;
// Der Kasten liegt oft auf einem zweiten Monitor. Was am Tisch nur die Ansicht ändert (Reiter, Seite, Treffer, Furcht) oder nur den Abgleich,
// zeichnet ihn darum nicht neu: Sonst blitzt er bei jedem Tipp. Gezeichnet wird, wenn sich ein Text oder die Lage der Karten geändert hat.
let gezeichnet = null, reihum = Promise.resolve();
/** '' = nichts, 'tisch' = nur Karten hingelegt oder weggenommen, 'alles' = Texte oder Playmat. */
async function wasIstNeu() {
  const [liste, t, matte] = await Promise.all([alle(), angabe('tisch'), angabe('playmat')]), neu = new Map([['', JSON.stringify(t)], ['matte', JSON.stringify(matte)]]);
  for (const e of liste) if (!e.pfad.endsWith('/abend/jetzt.md')) neu.set(e.pfad, e.konflikt ? `${e.text}\0${e.konflikt.text}` : e.text);
  const alt = gezeichnet;
  gezeichnet = neu;
  if (!alt || alt.size !== neu.size) return 'alles';
  const anders = [...neu].filter(([p, x]) => alt.get(p) !== x);
  return !anders.length ? '' : anders.length === 1 && anders[0][0] === '' ? 'tisch' : 'alles';
}
beiAenderung((w) => {
  if (w.art === 'stand') return;
  reihum = reihum.then(async () => { 
    const neu = await wasIstNeu();
    if (neu === 'alles' || (w.art !== 'tisch' && w.art !== 'eintraege')) zeigeAlles(); else if (neu === 'tisch') await (modus() === 'session' ? zeigeListe() : bau?.nurTisch());
  }).catch(console.error);
});
if (await starte()) {
  rueckKnopf($('#rueck'));
  bau = werkstatt($('#werkstatt'), { weltNeu: () => { auswahl.clear(); vorschau = null; zeigeAlles(); haendeleiste?.zeige(); } });
  if (!nur) bindeWelt(() => bau.welt());
  brett = vorbereiten($('#vorbereitung'), auswahl, { welt: () => bau.welt(), geaendert: zeigeAlles, zeige: (p) => { vorschau = p; vorschauStand = {}; zeigeVorschau(); } });
  if (!nur) starteAbend();
  reihum = reihum.then(wasIstNeu);
  zeigeAlles();
}
