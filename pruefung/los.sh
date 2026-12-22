#!/usr/bin/env bash
# Spielt zwei Geräte gegen ein nachgebautes GitHub durch. Braucht Python mit Playwright und Chromium. Bilder: /tmp/brewbox-pruefung
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd); T=/tmp/brewbox-pruefung
rm -rf "$T"; mkdir -p "$T/app"
cp -r "$hier"/../{index.html,spieltisch.html,kasten.html,spieler.html,sw.js,manifest.webmanifest,js,css,bild,schrift} "$T/app/"
sed -i 's#https://api.github.com#http://127.0.0.1:8902#' "$T"/app/js/config.js "$T"/app/*.html
# Wartezeiten kurz, sonst dauert jede Prüfung Minuten. Das Bündeln selbst prüft etappe7.py mit eigenen Werten.
sed -i 's/RUHE = 8_000/RUHE = 0/' "$T"/app/js/config.js
python3 "$hier/fassung.py" --pruefe
python3 "$hier/fassung.py" "$T/app"
python3 "$hier/server.py" "$T/app" & dienst=$!
trap 'kill $dienst' EXIT
sleep 1; python3 "$hier/pruefung.py"
python3 "$hier/haende.py"
python3 "$hier/buendel.py"
python3 "$hier/playmat.py"
python3 "$hier/vorbereiten.py"

python3 "$hier/werkstatt.py"
python3 "$hier/eingang.py"
python3 "$hier/netz.py"
python3 "$hier/abend.py"
python3 "$hier/spieler.py"
python3 "$hier/zeit.py"
python3 "$hier/lore.py"
python3 "$hier/kampf.py"
python3 "$hier/druck.py"
python3 "$hier/karten.py"
python3 "$hier/menue.py"
python3 "$hier/etappe7.py"
python3 "$hier/archiv.py"
python3 "$hier/sammlung.py"
python3 "$hier/chronik.py"
python3 "$hier/umbenennen.py"
python3 "$hier/wuensche.py"
python3 "$hier/faeden.py"
