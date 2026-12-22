# Nachtpapier: Gestaltung von BrewBox

Leitsatz: Form folgt Funktion. Schmuck ist erlaubt, wenn er nichts verlangsamt.

1. **Schrift zeigt die Aufgabe.** Buchschrift (Literata) heißt vorlesen: Szenen, Skripte, Teleprompter. Schlichte Schrift (Source Sans 3) heißt nachschlagen: alles andere.
2. **Nacht ist Standard,** Tag ist ein Schalter. Gebrochenes Weiß auf Dunkelgrau, nie Weiß auf Schwarz. Ausdrucke und Handouts sind immer hell.
3. **Schriftgröße passt zum Gerät.** Drei Stufen je Gerät: Kompakt (4K mit 27 Zoll bei 170 %, normaler Text rund 12 pt), Normal (iPad), Groß. Groß gezogener Vorlesetext 32 px.
4. **Kartenart dreifach erkennbar:** Symbol, Wort und Kopffarbe. Die Kopffarben unterscheiden sich auch in der Helligkeit, nie nur im Farbton. Kein Rot gegen Grün.
5. **Form zeigt die Familie:** Akte mit Reiter, Spielkarte mit vollem Kopf, Regelkarte mit Doppelrahmen, eckig und ohne farbige Kopffläche. Karten sind so hoch wie ihr Inhalt, höchstens so hoch wie der Bildschirm. Passt der Text nicht, erscheint „Weiter“, abgeschnitten wird nie ohne Hinweis.
6. **Spieltisch luftig, Kasten kompakt.** Der Tisch wird aus Abstand gelesen, der Kasten steht nah.
7. **Eine Hauptfarbe für Handlungen** (helles Blau). Gelb heißt Achtung oder Szene, sonst nichts.
8. **Welten haben eigene Stimmung:** eine Akzentfarbe und ein Bild je Welt. Die Farbe färbt Überschriften und tönt den Grund ganz leicht, das Bild steht oben auf der Weltenuhr und auf Wunsch gedämpft hinter der Arbeit. Bedienung und Kartenfarben bleiben überall gleich, Text steht nie direkt auf dem Bild. Akten können ihr Bild als Banner zeigen, immer 6 zu 1, auf Wunsch liegt es verschwommen dahinter.
9. **Flächen statt Effekte.** Keine Verläufe, keine Texturen, keine Zierschrift. Ausnahme ist das Bild der Welt: Es läuft nach unten aus und rollt langsamer mit als der Text. Bewegung zeigt, wohin eine Karte geht oder dass eine neue Seite da ist, dauert höchstens einen Wimpernschlag und entfällt, wenn das Gerät „weniger Bewegung“ verlangt.
10. **Finger zuerst:** Tippflächen ab 44 px, nichts nur über Mausschweben.
11. **Skript:** Nur Gesprochenes steht in Buchschrift. Sprecher, Regie und Pausen stehen in schlichter Schrift, damit nichts davon aus Versehen vorgelesen wird. Die zweite Stimme ist violett, die dritte türkis, der Name steht immer dabei.

Alle Farben stehen als Variablen oben in `css/brewbox.css`.

12. **Eine Hand ist eine Fläche.** Sie hat eine leichte eigene Tönung und immer einen Namen, denn der Ton allein reicht nicht. Karten sind so hoch wie ihr Inhalt. So füllen kurze Karten die Lücken neben langen.

13. **Geschlossen heißt Stapel, offen heißt Umriss.** Geschlossene Hände haben eine zweite Kante wie ein Kartenstapel. Liegt eine Hand auf dem Tisch, bleibt ihr Platz als blasser, gestrichelter Umriss. Die Reihenfolge ändert nur Daniel.

14. **Aufschlagen statt vergrößern.** Mehr Platz heißt mehr Ordnung, nicht größere Schrift. Aufgeschlagen hat jede Information einen festen Platz, der bei jeder Karte derselben Art gleich ist. Szene: Anker oben, dann Bild, Tempo, Ausgang, unten wer dabei ist. Person: links verkörpern, rechts wissen. Regelkarte: Werte links, Fähigkeiten rechts.
15. **Das Skript ist ein Regiebuch.** In der Mitte steht nur, was gesprochen wird. Sprecher stehen links am Rand, Regie rechts auf Höhe der Zeile. Auf schmalen Geräten rückt beides zwischen den Text.
16. **Jede Arbeit hat ihre Ansicht.** Beim Weltenbau stehen keine Hände im Weg, beim Vorbereiten keine Textfelder. Was man selten braucht, öffnet sich als Fenster.
17. **Die Akte ist zum Lesen da, schreiben geht überall.** Ein Tipp auf den Text öffnet genau dieses Feld. Leere Felder stehen nicht als Kästen herum, sondern rechts unter „Fehlt noch“.
18. **Die Linienart zeigt die Beziehung,** die Farbe hilft nur mit: Familie dick, Dienst dünn mit Pfeil, Feindschaft gestrichelt, Geheim gepunktet. Antippen macht den Rest blass.
19. **Ein Kasten, zwei Orte.** Was am Tisch nachgeschlagen oder geändert wird, läuft im selben Kasten, nur schmal daneben.
20. **Die Leiste gehört Daniel.** Breite, Reihenfolge, Seite und was ausgeblendet ist, bestimmt er je Gerät. Leeres steht nicht im Weg, bleibt aber einen Tipp entfernt. Mit der Maus sind Zeilen 30 px hoch, mit dem Finger 44.
21. **Reicht die Breite nicht, weicht die Leiste, nicht die Akte.** Unter 1300 px wird die rechte Spalte zur Schublade, unter 1000 px auch die linke.
22. **Nichts springt.** Was es in beiden Arbeitsweisen gibt, steht in beiden am selben Punkt: Umschalter und Welt oben links, Spieltisch oben rechts, Stand und Rückgängig unten links.
23. **Akten liegen hintereinander wie in einem Register.** Alle Reiter stehen auf einer Linie, jeder mit Namen auf seinem festen Platz. Der vordere trägt die volle Farbe und ist mit dem Blatt verwachsen, die anderen stecken blasser dahinter. Antippen wechselt nur das Blatt. Passen nicht alle in eine Reihe, liegt die Reihe mit der offenen Akte vorn. Das können nur Akten, denn nur sie haben einen Reiter.
24. **Übersicht heißt: nichts rollt.** Solange auf dem Bildschirm Platz ist, steht kein Text in einem Kästchen mit eigenem Rollbalken. Reicht die Breite, werden Karten breiter und zeigen alle Seiten nebeneinander statt hinter Reitern. Auf kleinen Geräten gehört der Platz den Karten, die Leiste der Hände klappt zu.
25. **Jede Art hat eine Farbe, überall dieselbe:** auf der Karte, im Zeichen der Listen und als Band über der Akte im Kasten. Das Band hat die Form der Familie. Die Legende „Kartenarten“ steht an Tisch und Kasten.
26. **Was die Spieler sehen, ist immer eine ausdrückliche Handlung.** Gezeigt wird nur Freigegebenes, und am Tisch steht, was gerade zu sehen ist.
27. **Der zweite Monitor bleibt ruhig.** Ein Fenster zeichnet nur neu, wenn sich etwas geändert hat, das es zeigt. Ein Tipp am Tisch lässt den Kasten nie blitzen.
28. **Antippen zeigt, es versetzt nicht.** Im Beziehungsnetz öffnet ein Tipp rechts die Kurzakte, das Netz bleibt stehen. Umbauen ist immer ein eigener Knopf.
29. **Aufräumen ändert keine Akte.** Ordner und eigene Sammlungen sind Listen von Verweisen. Auflösen oder Löschen nimmt nie einen Eintrag mit. Ordner haben eine Ebene, die Ebene darüber ist die Sammlung.
30. **Was noch nicht entschieden ist, sieht auch so aus.** Knöpfe, die etwas festhalten, sind nie hervorgehoben, und jeder Fehltipp hat einen sichtbaren Weg zurück.
31. **Erst das Offene, dann das Erledigte.** Uhr und Ablaufplan zeigen von Haus aus, was aussteht. Erledigtes ist einen Tipp entfernt.

## Beziehungen und Zeit

- **Ein Bild beantwortet eine Frage.** Überblick: Wer steht zu wem? Rund um: Was hängt an dieser Person? Eigenes Netz: Wer zählt bei diesem Anlass? Alles auf einmal ist nie der Anfang.
- Verstorbene sind hohl, gestrichelt und durchgestrichen. Linien tragen Worte erst, wenn jemand ausgewählt ist.
- Was passiert ist, ist ein gefüllter Punkt, was ansteht ein eckiger Ring. Ereignisse tragen ein Zeichen: ▸ läuft von allein, ◇ wartet auf die Gruppe, ✓ passiert, ✕ ausgefallen, ! prüfen.
- **Was ansteht, erklärt sich.** Unter jeder Überschrift steht ein Satz, denn nach drei Wochen kennt niemand mehr jeden Titel.
- **Ereignisse sind, was ohne die Gruppe geschieht.** Was auf die Gruppe wartet, gehört in eine Szene. Folgen stehen im auslösenden Ereignis unter „Wenn nicht“ und „Wenn die Gruppe eingreift“ und werden beim Entscheiden offene Fäden.
- **Ein offener Faden steht dort, wo er herkommt** (Session oder Ereignis, Seite „Offene Fäden“). Die Weltenuhr sammelt sie nur. Es gibt keine eigene Akte dafür.
- **Der Nachtrag fragt nur nach dem, was im Text vorkommt oder fällig war.**
- Countdowns zeigen, was noch übrig ist. Im letzten Drittel wird der Balken gestreift.
- Das Blatt für Spieler ist hell und in Vorleseschrift: Es sieht aus wie Papier, nicht wie das Programm.

## Lange Texte und Geschichte

- **Kurz für den Tisch, lang für die Akte.** „Auf einen Blick“ kommt auf die Karte, „Ausführlich“ bleibt in der Akte. Die Grenze zieht das Programm, nicht Daniel.
- **Leitfragen helfen, sie fordern nicht.** Sie stehen neben dem offenen Feld und lassen sich zuklappen. Ein leeres Feld ist ein Knopf, nie ein Vorwurf.
- **Zeitleiste:** Zeitalter sind Flächen, Dauer ist ein Balken, ein Zeitpunkt ein Kreis. Gestrichelt heißt ungefähr, hohl heißt steht noch aus. Gruppen haben eine Farbe und immer ihren Namen.
- **Chronik:** Ein Ereignis steht einmal, in seiner Session. Akten und Tischkarten zeigen es von dort. Ein Name ohne Akte ist gestrichelt und kein Knopf.
- Namen auf der Leiste überdecken sich nie. Was zu eng liegt, wird eine Zahl und öffnet sich beim Antippen.

## Regelwerk und Kampf

- **Im Kampf zählt der eine Tipp.** Treffer und Stress sind Kästchen, die sofort reagieren. Treffer eckig, Stress rund. Ein Tipp füllt bis dorthin, ein Tipp auf das letzte volle nimmt es zurück.
- **Der Kampf ist eine Übersicht:** links alle Gegner in Zeilen, dort wird gezählt, rechts der gewählte mit allem, was er kann. Reicht der Platz nicht, rückt alles stufenweise zusammen, bis nichts mehr rollt, aber nie unter 15 px.
- **Ansehen ist nicht Wechseln:** Jede Phase eines Gegners lässt sich lesen, ohne den Kampf zu ändern. Gewechselt wird mit eigenem Knopf, vor und zurück, Treffer und Stress bleiben gemerkt.
- „Rückgängig“ nimmt genau den letzten Tipp zurück und sagt, welcher es war.
- Besiegt heißt gestrichelter Rand, durchgestrichener Name und das Wort „Besiegt“. Der Gegner bleibt an seinem Platz.
- Fähigkeiten erkennt man am Rand: Aktion durchgezogen, Reaktion gestrichelt, Passiv gepunktet. Das Wort steht immer dabei.
- **Gelb meldet sich nur, wenn etwas zu tun ist:** Countdown ausgelöst, nächste Phase bereit, Zustand aktiv.
- Eine Regelkarte ist zum Lesen da. Das Formular erscheint erst nach „Bearbeiten“. Nur der Encounter ist immer ein Formular, denn im Kasten wird er gebaut.
- Das Regelwerk ist groß und drängt sich nicht auf: In Suche und Vorbereitung zählt nur der Name, und es erscheint nur auf Nachfrage.

## Druck und Review

- **Papier ist weiß, Tinte ist schwarz,** solange etwas nur für Daniel ist: Karteikarten, Landkarten und der Entwurf „Schlicht“. Keine Flächen, keine Farben außer in Bildern.
- **Farbe oder Schwarzweiß ist ein Schalter,** je Vorlage gemerkt. Schwarzweiß heißt immer weißes Papier, auch bei dunklen Entwürfen. Farbige Karteikarten tragen die Kopffarbe ihrer Art, Symbol und Wort bleiben.
- **Was die Spieler in die Hand bekommen, darf Schmuck tragen** (Daniels Wahl vom 17.12.2026): Farbflächen, Rahmen und Zierschriften auf Spielkarten und Handouts. Das gilt nur für Papier, nie für die Oberfläche. Eigene Zeichnungen und freie Schriften, nie Rahmen, Zeichen oder Grafiken aus Daggerheart oder anderen Spielen.
- **Die Vorschau ist der Druck.** Baukasten, Vorschau und PDF malen mit derselben Funktion. Der Baukasten rät ab, er verbietet nichts.
- **Abgeschnitten wird nie still.** Erst wird die Schrift kleiner, dann weicht das Bild, dann sagt ein Hinweis, was nicht passt. Ist dagegen Platz übrig, wächst das Bild.
- Was den Spielern gehört und was nur Daniel sehen darf, sind verschiedene Vorlagen. Auf jeder Karteikarte steht „nur für die Spielleitung“.
- **Vergleich alt und neu:** Wegfallendes ist durchgestrichen, Neues unterstrichen. Was Daniel inzwischen selbst geändert hat, ist nie vorausgewählt.
