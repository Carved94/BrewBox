// Ziehen mit Maus und Finger. Maus: sofort nach ein paar Pixeln. Finger: nach kurzem Halten, damit Wischen weiter rollt.
export const zug = { aktiv: false }; // solange gezogen wird, zeichnet niemand neu

/**
 * f.beginne(ding), f.bewege(x, y, ding), f.ende(gilt, x, y, ding). Ein Abbild des Dings folgt dem Zeiger.
 */
export function ziehbar(wurzel, wahl, f) {
  wurzel.addEventListener('contextmenu', (e) => { if (zug.aktiv) e.preventDefault(); });
  wurzel.addEventListener('pointerdown', (e) => {
    const ding = e.target.closest(wahl);
    if (!ding || e.button > 0 || zug.aktiv || e.target.closest('input, select, .nicht-ziehen')) return;
    const finger = e.pointerType === 'touch', x0 = e.clientX, y0 = e.clientY, r = ding.getBoundingClientRect();
    let geist = null, x = x0, y = y0;
    const uhr = finger ? setTimeout(beginne, 350) : 0;

    function beginne() {
      if (!ding.isConnected) return ende(false); // inzwischen neu gezeichnet: nicht mit dem alten Abbild weiterarbeiten
      zug.aktiv = true;
      geist = document.createElement('div');
      geist.className = 'geist';
      geist.style.width = `${r.width}px`;
      geist.append(ding.cloneNode(true));
      document.body.append(geist);
      document.body.classList.add('zieht-stapel');
      ding.classList.add('gezogen');
      f.beginne?.(ding);
      folge();
    }
    function folge() {
      geist.style.transform = `translate(${r.left + x - x0}px, ${r.top + y - y0}px)`;
      f.bewege(x, y, ding);
    }
    function bewege(ev) {
      if (ev.pointerId !== e.pointerId) return;
      x = ev.clientX; y = ev.clientY;
      if (geist) { ev.preventDefault(); folge(); return; }
      if (Math.hypot(x - x0, y - y0) < 6) return;
      if (finger) ende(false); else beginne();
    }
    const halte = (ev) => { if (geist) ev.preventDefault(); }; // sonst rollt der Finger die Seite
    async function ende(gilt) {
      clearTimeout(uhr);
      removeEventListener('pointermove', bewege); removeEventListener('pointerup', hoch);
      removeEventListener('pointercancel', weg); removeEventListener('keydown', esc, true);
      removeEventListener('touchmove', halte);
      if (!geist) return;
      // Das Loslassen darf nicht noch als Tipp zählen.
      const still = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      addEventListener('click', still, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', still, { capture: true }), 50);
      geist.remove();
      document.body.classList.remove('zieht-stapel');
      ding.classList.remove('gezogen');
      try { await f.ende(gilt, x, y, ding); } finally { zug.aktiv = false; f.fertig?.(); }
    }
    const hoch = (ev) => { if (ev.pointerId === e.pointerId) ende(true); };
    const weg = (ev) => { if (ev.pointerId === e.pointerId) ende(false); };
    const esc = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ende(false); } };
    addEventListener('pointermove', bewege, { passive: false });
    addEventListener('pointerup', hoch); addEventListener('pointercancel', weg); addEventListener('keydown', esc, true);
    addEventListener('touchmove', halte, { passive: false });
  });
}

/** Der geschlossene Stapel unter dem Zeiger, für „Karte auf den Stapel legen“. */
export function stapelBei(x, y) {
  return document.elementsFromPoint(x, y).map((e) => e.closest('.stapel:not(.geist *)')).find(Boolean) ?? null;
}
export function markiere(stapel) {
  document.querySelectorAll('.stapel.ziel').forEach((s) => s !== stapel && s.classList.remove('ziel'));
  stapel?.classList.add('ziel');
}
