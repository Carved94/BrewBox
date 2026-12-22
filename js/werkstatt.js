// Die Werkstatt: links Orte und Sammlungen, in der Mitte die Akte mit Feldern, rechts die Zusammenhänge. Vorlage: vorlagen/werkstatt.png.
import { alle, hole, imKorb } from './speicher.js';
import { speichere, schreibeStelle, entscheide } from './abgleich.js';
import { ARTEN, INTERN, artVon, lies, schreibe, symbol, el, tausche } from './eintrag.js';
import { LOSE, ortVon, legeDazu, nimmLose, spaltenAus, abschnitteAus, karteInHand, neueHand, inKorb, neuerPfad, tischPlaymat } from './haende.js';
import { netz } from './netz.js';
import { weltenuhr, istUhr } from './uhr.js';
import { geschichte } from './geschichte.js';
import { chronik } from './chronik.js';
import { LANG, SORTEN, THEMEN, leitfragen } from './leitfragen.js';
import { fenster, kalenderPfad, zeitText } from './zeit.js';
import { legeAb, raeumeAb, setzeStelle } from './notablage.js';
import { fuerSpielerAnsicht, fuerSpieler } from './fuerspieler.js';
import { landkarte, pinsAus, setzePin } from './landkarte.js';
import { jetztVerbunden, umDasJetzt } from './jetzt.js';
import { felderVon, feldWert, setzeFeld, IMMER, GRUPPE, BEZIEHUNG, THEMA, VORLAGEN, istThema, neuerAbschnitt, benenneAbschnitt, verbindungenAus, verbinde, loese, HERKUNFT, herkunft } from './akte.js';
import { skriptfeld } from './skriptfeld.js';
import { alsElemente, schreibfeld } from './schreibfeld.js';
import { bildAdresse, verkleinere, legeBild } from './bilder.js';
import { tue, sage } from './zurueck.js';
import { schalteSchirm, zeigbar } from './zeigen.js';
import { zug } from './ziehen.js';
import { REGELLISTEN, regelakte } from './regelakte.js';
import { abdruck, druckansicht, gedruckt } from './druck.js';
import { liesStile } from './kartenstil.js';
import { review as reviewansicht } from './auftrag.js';
import { menue, menuezeile, spalten } from './menue.js';
import { stimmung, stimmungPfad } from './stimmung.js';
import { weltenAus, weltenfenster } from './welten.js';
import { karten } from './jetzt.js';
import { istRegelwerk } from './regeln.js';
import { ANREDEN } from './vorbereiten.js';
import { artband } from './legende.js';
import { ordnerPfad, sammlungen } from './sammlung.js';
import { nachUmbenennen } from './umbenennen.js';

const SAMMLUNGEN = [
  ['sc', 'Die Gruppe', ['sc']], ['person', 'Personen', ['person']], ['fraktion', 'Fraktionen', ['fraktion']], ['plot', 'Plots und Geheimnisse', ['plot']], ['lore', 'Lore', ['lore']],
  ['szene', 'Szenen und Skripte', ['szene', 'skript']], ['handout', 'Handouts', ['handout']], ['notiz', 'Notizen', ['notiz']], ['landkarte', 'Landkarten', ['landkarte']], ['ereignis', 'Ereignisse', ['ereignis']],
];
const REGELNAMEN = { encounter: 'Encounter', beute: 'Beute', ...Object.fromEntries(REGELLISTEN.map(([k, n]) => [k, n])) };
const ANLEGEN = ['person', 'sc', 'ort', 'fraktion', 'plot', 'lore', 'geschichte', 'szene', 'skript', 'handout', 'ereignis', 'protokoll', 'notiz', 'landkarte', 'encounter', 'statblock', 'gegenstand'];
const NEU = { sc: 'Neuer Spielercharakter', handout: 'Neues Handout', encounter: 'Neuer Encounter', statblock: 'Neuer Gegner', gegenstand: 'Neuer Gegenstand', lore: 'Neue Lore', geschichte: 'Neues aus der Vergangenheit', ereignis: 'Neues Ereignis', landkarte: 'Neue Landkarte', person: 'Neue Person', ort: 'Neuer Ort', fraktion: 'Neue Fraktion', plot: 'Neuer Plot', szene: 'Neue Szene', skript: 'Neues Skript', notiz: 'Neue Notiz' };
const MEHRZAHL = { sc: 'Spielercharaktere', handout: 'Handouts', lore: 'Lore', geschichte: 'Vergangenes', ereignis: 'Ereignisse', protokoll: 'Sessions', landkarte: 'Landkarten', person: 'Personen', ort: 'Orte', fraktion: 'Fraktionen', plot: 'Plots', szene: 'Szenen', skript: 'Skripte', notiz: 'Notizen', statblock: 'Gegner', schauplatz: 'Schauplätze', gegenstand: 'Gegenstände', loot: 'Loot-Tabellen', encounter: 'Encounter' };
const deutsch = (a, b) => a.localeCompare(b, 'de', { numeric: true });
const lager = (k, w) => { try { if (w === undefined) return localStorage.getItem(k); localStorage.setItem(k, w); } catch { /* ohne Speicher geht es auch */ } return null; };
const gross = (s) => s.charAt(0).toLocaleUpperCase('de') + s.slice(1);
const kuerze = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')} …` : s);
const ohneZeichen = (s) => s.replace(/\*\*|==|^#+ |^- /gm, '').replace(/\*([^*]+)\*/g, '$1').replace(/\s+/g, ' ').trim();

/** Baut die drei Spalten in `wurzel`. Suche, Weltwahl, „+ Neu“ und Eingang stehen oben in der Leiste. */
export function werkstatt(wurzel, { weltNeu = () => {} } = {}) {
  const $ = (s) => document.querySelector(s);
  const links = $('#welt'), mitte = $('#mitte'), rechts = $('#zusammen'), suche = $('#suche');
  let welten = new Map();      // alle Welten, auch weggelegte
  const zerlegt = new Map();   // Zwischenspeicher: Pfad -> zerlegter Eintrag
  let gewaehlt = lager('brewbox-welt'), welt = gewaehlt, e = null, hier = { was: '', wert: '' }, // hier: was gerade zu sehen ist
     da = new Map(), liste = [], regeln = [], kartenstile = []; // regeln: das Regelwerk, allen Welten gemeinsam
  let schreibt = null;         // das offene Schreibfeld: { pfad, k, basis, uhr, stand }
  let sichert = Promise.resolve(); // läuft, solange gespeichert wird
  const frisch = new Map();    // eben Gespeichertes, das die Ansicht noch nicht gelesen hat: pfad|feld -> { wert, fertig }
  let oeffneGleich = null;     // nach dem Zeichnen dieses Feld öffnen
  let neuerTeil = null;        // { pfad, k }: ein eben angelegter Abschnitt, öffnet sich, sobald die Ansicht ihn kennt
  let verbindet = null, aendert = false, stapelName = false; // was rechts gerade offen ist
  const filter = { herkunft: '', unterart: '', art: '', fraktion: '', ort: '', ab: '' };
  const zu = new Set(JSON.parse(lager('brewbox-zu') ?? '[]')), ganz = new Set();

  // ---- Wo bin ich? Steht in der Adresse, so gehen auch Zurück-Taste, Maustaste und Wischen. ----
  const ziel = () => { const [was, ...rest] = decodeURIComponent(location.hash.slice(1)).split('/'), wert = rest.join('/'); return was === 'sammlung' && wert === 'protokoll' ? { was: 'chronik', wert: '' } : { was, wert: was === 'sammlung' && wert === 'claude' ? 'review' : wert }; }; // „claude“ hieß die Seite bis zum 17.12.2026
  const tiefe = () => history.state?.tiefe ?? 0;
  let blende = false; // nach einem Sprung blendet die neue Seite kurz ein
  let chronikOben = 0, chronikWert = null; // wer aus einer Akte zurückkommt, liest weiter, wo er war
  async function gehe(was, wert, ersetze = false) {
    neuerTeil = null;
    await sichere();
    if (hier.was === 'chronik') chronikOben = mitte.scrollTop;
    const neu = `#${was}/${wert}`;
    if (decodeURIComponent(location.hash) !== neu) {
      if (ersetze) history.replaceState({ ...history.state }, '', neu);
      else history.pushState({ tiefe: tiefe() + 1, von: titelVon(hier) }, '', neu);
      verbindet = null; aendert = false; stapelName = false; ganz.clear(); dieSammlungen.verlasse();
      mitte.scrollTop = 0; rechts.scrollTop = 0; blende = true;
    }
    suche.value = '';
    klappeZu();
    await zeige();
  }
  const waehleWelt = (w) => { gewaehlt = welt = w; lager('brewbox-welt', w); };
  const oeffne = (pfad) => {
    const w = pfad.split('/')[0];
    if (w !== welt && !istRegelwerk(pfad)) waehleWelt(w);
    return gehe('akte', pfad);
  };
  const titelVon = (z) => (z.was === 'geschichte' ? 'Geschichte' : z.was === 'chronik' ? 'Chronik' : istUhr(z.was) ? 'Weltenuhr' : z.was === 'netz' ? (da.get(z.wert)?.art === 'netz' ? da.get(z.wert).name : 'Beziehungsnetz') : z.was === 'akte' || z.was === 'eigene' ? da.get(z.wert)?.name ?? 'Akte' : SAMMLUNGEN.find(([k]) => k === z.wert)?.[1] ?? REGELNAMEN[z.wert] ?? { netz: 'Beziehungsnetz', alle: 'Alle Einträge', jetzt: 'Passend zum Tisch', spieler: 'Für Spieler', druck: 'Drucken', review: 'Review', eingang: 'Eingang', korb: 'Papierkorb', zwei: 'Zwei Fassungen' }[z.wert] ?? 'Zurück');
  addEventListener('popstate', async () => { await sichere(); verbindet = null; aendert = false; stapelName = false; suche.value = ''; zeige(); });

  // ---- Bestand lesen ----
  async function lade() {
    // Erst lesen, wenn alles Getippte gespeichert ist. Sonst zeigt die Ansicht einen alten Stand, und wer darin weiterschreibt, hätte zwei Fassungen gegen sich selbst.
    let gelesen, roh, bis;
    do { bis = sichert; await bis.catch(() => {}); gelesen = [...frisch].filter(([, m]) => m.fertig); roh = await alle(); } while (bis !== sichert);
    welten = weltenAus(roh);
    const offene = [...welten.values()].filter((w) => !w.ruht);
    welt = gewaehlt;
    if (!welten.has(welt) || (welten.get(welt).ruht && offene.length)) welt = offene.sort((a, b) => b.zahl - a.zahl)[0]?.ordner ?? null;
    $('#weltwahl').replaceChildren(...offene.sort((a, b) => deutsch(a.titel, b.titel)).map((w) => el('option', { value: w.ordner }, w.titel)), el('option', { value: '+' }, 'Welten verwalten …'));
    $('#weltwahl').value = welt ?? '';
    for (const [k, m] of gelesen) if (frisch.get(k) === m) frisch.delete(k);
    const lege_ = (x) => {
      const alt = zerlegt.get(x.pfad);
      if (alt?.roh === x.text) { alt.konflikt = x.konflikt; return alt; }
      const { felder, text } = lies(x.text);
      const neu = { pfad: x.pfad, roh: x.text, konflikt: x.konflikt, felder, text, art: artVon(felder), name: felder.name || 'Ohne Namen', tot: imKorb(x.text), verbindungen: verbindungenAus(felder),
        rufe: [felder.name, ...(felder.alias ?? '').split(',')].map((n) => (n ?? '').trim()).filter((n) => n.length > 2) };
      neu.kurz = (neu.art === 'ort' && (felder.alias ?? '').split(',')[0].trim()) || neu.name;
      zerlegt.set(x.pfad, neu);
      return neu;
    };
    liste = roh.filter((x) => x.pfad.startsWith(`${welt}/`)).map(lege_);
    regeln = roh.filter((x) => istRegelwerk(x.pfad)).map(lege_);
    kartenstile = liesStile(roh.filter((x) => x.pfad.split('/')[1] === 'kartenstil')); // eigene Entwürfe gelten in allen Welten
    da = new Map([...liste, ...regeln].map((x) => [x.pfad, x]));
  }
  const beides = () => [...liste, ...regeln];
  const lebende = () => liste.filter((x) => !x.tot && !INTERN.has(x.art));
  const nachName = (a, b) => deutsch(a.felder.nummer ?? '', b.felder.nummer ?? '') || deutsch(a.name, b.name);
  const darfHinaus = (x) => x.art !== 'ereignis' || x.felder.wissen === 'bekannt'; // von verborgenen Ereignissen erfahren die Spieler nichts
  const unterorte = (pfad) => lebende().filter((x) => x.art === 'ort' && x.felder.ort === pfad && x.pfad !== pfad).sort(nachName);
  const imEingang = (x) => x.art === 'notiz' && !x.felder.ort && !x.felder.fraktion && !x.verbindungen.length && !x.felder.abgelegt;
  /** Ein Ort samt allem darunter. Ein Kreis in den Daten darf nicht hängen. */
  function bereich(pfad, gesehen = new Set()) {
    if (gesehen.has(pfad)) return gesehen;
    gesehen.add(pfad);
    for (const o of unterorte(pfad)) bereich(o.pfad, gesehen);
    return gesehen;
  }

  // ---- Zeichnen. Solange ein Finger oder die Maus unten ist, wartet es, sonst ginge der Tipp ins Leere. ----
  let namenNeu = false;
  const merkeZuletzt = (pfad) => { try { lager('brewbox-zuletzt', JSON.stringify([pfad, ...JSON.parse(lager('brewbox-zuletzt') ?? '[]').filter((p) => p !== pfad)].slice(0, 12))); } catch { /* egal */ } };
  let gedrueckt = false, wartend = false, laeuft = null;
  addEventListener('pointerdown', () => { gedrueckt = true; }, true);
  for (const was of ['pointerup', 'pointercancel']) addEventListener(was, () => setTimeout(() => { gedrueckt = false; if (wartend) zeige(); }, 0), true);
  // Ein Auswahlfeld schluckt in manchen Browsern das Loslassen der Maus. Ohne das hier bliebe die Seite bis zum nächsten Tipp stehen.
  for (const was of ['change', 'focusout']) addEventListener(was, (ev) => { if (ev.target.matches?.('select')) setTimeout(() => { gedrueckt = false; if (wartend) zeige(); }, 0); }, true);
  function zeige() {
    if (document.body.classList.contains('session')) return Promise.resolve();
    if (gedrueckt || zug.aktiv) { wartend = true; return Promise.resolve(); }
    wartend = false;
    laeuft = (laeuft ?? Promise.resolve()).then(zeichne);
    return laeuft;
  }
  async function zeichne() {
    await lade();
    let z = ziel();
    if (z.was === 'neu') { history.replaceState(history.state, '', `#akte/${z.wert}`); z = { was: 'akte', wert: z.wert }; namenNeu = true; }
    if (z.was === 'akte' && da.has(z.wert)) merkeZuletzt(z.wert);
    if (!z.was || (z.was === 'akte' && !da.has(z.wert) && !liste.length)) {
      const erster = lebende().filter((x) => x.art === 'ort' && !da.has(x.felder.ort)).sort((a, b) => bereich(b.pfad).size - bereich(a.pfad).size)[0];
      z = erster ? (eingebettet ? { was: 'akte', wert: erster.pfad } : { was: 'uhr', wert: '' }) : { was: 'sammlung', wert: 'alle' };
    }
    if (z.was === 'akte' && !da.has(z.wert) && !istRegelwerk(z.wert) && z.wert.split('/')[0] !== welt && await hole(z.wert)) {
      waehleWelt(z.wert.split('/')[0]); await lade();
    }
    hier = z;
    const sucht = suche.value.trim();
    e = !sucht && z.was === 'akte' ? da.get(z.wert) ?? null : null;
    const akte = !!e;
    wurzel.classList.toggle('ohne-rechts', !akte || e.tot || INTERN.has(e.art));
    $('#rechtsknopf').hidden = wurzel.classList.contains('ohne-rechts');
    const eingang = lebende().filter((x) => imEingang(x) && !x.felder.spaeter).length;
    $('#eingang').textContent = `Eingang (${eingang})`;
    $('#eingang').setAttribute('aria-current', String(!sucht && z.was === 'sammlung' && z.wert === 'eingang'));
    const fokus = document.activeElement?.dataset?.k;
    const lage = dieUhr.rechne(lebende(), da.get(kalenderPfad(welt))?.roh, welt);
    dieGeschichte.rechne(lebende(), lage, welt);
    zeitKurz = zeitText(lage.k, lage.k.tag, lage.k.stufe); stehtAn = lage.steht.length;
    zeigeLinks(sucht ? {} : z);
    if (!eingebettet) dieStimmung.wende();
    const imNetz = !sucht && (z.was === 'netz' || (z.was === 'sammlung' && z.wert === 'netz'));
    mitte.classList.toggle('voll', imNetz);
    if (imNetz) {
      mitte.dataset.art = '';
      if (!mitte.contains(dasNetz.wurzel)) mitte.replaceChildren(dasNetz.wurzel);
      standDerNamen = lebende().map((x) => x.rufe.join()).join('|');
      dasNetz.zeige(lebende(), { fest: plaetze(), netze: eigeneNetze(), ziel: z.was === 'netz' ? z.wert : null });
    } else if (!sucht && z.was === 'geschichte') {
      // Die Leiste bleibt stehen, nur der Kopf wird neu. So überstehen Zoom und halb Getipptes jeden Abgleich.
      mitte.dataset.art = '';
      const neuDa = !mitte.contains(dieGeschichte.wurzel);
      if (neuDa) { mitte.replaceChildren(uhrkopf, dieGeschichte.wurzel); mitte.scrollTop = 0; }
      uhrkopf.replaceChildren(...await dieUhr.zeige('geschichte', lebende()));
      dieGeschichte.zeichne();
    } else if (!sucht && z.was === 'chronik') {
      mitte.dataset.art = '';
      const neuDa = !mitte.contains(dieChronik.wurzel), neuHier = neuDa || chronikWert !== z.wert;
      chronikWert = z.wert;
      if (neuDa) mitte.replaceChildren(dieChronik.wurzel);
      dieChronik.zeige(z.wert, neuHier);
      if (neuDa && !z.wert) mitte.scrollTop = blende ? 0 : chronikOben;
    } else if (!sucht && z.was === 'sammlung' && z.wert === 'spieler') {
      mitte.dataset.art = '';
      if (!mitte.contains(spieler.wurzel)) { mitte.replaceChildren(spieler.wurzel); mitte.scrollTop = 0; }
      spieler.zeige(lebende().filter(darfHinaus).sort(nachName), welt);
    } else if (!sucht && z.was === 'sammlung' && (z.wert === 'druck' || z.wert === 'review')) {
      const was = z.wert === 'druck' ? druck : review;
      mitte.dataset.art = '';
      if (!mitte.contains(was.wurzel)) { mitte.replaceChildren(was.wurzel); mitte.scrollTop = 0; }
      if (z.wert === 'review') review.zeige(); else druck.zeige([...lebende().filter(darfHinaus), ...regeln.filter((x) => !x.tot)], liste.filter((h) => h.art === 'hand' && !h.tot && !h.felder.archiv).sort(nachName).map((h) => ({ pfad: h.pfad, name: h.name, karten: spaltenAus(h.roh).flat().filter((p) => da.has(p) && !da.get(p).tot) })), welt,
        liste.filter((m) => m.art === 'playmat' && !m.tot && !m.felder.archiv).sort(nachName).map((m) => ({ pfad: m.pfad, name: m.name, karten: [...new Set(abschnitteAus(m.roh).flatMap((a) => a.haende).filter((h) => da.has(h) && !da.get(h).tot).flatMap((h) => spaltenAus(da.get(h).roh).flat()).filter((p) => da.has(p) && !da.get(p).tot))] })).filter((m) => m.karten.length));
    } else if (!schreibt || schreibt.pfad !== e?.pfad) {
      const oben = mitte.scrollTop;
      mitte.dataset.art = e?.art ?? '';
      mitte.id = 'mitte';
      const inhalt = akte ? await zeigeAkte() : sucht ? zeigeTreffer(sucht) : istUhr(z.was) ? [z.was === 'uhr' && !eingebettet ? dieStimmung.kopf() : null, ...await dieUhr.zeige(z.was, lebende())].filter(Boolean) : z.was === 'eigene' ? dieSammlungen.seite(z.wert) : z.wert === 'eingang' ? zeigeEingang() : z.wert === 'jetzt' ? await zeigeJetzt() : z.wert in REGELNAMEN ? regelwerk.liste(z.wert) : zeigeSammlung(z.wert);
      // Im Eingang bleibt das Schreibfeld stehen, nur die Liste darunter wird neu. Sonst risse jeder Abgleich den Strich heraus.
      // Dasselbe gilt für den Namen eines neuen Pins auf der Karte.
      const tippt = document.activeElement, gleicheKarte = (mitte.contains(tippt) && tippt.closest('.titelfeld, .quellenfeld:has(input:focus), .chronikkopf:has(input:focus)')?.dataset.pfad === (e?.pfad ?? '')) || (akte && regelwerk.tippt(e.pfad)) || tippt?.closest?.('.neuerpin') && inhalt?.some((n) => n.contains(tippt)) || tippt?.matches?.('.fachname, .sammlungsname') && mitte.contains(tippt);
      if (inhalt && !gleicheKarte && (!schreibt || schreibt.pfad !== e?.pfad)) mitte.replaceChildren(...inhalt);
      mitte.scrollTop = oben;
    } else if (e.konflikt) zeigeKonflikt();
    if (blende) { blende = false; mitte.classList.remove('kommt-neu'); void mitte.offsetWidth; mitte.classList.add('kommt-neu'); }
    dieSammlungen.nachZeichnen(mitte);
    if (akte) await zeigeRechts(); else rechts.replaceChildren();
    if (fokus && document.activeElement === document.body) wurzel.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    if (namenNeu && akte) { namenNeu = false; $('#name')?.focus(); $('#name')?.select(); }
    if (oeffneGleich && akte) { const k = oeffneGleich; oeffneGleich = null; schreibe_(k); }
    if (akte && neuerTeil?.pfad === e.pfad && !schreibt && felderVon(e.roh).some((y) => y.k === neuerTeil.k)) { const { k } = neuerTeil; neuerTeil = null; schreibe_(k); }
  }

  // ---- Beziehungsnetz und Landkarte ----
  const erwaehnung = new Map(); // Plot -> wer im Text steht
  let standDerNamen = '';
  /** Wer und was im Text beim Namen genannt wird. */
  function wer(text) {
    const t = lebende().filter((y) => ['person', 'sc', 'ort', 'fraktion'].includes(y.art)).flatMap((y) => y.rufe.map((n) => [n, y])).concat(vornamen());
    return [...new Set(t.filter(([n]) => text.includes(n) && new RegExp(`(?<!\\p{L})${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?(?!\\p{L})`, 'u').test(text)).map(([, y]) => y))];
  }
  const mitgliederAus = (text) => [...new Set(text.split('\n').filter((z) => /^- [^|]+$/.test(z)).map((z) => z.slice(2).trim()))];
  const netzDatei = (name, pfade, plaetze_ = []) => schreibe({ felder: { art: 'netz', name }, text: [...new Set(pfade)].map((p) => `- ${p}`).concat(plaetze_).join('\n') });
  const eigeneNetze = () => liste.filter((x) => x.art === 'netz' && !x.tot && x.pfad !== platzPfad()).sort(nachName).map((x) => ({ pfad: x.pfad, name: x.name, mitglieder: mitgliederAus(x.text), plaetze: plaetze(x.text) }));
  const platzPfad = () => `${welt}/netz/plaetze.md`;
  /** Festgehaltene Plätze je Gruppierung: { fraktion: { pfad: [x, y] }, ort: … } */
  function plaetze(text = da.get(platzPfad())?.text ?? '') {
    const aus = {};
    for (const z of text.split('\n')) { const m = z.match(/^- (\w+) \| (.+?) \| (-?\d+) \| (-?\d+)$/); if (m) (aus[m[1]] ??= {})[m[2]] = [Number(m[3]), Number(m[4])]; }
    return aus;
  }
  const dasNetz = netz({
    oeffne: (p) => oeffne(p),
    tisch: (p) => tue([], () => legeDazu(p)),
    verbinde: (von, nach, art, worte) => tue([von], async () => speichere(von, verbinde((await hole(von)).text, art, nach, worte))),
    // Plätze stehen im eigenen Netz selbst, für die ganze Welt in einer Datei.
    plaetze: async (eigenes, gruppierung, pfad, ort) => {
      const p = eigenes ?? platzPfad(), alt = (await hole(p))?.text, zeilen = alt ? lies(alt).text.split('\n').filter((z) => z && !z.startsWith(`- ${gruppierung} | ${pfad} | `)) : [];
      if (ort) zeilen.push(`- ${gruppierung} | ${pfad} | ${ort.join(' | ')}`);
      await tue([p], () => speichere(p, schreibe({ felder: alt ? lies(alt).felder : { art: 'netz', name: 'Plätze im Netz' }, text: zeilen.join('\n') })));
    },
    erwaehnt: (x) => {
      const alt = erwaehnung.get(x.pfad);
      if (alt?.roh === x.roh && alt.stand === standDerNamen) return alt.pfade;
      const pfade = wer(x.text).filter((y) => y.pfad !== x.pfad && ['person', 'sc', 'fraktion'].includes(y.art)).map((y) => y.pfad);
      erwaehnung.set(x.pfad, { roh: x.roh, stand: standDerNamen, pfade });
      return pfade;
    },
    netzNeu: async (name, pfade) => { const p = neuerPfad(welt, 'netz', name); await speichere(p, netzDatei(name, pfade)); return p; },
    netzSetze: (p, neu) => tue([p], async () => { const { felder, text } = lies((await hole(p)).text); await speichere(p, netzDatei(neu.name ?? felder.name, neu.mitglieder ?? mitgliederAus(text), text.split('\n').filter((z) => /\| -?\d+ \| -?\d+$/.test(z)))); }),
    netzWeg: async (p) => { await tue([p], () => inKorb(p)); gehe('sammlung', 'netz'); },
    gehe: (p) => (p ? gehe('netz', p) : gehe('sammlung', 'netz')),
    // Womit ein eigenes Netz beginnen kann: ein Stapel für den Abend, ein Plot, ein Ort.
    quellen: () => {
      const gut = (x) => x && !x.tot && ['person', 'sc', 'fraktion', 'ort', 'plot'].includes(x.art), aus = (xs) => [...new Set(xs.filter(gut).map((x) => x.pfad))];
      return [...liste.filter((h) => h.art === 'hand' && !h.tot && !h.felder.archiv).sort(nachName).map((h) => { const k = spaltenAus(h.roh).flat().map((p) => da.get(p)).filter(Boolean); return { name: `Stapel: ${h.name}`, pfade: aus([...k, ...k.filter((x) => x.art === 'szene' || x.art === 'skript').flatMap((x) => wer(x.text))]) }; }),
        ...eigeneSammlungen().map((s) => ({ name: `Sammlung: ${s.name}`, pfade: aus(dieSammlungen.faecher(s.pfad).flatMap((y) => y.drin).map((p) => da.get(p))) })),
        ...lebende().filter((x) => x.art === 'plot').sort(nachName).map((x) => ({ name: `Plot: ${x.name}`, pfade: aus([x, ...wer(x.text), ...x.verbindungen.map((v) => da.get(v.ziel)), ...lebende().filter((y) => y.verbindungen.some((v) => v.ziel === x.pfad))]) })),
        ...lebende().filter((x) => x.art === 'ort').sort(nachName).map((x) => { const b = bereich(x.pfad); return { name: `Ort: ${x.kurz}`, pfade: aus(lebende().filter((y) => y.art === 'person' && b.has(y.felder.ort))) }; })].filter((q) => q.pfade.length);
    },
  });
  const dieUhr = weltenuhr({
    oeffne: (p) => oeffne(p), gehe: (was, wert) => gehe(was, wert), zeige: () => zeige(),
    lege: async (felder, plot = null) => { const p = await lege('ereignis', '', felder); if (plot) await speichere(p, verbinde((await hole(p)).text, 'plot', plot)); },
    neueKarte: () => lege('landkarte'), vergangen: (t) => dieGeschichte.amTag(t),
    planVon: (p) => lebende().find((y) => y.art === 'landkarte' && y.felder.ort === p)?.pfad ?? null,
    eingang: () => lebende().filter((x) => imEingang(x) && !x.felder.spaeter).length,
    zuletzt: () => { try { return JSON.parse(lager('brewbox-zuletzt') ?? '[]').map((p) => da.get(p)).find((x) => x && !x.tot && !INTERN.has(x.art)) ?? null; } catch { return null; } },
    abend: async () => { const p = await tischPlaymat(); return p?.pfad.startsWith(`${welt}/`) ? lies(p.text).felder.name : ''; },
    vorbereiten: () => $('[data-modus=session]').click(), nenne: () => nenner()(),
  });
  const uhrkopf = el('div', {}), dieGeschichte = geschichte({
    oeffne: (p) => oeffne(p), gehe: (was, wert) => gehe(was, wert), zeige: () => zeige(), da: (p) => da.get(p) ?? null,
    kalender: (t) => { dieUhr.zumTag(t); gehe('kalender', ''); },
    neu: async (felder, zu = []) => {
      const pfad = neuerPfad(welt, 'geschichte', felder.name);
      let t = schreibe({ felder: { art: 'geschichte', status: 'entwurf', ...felder }, text: '' });
      for (const p of zu) t = verbinde(t, THEMA, p);
      await tue([], () => speichere(pfad, t), () => [pfad]);
      return pfad;
    },
  });
  const dieChronik = chronik({ welt: () => welt, liste: () => lebende(), da: (p) => da.get(p) ?? null, oeffne: (p) => oeffne(p), gehe: (was, wert) => gehe(was, wert), zeige: () => zeige(), wer, vornamen, nenne: () => nenner()(),
    spieler: (p) => { spieler.waehle(p); gehe('sammlung', 'spieler'); } });
  const dieStimmung = stimmung(mitte, { welt: () => welt, name: () => welten.get(welt)?.titel ?? '', felder: () => { const x = da.get(stimmungPfad(welt)); return x && !x.tot ? x.felder : null; }, bilder: () => [...new Set(lebende().filter((x) => x.art !== 'landkarte').map((x) => x.felder.bild).filter(Boolean))], zeige: () => frischZeigen(), akte: () => (e && traegtBanner(e) ? e.felder : null) });
  const traegtBanner = (x) => !eingebettet && !!x.felder.bild && x.art !== 'landkarte' && !istRegelwerk(x.pfad) && !INTERN.has(x.art);
  const regelwerk = regelakte({ da: () => da, welt: () => welt, oeffne: (p) => oeffne(p), gehe: (was, wert) => gehe(was, wert), zeige: () => zeige() });
  let zeitKurz = '', stehtAn = 0;
  const eigeneSammlungen = () => liste.filter((x) => x.art === 'sammlung' && !x.tot && !x.felder.von).sort(nachName);
  const dieSammlungen = sammlungen({ welt: () => welt, da: (p) => da.get(p), eigene: eigeneSammlungen, alle: () => [...lebende(), ...regeln.filter((x) => !x.tot)], gehe: (was, wert) => gehe(was, wert), zeige: () => zeige(), treffer: (x) => treffer(x, hier.was === 'sammlung' && SAMMLUNGEN.find(([k]) => k === hier.wert)?.[2].length === 1 ? unterzeile(x).split(' · ').slice(1).join(' · ') : undefined), eingebaut: SAMMLUNGEN,
    anlegbar: ['notiz', 'plot', 'person', 'ort', 'fraktion', 'lore', 'szene'] });
  const interne = (art) => liste.filter((x) => x.art === art && !x.tot).map((x) => ({ pfad: x.pfad, roh: x.roh, name: x.name }));
  const review = reviewansicht({ oeffne: (p) => oeffne(p), gehe: () => gehe('sammlung', 'review'), name: () => welten.get(welt)?.titel ?? '', eingang: () => lebende().filter(imEingang).length, zumEingang: () => gehe('sammlung', 'eingang'), zeige: () => zeige(), welt: () => welt, alle: () => [...lebende(), ...regeln.filter((x) => !x.tot)], da: (p) => (da.get(p)?.tot ? null : da.get(p) ?? null), vorschlaege: () => interne('vorschlag'), freie: () => interne('auftrag') });
  // Ein Vermerk in der Akte, damit sie später sagen kann: seit dem Druck geändert. Das Regelwerk bleibt, wie es ist.
  const druck = druckansicht({ oeffne: (p) => oeffne(p), stile: () => kartenstile,
    lege: async (alt, felder) => { const p = alt ?? neuerPfad(welt, 'kartenstil', felder.name), neu = schreibe({ felder: { art: 'kartenstil', ...felder }, text: '' }); await tue(alt ? [p] : [], () => speichere(p, neu), () => (alt ? [] : [p])); await frischZeigen(); return p; },
    weg: async (p) => { await tue([p], () => inKorb(p)); await frischZeigen(); },
     merke: async (xs) => { for (const x of xs) if (!istRegelwerk(x.pfad)) await schreibeStelle(x.pfad, (t) => setzeFeld(t, 'kopf:gedruckt', `${new Date().toLocaleDateString('sv')} | ${abdruck(x)}`), (t) => t); } });
  const spieler = fuerSpielerAnsicht({ oeffne, nenne: (p, w) => setzeKopf(da.get(p), { spielername: w }) });
  const dieKarte = landkarte({
    oeffne: (p) => oeffne(p),
    pin: (k, zielPfad, ort) => { const p = e.pfad; return tue([p], async () => speichere(p, setzePin((await hole(p)).text, k, zielPfad, ort))); },
    // Ohne Eingabe: Orte, die hierher gehören und noch keinen Pin haben.
    suche: (s) => { const k = s.toLocaleLowerCase('de'), schon = new Set(pinsAus(e.felder).map((p) => p.ziel)); return lebende().filter((y) => y.pfad !== e.pfad && !schon.has(y.pfad) && (k ? y.art !== 'landkarte' && [y.name, ...y.rufe].some((n) => n.toLocaleLowerCase('de').includes(k)) : y.art === 'ort' && (!e.felder.ort || y.felder.ort === e.felder.ort))).sort((a, b) => Number(a.art !== 'ort') - Number(b.art !== 'ort') || nachName(a, b)); },
    lege: async (name, ort) => { const p = e.pfad, neu = neuerPfad(welt, 'ort', name); await tue([p], async () => { await speichere(neu, schreibe({ felder: { art: 'ort', name, status: 'entwurf', ...(e.felder.ort ? { ort: e.felder.ort } : {}) }, text: '' })); await speichere(p, setzePin((await hole(p)).text, null, neu, ort)); }); },
    planVon: (p) => lebende().find((y) => y.art === 'landkarte' && y.felder.ort === p)?.pfad ?? null,
  });

  // ---- Links: Orte und Sammlungen ----
  const dieSpalten = spalten(wurzel), dasMenue = menue(links, { tausche: () => dieSpalten.tausche() });
  function zeigeLinks(z) {
    const knoten = (o, stufe, weg) => {
      const kinder = unterorte(o.pfad).filter((k) => !weg.has(k.pfad)), offen = !zu.has(o.pfad);
      const hier = z.was === 'akte' && z.wert === o.pfad;
      return el('li', {}, el('div', { className: `ast${hier ? ' hier' : ''}` },
        kinder.length ? el('button', { className: 'falte', 'data-k': `falte:${o.pfad}`, 'aria-expanded': String(offen), 'aria-label': `${o.kurz} ${offen ? 'zuklappen' : 'aufklappen'}`, onclick: () => {
          offen ? zu.add(o.pfad) : zu.delete(o.pfad); lager('brewbox-zu', JSON.stringify([...zu])); zeige();
        } }, offen ? '▾' : '▸') : el('span', { className: 'falte' }),
        el('button', { className: 'ortname', 'data-k': `ort:${o.pfad}`, title: o.name, 'aria-current': String(hier), onclick: () => oeffne(o.pfad) }, o.kurz)),
      kinder.length && offen ? el('ul', {}, ...kinder.map((k) => knoten(k, stufe + 1, new Set([...weg, o.pfad])))) : null);
    };
    const alleOrte = lebende().filter((x) => x.art === 'ort'), wurzeln = alleOrte.filter((x) => !da.has(x.felder.ort) || da.get(x.felder.ort).tot || x.felder.ort === x.pfad).sort(nachName);
    const tote = beides().filter((x) => x.tot).length;
    const zeile = (k, name, bild, zahl, mehr = {}) => { const hier = z.was === 'sammlung' && z.wert === k; return { k, name, hier, leer: zahl === 0, knopf: menuezeile({ k: `sammlung:${k}`, name, bild: ARTEN[bild]?.bild ?? bild, zahl, hier, tu: () => gehe('sammlung', k), ...mehr }) }; };
    const eigen = (k, name, bild, zahl, hier, tu, klasse) => ({ k, name, hier, knopf: menuezeile({ k, name, bild: ARTEN[bild]?.bild ?? bild, zahl, hier, tu, klasse }) });
    const doppelt = beides().filter((x) => x.konflikt).length, warten = review.vorschlaege();
    dasMenue.zeige({
      oben: [menuezeile({ k: 'uhr', name: 'Weltenuhr', bild: 'uhr', zahl: zeitKurz, marke: stehtAn ? [stehtAn, 'steht an'] : null, hier: istUhr(z.was) && z.was !== 'geschichte', tu: () => gehe('uhr', ''), klasse: 'uhrknopf' }),
        zeile('review', 'Review', 'review', warten ? null : review.zahl(), { marke: warten ? [warten, 'Vorschläge warten'] : null }).knopf,
        doppelt ? zeile('zwei', 'Zwei Fassungen', 'zwei', doppelt).knopf : null].filter(Boolean),
      gruppen: [
        { k: 'orte', name: 'Orte', inhalt: [wurzeln.length ? el('ul', { className: 'baum' }, ...wurzeln.map((o) => knoten(o, 0, new Set()))) : el('p', { className: 'nichts' }, 'Noch kein Ort.')] },
        { k: 'sammlungen', name: 'Sammlungen', zeilen: [...SAMMLUNGEN.map(([k, name, arten]) => zeile(k, name, arten[0], lebende().filter((x) => arten.includes(x.art)).length)), zeile('encounter', 'Encounter', 'encounter', regelwerk.zahl('encounter')), zeile('beute', 'Beute', 'beute', regelwerk.beutezahl()), zeile('alle', 'Alle Einträge', 'alle', lebende().length, {})] },
        { k: 'eigene', name: 'Eigene Sammlungen', zeilen: [...eigeneSammlungen().map((s) => eigen(`eigene:${s.pfad}`, s.name, 'sammlung', dieSammlungen.anzahl(s.pfad), z.was === 'eigene' && z.wert === s.pfad, () => gehe('eigene', s.pfad))), eigen('sammlungneu', '+ Neue Sammlung', 'sammlung', null, false, () => dieSammlungen.neueSammlung())] },
        { k: 'ueberblick', name: 'Überblick', zeilen: [eigen('chronik', 'Chronik', 'protokoll', lebende().filter((x) => x.art === 'protokoll').length, z.was === 'chronik', () => gehe('chronik', '')),
          eigen('geschichte', 'Geschichte', 'geschichte', lebende().filter((x) => x.art === 'geschichte').length, z.was === 'geschichte', () => gehe('geschichte', '')),
          eigen('sammlung:netz', 'Beziehungsnetz', 'netz', null, (z.was === 'netz' && da.get(z.wert)?.art !== 'netz') || (z.was === 'sammlung' && z.wert === 'netz'), () => gehe('sammlung', 'netz')),
          ...eigeneNetze().map((n) => eigen(`netz:${n.pfad}`, n.name, 'netz', null, z.was === 'netz' && z.wert === n.pfad, () => gehe('netz', n.pfad), 'unter')), zeile('jetzt', 'Passend zum Tisch', 'jetzt')] },
        { k: 'ausgabe', name: 'Ausgeben', zeilen: [{ ...zeile('spieler', 'Für Spieler', 'spieler', lebende().filter((x) => darfHinaus(x) && fuerSpieler(x.roh)).length), leer: false }, zeile('druck', 'Drucken', 'druck')] },
        { k: 'regelwerk', name: 'Regelwerk', zeilen: REGELLISTEN.map(([k, name, art]) => zeile(k, name, art, regelwerk.zahl(art))) },
      ],
      unten: [tote ? zeile('korb', 'Papierkorb', 'korb', tote, { id: 'korb' }).knopf : null].filter(Boolean),
    });
  }

  // ---- Mitte: Listen ----
  const unterzeile = (x) => [ARTEN[x.art].name, regelwerk.kennt(x.art) && !x.tot ? regelwerk.unterzeile(x) : '', x.felder.rolle, x.art === 'lore' ? x.felder.unterart : x.art === 'geschichte' ? dieGeschichte.wann(x.pfad) : '', x.art === 'ort' ? da.get(x.felder.ort)?.kurz : x.art === 'person' ? da.get(x.felder.fraktion)?.name : '', x.art === 'plot' ? x.felder.ab : '', x.art === 'person' && herkunft(x.felder) === 'Homebrew' ? 'Homebrew' : '', x.art === 'ereignis' && x.felder.tag ? `Tag ${x.felder.tag}` : '', x.art === 'ereignis' ? { passiert: 'passiert', verhindert: 'ausgefallen' }[x.felder.stand] : '', x.konflikt && 'zwei Fassungen', x.tot && `gelöscht am ${x.felder.papierkorb.split('-').reverse().join('.')}`].filter(Boolean).join(' · ');
  const eingebettet = document.body.classList.contains('nur');
  const hingelegt = () => { if (eingebettet) window.parent.postMessage('brewbox-hingelegt', location.origin); }; // auf dem Tablet macht der Kasten dann Platz
  const treffer = (x, satz, hin = eingebettet) => (hin ? el('div', { className: 'mitknopf' }, trefferKnopf(x, satz), el('button', { className: 'hin', 'data-k': `hin:${x.pfad}`, title: 'Auf den Tisch', 'aria-label': `${x.name} auf den Tisch`, onclick: async () => { await tue([], () => legeDazu(x.pfad)); hingelegt(); } }, 'Hinlegen')) : trefferKnopf(x, satz));
  const trefferKnopf = (x, satz) => el('button', { className: 'treffer', 'data-art': x.art, 'data-pfad': x.pfad, 'data-k': `t:${x.pfad}`, onclick: () => oeffne(x.pfad) },
    symbol(x.art), el('span', {}, el('b', {}, x.name), el('small', {}, satz ?? unterzeile(x))));

  function zeigeTreffer(text) {
    const s = text.toLocaleLowerCase('de');
    const rang = (x) => { const namen = [x.name, ...x.rufe].map((n) => n.toLocaleLowerCase('de')); return namen.some((n) => n.startsWith(s)) ? 0 : namen.some((n) => n.split(/[\s·&-]+/).some((w) => w.startsWith(s))) ? 1 : namen.some((n) => n.includes(s)) ? 2 : 3; };
    const t = [...lebende(), ...regeln.filter((x) => !x.tot)].filter((x) => x.roh.toLocaleLowerCase('de').includes(s)).map((x) => [rang(x), x]).filter(([r, x]) => r < 3 || !istRegelwerk(x.pfad)) // im Regelwerk zählt nur der Name
      .sort((a, b) => a[0] - b[0] || deutsch(a[1].name, b[1].name));
    const im = t.filter(([r]) => r < 3).map(([, x]) => x), nur = t.filter(([r]) => r === 3).map(([, x]) => x);
    const stelle = (x) => { const roh = ohneZeichen(x.text), i = roh.toLocaleLowerCase('de').indexOf(s); return i < 0 ? unterzeile(x) : `${i > 30 ? '… ' : ''}${roh.slice(Math.max(0, i - 30), i + 60)} …`; };
    return [el('h1', { className: 'listentitel' }, t.length ? `${t.length} Treffer` : `Nichts zu „${text}“ gefunden`),
      el('div', { className: 'listen' }, ...im.map((x) => treffer(x, undefined, true))),
      nur.length ? el('h3', {}, 'Im Text erwähnt') : null, nur.length ? el('div', { className: 'listen' }, ...nur.map((x) => treffer(x, stelle(x), true))) : null,
      eingebettet ? el('button', { className: 'haupt sofort', onclick: async () => { const pfad = await lege('notiz', text); await tue([], () => legeDazu(pfad)); } }, `„${kuerze(text, 30)}“ als Karte auf den Tisch`) : null, el('h3', {}, `„${text}“ neu anlegen als`), el('div', { className: 'chips' }, ...ANLEGEN.map((a) => el('button', { 'data-art': a, onclick: () => lege(a, text) }, symbol(a), ARTEN[a].name)))].filter(Boolean);
  }

  function zeigeSammlung(k) {
    const [, name, arten] = SAMMLUNGEN.find(([x]) => x === k) ?? [k, titelVon({ was: 'sammlung', wert: k }), null];
    let hier = (k === 'zwei' ? beides().filter((x) => x.konflikt) : k === 'korb' ? beides().filter((x) => x.tot) : lebende().filter((x) => (k === 'eingang' ? imEingang(x) : !arten || arten.includes(x.art)))).sort((a, b) => deutsch(a.name, b.name));
    const von = (x, f) => (f === 'art' ? x.art : f === 'herkunft' ? herkunft(x.felder) || 'ohne Angabe' : x.felder[f]), gesamt = hier.length, werte = (f) => [...new Set(hier.map((x) => von(x, f)).filter(Boolean))];
    const name_ = (f, w) => (f === 'art' ? MEHRZAHL[w] ?? ARTEN[w].name : f === 'ab' || f === 'unterart' || f === 'herkunft' ? w : da.get(w)?.kurz ?? w);
    const reihe = { person: ['fraktion', 'ort', 'herkunft'], plot: ['ab'], alle: ['art'], szene: ['art', 'ort'], lore: ['unterart'] }[k] ?? [];
    const filterzeilen = reihe.map((f) => {
      const moeglich = werte(f).sort((a, b) => deutsch(name_(f, a), name_(f, b)));
      if (!moeglich.length || (moeglich.length === 1 && hier.every((x) => f === 'art' || f === 'herkunft' || x.felder[f]))) return null;
      const wahl = moeglich.includes(filter[f]) ? filter[f] : '';
      const zeile = el('div', { className: 'chips', role: 'group', 'aria-label': `Nach ${{ fraktion: 'Fraktion', ort: 'Ort', ab: 'Zeitpunkt', art: 'Art', unterart: 'Sorte', herkunft: 'Quelle' }[f]} filtern` }, el('span', {}, { fraktion: 'Fraktion', ort: 'Ort', ab: 'Stand', art: 'Art', unterart: 'Sorte', herkunft: 'Quelle' }[f]),
        ...moeglich.map((w) => el('button', { 'data-k': `f:${f}:${w}`, 'aria-pressed': String(w === wahl), onclick: () => { filter[f] = wahl === w ? '' : w; zeige(); } }, name_(f, w))));
      if (wahl) hier = hier.filter((x) => von(x, f) === wahl);
      return zeile;
    });
    const leer = { eingang: 'Der Eingang ist leer. Hier landen Notizen, die noch zu nichts gehören. Ordnest du eine zu, verschwindet sie von hier.', korb: 'Der Papierkorb ist leer.' }[k] ?? 'Noch nichts da. Leg oben mit „+ Neu“ los.';
    const geheimes = k === 'plot' || k === 'lore' ? lebende().filter((x) => istThema(x.art) === (k === 'lore')).flatMap((x) => geheimnisse(feldWert(x.roh, 'seite:Geheimnisse')).map((g) => ({ ...g, x }))).sort((a, b) => a.enthuellt - b.enthuellt || deutsch(a.x.name, b.x.name)) : [];
    return [el('h1', { className: 'listentitel' }, name, el('small', {}, hier.length === gesamt ? `${gesamt}` : `${hier.length} von ${gesamt}`)), k === 'lore' ? leitfaden(gesamt) : null, arten && gesamt ? dieSammlungen.leiste(ordnerPfad(welt, k), dieSammlungen.faecher(ordnerPfad(welt, k)), hier) : null, ...filterzeilen,
      hier.length || (arten && gesamt) ? el('div', { id: 'liste' }, ...(arten ? dieSammlungen.fachliste(ordnerPfad(welt, k), hier, hier.length !== gesamt) : [el('div', { className: 'listen' }, ...hier.map((x) => treffer(x)))])) : el('p', { className: 'nichts' }, leer),
      ...(geheimes.length ? geheimListe(k === 'lore' ? 'Häppchen' : 'Geheimnisse', geheimes) : [])].filter(Boolean);
  }

  // Die Liste wächst mit jeder Session. Deshalb lässt sie sich nach allem eingrenzen, was ein Geheimnis berührt.
  const geheimWahl = { akte: '', auch: false, wort: '', art: '', mehr: false, vermerke: false };
  function geheimListe(titel, alle) {
    const ziele = lebende().filter((x) => ['sc', 'person', 'ort', 'fraktion', 'plot', 'lore'].includes(x.art)), vor = vornamen();
    const namen = ziele.flatMap((y) => y.rufe.map((n) => [n, y])).concat(vor).map(([n, y]) => ({ n, y, m: null }));
    const genannt = (text) => namen.filter((t) => text.includes(t.n) && (t.m ??= new RegExp(`(?<!\\p{L})${t.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=s?(?!\\p{L}))`, 'u')).test(text)).map((t) => t.y.pfad);
    // Genau heißt: Es gehört dieser Akte, oder der Satz nennt sie. Alles über Ort, Fraktion oder Verbindung steht getrennt darunter.
    const mit = alle.map((g) => ({ ...g, genau: new Set([g.x.pfad, ...genannt(g.text)]), nah: new Set([g.x.felder.ort, g.x.felder.fraktion, ...g.x.verbindungen.map((v) => v.ziel)]) }));
    const wo = el('span', { className: 'platzhalter' }), mehr = el('span', { className: 'platzhalter' }), rest = el('div', {}); // das Suchfeld bleibt stehen, nur drumherum wird neu gezeichnet
    const gilt = (g) => geheimWahl.auch || !g.enthuellt;
    const zeile = (g) => treffer(g.x, `${g.enthuellt ? 'Enthüllt: ' : ''}${ohneZeichen(g.text)}`);
    function male() {
      const w = geheimWahl, wort = w.wort.trim().toLocaleLowerCase('de'), da_ = mit.filter(gilt), zahl = new Map();
      for (const g of da_) if (g.x.art !== 'ereignis') for (const p of g.genau) zahl.set(p, (zahl.get(p) ?? 0) + 1);
      const moeglich = ziele.filter((y) => zahl.has(y.pfad) || y.pfad === w.akte).sort(nachName), arten = [...new Set(da_.map((g) => g.x.art))];
      if (!moeglich.some((y) => y.pfad === w.akte)) w.akte = '';
      if (!arten.includes(w.art)) w.art = '';
      const passt = da_.filter((g) => (!w.art || g.x.art === w.art) && (!wort || `${g.text} ${g.x.name}`.toLocaleLowerCase('de').includes(wort)));
      const genau = passt.filter((g) => !w.akte || g.genau.has(w.akte)), nah = w.akte ? passt.filter((g) => !g.genau.has(w.akte) && g.nah.has(w.akte)) : [];
      const wahl = el('select', { 'data-k': 'geheimfilter', 'aria-label': 'Um wen oder was geht es?', onchange: () => { w.akte = wahl.value; w.mehr = false; male(); } }, el('option', { value: '' }, 'Egal, um wen es geht'),
        ...['sc', 'person', 'ort', 'fraktion', 'plot', 'lore'].map((art) => { const l = moeglich.filter((y) => y.art === art); return l.length ? el('optgroup', { label: MEHRZAHL[art] }, ...l.map((y) => el('option', { value: y.pfad }, `${y.kurz} (${zahl.get(y.pfad) ?? 0})`))) : null; }).filter(Boolean));
      wahl.value = w.akte;
      wo.replaceChildren(wahl); mehr.replaceChildren(el('button', { 'data-k': 'geheimauch', 'aria-pressed': String(w.auch), onclick: () => { w.auch = !w.auch; male(); } }, 'Auch enthüllte'));
      const kopf = [
        arten.length > 1 ? el('div', { className: 'chips', role: 'group', 'aria-label': 'Steht in' }, el('span', {}, 'Steht in'), ...arten.map((a) => el('button', { 'data-k': `geheimart:${a}`, 'aria-pressed': String(a === w.art), onclick: () => { w.art = w.art === a ? '' : a; male(); } }, MEHRZAHL[a] ?? ARTEN[a].name))) : null].filter(Boolean);
      // An gespielten Ereignissen steht oft nur, wer davon weiß. Das ist nützlich, aber kein Geheimnis und liegt darum in einem eigenen Fach.
      const vermerk = (g) => g.x.art === 'ereignis' && w.art !== 'ereignis', eigene = w.akte ? genau.filter((g) => g.x.pfad === w.akte) : [], andere = genau.filter((g) => !eigene.includes(g) && !vermerk(g)), vermerke = genau.filter((g) => !eigene.includes(g) && vermerk(g));
      const block = (name, gs) => (gs.length ? [name ? el('h3', {}, `${name} (${gs.length})`) : null, el('div', { className: 'listen breit' }, ...gs.map(zeile))] : []), wer_ = w.akte ? da.get(w.akte).kurz : '';
      const unten = [...block(`Steht bei ${wer_}`, eigene), ...block(w.akte ? `Nennt ${wer_}` : '', andere), eigene.length || andere.length ? null : el('p', { className: 'nichts' }, 'Dazu ist nichts offen.'),
        vermerke.length ? el('button', { className: 'leise zuklapp', 'data-k': 'geheimvermerke', 'aria-expanded': String(w.vermerke), onclick: () => { w.vermerke = !w.vermerke; male(); } }, `${w.vermerke ? '▾' : '▸'} An Ereignissen vermerkt (${vermerke.length})`) : null, vermerke.length && w.vermerke ? el('div', { className: 'listen breit' }, ...vermerke.map(zeile)) : null,
        nah.length ? el('button', { className: 'leise zuklapp', 'data-k': 'geheimnah', 'aria-expanded': String(w.mehr), onclick: () => { w.mehr = !w.mehr; male(); } }, `${w.mehr ? '▾' : '▸'} Nur über Ort, Fraktion oder Verbindung (${nah.length})`) : null, nah.length && w.mehr ? el('div', { className: 'listen breit' }, ...nah.map(zeile)) : null].filter(Boolean);
      rest.replaceChildren(...kopf, ...unten);
    }
    const feld = el('input', { type: 'search', value: geheimWahl.wort, placeholder: 'Wort im Geheimnis', 'aria-label': 'Geheimnisse nach einem Wort durchsuchen', autocomplete: 'off', 'data-k': 'geheimwort', oninput: () => { geheimWahl.wort = feld.value; male(); } });
    male();
    return [el('h1', { className: 'listentitel' }, titel, el('small', {}, `${alle.filter((g) => !g.enthuellt).length} offen`)), el('div', { className: 'geheimteil' }, el('div', { className: 'chips geheimfilter' }, wo, feld, mehr), rest)];
  }

  /** Der Leitfaden für die Lore einer Welt: je Sorte ihre Fragen, dazu was es schon gibt. */
  function leitfaden(gesamt) {
    const zahl = (n) => lebende().filter((x) => x.art === 'lore' && x.felder.unterart === n).length, offen = lager('brewbox-leitfaden') ?? (gesamt ? 'zu' : 'auf');
    const teil = (n, fragen, zusatz, knopf) => el('section', {}, el('h3', {}, n, el('small', {}, zusatz)), el('ul', {}, ...fragen.map((t) => el('li', {}, t))), knopf);
    return el('details', { className: 'leitfaden', open: offen === 'auf', ontoggle: (ev) => lager('brewbox-leitfaden', ev.target.open ? 'auf' : 'zu') }, el('summary', {}, 'Leitfaden: Wie fange ich an?'),
      el('p', { className: 'frage' }, 'Beantworte nur, was dich gerade reizt. Schreib zuerst auf, was die Gruppe beim nächsten Mal merken könnte, der Rest kommt von allein.'),
      el('div', { className: 'leitteile' }, ...Object.entries(SORTEN).map(([n, fragen]) => teil(n, fragen, zahl(n) ? `${zahl(n)} da` : 'noch nichts', el('button', { className: 'plus', 'data-k': `lorenneu:${n}`, onclick: () => lege('lore', '', { unterart: n }) }, '+ Eintrag'))),
        teil('Geschichte', ['Was ist die älteste Erinnerung, was die jüngste Wunde?', 'Welche Zeitalter unterscheiden die Leute?', 'Was wiederholt sich gerade?'], `${lebende().filter((x) => x.art === 'geschichte').length} auf der Zeitleiste`, el('button', { className: 'plus', 'data-k': 'zurleiste', onclick: () => gehe('geschichte', '') }, 'Zur Zeitleiste'))));
  }

  // ---- Mitte: Eingang, Notizen schnell ablegen und per Knopf einordnen ----
  let haengtAn = null; // { pfad, als }: zu dieser Notiz wird gerade die Akte gesucht
  const ersteZeile = (t) => ohneZeichen(t.trim().split('\n')[0]);
  const schnell = el('textarea', { id: 'schnell', rows: 2, placeholder: 'Notiz schreiben oder viele auf einmal einfügen. Enter legt sie ab.', 'aria-label': 'Neue Notiz' });
  const schnellKnopf = el('button', { className: 'haupt' });
  const bloecke = () => schnell.value.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  const schnellZeige = () => { const n = bloecke().length; schnellKnopf.textContent = n > 1 ? `Als ${n} Notizen ablegen` : 'Ablegen'; schnellKnopf.disabled = !n; };
  async function legeSchnell() {
    const alleB = bloecke();
    if (!alleB.length) return;
    schnell.value = ''; schnellZeige(); schnell.focus();
    for (const [i, t] of alleB.entries()) {
      const name = kuerze(ersteZeile(t), 60), pfad = neuerPfad(welt ?? 'welt', 'notiz', name);
      await speichere(pfad, schreibe({ felder: { art: 'notiz', name, status: 'entwurf', eingang: String(Date.now() + i) }, text: ohneZeichen(t) === name ? '' : t }));
    }
  }
  schnell.addEventListener('input', schnellZeige);
  schnell.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && bloecke().length < 2) { ev.preventDefault(); legeSchnell(); } });
  schnellKnopf.addEventListener('click', legeSchnell);
  schnellZeige();
  const setzeKopf = (x, neu) => tue([x.pfad], async () => { let t = (await hole(x.pfad)).text; for (const [k, w] of Object.entries(neu)) t = setzeFeld(t, `kopf:${k}`, w); await speichere(x.pfad, t); });
  /** Aus der Notiz wird eine Akte: Der Name bleibt, der Text wandert in „Auf einen Blick“. */
  const werde = (x, art) => tue([x.pfad], async () => {
    const { felder, text } = lies((await hole(x.pfad)).text);
    delete felder.eingang; delete felder.spaeter;
    felder.art = art;
    await speichere(x.pfad, text ? setzeFeld(schreibe({ felder, text: '' }), 'seite:Auf einen Blick', text) : schreibe({ felder, text: '' }));
  });
  const haengeAn = (x, ziel, als) => tue([x.pfad, ziel], async () => {
    const t = (await hole(ziel)).text, voll = x.text.trim() || x.name, k = als === 'geheim' ? 'seite:Geheimnisse' : lies(t).felder.art === 'notiz' ? 'ganz' : 'seite:Akte', alt = feldWert(t, k);
    const zusatz = als === 'geheim' ? voll.split('\n').map((z) => z.replace(/^- /, '').trim()).filter(Boolean).map((z) => `- ${z}`).join('\n') : voll;
    const vorher = als === 'geheim' && alt ? alt.split('\n').filter((z) => z.trim()).map((z) => (z.startsWith('- ') ? z : `- ${z}`)).join('\n') : alt;
    await speichere(ziel, setzeFeld(t, k, vorher ? `${vorher}${als === 'geheim' ? '\n' : '\n\n'}${zusatz}` : zusatz));
    await inKorb(x.pfad);
  });
  const einTitel = el('h1', { className: 'listentitel' }), einListe = el('div', { className: 'einliste' }), einKopf = el('div', { className: 'schnell' }, schnell, schnellKnopf);
  function zeigeEingang() {
    const steht = mitte.contains(einListe);
    if (steht && document.activeElement?.closest?.('.einsuche')) return null; // hier tippt gerade jemand
    const alleN = lebende().filter(imEingang).sort((a, b) => (a.felder.eingang ?? '').localeCompare(b.felder.eingang ?? '') || deutsch(a.name, b.name));
    const jetztN = alleN.filter((x) => !x.felder.spaeter), spaeter = alleN.filter((x) => x.felder.spaeter);
    const knopf = (x, text, tu, mehr = {}) => el('button', { 'data-k': `ein:${x.pfad}:${text}`, onclick: tu, ...mehr }, text);
    const karte = (x) => {
      const sucht = haengtAn?.pfad === x.pfad;
      return el('article', { className: 'einnotiz', 'data-pfad': x.pfad }, el('div', { className: 'eintext' }, el('button', { className: 'einname', onclick: () => oeffne(x.pfad) }, x.name), x.text.trim() ? el('div', { className: 'wert' }, ...alsElemente(kuerze(ersteZeile(x.text) === x.name ? x.text.trim().split('\n').slice(1).join('\n') : x.text, 420))) : null),
        el('div', { className: 'chips' }, ...['person', 'ort', 'fraktion', 'plot', 'lore', 'szene'].map((a) => el('button', { 'data-art': a, 'data-k': `ein:${x.pfad}:${a}`, onclick: () => werde(x, a) }, symbol(a), ARTEN[a].name)),
          knopf(x, 'Geheimnis von …', (ev) => sucheAkte(ev, x, 'geheim'), { 'aria-pressed': String(sucht && haengtAn.als === 'geheim') }),
          knopf(x, 'Gehört in …', (ev) => sucheAkte(ev, x, 'text'), { 'aria-pressed': String(sucht && haengtAn.als === 'text') }),
          knopf(x, 'Bleibt Notiz', () => setzeKopf(x, { abgelegt: 'ja', eingang: '', spaeter: '' })),
          knopf(x, x.felder.spaeter ? 'Doch jetzt' : 'Später', () => setzeKopf(x, { spaeter: x.felder.spaeter ? '' : 'ja' })),
          knopf(x, 'Weg', () => tue([x.pfad], () => inKorb(x.pfad)))),
        sucht ? aktensuche(x) : null);
    };
    einTitel.replaceChildren('Eingang', el('small', {}, `${jetztN.length} zum Einordnen`));
    einListe.replaceChildren(...[...jetztN.map(karte), jetztN.length ? null : el('p', { className: 'nichts' }, spaeter.length ? 'Alles eingeordnet, bis auf die Notizen unter „Später“.' : 'Alles eingeordnet. Hier landen Notizen, die noch zu nichts gehören.'),
      ...(spaeter.length ? [el('h3', {}, `Später (${spaeter.length})`), ...spaeter.map(karte)] : [])].filter(Boolean));
    return steht ? null : [einTitel, einKopf, einListe];
  }
  /** Sofort im Tipp öffnen und den Strich setzen, sonst bleibt am iPad die Tastatur zu. */
  function sucheAkte(ev, x, als) {
    const zu_ = haengtAn?.pfad === x.pfad && haengtAn.als === als, kasten = ev.currentTarget.closest('.einnotiz');
    mitte.querySelector('.einsuche')?.remove();
    mitte.querySelectorAll('.einnotiz [aria-pressed=true]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    haengtAn = zu_ ? null : { pfad: x.pfad, als };
    if (zu_) return;
    ev.currentTarget.setAttribute('aria-pressed', 'true');
    const s = aktensuche(x);
    kasten.append(s);
    s.querySelector('input').focus();
  }
  function aktensuche(x) {
    const ergebnis = el('div', { className: 'chips' }), feld = el('input', { placeholder: haengtAn.als === 'geheim' ? 'Wessen Geheimnis? Name tippen' : 'In welche Akte? Name tippen', 'aria-label': 'Akte suchen', autocomplete: 'off' });
    const vor = vornamen(), nimm = (y) => { const { als } = haengtAn; haengtAn = null; feld.blur(); haengeAn(x, y.pfad, als); };
    const male = () => {
      const s = feld.value.trim().toLocaleLowerCase('de'), moeglich = lebende().filter((y) => y.pfad !== x.pfad && y.art !== 'skript' && ARTEN[y.art].familie !== 'regel' && !imEingang(y));
      // Ohne Eingabe: wer im Text der Notiz vorkommt.
      const t = s ? moeglich.filter((y) => [y.name, ...y.rufe].some((n) => n.toLocaleLowerCase('de').includes(s))) : moeglich.filter((y) => [...y.rufe, ...vor.filter(([, z]) => z === y).map(([n]) => n)].some((n) => `${x.name} ${x.text}`.includes(n)));
      ergebnis.replaceChildren(...t.sort((a, b) => Number(!a.name.toLocaleLowerCase('de').startsWith(s)) - Number(!b.name.toLocaleLowerCase('de').startsWith(s)) || deutsch(a.name, b.name)).slice(0, 8).map((y) => el('button', { 'data-art': y.art, onclick: () => nimm(y) }, symbol(y.art), y.name)));
    };
    feld.addEventListener('input', male);
    feld.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') ergebnis.querySelector('button')?.click(); if (ev.key === 'Escape') { haengtAn = null; feld.blur(); zeige(); } });
    male();
    return el('div', { className: 'einsuche' }, feld, ergebnis);
  }
  async function zeigeJetzt() {
    const { nah, zuletzt } = await jetztVerbunden(lebende(), welt), um = await umDasJetzt(lebende());
    // Was die Gruppe hier über die Welt entdecken kann: offene Häppchen, die mit den Karten oder ihrem Ort zu tun haben.
    const stuecke = um.filter((x) => istThema(x.art)).flatMap((x) => geheimnisse(feldWert(x.roh, 'seite:Geheimnisse')).filter((g) => !g.enthuellt).map((g) => ({ x, g })));
    const liegt = [...await karten()], kampf = regelwerk.kaempfer(liegt);
    return [el('h1', { className: 'listentitel' }, 'Passend zum Tisch'), kampf.length && !liegt.some((p) => da.get(p)?.art === 'encounter') ? el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': 'kampfausjetzt', title: kampf.map((p) => da.get(p).name).join(', '), onclick: () => regelwerk.kampfAus(liegt) }, `Kampf starten (${kampf.length})`)) : null, ...dieUhr.alsNaechstes(lebende()), stuecke.length ? el('h3', {}, 'Lore, die hier passt') : null, stuecke.length ? el('ul', { className: 'geheim lorejetzt' }, ...stuecke.slice(0, 8).map(({ x, g }) => el('li', {}, el('div', {}, ...alsElemente(g.text), el('button', { className: 'leise', 'data-k': `lj:${x.pfad}`, onclick: () => oeffne(x.pfad) }, x.name)), el('button', { className: 'zustand', 'aria-pressed': 'false', title: 'Antippen, sobald die Spieler es wissen', onclick: () => enthuelle(x.pfad, g.text) }, 'offen')))) : null, el('p', { className: 'frage' }, nah.length ? 'Hängt mit den Karten zusammen, die gerade auf dem Tisch liegen.' : 'Auf dem Tisch liegt nichts, womit etwas verbunden ist.'),
      el('div', { className: 'listen' }, ...nah.map((x) => treffer(x, undefined, true))), zuletzt.length ? el('h3', {}, 'Zuletzt geöffnet') : null, el('div', { className: 'listen' }, ...zuletzt.map((x) => treffer(x, undefined, true)))].filter(Boolean);
  }

  const enthuelle = (pfad, satz) => tue([pfad], () => schreibeStelle(pfad, (t) => setzeFeld(t, 'seite:Geheimnisse', geheimnisse(feldWert(t, 'seite:Geheimnisse')).map((g) => `- ${g.enthuellt || g.text === satz ? '**Enthüllt:** ' : ''}${g.text}`).join('\n')), (t) => t));

  // ---- Mitte: die Akte ----
  const verweis = (x, text) => el('a', { className: 'verweis', href: `#akte/${x.pfad}`, title: `${ARTEN[x.art].name}: ${x.name}`, draggable: false, onclick: (ev) => {
    ev.stopPropagation();
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; // in neuem Fenster öffnen darf der Browser
    ev.preventDefault();
    oeffne(x.pfad);
  } }, text);
  /** Vornamen, die nur eine Person trägt. Anreden zählen nicht. */
  function vornamen() {
    const zahl = new Map();
    for (const x of lebende()) {
      const m = (x.art === 'person' || x.art === 'sc') && x.name.match(/^(\p{Lu}[\p{L}-]{2,}) \p{L}/u);
      if (m && !ANREDEN.has(m[1]) && !/^(Der|Die|Das|Ein|Eine|Alte|Alter|Junge|Junger|Verschwundene)$/.test(m[1])) zahl.set(m[1], [...(zahl.get(m[1]) ?? []), x]);
    }
    return [...zahl].filter(([, xs]) => xs.length === 1).map(([n, [x]]) => [n, x]);
  }
  /** Macht Namen im Text zu Knöpfen, jeden Namen je Feld nur einmal. */
  function nenner() {
    const rang = { sc: 0, person: 0, ort: 1, fraktion: 2, plot: 3, lore: 4, geschichte: 5 }, ruf = new Map();
    for (const x of lebende().filter((y) => y.art in rang && y.pfad !== e?.pfad).sort((a, b) => rang[a.art] - rang[b.art])) for (const n of x.rufe) if (!ruf.has(n)) ruf.set(n, x);
    for (const [n, x] of vornamen()) if (!ruf.has(n) || !['person', 'sc'].includes(ruf.get(n).art)) ruf.set(n, x);
    for (const [n, x] of vornamen()) if (x === e) ruf.delete(n);
    for (const n of e?.rufe ?? []) ruf.delete(n);
    if (!ruf.size) return () => (t) => [t];
    const muster = new RegExp(`(?<!\\p{L})(${[...ruf.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=s?(?!\\p{L}))`, 'gu');
    return () => {
      const schon = new Set();
      return (text) => {
        const aus = [];
        let ab = 0;
        for (const m of text.matchAll(muster)) {
          const x = ruf.get(m[1]);
          if (schon.has(x)) continue;
          schon.add(x);
          aus.push(text.slice(ab, m.index), verweis(x, m[1]));
          ab = m.index + m[1].length;
        }
        return [...aus, text.slice(ab)].filter((t) => t !== '');
      };
    };
  }
  /** Ein Geheimnis ist ein Absatz oder Listenpunkt. „Enthüllt:“ davor heißt, die Spieler wissen es. */
  const geheimnisse = (text) => text.split('\n').map((z) => z.replace(/^- /, '').trim()).filter(Boolean).map((z) => { const m = z.match(/^\*\*Enthüllt:\*\* ?(.*)$/); return { text: m ? m[1] : z, enthuellt: !!m }; });

  let umbenennung = null; // { pfad, x, alt, vorname }, solange das Namensfeld offen ist
  async function zeigeAkte() {
    const x = e, nenne = nenner(), f = x.felder;
    const zurueck = tiefe() ? el('button', { className: 'zurueck', 'data-k': 'zurueck', onclick: () => history.back() }, `‹ ${kuerze(history.state.von ?? 'Zurück', 40)}`) : null;
    const name = el('input', { id: 'name', value: f.name ?? '', autocomplete: 'off', disabled: x.tot, 'aria-label': 'Name', placeholder: 'Name', 'data-k': 'name' });
    let basisName = f.name ?? '';
    name.addEventListener('focus', () => {
      basisName = name.value; betritt(x.pfad, 'kopf:name', basisName);
      // Zeichnet die Akte beim Tippen neu, bleibt der Name von vorher stehen.
      if (umbenennung?.pfad !== x.pfad) umbenennung = { pfad: x.pfad, x, alt: name.value.trim(), vorname: vornamen().find(([, y]) => y.pfad === x.pfad)?.[0] };
    });
    name.addEventListener('input', () => { betritt(x.pfad, 'kopf:name', basisName); tippt(name.value); basisName = name.value; });
    name.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === 'Escape') name.blur(); });
    name.addEventListener('blur', async () => {
      await verlassen();
      const u = umbenennung;
      if (u?.pfad !== x.pfad || (document.activeElement?.id === 'name' && e?.pfad === x.pfad)) return;
      umbenennung = null;
      await nachUmbenennen({ ...u, alle: lebende(), zeige });
    });
    const sprung = (pfad) => (da.has(pfad) ? verweis(da.get(pfad), da.get(pfad).kurz) : null);
    const ort = sprung(f.ort), teile = [
      el('span', {}, ARTEN[x.art].name, ...(ort ? [' in ', ort] : [])), sprung(f.fraktion), f.nummer, f.ab, x.art === 'lore' && f.unterart, x.art === 'person' && herkunft(f), f.status && gross(f.status), f.zustand && el('b', {}, f.zustand)].filter(Boolean);
    const kopf = el('div', { className: 'aktenkopf', 'data-art': x.art }, el('span', { id: 'art', 'data-art': x.art, hidden: true }, symbol(x.art)), artband(x.art), el('div', {}, name, el('p', { className: 'unterzeile' }, ...teile.flatMap((t, i) => (i ? [' · ', t] : [t])))));
    const konflikt = el('div', { id: 'konflikt', hidden: true });
    if (INTERN.has(x.art) && x.konflikt) fuelleKonflikt(konflikt, x);
    if (INTERN.has(x.art)) return [zurueck, kopf, konflikt, el('p', { className: 'nichts' }, 'Hände und Playmats bearbeitest du unter „Session vorbereiten“.'), fuss(x)].filter(Boolean);

    if (x.art === 'landkarte' && x.felder.bild && !x.tot) {
      dieKarte.zeige(x, da, await bildAdresse(x.felder.bild));
      const [f0] = felderVon(x.roh);
      if (x.konflikt) fuelleKonflikt(konflikt, x);
      return [zurueck, kopf, konflikt, karteVon(x), dieKarte.wurzel, el('div', { className: 'chips' }, el('button', { 'data-k': 'bildneu', onclick: waehleBild }, 'Kartenbild tauschen')), bildMeldung?.pfad === x.pfad ? el('p', { className: 'bildmeldung', role: 'status' }, bildMeldung.text) : null, el('section', { className: 'aktenteil', 'data-gruppe': 'Text' }, feld_(f0, nenne())), fuss(x)].filter(Boolean);
    }
    if (regelwerk.kennt(x.art)) { if (x.konflikt) fuelleKonflikt(konflikt, x); return [zurueck, kopf, konflikt, x.tot ? null : x.art === 'statblock' || x.art === 'gegenstand' ? await zeigeBild(x) : null, ...regelwerk.seite(x), fuss(x)].filter(Boolean); }
    const gruppen = new Map();
    for (const feld of felderVon(x.roh)) gruppen.set(feld.gruppe, [...(gruppen.get(feld.gruppe) ?? []), feld]);
    if (VORLAGEN[x.art] && !gruppen.has(LANG) && !x.tot) gruppen.set(LANG, []);
    const inChronik = x.tot || x.art === 'protokoll' ? null : dieChronik.block(x);
    const zeigeGruppe = (titel, felder) => {
      if (x.art === 'protokoll' && titel === 'Ereignisse') return dieChronik.inhalt(x);
      if (inChronik && titel === GRUPPE.CHRONIK && !felder.some((y) => y.wert)) return null; // steht schon da, nur nicht zweimal
      if (titel === LANG) return zeigeLang(x, felder, nenne);
      let abschrift = '';
      if (inChronik && titel === GRUPPE.CHRONIK) felder = felder.map((y) => { if (y.k !== 'seite:Chronik') return y; const t = dieChronik.abschriften(y.wert); abschrift = t.doppelt; return { ...y, wert: t.rest }; });
      const voll = felder.filter((y) => y.wert), leer = felder.filter((y) => !y.wert), haupt = felder.find((y) => !y.name && !y.eigen) ?? felder[0];
      if (x.tot && !voll.length) return null;
      // Was wörtlich schon in einer Session steht, drängt sich nicht ein zweites Mal auf. Gelöscht wird nichts.
      const nochmal = abschrift ? el('details', { className: 'abschrift' }, el('summary', {}, `Abschrift aus der Chronik (${abschrift.split('\n').length})`), ...alsElemente(abschrift)) : null;
      if (nochmal && !voll.length) return el('section', { className: 'aktenteil', 'data-gruppe': titel }, nochmal);
      const anbieten = leer.filter((y) => y.name && !y.fehlt && !x.tot);
      if (!voll.length && !felder.some((y) => y.auswahl && y.fehlt) && (!IMMER.has(titel) || felder.every((y) => y.still)) && titel !== 'Text') {
        return anbieten.length || haupt ? el('section', { className: 'aktenteil leise-teil', 'data-gruppe': titel }, el('h3', {}, titel), el('div', { className: 'chips' }, ...[haupt, ...anbieten.filter((y) => y !== haupt)].map(plus))) : null;
      }
      return el('section', { className: `aktenteil${titel === GRUPPE.SPIELER ? ' freigabe' : ''}`, 'data-gruppe': titel },
        titel === 'Text' ? null : el('h3', {}, titel === GRUPPE.SPIELER ? 'Für Spieler freigegeben' : titel),
        ...felder.filter((y) => y.wert || (y.auswahl && (y.fehlt || wahlAuf === `${x.pfad}|${y.k}`)) || (y === haupt && !voll.length) || (y.schlicht)).map((y) => feld_(y, nenne())),
        titel === GRUPPE.SPIELER && voll.length && !x.tot ? el('div', { className: 'chips' }, el('button', { 'data-k': 'weitergeben', onclick: () => { spieler.waehle(x.pfad); gehe('sammlung', 'spieler'); } }, 'An die Spieler geben')) : null,
        anbieten.length && voll.length ? el('div', { className: 'chips' }, ...anbieten.map(plus)) : null, nochmal);
    };
    const plus = (y) => el('button', { className: 'plus', 'data-k': `plus:${y.k}`, title: y.frage ?? '', onclick: () => schreibe_(y.k) }, `+ ${y.name ?? (y.fehltName || 'Text')}`);
    const bauten = new Map([...gruppen].map(([t, fs]) => [t, zeigeGruppe(t, fs)]));
    const neben = [GRUPPE.HAPPEN, GRUPPE.GEHEIM, GRUPPE.HINTER, GRUPPE.CHRONIK, GRUPPE.SPIELER];
    // Als Banner steht das Bild oben. Nur Personen behalten es auch in der Akte, vom Gesicht bleibt im Streifen sonst zu wenig.
    const alsBanner = dieStimmung.mitBanner() && traegtBanner(x), bild = alsBanner && x.art !== 'person' ? null : await zeigeBild(x);
    const banner = alsBanner ? dieStimmung.aktenbanner(x, { gross: async () => { const a = await bildAdresse(x.felder.bild); if (a) zeigeGross(a, x.name); }, ausschnitt: (a) => setzeAusschnitt(x.pfad, a),
      mehr: x.art === 'person' ? [] : [el('button', { 'data-k': 'bildneu', onclick: waehleBild }, 'Tauschen'), el('button', { 'data-k': 'bildweg', onclick: () => setzeBild(x.pfad, '') }, 'Entfernen')] }) : null;
    const haupt = [...bauten].filter(([t]) => !neben.includes(t)).map(([, b]) => b);
    return [banner, bildMeldung?.pfad === x.pfad && alsBanner && !bild ? el('p', { className: 'bildmeldung', role: 'status' }, bildMeldung.text) : null, zurueck, kopf, konflikt, el('div', { className: 'bogenfelder' },
      el('div', { className: 'aktenspalte' }, x.art === 'ort' && !x.tot ? ortskarte(x) : x.art === 'landkarte' && !x.tot ? karteVon(x) : null, x.art === 'ereignis' && !x.tot ? dieUhr.zeitblock(x) : null, x.art === 'geschichte' && !x.tot ? dieGeschichte.zeitblock(x) : null, x.art === 'protokoll' && !x.tot ? dieChronik.kopf(x) : null, bild, ...haupt, x.art === 'person' && !x.tot ? regelwerk.werteblock(x) : null, !x.tot && ['plot', 'fraktion'].includes(x.art) ? dieUhr.uhrblock(x) : null, !x.tot && ['ort', 'person', 'fraktion', 'plot', 'lore'].includes(x.art) ? dieGeschichte.block(x) : null, inChronik),
      neben.some((t) => bauten.get(t)) || x.art === 'ort' ? el('div', { className: 'aktenspalte' }, x.art === 'ort' && !x.tot ? zeigeSzenen(x) : null, x.art === 'ort' ? zeigeDarin(x) : null, ...neben.map((t) => bauten.get(t))) : null),
    fuss(x)].filter(Boolean).map((n) => { if (n === konflikt && x.konflikt) fuelleKonflikt(n, x); return n; });
  }

  // ---- Jeder Ort kann seine eigene Landkarte haben ----
  const ortskarte = (x) => {
    const karten = lebende().filter((y) => y.art === 'landkarte' && y.felder.ort === x.pfad).sort(nachName);
    return el('div', { className: 'chips ortskarten', role: 'group', 'aria-label': 'Karte dieses Orts' }, ...karten.map((y) => el('button', { 'data-k': `ortskarte:${y.pfad}`, onclick: () => oeffne(y.pfad) }, symbol('landkarte'), y.name)),
      karten.length ? null : el('button', { className: 'plus', 'data-k': 'ortskarte:neu', onclick: () => lege('landkarte', `Karte: ${x.kurz}`, { ort: x.pfad }) }, '+ Karte dieses Orts'));
  };
  const karteVon = (x) => el('label', { className: 'variantenzeile kartevon' }, 'Karte von', el('select', { 'data-k': 'kartevon', onchange: async (ev) => { await setzeKopf(x, { ort: ev.target.value }); await zeige(); } },
    el('option', { value: '' }, 'der ganzen Welt'), ...lebende().filter((y) => y.art === 'ort').sort(nachName).map((y) => el('option', { value: y.pfad, selected: y.pfad === x.felder.ort }, y.kurz))));

  // ---- Ausführlich: lange Texte mit Leitfragen und eigenen Abschnitten ----
  const zeigeLang = (x, felder, nenne) => {
    const da_ = felder.filter((y) => y.wert || y.eigen), leer = felder.filter((y) => !y.wert && !y.eigen);
    if (x.tot && !da_.length) return null;
    return el('section', { className: 'aktenteil lang', 'data-gruppe': LANG }, el('h3', {}, LANG, THEMEN[x.art] && !x.tot ? el('button', { className: 'leise', 'data-k': 'leitfragen', onclick: () => zeigeLeitfragen(x) }, 'Leitfragen') : null),
      ...da_.map((y) => feld_(y, nenne())),
      x.tot ? null : el('div', { className: 'chips' }, ...leer.map((y) => el('button', { className: 'plus', 'data-k': `plus:${y.k}`, title: y.frage, onclick: () => schreibe_(y.k) }, `+ ${y.name}`)), el('button', { className: 'plus eigen', 'data-k': 'abschnittneu', onclick: (ev) => titelfeld(ev.currentTarget, '', (t) => legeAbschnitt(x.pfad, t)) }, '+ Eigener Abschnitt')));
  };
  /** Ein kleines Feld anstelle des Knopfs. Es öffnet sich sofort im Tipp, sonst bleibt am iPad die Tastatur zu. */
  function titelfeld(statt, wert, tu, platz = 'Titel, z. B. Der Brunnen', name = 'Titel des Abschnitts') {
    let fertig = false;
    const feld = el('input', { value: wert, placeholder: platz, 'aria-label': name, autocomplete: 'off' });
    const ab = async (gilt) => { if (fertig) return; fertig = true; const t = feld.value.trim(); form.replaceWith(statt); if (gilt && t && t !== wert) await tu(t); else zeige(); };
    const form = el('form', { className: 'titelfeld', 'data-pfad': e.pfad, onsubmit: (ev) => { ev.preventDefault(); ab(true); } }, feld, el('button', { className: 'haupt', onmousedown: (ev) => ev.preventDefault() }, 'Gut'));
    feld.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); ab(false); } });
    form.addEventListener('focusout', (ev) => { if (!form.contains(ev.relatedTarget)) ab(true); });
    statt.replaceWith(form);
    feld.focus(); feld.select();
  }
  async function legeAbschnitt(pfad, titel) {
    await sichere();
    let k = null;
    await tue([pfad], async () => { const n = neuerAbschnitt((await hole(pfad)).text, titel); k = n.k; await speichere(pfad, n.text); });
    neuerTeil = k ? { pfad, k } : null;
    await zeige();
  }
  function zeigeLeitfragen(x) {
    const teile = felderVon(x.roh).filter((y) => leitfragen(x.art, x.felder, y.k).length);
    const { zu } = fenster(`Leitfragen: ${ARTEN[x.art].name}`, el('div', { className: 'zeitinhalt leitfenster' }, el('p', { className: 'frage' }, 'Zum Anstoßen, nicht zum Abarbeiten. Ein guter Satz je Feld genügt.'),
      ...teile.map((y) => el('section', {}, el('h3', {}, y.name || y.gruppe, el('button', { className: 'plus', 'data-k': `lf:${y.k}`, onclick: () => { zu(); schreibe_(y.k); } }, y.wert ? 'Weiterschreiben' : 'Schreiben')), el('ul', {}, ...leitfragen(x.art, x.felder, y.k).map((t) => el('li', {}, t)))))));
  }

  // ---- Bild ----
  const bildwahl = el('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Bilddatei', onchange: () => { const [d] = bildwahl.files; bildwahl.value = ''; if (d) nimmBild(d); } });
  document.body.append(bildwahl);
  let bildZiel = null, bildMeldung = null; // für welchen Eintrag gerade gewählt wird; Meldung: { pfad, text }
  const waehleBild = () => { bildZiel = e.pfad; bildwahl.click(); };
  const setzeBild = (pfad, wert) => tue([pfad], () => schreibeStelle(pfad, (t) => setzeFeld(setzeFeld(t, 'kopf:bild', wert), 'kopf:ausschnitt', ''), (t) => t)); // ein neues Bild braucht einen neuen Bereich
  const setzeAusschnitt = async (pfad, wert) => { await tue([pfad], () => schreibeStelle(pfad, (t) => setzeFeld(t, 'kopf:ausschnitt', wert), (t) => t)); await zeige(); };
  async function nimmBild(datei, pfad = bildZiel ?? e?.pfad) {
    const x = da.get(pfad);
    if (!x || x.tot) return;
    bildMeldung = { pfad, text: 'Bild wird verkleinert …' };
    await zeige();
    try {
      const daten = await verkleinere(datei, x.art === 'landkarte' ? 4000 : undefined), ort = neuerPfad(pfad.split('/')[0], 'bild', x.name).replace(/\.md$/, '.jpg');
      await legeBild({ pfad: ort, daten, wartet: true });
      bildMeldung = null;
      await setzeBild(pfad, ort);
    } catch (f) { bildMeldung = { pfad, text: f.message }; }
    await zeige();
  }
  async function zeigeBild(x) {
    const meldung = bildMeldung?.pfad === x.pfad ? el('p', { className: 'bildmeldung', role: 'status' }, bildMeldung.text) : null;
    if (x.felder.bild) {
      const adresse = await bildAdresse(x.felder.bild);
      return el('figure', { className: 'aktenbild' },
        adresse ? el('button', { className: 'bildknopf', 'data-k': 'bild', 'aria-label': `Bild von ${x.name} groß zeigen`, onclick: () => zeigeGross(adresse, x.name) }, el('img', { src: adresse, alt: x.name, draggable: false })) : el('div', { className: 'bildplatz' }, 'Bild wird noch geladen'),
        meldung, x.tot ? null : el('figcaption', { className: 'chips' }, el('button', { 'data-k': 'bildneu', onclick: waehleBild }, 'Tauschen'), el('button', { 'data-k': 'bildweg', onclick: () => setzeBild(x.pfad, '') }, 'Entfernen')));
    }
    if (x.tot) return null;
    // Figuren, Orte und Fraktionen leben vom Bild, sonst genügt ein kleiner Knopf.
    if (x.art in { person: 1, sc: 1, ort: 1, fraktion: 1, landkarte: 1 }) return el('div', {}, el('button', { className: 'bildplatz', 'data-k': 'bildneu', onclick: waehleBild }, el('b', {}, x.art === 'landkarte' ? '+ Kartenbild' : '+ Bild'), el('small', {}, 'Antippen, hierher ziehen oder einfügen')), meldung);
    return el('div', {}, el('button', { className: 'plus bildchip', 'data-k': 'bildneu', onclick: waehleBild }, '+ Bild'), meldung);
  }
  function zeigeGross(adresse, name) {
    const d = el('dialog', { className: 'grossbild', 'aria-label': name, onclick: () => d.close(), onclose: () => d.remove() }, el('img', { src: adresse, alt: name }), el('button', {}, 'Schließen'));
    document.body.append(d);
    d.showModal();
  }
  const bilddatei = (dt) => [...(dt?.files ?? [])].find((d) => d.type.startsWith('image/'));
  const darfBild = () => e && !e.tot && !INTERN.has(e.art);
  mitte.addEventListener('dragover', (ev) => { if (darfBild() && [...ev.dataTransfer.types].includes('Files')) { ev.preventDefault(); mitte.classList.add('bildziel'); } });
  mitte.addEventListener('dragleave', (ev) => { if (!mitte.contains(ev.relatedTarget)) mitte.classList.remove('bildziel'); });
  mitte.addEventListener('drop', async (ev) => {
    mitte.classList.remove('bildziel');
    if (![...ev.dataTransfer.types].includes('Files')) return;
    ev.preventDefault(); // sonst öffnet der Browser die Datei statt der Akte
    const d = bilddatei(ev.dataTransfer), pfad = e?.pfad;
    if (d && darfBild()) { await verlassen(); nimmBild(d, pfad); }
  });
  document.addEventListener('paste', async (ev) => {
    const d = bilddatei(ev.clipboardData);
    if (!d || !darfBild() || document.body.classList.contains('session') || ev.target.closest?.('input, textarea')) return;
    ev.preventDefault();
    const { pfad } = e;
    await verlassen();
    nimmBild(d, pfad);
  });
  let wahlAuf = null; // eine leere Auswahl, die gerade gezeigt wird
  /** Steht die Figur im Buch oder ist sie selbst erfunden? Beim Buch dazu die Seite. */
  const quellenwahl = (x) => {
    const jetzt = herkunft(x.felder), seite = el('input', { value: x.felder.quelle ?? '', placeholder: 'Seite, z. B. S. 97', 'aria-label': 'Seite im Buch', 'data-k': 'quelle', autocomplete: 'off', onkeydown: (ev) => { if (ev.key === 'Enter') seite.blur(); }, onchange: () => setzeKopf(x, { quelle: seite.value.trim() }) });
    return el('div', { className: 'chips auswahl quellenfeld', 'data-pfad': x.pfad, role: 'group', 'aria-label': 'Quelle' }, el('span', {}, 'Quelle'), ...HERKUNFT.map((w) => el('button', { 'data-k': `quelle:${w}`, 'aria-pressed': String(w === jetzt), onclick: () => setzeKopf(x, { herkunft: w === x.felder.herkunft ? '' : w }) }, w)), jetzt === 'Buch' ? seite : null);
  };
  const fuss = (x) => el('div', { className: 'aktenfuss' }, x.art === 'person' && !x.tot ? quellenwahl(x) : x.felder.quelle ? el('span', {}, `Quelle: ${x.felder.quelle}`) : el('span'),
    el('button', { id: 'loeschen', className: 'leise', onclick: async () => {
      await sichere();
      const hinein = !x.tot;
      await tue([x.pfad], () => inKorb(x.pfad, hinein));
      if (hinein) { if (tiefe()) history.back(); else gehe('sammlung', 'alle', true); }
    } }, x.tot ? 'Wiederherstellen' : 'In den Papierkorb'));

  /** Bei freier Auswahl steht auch alles da, was in dieser Welt schon selbst eingetragen wurde. */
  const wahlen = (y) => (y.frei ? [...new Set([...y.auswahl, ...lebende().filter((x) => x.art === e.art).map((x) => x.felder[y.k.slice(5)]), y.wert].filter(Boolean))] : y.auswahl);
  function feld_(y, nenne) {
    const tot = e.tot, name = y.name || y.gruppe;
    if (y.auswahl) return el('div', { className: 'feldblock', 'data-feld': y.k }, el('h4', {}, y.name), el('div', { className: 'chips auswahl', role: 'group', 'aria-label': y.frage }, ...wahlen(y).map((w) => el('button', { 'data-k': `wahl:${w}`, disabled: tot, 'aria-pressed': String(w === y.wert), onclick: () => setzeKopf(e, { [y.k.slice(5)]: w === y.wert ? '' : w }) }, w)),
      y.frei && !tot ? el('button', { className: 'plus', 'data-k': 'wahl:eigen', onclick: (ev) => { const pfad = e.pfad; titelfeld(ev.currentTarget, '', (t) => setzeKopf(da.get(pfad), { [y.k.slice(5)]: t }), 'z. B. Atempause', `Eigener ${y.name}`); } }, '+ Eigener') : null));
    if (y.schlicht && e.art === 'skript') {
      const pfad = e.pfad;
      let gemeldet = y.wert; // was dieses Feld zuletzt zum Speichern gegeben hat
      const betreten = () => betritt(pfad, 'ganz', gemeldet);
      const namen = (e.felder.varianten ?? '').split('|').map((v) => v.trim()).filter(Boolean);
      const v = el('input', { value: e.felder.varianten ?? '', disabled: tot, placeholder: 'z. B. Er lebt | Er ist tot', 'aria-label': 'Varianten, mit senkrechtem Strich getrennt', 'data-k': 'varianten', onchange: () => setzeKopf(da.get(pfad), { varianten: v.value }) });
      return el('div', {}, el('label', { className: 'variantenzeile' }, 'Varianten', v), skriptfeld(y.wert, namen, { gesperrt: tot, betreten, geaendert: (t) => { betreten(); tippt(t); gemeldet = t; }, verlassen }));
    }
    if (y.schlicht) { // Skripte und Regelkarten haben eigene Zeichen, ihre Bausteine kommen später
      const pfad = e.pfad, t = el('textarea', { id: 'text', 'aria-label': 'Text', value: y.wert, disabled: tot, 'data-k': 'text' });
      t.addEventListener('focus', () => { betritt(pfad, y.k, t.value); });
      t.addEventListener('input', () => tippt(t.value));
      t.addEventListener('blur', verlassen);
      return t;
    }
    const oeffnen = (ev) => { if (!tot && !String(getSelection())) schreibe_(y.k, ev?.clientX, ev?.clientY); };
    const inhalt = y.k === 'seite:Geheimnisse' && y.wert ? [zeigeGeheimes(y, nenne)]
      : y.wert ? alsElemente(y.wert, nenne) : [el('p', { className: 'frage' }, y.frage ?? 'Noch leer')];
    return el('div', { className: `feldblock${y.name ? '' : ' ohne-namen'}`, 'data-feld': y.k },
      y.name ? el('h4', {}, y.eigen && y.gruppe === LANG && !tot ? el('button', { className: 'abschnittname', 'data-k': `name:${y.k}`, title: 'Titel ändern', onclick: (ev) => { const pfad = e.pfad; titelfeld(ev.currentTarget, y.name, (t) => tue([pfad], async () => speichere(pfad, benenneAbschnitt((await hole(pfad)).text, y.k, t)))); } }, y.name) : y.name) : null,
      el('div', { className: 'wert', onclick: oeffnen }, ...inhalt),
      y.eigen && y.gruppe === LANG && !y.wert && !tot ? el('button', { className: 'leise abschnittweg', 'data-k': `weg:${y.k}`, onclick: () => { const pfad = e.pfad; tue([pfad], async () => speichere(pfad, setzeFeld((await hole(pfad)).text, y.k, ''))); } }, 'Entfernen') : null,
      tot ? null : el('button', { className: 'stift', 'data-k': `stift:${y.k}`, 'aria-label': `${name} bearbeiten`, title: 'Bearbeiten', onclick: () => schreibe_(y.k) }, '✎'));
  }
  function zeigeGeheimes(y, nenne) {
    const alleG = geheimnisse(y.wert);
    return el('ul', { className: 'geheim' }, ...alleG.map((g, i) => el('li', { className: g.enthuellt ? 'enthuellt' : '' },
      el('div', {}, ...alsElemente(g.text, nenne)),
      e.tot ? null : el('button', { className: 'zustand', 'data-k': `geheim:${i}`, 'aria-pressed': String(g.enthuellt), title: g.enthuellt ? 'Die Spieler wissen es. Antippen: wieder offen' : 'Die Spieler wissen es nicht. Antippen: enthüllt', onclick: (ev) => {
        ev.stopPropagation();
        const neu = alleG.map((h, j) => `- ${(j === i ? !h.enthuellt : h.enthuellt) ? '**Enthüllt:** ' : ''}${h.text}`).join('\n'), pfad = e.pfad;
        tue([pfad], () => schreibeStelle(pfad, (t) => (feldWert(t, y.k) === y.wert ? setzeFeld(t, y.k, neu) : t), (t) => t));
      } }, g.enthuellt ? 'enthüllt' : 'offen'))));
  }
  function zeigeSzenen(x) {
    const s = lebende().filter((y) => ['szene', 'skript'].includes(y.art) && (y.felder.ort === x.pfad || haengt(x, y))).sort((a, b) => deutsch(a.name, b.name));
    return el('section', { className: 'aktenteil', 'data-gruppe': 'Szenen' }, el('h3', {}, 'Szenen und Vorlesetexte'),
      s.length ? el('div', { className: 'listen' }, ...s.map((y) => treffer(y, kuerze(feldWert(y.roh, 'zeile:Anker') || ohneZeichen(y.text), 90) || 'Noch leer'))) : el('p', { className: 'frage' }, 'Noch keine Szene an diesem Ort.'),
      el('div', { className: 'chips' }, ...['szene', 'skript'].map((a) => el('button', { className: 'plus', onclick: () => lege(a, '', { ort: x.pfad }) }, `+ ${ARTEN[a].name}`))));
  }
  /** Ein Ort mit Unterorten zeigt auf einen Blick, was alles zu ihm gehört. */
  function zeigeDarin(x) {
    if (!unterorte(x.pfad).length) return null;
    const b = bereich(x.pfad), drin = lebende().filter((y) => y.pfad !== x.pfad && b.has(y.felder.ort));
    return el('section', { className: 'aktenteil', 'data-gruppe': 'Darin' }, el('h3', {}, `Alles in ${x.kurz}`),
      ...['ort', 'person', 'plot'].map((a) => {
        const s = drin.filter((y) => y.art === a).sort(nachName);
        return s.length ? el('div', { className: 'darin' }, el('h4', {}, `${MEHRZAHL[a]} (${s.length})`), el('div', { className: 'chips' }, ...s.map((y) => el('button', { 'data-art': a, 'data-k': `darin:${y.pfad}`, title: unterzeile(y), onclick: () => oeffne(y.pfad) }, symbol(a), y.kurz)))) : null;
      }));
  }
  function fuelleKonflikt(kasten, x) {
    // Nur zeigen, was sich unterscheidet. Beim Text genügt der Text, sonst die ganze Datei.
    const [a, b] = [lies(x.roh), lies(x.konflikt.text)], nurText = JSON.stringify(a.felder) === JSON.stringify(b.felder);
    kasten.hidden = false;
    kasten.replaceChildren(el('p', {}, el('b', {}, 'Dieser Eintrag wurde an zwei Stellen geändert.'), ' Welche Fassung gilt?'), el('div', { className: 'fassungen' },
      ...[['hier', 'Auf diesem Gerät', a, x.roh], ['dort', 'Auf GitHub', b, x.konflikt.text]].map(([id, t, teil, roh]) => el('div', {}, el('h3', {}, t), el('pre', { id }, nurText ? teil.text : roh),
        el('button', { id: `nimm-${id}`, onclick: async () => { await sichere(); schreibt = null; entscheide(x.pfad, id); } }, 'Diese nehmen')))));
  }
  const zeigeKonflikt = () => { const k = $('#konflikt'); if (k) fuelleKonflikt(k, e); };

  // ---- Schreiben: ein Feld zur Zeit, gespeichert wird von selbst ----
  function schreibe_(k, x, y) {
    if (!e || e.tot) return;
    if (schreibt && (schreibt.pfad !== e.pfad || schreibt.k !== k)) { oeffneGleich = k; verlassen(); return; }
    const feld = felderVon(e.roh).find((f) => f.k === k);
    if (!feld) return;
    if (feld.auswahl && !mitte.querySelector(`[data-feld="${CSS.escape(k)}"]`)) { wahlAuf = `${e.pfad}|${k}`; zeige().then(() => mitte.querySelector(`[data-feld="${CSS.escape(k)}"] button`)?.focus()); return; }
    if (feld.auswahl) { klappeZu(); const b = mitte.querySelector(`[data-feld="${CSS.escape(k)}"]`); b?.scrollIntoView({ block: 'nearest' }); b?.querySelector('button')?.focus(); return; }
    if (feld.schlicht) { $('#text')?.focus(); return; }
    let block = mitte.querySelector(`[data-feld="${CSS.escape(k)}"]`);
    if (!block) { // bisher leer: an seinen Platz in der Gruppe setzen
      const gruppe = mitte.querySelector(`[data-gruppe="${CSS.escape(feld.gruppe)}"]`);
      if (!gruppe) return;
      block = el('div', { className: 'feldblock', 'data-feld': k });
      const reihe = felderVon(e.roh).map((f) => f.k), danach = [...gruppe.querySelectorAll('[data-feld]')].find((b) => reihe.indexOf(b.dataset.feld) > reihe.indexOf(k));
      gruppe.insertBefore(block, danach ?? gruppe.querySelector(':scope > .chips'));
    }
    const wert = frisch.get(`${e.pfad}|${k}`)?.wert ?? feld.wert, s = schreibfeld(wert, { name: feld.name || feld.gruppe, einzeilig: /^(kopf|zeile):/.test(k), platz: feld.frage ?? '', geaendert: tippt, fertig: verlassen });
    if (k === 'ganz') s.feld.id = 'text';
    schreibt = { pfad: e.pfad, k, basis: wert, stand: null };
    const pfad = e.pfad;
    s.element.addEventListener('focusin', () => betritt(pfad, k, frisch.get(`${pfad}|${k}`)?.wert ?? wert)); // raus und gleich wieder hinein
    const fragen = leitfragen(e.art, e.felder, k);
    if (fragen.length) { // gehört ins Schreibfeld: Ein Tipp darauf schließt es nicht
      const halt = el('details', { className: 'leithilfe', open: lager('brewbox-leithilfe') !== 'zu', onmousedown: (ev) => ev.preventDefault(), ontoggle: (ev) => lager('brewbox-leithilfe', ev.target.open ? 'auf' : 'zu') }, el('summary', { tabIndex: -1 }, 'Leitfragen'), el('ul', {}, ...fragen.map((t) => el('li', {}, t))));
      s.element.append(halt);
    }
    block.replaceChildren(...[feld.name ? el('h4', {}, feld.name) : null, s.element].filter(Boolean));
    block.classList.add('offen');
    klappeZu();
    s.feld.focus({ preventScroll: x != null });
    // Der Strich steht dort, wo getippt wurde, sonst am Ende.
    const r = x == null ? null : document.caretPositionFromPoint ? ((p) => { if (!p) return null; const b = document.createRange(); b.setStart(p.offsetNode, p.offset); return b; })(document.caretPositionFromPoint(x, y)) : document.caretRangeFromPoint?.(x, y);
    const b = r && s.feld.contains(r.startContainer) ? r : document.createRange();
    if (b !== r) { b.selectNodeContents(s.feld.lastElementChild && !/^(B|I|MARK|BR)$/.test(s.feld.lastElementChild.tagName) ? s.feld.lastElementChild : s.feld); b.collapse(!wert); }
    getSelection().removeAllRanges();
    getSelection().addRange(b);
    if (x == null) block.scrollIntoView({ block: 'nearest' });
  }
  function tippt(text) {
    if (!schreibt) return;
    const s = schreibt;
    s.stand = text;
    s.basen ??= [s.basis];
    legeAb(s.pfad, s.k, s.basen, text);
    clearTimeout(s.uhr);
    s.uhr = setTimeout(sichere, 400);
  }
  /** Ein Feld wird (wieder) betreten. basis ist, was beim Betreten darin steht. */
  function betritt(pfad, k, basis) {
    if (schreibt?.pfad === pfad && schreibt.k === k) { schreibt.geht = false; return; }
    schreibt = { pfad, k, basis, stand: null };
  }
  function sichere() {
    const s = schreibt;
    if (!s?.uhr) return sichert;
    clearTimeout(s.uhr);
    s.uhr = null;
    const neu = s.stand, basen = s.basen;
    s.basen = [...basen.slice(-4), neu]; // eines davon steht in der Datei, je nachdem, welches Speichern schon durch ist
    const merke = { wert: neu.trim(), fertig: false };
    frisch.set(`${s.pfad}|${s.k}`, merke);
    sichert = sichert.then(() => setzeStelle(s.pfad, s.k, [basen.at(-1)], neu)).then(() => raeumeAb(neu), () => {
      // Die Seite ging gerade. Bleibt sie doch, kommt der nächste Versuch, sonst holt der nächste Start es aus der Notablage.
      setTimeout(() => setzeStelle(s.pfad, s.k, basen, neu).then(() => raeumeAb(neu), () => {}), 1700);
    }).finally(() => { merke.fertig = true; });
    return sichert;
  }
  async function verlassen() {
    const s = schreibt;
    if (!s) return;
    s.geht = true;
    await sichere();
    if (schreibt === s && s.geht && !s.uhr) schreibt = null; // geht ist falsch, wenn er inzwischen zurück im Feld ist
    await zeige();
  }
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && sichere());

  // ---- Anlegen ----
  async function lege(art, name = '', felder = {}) {
    await sichere();
    schreibt = null;
    if (art === 'protokoll') { const p = await dieChronik.neu(name); if (!name) { $('#name')?.focus(); $('#name')?.select(); } return p; }
    if (regelwerk.kennt(art)) { const p = await regelwerk.lege(art, name || NEU[art]); await gehe('akte', p); if (!name) { $('#name').focus(); $('#name').select(); } return p; }
    const pfad = neuerPfad(welt ?? 'welt', art, name || NEU[art]);
    await speichere(pfad, schreibe({ felder: { art, name: name || NEU[art], status: 'entwurf', ...felder }, text: '' }));
    if (name && art === 'notiz') oeffneGleich = 'ganz';
    await gehe('akte', pfad);
    if (!name) { $('#name').focus(); $('#name').select(); }
    return pfad;
  }

  // ---- Rechts: Zusammenhänge ----
  const haengt = (a, b) => a.verbindungen.some((v) => v.ziel === b.pfad) || b.verbindungen.some((v) => v.ziel === a.pfad);
  function beziehungen(x) {
    const aus = [], wort = (v) => BEZIEHUNG[v.art] ?? v.art, ohneWort = (v) => v.art === 'plot' || v.art === THEMA;
    for (const v of x.verbindungen) if (da.has(v.ziel) && !da.get(v.ziel).tot) aus.push({ y: da.get(v.ziel), worte: ohneWort(v) ? v.worte : [wort(v), v.worte && `→ ${v.worte}`].filter(Boolean).join(' '), von: x.pfad, k: v.k });
    for (const y of lebende()) {
      if (y.pfad === x.pfad) continue;
      for (const v of y.verbindungen) if (v.ziel === x.pfad) aus.push({ y, worte: ohneWort(v) ? v.worte : [wort(v), v.worte && `← ${v.worte}`].filter(Boolean).join(' '), von: y.pfad, k: v.k });
      const darin = x.art === 'ort' && unterorte(x.pfad).length; // dann steht es schon in der Mitte
      if (y.felder.ort === x.pfad && !(darin && ['ort', 'person', 'plot'].includes(y.art)) && !['szene', 'skript'].includes(y.art)) aus.push({ y, worte: y.art === 'person' ? 'ist hier' : y.art === 'landkarte' ? 'Karte davon' : '', von: y.pfad, k: 'ort' });
      if (y.felder.fraktion === x.pfad) aus.push({ y, worte: y.art === 'ort' ? 'ihr Ort' : 'gehört dazu', von: y.pfad, k: 'fraktion' });
    }
    // Encounter und Werte stehen nicht im Kopf als Verbindung, sie ergeben sich.
    if (regelwerk.kennt(x.art) || x.art === 'person') for (const y of lebende()) if (y.pfad !== x.pfad && ((y.art === 'encounter' && y.roh.includes(x.pfad)) || (y.felder.werte ?? '').includes(x.pfad))) aus.push({ y, worte: y.art === 'encounter' ? 'kämpft hier mit' : 'hat diese Werte', von: y.pfad, k: 'drin' });
    if (x.art === 'encounter') for (const p of new Set(x.roh.match(/[\w-]+\/[\w-]+\/[\w-]+\.md/g) ?? [])) if (da.has(p) && !da.get(p).tot) aus.push({ y: da.get(p), worte: da.get(p).art === 'schauplatz' ? 'Schauplatz' : 'kämpft mit', von: x.pfad, k: `drin:${p}` });
    if (x.art !== 'ort') for (const [k, w] of [['fraktion', 'gehört dazu'], ['ort', x.art === 'person' ? 'ist dort' : '']]) if (da.has(x.felder[k]) && !da.get(x.felder[k]).tot) aus.unshift({ y: da.get(x.felder[k]), worte: w, von: x.pfad, k });
    if (x.art === 'ort' && da.has(x.felder.fraktion)) aus.unshift({ y: da.get(x.felder.fraktion), worte: 'ihr Ort', von: x.pfad, k: 'fraktion' });
    for (const y of lebende()) if (y.art === 'landkarte' && y.pfad !== x.pfad) for (const p of pinsAus(y.felder)) if (p.ziel === x.pfad) aus.push({ y, worte: 'eingezeichnet', von: y.pfad, k: p.k });
    const reihe = ['sc', 'person', 'ort', 'fraktion', 'plot', 'lore', 'geschichte', 'szene', 'skript', 'handout', 'landkarte', 'notiz'];
    return aus.map((b, i) => [b, i]).sort(([a, i], [b, j]) => reihe.indexOf(a.y.art) - reihe.indexOf(b.y.art) || i - j).map(([b]) => b);
  }

  /** still: Nur auf dem Tisch hat sich etwas bewegt, die Texte sind gleich. */
  async function zeigeRechts(still = false) {
    const x = e, platz = await ortVon(x.pfad);
    // Wer rechts gerade tippt, wird nicht unterbrochen.
    if (x !== e || (rechts.contains(document.activeElement) && document.activeElement.matches('input'))) return;
    if (x.tot || INTERN.has(x.art)) { rechts.replaceChildren(); return; }
    const b = beziehungen(x), nachArt = new Map();
    for (const z of b) nachArt.set(z.y.art, [...(nachArt.get(z.y.art) ?? []), z]);
    const zeile = (z) => el('li', {}, el('button', { className: 'bezug', 'data-art': z.y.art, 'data-k': `b:${z.von}:${z.k}`, title: ARTEN[z.y.art].name, onclick: () => oeffne(z.y.pfad) }, symbol(z.y.art), el('span', {}, z.y.kurz, z.worte ? el('small', { className: /^(ort|fraktion|pin\d+)$/.test(z.k) ? 'daneben' : '' }, z.worte) : null)),
      aendert && !z.k.startsWith('drin') ? el('button', { className: 'loesen', 'aria-label': `Verbindung zu ${z.y.name} lösen`, onclick: () => tue([z.von], async () => { const t = (await hole(z.von)).text; await speichere(z.von, loese(t, z.k)); }) }, '✕') : null);
    const haende = liste.filter((h) => h.art === 'hand' && !h.tot && !h.felder.archiv), matten = liste.filter((h) => h.art === 'playmat' && !h.tot && !h.felder.archiv);
    const stapel = haende.filter((h) => spaltenAus(h.roh).flat().includes(x.pfad));
    const bereit = stapel.flatMap((h) => { const m = matten.filter((p) => abschnitteAus(p.roh).some((a) => a.haende.includes(h.pfad))); return m.length ? m.map((p) => `${p.name}, ${h.name}`) : [h.name]; });
    const druckstand = gedruckt(x);
    const fehlt = felderVon(x.roh).filter((f) => f.fehlt && !f.wert).map((f) => [f.fehltName ?? f.name ?? f.gruppe, () => schreibe_(f.k)]);
    if (x.art === 'ort' && !lebende().some((y) => y.art === 'skript' && (y.felder.ort === x.pfad || haengt(x, y)))) fehlt.unshift(['Vorlesetext', () => lege('skript', '', { ort: x.pfad })]);
    if (!x.felder.bild && ['person', 'sc', 'ort', 'fraktion'].includes(x.art)) fehlt.push(['Bild', () => { klappeZu(); waehleBild(); }]);
    if (regelwerk.kennt(x.art)) fehlt.length = 0;
    const inHand = platz && platz !== LOSE;
    const stapelform = () => el('form', { className: 'stapelname', onsubmit: async (ev) => {
          ev.preventDefault();
          const n = ev.target.querySelector('input').value.trim();
          if (!n) return;
          stapelName = false;
          document.activeElement.blur();
          const p = matten.map((m) => m.pfad);
          await tue(p, () => neueHand(n, [[x.pfad]], welt));
        } }, el('input', { placeholder: 'Name des Stapels', 'aria-label': 'Name des neuen Stapels', autocomplete: 'off' }), el('button', { className: 'haupt' }, 'Anlegen'));
    const wahl = el('select', { id: 'inhand', 'data-k': 'inhand', 'aria-label': 'In einen Stapel legen', onchange: async () => {
      const h = wahl.value;
      wahl.value = '';
      wahl.blur();
      if (h === '+') { stapelName = true; const f = stapelform(); wahl.replaceWith(f); f.querySelector('input').focus(); } else if (h) await tue([h], () => karteInHand(h, x.pfad));
    } }, el('option', { value: '' }, 'In einen Stapel legen …'), ...haende.sort(nachName).map((h) => { const drin = stapel.includes(h); return el('option', { value: h.pfad, disabled: drin }, `${h.name}${drin ? ' ✓' : ''}`); }), el('option', { value: '+' }, 'Neuer Stapel …'));
    // Ein fertiger Text schreibt sich nie von selbst um. Er bekommt nur den Hinweis.
    const pruefen = ['szene', 'skript'].includes(x.art) ? lebende().filter((y) => y.art === 'person' && y.felder.zustand && [...y.rufe, ...vornamen().filter(([, z]) => z === y).map(([n]) => n)].some((n) => new RegExp(`(?<!\\p{L})${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?(?!\\p{L})`, 'u').test(x.text))) : [];
    const neu = [
      druckstand ? el('p', { className: druckstand.geaendert ? 'pruefen' : 'frage' }, druckstand.geaendert ? el('b', {}, 'Seit dem Druck geändert. ') : '', `Gedruckt am ${druckstand.tag.split('-').reverse().join('.')}.`) : null,
      x.art === 'handout' ? el('button', { className: 'austeilen', 'data-k': 'austeilen', 'aria-pressed': String(!!x.felder.ausgeteilt), onclick: () => setzeKopf(x, { ausgeteilt: x.felder.ausgeteilt ? '' : new Date().toLocaleDateString('sv') }) }, x.felder.ausgeteilt ? `Ausgeteilt am ${x.felder.ausgeteilt.split('-').reverse().join('.')} ✓` : 'Als ausgeteilt merken') : null,
      ...pruefen.map((y) => el('p', { className: 'pruefen' }, el('b', {}, 'Prüfen: '), verweis(y, y.kurz), ` ist ${y.felder.zustand}.`)),
      el('div', { className: 'rechtskopf' }, el('h2', {}, 'Hängt zusammen mit'), b.length ? el('button', { className: 'leise', 'data-k': 'aendern', 'aria-pressed': String(aendert), onclick: () => { aendert = !aendert; zeigeRechts(); } }, aendert ? 'Fertig' : 'Ändern') : null),
      b.length ? null : el('p', { className: 'frage' }, 'Noch mit nichts verbunden.'),
      ...[...nachArt].map(([a, zs]) => {
        const knapp = zs.length > 9 && !ganz.has(a);
        return el('ul', { className: 'bezuege', 'aria-label': MEHRZAHL[a] }, ...(knapp ? zs.slice(0, 7) : zs).map(zeile), knapp ? el('li', {}, el('button', { className: 'leise', 'data-k': `mehr:${a}`, onclick: () => { ganz.add(a); zeigeRechts(); } }, `${zs.length - 7} weitere ${MEHRZAHL[a]}`)) : null);
      }),
      istRegelwerk(x.pfad) ? null : verbindet ? formular(x) : el('button', { className: 'plus', 'data-k': 'verbinden', onclick: (ev) => {
        // Sofort den Strich setzen, nicht erst nach dem Neuzeichnen: Sonst bleibt am iPad die Tastatur zu.
        verbindet = { name: '', ziel: null, neu: '', worte: '' };
        const f = formular(x);
        ev.currentTarget.replaceWith(f);
        f.querySelector('input').focus();
      } }, '+ Verbinden'),
      ['person', 'sc', 'ort', 'fraktion', 'plot'].includes(x.art) && !verbindet ? el('button', { className: 'plus imnetz', 'data-k': 'imnetz', onclick: () => gehe('netz', x.pfad) }, 'Im Netz zeigen') : null,
      ...(istRegelwerk(x.pfad) ? [] : dieSammlungen.block(x)),
      el('hr'), el('h2', {}, 'Liegt bereit für'),
      bereit.length ? el('ul', { className: 'bereit' }, ...bereit.map((t) => el('li', {}, t))) : el('p', { className: 'frage' }, 'Liegt in keinem Stapel.'),
      ...(regelwerk.kennt(x.art) ? [] : [el('hr'), el('h2', {}, 'Fehlt noch'),
      el('ul', { className: 'fehltliste' }, ...fehlt.map(([n, tu]) => el('li', {}, el('button', { 'data-k': `fehlt:${n}`, onclick: tu }, n)))),
      fehlt.length ? null : el('p', { className: 'frage' }, 'Nichts. Alles ausgefüllt.')]),
      el('div', { className: 'tun' },
        stapelName ? stapelform() : wahl,
        el('button', { id: 'tisch', 'data-k': 'tisch', disabled: !!inHand, onclick: async () => { await tue([], () => (platz === LOSE ? nimmLose : legeDazu)(x.pfad)); if (!platz) hingelegt(); } }, inHand ? `Liegt in „${da.get(platz)?.name ?? 'Hand'}“` : platz ? 'Zurücklegen' : 'Auf den Tisch'),
        zeigbar(x.roh) && darfHinaus(x) ? el('button', { 'data-k': 'zeigen', title: 'Bild und Text „Für Spieler“ im Spielerfenster', onclick: async () => sage(await schalteSchirm(x.pfad)) }, 'Den Spielern zeigen') : null,
        el('button', { 'data-k': 'drucken', onclick: () => { druck.waehle(x); gehe('sammlung', 'druck'); } }, 'Drucken'), ...review.block(x)),
    ].filter(Boolean);
    if (still) tausche(rechts, neu); else rechts.replaceChildren(...neu);
  }

  /** „+ Verbinden“: Name tippen, vorhandenen Eintrag nehmen oder neu anlegen, dann die Art der Beziehung. */
  function formular(x) {
    const v = verbindet, form = el('form', { id: 'verbinden', onsubmit: (ev) => ev.preventDefault() });
    const schliesse = () => { verbindet = null; document.activeElement?.blur(); zeigeRechts(); };
    form.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); schliesse(); } });
    if (!v.ziel && !v.neu) {
      const vorschlaege = el('div', { className: 'vorschlaege' });
      const feld = el('input', { value: v.name, placeholder: 'Name: Person, Ort, Plot …', 'aria-label': 'Womit verbinden?', autocomplete: 'off' });
      const nimm = async (was) => { v.name = feld.value.trim(); Object.assign(v, was); await male(); };
      const male = async () => { form.replaceWith(formular(x)); rechts.querySelector('#verbinden button')?.focus(); };
      const fuelle = () => {
        const s = feld.value.trim(), klein = s.toLocaleLowerCase('de');
        const t = !s ? [] : lebende().filter((y) => y.pfad !== x.pfad && [y.name, ...y.rufe].some((n) => n.toLocaleLowerCase('de').includes(klein))).sort((a, b) => Number(!a.name.toLocaleLowerCase('de').startsWith(klein)) - Number(!b.name.toLocaleLowerCase('de').startsWith(klein)) || deutsch(a.name, b.name)).slice(0, 6);
        vorschlaege.replaceChildren(...t.map((y) => el('button', { type: 'button', className: 'bezug', 'data-art': y.art, onclick: () => nimm({ ziel: y.pfad }) }, symbol(y.art), el('span', {}, y.name, el('small', {}, unterzeile(y))))),
          ...(s ? [el('p', { className: 'frage' }, `„${s}“ neu anlegen als`), el('div', { className: 'chips' }, ...['person', 'ort', 'fraktion', 'plot', 'lore', 'geschichte', 'szene', 'notiz'].map((a) => el('button', { type: 'button', 'data-art': a, onclick: () => nimm({ neu: a }) }, symbol(a), ARTEN[a].name)))] : []));
      };
      feld.addEventListener('input', () => { v.name = feld.value; fuelle(); });
      fuelle();
      form.append(feld, vorschlaege, el('button', { type: 'button', className: 'leise', onclick: schliesse }, 'Abbrechen'));
      return form;
    }
    const y = v.ziel ? da.get(v.ziel) : { name: v.name, art: v.neu, felder: {} };
    // Gehört eins von beiden an einen Ort oder zu einer Fraktion, steht das vorn. [Feld, wer es bekommt, Wort]
    const fest = [], thema = istThema(x.art) || istThema(y.art);
    if (thema) { /* Lore gehört zu vielem zugleich, sie wird nur verknüpft */ } else if (x.art === 'ort' && y.art === 'ort') fest.push(['ort', 'y', `liegt in ${x.kurz}`], ['ort', 'x', `${x.kurz} liegt darin`]);
    else if (y.art === 'ort') fest.push(['ort', 'x', 'ist dort']); else if (x.art === 'ort') fest.push(['ort', 'y', 'ist hier']);
    if (thema) { /* siehe oben */ } else if (y.art === 'fraktion' && x.art !== 'fraktion') fest.push(['fraktion', 'x', 'gehört dazu']); else if (x.art === 'fraktion' && y.art !== 'fraktion') fest.push(['fraktion', 'y', 'gehört dazu']);
    const bisher = ([f, wer]) => { const alt = da.get((wer === 'x' ? x : y).felder[f]); return alt ? ` (statt ${alt.kurz})` : ''; };
    const worte = el('input', { value: v.worte, oninput: () => { v.worte = worte.value; }, placeholder: thema ? 'Ein paar Worte, z. B. hier begann es' : 'Ein paar Worte, z. B. schuldet ihm Geld', 'aria-label': 'Ein paar Worte dazu', autocomplete: 'off' });
    const fertig = async (f, art) => {
      const w = worte.value.trim();
      verbindet = null;
      document.activeElement?.blur();
      const ziel_ = v.ziel ?? neuerPfad(welt, v.neu, v.name);
      await tue([x.pfad, ziel_], async () => {
        if (!v.ziel) await speichere(ziel_, schreibe({ felder: { art: v.neu, name: v.name, status: 'entwurf' }, text: '' }));
        const wer = f ? (f[1] === 'x' ? x.pfad : ziel_) : thema && !istThema(x.art) ? ziel_ : x.pfad, gegen = wer === x.pfad ? ziel_ : x.pfad, t = (await hole(wer)).text;
        await speichere(wer, f ? setzeFeld(t, `kopf:${f[0]}`, gegen) : verbinde(t, art, gegen, w));
      });
      zeige();
    };
    form.append(el('p', { className: 'gewaehlt-ziel', 'data-art': y.art }, symbol(y.art), el('b', {}, y.name), v.neu ? ' (neu)' : ''),
      ...fest.filter((f) => !(f[0] === 'ort' && bereich((f[1] === 'x' ? x : y).pfad ?? '').has((f[1] === 'x' ? y : x).pfad) && (x.art === 'ort' && y.art === 'ort'))).map((f) => el('button', { type: 'button', className: 'festbezug', onclick: () => fertig(f) }, f[2] + bisher(f))),
      worte, el('div', { className: 'chips' }, ...(thema ? [el('button', { type: 'button', className: 'haupt', onclick: () => fertig(null, THEMA) }, 'Verknüpfen')] : Object.entries(BEZIEHUNG).map(([a, n]) => el('button', { type: 'button', onclick: () => fertig(null, a) }, n)))),
      el('button', { type: 'button', className: 'leise', onclick: schliesse }, 'Abbrechen'));
    return form;
  }

  // ---- Oben und Schubladen auf schmalen Geräten ----
  const klappe = (seite) => { if (dieSpalten.fest(seite)) { dieSpalten.klappe(seite); return; } const auf = !wurzel.classList.contains(`${seite}-auf`); klappeZu(); wurzel.classList.toggle(`${seite}-auf`, auf); knoepfe(); };
  const knoepfe = () => { for (const s of ['links', 'rechts']) $(`#${s}knopf`).setAttribute('aria-expanded', String(dieSpalten.fest(s) ? !dieSpalten.zu(s) : wurzel.classList.contains(`${s}-auf`))); };
  function klappeZu() { wurzel.classList.remove('links-auf', 'rechts-auf'); knoepfe(); }
  $('#linksknopf').addEventListener('click', () => klappe('links'));
  $('#rechtsknopf').addEventListener('click', () => klappe('rechts'));
  mitte.addEventListener('pointerdown', klappeZu);
  dieSpalten.beiWechsel(klappeZu); knoepfe();
  const neuliste = $('#neuliste'), neu = $('#neu');
  const neuZu = () => { neuliste.hidden = true; neu.setAttribute('aria-expanded', 'false'); };
  neuliste.replaceChildren(...ANLEGEN.map((a) => el('button', { 'data-art': a, onclick: () => { const n = suche.value.trim(); neuZu(); lege(a, n); } }, symbol(a), ARTEN[a].name)));
  neu.addEventListener('click', () => { const auf = neuliste.hidden; neuliste.hidden = !auf; neu.setAttribute('aria-expanded', String(auf)); if (auf) neuliste.firstChild.focus(); });
  addEventListener('pointerdown', (ev) => { if (!ev.target.closest('.neuwahl')) neuZu(); });
  $('#eingang').addEventListener('click', () => gehe('sammlung', 'eingang'));
  /** Zeichnet neu. Beim Vorbereiten ruht die Werkstatt, dann wird nur gelesen, damit Weltauswahl und Stimmung stimmen. */
  async function frischZeigen() { if (document.body.classList.contains('session')) await lade(); else await zeige(); }
  async function wechsleWelt(w) {
    await sichere();
    waehleWelt(w); suche.value = '';
    for (const f of Object.keys(filter)) filter[f] = '';
    history.pushState({ tiefe: 0 }, '', '#uhr/');
    await frischZeigen();
    weltNeu();
  }
  $('#weltwahl').addEventListener('change', async (ev) => {
    const w = ev.target.value;
    ev.target.blur();
    if (w !== '+') return wechsleWelt(w);
    ev.target.value = welt ?? '';
    weltenfenster({ welten: () => welten, jetzt: () => welt, wechsle: wechsleWelt, zeige: () => frischZeigen(), stimmung: () => dieStimmung.oeffne() });
  });
  addEventListener('keydown', (ev) => {
    if (document.body.classList.contains('session')) return;
    if (ev.key === '/' && !ev.target.closest('input, textarea, select, [contenteditable=true]')) { ev.preventDefault(); suche.focus(); suche.select(); }
    if (ev.key === '.' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); dieSpalten.beide(); }
    if (ev.key === 'Escape') { if (!neuliste.hidden) { neuZu(); neu.focus(); } else if (ev.target === suche && suche.value) { suche.value = ''; zeige(); } else klappeZu(); }
    if (ev.key === 'Enter' && ev.target === suche && suche.value.trim()) mitte.querySelector('.treffer')?.click();
  });
  /** Am Tisch wurde nur eine Karte hingelegt oder weggenommen: Die Akte bleibt stehen, nur der Knopf rechts ändert sich. */
  function nurTisch() {
    if (hier.was === 'sammlung' && hier.wert === 'jetzt') return zeige();
    laeuft = (laeuft ?? Promise.resolve()).then(() => (e ? zeigeRechts(true) : null));
    return laeuft;
  }
  return { zeige, nurTisch, oeffne, sichere, lade, welt: () => welt, fallen: (fach, pfad) => dieSammlungen.fallen(fach, pfad) };
}
