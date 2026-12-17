# BrewBox: Regeln für Claude

Gestaltung: `DESIGN.md`. Plan und Übergabe: `PROJEKT.md` im privaten Repo `BrewBox-Daten`.
Plan mit Etappen und Layout: https://claude.ai/artifact/3kqCCwN1Mgy1sjqaEewZCK

- Maßstab ist die Nutzung am Spieltisch. Keine neue Etappe ohne Daniels Freigabe.
- **Dieses Repo ist öffentlich.** Nie Schlüssel, Kampagnentexte oder Daggerheart-Inhalte hier ablegen. Die gehören nach `BrewBox-Daten` (privat).
- Das bestehende Spielleiter-Tool und seine Daten nicht anfassen.
- Der Abgleich überschreibt nie still. Wurden verschiedene Felder geändert, gelten beide (`fuehreZusammen` in `js/akte.js`). Bei derselben Stelle entscheidet Daniel. Einzige Ausnahme: `abend/jetzt.md`, dort gilt je Stück die spätere Änderung.
- Ohne Bauschritt: reines HTML, CSS und JavaScript. Was auf `main` liegt, ist kurz danach live. Vor jedem Hochladen `python3 pruefung/fassung.py` ausführen: Es stempelt `sw.js` mit allen Dateien. Ohne Stempel kommt die Änderung auf keinem Gerät an.
- Fremde Texte immer als Text einsetzen (`el()` in `js/eintrag.js`), nie als HTML.
- Fenstertitel „BrewBox Spieltisch“ und „BrewBox Kasten“ nicht ändern, BrewBot erkennt die Fenster daran.
- Browser: Firefox unter Linux (Bazzite, KDE) und Safari auf dem iPad mini. Alles muss mit Maus, Tastatur und Finger gehen.
- Kartenarten an Form, Symbol und Helligkeit erkennbar machen, nie allein am Farbton.
- Vor jedem Hochladen `pruefung/los.sh` ausführen und sagen, was ungetestet ist.
- Oberfläche, Commits und Antworten auf Deutsch.
