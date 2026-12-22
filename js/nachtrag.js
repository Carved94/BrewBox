// Nachtrag: ein Text über den Abend. Gefragt wird nur nach dem, was darin vorkommt oder fällig war, immer mit einem Satz dazu. Erst beim Abschließen ändert sich etwas.
import { hole, sichtbare, angabe, setzeAngabe } from './speicher.js';
import { speichere } from './abgleich.js';
import { ARTEN, artVon, lies, schreibe, symbol, el } from './eintrag.js';
import { feldWert, setzeFeld } from './akte.js';
import { ereignisseText, naechsteNummer } from './chronik.js';
import { gefallenePersonen } from './kampf.js';
import { fadenText, faedenAus, holeLage, mitStand, worum, zeitText, zeitVergeht } from './zeit.js';
import { ANREDEN } from './vorbereiten.js';
import { dabeigewesen, neuerAbend, weltDesAbends } from './abend.js';
import { mitgehende, setzeArchiv, tischPlaymat } from './haende.js';

export const ZUSTAENDE = ['verwundet', 'geflohen', 'gefangen', 'verstorben'];
const tagDeutsch = (t) => t.split('-').reverse().join('.');
const geheimnisse = (text) => text.split('\n').map((z) => z.replace(/^- /, '').trim()).filter(Boolean).map((z) => { const m = z.match(/^\*\*Enthüllt:\*\* ?(.*)$/); return { text: m ? m[1] : z, enthuellt: !!m }; });

const maskiere = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Woran man einen Eintrag im Text erkennt: Name, Rufnamen, und bei Personen jeder Namensteil, den nur eine trägt. */
function rufe(liste) {
  const teile = (x) => ((x.art === 'person' || x.art === 'sc') && !/^(Der|Die|Das|Ein|Eine) /.test(x.felder.name ?? '') ? ((x.felder.name ?? '').match(/\p{Lu}[\p{L}-]{2,}/gu) ?? []).filter((w) => !ANREDEN.has(w)) : []), zahl = new Map();
  for (const x of liste) for (const w of new Set(teile(x))) zahl.set(w, (zahl.get(w) ?? 0) + 1);
  return new Map(liste.map((x) => { const worte = [...new Set([x.felder.name, ...(x.felder.alias ?? '').split(',').map((n) => n.trim()), ...teile(x).filter((w) => zahl.get(w) === 1)])].filter((w) => w && w.length > 2); return [x.pfad, worte.length ? new RegExp(`(?<!\\p{L})(?:${worte.map(maskiere).join('|')})s?(?!\\p{L})`, 'u') : /$^/]; }));
}

/** Baut das Formular in `wurzel`. Entwürfe überstehen das Neuladen, geschrieben wird erst mit „Abend abschließen“. */
export async function nachtrag(wurzel, { zu }) {
  // Wer Tage vorher schon Karten auslegt, hat an dem Tag noch nicht gespielt.
  const heute = new Date().toLocaleDateString('sv'), beginn = await angabe('beginn'), entwurf = (await angabe('nachtrag')) ?? {}, welt = await weltDesAbends();
  let tag = entwurf.tag || (beginn && (Date.parse(heute) - Date.parse(beginn)) / 864e5 <= 1 ? beginn : heute);
  const da = new Map((await sichtbare()).map((e) => [e.pfad, { pfad: e.pfad, felder: lies(e.text).felder, text: e.text }]));
  const reihe = ['szene', 'handout', 'sc', 'person', 'ort', 'fraktion', 'plot', 'lore', 'geschichte', 'notiz', 'landkarte'];
  const sortiert = (l) => l.sort((a, b) => reihe.indexOf(a.art) - reihe.indexOf(b.art) || (a.felder.name ?? '').localeCompare(b.felder.name ?? '', 'de'));
  const lagen = new Set(await dabeigewesen()), karten = sortiert([...da.values()].map((x) => ({ ...x, art: artVon(x.felder) })).filter((x) => reihe.includes(x.art) && (lagen.has(x.pfad) || (x.pfad.startsWith(`${welt}/`) && ['sc', 'person', 'ort', 'fraktion'].includes(x.art))))), muster = rufe(karten);
  const gefallen = new Set(await gefallenePersonen((p) => da.get(p)?.text));
  let uhr = null, suche = null;
  const merke = () => { clearTimeout(uhr); uhr = setTimeout(() => setzeAngabe('nachtrag', entwurf), 300); };
  const e = (p) => (entwurf[p] ??= { text: '', zustand: null, enthuellt: [] });
  const gesamt = el('textarea', { rows: 4, placeholder: 'Der Abend in ein paar Sätzen', 'aria-label': 'Der Abend in ein paar Sätzen', 'data-k': 'nabend', value: entwurf.abend ?? '', oninput: () => { entwurf.abend = gesamt.value; merke(); clearTimeout(suche); suche = setTimeout(maleKarten, 350); } });
  const hinaus = el('textarea', { rows: 3, placeholder: 'Was die Gruppe nachlesen darf', 'aria-label': 'Zusammenfassung für die Spieler', value: entwurf.spieler ?? '', oninput: () => { entwurf.spieler = hinaus.value; merke(); } });
  const neueFaeden = el('textarea', { rows: 3, 'data-k': 'nfaeden', placeholder: 'Je Zeile ein Satz, z. B. Der Wirt schuldet uns einen Gefallen.', 'aria-label': 'Was wirkt weiter?', value: entwurf.faeden ?? '', oninput: () => { entwurf.faeden = neueFaeden.value; merke(); } });
  const datumsfeld = el('input', { type: 'date', value: tag, 'aria-label': 'Gespielt am', 'data-k': 'ntag', onchange: () => { if (!datumsfeld.value) return; tag = entwurf.tag = datumsfeld.value; merke(); } });
  const karte = (x) => {
    const feld = el('textarea', { rows: 1, placeholder: 'Was ist passiert?', 'aria-label': `Was ist mit ${x.felder.name} passiert?`, value: entwurf[x.pfad]?.text ?? '', oninput: () => { e(x.pfad).text = feld.value; feld.style.height = 'auto'; feld.style.height = `${feld.scrollHeight + 2}px`; merke(); } });
    const bisher = x.felder.zustand ?? '', zustaende = el('div', { className: 'chips', role: 'group', 'aria-label': `Was gilt jetzt für ${x.felder.name}?` });
    const male = () => zustaende.replaceChildren(...['', ...ZUSTAENDE].map((z) => el('button', { 'aria-pressed': String((entwurf[x.pfad]?.zustand ?? bisher) === z), onclick: () => { e(x.pfad).zustand = z; merke(); male(); } }, z || 'wohlauf')));
    const lebt = x.art === 'person' || x.art === 'sc';
    if (lebt) male();
    const offen = geheimnisse(feldWert(x.text, 'seite:Geheimnisse')).filter((g) => !g.enthuellt);
    const n = entwurf[x.pfad], begonnen = !!n && (!!n.text || n.zustand != null || n.enthuellt.length > 0);
    return el('details', { className: 'nachkarte', 'data-pfad': x.pfad, open: begonnen || gefallen.has(x.pfad) }, el('summary', { 'data-art': x.art }, symbol(x.art), el('span', { className: 'nachname' }, x.felder.name, worum({ felder: x.felder, roh: x.text }, 120) ? el('small', {}, worum({ felder: x.felder, roh: x.text }, 120)) : null), gefallen.has(x.pfad) ? el('span', { className: 'gmarke tot' }, 'im Kampf besiegt') : null), feld, lebt ? zustaende : null,
      ...offen.map((g) => { const b = el('button', { className: 'geheimwahl', 'aria-pressed': String(!!entwurf[x.pfad]?.enthuellt?.includes(g.text)), onclick: () => { const l = e(x.pfad).enthuellt, i = l.indexOf(g.text); i < 0 ? l.push(g.text) : l.splice(i, 1); b.setAttribute('aria-pressed', String(i < 0)); merke(); } }, el('span', { className: 'haken', 'aria-hidden': 'true' }), el('span', {}, `Die Spieler wissen jetzt: ${g.text.replace(/\*+|==/g, '')}`)); return b; }));
  };
  // ---- Karten: genannte zuerst, der Rest vom Tisch hinter einem Knopf ----
  const beruehrt = (x) => { const n = entwurf[x.pfad]; return !!n && (!!n.text || n.zustand != null || n.enthuellt.length > 0); };
  const genannt = () => karten.filter((x) => gefallen.has(x.pfad) || beruehrt(x) || muster.get(x.pfad).test(entwurf.abend ?? ''));
  const gebaut = new Map(), stueck = (x) => { if (!gebaut.has(x.pfad)) gebaut.set(x.pfad, karte(x)); return gebaut.get(x.pfad); };
  const imText = el('div', { className: 'nachliste', 'data-k': 'ngenannt' }), restliste = el('div', { className: 'nachliste' }), rest = el('details', { className: 'nachrest', 'data-k': 'nrest' }, el('summary', {}, ''), restliste);
  function maleKarten() {
    const g = genannt(), r = karten.filter((x) => lagen.has(x.pfad) && !g.includes(x)), tippt = document.activeElement?.closest?.('.nachkarte');
    if (tippt && wurzel.contains(tippt)) return; // wer gerade in einer Karte schreibt, dem rutscht sie nicht weg
    imText.replaceChildren(...(g.length ? g.map(stueck) : [el('p', { className: 'frage' }, 'Sobald du oben jemanden oder etwas beim Namen nennst, steht es hier.')]));
    restliste.replaceChildren(...r.map(stueck));
    rest.hidden = !r.length;
    rest.querySelector('summary').textContent = `Lag auch auf dem Tisch (${r.length})`;
  }
  // ---- Fälliges: Entschieden wird hier, geschrieben erst beim Abschließen ----
  const faellig = el('div', { className: 'nachliste', 'data-k': 'nfaellig' }), faeden = el('div', { className: 'nachliste' });
  let lage = null;
  async function maleLage() {
    lage = await holeLage(welt);
    const { k } = lage, wahl = (entwurf.stand ??= {}), haken = (entwurf.erledigt ??= []), faelle = lage.steht.filter((s) => s.was === 'ereignis').map((s) => s.e), sonst = lage.steht.length - faelle.length, offen = lage.faeden.filter((x) => !x.fertig);
    faellig.replaceChildren(el('div', { className: 'nachzeit' }, el('span', {}, 'In der Welt ist es ', el('b', {}, zeitText(k, k.tag, k.stufe)), '. Stimmt das noch?'), el('button', { 'data-k': 'nzeit', onclick: async () => { await zeitVergeht(welt); document.querySelector('.zeitfenster')?.addEventListener('close', maleLage); } }, 'Zeit vergeht')),
      ...faelle.map((e) => { const z = el('div', { className: 'chips' }), male = () => z.replaceChildren(...[['passiert', 'Ist passiert'], ['verhindert', 'Fällt aus'], ['', 'Bleibt offen']].map(([w, n]) => el('button', { 'aria-pressed': String((wahl[e.pfad] ?? '') === w), 'data-k': `nf:${w}:${e.pfad}`, onclick: () => { if (w) wahl[e.pfad] = w; else delete wahl[e.pfad]; merke(); male(); } }, n))); male(); return el('div', { className: 'nachkarte' }, el('b', {}, e.name), worum(e.x) ? el('p', {}, worum(e.x)) : null, z); }),
      ...(faelle.length ? [] : [el('p', { className: 'frage' }, 'Bis dahin war nichts fällig.')]), ...(sonst ? [el('p', { className: 'frage' }, `${sonst} ${sonst === 1 ? 'Countdown wartet' : 'Countdowns warten'} auf der Weltenuhr auf deine Entscheidung.`)] : []));
    faeden.replaceChildren(...offen.map((x) => { const id = `${x.pfad}|${x.text}`, b = el('button', { className: 'geheimwahl', 'data-k': `nd:${id}`, 'aria-pressed': String(haken.includes(id)), onclick: () => { const i = haken.indexOf(id); i < 0 ? haken.push(id) : haken.splice(i, 1); b.setAttribute('aria-pressed', String(i < 0)); merke(); } }, el('span', { className: 'haken', 'aria-hidden': 'true' }), el('span', {}, x.text.replace(/\*+|==/g, ''), el('small', {}, ` aus: ${x.woher}`))); return b; }));
    fadenrest.hidden = !offen.length;
    fadenrest.querySelector('summary').textContent = `Bisher offen, erledigt? (${offen.length})`;
  }
  const fadenrest = el('details', { className: 'nachrest', 'data-k': 'nalt' }, el('summary', {}, ''), faeden);
  const meldung = el('p', { className: 'frage', role: 'status' });
  async function schliesse() {
    knopf.disabled = true;
    const datum = tagDeutsch(tag), ereignisse = [];
    for (const x of karten) {
      const n = entwurf[x.pfad], t = (await hole(x.pfad))?.text;
      if (!n || !t) continue;
      const passiert = n.text.trim().replace(/\s*\n\s*/g, ' '), zustand = n.zustand != null && n.zustand !== (lies(t).felder.zustand ?? '') ? n.zustand : null;
      let neu = t;
      const satz = [passiert, zustand != null && `Jetzt ${zustand || 'wohlauf'}.`].filter(Boolean).join(' ');
      if (satz) ereignisse.push({ text: `**${x.felder.name}:** ${satz}`, betrifft: [x.pfad], wissen: [] });
      if (zustand != null) neu = setzeFeld(neu, 'kopf:zustand', zustand);
      if (n.enthuellt.length) {
        const alt = geheimnisse(feldWert(neu, 'seite:Geheimnisse'));
        neu = setzeFeld(neu, 'seite:Geheimnisse', alt.map((g) => `- ${g.enthuellt || n.enthuellt.includes(g.text) ? '**Enthüllt:** ' : ''}${g.text}`).join('\n'));
        for (const g of n.enthuellt) ereignisse.push({ text: `**Enthüllt, ${x.felder.name}:** ${g}`, betrifft: [x.pfad], wissen: [] });
      }
      if (neu !== t) await speichere(x.pfad, neu);
    }
    for (const [p, stand] of Object.entries(entwurf.stand ?? {})) { const t = (await hole(p))?.text; if (t && !lies(t).felder.stand) await speichere(p, mitStand(t, stand)); }
    for (const id of entwurf.erledigt ?? []) { const i = id.indexOf('|'), p = id.slice(0, i), t = (await hole(p))?.text; if (t) await speichere(p, setzeFeld(t, 'seite:Offene Fäden', fadenText(faedenAus(t).map((f) => (f.text === id.slice(i + 1) ? { ...f, fertig: true } : f))))); }
    // Was geschah, steht nur im Protokoll. Die Akten zeigen es von dort (js/chronik.js).
    const vor = genannt(), dabei = vor.length ? vor : karten.filter((x) => lagen.has(x.pfad));
    let pfad = `${welt}/protokoll/${tag}.md`;
    for (let i = 2; await hole(pfad); i++) pfad = `${welt}/protokoll/${tag}-${i}.md`;
    const bisher = [...da.values()].filter((x) => x.pfad.startsWith(`${welt}/protokoll/`)).map((x) => x.felder);
    const teile = { 'Auf einen Blick': entwurf.abend, Ereignisse: ereignisseText(ereignisse), 'Offene Fäden': fadenText((entwurf.faeden ?? '').split('\n').map((z) => z.replace(/^\s*[-*] /, '').trim()).filter(Boolean).map((text) => ({ text }))), Dabei: dabei.map((x) => `- ${x.felder.name}`).join('\n'), 'Für Spieler': entwurf.spieler };
    let neu = schreibe({ felder: { art: 'protokoll', name: `Abend vom ${datum}`, nummer: String(naechsteNummer(bisher)), tag, welttag: (await holeLage(welt)).k.tag }, text: '' });
    for (const [k, w] of Object.entries(teile)) if (w?.trim()) neu = setzeFeld(neu, `seite:${k}`, w);
    await speichere(pfad, neu);
    clearTimeout(uhr);
    await setzeAngabe('nachtrag', {});
    const weg = matte && inArchiv.checked ? await mitgehende(matte.pfad) : [];
    await neuerAbend();
    if (weg.length) await setzeArchiv(weg);
    zu();
  }
  const matte = await tischPlaymat(), inArchiv = el('input', { type: 'checkbox', 'data-k': 'narchiv' });
  const knopf = el('button', { className: 'haupt', onclick: () => {
    if (knopf.dataset.sicher) return schliesse();
    knopf.dataset.sicher = 'ja';
    knopf.textContent = 'Wirklich abschließen?';
    meldung.textContent = 'Der Tisch wird leer, alle Pegel gehen auf Anfang. Die Hände bleiben, wie sie sind.';
    setTimeout(() => { delete knopf.dataset.sicher; knopf.textContent = 'Abend abschließen'; meldung.textContent = ''; }, 6000);
  } }, 'Abend abschließen');
  wurzel.replaceChildren(el('div', { className: 'nachkopf' }, el('h2', {}, 'Nachtrag'), el('label', { className: 'nachdatum' }, 'Gespielt am ', datumsfeld), el('button', { onclick: zu }, 'Später weiter')),
    el('div', { className: 'nachinhalt' }, el('label', {}, 'Was ist passiert?'), gesamt, el('p', { className: 'frage' }, 'Dieser Text genügt. Alles darunter kann leer bleiben.'),
      el('h3', { className: 'nachmehr' }, 'Kommt in deinem Text vor'), imText, rest,
      el('h3', { className: 'nachmehr' }, 'War fällig'), faellig,
      el('h3', { className: 'nachmehr' }, 'Was wirkt weiter?'), neueFaeden, el('p', { className: 'frage' }, 'Jede Zeile wird ein offener Faden auf der Weltenuhr.'), fadenrest,
      el('h3', { className: 'nachmehr' }, 'Was wissen die Spieler jetzt?'), hinaus, el('p', { className: 'frage' }, 'Nur dieser Text steht danach unter „Für Spieler“ bereit.'),
      el('div', { className: 'nachfuss' }, matte ? el('label', { className: 'archivwahl', title: 'Verschwindet samt ihren Händen aus allen Listen und lässt sich jederzeit zurückholen.' }, inArchiv, `„${matte.felder.name || 'Playmat'}“ ins Archiv legen`) : null, meldung, knopf)));
  maleKarten();
  await maleLage();
  wurzel.querySelectorAll('.nachkarte textarea').forEach((f) => { if (f.value) { f.style.height = `${f.scrollHeight + 2}px`; } });
}
