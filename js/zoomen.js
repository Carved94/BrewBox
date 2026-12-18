// Verschieben und Zoomen für Netz und Landkarte: Mausrad, zwei Finger, Ziehen, Knöpfe und Tasten.
/**
 * `flaeche` nimmt die Zeiger entgegen, `setze({x, y, z})` zeichnet. `f.greife(ev)` darf ein Ding liefern, das statt der Fläche gezogen wird:
 * { bewege(dx, dy, ev), ende(bewegt, ev) }, dx und dy in Bildpunkten. `f.tippe(ev)` kommt bei einem Tipp auf freie Fläche.
 */
export function zoomen(flaeche, setze, f = {}) {
  const min = f.min ?? 0.2, max = f.max ?? 4, zeiger = new Map();
  let s = { x: 0, y: 0, z: 1 }, ding = null, start = null, bewegt = false;
  const male = () => setze(s);
  const ort = (ev) => { const r = flaeche.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  function zoomAuf(z, x = flaeche.clientWidth / 2, y = flaeche.clientHeight / 2) {
    z = Math.min(max, Math.max(min, z));
    s = { x: x - ((x - s.x) * z) / s.z, y: y - ((y - s.y) * z) / s.z, z };
    male();
  }
  flaeche.style.touchAction = 'none';
  flaeche.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomAuf(s.z * Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0016)), ...ort(ev)); }, { passive: false });
  flaeche.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0 || ev.target.closest('.nicht-ziehen')) return;
    zeiger.set(ev.pointerId, ort(ev));
    if (zeiger.size === 1) { bewegt = false; start = ort(ev); ding = f.greife?.(ev) ?? null; } else if (ding) { ding.ende?.(false, ev); ding = null; }
    // Erst ab der Bewegung festhalten, sonst käme ein Klick auf einen Knopf darin nicht mehr an.
  });
  flaeche.addEventListener('pointermove', (ev) => {
    if (!zeiger.has(ev.pointerId)) return;
    const alt = zeiger.get(ev.pointerId), neu = ort(ev);
    if (!bewegt && Math.hypot(neu[0] - start[0], neu[1] - start[1]) < 6 && zeiger.size === 1) return;
    if (!bewegt) { bewegt = true; try { flaeche.setPointerCapture(ev.pointerId); } catch { /* Zeiger schon weg */ } }
    if (zeiger.size === 2) {
      const [, b] = [...zeiger].find(([id]) => id !== ev.pointerId), vor = Math.hypot(alt[0] - b[0], alt[1] - b[1]), nach = Math.hypot(neu[0] - b[0], neu[1] - b[1]);
      zeiger.set(ev.pointerId, neu);
      s = { ...s, x: s.x + (neu[0] - alt[0]) / 2, y: s.y + (neu[1] - alt[1]) / 2 };
      if (vor > 5) zoomAuf((s.z * nach) / vor, (neu[0] + b[0]) / 2, (neu[1] + b[1]) / 2); else male();
      return;
    }
    zeiger.set(ev.pointerId, neu);
    if (ding) ding.bewege?.(neu[0] - start[0], neu[1] - start[1], ev);
    else { s = { ...s, x: s.x + neu[0] - alt[0], y: s.y + neu[1] - alt[1] }; male(); }
  });
  const los = (gilt) => (ev) => {
    if (!zeiger.delete(ev.pointerId) || zeiger.size) return;
    if (ding) { const d = ding; ding = null; d.ende?.(gilt && bewegt, ev); } else if (gilt && !bewegt) f.tippe?.(ev);
    if (bewegt) { // Das Loslassen nach dem Ziehen ist kein Klick
      const still = (k) => { k.stopPropagation(); k.preventDefault(); };
      addEventListener('click', still, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', still, { capture: true }), 50);
    }
  };
  flaeche.addEventListener('pointerup', los(true));
  flaeche.addEventListener('pointercancel', los(false));
  flaeche.addEventListener('keydown', (ev) => {
    if (ev.target.closest('input, textarea, select')) return;
    const weg = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[ev.key];
    if (weg) { s = { ...s, x: s.x + weg[0], y: s.y + weg[1] }; male(); } else if (ev.key === '+') zoomAuf(s.z * 1.25); else if (ev.key === '-') zoomAuf(s.z / 1.25); else return;
    ev.preventDefault();
  });
  return {
    get stand() { return s; },
    setze(neu) { s = { ...s, ...neu }; male(); },
    naeher: () => zoomAuf(s.z * 1.3), weiter: () => zoomAuf(s.z / 1.3),
    /** Zeigt das Rechteck x, y, b, h ganz. rechts: so viel ist dort verdeckt. */
    passe(x, y, b, h, rand = 30, hoechstens = max, rechts = 0) {
      const w = (flaeche.clientWidth || 800) - rechts, t = flaeche.clientHeight || 600, z = Math.min(hoechstens, max, Math.max(min, Math.min((w - 2 * rand) / Math.max(1, b), (t - 2 * rand) / Math.max(1, h))));
      s = { x: w / 2 - (x + b / 2) * z, y: t / 2 - (y + h / 2) * z, z };
      male();
    },
    /** Bildpunkt auf der Fläche -> Ort in der Zeichnung */
    hinein(ev) { const [x, y] = ort(ev); return [(x - s.x) / s.z, (y - s.y) / s.z]; },
  };
}
