# clean-pdf

CLI-Tool zum Auflisten, Löschen und Setzen von PDF-Metadaten (Autor, Titel, Erstellungsdatum, etc.) auf macOS, Linux und Windows. Nutzt `exiftool-vendored` mit eingebettetem ExifTool.

## Features

- Metadaten anzeigen (`--list`)
- Alle Metadaten entfernen (`--remove-all`)
- Einzelne Felder setzen oder leeren (`--set key=value`), z.B. `--set author="" title="Neuer Titel"`
- Optional in Ausgabedatei schreiben (`--out out.pdf`), sonst in-place

Unterstützte freundliche Keys: `title, author/autor, creator, producer, subject, keywords, created, modified`. Du kannst auch direkte Exif/XMP Keys verwenden (z. B. `CreateDate`, `ModifyDate`).

## Installation

Im Projektordner Abhängigkeiten installieren und optional als globales CLI verlinken:

```sh
npm install
npm link # optional, um den Befehl `clean-pdf` global zu verwenden
```

Ohne `npm link` kannst du es auch so ausführen:

```sh
npx clean-pdf --help
# oder
node bin/clean-pdf.js --help
```

## Nutzung

```sh
clean-pdf input.pdf --list
clean-pdf input.pdf --remove-all
clean-pdf input.pdf --set author="" --set title="Mein Titel"
clean-pdf input.pdf --remove-all --set author="Anonym" --out output.pdf
```

Hinweise:

- Datumsfelder wie `CreateDate` und `ModifyDate` akzeptieren ISO-Formate, z. B. `2024:12:31 23:59:59` oder `2024-12-31T23:59:59`. ExifTool normalisiert.
- Einige PDF-Viewer cachen Metadaten; öffne die Datei neu oder lösche Viewer-Caches, wenn Änderungen nicht sofort sichtbar sind.

## Sicherheit & Grenzen

- ExifTool bearbeitet Info-Dictionary und XMP. Manche Generatoren schreiben proprietäre Felder; `--remove-all` leert bekannte Felder weitgehend.
- Für echte Anonymisierung sensibler PDFs prüfe zusätzlich Inhalte (z. B. sichtbare Namen im Dokument).

## Lizenz

MIT
