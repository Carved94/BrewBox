// Ordner und eigene Sammlungen. Beides ist dieselbe Datei (art: sammlung): erst die losen Pfade, dann je Ordner eine Überschrift mit Pfaden.
// welt/sammlung/ordner-plot.md ordnet die Sammlung „Plots“ (von: plot), dort fehlt nie ein Eintrag. Jede andere Datei ist eine eigene Sammlung und zeigt nur, was hineingelegt wurde.
// Die Einträge selbst wissen davon nichts. So darf einer in vielen Sammlungen liegen, und keine Akte ändert sich beim Aufräumen.
import { lies, schreibe, symbol, ARTEN, el } from './eintrag.js';
import { hole } from './speicher.js';
import { speichere } from './abgleich.js';
import { neuerPfad } from './haende.js';
import { sage, tue } from './zurueck.js';
import { klappeAuf, klappeOffen, klappeZu } from './klappe.js';
import { nachZeit } from './geschichte.js';

const sauber = (n) => n.replace(/[#|\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
/** [{ name, drin }], das erste Fach ohne Namen ist „Ohne Ordner“ und immer da. */
export function faecherAus(text) {
  const f = [{ name: '', drin: [] }];
  for (const z of lies(text ?? '').text.split('\n')) if (z.startsWith('## ')) f.push({ name: z.slice(3).trim(), drin: [] }); else if (z.startsWith('- ')) f.at(-1).drin.push(z.slice(2).trim());
  return f;
}
const alsText = (f) => f.map((x) => [x.name ? `## ${x.name}` : '', ...x.drin.map((p) => `- ${p}`)].filter(Boolean).join('\n')).filter(Boolean).join('\n\n');
export const ordnerPfad = (welt, k) => `${welt}/sammlung/ordner-${k}.md`;

/**
 * f: welt(), da(pfad), eigene() [{ pfad, name, roh }], alle() lebende Einträge, gehe(was, wert), zeige(), treffer(x), eingebaut [[k, name, arten]], anlegbar Arten für neue Einträge
 */
export function sammlungen(f) {
  const lese = () => { try { return new Set(JSON.parse(localStorage.getItem('brewbox-faecher') ?? '[]')); } catch { return new Set(); } }, zu = lese();
  const merke = () => { try { localStorage.setItem('brewbox-faecher', JSON.stringify([...zu])); } catch { /* geht auch ohne */ } };
  let ordnet = null, fokus = null; // ordnet: gewählte Pfade, solange geordnet wird. fokus: Feld, das nach dem Zeichnen den Strich bekommt
  const lebt = (p) => { const x = f.da(p); return x && !x.tot ? x : null; };
  const faecher = (datei) => faecherAus(lebt(datei)?.roh);
  const eingebaut = (datei) => f.eingebaut.find(([k]) => ordnerPfad(f.welt(), k) === datei) ?? null;

  /** Ändert die Fächer einer Sammlung in einem Zug. Gibt es die Datei noch nicht, entsteht sie. */
  async function aendere(tu, ...dateien) {
    const neu = []; for (const d of dateien) if (!await hole(d)) neu.push(d);
    await tue(dateien.filter((d) => !neu.includes(d)), async () => {
      for (const d of dateien) {
        const alt = (await hole(d))?.text, { felder } = alt ? lies(alt) : { felder: {} }, e = eingebaut(d), war = felder.papierkorb ? [{ name: '', drin: [] }] : faecherAus(alt);
        delete felder.papierkorb;
        await speichere(d, schreibe({ felder: { art: 'sammlung', name: e ? `Ordner in ${e[1]}` : 'Sammlung', ...(e ? { von: e[0] } : {}), ...felder }, text: alsText(tu(war, d) ?? war) }));
      }
    }, () => neu);
    f.zeige();
  }
  const heraus = (fs, pfade) => { for (const x of fs) x.drin = x.drin.filter((p) => !pfade.includes(p)); return fs; };
  const hinein = (fs, pfade, name) => {
    heraus(fs, pfade);
    let z = fs.find((x) => x.name === name);
    if (!z) fs.push(z = { name, drin: [] });
    z.drin.push(...pfade);
    return fs;
  };
  /** Legt Einträge in einen Ordner. name leer: lose, bei „Plots“ also einfach ohne Ordner. */
  async function lege(datei, pfade, name) {
    const fest = !!eingebaut(datei);
    await aendere((fs) => (fest && !name ? heraus(fs, pfade) : hinein(fs, pfade, name)), datei);
    sage(`${pfade.length === 1 ? `„${f.da(pfade[0])?.name ?? 'Eintrag'}“` : `${pfade.length} Einträge`} ${fest && !name ? 'ohne Ordner' : `in „${name || f.da(datei)?.name || 'Sammlung'}“`}`);
  }
  const frei = (fs, wunsch) => { let n = wunsch; for (let i = 2; fs.some((x) => x.name === n); i++) n = `${wunsch} ${i}`; return n; };
  async function neuerOrdner(datei, wunsch, pfade = []) {
    const n = frei(faecher(datei), sauber(wunsch) || 'Neuer Ordner');
    if (pfade.length) ordnet = new Set();
    await aendere((fs) => { if (pfade.length) hinein(fs, pfade, n); else fs.push({ name: n, drin: [] }); }, datei);
  }
  async function neueSammlung(name = 'Neue Sammlung', pfade = []) {
    const datei = neuerPfad(f.welt(), 'sammlung', name);
    await tue([], () => speichere(datei, schreibe({ felder: { art: 'sammlung', name }, text: pfade.map((p) => `- ${p}`).join('\n') })), () => [datei]);
    ordnet = new Set(); fokus = '.sammlungsname';
    await f.gehe('eigene', datei);
  }

  /** „+“: Vorhandenes suchen oder gleich neu anlegen. Bleibt offen, damit man mehrere hintereinander aufnehmen kann. */
  function aufnehmen(ev, datei, name) {
    const kennung = `fach:${datei}:${name}`, e = eingebaut(datei);
    if (klappeOffen(kennung)) return klappeZu();
    const feld = el('input', { type: 'text', placeholder: 'Name suchen oder neu eintippen', 'aria-label': 'Eintrag suchen oder neu anlegen', autocomplete: 'off' }), liste = el('div', { className: 'fachwahl' });
    const fertig = (satz) => { feld.value = ''; fuelle(); feld.focus(); sage(satz); };
    const anlegen = async (art) => {
      const n = feld.value.trim(), p = neuerPfad(f.welt(), art, n);
      if (!n) return;
      await tue([], () => speichere(p, schreibe({ felder: { art, name: n, status: 'entwurf' }, text: '' })), () => [p]);
      if (!e || name) await aendere((fs) => hinein(fs, [p], name), datei); else f.zeige();
      fertig(`„${n}“ angelegt`);
    };
    const fuelle = () => {
      const s = feld.value.trim().toLocaleLowerCase('de'), drin = new Set(faecher(datei).find((x) => x.name === name)?.drin ?? []);
      const t = !s ? [] : f.alle().filter((x) => (!e || e[2].includes(x.art)) && !drin.has(x.pfad) && [x.name, ...x.rufe].some((n) => n.toLocaleLowerCase('de').includes(s))).sort((a, b) => Number(!a.name.toLocaleLowerCase('de').startsWith(s)) - Number(!b.name.toLocaleLowerCase('de').startsWith(s)) || a.name.localeCompare(b.name, 'de')).slice(0, 6);
      liste.replaceChildren(...t.map((x) => el('button', { className: 'bezug', 'data-art': x.art, onclick: async () => { await aendere((fs) => hinein(fs, [x.pfad], name), datei); fertig(`„${x.name}“ aufgenommen`); } }, symbol(x.art), el('span', {}, x.name))),
        ...(s ? [el('p', { className: 'frage' }, `„${feld.value.trim()}“ neu anlegen als`), el('div', { className: 'chips' }, ...(e ? e[2] : f.anlegbar).map((a) => el('button', { 'data-art': a, onclick: () => anlegen(a) }, symbol(a), ARTEN[a].name)))] : []));
    };
    feld.addEventListener('input', fuelle);
    feld.addEventListener('keydown', (k) => { if (k.key === 'Enter') { k.preventDefault(); liste.querySelector('button')?.click(); } });
    klappeAuf(ev.currentTarget, kennung, 'Aufnehmen', el('b', {}, name ? `In „${name}“` : e ? `Neu in ${e[1]}` : 'In die Sammlung'), feld, liste);
  }

  /** Auswahlfeld mit allen Zielen: Ordner dieser Art und jede eigene Sammlung. */
  function zielwahl(text, eingebaute, nimm, k) {
    const ziele = [], gruppe = (titel, datei, lose) => { const namen = faecher(datei).filter((x) => x.name || lose).map((x) => x.name); return namen.length ? el('optgroup', { label: titel }, ...namen.map((n) => el('option', { value: String(ziele.push([datei, n]) - 1) }, n || 'ohne Ordner'))) : null; };
    const wahl = el('select', { 'aria-label': text, 'data-k': k, onchange: () => { const w = wahl.value; wahl.blur(); if (w === 'neu') nimm(null, ''); else nimm(...ziele[Number(w)]); } });
    wahl.append(...[el('option', { value: '', selected: true, disabled: true }, text), ...eingebaute.map((e) => gruppe(`Ordner in ${e[1]}`, ordnerPfad(f.welt(), e[0]), false)), ...f.eigene().map((s) => gruppe(s.name, s.pfad, true)), el('option', { value: 'neu' }, 'Neue Sammlung …')].filter(Boolean));
    return wahl;
  }

  const eintrag = (x) => (!ordnet ? f.treffer(x) : el('button', { className: `treffer${ordnet.has(x.pfad) ? ' gewaehlt' : ''}`, 'data-art': x.art, 'data-pfad': x.pfad, 'data-k': `w:${x.pfad}`, 'aria-pressed': String(ordnet.has(x.pfad)), onclick: () => { ordnet.has(x.pfad) ? ordnet.delete(x.pfad) : ordnet.add(x.pfad); f.zeige(); } }, symbol(x.art), el('span', {}, el('b', {}, x.name), el('small', {}, ARTEN[x.art].name)), el('span', { className: 'haken', 'aria-hidden': 'true' }, ordnet.has(x.pfad) ? '✓' : '')));

  /** Die Knopfreihe unter dem Titel und, beim Ordnen, was mit der Auswahl geschieht. */
  function leiste(datei, fs, xs) {
    const e = eingebaut(datei), namen = fs.slice(1).map((x) => x.name), gewaehlt = ordnet ? xs.filter((x) => ordnet.has(x.pfad)).map((x) => x.pfad) : [];
    const alle = namen.map((n) => `${datei}|${n}`), zuAlle = alle.length > 0 && alle.every((k) => zu.has(k));
    const nach = async (n) => { ordnet = new Set(); await lege(datei, gewaehlt, n); };
    return el('div', { className: `fachleiste${ordnet ? ' ordnet' : ''}` }, el('div', { className: 'chips' },
      el('button', { 'data-k': 'ordnen', 'aria-pressed': String(!!ordnet), className: ordnet ? 'haupt' : '', onclick: () => { ordnet = ordnet ? null : new Set(); f.zeige(); } }, ordnet ? 'Fertig' : 'Ordnen'),
      el('button', { 'data-k': 'neuerordner', onclick: () => { ordnet ??= new Set(); const n = frei(fs, 'Neuer Ordner'); fokus = `[data-fach="${CSS.escape(n)}"] .fachname`; neuerOrdner(datei, n); } }, '+ Ordner'),
      e ? null : el('button', { 'data-k': 'aufnehmen', onclick: (ev) => aufnehmen(ev, datei, '') }, '+ Eintrag'),
      namen.length > 1 ? el('button', { className: 'leise', 'data-k': 'allezu', onclick: () => { for (const k of alle) zuAlle ? zu.delete(k) : zu.add(k); merke(); f.zeige(); } }, zuAlle ? 'Alle aufklappen' : 'Alle zuklappen') : null),
    ordnet ? el('div', { className: 'chips fachziele' }, el('span', { role: 'status' }, gewaehlt.length ? `${gewaehlt.length} gewählt, ab in` : 'Einträge antippen oder in einen Ordner ziehen.'),
      ...(gewaehlt.length ? [...namen.map((n) => el('button', { 'data-k': `nach:${n}`, onclick: () => nach(n) }, n)), el('button', { 'data-k': 'nachneu', onclick: () => { const n = frei(fs, 'Neuer Ordner'); fokus = `[data-fach="${CSS.escape(n)}"] .fachname`; neuerOrdner(datei, n, gewaehlt); } }, 'Neuer Ordner …'), el('button', { className: 'leise', 'data-k': 'nach:', onclick: () => nach('') }, 'Ohne Ordner'),
        zielwahl('Andere Sammlung …', [], async (d, n) => { ordnet = new Set(); if (d) await lege(d, gewaehlt, n); else await neueSammlung('Neue Sammlung', gewaehlt); }, 'andere'),
        e ? null : el('button', { className: 'leise', 'data-k': 'herausnehmen', title: 'Die Einträge selbst bleiben erhalten', onclick: () => { ordnet = new Set(); aendere((y) => heraus(y, gewaehlt), datei); } }, 'Herausnehmen')] : [])) : null);
  }
  /** Die Ordner mit ihren Einträgen. xs: was nach dem Filtern übrig ist, gefiltert: dann verschwinden leere Ordner. */
  function fachliste(datei, xs, gefiltert) {
    const fs = faecher(datei), da = new Map(xs.map((x) => [x.pfad, x])), e = eingebaut(datei), verteilt = new Set(fs.slice(1).flatMap((x) => x.drin)), namen = fs.slice(1).map((x) => x.name);
    const listen = (ys) => el('div', { className: 'listen' }, ...ys.map(eintrag)), setze = (tu) => aendere(tu, datei);
    const ohne = xs.filter((x) => !verteilt.has(x.pfad));
    const fach = (x, i) => {
      const ys = xs.filter((y) => x.drin.includes(y.pfad)), k = `${datei}|${x.name}`;
      if (gefiltert && !ys.length) return null;
      const ruecke = (um) => setze((y) => { const n = y.findIndex((v) => v.name === x.name); [y[n], y[n + um]] = [y[n + um], y[n]]; });
      const name = el('input', { className: 'fachname', value: x.name, 'data-k': `fn:${x.name}`, 'aria-label': 'Name des Ordners', autocomplete: 'off', onkeydown: (ev) => { if (ev.key === 'Enter') name.blur(); }, onchange: () => {
        const n = sauber(name.value); if (!n || n === x.name) { name.value = x.name; return; }
        if (zu.delete(k)) { zu.add(`${datei}|${n}`); merke(); }
        setze((y) => { const v = y.find((w) => w.name === x.name); if (v) v.name = frei(y, n); });
      } });
      const offen = !zu.has(k), falte = () => { offen ? zu.add(k) : zu.delete(k); merke(); f.zeige(); };
      return el('section', { className: 'fach', 'data-datei': datei, 'data-fach': x.name }, el('div', { className: 'fachkopf' },
        el('button', { className: 'fachfalte', 'data-k': `ff:${x.name}`, 'aria-expanded': String(offen), 'aria-label': `${x.name} ${offen ? 'zuklappen' : 'aufklappen'}`, onclick: falte }, el('i', { 'aria-hidden': 'true' }, offen ? '▾' : '▸'), ordnet ? null : el('b', {}, x.name), ordnet ? null : el('small', {}, String(ys.length))),
        ...(ordnet ? [name, el('button', { className: 'rueckt', 'data-k': `fh:${x.name}`, 'aria-label': `${x.name} nach oben`, disabled: !i, onclick: () => ruecke(-1) }, '↑'), el('button', { className: 'rueckt', 'data-k': `fr:${x.name}`, 'aria-label': `${x.name} nach unten`, disabled: i === namen.length - 1, onclick: () => ruecke(1) }, '↓'),
          el('button', { className: 'leise', 'data-k': `fl:${x.name}`, title: 'Nur der Ordner verschwindet, die Einträge bleiben', onclick: () => setze((y) => { const n = y.findIndex((v) => v.name === x.name), [v] = y.splice(n, 1); if (!e) y[0].drin.push(...v.drin); }) }, 'Auflösen')]
          : [el('button', { className: 'fachplus', 'data-k': `fp:${x.name}`, 'aria-label': `In ${x.name} aufnehmen`, title: 'Aufnehmen oder neu anlegen', onclick: (ev) => aufnehmen(ev, datei, x.name) }, '+')])),
      offen ? (ys.length ? listen(ys) : el('p', { className: 'nichts' }, 'Noch leer.')) : null);
    };
    return [...fs.slice(1).map(fach), ohne.length ? (namen.length ? el('section', { className: 'fach lose', 'data-datei': datei, 'data-fach': '' }, el('div', { className: 'fachkopf' }, el('b', {}, 'Ohne Ordner'), el('small', {}, String(ohne.length))), listen(ohne)) : listen(ohne)) : null].filter(Boolean);
  }
  /** Eine eigene Sammlung als ganze Seite. */
  function seite(datei) {
    const s = lebt(datei);
    if (!s) return [el('h1', { className: 'listentitel' }, 'Diese Sammlung gibt es nicht mehr')];
    const xs = [...new Set(faecher(datei).flatMap((x) => x.drin))].map(lebt).filter(Boolean).sort((a, b) => nachZeit(a, b) || a.name.localeCompare(b.name, 'de', { numeric: true }));
    const name = el('input', { className: 'sammlungsname', value: s.name, 'data-k': 'sammlungsname', 'aria-label': 'Name der Sammlung', autocomplete: 'off', onkeydown: (ev) => { if (ev.key === 'Enter') name.blur(); }, onchange: () => { const n = sauber(name.value); if (n) tue([datei], async () => { const l = lies((await hole(datei)).text); l.felder.name = n; await speichere(datei, schreibe(l)); }); } });
    return [ordnet ? el('div', { className: 'listentitel' }, name, el('button', { className: 'leise', 'data-k': 'sammlungweg', title: 'In den Papierkorb. Die Einträge darin bleiben.', onclick: async () => { ordnet = null; await tue([datei], async () => { const l = lies((await hole(datei)).text); l.felder.papierkorb = new Date().toLocaleDateString('sv'); await speichere(datei, schreibe(l)); }); f.gehe('sammlung', 'alle'); } }, 'Sammlung löschen'))
      : el('h1', { className: 'listentitel' }, s.name, el('small', {}, String(xs.length))), leiste(datei, faecher(datei), xs),
    ...fachliste(datei, xs, false), xs.length ? null : el('p', { className: 'nichts' }, 'Noch leer. „+ Eintrag“ nimmt auf, was es schon gibt, oder legt Neues an. Es bleibt auch in seiner gewohnten Liste.')].filter(Boolean);
  }
  /** Rechts in der Akte: wo der Eintrag liegt und wohin er noch könnte. */
  function block(x) {
    const e = f.eingebaut.filter(([, , arten]) => arten.includes(x.art)), orte = [];
    for (const [k, n] of e) { const d = ordnerPfad(f.welt(), k); for (const y of faecher(d).slice(1)) if (y.drin.includes(x.pfad)) orte.push([d, `${n}: ${y.name}`, () => f.gehe('sammlung', k)]); }
    for (const s of f.eigene()) for (const y of faecher(s.pfad)) if (y.drin.includes(x.pfad)) orte.push([s.pfad, y.name ? `${s.name}: ${y.name}` : s.name, () => f.gehe('eigene', s.pfad)]);
    return [el('hr'), el('h2', {}, 'Sammlungen'), orte.length ? el('ul', { className: 'bereit fachorte' }, ...orte.map(([d, t, hin]) => el('li', {}, el('button', { className: 'leise', 'data-k': `fo:${d}`, onclick: hin }, t), el('button', { className: 'loesen', 'aria-label': `Aus ${t} nehmen`, onclick: () => aendere((y) => heraus(y, [x.pfad]), d) }, '✕')))) : null,
      zielwahl('In Ordner oder Sammlung …', e, (d, n) => (d ? lege(d, [x.pfad], n) : neueSammlung('Neue Sammlung', [x.pfad])), 'insfach')].filter(Boolean);
  }
  return {
    seite, block, leiste, fachliste, faecher, neueSammlung,
    anzahl: (datei) => new Set(faecher(datei).flatMap((x) => x.drin).filter(lebt)).size,
    ordnet: () => !!ordnet,
    /** Beim Wechsel der Seite endet das Ordnen. */
    verlasse() { if (!fokus) ordnet = null; },
    nachZeichnen(wurzel) { if (!fokus) return; const z = wurzel.querySelector(fokus); if (z) { fokus = null; z.focus(); z.select(); } },
    /** Ziehen: alles Gewählte kommt mit, wenn das Gezogene dazugehört. */
    async fallen(fach, pfad) { const p = ordnet?.has(pfad) ? [...ordnet] : [pfad]; if (ordnet) ordnet = new Set(); await lege(fach.dataset.datei, p, fach.dataset.fach); },
  };
}
