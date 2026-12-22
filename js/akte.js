// Die Akte als Felder. Eine Datei zerfällt verlustfrei in Teile (Seite ##, Abschnitt ###, Zeile „Name: Wert“, freier Text).
// Geändert wird immer nur das eine Feld, alles andere in der Datei bleibt Zeichen für Zeichen stehen.
import { artVon, lies, schreibe } from './eintrag.js';
import { LANG, SORTEN, THEMEN } from './leitfragen.js';

const ZEILE = /^(Stimme|Geste|Will|Wer|Anker|Zweck|Pegel|Tabubruch|SG|Schwellen|Treffer|Stress|Angriff|Erfahrungen|Ausweichen|Rüstung): (.*)$/;
const BLICK = 'Auf einen Blick', GEHEIM = 'Geheimnisse', HINTER = 'Hintergrund', CHRONIK = 'Chronik', SPIELER = 'Für Spieler', HAPPEN = 'Häppchen für den Tisch';

// Schlüssel: kopf:feld, zeile:Name, seite:Name, teil:Seite/Name. `fehlt` heißt: leer steht es rechts unter „Fehlt noch“.
const chronik = { k: 'seite:Chronik', gruppe: CHRONIK, frage: 'Was ist an Spielabenden passiert?' };
const spieler = { k: 'seite:Für Spieler', gruppe: SPIELER, frage: 'Nur dieser Text verlässt den Kasten.' };
const geheim = { k: 'seite:Geheimnisse', gruppe: GEHEIM, frage: 'Was weiß niemand? Je Zeile ein Satz.' };
const hinter = { k: 'seite:Akte', gruppe: HINTER, frage: 'Was sollte man außerdem wissen?' };
const runde = { k: 'teil:Akte/Deine Runde', name: 'Deine Runde', gruppe: HINTER, frage: 'Was ist in deiner Runde anders?' };
const faeden = { k: 'seite:Offene Fäden', gruppe: 'Offene Fäden', still: true, frage: 'Was folgt daraus noch? Je Zeile ein Satz. Steht auf der Weltenuhr, bis du es abhakst.' };
const teil = (name, frage, mehr) => ({ k: `teil:${BLICK}/${name}`, name, gruppe: BLICK, frage, ...mehr });
/** Felder für lange Texte. Was darin steht, bleibt in der Akte. */
const lang = (art, fehlt = '') => THEMEN[art].map(([name, frage]) => ({ k: `teil:${LANG}/${name}`, name, gruppe: LANG, frage, ...(name === fehlt ? { fehlt: true } : {}) }));
// Häppchen liegen in der Datei bei den Geheimnissen. So fragt auch der Nachtrag danach, was die Spieler jetzt wissen.
const happen = { ...geheim, gruppe: HAPPEN, frage: 'Was kann die Gruppe davon entdecken? Je Zeile ein Satz.' };
const erzaehlt = { k: 'seite:Was man erzählt', gruppe: 'Was man erzählt', frage: 'Die Fassung, die jeder kennt.' }, stimmt = { k: 'seite:Was stimmt', gruppe: 'Was stimmt', frage: 'Die Wahrheit, für dich.' };
export const ZWECKE = ['Dread', 'Verlust', 'Ohnmacht', 'Falsche Normalität', 'Verrat', 'Lichtblick'];
export const VORLAGEN = {
  person: [
    { k: 'kopf:rolle', name: 'Rolle', gruppe: BLICK, frage: 'Wer ist das, in einer Zeile?', fehlt: true },
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Wie wirkt die Person, in zwei Sätzen?' },
    { k: 'zeile:Stimme', name: 'Stimme', gruppe: BLICK, frage: 'Wie klingt sie?', fehlt: true },
    { k: 'zeile:Geste', name: 'Geste', gruppe: BLICK, frage: 'Was tut sie mit den Händen?', fehlt: true },
    { k: 'zeile:Will', name: 'Will', gruppe: BLICK, frage: 'Was will sie gerade?', fehlt: true },
    teil('Aufenthalt', 'Wo trifft man sie?'),
    { k: 'kopf:zustand', name: 'Zustand', gruppe: BLICK, auswahl: ['verwundet', 'geflohen', 'gefangen', 'verstorben'], frage: 'Was gilt gerade?' },
    ...lang('person', 'Aussehen'), { ...geheim, fehlt: true }, hinter,
    { k: 'teil:Akte/Glaubt', name: 'Glaubt', gruppe: HINTER, frage: 'Wovon ist sie überzeugt?' },
    { k: 'teil:Akte/Im Plan', name: 'Im Plan', gruppe: HINTER, frage: 'Welche Rolle spielt sie für den Plot?' }, runde, chronik, spieler,
  ],
  sc: [
    { k: 'kopf:spieler', name: 'Gespielt von', gruppe: BLICK, frage: 'Wer sitzt am Tisch?', fehlt: true },
    { k: 'kopf:rolle', name: 'Wer', gruppe: BLICK, frage: 'Klasse, Abstammung, ein Satz', fehlt: true },
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Was macht die Figur am Tisch aus?' },
    { k: 'zeile:Will', name: 'Will', gruppe: BLICK, frage: 'Was will sie gerade?', fehlt: true },
    { k: 'zeile:Ausweichen', name: 'Ausweichen', gruppe: 'Werte für dich', frage: 'Dagegen würfelst du', fehlt: true },
    { k: 'zeile:Schwellen', name: 'Schwellen', gruppe: 'Werte für dich', frage: 'Schwer und kritisch, z. B. 7 / 14', fehlt: true },
    { k: 'zeile:Rüstung', name: 'Rüstung', gruppe: 'Werte für dich', frage: 'Rüstungswert' },
    { k: 'zeile:Treffer', name: 'Treffer', gruppe: 'Werte für dich', frage: 'Wie viele Trefferpunkte?' },
    { k: 'zeile:Stress', name: 'Stress', gruppe: 'Werte für dich', frage: 'Wie viel Stress?' },
    { k: 'zeile:Erfahrungen', name: 'Erfahrungen', gruppe: 'Werte für dich', frage: 'Was hat sie gelernt, und wie viel zählt es?' },
    { k: 'kopf:zustand', name: 'Zustand', gruppe: BLICK, auswahl: ['verwundet', 'gefangen', 'verstorben', 'ausgestiegen'], frage: 'Was gilt gerade?' },
    { k: 'seite:Offene Fäden', gruppe: 'Offene Fäden', frage: 'Was aus ihrer Geschichte soll noch vorkommen?', fehlt: true },
    { k: 'seite:Bande', gruppe: 'Bande', frage: 'Wem vertraut sie, wem nicht?' },
    { ...geheim, frage: 'Was weiß die Figur oder der Spieler noch nicht?' }, hinter, chronik, spieler,
  ],
  ort: [
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Was sieht, hört und riecht man hier?', fehlt: true, fehltName: 'Eindrücke' },
    { k: 'zeile:Wer', name: 'Wer ist da', gruppe: BLICK, frage: 'Wen trifft man hier an?', fehlt: true },
    teil('Was ist los', 'Was passiert hier gerade?', { fehlt: true }),
    ...lang('ort', 'Beschreibung'), geheim, hinter, runde, chronik, spieler,
  ],
  fraktion: [
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Wer ist das, in zwei Sätzen?' },
    teil('Ziel', 'Was will die Fraktion erreichen?', { fehlt: true }), teil('Angebot', 'Was bietet sie der Gruppe?', { fehlt: true }),
    teil('Preis', 'Was verlangt sie dafür?', { fehlt: true }), teil('Haken', 'Was verschweigt sie?'),
    ...lang('fraktion'), geheim, hinter, runde, chronik, spieler,
  ],
  plot: [
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Worum geht es, in zwei Sätzen?' },
    { k: 'seite:Auslöser', gruppe: 'Auslöser', frage: 'Womit beginnt es?', fehlt: true },
    { k: 'seite:Wenn die Gruppe eingreift', gruppe: 'Wenn die Gruppe eingreift', frage: 'Was ändert sich dann?', fehlt: true },
    { k: 'seite:Wenn nicht', gruppe: 'Wenn nicht', frage: 'Was passiert von allein?', fehlt: true },
    { k: 'seite:Phasen', name: 'Phasen', gruppe: 'Countdown', frage: 'Je Zeile: wie viel noch übrig ist und was dann geschieht, etwa „3: Der Umzug beginnt“.' },
    { k: 'seite:Ausgänge', name: 'Ausgänge', gruppe: 'Countdown', frage: 'Je Zeile ein Ausgang. Mit „2: …“ zählt er beim Würfeln doppelt.' },
    ...lang('plot'), geheim, hinter, runde, chronik, spieler,
  ],
  ereignis: [
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Was passiert, und wer ist dabei?' },
    { k: 'seite:Wenn die Gruppe eingreift', gruppe: 'Wenn die Gruppe eingreift', frage: 'Was ändert sich dann?' },
    { k: 'seite:Wenn nicht', gruppe: 'Wenn nicht', frage: 'Was folgt, wenn niemand etwas tut?' },
    faeden,
    geheim, hinter, spieler,
  ],
  szene: [
    { k: 'zeile:Anker', name: 'Anker', gruppe: BLICK, frage: 'Der eine Gedanke, der die Szene trägt.', fehlt: true },
    { k: 'zeile:Pegel', name: 'Pegel', gruppe: BLICK, frage: '0 bis 3' },
    { k: 'seite:Vorlesen', gruppe: 'Vorlesen', frage: 'Was liest du vor?' },
    { k: 'seite:Spielen', gruppe: 'Spielen' },
    { k: 'teil:Spielen/Bild', name: 'Bild', gruppe: 'Spielen', frage: 'Was sieht man?', fehlt: true, fehltName: 'Bild der Szene' },
    { k: 'teil:Spielen/Tempo', name: 'Tempo', gruppe: 'Spielen', frage: 'Wann passiert was?', fehlt: true },
    { k: 'kopf:zweck', name: 'Zweck', gruppe: 'Spielen', auswahl: ZWECKE, frei: true, frage: 'Was soll die Szene auslösen?', fehlt: true },
    { k: 'zeile:Zweck', name: 'Wozu genau', gruppe: 'Spielen', frage: 'Der Zweck in einem Satz.', seite: 'Spielen' },
    { k: 'zeile:Tabubruch', name: 'Tabubruch', gruppe: 'Spielen', frage: 'Was bricht bei Pegel 3?', seite: 'Spielen' },
    { k: 'seite:Ausgang', gruppe: 'Ausgang', frage: 'Was folgt daraus?', fehlt: true },
  ],
  handout: [
    { k: 'kopf:unterart', name: 'Sorte', gruppe: BLICK, auswahl: ['Brief', 'Plakat', 'Tagebuch', 'Inschrift', 'Zusammenfassung', 'Bild'], frage: 'Was halten die Spieler in der Hand?', fehlt: true },
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Wann bekommen sie es, und wohin soll es führen? Nur für dich.' },
    { ...spieler, frage: 'Was steht darauf? Genau das bekommen die Spieler.', fehlt: true, fehltName: 'Text' }, geheim,
  ],
  lore: [
    { k: 'kopf:unterart', name: 'Sorte', gruppe: BLICK, auswahl: Object.keys(SORTEN), frage: 'Worum geht es?', fehlt: true },
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Das Wichtigste in zwei Sätzen.' },
    erzaehlt, stimmt, ...lang('lore'), happen, spieler,
  ],
  // Die Ereignisse liest und schreibt js/chronik.js.
  protokoll: [
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Die Session in ein paar Sätzen.' },
    { k: 'seite:Ereignisse', gruppe: 'Ereignisse' },
    { k: 'seite:Was ansteht', gruppe: 'Was ansteht', frage: 'Wo geht es weiter, was ist versprochen, was rückt näher?' },
    faeden,
    { k: 'seite:Hinter den Kulissen', gruppe: 'Hinter den Kulissen', frage: 'Was hat das Gegenüber daraus gelernt, und was tut es als Nächstes?' },
    { k: 'seite:Dabei', gruppe: 'Dabei', frage: 'Wer und was kam vor?' }, spieler,
  ],
  geschichte: [
    { k: `seite:${BLICK}`, gruppe: BLICK, frage: 'Was ist geschehen, in zwei Sätzen?' },
    erzaehlt, stimmt, ...lang('geschichte'), happen, spieler,
  ],
};
/** Diese Gruppen stehen auch leer da, mit ihrer Frage. Alles andere Leere wartet als Knopf. */
export const IMMER = new Set([BLICK, GEHEIM, HAPPEN, CHRONIK, SPIELER, 'Was ansteht', 'Hinter den Kulissen', 'Werte für dich', 'Offene Fäden', 'Auslöser', 'Wenn die Gruppe eingreift', 'Wenn nicht', 'Ausgang']);
export const GRUPPE = { BLICK, GEHEIM, HINTER, CHRONIK, SPIELER, HAPPEN, LANG };

function teileAus(text) {
  const teile = [], neu = (t) => teile.push({ zeilen: [], ...t });
  let seite = '';
  neu({ basis: 'frei', name: '', seite });
  for (const z of text.split('\n')) {
    const s = z.match(/^## (.+)$/), a = z.match(/^### (.+)$/), f = seite === LANG ? null : z.match(ZEILE); // ein langer Text darf „Wer: …“ enthalten
    if (s) { seite = s[1].trim(); neu({ basis: `seite:${seite}`, name: seite, seite, oben: z }); }
    else if (a) neu({ basis: `teil:${seite}/${a[1].trim()}`, name: a[1].trim(), seite, oben: z });
    else if (f) neu({ basis: `zeile:${f[1]}`, name: f[1], seite, oben: z, wert: f[2] });
    else {
      if (teile.at(-1).wert != null && z.trim()) neu({ basis: 'frei', name: '', seite });
      teile.at(-1).zeilen.push(z);
    }
  }
  const zahl = new Map();
  for (const t of teile) {
    if (t.basis === 'frei' && !inhaltVon(t)) { t.k = 'leer'; continue; }
    const n = (zahl.get(t.basis) ?? 0) + 1;
    zahl.set(t.basis, n);
    t.k = n > 1 ? `${t.basis}#${n}` : t.basis;
  }
  return teile;
}
const alsText = (teile) => teile.flatMap((t) => (t.oben == null ? t.zeilen : [t.oben, ...t.zeilen])).join('\n');
const inhaltVon = (t) => (t.wert ?? t.zeilen.join('\n')).trim();

/** Alle Felder eines Eintrags in fester Reihenfolge: erst die Vorlage, dann was sonst in der Datei steht. */
export function felderVon(text) {
  const { felder, text: inhalt } = lies(text), vorlage = VORLAGEN[artVon(felder)];
  if (!vorlage) return [{ k: 'ganz', gruppe: 'Text', frage: artVon(felder) === 'landkarte' ? 'Was zeigt die Karte? Maßstab, Wege, Hinweise.' : 'Schreib einfach los.', wert: inhalt, schlicht: ['skript', 'statblock', 'encounter'].includes(artVon(felder)) }];
  const teile = teileAus(inhalt), da = new Map(teile.map((t) => [t.k, t])), bekannt = new Set(vorlage.map((v) => v.k));
  const liste = vorlage.map((v) => ({ ...v, wert: v.k.startsWith('kopf:') ? felder[v.k.slice(5)] ?? '' : da.has(v.k) ? inhaltVon(da.get(v.k)) : '' }));
  for (const t of teile) {
    const wert = inhaltVon(t);
    if (bekannt.has(t.k) || (!wert && !t.basis.startsWith('teil:'))) continue;
    const gruppe = vorlage.find((v) => v.k === `seite:${t.seite}`)?.gruppe ?? (t.seite || BLICK);
    const platz = liste.findLastIndex((f) => f.gruppe === gruppe);
    const f = { k: t.k, name: t.basis.startsWith('seite:') ? '' : t.name, gruppe, wert, eigen: true };
    if (platz < 0) liste.splice(Math.max(0, liste.findIndex((x) => x.gruppe === CHRONIK)), 0, f); else liste.splice(platz + 1, 0, f);
  }
  return liste;
}
export const feldWert = (text, k) => (k.startsWith('kopf:') ? lies(text).felder[k.slice(5)] ?? '' : felderVon(text).find((f) => f.k === k)?.wert ?? '');

/** Setzt ein Feld und gibt den neuen Dateitext zurück. */
export function setzeFeld(text, k, wert) {
  const { felder, text: inhalt } = lies(text);
  wert = wert.trim();
  if (k.startsWith('kopf:')) {
    const name = k.slice(5);
    if (wert || name === 'name') felder[name] = wert; else delete felder[name];
    return schreibe({ felder, text: inhalt });
  }
  if (k === 'ganz') return schreibe({ felder, text: wert });
  // In einer Akte gliedern nur die Felder. Eine getippte Überschrift wird fett, sonst entstünde daraus ein neues Feld.
  wert = wert.replace(/^#{1,6} +(.+)$/gm, '**$1**');
  const teile = teileAus(inhalt), i = teile.findIndex((t) => t.k === k), t = teile[i];
  if (t) {
    const letzte = i === teile.length - 1;
    if (t.wert != null) {
      if (wert) t.oben = `${t.name}: ${wert.replace(/\s*\n\s*/g, ' ')}`; else entferne(teile, i);
    } else if (wert) t.zeilen = [...(t.oben == null ? [] : ['']), ...wert.split('\n'), ...(letzte ? [] : [''])];
    else if (k.startsWith('seite:') && teile[i + 1]?.seite === t.seite && !teile[i + 1].basis.startsWith('seite:')) t.zeilen = [''];
    else entferne(teile, i);
  } else if (wert) fuegeEin(teile, k, wert, VORLAGEN[artVon(felder)] ?? []);
  return schreibe({ felder, text: alsText(teile).replace(/^\n+|\n+$/g, '') });
}

/** Nimmt ein Teil heraus. War es das letzte einer sonst leeren Seite, geht auch deren Überschrift. */
function entferne(teile, i) {
  const [t] = teile.splice(i, 1), j = teile.findIndex((x) => x.k === `seite:${t.seite}`);
  if (t.k !== `seite:${t.seite}` && j >= 0 && !inhaltVon(teile[j]) && (!teile[j + 1] || teile[j + 1].basis.startsWith('seite:'))) teile.splice(j, 1);
}

function fuegeEin(teile, k, wert, vorlage) {
  const [, sorte, rest] = k.match(/^(\w+):(.*)$/), rang = (x) => { const i = vorlage.findIndex((v) => v.k === x); return i < 0 && x === `seite:${LANG}` ? vorlage.findIndex((v) => v.gruppe === LANG) : i; }, mein = rang(k);
  const vorgaenger = (passt) => teile.findLastIndex((t) => passt(t) && rang(t.k) >= 0 && rang(t.k) < mein);
  const endeVon = (i) => { let j = i + 1; while (j < teile.length && !teile[j].basis.startsWith('seite:')) j++; return j; };
  const seiteDa = (name) => { if (!teile.some((t) => t.k === `seite:${name}`)) fuegeEin(teile, `seite:${name}`, '', vorlage); return teile.findIndex((t) => t.k === `seite:${name}`); };
  let platz, neu;
  if (sorte === 'seite') {
    const v = vorgaenger((t) => t.basis.startsWith('seite:')), erste = teile.findIndex((t) => t.basis.startsWith('seite:'));
    // Unbekannte Seiten bleiben, wo sie sind. Die neue kommt hinter ihre Vorgängerin, sonst vor die erste Seite.
    platz = v >= 0 ? endeVon(v) : erste >= 0 ? erste : teile.length;
    neu = { basis: k, name: rest, seite: rest, oben: `## ${rest}`, zeilen: ['', ...(wert ? [...wert.split('\n'), ''] : [])] };
  } else if (sorte === 'teil') {
    const [seite, name] = [rest.slice(0, rest.indexOf('/')), rest.slice(rest.indexOf('/') + 1)], s = seiteDa(seite);
    const v = vorgaenger((t) => t.seite === seite && t.basis.startsWith('teil:'));
    platz = seite === LANG && mein < 0 ? endeVon(s) : (v >= 0 ? v : s) + 1; // eigene Abschnitte stehen hinten
    neu = { basis: k, name, seite, oben: `### ${name}`, zeilen: ['', ...wert.split('\n'), ''] };
  } else {
    const seite = vorlage.find((v) => v.k === k)?.seite ?? '';
    const v = vorgaenger((t) => t.seite === seite && t.wert != null);
    platz = v >= 0 ? v + 1 : seite ? endeVon(seiteDa(seite)) : 0;
    neu = { basis: k, name: rest, seite, oben: `${rest}: ${wert.replace(/\s*\n\s*/g, ' ')}`, wert, zeilen: [] };
    if (v >= 0) { neu.zeilen = teile[v].zeilen; teile[v].zeilen = []; } else if (teile.slice(platz).find((t) => t.k !== 'leer')?.wert == null) neu.zeilen = [''];
  }
  const davor = teile[platz - 1];
  if (davor && neu.oben && !(sorte === 'zeile' && davor.wert != null) && (davor.zeilen.length || davor.oben != null) && (davor.zeilen.at(-1) ?? 'x').trim()) davor.zeilen.push('');
  teile.splice(platz, 0, { ...neu, k });
}

// ---- Eigene Abschnitte: frei benannt, beliebig lang, auf der Seite „Ausführlich“ ----
const titelAus = (t) => t.replace(/[#\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
/** Legt einen Abschnitt an. Gibt es ihn schon, bleibt alles, wie es ist. */
export function neuerAbschnitt(text, titel) {
  const { felder, text: inhalt } = lies(text), teile = teileAus(inhalt), name = titelAus(titel), k = `teil:${LANG}/${name}`;
  if (!name) return { text, k: null };
  if (!teile.some((t) => t.k === k)) fuegeEin(teile, k, '', VORLAGEN[artVon(felder)] ?? []);
  return { text: schreibe({ felder, text: alsText(teile).replace(/^\n+|\n+$/g, '') }), k };
}
export function benenneAbschnitt(text, k, titel) {
  const { felder, text: inhalt } = lies(text), teile = teileAus(inhalt), name = titelAus(titel), t = teile.find((x) => x.k === k), neu = `teil:${LANG}/${name}`;
  if (!t || !name || teile.some((x) => x.k === neu) || VORLAGEN[artVon(felder)]?.some((v) => v.k === neu)) return text;
  t.oben = `### ${name}`;
  return schreibe({ felder, text: alsText(teile) });
}

// ---- Verbindungen: im Kopf der Datei als „verbindung1: art | pfad | ein paar Worte“ ----
export const BEZIEHUNG = { familie: 'Familie', dienst: 'Dienst', feind: 'Feindschaft', geheim: 'Geheim', handel: 'Handel', plot: 'Plot' };
/** Lore und Vergangenes „betrifft“ andere Einträge. Die Zeile steht immer bei der Lore, nie in der Akte der Person. */
export const THEMA = 'betrifft';
export const istThema = (art) => art === 'lore' || art === 'geschichte';
export const verbindungenAus = (felder) => Object.entries(felder).filter(([k]) => /^verbindung\d+$/.test(k)).map(([k, v]) => {
  const [art = '', ziel = '', ...worte] = v.split('|').map((x) => x.trim());
  return { k, art, ziel, worte: worte.join(' | ') };
});
export function verbinde(text, art, ziel, worte = '') {
  const { felder, text: inhalt } = lies(text), sauber = (x) => x.replace(/\s*\|\s*/g, ', ').trim();
  const nr = Math.max(0, ...verbindungenAus(felder).map((v) => Number(v.k.slice(10)))) + 1;
  felder[`verbindung${nr}`] = [sauber(art), ziel, ...(sauber(worte) ? [sauber(worte)] : [])].join(' | ');
  return schreibe({ felder, text: inhalt });
}
export function loese(text, k) {
  const { felder, text: inhalt } = lies(text);
  delete felder[k];
  return schreibe({ felder, text: inhalt });
}

/** Woher eine Figur kommt: ausdrücklich gewählt, sonst verrät es die Seitenangabe. Leer heißt, es ist nichts bekannt. */
export const HERKUNFT = ['Buch', 'Homebrew'];
export const herkunft = (felder) => (HERKUNFT.includes(felder.herkunft) ? felder.herkunft : /\bS\. ?\d/.test(felder.quelle ?? '') ? 'Buch' : '');

// ---- Zwei Fassungen zu einer: Wurden verschiedene Felder geändert, gelten beide Änderungen. ----
/** basis ist der letzte gemeinsame Stand. Liefert null, wenn dieselbe Stelle zweimal geändert wurde: Dann entscheidet Daniel. */
export function fuehreZusammen(basis, meine, andere) {
  if (meine === andere) return andere;
  const [b, m, a] = [basis, meine, andere].map(lies), art = artVon(a.felder);
  if (artVon(m.felder) !== art || artVon(b.felder) !== art) return null;
  const kopf = { ...a.felder };
  let naechste = Math.max(0, ...[b, m, a].flatMap((x) => verbindungenAus(x.felder)).map((v) => Number(v.k.slice(10))));
  for (const k of new Set([...Object.keys(b.felder), ...Object.keys(m.felder)])) {
    const [vb, vm, va] = [b.felder[k], m.felder[k], a.felder[k]];
    if (vm === vb || vm === va) continue;
    if (va === vb) { if (vm === undefined) delete kopf[k]; else kopf[k] = vm; continue; }
    if (vb === undefined && /^verbindung\d+$/.test(k)) { kopf[`verbindung${++naechste}`] = vm; continue; } // beide haben eine neue angelegt
    return null;
  }
  const fertig = (text) => schreibe({ felder: kopf, text });
  if (m.text === b.text || m.text === a.text) return fertig(a.text);
  if (a.text === b.text) return fertig(m.text);
  if (!VORLAGEN[art]) return null; // ohne Vorlage ist der Text ein einziges Feld
  const stuecke = (x) => new Map(teileAus(x.text).filter((t) => t.k !== 'leer').map((t) => [t.k, inhaltVon(t)]));
  const [tb, tm, ta] = [b, m, a].map(stuecke), soll = new Map(ta);
  let text = fertig(a.text);
  for (const k of new Set([...tb.keys(), ...tm.keys()])) {
    const [wb, wm, wa] = [tb.get(k) ?? '', tm.get(k) ?? '', ta.get(k) ?? ''];
    if (wm === wb || wm === wa) continue;
    if (wa !== wb || k === 'frei' || k.includes('#')) return null;
    text = setzeFeld(text, k, wm);
    soll.set(k, wm);
  }
  // Gegenprobe: Steht jetzt wirklich jedes Feld so da wie gedacht? Sonst lieber fragen.
  const ist = stuecke(lies(text));
  return [...new Set([...soll.keys(), ...ist.keys()])].every((k) => (soll.get(k) ?? '') === (ist.get(k) ?? '')) ? text : null;
}
