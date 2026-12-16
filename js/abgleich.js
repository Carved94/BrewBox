// Abgleich zwischen der Kopie auf dem Gerät und dem privaten Repo. Überschreibt nie still:
// Wurde ein Eintrag hier und dort geändert, bleiben beide Fassungen, bis Daniel wählt.
import { API, REPO, ZWEIG } from './config.js';
import { alle, hole, aendere, aendereViele, angabe, setzeAngabe, melden } from './speicher.js';
import { lies } from './eintrag.js';
import { istAbend, mische } from './abend.js';
import { holeBild, bildPfade, legeBild, vergissBild, wartendeBilder, inB64 as bildInB64, ausB64 as bildAusB64 } from './bilder.js';

const SCHONFRIST = 60_000; // so lange gilt nach eigenem Hochladen ein veralteter Stand von GitHub als veraltet
const TAKT = 20_000;

class ApiFehler extends Error {
  constructor(status, text) { super(text); this.status = status; }
}

async function api(weg, { schluessel, ...rest } = {}) {
  const frage = {
    ...rest,
    cache: 'no-store', // GitHub erlaubt sonst 60 s alte Antworten
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${schluessel ?? await angabe('schluessel')}`,
    },
  };
  let antwort;
  // Bei wackligem WLAN scheitert oft nur eine Anfrage von vielen. Lesen darf man gefahrlos noch einmal.
  for (let versuch = 0; !antwort; versuch++) {
    try { antwort = await fetch(API + weg, frage); } catch (f) {
      if (rest.method || versuch > 1 || !navigator.onLine) throw f;
      await new Promise((ok) => setTimeout(ok, 300 * (versuch + 1)));
    }
  }
  if (!antwort.ok) throw new ApiFehler(antwort.status, `GitHub antwortet mit ${antwort.status}`);
  return antwort.json();
}

const ausB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const inB64 = (s) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(''));

export async function anmelden(schluessel) {
  let repo;
  try { repo = await api(`/repos/${REPO}`, { schluessel }); } catch (f) { throw new Error(erklaere(f)); }
  if (!repo.private) throw new Error(`Das Repo ${REPO} ist öffentlich. Stell es erst auf privat, sonst kann jeder mitlesen.`);
  await setzeAngabe('schluessel', schluessel);
  await navigator.storage?.persist?.();
  melden({ art: 'anmeldung' });
}

function erklaere(f) {
  if (!(f instanceof ApiFehler)) return 'Keine Verbindung zu GitHub.';
  if (f.status === 401) return 'GitHub lehnt den Schlüssel ab. Er ist falsch kopiert oder abgelaufen.';
  if (f.status === 404) return `Der Schlüssel darf das Repo ${REPO} nicht lesen.`;
  if (f.status === 403) return 'Der Schlüssel darf nicht schreiben, oder GitHub bremst gerade. „Contents“ muss auf „Read and write“ stehen.';
  return `${f.message}. Nächster Versuch folgt von selbst.`;
}

async function herunter() {
  const baum = await api(`/repos/${REPO}/git/trees/${ZWEIG}?recursive=1`);
  if (baum.truncated) throw new Error('Das Repo ist zu groß für diesen Abgleich.');
  const dort = new Map(baum.tree.filter((d) => d.type === 'blob' && /\/.*\.md$/.test(d.path)).map((d) => [d.path, d.sha]));
  const bilder = new Map(baum.tree.filter((d) => d.type === 'blob' && /^[^/]+\/bild\/[^/]+\.jpg$/.test(d.path)).map((d) => [d.path, d.sha]));
  const hier = new Map((await alle()).map((e) => [e.pfad, e]));
  const frisch = (e) => Date.now() - (e.hochgeladen ?? 0) < SCHONFRIST;
  const schritte = []; // alles Geholte, gespeichert in einem Zug

  const holen = [...dort].filter(([pfad, sha]) => {
    const e = hier.get(pfad);
    return !(e && (e.sha === sha || e.konflikt?.sha === sha || (e.vorher === sha && frisch(e))));
  });
  // Acht zugleich, sonst dauert der erste Abgleich mit jedem Eintrag länger.
  const ergebnis = await Promise.allSettled(Array.from({ length: 8 }, async () => {
    for (let naechster; (naechster = holen.shift());) {
      const [pfad, sha] = naechster;
      const text = ausB64((await api(`/repos/${REPO}/git/blobs/${sha}`)).content);
      schritte.push([pfad, (jetzt) => {
        if (!jetzt || !jetzt.wartet || jetzt.text === text) return { pfad, text, sha, wartet: false };
        if (istAbend(pfad)) { const m = mische(text, jetzt.text); return { pfad, text: m, sha, wartet: m !== text }; }
        return { ...jetzt, konflikt: { text, sha } };
      }]);
    }
  }));
  for (const e of hier.values()) {
    if (dort.has(e.pfad) || !e.sha || frisch(e)) continue;
    // Dort gelöscht: hier auch entfernen, außer es warten noch eigene Änderungen. Dann wird neu angelegt.
    schritte.push([e.pfad, (jetzt) => (!jetzt ? undefined : jetzt.wartet ? { ...jetzt, sha: undefined, konflikt: undefined } : null)]);
  }
  await aendereViele(schritte);
  if (schritte.length) melden({ art: 'eintraege' });
  // Brach unterwegs die Verbindung ab, bleibt das bis dahin Geholte erhalten. Der Rest folgt beim nächsten Versuch.
  const abbruch = ergebnis.find((x) => x.status === 'rejected');
  if (abbruch) throw abbruch.reason;
  return bilder;
}

/** Bilder kommen zuletzt: Text ist am Tisch wichtiger. Ein Bild ändert sich nie, ein neues bekommt einen neuen Namen. */
async function bilderHerunter(dort) {
  const hier = new Set(await bildPfade()), fehlen = [...dort].filter(([pfad]) => !hier.has(pfad));
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let naechstes; (naechstes = fehlen.shift());) {
      const [pfad, sha] = naechstes;
      await legeBild({ pfad, daten: bildAusB64((await api(`/repos/${REPO}/git/blobs/${sha}`)).content), wartet: false });
      melden({ art: 'eintraege' });
    }
  }));
  for (const pfad of hier) {
    if (dort.has(pfad)) continue;
    const b = await holeBild(pfad);
    if (b && !b.wartet && Date.now() - (b.hochgeladen ?? 0) > SCHONFRIST) await vergissBild(pfad);
  }
}
async function bilderHinauf() {
  for (const pfad of await wartendeBilder()) {
    const b = await holeBild(pfad);
    try {
      await api(`/repos/${REPO}/contents/${pfad.split('/').map(encodeURIComponent).join('/')}`, {
        method: 'PUT', body: JSON.stringify({ message: 'Bild hinzugefügt', content: await bildInB64(b.daten), branch: ZWEIG }),
      });
    } catch (f) {
      if (f.status === 409) { bald(1500); continue; } // gerade schreibt jemand anders, gleich noch einmal
      if (f.status !== 422) throw f; // 422: liegt schon dort, nur die Antwort ging verloren
    }
    await legeBild({ ...b, wartet: false, hochgeladen: Date.now() });
  }
}

async function hinauf() {
  let abendSpaeter = false;
  for (const { pfad } of (await alle()).filter((e) => e.wartet && !e.konflikt)) {
    const e = await hole(pfad);
    if (!e?.wartet || e.konflikt) continue;
    // Am Abend ändert sich ständig etwas. Höchstens alle zehn Sekunden, sonst bremst GitHub irgendwann.
    if (istAbend(pfad) && Date.now() - (e.hochgeladen ?? 0) < 10_000) { abendSpaeter = true; continue; }
    let antwort;
    try {
      antwort = await api(`/repos/${REPO}/contents/${pfad.split('/').map(encodeURIComponent).join('/')}`, {
        method: 'PUT',
        body: JSON.stringify({
          message: `${lies(e.text).felder.name || pfad} ${e.sha ? 'geändert' : 'angelegt'}`,
          content: inB64(e.text), branch: ZWEIG, sha: e.sha,
        }),
      });
    } catch (f) {
      // Dort liegt inzwischen eine andere Fassung. Der nächste Durchlauf holt sie und meldet den Konflikt.
      if (f.status === 409 || f.status === 422) { bald(1500); continue; }
      throw f;
    }
    await aendere(pfad, (jetzt) => ({
      ...jetzt, sha: antwort.content.sha, vorher: e.sha, hochgeladen: Date.now(), wartet: jetzt.text !== e.text,
    }));
    melden({ art: 'eintraege' });
  }
  if (abendSpaeter) bald(10_000);
}

let uhr, fehlschlaege = 0;
export function bald(ms = 2500) {
  clearTimeout(uhr);
  uhr = setTimeout(abgleichen, ms);
}

/** Läuft immer nur in einem Fenster gleichzeitig. */
export async function abgleichen() {
  if (!await angabe('schluessel')) return;
  await navigator.locks.request('brewbox-abgleich', { ifAvailable: true }, async (frei) => {
    if (!frei) { bald(3000); return; }
    let fehler = '';
    try { const bilder = await herunter(); await bilderHinauf(); await hinauf(); await bilderHerunter(bilder); } catch (f) { fehler = erklaere(f); console.warn('Abgleich', f); await new Promise((ok) => setTimeout(ok, 250)); } // reißt die Verbindung ab, weil die Seite gerade geht, schreibt sie nichts mehr
    // Die ersten Male gleich wieder versuchen, danach reicht der übliche Takt.
    fehlschlaege = fehler ? fehlschlaege + 1 : 0;
    if (fehlschlaege && fehlschlaege < 4 && navigator.onLine) bald(1500 * fehlschlaege);
    await setzeAngabe('stand', { fehler, zeit: fehler ? (await angabe('stand'))?.zeit : Date.now() }).catch(() => {});
    melden({ art: 'stand' });
  });
}

export async function speichere(pfad, text) {
  let anders = false;
  await aendere(pfad, (e) => {
    if (e?.text === text) return undefined;
    anders = true;
    return { ...(e ?? { pfad }), text, wartet: true };
  });
  if (!anders) return;
  melden({ art: 'eintraege' });
  bald();
}

/**
 * Ändert einen Eintrag mit f(alter Text). Liefert f null, hat sich dieselbe Stelle inzwischen anderswo geändert:
 * Dann bleiben beide Fassungen liegen (`meine` ist die eigene), bis Daniel wählt.
 */
export async function schreibeStelle(pfad, f, meine) {
  let anders = false;
  await aendere(pfad, (e) => {
    if (!e) return undefined;
    const neu = f(e.text);
    if (neu === e.text) return undefined;
    anders = true;
    if (neu !== null) return { ...e, text: neu, wartet: true };
    return { ...e, text: meine(e.text), wartet: true, konflikt: e.konflikt ?? { text: e.text, sha: e.sha, wartet: e.wartet } };
  });
  if (!anders) return;
  melden({ art: 'eintraege' });
  bald();
}

export async function entscheide(pfad, welche) {
  await aendere(pfad, (e) => {
    if (!e?.konflikt) return undefined;
    const { konflikt, ...rest } = e;
    return welche === 'dort'
      ? { pfad, text: konflikt.text, sha: konflikt.sha, wartet: !!konflikt.wartet }
      : { ...rest, sha: konflikt.sha, wartet: true };
  });
  melden({ art: 'eintraege' });
  bald(200);
}

export async function standText() {
  const stand = await angabe('stand');
  const liste = (await alle()).filter((e) => !istAbend(e.pfad)); // der laufende Abend gleicht sich nebenher ab
  const warten = liste.filter((e) => e.wartet).length + (await wartendeBilder()).length;
  const konflikte = liste.filter((e) => e.konflikt).length;
  const offen = warten ? `${warten} ${warten === 1 ? 'Änderung wartet' : 'Änderungen warten'}` : '';
  if (konflikte) return { text: `${konflikte} ${konflikte === 1 ? 'Eintrag hat' : 'Einträge haben'} zwei Fassungen`, art: 'achtung' };
  if (!navigator.onLine) return { text: ['Offline', offen].filter(Boolean).join(', '), art: 'achtung' };
  if (stand?.fehler) return { text: [stand.fehler, offen].filter(Boolean).join(' '), art: 'achtung' };
  if (offen) return { text: offen, art: 'wartet' };
  if (!stand?.zeit) return { text: 'Noch nicht abgeglichen', art: 'wartet' };
  return { text: `Abgeglichen um ${new Date(stand.zeit).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`, art: 'gut' };
}

export function starteAbgleich() {
  abgleichen();
  setInterval(() => document.visibilityState === 'visible' && abgleichen(), TAKT);
  addEventListener('online', abgleichen);
  addEventListener('offline', () => melden({ art: 'stand' }));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && abgleichen());
}
