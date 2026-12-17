// Zeichnungen, Rahmen und Muster für Spielkarten und Handouts. Alles selbst gezeichnet, nichts stammt aus einem Spiel.
// Jede Fläche einer Zeichnung hat eine Rolle, die Farbe kommt vom Entwurf: h Himmel, f fern, k Körper, s Schatten, l Licht, a Akzent.
// So geht eine Zeichnung farbig, einfarbig und als Holzschnitt.
const SCHWERT = '<path class="l" d="M92 122 94 24 100 8 106 24 108 122Z"/><path class="f" d="M100 8 106 24 108 122H100Z"/><path class="k" d="M68 120H132V130H68Z"/><path class="s" d="M68 126H132V130H68Z"/><path class="s" d="M95 130H105V164H95Z"/><circle class="a" cx="100" cy="171" r="9"/><circle class="a" cx="100" cy="125" r="6"/>';
export const ZEICHNUNGEN = {
waffe: { farben: ['#24405f', '#93a7b8', '#6b7680', '#2f3942', '#e4ebef', '#d98b2b'], teile: `<rect class="h" width="200" height="200"/><circle class="a" cx="100" cy="92" r="60"/><circle class="h" cx="100" cy="92" r="52"/><g transform="rotate(38 100 104)">${SCHWERT}</g><g transform="rotate(-38 100 104)">${SCHWERT}</g>` },
ruestung: { farben: ['#33404a', '#4c5c68', '#8f9ca6', '#5c6973', '#dfe6ea', '#b5622f'], teile: `<rect class="h" width="200" height="200"/><path class="f" d="M0 150H200V200H0Z"/><path class="s" d="M40 30 100 16 160 30V96Q160 152 100 184 40 152 40 96Z"/><path class="k" d="M48 37 100 25 152 37V96Q152 146 100 174 48 146 48 96Z"/><path class="a" d="M100 25 152 37V96H100ZM48 96H100V174Q48 146 48 96Z"/><path class="l" d="M94 27 100 25 106 27V90H151Q152 100 150 106H106V171L100 174 94 171V106H50Q48 100 49 90H94Z"/><circle class="s" cx="100" cy="98" r="17"/><circle class="l" cx="100" cy="98" r="12"/>` },
rad: { farben: ['#2f3f3c', '#4b605b', '#a77a4d', '#5d3f26', '#ead7b5', '#c9682e'], teile: `<rect class="h" width="200" height="200"/><path class="f" d="M0 160H200V200H0Z"/><circle class="s" cx="100" cy="100" r="74"/><circle class="k" cx="100" cy="100" r="68"/><circle class="h" cx="100" cy="100" r="54"/>${[0, 45, 90, 135].map((w) => `<path class="l" d="M96 42H104V158H96Z" transform="rotate(${w} 100 100)"/>`).join('')}<circle class="a" cx="100" cy="100" r="17"/><circle class="s" cx="100" cy="100" r="7"/>` },
gegenstand: { farben: ['#2c2430', '#463845', '#8a5433', '#4f2d1c', '#f3d58c', '#c3a05a'], teile: `<rect class="h" width="200" height="200"/><path class="f" d="M0 146H200V200H0Z"/><ellipse class="s" cx="100" cy="170" rx="82" ry="11"/><path class="l" d="M44 92Q100 28 156 92Z"/><path class="k" d="M30 96H170V168H30Z"/><path class="s" d="M30 96H170V106H30Z"/><path class="k" d="M30 90V70Q30 42 58 42H142Q170 42 170 70V90Z"/><path class="s" d="M30 82H170V90H30Z"/><path class="a" d="M46 42.500H60V90H46ZM140 42.500H154V90H140ZM46 96H60V168H46ZM140 96H154V168H140ZM86 78H114V116Q100 128 86 116Z"/><path class="s" d="M96 92H104L102 106H98Z"/>` },
verbrauchsgut: { farben: ['#23383d', '#3d575c', '#b9d3d2', '#173035', '#f4fbf6', '#d9663b'], teile: `<rect class="h" width="200" height="200"/><path class="f" d="M0 152H200V200H0Z"/><ellipse class="s" cx="100" cy="172" rx="62" ry="10"/><path class="k" d="M84 44H116V84Q154 100 154 134 154 172 100 172 46 172 46 134 46 100 84 84Z"/><path class="a" d="M53 122H147Q150 128 150 134 150 168 100 168 50 168 50 134 50 128 53 122Z"/><path class="l" d="M60 112Q66 100 78 94L82 100Q72 106 67 118ZM90 50H96V82H90Z"/><circle class="l" cx="84" cy="140" r="6"/><circle class="l" cx="106" cy="152" r="4"/><circle class="l" cx="118" cy="134" r="5"/><path class="s" d="M80 36H120V46H80Z"/><path class="f" d="M87 18H113V38H87Z"/>` },
person: { farben: ['#2d3440', '#454f5e', '#39566b', '#16202a', '#d8b892', '#c0582f'], teile: `<rect class="h" width="200" height="200"/><circle class="f" cx="100" cy="80" r="68"/><path class="s" d="M14 200Q18 148 66 130H134Q182 148 186 200Z"/><path class="k" d="M24 200Q30 150 70 134L100 176 130 134Q170 150 176 200Z"/><path class="k" d="M100 14Q152 22 150 84 150 124 128 142L100 164 72 142Q50 124 50 84 48 22 100 14Z"/><path class="s" d="M100 36Q134 44 132 86 130 118 100 136 70 118 68 86 66 44 100 36Z"/><path class="l" d="M82 84Q100 92 118 84V104Q114 122 100 128 86 122 82 104Z"/><path class="s" d="M90 106H110L107 110H93Z"/><circle class="a" cx="100" cy="162" r="9"/>` },
ort: { farben: ['#26364a', '#40546c', '#5d6b78', '#131c27', '#ffd98a', '#8f3d2c'], teile: `<rect class="h" width="200" height="200"/><circle class="l" cx="148" cy="46" r="20"/><circle class="h" cx="140" cy="41" r="17"/><path class="f" d="M0 140 36 104 64 130 104 92 150 134 200 108V200H0Z"/><path class="s" d="M0 168Q60 140 110 152T200 160V200H0Z"/><path class="k" d="M62 92H98V164H62ZM98 116H148V164H98Z"/><path class="s" d="M84 92H98V164H84ZM130 116H148V164H130Z"/><path class="a" d="M54 94 80 44 106 94ZM92 118 108 92H140L156 118Z"/><path class="l" d="M72 104H80V116H72ZM72 128H80V140H72ZM106 126H116V138H106ZM122 144H134V164H122Z"/><path class="s" d="M79 26H81V48H79Z"/><path class="a" d="M81 27 98 32 81 38Z"/>` },
fraktion: { farben: ['#33313d', '#4c4957', '#8c2f3a', '#4c1620', '#f1dfb8', '#d9a441'], teile: `<rect class="h" width="200" height="200"/><path class="f" d="M0 156H200V200H0Z"/><path class="s" d="M36 22H164V30H36Z"/><circle class="a" cx="34" cy="26" r="7"/><circle class="a" cx="166" cy="26" r="7"/><path class="k" d="M48 30H152V168L100 142 48 168Z"/><path class="s" d="M128 30H152V168L128 156Z"/><path class="l" d="M100 52 111 80 141 82 118 101 126 130 100 113 74 130 82 101 59 82 89 80Z"/><circle class="k" cx="100" cy="94" r="10"/>` },
sonne: { farben: ['#f2c879', '#e0a24f', '#d4632b', '#8c2f1c', '#fff0c4', '#b23a1e'], teile: `
<rect class="h" width="200" height="200"/>${Array.from({ length: 16 }, (_, i) => `<path class="${i % 2 ? 'a' : 'k'}" d="M92 60 100 -6 108 60Z" transform="rotate(${i * 22.5} 100 96)"/>`).join('')}
<circle class="s" cx="100" cy="96" r="44"/><circle class="l" cx="100" cy="96" r="39"/><path class="s" d="M80 84Q87 78 93 84L92 88H81ZM107 84Q113 78 120 84L119 88H108ZM97 88 94 101H105L102 88ZM82 108Q100 128 118 108 100 117 82 108Z"/>
<path class="s" d="M0 200V172H12V160H20V172H36V150L46 134 56 150V172H74V164H84V172H112V156L120 142 128 156V172H150V158H160V172H176V146L184 132 192 146V172H200V200Z"/>` },
};
const mische = (a, b, p) => `#${[1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (100 - p)) / 100).toString(16).padStart(2, '0')).join('')}`;
/** Eine Zeichnung als SVG. stil: farbe, ein oder strich. */
export function zeichnungSvg(k, stil, c) {
  const z = ZEICHNUNGEN[k] ?? ZEICHNUNGEN.gegenstand, klassen = ['h', 'f', 'k', 's', 'l', 'a'];
  const f = stil === 'ein' ? [mische(c.akzent, c.grund, 34), mische(c.akzent, c.grund, 58), mische(c.tinte, c.grund, 62), mische(c.tinte, c.akzent, 78), mische(c.grund, c.akzent, 88), c.akzent] : z.farben;
  // Farben stehen direkt an den Formen, nicht in einem <style>: Das verbietet die Sicherheitsregel der Seite auch in Bildern.
  if (stil !== 'strich') return z.teile.replace(/class="(\w)"/g, (_, n) => `fill="${f[klassen.indexOf(n)]}"`);
  const strich = (w) => `stroke="${c.tinte}" stroke-width="${w}"`, blatt = (b, h) => `<rect width="${b}" height="${h}" fill="${c.grund}"/>`, rolle = { h: 'fill="url(#h)" stroke="none"', f: 'fill="url(#w)"', k: 'fill="url(#d)"', s: `fill="${c.tinte}"`, l: `fill="${c.grund}"`, a: `fill="${c.grund}"` };
  return `<defs><pattern id="h" width="200" height="5" patternUnits="userSpaceOnUse">${blatt(200, 5)}<path d="M0 2.5H200" ${strich(0.7)}/></pattern><pattern id="w" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(58)">${blatt(5, 5)}<path d="M0 0V5" ${strich(2.6)}/></pattern><pattern id="d" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">${blatt(4, 4)}<path d="M0 0V4" ${strich(0.9)}/></pattern></defs><g ${strich(1.7)} stroke-linejoin="round">${z.teile.replace(/class="(\w)"/g, (_, n) => rolle[n])}</g>`;
}

// ---- Rahmen: gezeichnet in Millimetern, passen darum auf jede Karte und jedes Blatt ----
const n1 = (z) => Math.round(z * 100) / 100;
let saat = 7; const zufall = () => ((saat = (saat * 16807) % 2147483647) / 2147483647);
/** c: Farben des Entwurfs. Liefert SVG-Teile. */
export function rahmenTeile(art, w, h, c) {
  const gr = w > 100, k = gr ? w / 98.7 : 1, r = (i, rx, s, f = c.akzent) => `<rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" rx="${rx}" fill="none" stroke="${f}" stroke-width="${s}"/>`;
  let s = '';
  if (art === 'linie') s = r(3 * k, 2 * k, .35 * k, c.tinte);
  if (art === 'doppel') s = r(2.6 * k, 0, .7 * k) + r(3.9 * k, 0, .2 * k);
  if (art === 'ecken') {
    const i = 3 * k, e = 5 * k, p = (x, y, dx, dy) => `M${x + dx * e * 2.4} ${y}H${x + dx * e}Q${x + dx * e} ${y + dy * e} ${x} ${y + dy * e}V${y + dy * e * 2.4}`;
    s = `<path d="M${i + e} ${i}H${w - i - e}Q${w - i - e} ${i + e} ${w - i} ${i + e}V${h - i - e}Q${w - i - e} ${h - i - e} ${w - i - e} ${h - i}H${i + e}Q${i + e} ${h - i - e} ${i} ${h - i - e}V${i + e}Q${i + e} ${i + e} ${i + e} ${i}Z" fill="none" stroke="${c.akzent}" stroke-width="${.45 * k}"/>` + [[i + 1.5 * k, i + 1.5 * k], [w - i - 1.5 * k, i + 1.5 * k], [i + 1.5 * k, h - i - 1.5 * k], [w - i - 1.5 * k, h - i - 1.5 * k]].map(([x, y]) => `<path d="M${x} ${y - 1.4 * k}L${x + 1.4 * k} ${y} ${x} ${y + 1.4 * k} ${x - 1.4 * k} ${y}Z" fill="${c.akzent}"/>`).join('');
  }
  if (art === 'ranke') {
    const i = 3.1 * k, st = 4.2 * k, zug = (lang, setze) => { const n = Math.round(lang / st / 2) * 2, d = lang / n; let p = `M${setze(0, 0)}`, bl = ''; for (let j = 0; j < n; j++) { const v = j % 2 ? 1 : -1; p += `Q${setze((j + .5) * d, v * 1.7 * k)} ${setze((j + 1) * d, 0)}`; const [x, y] = setze((j + .5) * d, -v * .9 * k).split(' ').map(Number); bl += j % 3 ? `<ellipse cx="${x}" cy="${y}" rx="${1.15 * k}" ry="${.6 * k}" transform="rotate(${v * 40} ${x} ${y})" fill="${j % 3 === 1 ? c.zweit : c.akzent}"/>` : `<circle cx="${x}" cy="${y}" r="${.62 * k}" fill="${c.akzent}"/>`; } return `<path d="${p}" fill="none" stroke="${c.zweit}" stroke-width="${.3 * k}"/>${bl}`; };
    s = zug(w - 2 * i, (a, b) => `${n1(i + a)} ${n1(i + b)}`) + zug(w - 2 * i, (a, b) => `${n1(i + a)} ${n1(h - i + b)}`) + zug(h - 2 * i, (a, b) => `${n1(i + b)} ${n1(i + a)}`) + zug(h - 2 * i, (a, b) => `${n1(w - i + b)} ${n1(i + a)}`) + r(5.5 * k, 0, .18 * k, c.tinte);
  }
  if (art === 'holz') {
    const b = 4.4 * k, z = 2.2 * k; let d = '';
    for (const [l, f] of [[w, (a, o) => `${n1(a)} ${n1(o)}`], [w, (a, o) => `${n1(a)} ${n1(h - o)}`], [h, (a, o) => `${n1(o)} ${n1(a)}`], [h, (a, o) => `${n1(w - o)} ${n1(a)}`]]) { const n = Math.round((l - 2 * b) / z), dd = (l - 2 * b) / n; for (let j = 0; j < n; j++) d += `M${f(b + j * dd, b - .5 * k)}L${f(b + (j + .5) * dd, 1.5 * k)} ${f(b + (j + 1) * dd, b - .5 * k)}Z`; }
    s = `<path d="M0 0H${w}V${h}H0ZM${b} ${b}V${h - b}H${w - b}V${b}Z" fill="${c.tinte}"/><path d="${d}" fill="${c.grund}"/>` + r(b + .8 * k, 0, .3 * k, c.tinte);
  }
  if (art === 'riss') {
    saat = 11; const b = 3.2 * k; let p = []; const st = 2.6 * k, j = () => b * (.45 + zufall() * .95);
    for (let x = b; x < w - b; x += st) p.push([x, j()]); for (let y = b; y < h - b; y += st) p.push([w - j(), y]); for (let x = w - b; x > b; x -= st) p.push([x, h - j()]); for (let y = h - b; y > b; y -= st) p.push([j(), y]);
    s = `<path fill-rule="evenodd" d="M0 0H${w}V${h}H0ZM${p.map((q) => q.map(n1).join(' ')).join('L')}Z" fill="${c.akzent}"/>`;
  }
  if (art === 'anhaenger') s = r(2.6 * k, 0, .3 * k, c.tinte) + `<circle cx="${w - 8 * k}" cy="${8 * k}" r="${3.2 * k}" fill="${c.akzent}" opacity=".85"/><circle cx="${w - 8 * k}" cy="${8 * k}" r="${1.7 * k}" fill="#fff" stroke="${c.tinte}" stroke-width="${.25 * k}"/>`;
  if (art === 'heft') s = `<path d="M${5.2 * k} 0V${h}" stroke="${c.akzent}" stroke-width="${.25 * k}" opacity=".7"/>` + Array.from({ length: gr ? 14 : 8 }, (_, i, n = gr ? 14 : 8) => `<circle cx="${2.5 * k}" cy="${n1((i + .5) * h / n)}" r="${.9 * k}" fill="#fff" stroke="${c.tinte}" stroke-width=".18" stroke-opacity=".5"/>`).join('');
  return s;
}
/** Kariert, liniert: liegt unter allem. */
export function grundTeile(art, w, h, c) {
  if (art !== 'heft') return '';
  let d = ''; for (let x = 4; x < w; x += 4) d += `M${x} 0V${h}`; for (let y = 4; y < h; y += 4) d += `M0 ${y}H${w}`;
  return `<path d="${d}" stroke="${c.tinte}" stroke-width=".12" opacity=".28"/>`;
}

// ---- Rückseiten: oben und unten gleich, damit man am Rücken nichts erkennt ----
export function rueckTeile(art, c) {
  const w = 63, h = 88, A = c.rmuster; let s = '';
  if (art === 'raute') { let d = ''; for (let i = -88; i < 160; i += 5) d += `M${i} 0L${i + 52} 88M${i} 88L${i + 52} 0`; s = `<path d="${d}" stroke="${A}" stroke-width=".25"/>`; }
  if (art === 'strahlen') s = Array.from({ length: 32 }, (_, i) => `<path d="M31.5 44 ${n1(31.5 + 70 * Math.cos(i * Math.PI / 16 - .045))} ${n1(44 + 70 * Math.sin(i * Math.PI / 16 - .045))} ${n1(31.5 + 70 * Math.cos(i * Math.PI / 16 + .045))} ${n1(44 + 70 * Math.sin(i * Math.PI / 16 + .045))}Z" fill="${A}" opacity="${i % 2 ? .55 : 1}"/>`).join('') + `<circle cx="31.5" cy="44" r="15" fill="${c.rgrund}" stroke="${A}" stroke-width=".7"/>`;
  if (art === 'schuppen') { let d = ''; for (let y = -4, z = 0; y < 92; y += 4, z++) for (let x = z % 2 ? -4 : 0; x < 68; x += 8) d += `M${x} ${y}A4 4 0 0 0 ${x + 8} ${y}`; s = `<path d="${d}" fill="none" stroke="${A}" stroke-width=".35"/>`; }
  if (art === 'mond') s = [8, 80].map((y) => [-2, -1, 0, 1, 2].map((i) => `<circle cx="${31.5 + i * 9}" cy="${y + 2 * (y < 44 ? 1 : -1)}" r="3" fill="${A}"/>${i ? `<circle cx="${31.5 + i * 9 - i * .9}" cy="${y + 2 * (y < 44 ? 1 : -1)}" r="${Math.abs(i) > 1 ? 2.9 : 2.2}" fill="${c.rgrund}"/>` : ''}`).join('')).join('') + `<path d="M8 44Q31.5 14 55 44 31.5 74 8 44Z" fill="none" stroke="${A}" stroke-width=".6"/><path d="M13 44Q31.5 22 50 44 31.5 66 13 44Z" fill="none" stroke="${A}" stroke-width=".25"/><circle cx="31.5" cy="44" r="9.5" fill="${A}"/>` + Array.from({ length: 12 }, (_, i) => `<path d="M31.5 17V${i % 2 ? 21 : 24}" stroke="${A}" stroke-width=".4" transform="rotate(${i * 30} 31.5 44)"/>`).join('');
  if (art === 'flecht') { let d = ''; for (let y = 0; y < 92; y += 6) for (let x = 0; x < 66; x += 6) d += (x + y) / 6 % 2 ? `M${x} ${y + 1.5}H${x + 6}M${x} ${y + 3}H${x + 6}M${x} ${y + 4.5}H${x + 6}` : `M${x + 1.5} ${y}V${y + 6}M${x + 3} ${y}V${y + 6}M${x + 4.5} ${y}V${y + 6}`; s = `<path d="${d}" stroke="${A}" stroke-width=".4"/>`; }
  if (art === 'kratzer') { saat = 23; let d = ''; for (let i = 0; i < 60; i++) { const x = zufall() * 63, y = zufall() * 44, l = 6 + zufall() * 16, q = [x, y, x + l * .5, y + l]; d += `M${q.map(n1).join(' ')}M${[63 - q[0], 88 - q[1], 63 - q[2], 88 - q[3]].map(n1).join(' ')}`; } s = `<path d="${d.replace(/M([\d.-]+) ([\d.-]+) /g, 'M$1 $2L')}" stroke="${A}" stroke-width=".5"/>`; }
  if (art === 'schild') { let d = ''; for (let y = -2, z = 0; y < 92; y += 8.2, z++) for (let x = z % 2 ? -4.5 : 0; x < 66; x += 9) d += `M${x + 1} ${y}H${x + 8}V${y + 4}Q${x + 8} ${y + 7} ${x + 4.5} ${y + 8.6} ${x + 1} ${y + 7} ${x + 1} ${y + 4}Z`; s = `<path d="${d}" fill="none" stroke="${A}" stroke-width=".35"/>`; }
  // Gerichtete Muster: untere Hälfte ist die gedrehte obere.
  if (['schuppen', 'flecht', 'kratzer', 'schild'].includes(art)) { const id = 'rk'; s = `<clipPath id="${id}c"><path d="M0 0H63V44H0Z"/></clipPath><g id="${id}" clip-path="url(#${id}c)">${s}</g><use href="#${id}" transform="rotate(180 31.5 44)"/>`; }
  return `<rect width="63" height="88" fill="${c.rgrund}"/>${s}<rect x="3" y="3" width="57" height="82" rx="1.5" fill="none" stroke="${A}" stroke-width=".7"/>`;
}

export const SIEGEL = (c) => `<path d="M20 1Q27 0 31 5 38 8 38 16 41 23 36 29 33 37 25 37 17 41 11 36 3 34 3 26-1 18 4 12 8 3 20 1Z" fill="${c.wachs}"/><circle cx="20" cy="20" r="13" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/><path d="M20 10 22.5 17.5 30 20 22.5 22.5 20 30 17.5 22.5 10 20 17.5 17.5Z" fill="#fff" fill-opacity=".55"/>`;
