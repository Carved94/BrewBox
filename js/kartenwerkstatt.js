// Der Baukasten für Karten und Handouts. Links die Vorschau, rechts die Teile. Gespeichert wird erst auf Knopfdruck.
import { el } from './eintrag.js';
import { MM } from './satz.js';
import { ACHSEN, ENTWUERFE, FARBFELDER, SCHRIFT, SCHRIFTFELDER, STILFELDER, istDunkel, kontrast, ladeSchriften, setzeHandout, setzeKarte, setzeRuecken, stoffAus } from './kartenstil.js';

// Erfundene Beispiele. Echte Einträge kommen aus der Druckliste dazu.
const PROBEN = {
  waffe: { knopf: 'Waffe', name: 'Möwenklinge', art: 'Primärwaffe, Rang 2', zeichnung: 'waffe', werte: [['Schaden', 'W8+3 phy'], ['Distanz', 'unmittelbar'], ['Attribut', 'Geschick'], ['Führung', 'einhändig']], text: '**Salzbiss.** Die Klinge rostet nie. Markiere 1 Stress: Bis zum Ende der Szene hören alle Möwen in weiter Distanz auf deinen Pfiff.\n\n*Ein Lotse gab sie her, um eine Schuld zu bezahlen. Er hat nie gesagt, welche.*' },
  lang: { knopf: 'Langer Text', name: 'Logbuch der Wellenbraut', art: 'Gegenstand', zeichnung: 'gegenstand', werte: [], text: 'Ein dickes Buch in gewachstem Leder, an den Ecken mit Messing beschlagen. Die Seiten sind vom Salz gewellt, und das meiste ist in einer Kurzschrift verfasst, die nur der alte Steuermann kannte.\n\n**Entziffern.** Einmal pro langer Rast kannst du im Logbuch arbeiten. Du erfährst einen Ort, eine Uhrzeit oder einen Namen. Setzt du dieses Wissen bei einem Wurf ein, hast du einen Vorteil.' },
  kurz: { knopf: 'Kurzer Text', name: 'Nebelöl', art: 'Verbrauchsgut', zeichnung: 'verbrauchsgut', werte: [], text: 'Brennt eine Stunde lang. In seinem Schein weicht der Nebel drei Schritte zurück.' },
  person: { knopf: 'Person', name: 'Jorun Brandt', art: 'Person', zeichnung: 'person', kennung: 'person', werte: [], text: 'Wirt im Schiefen Krug. Spricht tief und langsam und lacht nie zuerst. Er poliert immer denselben Krug.' },
  ort: { knopf: 'Ort', name: 'Zum schiefen Krug', art: 'Ort', zeichnung: 'ort', kennung: 'ort', werte: [], text: 'Warmes Licht, nasser Hund, kalter Rauch. Die Kellertür ist neu, alles andere ist alt.' },
};
const BLAETTER = {
  Brief: { name: 'An die Fremden im Gasthaus', text: 'Ihr seid seit zwei Nächten in unserer Stadt, und man spricht von euch. Ich ziehe es vor, mir selbst ein Bild zu machen.\n\nKommt heute nach Einbruch der Dunkelheit in mein Haus. Es wird einen Tisch geben, ein Feuer und Antworten auf wenigstens eine eurer Fragen.\n\nKommt ohne Waffen. Sagt dem Wirt nicht, wohin ihr geht.\n\nEine Freundin, vielleicht' },
  Plakat: { name: 'Das große Lichterfest', zeichnung: 'sonne', text: 'Morgen zur Mittagsstunde am Hafen.\n\n**Jeder hat zu erscheinen. Jeder hat sich zu freuen.**\n\nGezeichnet: das Hafenamt' },
  Tagebuch: { name: 'Dritte Nacht', text: 'Das Licht auf der anderen Seite der Bucht ist wieder da. Ich habe es gezählt: elf Atemzüge hell, dann elf dunkel. Niemand im Dorf will es gesehen haben.\n\nHeute lag der Schlüssel nicht mehr unter der Diele. Die Diele war sauber. Alles andere hier ist voller Staub.' },
  Inschrift: { name: '', text: 'Hier ging die Wellenbraut unter.\n\nElf Hände hielten das Seil.\nElf Namen stehen im Stein.\n\nWir zählen weiter.' },
};
const LAGER = 'brewbox-kartenwerkstatt';

/** f: stile() alle Entwürfe, liste() gewählte Einträge aus dem Druck, welt(), lege(pfad|null, felder) speichert und liefert den Pfad, weg(pfad), zurueck(id) */
export function kartenwerkstatt(f) {
  const z = { start: 'nachtpapier', c: null, probe: 'waffe', blatt: 'Brief', ...(() => { try { return JSON.parse(localStorage.getItem(LAGER)) ?? {}; } catch { return {}; } })() };
  let schritte = [], eigen = null, lauf = 0, wartet = false, zieht = false; // zieht: der Farbregler ist offen, das gilt als ein Schritt
  const schau = el('div', { className: 'ksschau' }), regler = el('div', { className: 'ksregler' }), urteil = el('p', { className: 'ksurteil', role: 'status' }), meldung = el('p', { className: 'frage', role: 'status' });
  const flaechen = ['Vorderseite', 'Rückseite', 'Handout', 'Zweites Handout'].map((n, i) => { const c = el('canvas', { role: 'img', 'aria-label': n }); c.width = i < 2 ? 744 : 874; c.height = i < 2 ? 1039 : 1240; return c; });
  schau.append(...flaechen);
  const wurzel = el('section', { className: 'kartenwerkstatt' }, el('div', { className: 'kskopf' }, el('h1', {}, 'Karten gestalten'), el('button', { 'data-k': 'ks:zurueck', onclick: () => f.zurueck(gleich() ? z.start : null) }, 'Zurück zum Drucken')), el('div', { className: 'ksspalten' }, schau, regler));
  const stilVon = (id) => f.stile().find((s) => s.id === id) ?? ENTWUERFE[0], istEigen = () => z.start.includes('/') && f.stile().some((s) => s.id === z.start);
  const gleich = () => { const s = stilVon(z.start); return STILFELDER.every((k) => s[k] === z.c[k]); };
  const sichere = () => { try { localStorage.setItem(LAGER, JSON.stringify(z)); } catch { /* geht auch ohne */ } };
  const merke = () => { schritte.push(JSON.stringify([z.start, z.c])); schritte = schritte.slice(-60); };
  const setzeTeil = (k, w) => { merke(); z.c = { ...z.c, [k]: w }; male(); };
  const beginne = (id) => { merke(); z.start = id; z.c = { ...stilVon(id) }; meldung.textContent = ''; male(); };
  const wahl = (name, werte, jetzt, tu, k) => el('div', { className: 'chips', role: 'group', 'aria-label': name }, ...werte.map(([w, t]) => el('button', { 'aria-pressed': String(w === jetzt), 'data-k': `ks:${k}:${w}`, onclick: () => tu(w) }, t)));
  const echte = () => f.liste().filter((x) => x.art !== 'handout').slice(0, 6), blaetter = () => f.liste().filter((x) => x.art === 'handout').slice(0, 4);
  const stoff = () => { const x = echte().find((y) => y.pfad === z.probe); return x ? stoffAus(x) : PROBEN[z.probe] ?? PROBEN.waffe; };
  const blattStoff = (b) => { const x = blaetter().find((y) => y.pfad === b); return x ? stoffAus(x) : { werte: [], ...(BLAETTER[b] ?? BLAETTER.Brief), sorte: BLAETTER[b] ? b : 'Brief' }; };

  async function maleSchau() {
    if (wartet) return; // Farbregler melden sich sehr oft. Es zählt nur der letzte Stand.
    wartet = true; await new Promise((ok) => requestAnimationFrame(ok)); wartet = false;
    const nr = ++lauf, c = z.c, o = { eigenes: eigen };
    try {
      await ladeSchriften(c);
      const zweites = z.blatt === 'Plakat' ? 'Brief' : 'Plakat';
      const [karte, ruecken, b1, b2] = await Promise.all([setzeKarte(stoff(), c, o), setzeRuecken(c, f.welt()), setzeHandout(blattStoff(z.blatt), c, 148, 210, o), setzeHandout(blattStoff(zweites), c, 148, 210, o)]);
      if (nr !== lauf) return;
      [karte.vorn, karte.hinten ?? ruecken, b1.seiten[0], b2.seiten[0]].forEach((m, i) => { const k = flaechen[i], g = k.getContext('2d'), n = k.width / ((i < 2 ? 63 : 148) * MM); g.setTransform(n, 0, 0, n, 0, 0); g.textBaseline = 'alphabetic'; m(g, 0, 0); });
      const kon = kontrast(c.grund, c.tinte), zahl = (x, n) => x.toLocaleString('de', { maximumFractionDigits: n }), rat = [kon < 4.5 && 'Text und Papier liegen zu nah beieinander, am Tisch liest das niemand.', karte.gekuerzt && 'Der Text passt nicht ganz auf die Karte.', !karte.gekuerzt && karte.pt < 7 && 'Die Schrift ist sehr klein. Ein anderer Aufbau oder eine schmalere Schrift hilft.', karte.ohneBild && 'Für das Bild war neben dem Text kein Platz.', istDunkel(c) && 'Dunkles Papier kostet viel Tinte.'].filter(Boolean);
      urteil.replaceChildren(el('b', {}, `Kartentext ${zahl(karte.pt, 2)} pt, Kontrast ${zahl(kon, 1)} zu 1. `), rat.join(' ') || 'Gut lesbar.');
      schau.dataset.fertig = String(nr);
    } catch (x) { if (nr === lauf) urteil.textContent = `Die Vorschau hat nicht geklappt: ${x?.message ?? x}`; }
  }
  const bilddatei = el('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Bild zum Ausprobieren', onchange: () => { const [d] = bilddatei.files; bilddatei.value = ''; if (d) { eigen = d; male(); } } });
  function mischen() {
    const eins = (a) => a[Math.floor(Math.random() * a.length)], s = eins(ENTWUERFE), t = eins(ENTWUERFE);
    merke();
    z.c = { ...z.c, ...Object.fromEntries(Object.entries(ACHSEN).map(([k, a]) => [k, eins(Object.keys(a.werte))])), ...Object.fromEntries(Object.keys(SCHRIFTFELDER).map((k) => [k, t[k]])), ...Object.fromEntries(Object.keys(FARBFELDER).map((k) => [k, s[k]])) };
    male();
  }
  async function speichern(neu) {
    const feld = regler.querySelector('#ksname'), name = feld.value.trim(), alt = !neu && istEigen() ? z.start : null;
    if (!name) { meldung.textContent = 'Gib dem Entwurf einen Namen.'; feld.focus(); return; }
    if (f.stile().some((s) => s.name.toLocaleLowerCase('de') === name.toLocaleLowerCase('de') && s.id !== alt)) { meldung.textContent = `„${name}“ gibt es schon. Nimm einen anderen Namen.`; feld.focus(); feld.select(); return; }
    const basis = stilVon(z.start).basis ?? stilVon(z.start).id, pfad = await f.lege(alt, { name, basis, ...Object.fromEntries(STILFELDER.map((k) => [k, z.c[k]])) });
    z.start = pfad; z.c = { ...z.c, id: pfad, basis, name }; z.name = name; schritte = []; male();
    meldung.textContent = `„${name}“ ist gespeichert und steht jetzt beim Drucken zur Wahl.`;
  }
  function maleRegler() {
    const fokus = document.activeElement?.dataset?.k, c = z.c, eigene = f.stile().filter((s) => s.id.includes('/')), geaendert = !gleich(), mein = istEigen();
    const gruppe = (t, ...k) => el('div', {}, el('h2', {}, t), ...k);
    const name = regler.querySelector('#ksname'), tippt = name && document.activeElement === name;
    const namensfeld = tippt ? name : el('input', { id: 'ksname', 'data-k': 'ks:name', autocomplete: 'off', placeholder: 'Name des Entwurfs', 'aria-label': 'Name des Entwurfs', value: mein ? stilVon(z.start).name : z.name && !f.stile().some((s) => s.name === z.name) ? z.name : '', oninput: (ev) => { z.name = ev.target.value; sichere(); } });
    const probe = echte(), blatt = blaetter();
    regler.replaceChildren(...[
      gruppe('Ausgangspunkt', wahl('Ausgangspunkt', [...ENTWUERFE, ...eigene].map((s) => [s.id, s.name]), z.start, beginne, 'start')),
      gruppe('Karte zum Ansehen', wahl('Karte zum Ansehen', [...Object.entries(PROBEN).map(([k, p]) => [k, p.knopf]), ...probe.map((x) => [x.pfad, x.name])], z.probe, (w) => { z.probe = w; male(); }, 'probe')),
      gruppe('Handout zum Ansehen', wahl('Handout zum Ansehen', [...Object.keys(BLAETTER).map((k) => [k, k]), ...blatt.map((x) => [x.pfad, x.name])], z.blatt, (w) => { z.blatt = w; male(); }, 'blatt')),
      ...Object.entries(ACHSEN).map(([k, a]) => gruppe(a.name, wahl(a.name, Object.entries(a.werte), c[k], (w) => setzeTeil(k, w), k))),
      gruppe('Schriften', el('div', { className: 'ksfelder' }, ...Object.entries(SCHRIFTFELDER).map(([k, t]) => el('label', {}, t, el('select', { 'data-k': `ks:schrift:${k}`, onchange: (ev) => setzeTeil(k, ev.target.value) }, ...Object.entries(SCHRIFT).map(([w, s]) => el('option', { value: w, selected: w === c[k] }, s[0]))))))),
      gruppe('Farben', el('div', { className: 'ksfelder' }, ...Object.entries(FARBFELDER).map(([k, t]) => el('label', {}, t, el('input', { type: 'color', value: c[k], 'data-k': `ks:farbe:${k}`, oninput: (ev) => { if (!zieht) merke(); zieht = true; z.c = { ...z.c, [k]: ev.target.value }; maleSchau(); }, onchange: () => { zieht = false; male(); } }))))),
      el('div', { className: 'chips' }, el('button', { 'data-k': 'ks:bild', onclick: () => bilddatei.click() }, 'Eigenes Bild probieren'), eigen ? el('button', { 'data-k': 'ks:bildweg', onclick: () => { eigen = null; male(); } }, 'Eigenes Bild entfernen') : null, bilddatei),
      urteil,
      el('div', { className: 'chips' }, el('button', { 'data-k': 'ks:rueck', disabled: !schritte.length, onclick: () => { [z.start, z.c] = JSON.parse(schritte.pop()); male(); } }, 'Schritt zurück'), el('button', { 'data-k': 'ks:mischen', onclick: mischen }, 'Zufällig mischen')),
      gruppe(mein ? 'Dein Entwurf' : 'Als eigenen Entwurf speichern', namensfeld, el('div', { className: 'chips' }, el('button', { className: 'haupt', 'data-k': 'ks:speichern', onclick: () => speichern(false) }, 'Speichern'), mein ? el('button', { 'data-k': 'ks:neu', onclick: () => speichern(true) }, 'Als neuen speichern') : null, mein ? el('button', { className: 'leise', 'data-k': 'ks:weg', onclick: async () => { const n = stilVon(z.start).name; await f.weg(z.start); z.start = z.c.basis ?? 'nachtpapier'; z.c = { ...stilVon(z.start) }; male(); meldung.textContent = `„${n}“ liegt im Papierkorb. „Rückgängig“ unten links holt ihn zurück.`; } }, 'Löschen') : null), geaendert ? el('p', { className: 'frage' }, 'Noch nicht gespeichert.') : null, meldung),
    ]);
    if (fokus && !regler.contains(document.activeElement)) regler.querySelector(`[data-k="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
  }
  function male() { maleRegler(); maleSchau(); sichere(); }
  return {
    wurzel,
    /** id: mit welchem Entwurf es losgeht. Angefangenes bleibt liegen, wenn es derselbe ist. */
    oeffne(id) { if (!z.c || (id && id !== z.start)) { z.start = stilVon(id).id; z.c = { ...stilVon(id) }; schritte = []; } meldung.textContent = ''; male(); },
    /** Nach einem Abgleich: neue eigene Entwürfe zeigen, ohne in die Arbeit zu greifen. */
    frisch() { const k = f.stile().map((s) => JSON.stringify(s)).join('|'); if (k === this.stand) return; this.stand = k; if (z.c && !regler.contains(document.activeElement)) maleRegler(); },
  };
}
