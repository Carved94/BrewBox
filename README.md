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
| `js/leiste.js` | Die Playmat als Leiste geschlossener Hände: unten auf dem Spieltisch, im Kasten als Fenster „Hände bearbeiten“ |
| `js/vorbereiten.js` | „Session vorbereiten“: Karten auf die Hände der Playmat verteilen |
| `js/werkstatt.js` | „Welt bauen“: links Orte und Sammlungen, Mitte die Akte, rechts die Zusammenhänge |
| `js/akte.js` | Zerlegt eine Datei verlustfrei in Felder, Vorlagen mit Fragen je Art, Verbindungen |
| `js/schreibfeld.js` | Schreiben ohne sichtbare Zeichen: Text der Datei hin und zurück |
| `js/bilder.js` | Bilder: verkleinern, auf dem Gerät aufheben, anzeigen |
| `js/netz.js`, `js/landkarte.js`, `js/zoomen.js` | Beziehungsnetz aus den Akten, Landkarten mit Pins, gemeinsames Zoomen |
| `js/abend.js` | Der laufende Abend als Datei: Tisch, Pegel, Furcht auf allen Geräten gleich |
| `js/nachtrag.js` | Nach dem Abend: Chronik, Zustand, enthüllte Geheimnisse, Protokoll |
| `js/skriptfeld.js` | Skripte als Bausteine bearbeiten |
| `js/jetzt.js` | Was hängt mit den Karten auf dem Tisch zusammen? |
| `js/ziehen.js` | Ziehen mit Maus (sofort) und Finger (nach kurzem Halten) |
| `js/zurueck.js` | „Rückgängig“ für alle Fenster des Geräts |
| `js/eintrag.js` | Markdown-Dateien lesen und schreiben, Kartenarten |
| `js/karte.js` | Macht aus dem Text eines Eintrags die Karte auf dem Spieltisch, klein und aufgeschlagen |
| `DESIGN.md` | Gestaltung „Nachtpapier“ |
| `sw.js` | Hält das Programm offline verfügbar |
| `pruefung/los.sh` | Automatische Prüfung mit zwei simulierten Geräten |

## So liest die Karte den Text

Das ist die Ablage in der Datei. In der Werkstatt sind es Felder.

| Im Text | Auf der Karte |
|---|---|
| `art:` und `unterart:` im Kopf der Datei | Form, Symbol und Beschriftung. Arten: person, ort, fraktion, plot, szene, skript, notiz, statblock, encounter |
| `Stimme: …`, `Geste: …`, `Will: …`, `Anker: …`, `Wer: …`, `Angriff: …` am Anfang | Immer sichtbar |
| `SG: …`, `Schwellen: …`, `Treffer: …`, `Stress: …` | Kacheln |
| `Pegel: 1` | Drei Punkte im Kopf, antippbar. `Tabubruch: …` erscheint erst bei Pegel 3 |
| `## Spielen` | Eine Seite der Karte |
| `### Bild`, `- Punkt`, `**fett**` | Zwischenüberschrift, Aufzählung, Hervorhebung |

Hände und Playmats sind Listen von Pfaden (`- welt/art/name.md`). In einer Hand ist jedes `##` eine Spalte, in einer Playmat (`welt/playmat/name.md`) eine Zwischenüberschrift. Dieselbe Hand darf in mehreren Playmats stehen.

Aufgeschlagen wird jede Zwischenüberschrift ein eigenes Feld. Beginnen alle Punkte einer Liste mit `**Wenn:**`, wird daraus eine Tabelle „wenn, dann“.

Gelöschtes trägt im Kopf der Datei `papierkorb: JJJJ-MM-TT` und bleibt erhalten.

Für die Werkstatt, im Kopf der Datei:

| Zeile | Bedeutung |
|---|---|
| `ort: welt/ort/name.md`, `fraktion: …` | Wo etwas liegt, wozu es gehört. Orte in Orten ergeben den Baum |
| `verbindung1: dienst \| welt/person/name.md \| ein paar Worte` | Verbindung mit Art. Sie steht nur in einer Datei, gezeigt wird sie in beiden Akten |
| `bild: welt/bild/name.jpg` | Bild des Eintrags. Ein neues Bild bekommt immer einen neuen Namen |
| `zweck: Dread`, `zustand: geflohen` | Zweck einer Szene, Zustand einer Person |
| `pin1: welt/ort/name.md \| 0.25 \| 0.5` | Pin auf einer Landkarte, als Anteil von Breite und Höhe |
| `alias: Kurzname, Rufname` | Daran werden Namen im Text erkannt. Bei Orten steht der erste im Baum |
| `- **Enthüllt:** Satz` unter `## Geheimnisse` | Die Spieler wissen es |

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

Variante und Pegel gelten nur für den Abend, auf allen Geräten. Die offene Seite gilt je Gerät. Die Datei der Karte ändert sich dadurch nie.

`welt/abend/jetzt.md` hält Tisch, Pegel, Varianten und Furcht. Treffen hier zwei Fassungen aufeinander, gilt je Stück die spätere Änderung. `welt/netz/plaetze.md` merkt sich festgehaltene Plätze im Netz.
