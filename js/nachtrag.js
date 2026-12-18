// Nachtrag: Nach dem Abend fragt das Programm je Karte, was passiert ist. Erst hier ändert sich eine Akte.
import { hole, sichtbare, angabe, setzeAngabe } from './speicher.js';
import { speichere } from './abgleich.js';
import { ARTEN, artVon, lies, schreibe, symbol, el } from './eintrag.js';
import { feldWert, setzeFeld, felderVon, VORLAGEN } from './akte.js';
import { gefallenePersonen } from './kampf.js';
import { holeLage } from './zeit.js';
import { dabeigewesen, neuerAbend, weltDesAbends } from './abend.js';
import { mitgehende, setzeArchiv, tischPlaymat } from './haende.js';

export const ZUSTAENDE = ['verwundet', 'geflohen', 'gefangen', 'verstorben'];
const tagDeutsch = (t) => t.split('-').reverse().join('.');
const geheimnisse = (text) => text.split('\n').map((z) => z.replace(/^- /, '').trim()).filter(Boolean).map((z) => { const m = z.match(/^\*\*Enthüllt:\*\* ?(.*)$/); return { text: m ? m[1] : z, enthuellt: !!m }; });

/** Baut das Formular in `wurzel`. Entwürfe überstehen das Neuladen, geschrieben wird erst mit „Abend abschließen“. */
export async function nachtrag(wurzel, { zu }) {
  const tag = (await angabe('beginn')) || new Date().toLocaleDateString('sv'), entwurf = (await angabe('nachtrag')) ?? {};
  const da = new Map((await sichtbare()).map((e) => [e.pfad, { pfad: e.pfad, felder: lies(e.text).felder, text: e.text }]));
  const reihe = ['szene', 'handout', 'sc', 'person', 'ort', 'fraktion', 'plot', 'lore', 'geschichte', 'notiz', 'landkarte'];
  const karten = (await dabeigewesen()).map((p) => da.get(p)).filter((x) => x && reihe.includes(artVon(x.felder))).map((x) => ({ ...x, art: artVon(x.felder) })).sort((a, b) => reihe.indexOf(a.art) - reihe.indexOf(b.art) || a.felder.name.localeCompare(b.felder.name, 'de'));
  const gefallen = new Set(await gefallenePersonen((p) => da.get(p)?.text));
  let uhr = null;
  const merke = () => { clearTimeout(uhr); uhr = setTimeout(() => setzeAngabe('nachtrag', entwurf), 300); };
  const e = (p) => (entwurf[p] ??= { text: '', zustand: null, enthuellt: [] });
  const gesamt = el('textarea', { rows: 4, placeholder: 'Der Abend in ein paar Sätzen', 'aria-label': 'Der Abend in ein paar Sätzen', 'data-k': 'nabend', value: entwurf.abend ?? '', oninput: () => { entwurf.abend = gesamt.value; merke(); } });
  const hinaus = el('textarea', { rows: 3, placeholder: 'Was die Gruppe nachlesen darf', 'aria-label': 'Zusammenfassung für die Spieler', value: entwurf.spieler ?? '', oninput: () => { entwurf.spieler = hinaus.value; merke(); } });
  const ansteht = el('textarea', { rows: 3, 'data-k': 'nsteht', placeholder: 'Wo geht es weiter, was ist versprochen, was rückt näher?', 'aria-label': 'Was steht an?', value: entwurf.steht ?? '', oninput: () => { entwurf.steht = ansteht.value; merke(); } });
  const karte = (x) => {
    const feld = el('textarea', { rows: 1, placeholder: 'Was ist passiert?', 'aria-label': `Was ist mit ${x.felder.name} passiert?`, value: entwurf[x.pfad]?.text ?? '', oninput: () => { e(x.pfad).text = feld.value; feld.style.height = 'auto'; feld.style.height = `${feld.scrollHeight + 2}px`; merke(); } });
    const bisher = x.felder.zustand ?? '', zustaende = el('div', { className: 'chips', role: 'group', 'aria-label': `Was gilt jetzt für ${x.felder.name}?` });
    const male = () => zustaende.replaceChildren(...['', ...ZUSTAENDE].map((z) => el('button', { 'aria-pressed': String((entwurf[x.pfad]?.zustand ?? bisher) === z), onclick: () => { e(x.pfad).zustand = z; merke(); male(); } }, z || 'wohlauf')));
    const lebt = x.art === 'person' || x.art === 'sc';
    if (lebt) male();
    const offen = geheimnisse(feldWert(x.text, 'seite:Geheimnisse')).filter((g) => !g.enthuellt);
    const n = entwurf[x.pfad], begonnen = !!n && (!!n.text || n.zustand != null || n.enthuellt.length > 0);
    return el('details', { className: 'nachkarte', 'data-pfad': x.pfad, open: begonnen || gefallen.has(x.pfad) }, el('summary', { 'data-art': x.art }, symbol(x.art), x.felder.name, gefallen.has(x.pfad) ? el('span', { className: 'gmarke tot' }, 'im Kampf besiegt') : null), feld, lebt ? zustaende : null,
      ...offen.map((g) => { const b = el('button', { className: 'geheimwahl', 'aria-pressed': String(!!entwurf[x.pfad]?.enthuellt?.includes(g.text)), onclick: () => { const l = e(x.pfad).enthuellt, i = l.indexOf(g.text); i < 0 ? l.push(g.text) : l.splice(i, 1); b.setAttribute('aria-pressed', String(i < 0)); merke(); } }, el('span', { className: 'haken', 'aria-hidden': 'true' }), el('span', {}, `Die Spieler wissen jetzt: ${g.text.replace(/\*+|==/g, '')}`)); return b; }));
  };
  const meldung = el('p', { className: 'frage', role: 'status' });
  async function schliesse() {
    knopf.disabled = true;
    const datum = tagDeutsch(tag), zeilen = [];
    for (const x of karten) {
      const n = entwurf[x.pfad], t = (await hole(x.pfad))?.text;
      if (!n || !t) continue;
      const passiert = n.text.trim().replace(/\s*\n\s*/g, ' '), zustand = n.zustand != null && n.zustand !== (lies(t).felder.zustand ?? '') ? n.zustand : null;
      let neu = t;
      const satz = [passiert, zustand != null && `Jetzt ${zustand || 'wohlauf'}.`].filter(Boolean).join(' ');
      if (satz) {
        const k = VORLAGEN[x.art]?.some((v) => v.k === 'seite:Chronik') ? 'seite:Chronik' : felderVon(t)[0].k === 'ganz' ? 'ganz' : 'seite:Chronik', alt = feldWert(neu, k);
        neu = setzeFeld(neu, k, `${alt}${alt ? (k === 'ganz' || !/(^|\n)- [^\n]*$/.test(alt) ? '\n\n' : '\n') : ''}- **${datum}:** ${satz}`);
        zeilen.push(`- **${x.felder.name}:** ${satz}`);
      }
      if (zustand != null) neu = setzeFeld(neu, 'kopf:zustand', zustand);
      if (n.enthuellt.length) {
        const alt = geheimnisse(feldWert(neu, 'seite:Geheimnisse'));
        neu = setzeFeld(neu, 'seite:Geheimnisse', alt.map((g) => `- ${g.enthuellt || n.enthuellt.includes(g.text) ? '**Enthüllt:** ' : ''}${g.text}`).join('\n'));
        for (const g of n.enthuellt) zeilen.push(`- **Enthüllt, ${x.felder.name}:** ${g}`);
      }
      if (neu !== t) await speichere(x.pfad, neu);
    }
    // Das Protokoll bleibt, wie es ist, auch wenn sich die Akten später ändern.
    const welt = await weltDesAbends();
    let pfad = `${welt}/protokoll/${tag}.md`;
    for (let i = 2; await hole(pfad); i++) pfad = `${welt}/protokoll/${tag}-${i}.md`;
    const text = [entwurf.abend?.trim(), entwurf.steht?.trim() && `## Was ansteht\n\n${entwurf.steht.trim().replace(/^#{1,6} +(.+)$/gm, '**$1**')}`, entwurf.spieler?.trim() && `## Für Spieler\n\n${entwurf.spieler.trim().replace(/^#{1,6} +(.+)$/gm, '**$1**')}`, (zeilen.length || karten.length) && (entwurf.spieler?.trim() || entwurf.steht?.trim()) && '## Für dich', zeilen.length ? `### Was passiert ist\n\n${zeilen.join('\n')}` : '', karten.length ? `### Wer und was dabei war\n\n${karten.map((x) => `- ${x.felder.name}`).join('\n')}` : ''].filter(Boolean).join('\n\n');
    await speichere(pfad, schreibe({ felder: { art: 'protokoll', name: `Abend vom ${datum}`, tag, welttag: (await holeLage(welt)).k.tag }, text }));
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
  wurzel.replaceChildren(el('div', { className: 'nachkopf' }, el('h2', {}, `Nachtrag, ${tagDeutsch(tag)}`), el('button', { onclick: zu }, 'Später weiter')),
    el('div', { className: 'nachinhalt' }, el('p', { className: 'frage' }, 'Drei Antworten genügen. Alles andere kann leer bleiben.'), el('label', {}, 'Was ist passiert?'), gesamt, el('label', {}, 'Was wissen die Spieler jetzt?'), hinaus, el('p', { className: 'frage' }, 'Nur dieser Text steht danach unter „Für Spieler“ bereit.'), el('label', {}, 'Was steht an?'), ansteht, el('p', { className: 'frage' }, 'Das liegt beim nächsten Vorbereiten oben.'),
      ...(karten.length ? [el('h3', { className: 'nachmehr' }, 'Wenn du noch magst: einzelne Karten'), el('p', { className: 'frage' }, 'Antippen öffnet. Was du einträgst, steht danach in der Chronik der Akte.'), ...karten.map(karte)] : [el('p', { className: 'nichts' }, 'Heute lag noch keine Karte auf dem Tisch.')]), el('div', { className: 'nachfuss' }, matte ? el('label', { className: 'archivwahl', title: 'Verschwindet samt ihren Händen aus allen Listen und lässt sich jederzeit zurückholen.' }, inArchiv, `„${matte.felder.name || 'Playmat'}“ ins Archiv legen`) : null, meldung, knopf)));
  wurzel.querySelectorAll('.nachkarte textarea').forEach((f) => { if (f.value) { f.style.height = `${f.scrollHeight + 2}px`; } });
}
