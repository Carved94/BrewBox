// Ein Skript als Bausteine statt Zeichen: jede Zeile hat eine Sorte, die links steht und sich antippen lässt.
import { el } from './eintrag.js';

export const SORTEN = { atem: 'Text', sprecher: 'Sprecher', regie: 'Regie', pause: 'Pause', lang: 'Lange Pause', formel: 'Formel', titel: 'Abschnitt' };
const OHNE_TEXT = new Set(['pause', 'lang']);

/** Zerlegt den Text eines Skripts: { bausteine: [{ sorte, text, variante }], tisch }. tisch steht unter der Trennlinie und wird nie vorgelesen. */
export function ausText(text) {
  const [vorn, ...rest] = text.split(/\n---\n/), aus = [];
  let variante = '';
  for (const roh of vorn.split('\n')) {
    const z = roh.trim(), block = z.match(/^:::\s*(.*)$/), name = z.match(/^\*\*([^*⏸]+)\*\*$/);
    if (block) { variante = block[1]; continue; }
    if (!z) continue;
    const neu = (sorte, t) => aus.push({ sorte, text: t, variante });
    if (z.startsWith('## ')) neu('titel', z.slice(3)); else if (name) neu('sprecher', name[1]);
    else if (z.startsWith('>')) neu('regie', z.replace(/^>\s*/, '').replace(/^\*(.*)\*$/, '$1'));
    else if (/^\*{0,2}⏸/.test(z)) neu(z.includes('⏸⏸') ? 'lang' : 'pause', ''); else if (/^==.+==$/.test(z)) neu('formel', z.slice(2, -2)); else neu('atem', z);
  }
  return { bausteine: aus, tisch: rest.join('\n---\n').trim() };
}
export function inText({ bausteine, tisch }) {
  const form = { atem: (t) => t, sprecher: (t) => `**${t}**`, regie: (t) => `> *${t}*`, pause: () => '**⏸ Pause**', lang: () => '**⏸⏸ lange Pause**', formel: (t) => `==${t}==`, titel: (t) => `## ${t}` };
  const aus = [];
  let variante = '';
  for (const b of bausteine) {
    const t = b.text.replace(/\s*\n\s*/g, ' ').trim();
    if (!t && !OHNE_TEXT.has(b.sorte)) continue;
    if (b.variante !== variante) { if (variante) aus.push('\x01'); if (b.variante) aus.push(`::: ${b.variante}\x02`); variante = b.variante; }
    aus.push(form[b.sorte](t));
  }
  if (variante) aus.push('\x01');
  return `${aus.join('\n\n').replace(/\n\n\x01/g, '\n:::').replace(/\x02\n\n/g, '\n')}${tisch ? `\n\n---\n\n${tisch}` : ''}`;
}

/** geaendert(text) bei jeder Änderung, betreten() und verlassen() für das Speichern. */
export function skriptfeld(text, varianten, { geaendert, betreten, verlassen, gesperrt }) {
  const stand = ausText(text), liste = el('div', { className: 'bausteine' });
  const melde = () => geaendert(inText(stand));
  const hoch = (f) => { f.style.height = 'auto'; f.style.height = `${f.scrollHeight + 2}px`; };
  const setze = (i, wo) => { const f = liste.children[i]?.querySelector('textarea'); if (!f) return; f.focus(); const p = wo === 'ende' ? f.value.length : wo ?? 0; f.setSelectionRange(p, p); };
  function male() { liste.replaceChildren(...stand.bausteine.map(zeile)); requestAnimationFrame(() => liste.querySelectorAll('textarea').forEach(hoch)); }
  function zeile(b, i) {
    const jetzt = () => stand.bausteine.indexOf(b);
    const sorte = el('select', { className: 'sorte', 'aria-label': 'Sorte', disabled: gesperrt, onchange: () => { b.sorte = sorte.value; melde(); male(); setze(jetzt(), 'ende'); } }, ...Object.entries(SORTEN).map(([k, n]) => el('option', { value: k }, n)));
    sorte.value = b.sorte;
    const v = varianten.length > 1 ? el('select', { className: 'variantenwahl', 'aria-label': 'Nur in Variante', disabled: gesperrt, onchange: () => { b.variante = v.value; melde(); male(); } }, el('option', { value: '' }, 'immer'), ...varianten.map((x) => el('option', { value: x }, x))) : null;
    if (v) v.value = varianten.includes(b.variante) ? b.variante : '';
    const feld = OHNE_TEXT.has(b.sorte) ? el('div', { className: 'pausenstrich' }) : el('textarea', { rows: 1, value: b.text, disabled: gesperrt, 'aria-label': SORTEN[b.sorte], spellcheck: true });
    if (feld.tagName === 'TEXTAREA') {
      feld.addEventListener('input', () => {
        // Mehrere Absätze eingefügt: jeder wird ein eigener Baustein.
        if (/\n\s*\n/.test(feld.value)) { const t = feld.value.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean), k = jetzt(); b.text = t[0] ?? ''; stand.bausteine.splice(k + 1, 0, ...t.slice(1).map((x) => ({ sorte: 'atem', text: x, variante: b.variante }))); melde(); male(); setze(k + t.length - 1, 'ende'); return; }
        b.text = feld.value; hoch(feld); melde();
      });
      feld.addEventListener('keydown', (ev) => {
        const k = jetzt();
        if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); const p = feld.selectionStart, rest = feld.value.slice(feld.selectionEnd); b.text = feld.value.slice(0, p); stand.bausteine.splice(k + 1, 0, { sorte: b.sorte === 'formel' || b.sorte === 'regie' ? (rest.trim() ? b.sorte : 'atem') : 'atem', text: rest.trimStart(), variante: b.variante }); melde(); male(); setze(k + 1, 0); }
        else if (ev.key === 'Backspace' && !feld.selectionStart && !feld.selectionEnd && k > 0) {
          ev.preventDefault(); const vor = stand.bausteine[k - 1];
          if (OHNE_TEXT.has(vor.sorte)) { stand.bausteine.splice(k - 1, 1); melde(); male(); setze(k - 1, 0); return; }
          const l = vor.text.length; vor.text += (vor.text && b.text ? ' ' : '') + b.text; stand.bausteine.splice(k, 1); melde(); male(); setze(k - 1, l);
        } else if (ev.key === 'ArrowUp' && !feld.selectionStart) { ev.preventDefault(); let j = k - 1; while (j >= 0 && OHNE_TEXT.has(stand.bausteine[j].sorte)) j--; setze(j, 'ende'); } else if (ev.key === 'ArrowDown' && feld.selectionEnd === feld.value.length) { ev.preventDefault(); let j = k + 1; while (j < stand.bausteine.length && OHNE_TEXT.has(stand.bausteine[j].sorte)) j++; setze(j, 0); } else if (ev.key === 'Escape') feld.blur();
      });
    }
    const weg = gesperrt ? null : el('button', { className: 'heraus', 'aria-label': `${SORTEN[b.sorte]} löschen`, title: 'Löschen', onclick: () => { stand.bausteine.splice(jetzt(), 1); melde(); male(); } }, '✕');
    return el('div', { className: `baustein ${b.sorte}`, 'data-variante': b.variante ? String(1 + varianten.indexOf(b.variante)) : '0' }, sorte, feld, v, weg);
  }
  const dazu = (sorte) => el('button', { type: 'button', className: 'plus', onmousedown: (ev) => ev.preventDefault(), onclick: () => {
    const f = liste.contains(letzte) ? [...liste.children].indexOf(letzte.closest('.baustein')) : stand.bausteine.length - 1;
    stand.bausteine.splice(f + 1, 0, { sorte, text: '', variante: stand.bausteine[f]?.variante ?? '' });
    melde(); male(); setze(f + 1, 0);
  } }, `+ ${SORTEN[sorte]}`);
  let letzte = null;
  const tisch = el('textarea', { rows: 3, value: stand.tisch, disabled: gesperrt, placeholder: 'Hinweise für dich: wann, worauf achten, was danach kommt', 'aria-label': 'Am Tisch, nicht vorlesen', oninput: () => { stand.tisch = tisch.value; hoch(tisch); melde(); } });
  const wurzel = el('div', { className: 'skriptfeld' }, gesperrt ? null : el('div', { className: 'chips skriptwerkzeug' }, ...Object.keys(SORTEN).map(dazu)), liste, el('h3', {}, 'Am Tisch (nicht vorlesen)'), tisch);
  wurzel.addEventListener('focusin', (ev) => { if (ev.target.closest('.baustein')) letzte = ev.target; betreten(); });
  // Beim Umbauen verschwindet das Feld mit dem Strich kurz und kommt sofort wieder. Das ist kein Verlassen.
  let bestand = false;
  wurzel.addEventListener('focusin', () => { bestand = true; });
  wurzel.addEventListener('focusout', () => setTimeout(() => { if (bestand && wurzel.isConnected && !wurzel.contains(document.activeElement)) { bestand = false; verlassen(); } }, 0));
  male();
  requestAnimationFrame(() => hoch(tisch));
  return wurzel;
}
