// Was die Spieler bekommen: als Text für Discord, als Bild oder auf Papier.
// Hinaus geht nur, was unter „Für Spieler“ steht. Auch der Name einer Akte kann etwas verraten, darum ist die Überschrift ein eigenes Feld.
import { lies, symbol, el } from './eintrag.js';
import { alsElemente } from './schreibfeld.js';
import { bildElement, holeBild } from './bilder.js';

const SEITE = /(?:^|\n)## Für Spieler[ \t]*\n([\s\S]*?)(?=\n## |$)/;
export const fuerSpieler = (text) => (lies(text).text.match(SEITE)?.[1] ?? '').trim();
/** Ein Name mit Klammer verrät oft mehr, als die Spieler wissen („Graf (als Händler)“). Dann schlägt das Programm keine Überschrift vor. */
export const ueberschrift = (x) => (x.felder.spielername === '-' ? '' : x.felder.spielername ?? (/[()]/.test(x.name) ? '' : x.name)); // „-“: ausdrücklich ohne
const HOECHSTENS = 1900; // Discord nimmt ohne Abo 2000 Zeichen je Nachricht

/** Markdown der Akte so, wie Discord es versteht. */
export function fuerDiscord(text) {
  return text.replace(/==(.+?)==/g, '**$1**').split('\n').filter((z) => !/^\|?(\s*:?-{2,}:?\s*\|)+\s*$/.test(z)).map((z) => (/^\|.*\|\s*$/.test(z) ? `- ${z.trim().replace(/^\||\|$/g, '').split('|').map((t) => t.trim()).filter(Boolean).join(': ')}` : z.replace(/^- \[ \] /, '- ☐ ').replace(/^- \[[xX]\] /, '- ☑ '))).join('\n');
}
/** Teilt langen Text an Absätzen, notfalls an Zeilen oder Wörtern. */
export function inTeile(text, hoechstens = HOECHSTENS) {
  const aus = [];
  let rest = text.trim();
  while (rest.length > hoechstens) {
    const stueck = rest.slice(0, hoechstens);
    const bei = [stueck.lastIndexOf('\n\n'), stueck.lastIndexOf('\n'), stueck.lastIndexOf(' ')].find((i) => i > hoechstens / 3) ?? hoechstens;
    aus.push(rest.slice(0, bei).trimEnd());
    rest = rest.slice(bei).trimStart();
  }
  if (rest) aus.push(rest);
  return aus;
}

/** Gibt eine Datei heraus: am iPad über das Teilen-Menü (dort stehen auch Drucken und Discord), sonst in die Downloads. Wahr, wenn sie in den Downloads liegt. */
export async function gibDatei(daten, name, endung) {
  const datei = new File([daten], `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'BrewBox'}.${endung}`, { type: daten.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) { await navigator.share({ files: [datei] }); return false; }
  const a = el('a', { href: URL.createObjectURL(datei), download: datei.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}

// ---- Als Bild: dieselben Absätze wie in der Vorschau, auf eine Leinwand gesetzt ----
const BREIT = 1080, RAND = 76, PAPIER = '#f6f0e2', TINTE = '#1d2327', LEISE = '#6b5f4c';
export async function alsBild(titel, stuecke) {
  await Promise.all(['600 40px Literata', 'italic 400 30px Literata', '400 30px Literata'].map((f) => document.fonts.load(f)));
  const c = document.createElement('canvas'), g = c.getContext('2d'), breit = BREIT - 2 * RAND, schritte = [];
  let y = RAND;
  const schrift = (gr, fett, schraeg) => `${schraeg ? 'italic ' : ''}${fett ? 650 : 400} ${gr}px Literata, Georgia, serif`;
  // Zerlegt ein Element in Wörter mit ihrer Auszeichnung und bricht sie um.
  const setze = (n, { gr = 30, x = 0, fett = false, schraeg = false, farbe = TINTE, zeile = 1.5 } = {}) => {
    const woerter = [];
    (function gehe(k, f, s) { for (const m of k.childNodes) { if (m.nodeType === 3) for (const w of m.data.split(/(\s+)/)) { if (w) woerter.push({ w: /^\s+$/.test(w) ? ' ' : w, f, s }); } else if (m.tagName === 'BR') woerter.push({ um: true }); else gehe(m, f || /^(B|MARK)$/.test(m.tagName), s || m.tagName === 'I'); } })(n, fett, schraeg);
    let cx = x;
    y += gr;
    for (const { w, f, s, um } of woerter) {
      if (um) { cx = x; y += gr * zeile; continue; }
      g.font = schrift(gr, f, s);
      const lang = g.measureText(w).width;
      if (cx + lang > breit && cx > x && w !== ' ') { cx = x; y += gr * zeile; }
      if (w === ' ' && cx === x) continue;
      const [px, py, font] = [RAND + cx, y, g.font];
      schritte.push(() => { g.font = font; g.fillStyle = farbe; g.fillText(w, px, py); });
      cx += lang;
    }
    y += gr * (zeile - 1);
  };
  const wort = (t) => el('p', {}, t);
  if (titel) { setze(wort(titel), { gr: 48, fett: true, zeile: 1.25 }); y += 14; const ly = y; schritte.push(() => { g.fillStyle = LEISE; g.fillRect(RAND, ly, breit, 3); }); y += 26; }
  for (const { name, text, bild } of stuecke) {
    if (bild) {
      const b = await holeBild(bild);
      if (b) { const q = await createImageBitmap(b.daten), f = Math.min(breit / q.width, 900 / q.height, 2), [w, h] = [q.width * f, q.height * f], oben = y; schritte.push(() => g.drawImage(q, RAND + (breit - w) / 2, oben, w, h)); y += h + 26; }
    }
    if (name && name !== titel) { setze(wort(name), { gr: 37, fett: true, zeile: 1.25 }); y += 8; }
    for (const n of alsElemente(text)) {
      if (/^(UL|OL)$/.test(n.tagName)) [...n.children].forEach((li, i) => { const oben = y, z = li.dataset.haken ? (li.dataset.haken === '1' ? '☑' : '☐') : n.tagName === 'OL' ? `${i + 1}.` : '•'; schritte.push(() => { g.font = schrift(30); g.fillStyle = LEISE; g.fillText(z, RAND + 4, oben + 30); }); setze(li, { x: 46, zeile: 1.4 }); y += 6; });
      else if (n.tagName === 'TABLE') for (const [i, tr] of [...n.rows].entries()) { const p = el('p'); [...tr.cells].forEach((z, j) => p.append(...(j ? ['  ·  '] : []), ...z.childNodes)); setze(p, { fett: !i, zeile: 1.35 }); y += 6; }
      else if (n.tagName === 'BLOCKQUOTE') { const oben = y; setze(n, { x: 30, schraeg: true }); const h = y - oben; schritte.push(() => { g.fillStyle = LEISE; g.fillRect(RAND, oben + 4, 5, h); }); }
      else setze(n, n.tagName === 'H5' ? { gr: 33, fett: true } : {});
      y += 16;
    }
    y += 22;
  }
  // Safari verträgt höchstens 16 Millionen Bildpunkte, Discord zeigt sehr lange Bilder nur winzig.
  const hoch = Math.ceil(Math.max(y - 38 + RAND, 300));
  if (hoch > 12000) throw new Error('Das wird als ein Bild zu lang. Wähl weniger aus oder kopiere den Text.');
  c.width = BREIT; c.height = hoch;
  g.fillStyle = PAPIER; g.fillRect(0, 0, BREIT, hoch);
  g.textBaseline = 'alphabetic';
  for (const s of schritte) s();
  return new Promise((ok, fehler) => c.toBlob((b) => (b ? ok(b) : fehler(new Error('Das Bild ließ sich nicht erzeugen.'))), 'image/png'));
}

/** f: oeffne(pfad), nenne(pfad, name) setzt die Überschrift für die Spieler. */
export function fuerSpielerAnsicht(f) {
  const gewaehlt = new Set(), mitBild = new Set(), wurzel = el('div', { className: 'spielerexport' });
  const liste = el('div', { className: 'exportliste' }), blatt = el('article', { className: 'spielerblatt' }), knoepfe = el('div', { className: 'chips exportknoepfe' }), meldung = el('p', { className: 'frage', role: 'status' });
  const titel = el('input', { placeholder: 'Überschrift, kann leer bleiben', 'aria-label': 'Überschrift über allem', autocomplete: 'off', 'data-k': 'exporttitel', oninput: () => zeigeBlatt() });
  let alle = [], welt = '', naechster = 0;
  const stuecke = () => alle.filter((x) => gewaehlt.has(x.pfad)).map((x) => ({ name: ueberschrift(x), text: fuerSpieler(x.roh), bild: mitBild.has(x.pfad) ? x.felder.bild : '' }));
  const alsText = () => [titel.value.trim() && `# ${titel.value.trim()}`, ...stuecke().map((s) => `${s.name && s.name !== titel.value.trim() ? `## ${s.name}\n` : ''}${fuerDiscord(s.text)}`)].filter(Boolean).join('\n\n');
  const sag = (t) => { meldung.textContent = t; };
  const dateiname = () => `${(titel.value.trim() || stuecke()[0]?.name || 'Für Spieler').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'Für Spieler'}.png`;
  const versuche = (tu) => async () => { try { sag(''); await tu(); } catch (x) { if (x?.name !== 'AbortError') sag(x?.message || 'Das hat nicht geklappt.'); } };
  function zeigeBlatt() {
    const s = stuecke(), t = titel.value.trim(), teile = inTeile(alsText()), hat = s.length > 0;
    naechster = 0;
    blatt.replaceChildren(...(hat ? [t ? el('h2', {}, t) : null, ...s.map((x) => el('section', {}, x.bild ? bildElement(x.bild, 'blattbild', '') : null, x.name && x.name !== t ? el('h3', {}, x.name) : null, ...alsElemente(x.text)))].filter(Boolean) : [el('p', { className: 'frage' }, alle.length ? 'Wähl links aus, was die Spieler bekommen.' : '')]));
    const kopiere = el('button', { className: 'haupt', disabled: !hat, 'data-k': 'kopiere', onclick: versuche(async () => {
      await navigator.clipboard.writeText(teile[naechster]);
      sag(teile.length > 1 ? `Teil ${naechster + 1} von ${teile.length} kopiert.${naechster + 1 < teile.length ? ' Füg ihn ein, dann hol den nächsten.' : ''}` : 'Kopiert. Jetzt in Discord einfügen.');
      naechster = (naechster + 1) % teile.length;
      beschrifte();
    }) });
    const beschrifte = () => { kopiere.textContent = teile.length > 1 ? `Text kopieren, Teil ${naechster + 1} von ${teile.length}` : 'Text kopieren'; };
    beschrifte();
    knoepfe.replaceChildren(...[kopiere,
      globalThis.ClipboardItem ? el('button', { disabled: !hat, 'data-k': 'bildkopie', onclick: versuche(async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': alsBild(t, s) })]); sag('Bild kopiert. Jetzt in Discord einfügen.'); }) }, 'Als Bild kopieren') : null,
      el('button', { disabled: !hat, 'data-k': 'bilddatei', onclick: versuche(async () => {
        const datei = new File([await alsBild(t, s)], dateiname(), { type: 'image/png' });
        // Auf dem iPad öffnet sich das Teilen-Menü, dort steht auch Discord.
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) { await navigator.share({ files: [datei] }); return; }
        const a = el('a', { href: URL.createObjectURL(datei), download: datei.name });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
        sag('Das Bild liegt in deinen Downloads.');
      }) }, 'Als Bild sichern'),
      el('button', { disabled: !hat, 'data-k': 'drucke', onclick: () => print() }, 'Drucken oder PDF')].filter(Boolean));
  }
  function zeigeListe() {
    const fokus = document.activeElement?.dataset?.k;
    liste.replaceChildren(...[
      alle.length ? el('div', { className: 'chips' }, el('button', { 'data-k': 'exportalle', onclick: () => { const voll = alle.every((x) => gewaehlt.has(x.pfad)); gewaehlt.clear(); if (!voll) alle.forEach((x) => gewaehlt.add(x.pfad)); male(); } }, alle.every((x) => gewaehlt.has(x.pfad)) ? 'Nichts auswählen' : 'Alles auswählen'))
        : el('p', { className: 'nichts' }, 'Noch hat keine Akte einen Text unter „Für Spieler“. Öffne eine Person, einen Ort oder einen Plot und schreib dort hinein, was die Gruppe wissen darf. Nur das erscheint hier.'),
      ...alle.map((x) => {
        const an = gewaehlt.has(x.pfad), name = ueberschrift(x), verrat = !x.felder.spielername && /[()]/.test(x.name);
        const feld = el('input', { value: name, placeholder: 'ohne Überschrift', 'aria-label': `Überschrift für die Spieler, ${x.name}`, 'data-k': `nenne:${x.pfad}`, autocomplete: 'off', onchange: () => { const w = feld.value.trim(); if (w !== name) f.nenne(x.pfad, w || '-'); }, onkeydown: (e) => { if (e.key === 'Enter') feld.blur(); } });
        return el('div', { className: `exportzeile${an ? ' an' : ''}`, 'data-art': x.art, 'data-pfad': x.pfad },
          el('button', { className: 'treffer', 'aria-pressed': String(an), 'data-k': `wahl:${x.pfad}`, 'data-art': x.art, onclick: () => { an ? gewaehlt.delete(x.pfad) : gewaehlt.add(x.pfad); male(); } }, symbol(x.art), el('span', {}, el('b', {}, x.name), el('small', {}, fuerSpieler(x.roh).replace(/\[[ xX]\]|\*+|==|[#>|]|-{2,}|^- /gm, '').replace(/\s+/g, ' ').trim().slice(0, 90))), el('span', { className: 'haken', 'aria-hidden': 'true' }, an ? '✓' : '')),
          an ? el('div', { className: 'exportmehr' }, el('label', {}, 'Überschrift für die Spieler', feld), verrat ? el('p', { className: 'hinweis' }, 'Der Name der Akte könnte etwas verraten, darum steht hier noch nichts.') : null,
            el('div', { className: 'chips' }, x.felder.bild ? el('button', { 'aria-pressed': String(mitBild.has(x.pfad)), 'data-k': `bild:${x.pfad}`, onclick: () => { mitBild.has(x.pfad) ? mitBild.delete(x.pfad) : mitBild.add(x.pfad); male(); } }, 'Bild zeigen') : null, el('button', { onclick: () => f.oeffne(x.pfad) }, 'Akte öffnen'))) : null);
      })].filter(Boolean));
    if (fokus) liste.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
  }
  const male = () => { zeigeListe(); zeigeBlatt(); };
  wurzel.append(el('h1', {}, 'Für Spieler'), el('p', { className: 'frage' }, 'Geheimnisse, Beziehungen und alles andere aus den Akten bleiben hier. Hinaus geht nur, was du rechts siehst.'), el('div', { className: 'exportspalten' }, liste, el('div', { className: 'exportrechts' }, titel, knoepfe, meldung, blatt)));
  return {
    wurzel,
    zeige(eintraege, neueWelt) {
      if (welt && neueWelt !== welt) { gewaehlt.clear(); mitBild.clear(); titel.value = ''; }
      welt = neueWelt;
      if (liste.contains(document.activeElement) && document.activeElement.matches('input')) return; // hier tippt gerade jemand
      alle = eintraege.filter((x) => fuerSpieler(x.roh));
      for (const p of gewaehlt) if (!alle.some((x) => x.pfad === p)) gewaehlt.delete(p);
      male();
    },
    waehle(pfad) { gewaehlt.clear(); gewaehlt.add(pfad); },
  };
}
