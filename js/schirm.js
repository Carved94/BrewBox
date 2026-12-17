// Das Spielerfenster: zum Teilen über Discord oder für einen Bildschirm im Raum. Es liest nur das Freigegebene und zeigt sonst nichts.
import { angabe, beiAenderung, hole, imKorb } from './speicher.js';
import { lies, el } from './eintrag.js';
import { fuerSpieler, ueberschrift } from './fuerspieler.js';
import { alsElemente } from './schreibfeld.js';
import { bildAdresse } from './bilder.js';
import { SCHLOSS, schirm } from './zeigen.js';

const feld = document.querySelector('#schirm');
let stand = null, lauf = 0;
async function zeige() {
  const nr = ++lauf, pfad = await angabe('schluessel') ? await schirm() : null, e = pfad ? await hole(pfad) : null, da = e && !imKorb(e.text);
  const { felder } = da ? lies(e.text) : { felder: {} }, text = da ? fuerSpieler(e.text) : '', bild = da && felder.bild ? await bildAdresse(felder.bild) : null;
  if (nr !== lauf) return;
  const neu = JSON.stringify([pfad, text, bild, felder.spielername]);
  if (neu === stand) return;
  stand = neu;
  // Der Name steht nur beim freigegebenen Text. Ein Bild allein bleibt ohne Namen, denn auch der kann etwas verraten.
  const titel = text ? ueberschrift({ felder, name: felder.name || '' }) : '';
  feld.className = bild && text ? 'beides' : '';
  feld.replaceChildren(...[bild ? el('img', { src: bild, alt: '' }) : null, text ? el('article', {}, titel ? el('h1', {}, titel) : null, ...alsElemente(text)) : null].filter(Boolean));
}
const knopf = document.querySelector('#vollbild');
knopf.hidden = !document.documentElement.requestFullscreen;
knopf.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()));
// Maus und Knopf verschwinden, wenn sich nichts bewegt. Geteilt werden soll nur das Bild.
let ruhe = null;
const wach = () => { document.body.classList.remove('ruhig'); clearTimeout(ruhe); ruhe = setTimeout(() => document.body.classList.add('ruhig'), 2500); };
addEventListener('pointermove', wach);
addEventListener('pointerdown', wach);
wach();
navigator.locks.request(SCHLOSS, { mode: 'shared' }, () => new Promise(() => {}));
beiAenderung(zeige);
zeige();
