# BrewBox

Karteikasten für Spielleiter: Welten bauen im Kasten, Karten ausspielen auf dem Spieltisch.

**Stand:** Kasten, Spieltisch, Weltenuhr, Beziehungsnetz, Ausgabe für Spieler und Regelwerk mit Kampf am Tisch, Druck als PDF, Review für alles Unfertige und eine eigene Stimmung je Welt.

- Läuft komplett im Browser, ohne eigenen Server: <https://carved94.github.io/BrewBox/>
- Die Inhalte liegen im privaten Repo `BrewBox-Daten`. **Dieses Repo ist öffentlich:** keine Schlüssel, keine Kampagnentexte, keine Regelwerksinhalte.
- Jedes Gerät hat eine volle Kopie und arbeitet auch ohne Netz weiter.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `spieltisch.html`, `kasten.html` | Die zwei Fenster. Ihre Titel „BrewBox Spieltisch“ und „BrewBox Kasten“ sind fest, BrewBot erkennt sie daran |
| `js/speicher.js` | Kopie auf dem Gerät, meldet Änderungen an alle Fenster |
| `js/abgleich.js` | Abgleich mit GitHub, zwei Fassungen bei gleichzeitiger Änderung |
| `js/haende.js` | Hände: Dateien mit dem Raster der Karten, und was gerade auf dem Tisch liegt. Akten hintereinander stehen im Kopf: `buendel: pfad, pfad / pfad, pfad` |
| `js/leiste.js` | Die Playmat als Leiste geschlossener Hände: unten auf dem Spieltisch, im Kasten als Fenster „Hände bearbeiten“ |
| `js/vorbereiten.js` | „Session vorbereiten“: Karten auf die Hände der Playmat verteilen. Folgt der gewählten Welt, der Spieltisch behält seine Playmat |
| `js/werkstatt.js` | „Welt bauen“: links Orte und Sammlungen, Mitte die Akte, rechts die Zusammenhänge |
| `js/akte.js` | Zerlegt eine Datei verlustfrei in Felder, Vorlagen mit Fragen je Art, Verbindungen |
| `js/schreibfeld.js` | Schreiben ohne sichtbare Zeichen: Text der Datei hin und zurück |
| `js/bilder.js` | Bilder: verkleinern, auf dem Gerät aufheben, anzeigen |
| `js/netz.js`, `js/landkarte.js`, `js/zoomen.js` | Beziehungsnetz aus den Akten, Landkarten mit Pins, gemeinsames Zoomen |
| `js/abend.js` | Der laufende Abend als Datei: Tisch, Pegel, Furcht auf allen Geräten gleich |
| `js/nachtrag.js` | Nach dem Abend: legt die Session in der Chronik an, setzt Zustand und enthüllte Geheimnisse |
| `js/chronik.js` | Die Chronik: alle Sessions an einem Ort, jedes Ereignis mit Verweisen auf seine Akten. Akten und Tischkarten zeigen es von dort |
| `js/zeit.js` | Kalender, Ereignisse, Countdowns, Fenster „Zeit vergeht“ und „Eingriff der Spieler“ |
| `js/uhr.js` | Weltenuhr (Startseite), Kalender, Ablaufplan |
| `js/geschichte.js` | Die Vergangenheit: Zeitleiste, Liste, Zeitalter, Zeitangaben lesen |
| `js/leitfragen.js` | Felder für lange Texte, Leitfragen, Sorten der Lore |
| `js/regeln.js` | Regelkern ohne Oberfläche: Regeldateien lesen und schreiben, Kampfpunkte, Phasen, Würfel, Loot. Enthält keine Regelwerksinhalte |
| `js/sammlung.js` | Ordner in Sammlungen und eigene Sammlungen |
| `js/archiv.js` | Archiv für gespielte Playmats und Hände. Im Kopf der Datei steht dann `archiv: Datum` |
| `js/klappe.js` | Kleines Fenster an einem Knopf, übersteht das Neuzeichnen |
| `js/kampf.js` | Gegner, Kolosse, Schauplätze und Gegenstände auf der Karte, das Kampfbrett, der Stand eines Kampfs |
| `js/regelakte.js` | Das Regelwerk im Kasten: Listen, Formulare, Fähigkeiten übernehmen, Encounter bauen, Loot ziehen, Beute |
| `js/druck.js` | Spielkarten, Karteikarten, Handouts und Landkarten als PDF in echten Millimetern |
| `js/satz.js` | Text in Zeilen auf die Leinwand setzen |
| `js/kartenstil.js` | Entwürfe für Spielkarten und Handouts: vier feste, eigene aus dem Baukasten, Satz und Bildstile |
| `js/kartenbilder.js` | Zeichnungen, Rahmen und Rückseiten, alle selbst gezeichnet. `js/svgmalen.js` malt sie auf die Leinwand |
| `js/kartenwerkstatt.js` | Der Baukasten „Karten gestalten“ |
| `js/auftrag.js` | Review: vormerken, Entwürfe sammeln, Vorschläge vergleichen und Feld für Feld übernehmen |
| `js/menue.js` | Linke Leiste ordnen, Spalten breiter ziehen, einklappen und tauschen. Gilt je Gerät |
| `js/stimmung.js` | Farbe und Bild einer Welt: Kopf der Weltenuhr und Hintergrund |
| `js/banner.js` | Banner aus Bildern: Bereich wählen, verschwommener Hintergrund |
| `js/welten.js` | Welten anlegen, umbenennen, weglegen, löschen, zurückholen |
| `js/fuerspieler.js` | Freigegebene Texte für Discord, als Bild oder auf Papier |
| `js/notablage.js` | Getipptes überlebt auch das Schließen mitten im Wort |
| `js/skriptfeld.js` | Skripte als Bausteine bearbeiten |
| `js/jetzt.js` | Was hängt mit den Karten auf dem Tisch zusammen? |
| `spieler.html`, `js/schirm.js`, `js/zeigen.js` | Spielerfenster: zeigt nur Bild und Text „Für Spieler“ dessen, was mit „Zeigen“ angetippt wurde |
| `js/neuekarte.js`, `js/namen.js` | „+ Karte“ am Tisch: Art wählen, Namen für erfundene Leute |
| `js/legende.js` | Kartenarten: Form, Farbe und Zeichen, dazu das Kennzeichen über jeder Akte |
| `js/ziehen.js` | Ziehen mit Maus (sofort) und Finger (nach kurzem Halten) |
| `js/zurueck.js` | „Rückgängig“ für alle Fenster des Geräts |
| `js/eintrag.js` | Markdown-Dateien lesen und schreiben, Kartenarten |
| `js/karte.js` | Macht aus dem Text eines Eintrags die Karte auf dem Spieltisch, klein und aufgeschlagen |
| `DESIGN.md` | Gestaltung „Nachtpapier“ |
| `sw.js` | Hält das Programm offline verfügbar. Eine Fassung lädt ganz oder gar nicht und wechselt erst auf Knopfdruck |
| `pruefung/fassung.py` | Stempelt `sw.js` vor dem Hochladen |
| `pruefung/los.sh` | Automatische Prüfung mit zwei simulierten Geräten (Chromium) |
| `pruefung/browser.py` | Die wichtigsten Handgriffe in echtem Firefox und in WebKit, dem Kern von Safari |

## So liest die Karte den Text

Das ist die Ablage in der Datei. In der Werkstatt sind es Felder.

| Im Text | Auf der Karte |
|---|---|
| `art:` und `unterart:` im Kopf der Datei | Form, Symbol und Beschriftung. Arten: person, sc, ort, fraktion, plot, lore, geschichte, szene, skript, notiz, statblock, encounter, schauplatz, gegenstand, loot, handout |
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
| `## Ausführlich`, darunter `### Titel` | Lange Texte und eigene Abschnitte. Sie stehen nur in der Akte, nie auf der Karte |
| `unterart: Legende` | Sorte einer Lore. Häppchen für den Tisch liegen unter `## Geheimnisse` |
| `verbindung1: betrifft \| …` | Lore oder Vergangenes gehört zu diesem Eintrag. Die Zeile steht immer bei der Lore |
| `von: -400`, `bis: -380/2/14` | Vergangenes: Jahre seit Beginn eurer Geschichte, wahlweise `/Monat/Tag`. Dazu `ungefaehr: ja`, `gruppe: Kriege`, `zeichen: Krieg`, `zeitalter: ja` |
| `art: protokoll`, `nummer: 3`, `tag: 2026-01-20` | Eine Session. Unter `## Ereignisse` steht `- Was geschah`, darunter eingerückt `→ betrifft: welt/person/name.md \| Mara` (Akte oder bloßer Name) und `→ weiß davon: Der Graf über seine Möwen` |
| `pin1: welt/ort/name.md \| 0.25 \| 0.5` | Pin auf einer Landkarte, als Anteil von Breite und Höhe |
| `alias: Kurzname, Rufname` | Daran werden Namen im Text erkannt. Bei Orten steht der erste im Baum |
| `tag: 3`, `stufe: 2`, `laeuft: allein` oder `gruppe`, `nach: welt/ereignis/name.md` | Ereignis: wann, ob es auf die Gruppe wartet, woran es hängt. `stufe` zählt die Tageszeiten ab 0 |
| `stand: passiert` oder `verhindert`, `wissen: bekannt` | Entschieden, und ob die Spieler davon wissen |
| `uhr: 3 \| 6`, `takt: tag`, `stufe` oder `hand`, `bedingung: …` | Countdown an Plot oder Fraktion, noch 3 von 6. Unter `## Phasen` steht `- 2: was dann geschieht`, unter `## Ausgänge` `- 2: zählt doppelt` |
| `## Für Spieler`, `spielername: …` | Nur dieser Text geht hinaus, unter dieser Überschrift |
| `- **Enthüllt:** Satz` unter `## Geheimnisse` | Die Spieler wissen es |

Regelwerk und Kampf. `regelwerk/` ist keine Welt, alle Welten teilen es sich:

| Datei | Aufbau |
|---|---|
| `regelwerk/statblock/name.md` | Im Kopf `rang`, `typ`, `waffe`, `reichweite`, `schaden`, `phase2: Pfad`, `geprueft: ja`. Oben `SG`, `Schwellen`, `Treffer`, `Stress`, `Angriff`. Je Fähigkeit `### Name \| Aktion \| Countdown 1W6 ↻ Name \| aus Herkunft`, Fragen als Zitat am Ende |
| `## Segment: Bein` in einem Statblock | Teil eines Kolosses: `- Anzahl: 2`, `- SG: 14`, `- Treffer: 3`, dann seine Fähigkeiten. Ohne `Treffer` ist er immun |
| `regelwerk/schauplatz`, `gegenstand`, `loot` | Ebenso. Loot: `wuerfel: Gewöhnlich = 1W12 \| …` im Kopf, je Zeile `- 1–3: Pfad` |
| `welt/encounter/name.md` | Im Kopf `sc`, `stufe`, `leichter`, `mehrschaden`, `schwerer`, `schauplatz`, `ordner`. Unter `## Gruppen` je `### Gruppe` Zeilen `- Pfad \| Name \| herbeigerufen, versteckt \| Kennung`, unter `## Countdowns` `- Name \| 6 ↻ \| Kennung` |
| `welt/sammlung/name.md` | Eigene Sammlung: lose Pfade, dann je `## Ordner` Zeilen `- Pfad`. `ordner-plot.md` mit `von: plot` ordnet die Liste „Plots“. Die Einträge selbst wissen davon nichts, einer darf in vielen liegen |
| `welt/sc/name.md` | Spielercharakter: `spieler`, `rolle`, `zustand` im Kopf, oben `Ausweichen`, `Schwellen`, `Rüstung`, `Treffer`, `Stress`, darunter `## Offene Fäden`, `## Bande`. Ausweichen und Schwellen stehen im Kampf mit da, dort lassen sich auch Effekte festhalten. Die gehören zum Abend, nicht zur Akte |
| `werte: Pfad` im Kopf einer Person | Ihr Statblock, mehrere mit `\|`. Karte und Encounter zeigen denselben Stand. Notizen zur Person stehen in ihrer Akte, nie im Statblock, denn den dürfen viele teilen |
| `welt/beute/verteilt.md` | Je Zeile `- Datum \| an \| Anzahl \| Pfad \| Name \| woher` |

Treffer, Stress, Phasen und Countdowns stehen in `welt/abend/jetzt.md`, nie im Encounter. Sie bleiben bis „Neu beginnen“.

Handouts, Druck, Review und Stimmung:

| Zeile | Bedeutung |
|---|---|
| `art: handout`, `unterart: Brief`, `Plakat`, `Tagebuch` … | Was die Spieler in der Hand halten. Gedruckt wird nur `## Für Spieler`, die Sorte bestimmt den Satz |
| `ausgeteilt: JJJJ-MM-TT` | Die Spieler haben es |
| `gedruckt: JJJJ-MM-TT \| Fingerabdruck` | Weicht der Text inzwischen ab, steht in der Akte „Seit dem Druck geändert“ |
| `status: entwurf` | Steht unter „Review“ bei „Unfertig“, bis die Akte als fertig gemerkt ist |
| `auftrag: Kürzen` | Fürs Review vorgemerkt. Punkte ohne Akte sind Dateien unter `welt/auftrag/` |
| `welt/vorschlag/name.md` | Eine überarbeitete Fassung: im Kopf `ziel`, `auftrag`, `begruendung`, darunter die alte Fassung, `=== NEU ===`, die neue. Übernommen wird nur, was Daniel antippt |
| `welt/kartenstil/name.md` | Eigener Entwurf, nutzbar in allen Welten: `basis:` (nachtpapier, buehne, nachtbild, arkana), `aufbau:`, `rahmen:`, `bild:`, `ruecken:`, `satz:`, `extra:`, `titel:`, `text:`, `hand:` und die Farben `grund:`, `tinte:`, `akzent:`, `zweit:`. Unbekanntes fällt auf die Basis zurück |
| `welt/stimmung/stimmung.md` | `farbe:` (wein, kupfer, moos, tiefsee, daemmerung, asche), `bild:`, `kraft:` (dezent, mittel, kraeftig, kopf), `banner:` (an, grund), `weltname:` (angezeigter Name, der Ordner bleibt), `ruht:` (archiv, korb) |
| `ausschnitt: 0.1 \| 0.3 \| 0.6` | Bereich des Bilds fürs Banner: links, oben, Breite als Anteil. Das Maß ist immer 6 zu 1 |
| `herkunft: Buch` oder `Homebrew` | Woher eine Person kommt. Ohne Angabe gilt eine Seite in `quelle:` als Buch |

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

`welt/abend/jetzt.md` hält Tisch, Pegel, Varianten und Furcht. Treffen hier zwei Fassungen aufeinander, gilt je Stück die spätere Änderung. `welt/netz/plaetze.md` merkt sich festgehaltene Plätze im Netz, jede andere Datei dort ist ein eigenes Netz mit einer Liste von Einträgen. `welt/zeit/kalender.md` hält Tag, Tageszeit und alle Namen. Mit `anfang: -954` beginnt die Zeitleiste so viele Jahre vor eurer Geschichte, ohne Angabe beim frühesten Eintrag. Weiter zurück oder über heute hinaus lässt sie sich nicht schieben.
