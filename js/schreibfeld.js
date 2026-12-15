// Text lesen und schreiben, ohne dass jemand Markdown sieht: Anzeige und Schreibfeld, hin und zurück.
import { el, LINK, link, istLink, zellen, istTrenner } from './eintrag.js';

const ZEICHEN = /(\*\*.+?\*\*|==.+?==|\*[^*\s][^*]*\*)/;
function zeile(text, nenne) {
  return text.split(LINK).filter(Boolean).flatMap((s) => (istLink(s) ? [link(s)] : s.split(ZEICHEN).filter(Boolean).flatMap((t) => {
    if (/^\*\*.+\*\*$/.test(t)) return el('b', {}, ...zeile(t.slice(2, -2), nenne));
    if (/^==.+==$/.test(t)) return el('mark', {}, ...nenne(t.slice(2, -2)));
    if (/^\*.+\*$/.test(t)) return el('i', {}, ...nenne(t.slice(1, -1)));
    return nenne(t);
  })));
}
/** Baut Absätze, Listen, Tabellen, Zitate und Überschriften. `nenne(text)` darf aus Namen Knöpfe machen. */
export function alsElemente(text, nenne = (t) => [t]) {
  const ziel = [];
  let frei = true;
  for (const z of text.split('\n')) {
    if (!z.trim()) { frei = true; continue; }
    const letztes = ziel.at(-1), punkt = z.match(/^\s*(?:(-)|\d+\.) (?:\[([ xX])\] )?(.*)$/), titel = z.match(/^(#{1,6}) (.+)$/);
    if (punkt) {
      const sorte = punkt[1] ? 'UL' : 'OL', li = el('li', punkt[2] ? { 'data-haken': punkt[2] === ' ' ? '0' : '1' } : {}, ...zeile(punkt[3], nenne));
      if (letztes?.tagName === sorte) letztes.append(li); else ziel.push(el(sorte.toLowerCase(), {}, li));
    } else if (titel) ziel.push(el('h5', { 'data-stufe': titel[1].length }, ...zeile(titel[2], nenne)));
    else if (/^\|.*\|\s*$/.test(z)) {
      if (!istTrenner(z)) {
        const neu = frei || letztes?.tagName !== 'TABLE', tr = el('tr', {}, ...zellen(z).map((x) => el(neu ? 'th' : 'td', {}, ...zeile(x, nenne))));
        if (neu) ziel.push(el('table', {}, el('tbody', {}, tr))); else letztes.tBodies[0].append(tr);
      }
    } else if (/^> ?/.test(z)) {
      const q = zeile(z.replace(/^> ?/, ''), nenne);
      if (!frei && letztes?.tagName === 'BLOCKQUOTE') letztes.append(el('br'), ...q); else ziel.push(el('blockquote', {}, ...q));
    } else if (!frei && letztes?.tagName === 'P') letztes.append(el('br'), ...zeile(z, nenne));
    else ziel.push(el('p', {}, ...zeile(z, nenne)));
    frei = false;
  }
  return ziel;
}

const BLOCK = /^(P|DIV|UL|OL|LI|H[1-6]|BLOCKQUOTE|TABLE|TBODY|TR|TD|TH)$/;
const hatBlock = (n) => [...n.children].some((k) => BLOCK.test(k.tagName) || hatBlock(k));
function inline(n) {
  if (n.nodeType === 3) return n.data.replace(/[\n ]/g, ' ').replace(/[​﻿]/g, '');
  if (n.nodeType !== 1) return '';
  if (n.tagName === 'BR') return '\n';
  const innen = [...n.childNodes].map(inline).join('');
  if (n.tagName === 'A' && /^https?:/.test(n.getAttribute('href') ?? '') && innen.trim()) { const h = n.getAttribute('href'); return innen.trim() === h ? h : `[${innen.trim().replace(/[[\]]/g, '')}](${h})`; }
  const um = /^(B|STRONG)$/.test(n.tagName) ? '**' : /^(I|EM)$/.test(n.tagName) ? '*' : n.tagName === 'MARK' ? '==' : '';
  if (!um || !innen.trim()) return innen;
  return innen.split('\n').map((z) => z.replace(/^(\s*)(.*?)(\s*)$/, (_, a, b, c) => (b ? a + um + b + um + c : a + c))).join('\n');
}
/** Liest das Schreibfeld zurück in den Text der Datei. */
export function alsText(wurzel) {
  const bloecke = [];
  let lauf = '';
  const sauber = (t) => t.split('\n').map((z) => z.trim()).join('\n').replace(/^\n+|\n+$/g, '');
  const schluss = (vor = '') => { const t = sauber(lauf); if (t) bloecke.push({ t: vor + t }); lauf = ''; };
  const punkte = (liste, nr = { n: 0 }, ganz = liste) => {
    for (const li of liste.children) {
      if (/^(UL|OL)$/.test(li.tagName)) { punkte(li, nr, ganz); continue; }
      const eigene = [...li.childNodes].filter((k) => !/^(UL|OL)$/.test(k.tagName ?? ''));
      const t = eigene.map((k) => inline(k) + (BLOCK.test(k.tagName ?? '') ? ' ' : '')).join('').replace(/\s+/g, ' ').trim();
      if (t) bloecke.push({ t: `${liste.tagName === 'OL' ? `${++nr.n}.` : '-'} ${li.dataset?.haken ? `[${li.dataset.haken === '1' ? 'x' : ' '}] ` : ''}${t}`, ganz });
      for (const k of li.children) if (/^(UL|OL)$/.test(k.tagName)) punkte(k, undefined, ganz);
    }
  };
  const tabelle = (n) => {
    const r = [...n.querySelectorAll('tr')].map((tr) => [...tr.children].map((z) => inline(z).replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|')));
    if (!r.some((x) => x.some(Boolean))) return;
    const b = Math.max(...r.map((x) => x.length)), z = (x) => `| ${Array.from({ length: b }, (_, i) => x[i] ?? '').join(' | ')} |`;
    bloecke.push({ t: [z(r[0]), `|${' --- |'.repeat(b)}`, ...r.slice(1).map(z)].join('\n') });
  };
  (function gehe(n) {
    for (const k of n.childNodes) {
      const tag = k.tagName ?? '';
      if (/^(UL|OL)$/.test(tag)) { schluss(); punkte(k); }
      else if (tag === 'TABLE') { schluss(); tabelle(k); }
      else if (tag === 'BLOCKQUOTE') {
        schluss();
        const t = sauber([...k.childNodes].map((x) => inline(x) + (BLOCK.test(x.tagName ?? '') ? '\n' : '')).join(''));
        if (t) bloecke.push({ t: t.split('\n').map((z) => `> ${z}`).join('\n') });
      } else if (k.nodeType === 1 && hatBlock(k)) { schluss(); gehe(k); schluss(); }
      else if (BLOCK.test(tag)) { schluss(); lauf = inline(k); schluss(/^H/.test(tag) ? `${'#'.repeat(Number(k.dataset.stufe) || 3)} ` : ''); }
      else lauf += inline(k);
    }
  })(wurzel);
  schluss();
  return bloecke.map((b, i) => (i ? (b.ganz && b.ganz === bloecke[i - 1].ganz ? '\n' : '\n\n') : '') + b.t).join('');
}

/** Ein Schreibfeld. `geaendert(text)` kommt bei jeder Eingabe, `fertig()` beim Verlassen. */
export function schreibfeld(wert, { name, einzeilig, platz = '', geaendert, fertig }) {
  const feld = el('div', { className: 'schreiben', contentEditable: 'true', role: 'textbox', 'aria-label': name, 'aria-multiline': String(!einzeilig), 'data-platz': platz, spellcheck: true });
  const fuelle = (t) => { feld.replaceChildren(...(einzeilig ? zeile(t, (x) => [x]) : t ? alsElemente(t) : [el('p', {}, el('br'))])); leer(); };
  const leer = () => feld.classList.toggle('leer', !feld.textContent.trim() && !feld.querySelector('li, table, blockquote'));
  const lese = () => (einzeilig ? alsText(feld).replace(/\s*\n\s*/g, ' ') : alsText(feld));
  const melde = () => feld.dispatchEvent(new Event('input'));
  const wo = (tag) => { const n = getSelection().anchorNode, e = n?.nodeType === 1 ? n : n?.parentElement; return e && feld.contains(e) ? e.closest(tag) : null; };
  const setze = (n, ende = false) => { const r = document.createRange(); r.selectNodeContents(n); r.collapse(!ende); getSelection().removeAllRanges(); getSelection().addRange(r); };
  /** Der Absatz auf oberster Ebene, in dem der Strich steht. */
  const absatz = () => { let n = getSelection().anchorNode; while (n && n.parentNode !== feld) n = n.parentNode; return n && n !== feld ? n : feld.lastChild; };
  function liste(b) {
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
  }
  const taten = {
    Fett: () => document.execCommand('bold'),
    Kursiv: () => document.execCommand('italic'),
    Liste: () => liste('insertUnorderedList'),
    Nummern: () => liste('insertOrderedList'),
    Kästchen: () => {
      if (!wo('ul')) liste('insertUnorderedList');
      const li = wo('li');
      if (!li) return;
      const an = !li.dataset.haken;
      for (const x of li.parentElement.children) if (an) x.dataset.haken ??= '0'; else delete x.dataset.haken;
    },
    Zitat: () => {
      const a = absatz();
      if (!a || wo('table')) return;
      const raus = a.tagName === 'BLOCKQUOTE', neu = el(raus ? 'p' : 'blockquote', {}, ...(a.nodeType === 1 ? [...a.childNodes] : [a.cloneNode()]));
      if (!neu.hasChildNodes()) neu.append(el('br'));
      a.replaceWith(neu);
      setze(neu, true);
    },
    Tabelle: () => {
      if (wo('table')) return;
      const t = el('table', {}, el('tbody', {}, ...['th', 'td'].map((z) => el('tr', {}, ...[0, 1].map(() => el(z, {}, el('br'))))))), a = absatz(), li = wo('li');
      if (li && !li.textContent.trim() && li.parentElement.children.length > 1) li.remove();
      if (a?.nodeType === 1 && !a.textContent.trim() && a.tagName === 'P') a.replaceWith(t); else if (a) a.after(t); else feld.append(t);
      if (!t.nextSibling) t.after(el('p', {}, el('br'))); // sonst kommt man hinter der Tabelle nicht weiter
      setze(t.querySelector('th'));
    },
  };
  const zellentaten = {
    '+ Zeile': (z) => { const tr = z.parentElement, neu = el('tr', {}, ...[...tr.children].map(() => el('td', {}, el('br')))); tr.after(neu); setze(neu.firstChild); },
    '+ Spalte': (z) => { const i = [...z.parentElement.children].indexOf(z); for (const tr of z.closest('table').rows) tr.children[i].after(el(tr.rowIndex ? 'td' : 'th', {}, el('br'))); setze(z.nextSibling); },
    '− Zeile': (z) => { const t = z.closest('table'); if (t.rows.length < 2) return t.remove(); const tr = z.parentElement, n = tr.nextSibling ?? tr.previousSibling; tr.remove(); for (const c of [...t.rows[0].children]) if (c.tagName === 'TD') c.replaceWith(el('th', {}, ...c.childNodes)); setze(n.isConnected ? n.firstChild : t.rows[0].firstChild); },
    '− Spalte': (z) => { const t = z.closest('table'), i = [...z.parentElement.children].indexOf(z); if (t.rows[0].children.length < 2) return t.remove(); for (const tr of t.rows) tr.children[i].remove(); setze(t.rows[0].firstChild); },
  };
  const knopf = (n, tu, mehr = {}) => el('button', { type: 'button', tabIndex: -1, onmousedown: (e) => e.preventDefault(), onclick: () => { feld.focus(); tu(); melde(); zeigeZellen(); }, ...mehr }, n);
  const zellenleiste = el('div', { className: 'werkzeug zellenleiste', hidden: true }, ...Object.entries(zellentaten).map(([n, f]) => knopf(n, () => { const z = wo('td, th'); if (z) f(z); })));
  const zeigeZellen = () => { zellenleiste.hidden = !wo('td, th'); };
  // Ein Link braucht eine Adresse. Das kleine Feld dafür gehört zum Schreibfeld, es schließt die Akte nicht.
  let bereich = null;
  const adresse = el('input', { type: 'url', placeholder: 'https://…', 'aria-label': 'Adresse des Links', autocomplete: 'off' });
  const linkzeile = el('div', { className: 'werkzeug', hidden: true }, adresse, el('button', { type: 'button', onmousedown: (e) => e.preventDefault(), onclick: () => linkFertig() }, 'Einfügen'));
  const linkFertig = () => {
    const a = adresse.value.trim(), gut = /^https?:\/\/\S+$/.test(a) ? a : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(a) ? `https://${a}` : '';
    linkzeile.hidden = true;
    feld.focus();
    if (!bereich) return;
    getSelection().removeAllRanges();
    getSelection().addRange(bereich);
    if (gut && !/[()]/.test(gut)) {
      const n = el('a', { className: 'weblink', href: gut }, bereich.toString().trim() || gut);
      bereich.deleteContents();
      bereich.insertNode(n);
      n.after(document.createTextNode(' '));
      setze(n.nextSibling, true);
      melde();
    }
  };
  adresse.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') adresse.value = ''; linkFertig(); } });

  fuelle(wert);
  feld.addEventListener('focus', () => { if (!einzeilig) document.execCommand('defaultParagraphSeparator', false, 'p'); });
  feld.addEventListener('input', () => { leer(); geaendert(lese()); });
  for (const was of ['keyup', 'mouseup', 'focus']) feld.addEventListener(was, () => setTimeout(zeigeZellen, 0));
  feld.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-haken]');
    if (li && e.clientX < li.getBoundingClientRect().left + 4) { li.dataset.haken = li.dataset.haken === '1' ? '0' : '1'; melde(); }
  });
  // Nur Text übernehmen, nie fremde Formatierung.
  feld.addEventListener('paste', (e) => {
    const t = e.clipboardData.getData('text/plain');
    if (e.clipboardData.files.length && !t) return; // ein Bild: darum kümmert sich die Akte
    e.preventDefault();
    document.execCommand('insertText', false, einzeilig ? t.replace(/\s*\n\s*/g, ' ') : t);
  });
  feld.addEventListener('drop', (e) => e.preventDefault());
  feld.addEventListener('keydown', (e) => {
    const z = wo('td, th');
    if (z && e.key === 'Tab') { // von Zelle zu Zelle, am Ende kommt eine neue Zeile dazu
      const alle = [...z.closest('table').querySelectorAll('td, th')], n = alle[alle.indexOf(z) + (e.shiftKey ? -1 : 1)];
      if (!n && e.shiftKey) return;
      e.preventDefault();
      if (n) setze(n, true); else { zellentaten['+ Zeile'](z); melde(); }
      return;
    }
    if (z && e.key === 'Enter') { e.preventDefault(); return; }
    if (e.key === 'Enter' && !e.shiftKey && wo('blockquote')) { // Zitat verlassen
      e.preventDefault();
      const p = el('p', {}, el('br'));
      wo('blockquote').after(p);
      setze(p);
      return;
    }
    if (e.key === 'Escape' || (einzeilig && e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); feld.blur(); }
  });
  const kasten = el('div', { className: 'schreibkasten' }, feld,
    el('div', { className: 'werkzeug' }, ...Object.entries(taten).filter(([n]) => !einzeilig || n === 'Fett' || n === 'Kursiv').map(([n, f]) => knopf(n, f)),
      einzeilig ? null : knopf('Link', () => { const w = getSelection(); bereich = w.rangeCount ? w.getRangeAt(0).cloneRange() : null; linkzeile.hidden = false; adresse.value = ''; adresse.focus(); }),
      el('button', { type: 'button', className: 'fertig', onmousedown: (e) => e.preventDefault(), onclick: () => { feld.focus(); feld.blur(); } }, 'Fertig')),
    zellenleiste, linkzeile);
  kasten.addEventListener('focusout', (e) => { if (!kasten.contains(e.relatedTarget)) fertig(); });
  return { element: kasten, feld, lese, fuelle };
}
