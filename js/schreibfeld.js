// Text lesen und schreiben, ohne dass jemand Markdown sieht: Anzeige und Schreibfeld, hin und zurück.
import { el } from './eintrag.js';

const ZEICHEN = /(\*\*.+?\*\*|==.+?==|\*[^*\s][^*]*\*)/;
function zeile(text, nenne) {
  return text.split(ZEICHEN).filter(Boolean).flatMap((t) => {
    if (/^\*\*.+\*\*$/.test(t)) return el('b', {}, ...zeile(t.slice(2, -2), nenne));
    if (/^==.+==$/.test(t)) return el('mark', {}, ...nenne(t.slice(2, -2)));
    if (/^\*.+\*$/.test(t)) return el('i', {}, ...nenne(t.slice(1, -1)));
    return nenne(t);
  });
}
/** Baut Absätze, Listen und Überschriften. `nenne(text)` darf aus Namen Knöpfe machen. */
export function alsElemente(text, nenne = (t) => [t]) {
  const ziel = [];
  let frei = true;
  for (const z of text.split('\n')) {
    if (!z.trim()) { frei = true; continue; }
    const letztes = ziel.at(-1), punkt = z.match(/^\s*(?:(-)|\d+\.) (.*)$/), titel = z.match(/^(#{1,6}) (.+)$/);
    if (punkt) {
      const sorte = punkt[1] ? 'UL' : 'OL', li = el('li', {}, ...zeile(punkt[2], nenne));
      if (letztes?.tagName === sorte) letztes.append(li); else ziel.push(el(sorte.toLowerCase(), {}, li));
    } else if (titel) ziel.push(el('h5', { 'data-stufe': titel[1].length }, ...zeile(titel[2], nenne)));
    else if (!frei && letztes?.tagName === 'P') letztes.append(el('br'), ...zeile(z, nenne));
    else ziel.push(el('p', {}, ...zeile(z, nenne)));
    frei = false;
  }
  return ziel;
}

const BLOCK = /^(P|DIV|UL|OL|LI|H[1-6]|BLOCKQUOTE)$/;
const hatBlock = (n) => [...n.children].some((k) => BLOCK.test(k.tagName) || hatBlock(k));
function inline(n) {
  if (n.nodeType === 3) return n.data.replace(/[\n ]/g, ' ').replace(/[​﻿]/g, '');
  if (n.nodeType !== 1) return '';
  if (n.tagName === 'BR') return '\n';
  const innen = [...n.childNodes].map(inline).join('');
  const um = /^(B|STRONG)$/.test(n.tagName) ? '**' : /^(I|EM)$/.test(n.tagName) ? '*' : n.tagName === 'MARK' ? '==' : '';
  if (!um || !innen.trim()) return innen;
  return innen.split('\n').map((z) => z.replace(/^(\s*)(.*?)(\s*)$/, (_, a, b, c) => (b ? a + um + b + um + c : a + c))).join('\n');
}
/** Liest das Schreibfeld zurück in den Text der Datei. */
export function alsText(wurzel) {
  const bloecke = [];
  let lauf = '';
  const schluss = (vor = '') => { const t = lauf.split('\n').map((z) => z.trim()).join('\n').replace(/^\n+|\n+$/g, ''); if (t) bloecke.push({ t: vor + t }); lauf = ''; };
  const punkte = (liste, nr = { n: 0 }) => {
    for (const li of liste.children) {
      if (/^(UL|OL)$/.test(li.tagName)) { punkte(li, nr); continue; }
      const eigene = [...li.childNodes].filter((k) => !/^(UL|OL)$/.test(k.tagName ?? ''));
      const t = eigene.map((k) => inline(k) + (BLOCK.test(k.tagName ?? '') ? ' ' : '')).join('').replace(/\s+/g, ' ').trim();
      if (t) bloecke.push({ t: `${liste.tagName === 'OL' ? `${++nr.n}.` : '-'} ${t}`, liste });
      for (const k of li.children) if (/^(UL|OL)$/.test(k.tagName)) punkte(k);
    }
  };
  (function gehe(n) {
    for (const k of n.childNodes) {
      if (/^(UL|OL)$/.test(k.tagName ?? '')) { schluss(); punkte(k); } else if (k.nodeType === 1 && hatBlock(k)) { schluss(); gehe(k); schluss(); } else if (BLOCK.test(k.tagName ?? '')) { schluss(); lauf = inline(k); schluss(/^H/.test(k.tagName) ? `${'#'.repeat(Number(k.dataset.stufe) || 3)} ` : ''); } else lauf += inline(k);
    }
  })(wurzel);
  schluss();
  return bloecke.map((b, i) => (i ? (b.liste && bloecke[i - 1].liste ? '\n' : '\n\n') : '') + b.t).join('');
}

/** Ein Schreibfeld. `geaendert(text)` kommt bei jeder Eingabe, `fertig()` beim Verlassen. */
export function schreibfeld(wert, { name, einzeilig, platz = '', geaendert, fertig }) {
  const feld = el('div', { className: 'schreiben', contentEditable: 'true', role: 'textbox', 'aria-label': name, 'aria-multiline': String(!einzeilig), 'data-platz': platz, spellcheck: true });
  const fuelle = (t) => { feld.replaceChildren(...(einzeilig ? zeile(t, (x) => [x]) : t ? alsElemente(t) : [el('p', {}, el('br'))])); leer(); };
  const leer = () => feld.classList.toggle('leer', !feld.textContent.trim() && !feld.querySelector('li'));
  const lese = () => (einzeilig ? alsText(feld).replace(/\s*\n\s*/g, ' ') : alsText(feld));
  const befehl = (b) => {
    feld.focus();
    if (b !== 'insertUnorderedList') { document.execCommand(b); return; }
    // Chromium setzt die Liste in den Absatz und den Strich an den Anfang. Beides geraderücken.
    const w = getSelection(), bis = document.createRange();
    bis.selectNodeContents(feld);
    bis.setEnd(w.focusNode, w.focusOffset);
    let rest = bis.toString().length;
    document.execCommand(b);
    for (const l of feld.querySelectorAll('p > ul, p > ol')) l.parentElement.replaceWith(...l.parentElement.childNodes);
    const gang = document.createTreeWalker(feld, NodeFilter.SHOW_TEXT);
    let t;
    while ((t = gang.nextNode()) && rest > t.length) rest -= t.length;
    if (t) w.collapse(t, rest); else { const li = feld.querySelector('li'); if (li) w.collapse(li, 0); }
  };
  fuelle(wert);
  feld.addEventListener('focus', () => { if (!einzeilig) document.execCommand('defaultParagraphSeparator', false, 'p'); });
  feld.addEventListener('input', () => { leer(); geaendert(lese()); });
  // Nur Text übernehmen, nie fremde Formatierung.
  feld.addEventListener('paste', (e) => { if (e.clipboardData.files.length && !e.clipboardData.getData('text/plain')) return; /* ein Bild: darum kümmert sich die Akte */ e.preventDefault(); const t = e.clipboardData.getData('text/plain'); document.execCommand('insertText', false, einzeilig ? t.replace(/\s*\n\s*/g, ' ') : t); });
  feld.addEventListener('drop', (e) => e.preventDefault());
  feld.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || (einzeilig && e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); feld.blur(); }
  });
  feld.addEventListener('blur', () => fertig());
  const werkzeug = el('div', { className: 'werkzeug' }, ...[['Fett', 'bold'], ['Kursiv', 'italic'], ...(einzeilig ? [] : [['Liste', 'insertUnorderedList']])]
    .map(([n, b]) => el('button', { type: 'button', tabIndex: -1, onmousedown: (e) => e.preventDefault(), onclick: () => befehl(b) }, n)),
  el('button', { type: 'button', className: 'fertig', onmousedown: (e) => e.preventDefault(), onclick: () => feld.blur() }, 'Fertig'));
  return { element: el('div', { className: 'schreibkasten' }, feld, werkzeug), feld, lese, fuelle };
}
