import { WELT } from './config.js';
import { alle, hole, beiAenderung } from './speicher.js';
import { LOSE, tisch, ortVon, legeDazu, nimmLose, schalteHand, alleHaende, spaltenAus, karteInHand } from './haende.js';
import { leiste } from './leiste.js';
import { tue, rueckKnopf } from './zurueck.js';
import { zug, ziehbar, stapelBei, markiere } from './ziehen.js';
import { speichere, entscheide } from './abgleich.js';
import { ARTEN, artVon, lies, schreibe, symbol, el } from './eintrag.js';
import { starte } from './rahmen.js';

const $ = (s) => document.querySelector(s);
let offen = null;      // Pfad des geöffneten Eintrags
let geladen = '';      // Dateitext, aus dem die Felder zuletzt gefüllt wurden
let tippUhr = null;

async function zeigeListe() {
  if (zug.aktiv) return;
  const suche = $('#suche').value.trim().toLocaleLowerCase('de');
  const t = await tisch(), haende = await alleHaende();
  const liegen = new Set([...t.reihe, ...t.lose.flat(), ...haende.filter((h) => t.reihe.includes(h.pfad)).flatMap((h) => spaltenAus(h.text).flat())]);
  // Treffer im Namen zuerst, bloße Erwähnungen danach.
  const rang = (e) => { const i = (e.felder.name ?? '').toLocaleLowerCase('de').indexOf(suche); return i === 0 ? 0 : i > 0 ? 1 : 2; };
  const treffer = (await alle())
    .map((e) => ({ ...e, ...lies(e.text), roh: e.text }))
    .filter((e) => e.felder.art !== 'playmat' && (!suche || e.roh.toLocaleLowerCase('de').includes(suche)))
    .sort((a, b) => rang(a) - rang(b) || (a.felder.name ?? '').localeCompare(b.felder.name ?? '', 'de'));
  $('#liste').replaceChildren(...treffer.map((e) => {
    const art = artVon(e.felder);
    return el('li', {}, el('button', { className: 'treffer', 'data-art': art, 'data-pfad': e.pfad, onclick: () => oeffne(e.pfad), 'aria-current': String(e.pfad === offen) },
      symbol(art),
      el('span', {}, el('b', {}, e.felder.name || 'Ohne Namen'),
        el('small', {}, [ARTEN[art].name, liegen.has(e.pfad) && 'auf dem Tisch', e.konflikt && 'zwei Fassungen'].filter(Boolean).join(' · ')))));
  }));
  $('#leer').hidden = treffer.length > 0;
  $('#leer').textContent = suche ? `Nichts zu „${$('#suche').value.trim()}“ gefunden.` : 'Noch keine Einträge. Leg eine Notiz an oder warte auf den ersten Abgleich.';
}

async function zeigeAkte() {
  const e = offen && await hole(offen);
  $('#akte').hidden = !e;
  document.body.classList.toggle('akte-offen', !!e);
  if (!e) { offen = null; return; }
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
  $('#inhand').hidden = hand;
  if (!hand && document.activeElement !== $('#inhand')) {
    $('#inhand').replaceChildren(el('option', { value: '' }, 'In Hand legen …'), ...(await alleHaende()).map((h) => {
      const drin = spaltenAus(h.text).flat().includes(offen);
      return el('option', { value: h.pfad, disabled: drin }, `${h.felder.name || 'Hand'}${drin ? ' ✓' : ''}`);
    }));
  }
  $('#text').hidden = $('[for=text]').hidden = hand;
  $('#inhalt').hidden = !hand;
  if (hand) {
    const namen = new Map((await alle()).map((x) => [x.pfad, lies(x.text).felder.name]));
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
  bewege: (x, y) => markiere(stapelBei(x, y)),
  ende: async (gilt, x, y, ding) => {
    const hand = stapelBei(x, y)?.dataset.pfad;
    markiere(null);
    if (gilt && hand) await tue([hand], () => karteInHand(hand, ding.dataset.pfad));
  },
  fertig: () => { zeigeListe(); oben.zeige(); },
});
$('#nimm-hier').addEventListener('click', () => entscheide(offen, 'hier'));
$('#nimm-dort').addEventListener('click', () => entscheide(offen, 'dort'));

beiAenderung((w) => { if (w.art !== 'stand') { zeigeListe(); zeigeAkte(); } });
let oben;
if (await starte()) {
  rueckKnopf($('#rueck'));
  oben = leiste($('#leiste'), 'kasten');
  zeigeListe();
}
