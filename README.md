# BrewBox

Karteikasten für Spielleiter: Welten bauen im Kasten, Karten ausspielen auf dem Spieltisch.

**Stand:** Minitest der Technik, noch nicht das fertige Programm.

- Läuft komplett im Browser, ohne eigenen Server: <https://carved94.github.io/BrewBox/>
- Die Inhalte liegen im privaten Repo `BrewBox-Daten`. **Dieses Repo ist öffentlich:** keine Schlüssel, keine Kampagnentexte, keine Regelwerksinhalte.
- Jedes Gerät hat eine volle Kopie und arbeitet auch ohne Netz weiter.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `spieltisch.html`, `kasten.html` | Die zwei Fenster. Ihre Titel „BrewBox Spieltisch“ und „BrewBox Kasten“ sind fest, BrewBot erkennt sie daran |
| `js/speicher.js` | Kopie auf dem Gerät, meldet Änderungen an alle Fenster |
| `js/abgleich.js` | Abgleich mit GitHub, zwei Fassungen bei gleichzeitiger Änderung |
| `js/eintrag.js` | Markdown-Dateien lesen und schreiben, Kartenarten |
| `DESIGN.md` | Gestaltung „Nachtpapier“ |
| `sw.js` | Hält das Programm offline verfügbar |
| `pruefung/los.sh` | Automatische Prüfung mit zwei simulierten Geräten |
