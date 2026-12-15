// Ein Eintrag ist eine Markdown-Datei: oben Felder zwischen ---, darunter freier Text.
export const ARTEN = {
  person: { name: 'Person', bild: 'M12 4a4 4 0 1 1-.1 0M4 21q0-8 8-8t8 8' },
  ort: { name: 'Ort', bild: 'M12 22q-7-7-7-12a7 7 0 0 1 14 0q0 5-7 12M12 10v.1' },
  szene: { name: 'Szene', bild: 'M6 4l13 8-13 8z' },
  notiz: { name: 'Notiz', bild: 'M5 4h14v11l-5 5H5zM19 15h-5v5' },
};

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

export function symbol(art) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ARTEN[art].bild);
  s.append(p);
  return s;
}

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
