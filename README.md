# Inkdeck

Handgeschriebene Karteikarten mit einem kleinen Pixel-Haus zum Einrichten.
Läuft als installierbare Web-App auf iPad, iPhone, Mac, Windows und Android.

- Karteikarten mit Apple Pencil, Finger oder Maus schreiben (Lasso, Farbkreise, Papiervorlagen)
- Ordner, Kopieren/Einfügen, Lernmodus mit „Antwort zuerst aufschreiben“
- Kronen verdienen, schwierige Karten („Tricky“, „Super hard“) gezielt üben
- Ein Haus mit drei Etagen einrichten: über 100 Dinge im Shop, Vorschau vor dem Kaufen
- Uhr (Stoppuhr/Timer) und Einstellungen
- Konto (Supabase): Karten, Ordner und Haus werden im Konto gespeichert und auf allen Geräten synchronisiert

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
| `config.js` | Adresse und öffentlicher Schlüssel des Supabase-Projekts |
| `vendor/supabase.js` | Supabase-Bibliothek (Version 2.119.0), liegt hier, damit sie auch offline lädt |
| `supabase/schema.sql` | Aufbau der Datenbank-Tabelle (zur Dokumentation, ist schon eingerichtet) |
| `.nojekyll` | sagt GitHub Pages, die Dateien unverändert auszuliefern |

## Auf dem iPad installieren (GitHub Pages)

1. Im Repository: **Settings → Pages → Branch: `main`, Ordner `/ (root)` → Save**.
2. Nach 1–2 Minuten ist die App unter `https://DEIN-NAME.github.io/REPO-NAME/` erreichbar.
3. Diese Adresse in **Safari** öffnen → **Teilen → Zum Home-Bildschirm**.

## Wo deine Daten liegen

Ohne Anmeldung liegen Karten und Haus nur auf dem jeweiligen Gerät (im Browser-Speicher).

Angemeldet wird alles zusätzlich in deinem Konto gespeichert (Supabase-Projekt „Inkdeck“, Tabelle
`inkdeck_items`). Jede Änderung wird zuerst auf dem Gerät gespeichert und dann im Hintergrund hochgeladen;
ohne Internet wird sie später nachgeholt. Bei Konflikten gewinnt die neuere Version.

- **Erste Anmeldung mit einem neuen Konto:** Die Karten von diesem Gerät kommen mit, das Haus startet neu mit 0 Kronen.
- **Anmeldung auf einem weiteren Gerät:** Karten, Ordner und Haus kommen aus dem Konto.
- **Abmelden:** Die Daten bleiben auf dem Gerät. Meldet sich danach ein *anderes* Konto an, werden sie vom Gerät entfernt (sie sind ja im ersten Konto gespeichert).

Jedes Konto kann in der Datenbank nur seine eigenen Einträge lesen und ändern (Row Level Security).

Zusätzlich lohnt sich ab und zu eine Sicherung: **Settings → Backup and restore → Download backup**.

### E-Mail-Bestätigung

Supabase verlangt standardmäßig, dass neue Konten ihre E-Mail-Adresse bestätigen. Für einen einfachen Login:
im Supabase-Dashboard **Authentication → Sign In / Providers → Email → „Confirm email“ ausschalten**.
Wenn die Bestätigung an bleiben soll: unter **Authentication → URL Configuration** die **Site URL** auf
`https://vcqnesa.github.io/inkdeck/` setzen, damit der Link in der E-Mail zur App führt.

Nach Änderungen an `app.js`, `app.css` oder `house-art.js` die Zahl bei `VERSION` in `sw.js`
erhöhen, damit installierte Apps die neue Version laden.
