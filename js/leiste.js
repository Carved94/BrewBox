// Die Playmat als vorbereiteter Abend: alle Hände geschlossen nebeneinander, mit Namen, Anzahl und Kartenliste.
// Liegt unten auf dem Spieltisch, einklappbar. Im Kasten steckt sie im Fenster „Hände bearbeiten“.
import { sichtbare, angabe, beiAenderung, imArchiv } from './speicher.js';
import { ARTEN, artVon, lies, symbol, el } from './eintrag.js';
import { pegelVon } from './karte.js';
import { ALLE, LOSE, tisch, spaltenAus, folgeAus, schalteHand, legeDazu, nimmLose, benenne, neueHand, alleHaende, allePlaymats, playmat, waehlePlaymat, neuePlaymat, abschnitteAus, setzeAbschnitte, inPlaymat, inKorb, dupliziere, weltname } from './haende.js';
import { tue } from './zurueck.js';
import { archivGefuellt, legeInsArchiv, zeigeArchiv } from './archiv.js';
import { zug, ziehbar } from './ziehen.js';

export function leiste(wurzel, fenster, { klappbar = true, bearbeiten = false } = {}) {
  const merkname = `brewbox-leiste-${fenster}`;
  // Auf kleinen Bildschirmen gehört der Platz den Karten: Liegt eine Hand, klappt die Leiste zu, ist der Tisch leer, geht sie auf.
  const klein = matchMedia('(max-width: 1400px), (max-height: 950px)');
  let belegt = null, selbst = false; // selbst: hier wurde eben eine einzelne Karte ausgelegt, dann kommt oft noch eine
  let zu = klappbar && localStorage.getItem(merkname) === 'zu', ordnen = bearbeiten, gewollt = bearbeiten, jetzt = null, fokus = null;

  const klappe = el('button', { className: 'klappe', onclick: () => { zu = !zu; localStorage.setItem(merkname, zu ? 'zu' : 'auf'); ordnen = false; zeige(); } });
  klappe.disabled = !klappbar;
  const wahl = el('select', { 'aria-label': 'Playmat wählen' });
  const ordner = el('button', { onclick: () => { ordnen = gewollt = !ordnen; zeige(); } });
  const plus = el('button', { onclick: () => { neu.hidden = !neu.hidden; if (!neu.hidden) { zeige(); feld.focus(); } } }, '+ Hand');
  const feld = el('input', { placeholder: 'Name der neuen Hand', 'aria-label': 'Name der neuen Hand', autocomplete: 'off' });
  const vorhandene = el('div', { className: 'vorhandene' });
  const neu = el('form', { className: 'neu', hidden: true, onsubmit: async (e) => {
    e.preventDefault();
    const name = feld.value.trim();
    if (!name) return feld.focus();
    feld.value = '';
    feld.blur();
    neu.hidden = true;
    await tue(jetzt ? [jetzt.pfad] : [], () => neueHand(name));
  } }, feld, el('button', { className: 'haupt' }, 'Anlegen'), vorhandene);
  const inhalt = el('div', { className: 'abschnitte' });
  wurzel.replaceChildren(el('div', { className: 'leistenkopf' }, klappe, wahl, plus, ordner), neu, inhalt);

  wahl.addEventListener('change', async () => {
    const wert = wahl.value;
    wahl.blur();
    ordnen = gewollt;
    if (wert === 'archiv') { wahl.value = jetzt?.pfad ?? ALLE; return zeigeArchiv(); }
    if (wert !== 'neu') return waehlePlaymat(wert);
    await neuePlaymat('Neue Playmat');
    ordnen = true;
    fokus = '.playmatname';
    zeige();
  });

  const speichere = (abschnitte, name) => tue([jetzt.pfad], () => setzeAbschnitte(jetzt.pfad, abschnitte, name));
  /** Was gerade zu sehen ist, als Abschnitte: so wird nach dem Ziehen und Umbenennen gespeichert. */
  const ausAnsicht = () => [...inhalt.querySelectorAll('.abschnitt')].map((a) => ({
    name: a.querySelector('.ueberschrift')?.value?.trim() ?? a.dataset.name, haende: [...a.querySelectorAll('.stapel')].map((s) => s.dataset.pfad),
  }));

  function stapel(pfad, e, da, t, abend) {
    if (!e) return el('div', { className: 'stapel', hidden: true, 'data-pfad': pfad }); // gelöscht: Platz bleibt gemerkt
    const { felder } = lies(e.text), name = felder.name || 'Hand', offen = t.reihe.includes(pfad);
    const karten = folgeAus(e.text).filter((p) => da.has(p)), lose = new Set(t.lose.flat());
    const schalte = () => { if (klappbar && klein.matches && !offen && !ordnen) zu = true; return tue([], () => schalteHand(pfad)); };
    return el('div', { className: `stapel${offen ? ' offen' : ''}`, 'data-pfad': pfad, onclick: (ev) => { if (!ev.target.closest('button, input')) schalte(); } },
      ordnen ? el('div', { className: 'stapelkopf' },
        el('button', { className: 'versetzen', 'data-k': `v|${pfad}`, 'aria-label': `${name} versetzen, mit den Pfeiltasten oder durch Ziehen` }, '⠿'),
        el('input', { value: name, 'data-k': `n|${pfad}`, 'aria-label': 'Name der Hand', autocomplete: 'off', onchange: (ev) => { const n = ev.target.value.trim(); if (n) tue([pfad], () => benenne(pfad, n)); } }),
        el('button', { 'aria-label': `${name} ins Archiv`, title: 'Ins Archiv. Dort holst du die Hand jederzeit zurück.', onclick: () => legeInsArchiv(pfad, name) }, 'Archiv'),
        jetzt ? el('button', { 'aria-label': `${name} aus der Playmat nehmen`, title: 'Aus der Playmat nehmen. Die Hand selbst bleibt erhalten.',
          onclick: () => speichere(ausAnsicht().map((a) => ({ ...a, haende: a.haende.filter((h) => h !== pfad) }))) }, '✕')
          : el('button', { 'aria-label': `${name} löschen`, title: 'In den Papierkorb. Die Karten darin bleiben.', onclick: () => tue([pfad], () => inKorb(pfad)) }, 'Löschen'))
        : el('button', { className: 'stapelkopf oeffne', 'data-k': pfad, 'aria-pressed': String(offen), title: offen ? 'Zurück in die Leiste' : 'Ganze Hand auslegen', onclick: schalte },
          el('b', {}, name), el('span', { className: 'zahl' }, offen ? 'Einpacken' : String(karten.length))),
      el('ul', {}, ...karten.map((p) => {
        const k = lies(da.get(p).text), art = artVon(k.felder), pegel = pegelVon(k.text, abend[p]), liegt = offen || lose.has(p);
        return el('li', {}, el('button', {
          className: `zeilenkarte${liegt ? ' liegt' : ''}`, 'data-art': art, 'data-k': `${pfad}|${p}`, disabled: offen, 'aria-pressed': String(liegt),
          title: liegt ? 'Liegt auf dem Tisch. Tippen legt sie zurück.' : 'Nur diese Karte auslegen',
          onclick: () => { selbst = true; return tue([], () => (lose.has(p) ? nimmLose : legeDazu)(p)); },
        }, symbol(art), el('span', { className: 'kartenname' }, k.felder.name || 'Ohne Namen'),
        el('span', { className: 'wort' }, liegt && !offen ? 'liegt aus' : ARTEN[art].name),
        pegel ? el('span', { className: 'stufe', 'aria-label': `Pegel ${pegel}`, title: `Pegel ${pegel} von 3` }, '●'.repeat(pegel)) : null));
      }), karten.length ? null : el('li', { className: 'nichts' }, 'Noch leer')));
  }

  async function zeige() {
    if (zug.aktiv) return;
    const [liste, t, abend, haende, playmats, p] = await Promise.all([sichtbare(), tisch(), angabe('abend'), alleHaende(), allePlaymats(), playmat()]), archiv = await archivGefuellt();
    const welten = [...new Set(playmats.map((x) => x.pfad.split('/')[0]))], namen = welten.length > 1 ? await Promise.all(welten.map(weltname)) : [];
    if (zug.aktiv) return;
    const aktiv = document.activeElement;
    // Wer gerade einen Namen tippt, verliert nichts. Beim Verlassen des Felds wird neu gezeichnet.
    if (inhalt.contains(aktiv) && aktiv.matches('input') && aktiv.value !== aktiv.defaultValue) return;
    const weiter = fokus ?? (inhalt.contains(aktiv) && aktiv.dataset.k ? `[data-k="${CSS.escape(aktiv.dataset.k)}"]` : null), oben = inhalt.scrollTop;
    const marke = !fokus && aktiv.matches('input') ? [aktiv.selectionStart, aktiv.selectionEnd] : null, ausdruecklich = !!fokus;
    jetzt = p;
    const da = new Map(liste.filter((e) => !imArchiv(e.text)).map((e) => [e.pfad, e])); // der Platz einer Hand im Archiv bleibt gemerkt
    const abschnitte = p ? abschnitteAus(da.get(p.pfad).text) : [{ name: '', haende: haende.map((h) => h.pfad) }];
    const drin = abschnitte.flatMap((a) => a.haende).filter((h) => da.has(h));
    const auf = drin.filter((h) => t.reihe.includes(h)).length;

    const liegt = t.reihe.some((x) => x === LOSE || da.has(x));
    if (klappbar && klein.matches && !ordnen) { if (!belegt && liegt && !selbst) zu = true; else if (!liegt && belegt !== false) zu = false; }
    belegt = liegt; selbst = false;
    wurzel.classList.toggle('zu', zu);
    klappe.textContent = `${klappbar ? (zu ? '▸ ' : '▾ ') : ''}${drin.length === 1 ? '1 Hand' : `${drin.length} Hände`}${auf ? `, ${auf} offen` : ''}`;
    klappe.setAttribute('aria-expanded', String(!zu));
    if (document.activeElement !== wahl) {
      // Mehrere Welten: je Welt eine Gruppe, sonst stünde dort zweimal „Erster Abend“.
      const eintrag = (x) => el('option', { value: x.pfad }, x.felder.name || 'Playmat');
      wahl.replaceChildren(...(namen.length ? welten.map((w, i) => el('optgroup', { label: namen[i] }, ...playmats.filter((x) => x.pfad.startsWith(`${w}/`)).map(eintrag))) : playmats.map(eintrag)), el('option', { value: ALLE }, 'Alle Hände'), el('option', { value: 'neu' }, 'Neue Playmat …'), ...(archiv ? [el('option', { value: 'archiv' }, 'Archiv …')] : []));
      wahl.value = p?.pfad ?? ALLE;
    }
    ordner.textContent = ordnen ? 'Fertig' : 'Bearbeiten';
    ordner.hidden = zu;
    plus.hidden = zu;
    if (zu) neu.hidden = true;
    const uebrig = p ? haende.filter((h) => !drin.includes(h.pfad)) : [];
    vorhandene.replaceChildren(...(uebrig.length ? [el('span', {}, 'oder vorhandene:')] : []), ...uebrig.map((h) => el('button', {
      type: 'button', onclick: async () => { neu.hidden = true; await tue([p.pfad], () => inPlaymat(p.pfad, h.pfad)); },
    }, symbol('hand'), h.felder.name || 'Hand')));

    inhalt.hidden = zu;
    inhalt.replaceChildren(
      ...(ordnen ? [el('div', { className: 'ordnen' },
        ...(p ? [el('label', {}, 'Playmat', el('input', { className: 'playmatname', 'data-k': 'playmat', value: p.felder.name ?? '', autocomplete: 'off', onchange: (ev) => { const n = ev.target.value.trim(); if (n) speichere(ausAnsicht(), n); } })),
        el('button', { onclick: () => { speichere([...ausAnsicht(), { name: 'Neue Überschrift', haende: [] }]).then(() => { fokus = '.abschnitt:last-of-type .ueberschrift'; zeige(); }); } }, '+ Überschrift'),
        el('button', { title: 'Dieselben Hände in einer zweiten Playmat', onclick: () => tue([], () => dupliziere(p.pfad)) }, 'Duplizieren'),
        el('button', { title: 'Gespielt? Verschwindet samt ihren Händen aus allen Listen und lässt sich jederzeit zurückholen.', onclick: () => legeInsArchiv(p.pfad, p.felder.name || 'Playmat') }, 'Playmat ins Archiv'),
        el('button', { title: 'In den Papierkorb. Die Hände bleiben.', onclick: () => tue([p.pfad], () => inKorb(p.pfad)) }, 'Playmat löschen'),
        el('span', {}, 'Stapel ziehen, um sie zu ordnen.')] : [el('span', {}, 'Hier löschst du Hände ganz. Ihre Karten bleiben erhalten.')]))] : []),
      ...abschnitte.filter((a) => ordnen || a.haende.some((h) => da.has(h))).map((a) => el('section', { className: 'abschnitt', 'data-name': a.name, 'data-zahl': String(Math.min(8, a.haende.filter((h) => da.has(h)).length)) },
        ordnen && a.name ? el('div', { className: 'kopfzeile' },
          el('input', { className: 'ueberschrift', 'data-k': `u|${a.name}`, value: a.name, 'aria-label': 'Überschrift', autocomplete: 'off', onchange: (ev) => { if (!ev.target.value.trim()) ev.target.value = a.name; speichere(ausAnsicht()); } }),
          el('button', { 'aria-label': `Überschrift ${a.name} entfernen`, title: 'Nur die Überschrift entfernen. Die Hände bleiben.', onclick: () => { const s = ausAnsicht(); s.find((x) => x.name === a.name).name = ''; speichere(s); } }, '✕'))
          : a.name ? el('h2', {}, a.name) : null,
        el('div', { className: 'stapelreihe' }, ...a.haende.map((h) => stapel(h, da.get(h), da, t, abend ?? {}))))),
      ...(drin.length ? [] : [el('p', { className: 'nichts' }, p ? 'Diese Playmat ist noch leer. „+ Hand“ legt eine neue an oder nimmt eine vorhandene dazu.' : 'Noch keine Hände. „+ Hand“ legt die erste an.')]));
    inhalt.scrollTop = oben;
    if (weiter) {
      const z = inhalt.querySelector(weiter);
      z?.focus({ preventScroll: true });
      if (z && ausdruecklich) { fokus = null; if (z.matches('input')) z.select(); } else if (z && marke) z.setSelectionRange(...marke);
    }
  }

  // ---- Ordnen durch Ziehen: überall am Stapel anfassen ----
  let vorher = null;
  ziehbar(inhalt, '.stapel', {
    beginne: () => { vorher = JSON.stringify(ausAnsicht()); },
    bewege: (x, y, ding) => {
      if (!jetzt) return;
      const weit = (n) => { const q = n.getBoundingClientRect(); return Math.hypot(Math.max(q.left - x, x - q.right, 0), Math.max(q.top - y, y - q.bottom, 0)); };
      const reihe = [...inhalt.querySelectorAll('.stapelreihe')].reduce((a, b) => (weit(b) < weit(a) ? b : a));
      if (weit(reihe) > 160) return;
      const vor = [...reihe.children].find((s) => { if (s === ding || s.hidden) return false; const q = s.getBoundingClientRect(); return y < q.top || (y < q.bottom && x < q.left + q.width / 2); });
      if (vor ? ding.nextElementSibling !== vor : ding.parentNode !== reihe || reihe.lastElementChild !== ding) reihe.insertBefore(ding, vor ?? null);
    },
    ende: async (gilt) => {
      const neuer = ausAnsicht();
      if (gilt && jetzt && JSON.stringify(neuer) !== vorher) await speichere(neuer);
    },
    fertig: () => zeige(),
  });
  // Dasselbe mit der Tastatur, im Modus „Bearbeiten“
  inhalt.addEventListener('keydown', async (e) => {
    if (!e.target.matches('.versetzen') || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const s = e.target.closest('.stapel'), alleStapel = [...inhalt.querySelectorAll('.stapel:not([hidden])')], hin = e.key === 'ArrowRight' || e.key === 'ArrowDown';
    const n = alleStapel[alleStapel.indexOf(s) + (hin ? 1 : -1)];
    if (!n) return;
    const fremd = n.parentNode !== s.parentNode;
    n[hin !== fremd ? 'after' : 'before'](s); // in einen neuen Abschnitt zuerst an dessen Rand
    await speichere(ausAnsicht());
    fokus = `[data-k="${CSS.escape(`v|${s.dataset.pfad}`)}"]`;
    zeige();
  });
  inhalt.addEventListener('focusout', (e) => { if (e.target.matches('input')) setTimeout(zeige, 60); });

  beiAenderung((w) => w.art !== 'stand' && zeige());
  zeige();
  return { zeige };
}
