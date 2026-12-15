# BrewBox

Karteikasten für Spielleiter: Welten bauen im Kasten, Karten ausspielen auf dem Spieltisch.

**Stand:** Technik und Kartenlayout. Noch nicht das fertige Programm.

- Läuft komplett im Browser, ohne eigenen Server: <https://carved94.github.io/BrewBox/>
- Die Inhalte liegen im privaten Repo `BrewBox-Daten`. **Dieses Repo ist öffentlich:** keine Schlüssel, keine Kampagnentexte, keine Regelwerksinhalte.
- Jedes Gerät hat eine volle Kopie und arbeitet auch ohne Netz weiter.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `spieltisch.html`, `kasten.html` | Die zwei Fenster. Ihre Titel „BrewBox Spieltisch“ und „BrewBox Kasten“ sind fest, BrewBot erkennt sie daran |
| `js/speicher.js` | Kopie auf dem Gerät, meldet Änderungen an alle Fenster |
| `js/abgleich.js` | Abgleich mit GitHub, zwei Fassungen bei gleichzeitiger Änderung |
| `js/haende.js` | Hände: Dateien mit dem Raster der Karten, und was gerade auf dem Tisch liegt |
| `js/eintrag.js` | Markdown-Dateien lesen und schreiben, Kartenarten |
| `js/karte.js` | Macht aus dem Text eines Eintrags die Karte auf dem Spieltisch |
| `DESIGN.md` | Gestaltung „Nachtpapier“ |
| `sw.js` | Hält das Programm offline verfügbar |
| `pruefung/los.sh` | Automatische Prüfung mit zwei simulierten Geräten |

## So liest die Karte den Text

Das ist die Ablage in der Datei. Formulare dafür kommen mit der Werkstatt.

| Im Text | Auf der Karte |
|---|---|
| `art:` und `unterart:` im Kopf der Datei | Form, Symbol und Beschriftung. Arten: person, ort, szene, skript, notiz, statblock |
| `Stimme: …`, `Geste: …`, `Will: …`, `Anker: …`, `Wer: …`, `Angriff: …` am Anfang | Immer sichtbar |
| `SG: …`, `Schwellen: …`, `Treffer: …`, `Stress: …` | Kacheln |
| `Pegel: 1` | Drei Punkte im Kopf, antippbar. `Tabubruch: …` erscheint erst bei Pegel 3 |
| `## Spielen` | Eine Seite der Karte |
| `### Bild`, `- Punkt`, `**fett**` | Zwischenüberschrift, Aufzählung, Hervorhebung |

Nur in Skripten:

| Im Text | Auf der Karte |
|---|---|
| `**NAME**` allein in der Zeile | Sprecher |
| Absatz | Ein Atemzug |
| `> *Text*` | Regie, ausblendbar |
| `**⏸ Pause**`, `**⏸⏸ lange Pause**` | Pausenzeichen |
| `==Text==` | Formel |
| `varianten: A \| B` im Kopf, dann `::: A` bis `:::` | Umschalter, nur der passende Text ist zu sehen |
| Alles nach einer Zeile `---` | „Am Tisch (nicht vorlesen)“, eingeklappt |

Offene Seite, Variante und Pegel gelten nur für den Abend und nur auf diesem Gerät. Die Datei ändert sich dadurch nie.
