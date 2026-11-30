# Inkdeck

Handgeschriebene Karteikarten mit einem kleinen Pixel-Haus zum Einrichten.
Läuft als installierbare Web-App auf iPad, iPhone, Mac, Windows und Android.

- Karteikarten mit Apple Pencil, Finger oder Maus schreiben (Lasso, Farbkreise, Papiervorlagen)
- Ordner, Kopieren/Einfügen, Lernmodus mit „Antwort zuerst aufschreiben“
- Kronen verdienen, schwierige Karten („Tricky“, „Super hard“) gezielt üben
- Ein Haus mit drei Etagen einrichten: über 100 Dinge im Shop, Vorschau vor dem Kaufen
- Uhr (Stoppuhr/Timer) und Einstellungen

## Dateien

Alles liegt direkt im Hauptordner, damit GitHub Pages die App findet.

| Datei | Inhalt |
| --- | --- |
| `index.html` | Startseite der App |
| `app.css` | Design (Apple-Stil, hell und dunkel) |
| `app.js` | App-Logik: Speichern, Zeichnen, alle Bildschirme, Lernmodus, Haus, Shop |
| `house-art.js` | Pixel-Möbel und Zeichnen des Hauses (neue Dinge: Eintrag in `CATALOG`) |
| `manifest.webmanifest` | Name, Icon, Vollbild beim Installieren |
| `sw.js` | Offline-Unterstützung |
| `icons/` | App-Icons |
| `.nojekyll` | sagt GitHub Pages, die Dateien unverändert auszuliefern |

## Auf dem iPad installieren (GitHub Pages)

1. Im Repository: **Settings → Pages → Branch: `main`, Ordner `/ (root)` → Save**.
2. Nach 1–2 Minuten ist die App unter `https://DEIN-NAME.github.io/REPO-NAME/` erreichbar.
3. Diese Adresse in **Safari** öffnen → **Teilen → Zum Home-Bildschirm**.

## Wo deine Daten liegen

Karten und Haus werden nur auf dem jeweiligen Gerät gespeichert (im Browser-Speicher).
Mache ab und zu eine Sicherung: **Einstellungen → Backup and restore → Download backup**.

Nach Änderungen an `app.js`, `app.css` oder `house-art.js` die Zahl bei `VERSION` in `sw.js`
erhöhen, damit installierte Apps die neue Version laden.
