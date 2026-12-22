// Ein Eintrag ist eine Markdown-Datei: oben Felder zwischen ---, darunter freier Text.
// Die Familie bestimmt die Form der Karte: akte = Reiter, spiel = voller Kopf, regel = Doppelrahmen.
export const ARTEN = {
  person: { name: 'Person', familie: 'akte', bild: 'M12 4a4 4 0 1 1-.1 0M4 21q0-8 8-8t8 8' },
  sc: { name: 'Spielercharakter', familie: 'akte', bild: 'M12 3l2.600 5.600 6.100.700-4.500 4.200 1.200 6-5.400-3-5.400 3 1.200-6L3.300 9.300l6.100-.700z' },
  ort: { name: 'Ort', familie: 'akte', bild: 'M12 22q-7-7-7-12a7 7 0 0 1 14 0q0 5-7 12M12 10v.1' },
  fraktion: { name: 'Fraktion', familie: 'akte', bild: 'M6 21V4M6 4h12l-3 4 3 4H6' },
  plot: { name: 'Plot', familie: 'akte', bild: 'M6 18a2 2 0 1 0 .1 0M18 6a2 2 0 1 0 .1 0M8 18h4q4 0 4-4v-4' },
  lore: { name: 'Lore', familie: 'akte', bild: 'M12 6q-4-3-9-2v14q5-1 9 2 4-3 9-2V4q-5-1-9 2M12 6v14' },
  geschichte: { name: 'Vergangenes', familie: 'akte', bild: 'M6 3h12M6 21h12M7 3q0 5 5 9 5-4 5-9M7 21q0-5 5-9 5 4 5 9' },
  szene: { name: 'Szene', familie: 'spiel', bild: 'M6 4l13 8-13 8z' },
  skript: { name: 'Skript', familie: 'spiel', bild: 'M4 6h16M4 12h16M4 18h9' },
  handout: { name: 'Handout', familie: 'spiel', bild: 'M3 6h18v12H3zM3 6l9 7 9-7' },
  landkarte: { name: 'Landkarte', familie: 'akte', bild: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15' },
  hand: { name: 'Hand', familie: 'spiel', bild: 'M4 7h9v13H4zM8 7V4h12v13h-7' },
  playmat: { name: 'Playmat', familie: 'spiel', bild: 'M3 5h18v14H3zM3 13h18M9 13v6M15 13v6' },
  notiz: { name: 'Notiz', familie: 'spiel', bild: 'M5 4h14v11l-5 5H5zM19 15h-5v5' },
  protokoll: { name: 'Session', familie: 'spiel', bild: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3' },
  statblock: { name: 'Statblock', familie: 'regel', bild: 'M12 3l8 3v6q0 6-8 9-8-3-8-9V6z' },
  encounter: { name: 'Encounter', familie: 'regel', bild: 'M5 4l14 16M19 4L5 20' },
  schauplatz: { name: 'Schauplatz', familie: 'regel', bild: 'M3 20l6-11 4 6 3-4 5 9zM17 5a2 2 0 1 0 .1 0' },
  gegenstand: { name: 'Gegenstand', familie: 'regel', bild: 'M6 9h12l1 12H5zM9 9V6a3 3 0 0 1 6 0v3' },
  loot: { name: 'Loot-Tabelle', familie: 'regel', bild: 'M4 4h16v16H4zM8.500 8.500h.1M15.500 8.500h.1M12 12h.1M8.500 15.500h.1M15.500 15.500h.1' },
  ereignis: { name: 'Ereignis', familie: 'spiel', bild: 'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2' },
  zeit: { name: 'Kalender', familie: 'spiel', bild: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4' },
  netz: { name: 'Plätze im Netz', familie: 'spiel', bild: 'M6 6h.1M18 6h.1M12 18h.1M6 6l6 12 6-12z' },
  beute: { name: 'Beute', familie: 'spiel', bild: 'M3 10h18v10H3zM5 10V7q0-3 3-3h8q3 0 3 3v3M12 13v3' },
  auftrag: { name: 'Auftrag', familie: 'spiel', bild: 'M4 5h16v11H9l-5 4z' },
  vorschlag: { name: 'Vorschlag', familie: 'spiel', bild: 'M4 5h16v11H9l-5 4z' },
  stimmung: { name: 'Stimmung', familie: 'spiel', bild: 'M12 3a9 9 0 1 0 0 18q2 0 1-3t2-3h3q3 0 3-4-1-8-9-8M8 10h.1M12 7h.1M16 9h.1' },
  kartenstil: { name: 'Kartenentwurf', familie: 'spiel', bild: 'M5 3h14v18H5zM8 6h8v7H8zM8 16h8M8 18.500h5' },
  sammlung: { name: 'Sammlung', familie: 'spiel', bild: 'M3 6h7l2 3h9v11H3z' },
  abend: { name: 'Abend', familie: 'spiel', bild: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9' },
};
/** Arbeitsdateien des Programms. Sie stehen in keiner Liste und keiner Suche. */
export const INTERN = new Set(['hand', 'playmat', 'netz', 'abend', 'zeit', 'beute', 'auftrag', 'vorschlag', 'stimmung', 'kartenstil', 'sammlung']);

export function lies(text) {
  const t = text.replace(/\r\n/g, '\n');
  const m = t.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const felder = {};
  if (m) for (const z of m[1].split('\n')) {
    const i = z.indexOf(':');
    if (i > 0) felder[z.slice(0, i).trim()] = z.slice(i + 1).trim();
  }
  return { felder, text: (m ? m[2] : t).replace(/^\n+|\n+$/g, '') };
}

export function schreibe({ felder, text }) {
  const oben = Object.entries(felder).map(([k, v]) => `${k}: ${String(v).replace(/\s*\n\s*/g, ' ')}`);
  return `---\n${oben.join('\n')}\n---\n\n${text.trimEnd()}\n`;
}

export const artVon = (felder) => (Object.hasOwn(ARTEN, felder.art) ? felder.art : 'notiz');

export const symbol = (art) => zeichen(ARTEN[art].bild);
/** Ein Strichzeichen aus seinem Pfad. */
export function zeichen(bild) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', bild);
  s.append(p);
  return s;
}

/** Nur http und https dürfen Verweise werden, alles andere bleibt Text. */
export const LINK = /(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]+[^\s<>().,;:!?“”"'])/;
export function link(t) {
  const m = t.match(/^\[([^\]]+)\]\((.+)\)$/);
  return el('a', { className: 'weblink', href: m ? m[2] : t, target: '_blank', rel: 'noopener noreferrer' }, m ? m[1] : t);
}
export const istLink = (t) => /^https?:\/\//.test(t) || /^\[[^\]]+\]\(https?:\/\//.test(t);
/** Eine Tabellenzeile „| a | b |“ in Zellen. \| ist ein Strich im Text. */
export const zellen = (z) => z.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((x) => x.trim().replace(/\\\|/g, '|'));
export const istTrenner = (z) => /^\|?(\s*:?-{2,}:?\s*\|)+\s*(:?-{2,}:?\s*)?$/.test(z.trim());

/** Baut ein Element. Texte kommen immer als Text hinein, nie als HTML. */
export function el(name, eigenschaften = {}, ...kinder) {
  const e = document.createElement(name);
  for (const [k, v] of Object.entries(eigenschaften)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kinder.filter((x) => x != null));
  return e;
}
/** Setzt neue Kinder ein. Sind es gleich viele, wird nur ausgetauscht, was anders aussieht. So blitzt nichts, was gleich geblieben ist. */
export function tausche(platz, neu) {
  if (platz.children.length !== neu.length) { platz.replaceChildren(...neu); return; }
  [...platz.children].forEach((alt, i) => { if (!alt.isEqualNode(neu[i])) alt.replaceWith(neu[i]); });
}
