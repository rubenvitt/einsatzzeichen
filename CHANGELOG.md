## [8.13.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.12.0...v8.13.0) (2026-12-31)

### Website

- **Zeichen beim Bauen immer im Blick:** Sobald ein Zeichen in Arbeit ist, klappt die Vorlagenauswahl zu einer einzelnen Suchzeile zusammen. Das schafft mehr Platz für den Editor.
- **Vorschau und Export bleiben sichtbar:** Auf breiten Bildschirmen bleiben Vorschau und Export dauerhaft im Bild. Auf schmalen Bildschirmen erscheint eine kleine Vorschauleiste, sobald die große Vorschau aus dem sichtbaren Bereich gescrollt ist.
- **Neuer Export-Bereich:** Der Export-Bereich fragt zuerst nach dem gewünschten Format und bietet dann einen einzigen Download-Button.

## [8.12.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.11.1...v8.12.0) (2026-12-31)

### Website

- **Impressum:** Die Website hat jetzt ein Impressum, das über einen Link im Seitenfuß erreichbar ist.
- **Einheitliche Formularfelder:** Auswahllisten, Checkboxen, Radiobuttons, Schieberegler und Texteingaben sehen jetzt überall gleich aus.
- **Safari:** Dort zeichnete die Auswahlliste bisher einen eigenen Rahmen. Der Pfeil saß am Rand, die Schrift war eine andere, und der gewählte Wert war im Dark Mode nicht lesbar. Das ist behoben.
- **Kartentestseite:** Die Seite läuft bei 1280 px Breite nicht mehr über ihre Spalte hinaus.

## [8.11.1](https://github.com/rubenvitt/einsatzzeichen/compare/v8.11.0...v8.11.1) (2026-12-31)

### API / MCP

- **Genauere Nutzungszahlen für Grafana:** `render_sign` zählt Farben und Schrift jetzt genauso wie `render.svg`. Dadurch zeigt das Dashboard „Themen der Bilder“ auch Bilder, die über MCP erzeugt wurden.
- **Weniger Fehlalarme bei älteren MCP-Clients:** Ein 405 auf `GET` oder `DELETE` zählt nicht mehr als ungültiger Aufruf. Ältere Clients fragen so nach einem Ereignisstrom, den es im zustandslosen Betrieb nicht gibt, und machen danach normal weiter. Diese Anfragen verfälschen die Fehlerstatistik nicht mehr.

## [8.11.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.10.1...v8.11.0) (2026-12-31)

### Website

- **Neue Seite „API“:** Unter `/api/` wird die API jetzt als Angebot vorgestellt. Die Seite zeigt drei Wege zur Nutzung: den Katalog, `render.svg` und MCP. Dazu gibt es ein echtes Beispiel, Hinweise zu Kosten und Daten sowie einen Weg zur Kontoseite.
- **Neuer Abschnitt auf der Startseite:** Die API wird auch auf der Startseite vorgestellt.
- **Navigation:** Die Kopfzeile enthält einen vierten Punkt „API“. Die Kontoseite gehört jetzt zu diesem Punkt.
- **Doku-Kopf:** Bei Fensterbreiten zwischen 50 und 64 rem behält die Suchlupe im Kopf der Dokumentation ihren Platz.

## [8.10.1](https://github.com/rubenvitt/einsatzzeichen/compare/v8.10.0...v8.10.1) (2026-12-31)

### MCP-Schnittstelle

- **Geringere Rechenzeit pro MCP-Aufruf:** Live lag ein Aufruf im Median bei 5 bis 12 ms CPU-Zeit, Spitzen erreichten 28 ms. Der Gratis-Tarif erlaubt 10 ms. Zwei Ursachen wurden behoben:
  - Die Eingabeschemata der Werkzeuge werden nur noch einmal je Isolat aufgebaut statt bei jedem Aufruf. Der Anteil von zod im Profil sank von 19 % auf 6 %.
  - Die Suchtexte des Katalogs werden einmal beim Laden normalisiert statt bei jeder Suche. Lokal sank die Suchdauer von 4,3 auf 1,2 ms.

## [8.10.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.9.0...v8.10.0) (2026-12-31)

### API

#### MCP-Server (neu)

Die API stellt jetzt einen MCP-Server (Model Context Protocol) bereit. KI-Assistenten und andere MCP-fähige Clients können damit direkt auf das Symbolsystem zugreifen.

- **Endpunkt:** `POST /mcp` im selben Worker wie die bestehende API. Der Server ist zustandslos und unterstützt die MCP-Fassung 2026-07-28 sowie ältere Fassungen mit `initialize`.
- **Werkzeuge:**
  - `search_sign`: Zeichen suchen (als `search_signs` verfügbar)
  - `get_sign`: ein Zeichen abrufen
  - `render_sign`: ein Zeichen rendern
  - `explain_sign`: ein Zeichen erklären
- **Gemeinsames Tageskontingent:** Jeder Werkzeugaufruf zählt gegen dieselben 1.000 Aufrufe pro Tag wie `render.svg`.
- **Katalog:** Der Server bezieht den Katalog von der Website und hält ihn eine Stunde im Speicher.
- **Nutzungsstatistik:** Aufrufe werden in der Analytics Engine als `mcp:<werkzeug>` erfasst.

## [8.9.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.8.0...v8.9.0) (2026-12-31)

### API

- **Nutzungszahlen für Grafana:** Die API erfasst Aufrufe jetzt als reine Summen, damit die Nutzung in Grafana ausgewertet werden kann.
  - Jeder Aufruf schreibt einen Datenpunkt in Workers Analytics Engine, und zwar mit Art, Ergebnis, Status, Theme und Schriftart.
  - Täglich werden zusätzlich die Account-Zahlen des Vortags erfasst.
- **Datenschutz:** Es werden keine Account-, Token-, IP- oder Website-Angaben gespeichert und auch keine Zeichenbeschreibungen.

## [8.8.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.7.0...v8.8.0) (2026-12-31)

### Website

- **Neues Erscheinungsbild „Werkblatt“ auf allen Seiten:** Startseite, Builder, Dokumentation und Konto-Seite haben jetzt eine gemeinsame pflaumenfarbene Kopfzeile mit identischer Navigation.
- **Neue Startseite:** Sie beginnt mit einer bemaßten Zeichnung eines echten Einsatzzeichens.
- **Überarbeitete Typografie und Bedienelemente:** Überschriften und Bedienelemente verwenden die Einsatzzeichen Sans. Monospace-Schrift bleibt Code und IDs vorbehalten. Primäre Schaltflächen sind ausgefüllt, Formularfelder haben sichtbare Rahmen.
- **Korrekturen für Smartphones:** Die abgeschnittene Schrittleiste und die überlaufenden Suchfilter werden jetzt korrekt dargestellt.

### Web-API und Konto

- **Web-API ist live:** Die Dokumentation nennt jetzt die tatsächliche Worker-Adresse.
- **Weiterleitung auf die Hauptdomain:** Wer die Konto-Seite über eine der zusätzlichen Domains öffnet, wird zur Hauptdomain weitergeleitet. Ein Passkey gehört genau zu einer Domain.

## [8.7.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.6.0...v8.7.0) (2026-12-31)

### Web-API

- **Kostenlose Web-API für Einsatzzeichen als SVG:** Über `/v1/render.svg?sign=…` lassen sich Zeichen direkt als Bild abrufen, zum Beispiel per `<img>`-Tag. Theme und Größe sind einstellbar. Ungültige Anfragen werden mit den Statuscodes 400 und 414 abgelehnt. Antwort-Header geben Auskunft über die Darstellungstreue (Fidelity).
- **Zeichenschrift im SVG eingebettet:** Beschriftungen werden auch innerhalb von `<img>` korrekt dargestellt.
- **Token erforderlich:** Der Abruf von Bildern setzt ein kostenloses Token voraus. Pro Konto sind 1.000 Bilder pro Tag möglich. Bei fehlendem oder ungültigem Token, nicht erlaubter Website oder erreichtem Tageslimit antwortet die API mit 401, 403 oder 429 und einer verständlichen deutschen Meldung.
- **Katalog als statisches JSON:** Der Zeichenkatalog steht unter `/api/v1/catalog.json` bereit, jedes einzelne Zeichen unter `/api/v1/signs/<slug>.json`. Die Dateien werden statisch erzeugt und per CORS für den Abruf aus dem Browser freigegeben.

### Konto & Datenschutz

- **Registrierung nur mit Passkey:** Es sind weder Name noch E-Mail-Adresse nötig.
- **Kontoverwaltung:** Zur Verfügung stehen ein einmaliger Wiederherstellungscode, ein zweiter Passkey, die Erneuerung des Tokens, die Festlegung erlaubter Websites und das Löschen des Kontos.
- **Datensparsam gespeichert:** Gespeichert werden nur der öffentliche Passkey-Schlüssel, SHA-256-Hashes von Token und Wiederherstellungscode sowie der Tageszähler. Challenges und Sitzungen sind signierte Marken und werden nicht gespeichert.
- **Automatische Bereinigung:** Konten, die 180 Tage lang nicht genutzt wurden, werden täglich gelöscht.
- **Missbrauchsschutz:** Bei der Registrierung greifen Turnstile und ein Limit pro IP-Adresse.

### Website

- **Kontoseite** unter `/api/account/` zum Registrieren, Anmelden und Verwalten des Tokens.
- **Neue Anleitung** unter `/docs/anleitungen/web-api/`.

### Pakete

- **Neues Paket `@einsatzzeichen/api`:** Es enthält den Cloudflare Worker hinter der Web-API. Das Paket ist privat und wird nicht auf npm veröffentlicht.
- Die bestehenden npm-Pakete (`core`, `conformance`, `react`, `web-component`, `maplibre`, `qgis`, `cli`) haben in diesem Release keine Änderungen.

## [8.6.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.5.0...v8.6.0) (2026-12-31)

### Core

- **Stärke als Zahlenreihe unter der Formation:** Beschreibung und Bauplan haben ein neues Feld `personnel`. Es nimmt vier Stellen und die Gesamtstärke nach BABZ 5.3 auf und zeichnet sie als Zahlenreihe unter dem Körper, zum Beispiel `1/1/6/40/48`. Die Gesamtstärke wird unterstrichen. Wahlweise lässt sich nur die Gesamtstärke angeben.
- **Gesamtstärke mit doppeltem Schrägstrich:** Die Gesamtstärke wird standardmäßig mit `//` abgetrennt, zum Beispiel `0/0/1/8//9`. Mit `personnel.singleSeparator` stellst du auf den einfachen Schrägstrich um. Die Vorlage zeigt beide Schreibweisen.
- **Neue Prüfregeln für die Stärkeangabe:**
  - `personnel-requires-formation`: Die Stärkeangabe setzt eine Formation voraus.
  - `personnel-foot-conflict`: Der Fuß trägt nur eine Zeile, daher lässt sich die Stärkeangabe nicht mit einem Fußtext kombinieren.
- **Prüfung bei der Komposition:** Ist eine Zahlenreihe zu lang, meldet die Komposition `personnel-too-wide`.

### Baukasten

- Im Schritt „Beschriftung“ gibt es den neuen Abschnitt „Stärke“.
- Die Gesamtstärke wird aus den vier Stellen errechnet und lässt sich überschreiben. Weicht der Wert von der Summe ab, erscheint ein Hinweis.
- Ein Schalter wechselt zwischen doppeltem und einfachem Schrägstrich vor der Gesamtstärke.

## [8.5.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.4.0...v8.5.0) (2026-12-31)

### Website

- **Meine Zeichen:** Unter der Vorschau speichert „Speichern“ das aktuelle Zeichen im Browser (`localStorage`), in der Form des Links. Die Reihe „Meine Zeichen“ steht vor der Schnellwahl.
- **Verwalten:** Über „Meine Zeichen verwalten“ lassen sich gespeicherte Zeichen:
  - umbenennen,
  - löschen (mit Rückgängig-Option),
  - als Datei sichern und aus einer Datei wieder laden,
  - gesammelt als SVG und PNG in einer ZIP-Datei herunterladen. Die dafür nötige Bibliothek (fflate) wird erst beim Klick geladen.
- **Datenschutz:** Es ist kein Konto nötig, und es verlässt nichts den Browser.
- **Startseite:** Sie verlinkt jetzt die Lernseite. Die Linktexte lauten „Prüfstand im Detail“.

## [8.4.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.3.1...v8.4.0) (2026-12-31)

### Website

- **Neue Startseite:** Oben steht der Baukasten. Darunter folgen je eine Karte für „Zeichen nutzen", „Zeichen lernen" und „Einbinden", die vier Schritte zur Bergungsgruppe und eine Zeile zur Verlässlichkeit. Kachelwand, Kennzahlenblock, „Zwei Wege hinein" und „Zwei Prüfungen" sind entfallen.
- **Lernkarte:** Die Karte auf der Startseite verweist jetzt auf eine vorhandene Anleitung.

### Dokumentation

- **Neue Gliederung:** Die Doku ist nach **Nutzen**, **Lernen** und **Entwickeln** aufgebaut. Die Texte sind deutlich kürzer. Zusammengelegte Seiten leiten auf die neuen Adressen weiter.
- **Neue Lernseite „So ist ein Zeichen aufgebaut":** Sie zeigt den Aufbau eines Zeichens mit Bildern aus dem Katalog, nennt den Stand der Vorlage und stellt den Überblick dreispaltig dar.
- **Korrigierte Anleitungen, Paketseiten und Codebeispiele:**
  - Importe stammen aus `core/exact`.
  - `maplibre-gl` wird ohne Default-Export verwendet.
  - Die Beispiele verweisen auf veröffentlichte Pakete.

## [8.3.1](https://github.com/rubenvitt/einsatzzeichen/compare/v8.3.0...v8.3.1) (2026-12-31)

### Rendering & Katalog (`@einsatzzeichen/core`)

- **Fahrwerk mit Bedeutung benannt:** `VEHICLE_CATEGORY_LABELS` nennt jetzt zuerst die Bedeutung: *straßenfähig*, *geländefähig* und *geländegängig* (Kfz-Kategorie 1 bis 3). Die Bezeichnungen sind an DV 102 E.2.1 bis E.2.4 belegt. In den Referenzsnapshots ändert sich dadurch nur die Beschreibung der Fahrzeugkategorie.
- **Mehrere Fähigkeiten liegen nie mehr übereinander:** Eine Fähigkeit mit vermessener Körperfassung wird nur noch dann so gezeichnet, wenn sie allein steht. Bei zwei oder mehr Fähigkeiten stehen alle eingepasst nebeneinander. Vorher lag zum Beispiel das Strahlenzeichen über „Messen, Spüren, Detektieren“ im Fahrzeug.
- **Mehrere abgeleitete Fachaufgaben stehen nebeneinander:** `resolve()` legte zwei Fachaufgaben ohne vermessene Kombination randbündig übereinander. Ab zwei Fachaufgaben wird jetzt die abgeleitete Box verwendet, in der die Fachaufgaben nebeneinander stehen.

### Website

- **Verständlichere Wörter im Baukasten:**
  - Der Stand der Vorschau heißt jetzt „Wie im Original“, „Nach den Regeln gebaut“ oder „Nicht alles im Bild“, jeweils mit einem erklärenden Satz.
  - „Bauform“ wird mit „Grundform“ beschrieben statt mit „erste/zweite Zeichnung“.
  - Nicht kombinierbare Optionen erscheinen als „N weitere gehen mit deiner Auswahl nicht“.
  - Ein neuer Einleitungssatz erklärt den Baukasten.

## [8.3.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.2.0...v8.3.0) (2026-12-31)

### Website

- **Baukasten:** Die Vorlagen im Baukasten lassen sich jetzt nach Fachrichtung filtern. Außerdem gibt es eine Schnellwahl, über die sich häufig genutzte Vorlagen schneller auswählen lassen.

## [8.2.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.1.0...v8.2.0) (2026-12-31)

### Website

- **Baukasten-Vorschau:** Das PNG lässt sich jetzt in drei Größen exportieren: 512, 1024 oder 2048 px.
- **Weißer Hintergrund:** Das PNG kann wahlweise auf weißem Grund statt mit transparentem Hintergrund ausgegeben werden.
- **SVG kopieren:** Das SVG lässt sich direkt in die Zwischenablage kopieren.
- **Anleitung:** Die Anleitung zum Baukasten beschreibt die neuen Optionen.

## [8.1.0](https://github.com/rubenvitt/einsatzzeichen/compare/v8.0.1...v8.1.0) (2026-12-31)

### Website

- **Baukasten mit Schritt-für-Schritt-Führung:** Der Baukasten leitet jetzt durch die Erstellung eines Zeichens. Die Abschnitte stehen als Schritte in einer Leiste: Art, Organisation, Aufgabe, Größe und Form, Zustand, Beschriftung und Fertig.
  - Mit „Weiter“ und „Zurück“ navigieren Sie durch die Schritte. In der Leiste können Sie die Auswahl je Schritt direkt sehen und einen Schritt gezielt ansteuern.
  - Schritte ohne passenden Abschnitt entfallen. Bei freistehenden Zeichen sind es drei Schritte.
  - Der Schritt „Fertig“ fasst das Zeichen in Worten zusammen. Wenn Sie eine Vorlage laden, landen Sie direkt dort.
  - Der Code ist standardmäßig eingeklappt.
  - Wer den bisherigen Aufbau bevorzugt, wählt „Alles auf einer Seite“. Diese Ansicht bleibt im Browser weiterhin gespeichert.
- **Datenschutzfreundliche Reichweitenmessung:** Die Website zählt Seitenaufrufe und Verweildauer mit Liwan, das selbst betrieben wird. Es arbeitet ohne Cookies, ohne Speicherung von IP-Adressen und ohne Wiedererkennung von Besucherinnen und Besuchern. Die Texte zur Zählung wurden dort angepasst, wo sie vorkommen.

## [8.0.1](https://github.com/rubenvitt/einsatzzeichen/compare/v8.0.0...v8.0.1) (2026-12-29)

### CLI

- `codemod:7` meldet keine Namen aus `Object.prototype` (`__proto__`, `constructor`, `toString`, `valueOf`, `hasOwnProperty`) mehr fälschlich als „seit 8.0 entfernt“. Der Codemod schlägt Namen jetzt nur noch in den eigenen Einträgen seiner Tabellen nach.
- Importe mit einem solchen Namen an der Wurzel von `@einsatzzeichen/core` blieben beim Umschreiben nicht erhalten, sondern verschwanden. Das ist behoben.

## [8.0.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.7.1...v8.0.0) (2026-12-28)

### ⚠️ Breaking Changes

- **Technische Kopfmarke entfernt:** `technicalHeadMark`, `TECHNICAL_HEAD_MARK_IDS`, `TechnicalHeadMarkId`, `TECHNICAL_HEAD_MARK_LABELS`, die Blockkategorie `technical-head-mark` sowie die Kopfwerte `single-vertical-bar` und `double-vertical-bar` entfallen. Sie zeichneten dieselben Balken wie `unitGrouping` (Verband I/II) und waren seit 7.x veraltet.
  **Migration:** Statt `single-vertical-bar` den Kopfwert `verband-i` und statt `double-vertical-bar` den Kopfwert `verband-ii` verwenden (bzw. `unitGrouping` nutzen). Die Zeichnung bleibt identisch. Imports der entfernten Exporte müssen gelöscht werden.
- **Profilfeld `measuredCenterAnchorFromBodyLeftMm` entfernt:** Das veraltete Einzelanker-Feld entfällt.
  **Migration:** Stattdessen `measuredCenterAnchorsFromBodyLeftMm` verwenden.
- **Regelabdeckung: `RuleAxis.unused` und `unusedReason` entfernt:** Die Achsenart „bewusst ungenutzt“ gab es nur für die Kopfmarke.
  **Migration:** Code, der `RuleAxis.unused` oder `unusedReason` auswertet, muss angepasst bzw. entfernt werden.

### Schema, Core, CLI und Conformance

- Die technische Kopfmarke und das Einzelanker-Profilfeld sind aus Schema, Core, CLI, Conformance und Website entfernt.
- Alte Baupläne werden nicht stillschweigend verworfen: `parseSpec`, `check` und `codemod:7` nennen jeweils den passenden Ersatz und erleichtern so die Umstellung.

### Website

- Die Website folgt der Entfernung der technischen Kopfmarke.

### Abhängigkeiten

- Aktualisiert wurden u.a. `astro` (7.5.3), `vite` (8.4.6), `maplibre-gl` (6.23.1), `@astrojs/react` (7.1.11), `@astrojs/starlight` (0.43.4) und `@vitejs/plugin-react` (6.4.0).

## [7.7.1](https://github.com/rubenvitt/einsatzzeichen/compare/v7.7.0...v7.7.1) (2026-12-28)

### Website

- **Sicherheitsupdate der Build-Abhängigkeiten:** `domutils` wird in der Website per Override auf Version 4.1.2 angehoben. Damit sind sechs bekannte Sicherheitshinweise (zwei mit hohem, vier mit moderatem Schweregrad) in der Build-Kette der Website behoben. Eine Korrektur innerhalb von 3.x gibt es nicht, deshalb ist der Sprung auf die nächste Major-Version bewusst gewählt.
- **Nur Bauzeit:** Die betroffene Abhängigkeit wird ausschließlich beim Erstellen der Website genutzt. Der Website-Build liefert vor und nach der Änderung dasselbe Ergebnis. Es ändert sich lediglich der Zeitstempel `generatedAt` im Katalog-Schnappschuss.

## [7.7.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.6.0...v7.7.0) (2026-12-24)

### Konformität

- **Anhang C vollständig abgedeckt:** Das Paket `@einsatzzeichen/conformance` enthält jetzt acht neue Rezepte für die Führungs- und Wechselladerfahrzeuge aus Anhang C. Sie betreffen Kommandowagen (C.2.1), ELW 1 und ELW 2 (C.2.2 und C.2.3), Wechsellader (C.2.19) sowie GW-L1 und GW-L2 (C.2.21 und C.2.22). Jedes Fahrzeug hat eine Alternative.
- **Hohe Genauigkeit:** Die Rezepte wurden am Original vermessen. Der Rasterabgleich weicht um höchstens 0,8 % ab.
- **Neue technische Körpermarke:** `land-solid-cap-4.25mm` bildet die Kappe der Führungsfahrzeuge ab.
- **Katalog benannter Zeichen erweitert:** Der Katalog enthält sechs neue Einträge.
- **Umfang:** Der Umfang nennt Anhang C jetzt als ganzes `C`.

## [7.6.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.5.0...v7.6.0) (2026-12-24)

### Katalog

Anhang C.1 ist jetzt vollständig abgedeckt. Sechs bisher fehlende Beispiele sind neu im Katalog benannter Zeichen, jedes mit eigener ID:

- **Fachzug** (C.1.5): mit dem Kürzel „FZ-“
- **Fachdienst Brandschutz** (C.1.6): Verband I mit „FD“
- **ABC-Erkundungsgruppe** (C.1.9)
- **Gefahrstoffzug** (C.1.11)
- **Analytische Task Force** (C.1.12): mit dem Kürzel „ATF“
- **Tauchergruppe** (C.1.15)

Der dokumentierte Umfang nennt C.1 nun als ganzen Abschnitt.

### Rendering und Darstellungsvarianten

- Neue Fassungen für Innenfelder:
  - `tongs-only` für den Gefahrstoffzug
  - `raised-small-tongs` für die Analytische Task Force
- Neue technische Körpermarke `formation-two-high-waves-diamond` für die Tauchergruppe.
- Die beiden neuen Fassungen erscheinen mit deutschen Namen in der Fassungswahl.

### Qualitätssicherung

- Alle sechs Zeichen wurden an den Referenzdateien vermessen. Der Rasterabgleich weicht jeweils um weniger als 1 % der Fläche ab.
- Snapshots, die Tabelle der wortgetreuen Übernahmen, das Bausteinregister und die Zählungen im Projekt wurden um die neuen Zeichen ergänzt.
- Die Zeichen sind in das technische Review und das offene Fachreview aufgenommen.

## [7.5.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.4.1...v7.5.0) (2026-12-24)

### ⚠️ Breaking Changes

- **`@einsatzzeichen/maplibre`: neuer Standard für `anchor` bei `createStyleImage` und `addSymbolImage`.** Ohne Option liegt jetzt die Mitte der Grundfläche in der Bildmitte (`anchor: 'base-area'`). Bisher war das die Bildmitte des gesamten Zeichens. Bei Zeichen mit Grundfläche, die nicht die ganze Fläche einnimmt, ändern sich dadurch Bildgröße und Position auf der Karte. Das betrifft z. B. Zeichen mit Hinweis „?“/„!“ an Person oder Verband, Randmarken oder Tendenz. Zeichen ohne `baseArea` bleiben unverändert.
  **Migration:** Wer das bisherige Bild bis Version 7.3 braucht, setzt ausdrücklich `anchor: 'canvas'`.
- **`@einsatzzeichen/core`: Verlaufsfehler bei Pfeilen und Linien sind jetzt `CompositionError`.** Ein Verlauf, den die Zeichnung nicht tragen kann, wirft nicht mehr einen gewöhnlichen `Error`. Er wirft einen `CompositionError` mit einer der Regeln `movement-path-too-short`, `line-path-too-short`, `movement-path-point-repeated`, `line-path-point-repeated`, `movement-path-outside-canvas`, `line-path-outside-canvas` oder `movement-path-bend-too-sharp`. `checkAnySpec` liefert diese Fälle jetzt mit `reason: 'rule'` zurück. Ungültige Verläufe wurden auch zuvor abgelehnt, geändert haben sich Fehlertyp und Rückgabe.
  **Migration:** Code, der die rohe Fehlermeldung auswertet oder in diesen Fällen den bisherigen `reason` erwartet, sollte `CompositionError` bzw. `reason: 'rule'` behandeln. Titel und Erklärung liefert `explainIssue`. `resolvePathPoints` wirft weiterhin einen gewöhnlichen Fehler.

### Core

- **Grundfläche als Kartenanker:** `Drawing.baseArea` führt die Grundfläche, wenn sie nicht die ganze Fläche ist. Neu an der Wurzel von `@einsatzzeichen/core` sind `anchorOf` und `baseAreaOf`.
- **Verlaufsfehler bei Pfeilen und Linien als erklärbare Regeln:** Die sieben oben genannten Regeln stehen im Regelkatalog (Phase `composition`) und haben Erklärungen und Belege.
  - zu kurzer Verlauf (Platz für Kopf, Striche und Marken fehlt)
  - doppelt gesetzter Punkt, z. B. durch Doppelklick
  - Verlauf außerhalb der Zeichenfläche
  - zu spitzer Knick beim Doppelschaft (5.2.1) unter 45°
- **Baukasten:** Bei diesen Fällen zeigt er Titel und Erklärung der Regel statt der rohen Fehlermeldung.

### MapLibre

- Neue Option `anchor` für `createStyleImage` und `addSymbolImage` (siehe Breaking Changes). Mit `'base-area'` entsteht ein durchsichtiger Rand, damit die Grundflächenmitte in der Bildmitte liegt. Der Rand entsteht nur auf Achsen, auf denen die Grundfläche nicht die ganze Ausdehnung einnimmt. Bei Zeichen ohne `baseArea` bleibt das Bild unverändert, auch bei ungerader Pixelzahl.

### QGIS

- Der Export berechnet jetzt für jedes Symbol einen `offset` aus der Grundfläche.

### Schema und Katalog

- **Veraltet:** Die technischen Kopfmarken `technicalHeadMark` (`single-vertical-bar`, `double-vertical-bar`) sind als `@deprecated` markiert, in Schema, Core und Sign-API. Sie zeichnen dasselbe wie Verband I und II, und kein Rezept nutzt sie mehr. Das Verhalten bleibt unverändert. Stattdessen `unitGrouping` verwenden. Die Entfernung ist für das nächste Major-Release vorgesehen.

### CLI und Prüfseite

- Die Regelabdeckung führt die Achse der technischen Kopfmarken als bewusst ungenutzt (`RuleAxis.unused`, `isRuleAxisComplete`) statt als Lücke. CLI und Prüfseite zeigen sie in einer eigenen Zeile.

## [7.4.1](https://github.com/rubenvitt/einsatzzeichen/compare/v7.4.0...v7.4.1) (2026-12-24)

### Rendering

- **Blitz an der Wetterwolke korrigiert:** Der Blitz aus Zeichen 5.8.7.7 war an der Wetterwolke zu stark verkleinert, nämlich auf das Band der kleinen Flocke (6 mm, ein Drittel der Höhe). Dadurch verlief der Pfeilkopf auf der Karte. Der Blitz hat jetzt die halbe Höhe (9 mm, von y 22 bis 31). Teilung und Strich bleiben unverändert.
- Die Änderung betrifft das Paket `@einsatzzeichen/core`. Das Zeichen sieht dort etwas anders aus als in Version 7.4.0, weil der Blitz größer dargestellt wird.

## [7.4.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.3.0...v7.4.0) (2026-12-24)

### Core

- **Reihenfolge von Körpermarken und Fähigkeiten:** `compose()` ordnet `bodyMarks` und `capabilities` jetzt vor dem Zeichnen nach dem Bausteinregister (erst Fähigkeiten, dann technische Marken). Die Reihenfolge in der Spec spielt damit keine Rolle mehr. Zwei Specs mit gleichem `specKey` erzeugen byte-gleiche SVGs, einschließlich Kindreihenfolge und `<desc>`.
- **Elf Rezepte mit geänderter Ausgabe:** D.3.10, F.1.4, F.1.12#alternative, F.1.15#alternative, F.2.3#alternative, F.2.5#alternative, F.3.2 sowie I.1.5 bis I.1.8 zeichnen ihre Kinder in anderer Reihenfolge und beschreiben ihre Marken in anderer Reihenfolge. Die gezeichnete Fläche bleibt gleich. Wer SVG-Ausgaben dieser Rezepte als Snapshot oder per Hash vergleicht, muss die Referenzen aktualisieren.
- **Mehrere Boxfähigkeiten:** Sie stehen nebeneinander, in Registerreihenfolge.
- **Fassungen der Fachaufgaben:** Neu ist `renditionChoices(sign, task)`. Es nennt die Zweitfassungen einer gewählten Fachaufgabe mit Namen (`BODY_MARK_RENDITION_LABELS`) und Befund.
- **Transportpfeile in 5.8.8.12–14:** Sie werden jetzt aus der allgemeinen Pfeilgeometrie 5.2 gezeichnet und nicht mehr als eigene Einzelgeometrie. Das Bild ist bis auf die Kantenglättung gleich (höchstens 3/255 an höchstens zwei Pixeln je Größe). Maße und Rücksprünge bleiben wie vermessen.

### Website

- **Baukasten:** Im Expertenteil gibt es den neuen Abschnitt „Fassung der Fachaufgaben“. Jede Fassung hat eine Vorschau, und die Kopfzeile nennt eine gewählte Fassung.
- **Fix:** Entfernte man eine Fachaufgabe mit gewählter Fassung, blieb die Fassung stehen. Die Regel `body-mark-rendition-not-measured` lehnte die Spec dann ab, und das Zeichen fiel auf „Vereinfacht“ zurück. Die Fassung wird jetzt mit entfernt.
- **Regelabdeckung:** Die Achse „Regelabdeckung“ nennt jetzt zusätzlich die 11 Regeln der freistehenden Zeichen. Bisher zeigte sie nur die 55 Validierungsregeln der SymbolSpec.

### CLI

- **`coverage`:** Der Befehl weist die 11 Regeln der freistehenden Zeichen getrennt von den 55 SymbolSpec-Regeln aus. `validationRuleCoverage()` liefert dafür zusätzlich `freestanding`, und `total` behält seine Bedeutung.
- **`provenance:table` und `visual-proof`:** Beide Befehle laufen nur noch in der Repository-Wurzel. Die CLI prüft vorab `pnpm-workspace.yaml` und `packages/core/package.json` (Paketname `@einsatzzeichen/core`). Andernfalls bricht sie mit Exit-Code 1 und einer Meldung ab, ohne Dateien anzulegen. Zuvor entstand bei Aufruf des veröffentlichten Programms `einsatzzeichen` außerhalb des Repositorys ein fremder Ordnerbaum.

## [7.3.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.2.0...v7.3.0) (2026-12-23)

### Katalog

- **Neuer Subpfad `@einsatzzeichen/core/catalog`:** Er enthält 502 benannte Zeichen als Daten:
  - 242 Beispiele aus der DV 102 mit sprechendem Namen
  - 260 typische Einsatzmittel
- **Felder je Eintrag:**
  - stabile ID im Format `sachgebiet.slug`
  - Name und Suchwörter
  - Kürzel
  - Sachgebiet
  - Bauplan
  - Quelle
- **Nachschlagen per ID:** Einträge lassen sich mit `catalogEntry(id)` abrufen. Eine Suche gibt es bewusst nicht.
- **Stabile IDs:** Die IDs sind in `packages/core/catalog-ids.json` veröffentlicht. Umbenennungen laufen ausschließlich über `CATALOG_ALIASES`.
- **Schlanker Import:** Der Subpfad lädt zur Laufzeit nur seine eigenen Daten. Das Größenlimit des Pakets `core` bleibt unverändert.

### Qualitätssicherung

- **Typische Einsatzmittel:** Sie liegen jetzt in `core`. `TYPICAL_SYMBOLS` bleibt im Prüfpaket als abgeleitete Sicht mit denselben Schlüsseln erhalten, bestehender Code funktioniert also weiter.
- **Neue Wächter für den Katalog:**
  - Die veröffentlichten IDs dürfen sich nicht unbemerkt ändern.
  - Namen sind innerhalb eines Sachgebiets eindeutig.
  - Jeder Eintrag lässt sich zeichnen.
- **Neue Prüfungen im Prüfpaket:**
  - Jeder DV-102-Eintrag zeichnet sich identisch zu `RECIPES[section]`.
  - Jedes Rezept steht im Katalog oder ist mit Begründung ausgeschlossen.

## [7.2.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.1.1...v7.2.0) (2026-12-23)

### ⚠️ Breaking Changes

- **Unbekannte Zustandswerte werden von der Prüfung abgelehnt** (`@einsatzzeichen/core`): Ein Zustand außerhalb von `STATE_IDS`, der am Leser vorbeikommt (etwa aus JSON ohne `parseAnySpec`), verletzt jetzt die neuen Regeln `state-value-unknown` (in `validateSpec`) und `state-unknown` (in `validateFreestandingSpec`). `checkAnySpec` gibt dafür die erklärte Ablehnung zurück. `drawAnySpec` wirft einen `CompositionError` statt der Meldung „Kein Piktogramm … im Katalog“.
  **Migration:** Nur Werte aus `STATE_IDS` verwenden. Fehlerbehandlung, die auf die alte Meldung reagiert, auf die Regel-IDs `state-value-unknown` bzw. `state-unknown` und auf `CompositionError` umstellen.

### Core

- **Alltagsnamen und Suchwörter:** Grundzeichen, Fähigkeiten und Zustände haben jetzt Alltagsnamen (`commonName`) und Suchwörter. Damit lassen sich Zeichen auch über gebräuchliche Bezeichnungen finden. Ein Wächtertest sichert die neuen Tabellen ab.
- **„Brand“ ohne Phase:** `fire` ist die Zustandsgruppe Brandphase und kein Zustandswert. Leser und Piktogrammkatalog nennen bei einem Gruppennamen nun die gemeinten Werte: Entstehungsbrand, fortentwickelter Brand und Vollbrand. Vorher deutete die Meldung auf einen fehlenden Katalogeintrag hin. Die Dokumentation in `pakete/core` hat dazu einen neuen Abschnitt „Brand“.

### Dokumentation

- **Katalog benannter Zeichen:** Die Entscheidung ist dokumentiert. Die Daten liegen in der Bibliothek, Auswahl und Ranking in der Anwendung.
- **Gefahrenhinweise:** Für acht Gefahrentypen wurde geprüft, ob ein Gefahrenhinweis existiert. Es sind Atemgifte, Angstreaktion, Ausbreitung, Erkrankung/Verletzung, Einsturz, Absturz, Brand und Durchbruch. Weder DV 102 (2025, 5.8.1) noch die DLRG DV 102 von 2011 (10.9) sehen dafür einen vor. Es gibt keine neue `StateId`; es bleibt beim leeren Dreieck.

### Website

- Die Website-Abhängigkeiten wurden aktualisiert, darunter Astro 7.5.2, Starlight 0.43.3 und maplibre-gl 6.23.0. Drei moderate Sicherheitsmeldungen zu `css-what` im Website-Build sind per Override auf 8.1.0 behoben. Der Build liefert vorher und nachher dasselbe Ergebnis.

## [7.1.1](https://github.com/rubenvitt/einsatzzeichen/compare/v7.1.0...v7.1.1) (2026-11-09)

### Website

- **Symbol-Builder:** Der Builder setzt jetzt das Attribut `data-pending`, solange er den `?spec=`-Parameter aus der URL noch nicht gelesen hat oder die aufgeschobene Prüfung noch läuft. So lässt sich zuverlässig erkennen, wann der angezeigte Befund zum aktuellen Zeichen gehört.
- **Dokumentation:** Die Website und die Dokumentation laufen jetzt mit Astro 7.4.7 und Starlight 0.42.9.

### Abhängigkeiten

- Abhängigkeiten aktualisiert: `astro`, `@astrojs/starlight`, `@types/node`, `@vitejs/plugin-react` und `vitest`.
- Ein beschädigtes Lockfile ist repariert. Damit funktioniert die Installation mit `pnpm install --frozen-lockfile` wieder.

## [7.1.0](https://github.com/rubenvitt/einsatzzeichen/compare/v7.0.0...v7.1.0) (2026-11-06)

### Website

- **Suche in langen Auswahllisten im Baukasten:** Funktion (26 Fassungen), Zustand (61 Werte) und das freistehende Piktogramm (260 Einträge) haben jetzt ein Suchfeld, wie es die Fachaufgaben schon hatten.
  - Die Suche findet Name, Kennung und Gruppe.
  - Sie erkennt Umlaute auch in ausgeschriebener Form, z. B. „ae“ für „ä“.
  - Sie filtert die passenden Werte und die eingeklappte Liste „passen hier nicht“ zugleich.
  - Bereits gesetzte Werte bleiben immer sichtbar, auch wenn sie nicht zur Suche passen.
  - Kurze Auswahlen mit bis zu 16 Werten, etwa Kopf und Farbe, bleiben ohne Suchfeld.
- **Barrierefreiheit:** Die Statuszeile der Suche bleibt jetzt dauerhaft im Dokument. Dadurch sagen Screenreader Änderungen der Trefferzahl zuverlässig an.
- **Genauere Rückmeldung:** Der Hinweis „Nichts passt“ erscheint nur noch, wenn die Suche wirklich keinen Treffer hat. Trifft sie nur einen bereits gesetzten Wert, erscheint der Hinweis nicht mehr.

## [7.0.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.13.1...v7.0.0) (2026-11-06)

### ⚠️ Breaking Changes

- **Die Wurzel von `@einsatzzeichen/core` exportiert nur noch Beschreibung und Ausgabe.** Statt bisher 412 Namen bleiben 62. Zur Beschreibung gehören `draw`, `check`, `choices`, `describe`, `serialize`, `parse`, `resolve`, `fromExact` und `KIND_FAMILIES`. Zur Ausgabe gehören `renderSvg`, `renderCanvas`, die Themes, `rasterDimensionsForWidth`, `RASTER_MIN_STROKE_WIDTH_PX` und `TEXT_FONT_FAMILY_ATTR`. Alle anderen Exporte gibt es unverändert weiter, aber nur noch über Subpfade:
  - `@einsatzzeichen/core/exact`: Bauplan, z. B. `drawSymbol`, `compose`, `checkSpec`, `vocabulary` und die Codecs v1
  - `@einsatzzeichen/core/blocks`: Bausteine, Geometrie, Layout
  - `@einsatzzeichen/core/sketch`: Skizze
  - `@einsatzzeichen/core/gates` (neu): Regelkataloge, Gates, Kontrast, Fingerprint

  **Migration:** `npx @einsatzzeichen/cli codemod:7 src --write` stellt die Importe automatisch um. Danach die Hinweise des Codemods zu den Stellen abarbeiten, die von Hand angepasst werden müssen. Verhalten und Ausgabe ändern sich nicht. Gespeicherte Zeichen in den Formaten v1 und v2 lassen sich weiter lesen.

### Core

- Neuer Subpfad `@einsatzzeichen/core/gates`: Er enthält Regelkataloge, Gates, Kontrastprüfung und Fingerprint.
- Die Wurzel von `core` ist jetzt eine kleine, stabile Schnittstelle: Zeichen beschreiben, prüfen, serialisieren und rendern. Werkzeuge für Fortgeschrittene stehen in eigenen Subpfaden.

### CLI

- Neuer Befehl `einsatzzeichen codemod:7 <pfad…> [--write]`: Er verteilt Importe aus der Wurzel von `@einsatzzeichen/core` auf die passenden Subpfade.
  - Er nutzt einen TypeScript-Parser und verarbeitet Skripte, Astro-, Vue- und Svelte-Dateien sowie Codeblöcke in Markdown.
  - Ohne `--write` zeigt er die Änderungen nur an. Mit `--write` schreibt er sie in die Dateien.
  - Was sich nicht automatisch umstellen lässt, meldet er als Handarbeit.

## [6.13.1](https://github.com/rubenvitt/einsatzzeichen/compare/v6.13.0...v6.13.1) (2026-11-06)

### Website

- Das Bauplan-Beispiel funktioniert jetzt auch nach dem Einfügen in eigenen TypeScript-Code. Bisher machte TypeScript aus dem Feld `kind` einen allgemeinen `string`, und `drawAnySpec` lehnte das Beispiel ab. Es ist jetzt mit `AnySpec` typisiert und lässt sich ohne Anpassung übernehmen.

## [6.13.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.12.0...v6.13.0) (2026-11-06)

### Rendering

- **Schadensgrad besser lesbar:** Die Schadensdiagonalen werden jetzt weiß unterlegt, wenn ihre Strichfarbe in einem der mitgelieferten Themes weniger als 3 : 1 Helligkeitskontrast zur Fläche hat. Bisher galt das nur, wenn Strich und Körper dieselbe Farbe hatten. Rote Diagonalen auf Grün, Orange, Blau, Braun, Grau, Hellblau, Hellgrün oder Hellgrau unterschieden sich nur im Farbton. Bei Rot-Grün-Schwäche und im Graustufendruck waren sie deshalb kaum zu erkennen.
- Zeichen mit weißem, gelbem oder schwarzem Körper werden bytegleich wie bisher ausgegeben.
- **Organisationssignatur bleibt sichtbar:** Mit der Unterlegung wird die Körperkontur erneut gezeichnet. SVG und Canvas stricheln diese Kontur jetzt wie den Körper selbst. So verdeckt die neue Kontur nicht mehr die gestrichelte Signatur von Organisationen wie THW oder Polizei.

### Website

- **Baukasten neu aufgebaut:** Im Baukasten bearbeitet man jetzt direkt die Beschreibung eines Zeichens (`Sign`) statt des Bauplans:
  - Oben steht zuerst die Suche.
  - Statt Modus und 30 Arten wählt man aus acht Familien.
  - Angezeigt werden nur Abschnitte, in denen etwas zum Zeichen passt. Unpassende Optionen sind eingeklappt und zeigen den Grund dafür.
  - Fachaufgaben findet man über eine Suche mit Piktogrammen.
  - Für jedes Zeichen wird die Treue angezeigt (vermessen, abgeleitet oder vereinfacht), dazu, was „Nicht im Bild“ dargestellt ist.
  - Der Bauplan liegt jetzt im Expertenteil.
- **Geteilte Links:** Neue Links verwenden das Format der Hülle v2. Ältere v1-Links und rohe Links funktionieren weiterhin.
- **Codebeispiele:** Die Beispiele im Baukasten verwenden jetzt die Kurzform `draw(sign)`.

## [6.12.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.11.1...v6.12.0) (2026-11-06)

### Core: Beschreibung (`Sign`) als neuer Einstieg

Mit `Sign` gibt es eine neue Ebene über dem Bauplan (`SymbolSpec`). Eine Beschreibung gibt an, **was gemeint ist**. Sie legt nicht fest, wie das Zeichen aufgebaut wird. Die `SymbolSpec` bleibt unverändert. Die Änderung ist rein additiv, bestehender Code läuft weiter.

- **Felder der Beschreibung:** `kind`, `variant`, `organization` oder `color`, `tasks`, `head`, `role`, `chassis`, `states`, `text`. Mit `exact` lässt sich der Bauplan gezielt ergänzen.
- **`draw`** zeichnet immer. Was nicht dargestellt werden kann, steht mit Begründung in `omitted`. Dazu gehören zum Beispiel ein Kopfwert, der in keiner Liste vorkommt, oder jede weitere Tendenz nach der ersten.
- **`check`** prüft eine Beschreibung streng. Die Meldungen beziehen sich auf die Felder der Beschreibung.
- **`choices`** liefert die passenden Werte mit ihren Namen, zum Beispiel für Auswahllisten.
- **`describe`** liefert einen Namen und einen Vorlesetext für Barrierefreiheit.
- **`serialize` / `parse`** schreiben und lesen das neue Hüllenformat v2. Das Format v1 wird weiterhin gelesen.
- **`resolve` / `fromExact`** übersetzen zwischen Beschreibung und Bauplan.
- **Bytegleiche Ausgabe:** Alle 551 Rezepte und die typischen Einsatzmittel ergeben über die Beschreibung exakt dieselbe Ausgabe wie über den Bauplan.

#### Korrekturen

- Eine zweite Tendenz wird nach ihrer Position gezählt, auch wenn sie denselben Wert wie die erste hat.
- Wenn `draw` auf den konkreten Punkt zurückfällt, bleiben die zuvor weggelassenen Teile in `omitted` erhalten.
- Der Leser für die Hülle v2 lehnt Text mit einzelnen Surrogat-Zeichen ab, genau wie bei jeder Spec. So kann ein URL-Parameter den Text nicht unbemerkt verfälschen.

### Core: Neue Subpfade

- Neu sind `@einsatzzeichen/core/exact`, `@einsatzzeichen/core/blocks` und `@einsatzzeichen/core/sketch`.
- Bis Version 7.0 bleiben diese Exporte auch über die Paketwurzel erreichbar. Neuer Code sollte die Subpfade verwenden.

### React, MapLibre und Web Component

- Alle drei Integrationen nehmen eine Beschreibung über die neue Option `sign` an. Ein Bauplan ist dafür nicht mehr nötig.
- In MapLibre wird eine Beschreibung genauso gerastert wie die Zeichnung, die `draw` für sie liefert. Ein Test stellt das sicher.

## [6.11.1](https://github.com/rubenvitt/einsatzzeichen/compare/v6.11.0...v6.11.1) (2026-11-05)

### Rendering

- **Schadensgrad auf rot gefüllten Zeichen wieder erkennbar:** Die roten Diagonalen für den Schadensgrad (5.8.4) verschwanden bisher auf rot gefüllten Zeichen, etwa bei der Feuerwehr. Rot lag auf Rot, und die drei Schadensgrade ließen sich nicht unterscheiden. Ist die Fläche unter den Diagonalen rot, liegt unter jeder Diagonale jetzt ein weißer Strich, der auf jeder Seite 0,5 mm breiter ist. Die Kontur des Zeichens wird danach neu darübergezeichnet.
  - Entscheidend ist die Fläche direkt unter den Diagonalen. Bei weißer Innenkontur ist der Körper weiß und das Innenfeld rot, deshalb bekommen die Diagonalen auch dort die weiße Unterlegung.
  - Die Diagonalen bleiben rot, wie DV 102 es vorgibt. Zeichen mit anderen Füllungen werden byte für byte genauso ausgegeben wie bisher.

### Fachreview

- **93 überarbeitete Darstellungen fachlich freigegeben:** 91 Zeichen aus Kapitel 4 sowie C.1.2 und C.1.3 haben das Fachreview bestanden. Damit sind 175 Darstellungen freigegeben, 421 warten noch auf die Prüfung.
- **Nachprüfliste auf den Stand von 6.11.0 gebracht:** Die meisten Darstellungen sehen pixelgleich aus wie beim letzten Prüfstand. Vier Zeichen wurden mit der Schrift Einsatzzeichen Sans neu gemessen: 4.1.6 und 4.1.8 (Alternative) stimmen jetzt mit der Vorlage überein, 4.1.7 (Alternative) und 4.2.2 weichen nur noch leicht ab. Bei zwölf bereits freigegebenen Textzeichen hat sich seit der Freigabe nur die Schrift geändert. Die Suchhinweise in der Liste wurden korrigiert.

## [6.11.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.10.0...v6.11.0) (2026-11-02)

### Katalog

- **Neues Register für typische Einsatzmittel:** `@einsatzzeichen/conformance` exportiert neben `RECIPES` jetzt `TYPICAL_SYMBOLS`. Das Register enthält 258 gängige Fahrzeuge, Einheiten und Personen, für die es in der Baseline noch kein Beispiel gab. Der Schwerpunkt liegt auf dem Katastrophenschutz der weißen Hilfsorganisationen.
  - Für jedes Sachgebiet gibt es eine eigene Datei. Alle Einträge sind nach vermessenen Rezepten aufgebaut.
  - Eine automatische Prüfung stellt sicher, dass jeder Eintrag gültig ist, gezeichnet werden kann und kein Duplikat eines Eintrags aus `RECIPES` ist.
- **Neu:** Führungskraftwagen der Hilfsorganisationen (FüKW). Der Kontext nennt die Fahrzeugkategorie.
- **Neu:** Zugtrupp ohne Fachdienst. Die Zugtrupps im Register verwenden die Variante mit drei Aussparungen.

### Rendering

- **Zugtrupp mit drei Aussparungen auch an der Führungskraft:** Bei einer Führungskraft wird die Kappe des Zugtrupps mit drei Aussparungen jetzt in deren eigene Kappe gesetzt, nicht mehr als Balken darunter. Der Zugtruppführer trägt diese Kappe.
- **Korrektur der Sanitätsteilung:** Bei der Raute einer Einsatzkraft ohne Kappe endete die senkrechte Linie bisher 5 mm unter der Spitze. Jetzt reicht sie bis in die Spitze. Mit Kappe bleibt die Darstellung unverändert.

### Website

- Typische Einsatzmittel erscheinen als fünfte Art „typisch“ und haben eine eigene Seite.
- Die Website erklärt jetzt genau, wie die typischen Einsatzmittel doppelt geprüft werden.

## [6.10.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.9.0...v6.10.0) (2026-11-01)

### Katalog & Rendering

- **Neu: Tier ohne Zustand.** `{ kind: 'animal-state' }` lässt sich jetzt ohne `state` angeben. Gezeichnet wird die Silhouette des erkrankten bzw. toten Tiers (5.8.6.1, 5.8.6.3), aber ohne Strich und ohne Kreuz. Das entspricht der Person ohne Zustand (5.8.8.1), die als Raute ohne Verletzungsstrich erscheint.
  - Kein Original zeigt dieses Zeichen. Die Herkunft ist deshalb `derived`, und die Zeichnung enthält eine Ableitungsnotiz in `Drawing.derivations`.
  - Die Notiz ist auch dabei, wenn `animalStateDrawing` direkt aufgerufen wird.
  - Die Beschreibung lautet „Tier“.
  - Die zweite Darstellung gibt es ohne Zustand nicht. Wer sie trotzdem anfordert, erhält `animal-state-variant-not-available`.
- **Schema:** `AnimalStateSpec.state` und `AnimalStateParameters.state` sind jetzt optional. Code, der `state` aus gelesenen Parametern auswertet, sollte den Fall ohne Zustand (`undefined`) berücksichtigen.

### Website

- Im Baukasten gibt es für Tiere den neuen Eintrag „— ohne Zustand —“.
- Die Dokumentation zum Paket core beschreibt das Tier ohne Zustand.

### Abhängigkeiten

- maplibre-gl wurde auf 6.16.0 aktualisiert.
- Astro, Starlight und `@astrojs/react` für die Website sind auf neuere Versionen aktualisiert.

## [6.9.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.8.0...v6.9.0) (2026-10-21)

### Website – Katalog

- **Freistehende Zeichen im Katalog:** Pfeile, Linien, Wetter, Tierzustände, Zustände und Piktogramme stehen jetzt als eigene Zeichenart „freistehend, ohne Grundzeichen“ im Katalog. Jedes Zeichen hat eine eigene Seite mit SVG- und PNG-Download, Slug und Codebeispielen.
- **Umfang:** 252 Elementzeilen aus dem Manifest sind aufgenommen. Bei jeder steht ihr Prüfstand, die zugehörige Matrixzeile ist verlinkt. Dazu kommen 18 Referenzdateien, die noch keine Manifestzeile haben: Pfeile (5.2), Linien (2.14–2.20) und Wetterbeispiele (5.8.7). Bei ihnen ist der Prüfstand als offen markiert und ein eigener Satz erklärt, worum es sich handelt.
- **Zeichenseite:** Freistehende Zeichen zeigen die Felder und Prüfregeln ihrer Spezifikation an.

### Website – Explorer

- **Neue Filtermöglichkeit:** Über die Art-Facette lassen sich freistehende Zeichen gezielt filtern (`art=freestanding`).

### Website – Baukasten

- **„Im Baukasten öffnen“** startet freistehende Zeichen direkt im Modus „Freistehend“.
- **„Aus dem Katalog laden“** wechselt bei freistehenden Zeichen automatisch in den passenden Modus.

### Dokumentation

- Die Dokumentation beschreibt jetzt freistehende Zeichen im Katalog. Eine neue Entscheidungsnotiz hält die Gründe für dieses Vorgehen fest.

## [6.8.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.7.0...v6.8.0) (2026-10-20)

### Katalog

- **Neu: C.1.10 „Dekontaminationsgruppe Gerät“** ist jetzt als Rezept enthalten. Der Rasterabgleich mit der Referenz ist deckungsgleich. Manifest, Reviews, Snapshots, die verbatim-Tabelle und die Zählungen sind entsprechend aktualisiert.
- **Personal- und Gerätedekontamination ohne eigene Kennungen:** Die Referenz kennt dafür keine eigenen Piktogramme. Sie setzt „P“ bzw. „G“ als Schrift zwischen die Klammern der Zange (C.1.8, C.1.10, C.2.25). Ausgedrückt wird das deshalb über `labels.center` an `decontamination`, z. B. `labels.center: "P"` oder `labels.center: "G"`.

### Rendering

- **Mittige Beschriftung steht an der Marke:** Ein mittiger Lauf ohne eigene Position wird jetzt an der Marke ausgerichtet, zu der er gehört. Bei der Dekontamination ist das die Zange.
  - An Formation (C.1.8) und Landfahrzeug (C.2.25 samt Alternative) ist die Position vermessen. An allen anderen Körpern wird sie mit derselben Abbildung übertragen wie die Marke.
  - **Sichtbare Änderung:** Bisher lag der Text bei Kreis (12) und Gefahr im Kreuz der Zange. Diese Zeichen sehen jetzt anders aus.
  - C.1.8 und C.2.25 zeichnen weiterhin bytegleich.
  - Positionsangaben aus der Spec haben weiterhin Vorrang, und zwar je Feld.
- Für die Positionierung gibt es den neuen optionalen Port `bodyMarkRun`. Bestehende Integrationen funktionieren ohne Anpassung weiter.

### Dokumentation

- Neue Entscheidungsnotiz zur Dekontamination von Personal und Gerät: `docs/decisions/2026-10-20-esz-132-dekontamination-personal-und-geraet.md`.

## [6.7.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.6.0...v6.7.0) (2026-10-20)

### Website

- **Baukasten für freistehende Zeichen:** Der Baukasten erstellt jetzt neben regulären Zeichen (SymbolSpec) auch freistehende Zeichen. Möglich sind Pfeil, Linie, Wetter, Tierzustand, Zustand und Piktogramm.
  - Über den neuen Umschalter „Art des Zeichens“ wechselst du zwischen den Modi. Die Auswahl bleibt in beiden Modi erhalten.
  - Vorschau, Regelliste, SVG-/PNG-Export und Codebeispiele gibt es für alle Zeichenarten.
  - Auch freistehende Zeichen lassen sich als Link teilen. Links auf reguläre Zeichen bleiben Zeichen für Zeichen gleich, bestehende Links funktionieren also weiter.
  - Die Auswahlwerte kommen direkt aus den Registern. Piktogramme sind nach Raum gegliedert.
  - Optionen, die zu einem ungültigen Zeichen führen würden, sind gesperrt. Geprüft wird jeweils das Zeichen, das der Klick erzeugen würde.
  - Eine passende Facette im Explorer kommt in einem späteren Release.

### Konformität

- **„Strömungsrettung“ in I.2.6 näher an der Referenz:** Die Beschriftung stand bisher mittig. Sie sitzt jetzt wie in der Referenz 0,71 mm weiter links. Der Abstand zur linken Kontur beträgt damit 0,24 mm statt 0,5 mm. Die Abweichung zur Referenz bei I.2.6 sinkt von 27,0 % auf 22,7 % Strichanteil.

## [6.6.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.5.0...v6.6.0) (2026-10-20)

### ⚠️ Breaking Changes

- **`SymbolProvenance` und `CombinationProvenance` haben eine neue Variante.** Neben `claim: 'body-hull'` (mit `fixture`) gibt es jetzt die verbatim-Form mit `claim: 'reference-file'`. Sie enthält statt einer Fixture den Abschnitt und die Referenzdatei. Code, der bei `status === 'verbatim'` direkt auf `fixture` zugreift, kompiliert nicht mehr bzw. findet das Feld nicht.
  *Migration:* Vor dem Zugriff auf `fixture` zusätzlich auf `claim === 'body-hull'` prüfen. Bei `claim === 'reference-file'` stattdessen Abschnitt und Referenzdatei auswerten.

### Provenienz (core)

- **Freistehende Zeichen gelten jetzt korrekt als verbatim.** Kanonische `SymbolSpec`-Ziele, die genau eine Kapiteldatei zeichnen, meldeten bisher fälschlich `derived`. Das betrifft:
  - **Person mit einem Zustand aus 5.8.8** (17 Zeichen) und **Gefahr mit Hinweis 5.8.1.13/14** (2 Zeichen): jetzt `verbatim` mit `claim: 'reference-file'`, Abschnitt und Referenzdatei. Die Angaben stimmen mit `freestandingProvenance` für dasselbe Bild überein.
  - **Leitstelle D.2.5 als Ort**: jetzt `verbatim` mit `claim: 'body-hull'` und Fixture D.2.5.
- Als Beleg dient ein Geometrievergleich mit dem geprüften Registerbild, gerechnet in `@einsatzzeichen/conformance`: ohne Rolle, ohne Ableitungsnotiz, Toleranz 0,001 mm.
- `provenanceReview` gibt für `reference-file` den Reviewstand des zugehörigen Registerbilds aus dem Manifest zurück.

## [6.5.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.4.0...v6.5.0) (2026-10-18)

### Pakete

- **CHANGELOG in jedem npm-Paket:** Alle veröffentlichten `@einsatzzeichen/*`-Pakete enthalten jetzt eine `CHANGELOG.md`. Die Änderungen einer Version lassen sich so direkt in `node_modules` nachlesen.
- Dadurch ist `@einsatzzeichen/core` entpackt etwas größer, gemessen an 6.4.0 rund 61 KB.
- Breaking Changes werden in den Release Notes künftig mit der betroffenen API bzw. Regel-ID und einem Migrationshinweis beschrieben. Neue Prüfregeln, die bisher gültige Eingaben ablehnen, gelten ausdrücklich als Breaking Change.

### React

- `react` und `react-dom` werden nur noch gemeinsam auf 19.3.1 angehoben, auch bei der Peer-Auflösung in `@einsatzzeichen/react`. Vorher lagen die beiden Pakete auf unterschiedlichen Versionen. Das führte zum Fehler „Incompatible React versions“.

### Katalog

- Für die Zweirad-Körperarten (Kapitel 3.7 und 3.8) liegt jetzt ein Pixelvergleich mit der Vorlage vor. Beide Zeichnungen stimmen mit der Vorlage überein: Die Fläche weicht um 0,009 % ab, die Striche um 0,40 % (3.7) bzw. 0,26 % (3.8).

### Abhängigkeiten

- `maplibre-gl` von 6.13.0 auf 6.14.0 aktualisiert.

## [6.4.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.3.1...v6.4.0) (2026-10-14)

### Katalog & Core

- **Neue Körperarten Zweirad und Krad (3.7/3.8):** `SymbolKind` hat zwei neue Werte, `two-wheeler` und `motorized-two-wheeler`. Beide Zeichen nutzen dieselben Grundformen wie die Kapiteldatei und das Piktogramm `special-form.*`.
- **Darstellung:** Wie beim Ereignis wird die Organisationsfarbe auf den Strich angewendet. Läufe stehen außerhalb des Körpers und werden als abgeleitet gemeldet.
- **Grenzen der Form:** Einige Elemente gehören in den Körper, haben bei diesen Formen dort aber keinen Platz. Dazu zählen innere Läufe, Fähigkeiten, Körpermarken und die weiße Innenkontur. Wer sie anfordert, erhält einen `NotMeasuredError`.
- **Fahrzeuge ohne Fahrwerk:** Zweirad und Krad gelten als Fahrzeuge ohne Fahrwerk. Wird eine Kategorie aus 5.1 angegeben, lehnt die Fahrwerksregel sie ab.

### Konformität

- Profil, Zonenmodell, Blockregister und Regelabdeckung enthalten jetzt die beiden neuen Körperarten.
- Das Prüfkriterium für 3.7/3.8: Die Zeichen müssen dieselben Grundformen wie die Kapiteldatei verwenden und zur vermessenen Mittellinienhülle passen.

### Dokumentation

- Eine neue Entscheidungsnotiz erklärt, warum das Zweirad als eigene Körperart umgesetzt wurde: `docs/decisions/2026-10-14-esz-142-zweirad-als-koerperart.md`

## [6.3.1](https://github.com/rubenvitt/einsatzzeichen/compare/v6.3.0...v6.3.1) (2026-10-14)

### Darstellung

- **Beschriftungen wieder in Referenzgröße:** Textläufe, die bisher für die Ersatzschrift Arimo verkleinert waren, wurden gegen die Referenz-SVGs neu vermessen. Sie stehen jetzt wieder auf der Versalhöhe der Referenz, solange der Text mindestens 0,5 mm Abstand zur Kontur hält. Außerdem sitzen sie mittig auf der Referenzposition. Das betrifft unter anderem:
  - „BS“, „mBS“, „HRT“, „FRT“ (J.3)
  - „L“ (J.4.8, D.2.4) und „LtS“ (D.2.5)
  - „GS“, „Chlor“, „A“, „Ö“, „Ex“ (5.8.1)
  - „Strömungsrettung“ in I.2.6
- **„APRT“** wächst auf 6,71 mm (bisher 5,985 mm). In voller Referenzhöhe würde der Text über die Kontur hinauslaufen.
- **Schriftanker für Einsatzzeichen Sans:** Die Anker, die bisher auf Arimo-Seitenlagern beruhten, wurden neu berechnet. Das gilt für F.2.10 bis F.2.17 und C.2.10, für den Profil-Standardwert von 1,5 mm und für die Ziffer „1“ in den Profilen.
- **Ruhigeres Schriftbild:** Viele betroffene Zeichen haben jetzt einen deutlich geringeren Strichanteil, zum Beispiel J.3.9 (von 50,7 % auf 24,7 %) und 5.8.1.7 (von 39,6 % auf 21,8 %).
- **Bekannte Einschränkung:** Bei I.2.6 steigt der Strichanteil wegen der Lage des Textlaufs. Eine Korrektur ist geplant.

### Katalog & Semantik

- **Befehlsstelle mit Kappe statt Fahnenstock:** Die Baseline 2025 der DV 102 kennt den Fahnenstock des alten Grundzeichens „Befehlsstelle, Führungsstelle (im Einsatz)“ nicht mehr. Eine Befehlsstelle wird deshalb als Formation mit der Körpermarke `formation-solid-cap-3mm` dargestellt (schwarze 3-mm-Kappe). Diese Darstellung funktioniert mit jeder Organisation und jeder Stärke und muss nicht eigens abgeleitet werden.
- Die gelbe Befehlsstelle mit abgesetztem Standort bleibt als eigenständiges Piktogramm D.1.1 erhalten.
- Es gibt bewusst kein eigenes Grundzeichen, keine Körpervariante und keine Marke „Fahnenstock“. Ein neuer Test sichert dieses Verhalten bei Prüfung, Rundreise, Vokabular und Zeichnung ab.

## [6.3.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.2.0...v6.3.0) (2026-10-14)

### Katalog

- **Zwei neue Zeichen für Drohneneinheiten der Feuerwehr:**
  - **C.1.13 Flugdrohnentrupp**
  - **C.1.14 Drohnentrupp Feuerwehr**

  Beide Zeichen wurden an den Referenzdateien vermessen. Sie sind aus den Bausteinen Formation, Trupp und Feuerwehr zusammengesetzt und decken sich mit der Referenz pixelgenau (0,00 % Flächenabweichung).

### Rendering

- **Neue Körpermarken für den Drohnenwinkel:**
  - `formation-chevron-18mm-over-notched-line` (C.1.13): Winkel über einer Linie mit 45°-Kerbe
  - `formation-chevron-18mm` (C.1.14): Winkel allein

  `DRONE_BODY_MARKS` enthält damit jetzt fünf Varianten.

### Qualitätssicherung

- Manifest, technisches Review, Snapshots und die Tabelle der wörtlich übernommenen Bezeichnungen sind um die beiden neuen Zeichen ergänzt. Das Fachreview steht noch aus.

## [6.2.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.1.0...v6.2.0) (2026-10-14)

### Website

- **Neues Profil „Dunkle Fläche“ in der Zeichenvorschau:** Die Vorschau zeigt jedes Zeichen jetzt auch im Render-Theme `dark`. Das Profil erscheint auf seinem eigenen dunklen Hintergrund (`theme.surface`, #141414). Auf Weiß wären die weißen Kopfmarken und die Hinterlegung nicht zu sehen. Jede Zeichenseite wird dadurch um etwa 4 KB größer.

## [6.1.0](https://github.com/rubenvitt/einsatzzeichen/compare/v6.0.0...v6.1.0) (2026-10-14)

### Katalog: Altzeichen aus der DV 102

- **Neues Register `LEGACY_PICTOGRAMS`:** Zeichen aus der DLRG DV 102 (2011), die in der Baseline gestrichen wurden oder dort fehlen, stehen jetzt in einem eigenen Register. Jeder Eintrag verweist auf Abschnitt und Seite der Quelle statt auf eine Referenzdatei. `ALL_PICTOGRAMS` und das Coverage-Manifest bilden weiterhin nur die Baseline ab.
- **Volle API-Unterstützung:** `pictogram()`, `PICTOGRAM_IDS`, Prüfung, Codec und Vokabular kennen die Altzeichen. `freestandingProvenance` meldet für sie `status: 'legacy'`.
- **Fernschreiben und Festbildübertragung** (DV 102, Kapitel 8) sind als freistehende Piktogramme verfügbar:
  - `comms.teleprinter-transmission` sieht aus wie J.1.1 mit doppeltem Balken.
  - `comms.still-image-transmission` zeigt ein 4×4-Gitter.
  - Beide gibt es als Übertragung über Funk (Hauptdarstellung) und über Draht (alternative Darstellung).
- **Neuer Piktogrammraum `site.*`** für Platzzeichen ohne Körper. Als erstes Zeichen kommt `site.affected-persons-assembly-point` dazu: der Sammelplatz für Betroffene (DV 102, 10.3.23). Er ist an der Vektorgrafik der DV 102 vermessen und im Hausstil gezeichnet. Bisher gab es das Motiv nur als Körpermarke im Kreis (F.3.12). Jetzt lässt es sich als `{kind: 'pictogram'}` freistehend beschreiben, serialisieren und zeichnen.

### Bewegungen und Pfeile

- **Neu: `referenceMovementSpec(movement)`** gibt jeden Pfeil aus Kapitel 5.2 als fertige `MovementSpec` zurück, die dem Verlauf aus der Kapiteldatei folgt. Damit lassen sich Pfeilzeichen wie „Sammeln“ (DV 102 7.6, BABZ 5.2.6) ohne eigenen Verlauf freistehend beschreiben, serialisieren und zeichnen.

### Quellen

- Im Quellenregister zeigte der Link zur DV 102 auf eine nicht mehr erreichbare Adresse. Er verweist jetzt auf die Adresse bei RLP.

## [6.0.0](https://github.com/rubenvitt/einsatzzeichen/compare/v5.5.0...v6.0.0) (2026-10-13)

### ⚠️ Breaking Changes

- **Neue Katalogschrift „Einsatzzeichen Sans“ ersetzt Arimo.** Die Schrift basiert auf IBM Plex Sans. Sie wurde auf eine Teilmenge reduziert, schmaler gesetzt (wdth 86) und in den Stärken 400, 500 und 700 sowie 500 kursiv bereitgestellt. Den Namen „Plex“ darf sie laut Schriftlizenz (OFL) nicht tragen, deshalb wurde sie umbenannt.
  - `renderSvg()` und `renderCanvas()` schreiben die neue Schriftfamilie in jedes Zeichen. Liefert `@einsatzzeichen/core/fonts/text.css` neu aus. Die Dateinamen bleiben gleich.
  - Umbenannte Exporte:
    - `ARIMO_CAP_HEIGHT_FRACTION` heißt jetzt `TEXT_CAP_HEIGHT_FRACTION`, der Wert ist 698/1000.
    - `ARIMO_TEXT_METRICS` heißt jetzt `TEXT_FONT_METRICS`.
  - Die Metrikdateien heißen jetzt `einsatzzeichen-sans-*-metrics.json`. Die Unterschneidung (Kerning) ist darin in Klassen hinterlegt.
  - Die TTF-Dateien für die Konformitätsprüfung heißen jetzt `EinsatzzeichenSans-*.ttf`.
  - **Bei allen Zeichen mit Text ändern sich Schriftgrade und Laufbreiten.**
  - **Die Schrift enthält weniger Zeichen als Arimo.** Aus Latin Extended-B sind nur noch 35 Zeichen enthalten, darunter Ș ș Ț ț Ǎ ǎ. Außerdem fehlen einige seltene Satzzeichen wie ‼ ‽ ‾. Das Textmetrik-Gate meldet solche Zeichen als unbekannt.

### Katalog

- **Sonderformen 3.6 bis 3.8 stehen als freistehende Piktogramme bereit.** Drohne, Zweirad und motorgetriebenes Zweirad liegen im neuen Piktogrammraum `special-form.*`. Ihr könnt sie z. B. mit `{ kind: 'pictogram', pictogram: 'special-form.drone' }` beschreiben, serialisieren und zeichnen. Die Geometrie stammt aus den bestehenden Sonderform-Körpern, es gibt also keine zweite Quelle. Sonderform 3.9 ist nicht als Piktogramm verfügbar.
- **Die Drohne im Körper bleibt eine Körpermarke.** `DRONE_BODY_MARKS` listet die drei umgesetzten Originale: I.1.20, F.1.16 und C.2.31.
- Das Schema hat neue Exporte: `SPECIAL_FORM_PICTOGRAM_IDS`, `PictogramId` mit den neuen Kennungen, `PICTOGRAM_IDS` und `SpecialFormBodyMark`. Das Serialisierungsformat `{"v":1}` bleibt unverändert.

### Rendering & Text

- Die Schriftgrade richten sich jetzt nach der Versalhöhe statt nach festen Werten. Fax, SDS und MRT stehen dadurch auf Referenzhöhe.
- Neue Hilfsfunktion `textSizeForCapHeightMm()`: Sie berechnet die Schriftgröße aus einer gewünschten Versalhöhe in Millimetern.
- Die Kürzel der Betriebsarten haben jetzt 0,15 mm Platz unter der Grundlinie.

### Konformität

- Die Konformitätsprüfung deckt jetzt die Sonderformen 3.6 bis 3.8 ab. Neu sind Manifest- und Fachreviewzeilen, die Elementart und Regelachse `special-form` sowie die zugehörigen Snapshots. Das Fachreview steht noch aus.

## [5.5.0](https://github.com/rubenvitt/einsatzzeichen/compare/v5.4.0...v5.5.0) (2026-10-13)

### Katalog

**Neu: Behälter und Behälterträger aus Kapitel 5.1 als Körperarten**

Acht neue Körperarten stehen zur Verfügung:

- **Fahrzeuge mit Behälter**
  - Wechsellader mit Abrollbehälter (5.1.1.8)
  - Kraftfahrzeug mit Wechselbehälter (5.1.1.9)
- **Anhänger**
  - Anhänger mit Abrollbehälter (5.1.2.2)
  - Anhänger mit Wechselbehälter (5.1.2.3)
- **Behälter**
  - Abrollbehälter (5.1.3.1)
  - Wechselbehälter (5.1.3.2)
  - Wechselbrücke (5.1.3.3)
  - Rollcontainer (5.1.3.4)

Damit umfasst der Katalog jetzt auch die Abschnitte 5.1.2.2, 5.1.2.3 und 5.1.3.

### Rendering

- Die neuen Körperarten wurden nach den Referenzdateien vermessen und eigenständig gezeichnet.
- Rahmen, Deichsel, Ösen, Beschläge, Stützbeine und Rollen werden als Zusatzgeometrie mitgezeichnet.

### Konformität

- Für jede neue Körperart gibt es einen Eintrag im Manifest. Ein Fingerprint-Abgleich prüft sie gegen ihre eigene Referenzdatei.
- Im Pixelvergleich mit den Referenzen liegt die Abweichung bei allen acht Arten unter 1,3 % Strichanteil.

## Rendering

**Dark Theme für dunkle Hintergründe:** Das neue Render-Theme `dark` optimiert taktische Zeichen für dunkle Flächen (z.B. Nachtbetrieb). Statt Farbumkehr erhalten die Zeichen eine weiße Hinterlegung – jedes Element wird als Silhouette gezeichnet, darüber die eigentliche Darstellung. Kopfmarken und Fahrwerk bleiben ohne Hinterlegung weiß, damit Stärkepunkte weiterhin gefüllt erscheinen. Die Kontrastverhältnisse entsprechen dem Standard `accessible-light` (mindestens 7:1).

## Katalog

**Zeichen „Sichten, ordnen, verteilen" aktualisiert:** Das Alt-Symbol `sichten` (aus DV 102 / SKK 2010, Zeichen 7.5) wird jetzt dem BABZ 2025-Äquivalent 5.2.4 zugeordnet. Die Bibliothek rendert es bereits als `movement-both-directions` – keine Änderungen am Piktogramm oder der Grundzeichen-Achse erforderlich.

## Katalog

- **Neue Funktionsrolle `leader`**: Führungskräfte mit Fachaufgabe (Arzt, Sanität, IuK, Logistik) werden jetzt mit der schwarzen Kappe aller Führungskräfte aus Anhang D dargestellt – in jeder Organisation und mit oder ohne Stärke. Die Rolle nutzt Körper und Kappe des Einsatzleiters ohne Lauf, Organisation und Kopf bleiben frei.

- **Verbesserte Darstellung von Körpermarken**: Bei Funktionsfassungen ohne Lauf stehen Körpermarken jetzt randbündig unter der Kappe (wie bei D.3.7 und D.3.9 bis D.3.12), statt verkleinert eingepasst zu werden. Bereits vermessene Zeichen bleiben unverändert.

- **Stellen mit Fachaufgabe ohne Hilfsorganisation**: UHS oder Betreuungsstellen der Feuerwehr oder ohne Organisation werden jetzt korrekt dargestellt – am 12-mm-Kreis mit derselben Fachdienstfassung wie F.3.3/F.3.4, aber anderer Füllung.

## Tooling

- **Umstellung auf Zunder**: Die Projektverwaltung wurde von ClickUp auf Zunder umgestellt. Dev-Skills und interne Workflows wurden entsprechend angepasst.

## Abhängigkeiten

- maplibre-gl 6.11.2 → 6.13.0
- astro 7.3.5 → 7.3.8
- @astrojs/react 7.0.0 → 7.0.1
- @vitejs/plugin-react 6.1.1 → 6.1.2
- conventional-changelog-conventionalcommits 10.4.0 → 10.4.1

## Version 5.2.0

### Freistehende Zeichen

Diese Version führt **freistehende Zeichen** ein – eine neue Möglichkeit, einzelne Zustände und Piktogramme als eigenständige Symbole zu zeichnen, ohne sie in ein vollständiges taktisches Zeichen einzubetten.

#### Neue Spec-Arten

- **`state`**: Zeichnet Zustände aus Kapitel 5.8 (z.B. Einsatztaktiken, Gefahrenzustände) als eigenständige Symbole mit ihrer Original-Darstellung aus dem Piktogrammregister
- **`pictogram`**: Zeichnet jedes Piktogramm aus den Kapiteln 4, D, I.5 und Anhängen J, K/L, M als freistehendes Zeichen auf seiner eigenen Fläche

#### Kanonik und Variantenunterstützung

Die neuen freistehenden Zeichen folgen dem Prinzip „Eine Spec je Bild":

- Automatische Umleitung auf die passende Spec-Art, wenn ein Zeichen mehrere Darstellungsformen hat (z.B. Personenzustand → Person mit `states`, Wetter → `weather`, Leitstelle → Ort)
- Unterstützung für alternative Darstellungen (`variant`), wo sie im Register vorhanden sind
- Neue Regelprüfungen: `state-not-canonical`, `state-variant-not-available`, `pictogram-not-canonical`, `pictogram-variant-not-available`

#### API-Erweiterungen

- **`freestandingVocabulary()`**: Ermittelt erlaubte Werte für Felder freistehender Zeichen
- **`freestandingProvenance()`** und **`anySpecProvenance()`**: Herkunftsnachweis für freistehende Zeichen – markiert Referenzdateien als `verbatim` mit `claim: 'reference-file'`
- **`freestandingRedirect()`**: Gibt die kanonische Spec zurück, wenn eine andere Darstellungsform für dasselbe Bild existiert

### Katalog

- 254 Piktogramme als `PICTOGRAM_IDS` verfügbar
- Zustandswerte aus Kapitel 5.8 für freistehende Verwendung erschlossen
- Neue Regeldimension `pictogram` mit vollständigen Regelbelegen und Erklärungen

### Dokumentation

- Umfassende Dokumentation der sechs freistehenden Zeichenarten in `core.mdx` und README
- Erklärung des Weiterleitungskonzepts und der Herkunftskennzeichnung
- Beispiele für Vokabularabfragen und Verwendung freistehender Zeichen

## Katalog und Website

Die Website zeigt nun **vier abgeleitete Orte** im Zeichenkatalog: Einsatzleitung, Technische Einsatzleitung, Einsatzabschnittsleitung und Untereinsatzabschnittsleitung. Diese Zeichen basieren auf der Leitstelle (D.2.5) und stehen mit eigener Detailseite, SVG/PNG-Export und im Baukasten zur Verfügung.

- Neue Facette **„Art"** im Explorer ermöglicht die Filterung nach Zeichentypen (u.a. „abgeleitete Orte")
- Zeichenseiten erklären bei abgeleiteten Orten die Herkunft und den Prüfstand
- Baukasten zeigt beim Laden eines abgeleiteten Orts einen entsprechenden Hinweis

## ⚠️ Breaking Changes

Mit dieser Version wurden basierend auf einem Fachreview vom 5. Oktober 2026 vier neue Systematikregeln eingeführt, die bestimmte Kombinationen von Zeichen-Elementen ausschließen. Spezifikationen, die bisher gültig waren, können nun abgelehnt werden:

- **Fahrzeugkategorien** sind nun nur noch an Landfahrzeugen, Anhängern und Wechselladern erlaubt. Bei Wasserfahrzeugen ist ausschließlich das Amphibienfahrzeug zulässig, bei Luftfahrzeugen sind Fahrzeugkategorien komplett ausgeschlossen.

- **Verwaltungsstufen** können nur noch an Formationen, Personen, Stellen (Kreis) und Gebäuden angebracht werden – nicht mehr an Fahrzeugen, Gefahren, Maßnahmen, Ereignissen und weiteren Körpern ohne Verwaltungsebene.

- **Zustandshinweise** „?" (ungewiss) und „!" (dringend) schließen sich gegenseitig aus und können nicht mehr kombiniert werden.

- **Der Giebel** (erhöhte Dachform) ist nur noch an Stellen, Formationen, Gebäuden, Containern, Landfahrzeugen, Anhängern und Wechselladern erlaubt – nicht mehr an Personen, Luft- und Wasserfahrzeugen, Gebieten, Maßnahmen, Gefahren, Punkten, Ereignissen, Spontanhelfern und Hochkantrechtecken.

Die Validierungsfunktion `validateSpec` gibt bei Verstößen gegen diese Regeln entsprechende Fehlermeldungen zurück.

## Katalog

**Neue Orte mit eigener Kennung**: Orte werden nun analog zu Leitstellen als eigenständige Körperformen im Katalog geführt. Neben der vermessenen Leitstelle (D.2.5) sind jetzt vier abgeleitete Leitungen verfügbar:

- Einsatzleitung (EL)
- Technische Einsatzleitung (TEL)
- Einsatzabschnittsleitung (EAL)
- Unterabschnittsleitung (UEAL)

Leitungen sind keine Funktionen an Stellen mehr, sondern eigenständige Orte mit Katalogkennung. Die abgeleiteten Leitungen werden mit entsprechenden Ableitungshinweisen im Drawing dokumentiert.

## Kommunikationsskizzen

Neu: Bausteine für Kommunikationsskizzen nach J.5 (außerhalb des BBK-Katalogs) wurden hinzugefügt. Diese stehen im Namensraum `sketch.*` und umfassen:

- **Bedingungszeichen** – wächst automatisch mit dem Text
- **Sammelschiene** – für die Darstellung von Verteilerknoten
- **Verbindungslinie** – mit Funk-Zickzack-Darstellung auf freier Linie, optional mit „geplant"-Kennzeichnung (Strichmuster + Wort)
- **Bereich** – mit Strich-Punkt-Umrandung
- **Verbindungsarten** – Melder, Satellit und sonstige Verbindungen (ohne Inhalt)

Alle Maße werden als Vorschläge in `SKETCH_BLOCKS` bereitgestellt.

**Verbesserungen:**
- Geplante Linien bleiben auch bei sehr kurzen Strecken (z.B. ein Rasterschritt) korrekt gestrichelt dargestellt
- Strichmuster beginnen und enden sauber mit einem Strich, ohne Splitter
- Text neben schrägen Linien wird ohne Überdeckung positioniert
- Funkmarken-Grund reicht nun bis zu den Zickzack-Enden
- Eingabewerte werden auf endliche Zahlen geprüft, unbekannte Zeichen werden mit einem Geviert gemessen

## Release Notes 4.2.0

### Core-Paket

**Verbessertes Label-Rendering bei verkleinertem Körper**

Labels im Körper (wie „I", „II", „III") skalieren nun automatisch mit, wenn Giebelform oder Kopfzone den Körper verkleinern. Die Versalhöhe fällt dabei nicht unter 2,12 mm. Dies verbessert die Lesbarkeit bei abgeleiteten Zusammenstellungen erheblich – über 5.000 Symbole, die zuvor als „label-too-wide" markiert waren, werden nun korrekt gezeichnet.

**Größere Labels in der Körpermitte**

Labels in der Körpermitte können nun in einer größeren Schriftgröße (7,3 mm Versalhöhe) dargestellt werden – analog zu Ortszeichen wie Leitstellen. Die Platzierungsprüfung berücksichtigt die neue Größe automatisch.

**Korrektur: Kontrast-Tokens nicht mehr als technische Füllung**

Die Tokens `funktionslauf-kontrast` und `koerperlauf-kontrast` werden nicht mehr fälschlicherweise als technische Körperfüllung angeboten. Diese sind ausschließlich für Schriftfarben vorgesehen.

### Website

**Körpervarianten mit sprechenden Bezeichnungen**

Die Auswahl der Körpervariante zeigt nun verständliche Bezeichnungen wie „ortsgebunden (Giebel)" statt technischer Kennungen. Dies gilt für alle Auswahlfelder und Zeichenseiten.

**Größenwahl für mittiges Label**

Im Baukasten kann die Größe des mittigen Labels nun explizit gewählt werden: „Normal" oder „Groß" (7,3 mm). Die Option ist nur aktiv, wenn ein mittiger Text gesetzt ist.

**Reduzierte UI-Redundanz**

Der Hinweis „abgeleitet" erscheint in Auswahllisten nur noch als Tooltip, nicht mehr als Text. Die gesammelte Information bleibt unter der Vorschau und auf den Kacheln erhalten. Dies macht Listen deutlich übersichtlicher – zuvor trugen 136 Einträge diesen Zusatz.

## Breaking Changes

Keine Breaking Changes in diesem Release.

## Core-Paket

- **Zeichenschrift jetzt direkt verfügbar**: Die Einsatzzeichen-Schrift kann nun direkt über `@einsatzzeichen/core/fonts/*` importiert werden. Das Paket enthält vier optimierte WOFF2-Dateien (Regular, Medium, Bold und Medium Italic) sowie eine `text.css` mit allen `@font-face`-Deklarationen. Bisher mussten die Schriftdateien manuell aus dem Prüfpaket kopiert werden – dieser Schritt entfällt nun komplett.

## Dokumentation

- Die Nachprüfliste wurde auf den Stand von Version 4.0.0 aktualisiert. Die Suche nach Zeichen aus dem Jahr 2025 funktioniert nun korrekt und findet auch die Einträge C.1.4, C.1.7 und C.1.8.

## Technisches

- Der Build verwendet nun TypeScript 7.0.2 als Compiler. Für die Parser-API wird parallel `@typescript/typescript6` eingesetzt, da TypeScript 7 keine synchrone JavaScript-API mehr bereitstellt.

## ⚠️ Breaking Changes

Version 4.0.0 erweitert die Zeichenfähigkeit radikal: Der Motor zeichnet jetzt **jede Kombination**, die die Systematik zulässt. Fehlende Vermessungen werden aus verwandten Zeichen abgeleitet und gekennzeichnet – statt wie bisher abgelehnt.

**API-Änderungen:**
- **30 Validierungsregeln entfallen** (u.a. `circle-12-requires-hilfsorganisation`, `administrative-level-not-measured`, `capabilities-pictogram-overflows-body`, alle `*-requires-measured-body`-Regeln)
- **Neue Systematikregeln:** `above-left-label-head-conflict`, `below-body-zone-conflict`
- **`Drawing.derivations`**: Kombinationen, die bisher mit `NotMeasuredError` abgelehnt wurden, werden jetzt gezeichnet und tragen Ableitungsnotizen
- **`bodyMark()`** wirft für unvermessene Paare keine `NotMeasuredError` mehr
- `CapabilityInsetDecision.rule` ist optional; `CapabilityInsetPolicy` kennt `measured-rendition-else-unscaled-if-fits-else-fitted`
- `WeatherVerdict` kennt kein `not-measured` mehr (neu: `form: 'pair'`, `basis: 'constructed'`)

**Katalog:** Von 684 auf **20.345 zeichenbare Einfeldkombinationen** gewachsen (Faktor 30). Alle 280 vermessenen Rezepte bleiben bytegleich.

---

## Katalog & Rendering-Motor

### Generatives Zeichnen mit Ableitungslogik

Der Motor leitet fehlende Vermessungen systematisch aus verwandten Zeichen ab:

- **Kreiskörper (12-mm-Kreis)**: Jede Organisation füllbar, mittiger Text auf Kreismitte, Ecklabel innerhalb der Kreisfläche
- **Ortsfeste Leitstelle D.2.5** als `circle-12/raised-gable` baubar: neue Körpermarke `circle-solid-cap-4mm` (schwarzes Kreissegment)
- **Beschriftungszonen** an allen Körperformen außer Kreisen: Lagen aus Formation/Festflügel/Personraute übertragen, automatisches Ausweichen bei Platzkonflikten
- **Körpervarianten** (Fußband, Giebel, Räder, Kettenfahrwerk) an 49 Paaren: 14 vermessen, 35 abgeleitet
- **Weiße Innenkontur** an jedem flächigen Körper automatisch konstruiert
- **Funktionsrollen** in jeder Organisationsfarbe, mit jedem Kopf, an Varianten und mit Piktogrammen
- **Verwaltungsstufen, Verbände, Kopfmarken** an jedem Grundzeichen über ausreichender Kopfzone
- **Zustände und Tendenz** an jedem Träger: vollständige Komposition wird in Zustandsfassung abgebildet
- **Fahrwerk** an Wasser- und Luftfahrzeugen übertragen, Amphibienfahrzeug konstruiert
- **Fähigkeiten und Körpermarken**: gleichmäßige Einpassung in Körperfläche, mehrere Boxfähigkeiten nebeneinander
- **Freistehende Zeichen** (Grenze 2.20): Stärken aus Kopfzone übertragen, Pfeilanbindung an jeder Kante/Hülle, Wetterpaare konstruiert
- **Ereigniskörper** (offener Polyzug): Organisation färbt Strich statt Fläche, automatischer Kontrastvertrag

### Platzprüfung und Geometrie

- **Zensus über Feldpaare** (65.118 von 118.144 geprüft): Platzprüfung jeder abgeleiteten Zeichnung verhindert Fehlzeichnungen aus Mehrfach-Ableitungen
- Ecklabels am Fußband korrekt 5 mm über Bandkante platziert
- Kopfzone steht über Zusatzgeometrie (Giebel) statt darin
- Giebel und Label oben links schließen sich aus
- Trägerlauf bei Variantenkörpern hält Randabstand der Vorlage
- Luftrumpf-Hub in Labelprüfung berücksichtigt
- Körperläufe auf Gelb jetzt schwarz (wie in allen Referenzen)
- Funktionsrollen-Piktogramme weichen Körpermarken aus

---

## Website & Baukasten

### Erweiterte Beschriftung

**Neue Freitextfelder** für alle Beschriftungszonen:
- Mitte, oben/unten links, unten mittig, unten rechts
- Über dem Zeichen links, unter dem Zeichen rechts, darunter links/rechts
- Automatische Lagenerkennung, Vorschau meldet zu lange Texte

### Abgeleitete Werte

- Abgeleitete Parameter tragen Kennzeichnung „abgeleitet"
- Hinweis unter der Vorschau listet abgeleitete Teile
- Tendenz wählbar und zeichenbar
- Dokumentation in einfacher Sprache aktualisiert

---

## Abhängigkeiten

- React/React-DOM 19.3.0 + @types 19.3.0
- TypeScript 6.0.3 (TS 7 nicht mehr unterstützt wegen fehlender JS-Compiler-API)
- Vitest 5.0.3, Vite 8.3.2, Playwright 1.63.0
- Astro 7.3.5, @astrojs/starlight 0.42.5
- MapLibre GL 6.11.2, @types/node 26.6.3

---

## Dokumentation

Entscheidungsnotiz **„Ableiten statt Messsperre"** mit Umsetzung je Dimension dokumentiert (Kreiskörper, Körpermarken, Beschriftungszonen, Zustände, Körpervarianten, Funktionsrollen, Kopfzone, Fahrwerk, Freistehende Zeichen).

**Schriftentscheidung LFH-790:** IBM Plex als „Einsatzzeichen Sans" gewählt (Option C1) mit Prüfmessung dokumentiert.

## ⚠️ Breaking Changes

### Körperfassungen haben Vorrang vor Boxfassungen

**Betrifft:** `@einsatzzeichen/core`, `@einsatzzeichen/react`, `@einsatzzeichen/web-component`, `@einsatzzeichen/maplibre`

Die Boxfassung `capabilities` wird jetzt dort abgelehnt, wo für das Paar aus Fähigkeit und Körperform eine vermessene Körperfassung existiert. Dies betrifft insbesondere:

- **Brandbekämpfung** (`fire-fighting`) an Formationen
- **Vorläufige Unterkunft/Ruhe** (`temporary-accommodation-resting`) an Formationen  
- **Technische Hilfeleistung** (`technical-assistance`) an Formationen

**Grund:** Die Referenz zeigt 65 von 67 Paarungen nirgends, daher bleibt dort die Boxfassung zulässig. Wo jedoch eine Fassung vermessen ist, gilt ausschließlich diese.

**Migration:** Nutzen Sie `bodyMarks` statt `capabilities` für die betroffenen Fähigkeiten. Die Validierung gibt jetzt die neue Kennung `capabilities-pictogram-has-measured-rendition` zurück, wenn eine vermessene Fassung verfügbar ist.

**Beispiel:** Ein Rüstzug mit technischer Hilfeleistung muss jetzt als `bodyMarks` mit der Körperfassung `technical-assistance × formation` (0,90 × 1,25, reduced) spezifiziert werden – 77 Fassungen stehen zur Verfügung.

## Katalog & Validierung

- Neue Validierungsregel `capabilities-pictogram-has-measured-rendition` prüft dynamisch, ob eine vermessene Körperfassung vorliegt und erzwingt deren Verwendung
- Die bestehende Überstandsregel `capabilities-pictogram-overflows-body` wurde für vermessene Paare präzisiert – drei Meldungen neu formuliert
- Insgesamt 79 Validierungsregeln aktiv (vorher 77), 280 Rezepte verfügbar
- Schema erweitert um neue Politik `measured-rendition-else-unscaled-if-fits` und optionales Feld `measuredRule` in `CapabilityInsetDecision`

## Website & Baukasten

- Der interaktive Baukasten sperrt betroffene Fähigkeiten (Brandbekämpfung, vorläufige Unterkunft, technische Hilfeleistung) unter "Fähigkeiten" an Formationen
- Nutzer werden zur Verwendung von `bodyMarks` geleitet

## Dokumentation

- Entscheidungsdokumentation LFH-787 ergänzt mit Inventur aller 69 Fähigkeits-Körperform-Paare
- Kombinationsbeleg H.3 und Referenzzählungen präzisiert
- Regeltexte vollständig in `core` konsolidiert

## Breaking Changes

Die Datenstruktur für Zeichen wurde erweitert: Die Union-Typen `RuleDimension` und `RuleField` sind nun breiter und umfassen auch die neuen freistehenden Zeichen. `LINE_GEOMETRY` hat eine neue Querschnittsform erhalten. Bestehender Code, der diese Typen direkt verwendet, muss möglicherweise angepasst werden.

## Neue Zeichenarten

**Freistehende Zeichen** sind nun als eigene Kategorie neben den regulären Symbolen verfügbar:
- **Bewegungspfeile** (5.2) – alle sechs Pfeilformen inklusive doppelschäftiger Varianten
- **Linien und Grenzen** (2.14–2.20) – als Striche mit wiederholten Marken
- **Wetter** (5.8.7) – Wolken mit Niederschlägen (Schnee, Regen, Hagel, Gewitter) in verschiedenen Intensitätsstufen
- **Tierzustand** (5.8.6) – eigenständige Zustandsmarkierungen

Die neuen Spec-Arten (`MovementSpec`, `LineSpec`, `WeatherSpec`, `AnimalStateSpec`) werden über eigene Funktionen gezeichnet und über `AnySpec` typsicher verarbeitet.

## Katalog

**Verband** – Verbandskennzeichnungen (I, II) können nun über das neue `unitGrouping`-Feld an Symbolen angebracht werden. Die Darstellung erfolgt als Vertikalbalken in der Kopfzone (1,5 × 4 mm).

**Zustände und Tendenz** – Drei neue Felder für Symbole:
- `states` – Liste von Zuständen wie „Vermisst", „Verletzt", „Kontaminiert" mit visuellen Hinweisen an Personen und Gefahren
- `tendency` – Einzelfeld für Richtungstendenzen
- Hinweis „?" neben verkleinerter Person bei unklaren Zuständen (gemäß Beispiele 5.8.1)

**Sonderformen** – Körperformen 3.6–3.9 sind nun vollständig vermessen und können verwendet werden (Drohne und Giebel bleiben Marken, keine Körperformen).

## Regelwerk

**24 neue Prüfregeln** stellen die korrekte Verwendung sicher:
- Verbandskennzeichnungen und deren Kompatibilität mit Körperformen
- Zustandsmarkierungen und deren erlaubte Träger
- Freistehende Zeichen (Linienstärken, Wetterkombinationen, Tierzustände)
- Grenzwerte für Listen (Zustände, Wetterwerte)

Insgesamt sind nun **88 Prüfregeln** aktiv (vorher 76). Alle Regeln liefern verständliche Fehlermeldungen mit Erklärungen.

## API

**Zugängliche Einstiegsfunktion** – `drawSymbol(spec, options?)` zeichnet ein Zeichen direkt aus einer Beschreibung, ohne dass das Prüfpaket `@einsatzzeichen/conformance` geladen werden muss. Die Funktion nutzt `DEFAULT_PORTS` mit allen Standard-Bausteinen aus `@einsatzzeichen/core`.

**Kanonische Serialisierung** – Neue Codec-Funktionen für standardisiertes Speichern und Laden:
- `serializeSpec()` / `parseSpec()` – JSON-Format mit Versionshülle
- `encodeSpecParam()` / `decodeSpecParam()` – kompakte URL-Form für Links
- `serializeAnySpec()` / `parseAnySpec()` – einheitliche Verarbeitung aller Zeichenarten
- Strikte Validierung mit aussagekräftigen Fehlermeldungen bei ungültigen Feldern

**Vokabular-API** – `vocabulary(spec, field)` prüft für jedes Feld, welche Werte zum aktuellen Zeichen passen, welche durch Regeln gesperrt sind (mit Begründung) und welche noch nicht vermessen wurden. `checkSpec(spec)` liefert die vollständige Prüfung einer Beschreibung mit verständlichen Ablehnungsgründen.

**Herkunftsinformationen** – `symbolProvenance(spec)` gibt Auskunft, ob ein Zeichen originalgetreu (`verbatim`) oder abgeleitet (`derived`) ist, inklusive Verweis auf die Referenzdatei. Die Funktion kommt ohne das Prüfpaket aus, die Herkunftstabelle ist im Produkt enthalten.

**Erklärbare Regeln** – `explainIssue()` und `explainRejection()` liefern zu jedem Validierungsfehler einen kuratierten Titel, eine Erklärung und das betroffene Feld. Alle 88 Regeltexte sind in `@einsatzzeichen/core` enthalten.

## Website

Der **Baukasten** unterstützt die neuen Felder:
- Verband-Auswahl nach der Stärke
- Neue Gruppe „Zustand und Tendenz" mit Listenfeld und Einzelauswahl
- Felder zeigen Hinweis „Noch nicht vermessen", wenn keine Geometrie vorliegt
- Ungültige Links werden mit verständlichen Meldungen abgefangen statt stillschweigend ignoriert

## CLI

Neuer Befehl `pnpm cli provenance:table` erzeugt die Herkunftstabelle aus dem Körpervergleich.

## Paketgröße

Die Paketgröße von `@einsatzzeichen/core` ist gestiegen, da nun Produktinhalte enthalten sind:
- Regeltexte (88 Erklärungen)
- Herkunftstabelle
- Vokabular und Codec
- Vermessene Geometrie für alle neuen Zeichen

**Neue Obergrenzen:** 650 KB gepackt, 6,95 MB entpackt (vorher: 550 KB / 6,2 MB)

## ⚠️ Breaking Changes

### Organisation `bundespolizei` entfällt

Die Bundespolizei wird gemäß BBK-Heft 2025 (Tafel 2.5) nicht mehr als eigene Organisation geführt, sondern der Polizei zugeordnet. Die Zeichen D.4.4 und N.1.3 werden nun in Polizei-Grün (#14a01e) statt Hellgrün (#64dc32) gerendert. „BuPol" bleibt als Beschriftung verwendbar.

**Migration:** Verwenden Sie `polizei` statt `bundespolizei` als Organisationswert.

**Betroffene Pakete:**
- `@einsatzzeichen/schema`: `OrganizationId` und `ORGANIZATION_IDS` enthalten nur noch 8 statt 9 Werte
- `@einsatzzeichen/core`: Baustein `color.bundespolizei` entfernt; `ORGANIZATION_COLORS`, `ORGANIZATION_LABELS` und `ORGANIZATION_BODY_DASHES` entsprechend angepasst
- `@einsatzzeichen/conformance`: Element `organization.bundespolizei` entfernt

## Katalog

### Arimo Medium als neue Standard-Schriftstärke

Der gesamte Katalogtext wird nun in Arimo Medium (Schriftstärke 500) gesetzt, um die Referenzdarstellung präziser zu treffen. Die Strichstärke der Referenz liegt zwischen Arimo Regular und Bold; Arimo Medium weicht nur 3% ab.

- Schema unterstützt nun `fontWeight: 400 | 500 | 700` (Standard bleibt 400)
- Katalogtext verwendet automatisch Medium (500)
- Sieben Textläufe in Anhang J wachsen auf Referenzhöhe zurück
- Geringfügige Anpassungen bei Strömungsrettung (I.1.17/18, I.2.6)

### Kursivschrift für Zusatzinformationen

Zeichen D.1.1 („Bezeichnung") wird nun korrekt kursiv gesetzt, wie in der Referenz dargestellt.

- Schema unterstützt `fontStyle: 'italic'` (nur mit Schriftstärke 500)
- Neue statische Schriftdatei Arimo Medium Italic integriert

### Größenanpassung DMO-Symbol

Die Box des großen „DMO" in J.1.5/J.1.7 wurde auf 23,8 mm Breite vergrößert (vorher 23,5 mm), um wie „TMO" in J.1.6 die Referenzversalhöhe 10,6 mm zu erreichen.

## Rendering

### Verbesserte Sicherheit gegen Injection

Die SVG-Erzeugung wurde gehärtet:

- `idPrefix` wird vor der Verwendung validiert und maskiert – ungültige Zeichen (Leerzeichen, Anführungszeichen, `<`, `>`, `&`) werden abgewiesen
- Aufzählungswerte wie `text-anchor`, `stroke-linejoin`, `fill-rule` und `font-weight` werden nur noch als vordefinierte Literale ausgegeben
- Ungültige Laufzeitwerte führen nicht mehr zu beliebigen Attributen im Markup

## CLI

### Neuer Befehl `reference-diff`

Mit `pnpm cli reference-diff --reference-root <dir>` können Zeichen pixelgenau mit der offiziellen Referenz verglichen werden:

- Rastert Referenz und eigene Darstellung identisch
- Meldet Abweichungen pro Zeile (Bild- und Strichfläche)
- Optional: Kontaktbögen zur visuellen Prüfung (Referenz | eigene | Überlagerung)
- Deterministische Ausgabe unter `out/`

## Conformance

### Gemeinsame Zeichnungsfunktion

Die Funktion `drawingForManifestEntry` ist nun zentral in `@einsatzzeichen/conformance` verfügbar und wird sowohl vom Review-Server als auch vom CLI-Befehl `reference-diff` genutzt.

## Website

### Dokumentation aktualisiert

Das `@einsatzzeichen/conformance`-Paket wird nun korrekt als veröffentlichtes npm-Paket dokumentiert (nicht mehr als privat).

## Release Notes – Version 1.12.0

## Conformance & Symbolkatalog

**Kapitel-4-Piktogramme in Anhang C**: Der Conformance-Katalog wurde um 37 neue Fixtures erweitert, die Piktogramme aus Kapitel 4 der Leitfaden-Feuerwehrfahrzeuge in den Anhang-C-Darstellungen C.1.7, C.1.8 und 35 C.2-Varianten vermessen. Alle Piktogramme sind als eigenständige geometrische Körperfassungen konstruiert und präzise an den Referenzdarstellungen ausgerichtet.

**Alternative Körperfassungen**: Die `SymbolSpec` unterstützt jetzt `bodyMarkRenditions` – alternative geometrische Fassungen desselben Paars aus Marke und Körper. Insgesamt stehen nun 76 verschiedene Capability-Inset-Formen zur Verfügung (Wachstum um 24 neue Fassungen).

**Verbesserte Laufdarstellung**: Neue vermessene Anker für Läufe am Landfahrzeug sowie eine technische Körpermarke `track-chevron-top` für spezielle C.2-Darstellungen. Der neue Drucktoken `koerperlauf-kontrast` sorgt für optimale Kontraste bei Läufen auf Feuerwehrrot – themenabhängig schwarz oder weiß gerendert.

**Geometrische Präzision**: Die Lücke zwischen `reduced`- und `reshaped`-Fassungen wurde auf 0,30–0,37 mm reduziert. Körperfassungen zeichnen konsistent mit 0,5 mm Strichstärke.

## Rendering

**Mindeststrichbreite für kleine Symbolgrößen** – Zeichen mit dünnen Strichen (0,5 mm laut Referenz) werden bei 16 oder 24 Pixel Ausgabegröße nun besser lesbar dargestellt. Eine neue Option `minStrokeWidthPx` hebt zu feine Linien beim Rastern auf eine konfigurierbare Pixelstärke an.

- In `@einsatzzeichen/core` (`renderSvg`, `renderCanvas`), `@einsatzzeichen/react` und `@einsatzzeichen/web-component` (neues Attribut `min-stroke-width`) standardmäßig deaktiviert – ohne Angabe bytegleiche Ausgabe wie bisher
- In `@einsatzzeichen/maplibre` standardmäßig aktiv mit 1 Gerätepixel; mit `null` abschaltbar
- Empfohlener Wert: 1 px (validiert an allen 525 Renderfällen)

## Dokumentation

**Schriftauswahl und Vermessung** – Entscheidungsvorlage zur Ersatzschrift: Vermessung von 132 Textläufen der Referenz zeigt, dass Arimo 400 eine gute Näherung ist. Eine statische Stufe 500 könnte Normal- und Fettschnitt ersetzen; Kursivschnitt als separater Schritt vorgeschlagen.

**Nachprüfung Symbolkatalog** – Dokumentation der 93 am 19. September beanstandeten Darstellungen mit Befunden, Korrekturen und Pixelabweichungen nach aktueller Messung.

**Fachfrage Bundespolizei** – Belege zur Füllung #64dc32 (Hellgrün der Bundespolizei) dokumentiert; Lesarten und offene Frage zur korrekten Darstellung festgehalten.

## Katalog & Grammatik

**Kapitel-4-Piktogramme im Innenfeld präzise vermessen**  
Alle Kapitel-4-Piktogramme (Fähigkeiten) wurden für jede Körperform individuell vermessen und werden nun korrekt im Körper platziert. Die Vermessung umfasst 52 Fassungen an 14 Körperformen mit drei verschiedenen Behandlungsarten: randbündiges Umformen (24), gleichmäßiges Verkleinern (23) und freies Umformen (5). Die Strichstärke bleibt dabei konstant bei 0,5 mm.

**Boxfähigkeit nur noch für passende Piktogramme**  
Die Validierung prüft nun, ob Piktogramme mit Boxfähigkeit tatsächlich innerhalb der Körperform bleiben. Piktogramme, die über den Körper hinausragen würden, werden nicht mehr als boxfähig zugelassen. Diese Regelung gilt bis zur vollständigen Vermessung aller Kombinationen aus Fähigkeit und Körperform.

## Technische Verbesserungen

**Neue Datenstrukturen für Piktogramm-Vermessung**  
Die Grammatik wurde um `CapabilityInsetForm` und `CapabilityInsetRule` erweitert, die das präzise Einsetzen von Piktogrammen in Körperformen beschreiben. Die neue Funktion `measureCapabilityInset()` ermöglicht die Nachvollziehbarkeit der Vermessungen.

**Zonenmodell um Innenfeld-Regeln erweitert**  
Das Zonenmodell kennt nun die Regel `capability-inset` für die Zone `inner-field`, die das Verhalten von Piktogrammen im Innenfeld steuert.

## Abhängigkeiten

- `happy-dom` aktualisiert auf 20.14.5
- `tsx` aktualisiert auf 4.23.15
- `@astrojs/react` aktualisiert auf 7.0.0

## Release-Prozess

- **Verbesserte Paket-Veröffentlichung**: Das Release-System erkennt jetzt neue npm-Pakete vor der Veröffentlichung und verhindert dadurch unvollständige Releases. Bisher konnten Situationen auftreten, in denen nur ein Teil der Pakete (core, schema) publiziert wurde, während andere Pakete (react, cli, qgis, maplibre, web-component) auf älteren Versionen hängen blieben. Mit dieser Änderung werden alle Pakete konsistent auf die gleiche Version aktualisiert.

## ⚠️ Breaking Changes

Keine Breaking Changes in dieser Version.

## Katalog

**Mehrfachfähigkeiten als Überlagerungsregel**  
Das Symbolsystem unterstützt nun die korrekte Darstellung von Einheiten mit mehreren Fähigkeiten. Die Fähigkeitsmarken werden nach einer neuen Überlagerungsregel positioniert: Jede Marke behält ihre Position und Größe aus der Einzelfassung bei und wird randbündig auf der Körperfläche platziert. Dies gilt für 15 Fixtures mit zwei oder drei Fähigkeiten über sieben verschiedene Körperfassungen hinweg. Vier Sonderfälle (F.1.12#alt, F.1.13, F.1.22, F.2.5#alt) bleiben als benannte Ausnahmen bestehen.

**Sonderformen 3.6–3.9 im Zonenmodell**  
Die speziellen Symbolformen (Drohne, Hubschrauber, Flugzeug, Wasserfahrzeug) sind nun vollständig im Zonenmodell abgebildet. Für jede Sonderform sind alle 16 Zonen definiert, wodurch die geometrische Struktur dieser Zeichen systematisch erfasst ist.

## Kern-API

**Neue Typaliase für Grammatik-Befunde**  
`GrammarFinding` ist nun der gemeinsame Typ für alle Regelprüfungen im System. `StateGroupFinding` wurde als Alias eingeführt, um die Konsistenz mit bestehenden Zustandsgruppen-Prüfungen zu gewährleisten.

## Core-Bibliothek

**Neue Bausteinart: Parametrisierte Linien und Pfeile**

Mit diesem Release erweitert Einsatzzeichen das Symbolsystem um die erste Bausteinart ohne feste Ausdehnung. Pfeile (5.2) und Grenzen (2.14–2.20) werden nun als parametrisierte Bausteine unterstützt:

- **Bewegungspfeile (5.2.1, 5.2.3, 5.2.4)**: Zeichnung von Richtungspfeilen mit konfigurierbarem Verlauf. Der Pfeilkopf, Strichstärken und Beschriftungen (TEL/EA/UEA) entsprechen den vermessenen Werten aus dem Kennzahlenartefakt
- **Grenzlinien (2.17–2.20)**: Darstellung von Grenzmarkierungen mit charakteristischen Zug-Marken, ebenfalls parametrisch über Stützpunkte oder Richtung und Länge definierbar
- Neue Zone `movement-anchor` für die Anbindung von Bewegungselementen an Körpersymbole
- Rendering erfolgt präzise: Die Zeichnung trifft die Referenzhülle auf drei Nachkommastellen

Die neuen Bausteinarten `movementDrawing` und `lineDrawing` ermöglichen erstmals die Konstruktion von Symbolelementen aus Verläufen statt aus festen Konturen. Das Symbolregister wurde um 13 Einträge in den Kategorien `arrow` und `line` erweitert.

**Hinweis**: Einige Symbole (5.2.2, 5.2.5, 5.2.6 sowie Flächengrenzen 2.14–2.16) sind noch nicht vermessen und werden künftig ergänzt.

## Katalog

- **Kapitel 5.8 „Zustände der Lage" vollständig implementiert**: Alle neun Zustandsgruppen (5.8.1 bis 5.8.9) sind nun als semantische Bausteine verfügbar. Jede Gruppe definiert Form, Zone, Träger und Grenze für die jeweiligen Zeichen – beispielsweise wird bei Schneefall (5.8.7) die Wolke als Träger verwendet, während Nebel (5.8.6) und Starkregen (5.8.8) ihre eigenen Trägerformen mitbringen.

- Die sieben Beispielzeichen aus dem Katalog sind vollständig spezifiziert und als Referenzdaten hinterlegt. Die Zuordnung basiert auf den Kopfkommentaren der technischen Zeichnungen und den Kennzahlenartefakten.

- Vier neue Validierungsregeln für Zustandszeichen wurden vorbereitet und stehen zur Aktivierung bereit, sobald die Spezifikationsfelder vollständig implementiert sind.

## Konformität

- Neue Testfixtures für alle Zustandszeichen (Kapitel 5.8) wurden hinzugefügt und gegen das Referenzinventar sowie gespeicherte Fingerprints abgesichert.

## Katalog

- **Landfahrzeuge**: Die obere Grundlinie für einzeilige Beschriftungen an der Radpaar-Fassung (`plain-wheel-pair`) wurde als eigenständige Ausnahme definiert und liegt jetzt explizit bei 6,75 mm. Dies betrifft Zeichen F.2.1 bis F.2.5, bei denen die Fassung nicht die Standard-Grundlinie des allgemeinen Landfahrzeug-Profils übernimmt. Die zweizeilige Beschriftung (z.B. F.2.8) verwendet weiterhin 5,79 mm als erste Zeilenposition.

## Abhängigkeiten

- Vite auf Version 8.3.0 aktualisiert
- @vitejs/plugin-react auf Version 6.1.1 aktualisiert
- @types/node auf Version 26.6.1 aktualisiert
- Playwright auf Version 1.62.1 aktualisiert

## 🚨 Breaking Changes

**@einsatzzeichen/catalog wurde in @einsatzzeichen/conformance umbenannt**

Das bisherige Paket `@einsatzzeichen/catalog` heißt ab sofort `@einsatzzeichen/conformance` und ist nun ausschließlich als Prüfpaket gedacht. Die gesamte Geometrie (Grundzeichen, Marken, Piktogramme, Beschriftung, Themes, Textmetriken) wird jetzt aus `@einsatzzeichen/core` importiert.

**Migration:**
- Ersetzen Sie `@einsatzzeichen/catalog` durch `@einsatzzeichen/conformance` in Ihren Abhängigkeiten
- Importieren Sie Geometrie und Rendering-Komponenten aus `@einsatzzeichen/core` statt aus dem Catalog
- Das Conformance-Paket wird nur noch für Validierung, Rezeptauflösung und Domain-Reviews benötigt

## Paketarchitektur

**Klare Trennung zwischen Produktpaket und Prüfpaket**

Die Paketarchitektur wurde grundlegend neu strukturiert:

- **@einsatzzeichen/core** ist das Hauptprodukt und enthält alle Bausteine für die Verwendung des Symbolsystems: Grundzeichen, Körpermarken, Fahrwerk, Kopfmarken, Piktogramme, Beschriftung, Render-Themes und Textmetriken
- **@einsatzzeichen/conformance** (ehemals catalog) ist das Prüfpaket mit Rezepten, Coverage-Manifesten, Domain-Reviews, Fingerprints, Referenzinventar und Schriftdateien
- Core bleibt vollständig frei von Node.js-Abhängigkeiten und läuft im Browser ohne das Conformance-Paket

**Repository-weite Abhängigkeitsrichtung**

Die erlaubten Paketabhängigkeiten sind nun strikt definiert: CLI → Conformance → Core → Schema. Ein automatischer Gate prüft bei jedem Build die Einhaltung dieser Architektur.

## Core-Paket

**Größen-Monitoring für Publish-Artefakte**

Ein automatischer Gate überwacht die Größe des veröffentlichten Core-Pakets (gepackt max. 500 KB, entpackt max. 6,5 MB) und prüft den Paketinhalt gegen eine Positivliste.

**Browser-Kompatibilität ohne Prüfpaket**

Neue Smoke-Tests stellen sicher, dass der öffentliche Core-Export keine Node.js-Builtins oder Conformance-Abhängigkeiten enthält und vollständig im Browser lauffähig ist.

## CLI

**Befehle nach Funktion gruppiert**

Die CLI-Befehle sind jetzt klar in zwei Kategorien gegliedert: Prüfbefehle nutzen das Conformance-Paket, Export-Befehle arbeiten ausschließlich mit Core. Die Hilfeausgabe spiegelt diese Aufteilung wider.

## Website

**Website-Inseln ohne Conformance-Abhängigkeit**

Alle interaktiven Website-Komponenten beziehen Geometrie und Rendering-Logik jetzt direkt aus dem öffentlichen Core-Index, nicht mehr über Subpfade oder das Conformance-Paket.

## Dokumentation

Die gesamte Dokumentation (README, Paketseiten, Vision, Quickstart) wurde aktualisiert und beschreibt Core als Hauptprodukt und Conformance als optionales Prüfpaket. Die Paketseite für Conformance ist unter einer neuen URL erreichbar; die alte Adresse leitet automatisch weiter.

## Release Notes 1.5.0

### Bausteinregister

Das neue **Bausteinregister** dokumentiert systematisch alle 283 grafischen Bausteine des taktischen Zeichensystems über zwölf Kategorien (Körper, Funktionen, Einheiten, Fahrzeuge, Ausstattung, Zusätze, Führungsebenen, Verwaltungsstufen, Verbände, Trupps, Spezialformen und Organisationen). Jeder Eintrag verweist auf seinen Fundort im Katalog, wodurch die Herkunft und Verwendung jedes Symbols nachvollziehbar wird.

Das Register macht transparent, welche Kombinationen von Bausteinen aneinander gebunden sind (z.B. Verwaltungsstufe an Funktionsfassung, Radpaarmarke an eingesenkten Rumpf) und dokumentiert sieben Bausteine ohne eigene Zeichnung (drei Verwaltungsstufen, das Amphibienfahrzeug und die Verbände I–III).

### Herkunft und Regelabdeckung

**Herkunftsverfolgung**: Jede Symbol-Kombination erhält nun eine klare Herkunftsangabe – entweder `verbatim` (direkt aus einer der 242 Mustervorlagen) oder `derived` (neu kombiniert). Die 242 Rezepte des Katalogs bilden jeweils eindeutige Schlüssel, 241 davon gelten als verbatim-belegt.

**Regelabdeckung**: Die Implementierung deckt nun 74 von 78 semantischen Regeln durch Tests ab. Die vier verbleibenden Lücken sind dokumentiert und werden in zukünftigen Versionen geschlossen.

### Qualitätssicherung

Neue automatische Prüfungen (Gates) stellen sicher, dass:
- Alle Sonderwerte in den Fixtures dokumentiert sind (50 Sonderwerte über 37 Fixtures in acht Feldern)
- Keine veralteten Einträge existieren
- Das Bausteinregister mit den Katalog-Resolvern synchron bleibt
- Die 49 Einträge mit Zeichnung aber ohne Herkunftsaussage gezählt bleiben, damit diese Lücke nicht unbemerkt wächst

## Version 1.4.0

### Zonenmodell und Komposition

Die mathematischen Grundlagen der Symbolkomposition wurden als strukturierte Daten dokumentiert und erweitert:

- **Zonenmodell als Datenstruktur**: Alle 16 Zonen je Körperform (insgesamt 19 Körperformen und 13 Variantenzweige) sind nun als explizite Datenstruktur verfügbar. Jedes Maß ist mit seiner Herkunft dokumentiert und an die Quelldaten gebunden.

- **Fußzonenabstand präzisiert**: Der Abstand zwischen Körper und Fußzone wird nun separat von der Kopfzone behandelt. Bisher nutzte die Implementierung den Kopfzonenabstand (1 mm) auch für die Fußzone – dies ist nun explizit dokumentiert und getrennt benannt, ohne die Darstellung zu ändern.

- **303 dokumentierte Lücken**: Fehlende Messungen sind systematisch erfasst, darunter die Randlagen für Zustand und Tendenz (Kapitel 5.8) sowie unvermessene mittlere Grundlinien bei Raute und Kreiskörper.

### Validierung und Regelkatalog

Das Validierungssystem wurde um einen maschinenlesbaren Regelkatalog erweitert:

- **Regelkatalog mit 72 Prüfregeln**: Alle Validierungsregeln sind nun als Datenstruktur verfügbar, einschließlich stabiler Kennungen, fachlicher/technischer Einordnung, betroffener Dimensionen, Begründungen und Quellenverweisen.

- **Kompositionsregeln und Lücken**: Die sechs Kompositionsregeln sind als eigene Klasse dokumentiert, ergänzt um neun Lücken je Dimension als zählbare Daten.

- **Befundanalyse**: 64 von 72 Ablehnungen beruhen auf fehlenden Messungen, nur 8 auf Regeln der Systematik – diese Unterscheidung ist nun nachvollziehbar.

### Dokumentation

- Herkunftsangaben für alle Zonenmaße über `SourceReference`
- Präzisierte Kommentare zu Kompositionskonstanten
- Begründungen für Validierungsregeln aus der Website in Tests abgesichert

## Katalog

Die Darstellungen wurden nach einem Fachreview grundlegend überarbeitet und an die offizielle Referenz angeglichen. Dabei wurden **93 Abweichungen** korrigiert, die durch geschätzte Maße, ungenaue Winkel und inkorrekte Strichstärken entstanden waren.

**Neu konstruiert:**
- Alle 92 Piktogramme aus Kapitel 4 (Einsatzmittel)
- Zustandszeichen 5.8
- Alle Zeichen der Anhänge J, K, L, M
- Körpermarken in den Anhängen C, D, F, G, H, I und N

**Verbesserungen:**
- Pixelvergleich mit der Referenz: **350 von 544 Darstellungen** sind nun deckungsgleich (vorher: 99)
- Geometrie wird jetzt systematisch aus abgelesenen Referenzmaßen konstruiert statt nach Augenmaß gezeichnet
- Schriften werden in exportierte SVGs eingebettet, damit taktische Zeichen auch ohne installierte Arimo-Schrift korrekt dargestellt werden
- Körpermarken positionieren sich automatisch nach der Anzahl der vorhandenen Marken
- Verbesserte Kontrastberechnung: Flächen mit eigener Kontur werden nicht mehr als Vordergrund gewertet

## Rendering-Engine

- **Schriftgewichte:** Textprimitive unterstützen jetzt `fontWeight` (400/700) mit statischer Arimo-Bold-Instanz
- **Weiße Innenkonturen:** Neue `whiteInnerContour`-Unterstützung für Anhang E
- **Clipping:** Optimierte Clipping-Gates pro Blatt, Körperkontur zählt nun zur Körperfläche
- **Kontrastausnahmen:** Spezialbehandlung für roten Text (u.a. 4.1.6–4.1.8, 5.8.1, L.10) und 4.2.2 im Druck

## Review-Werkzeug

- Fachreview-Befunde vom 19.09.2026 übernommen: **81 Darstellungen freigegeben**
- Anhängerfahrwerke werden jetzt korrekt am Anhänger dargestellt
- SVGs betten die Arimo-Schrift als Data-URI ein, damit Zeichen in `<img>`-Tags korrekt gerendert werden

## Dokumentation

- **Produktvision präzisiert:** Einsatzzeichen ist eine **Grammatik taktischer Zeichen**, kein statischer Katalog – der Motor erzeugt alle systemkonformen Kombinationen
- Neue Architekturentscheidung: Paketschnitt und Grammatik-Motor als Scope-Definition
- Spezifikation für exakte Referenzparität dokumentiert

## Fachreview-Werkzeug

Version 1.2.0 führt ein neues internes Werkzeug zur fachlichen Überprüfung von Zeichen durch Personen mit einsatztaktischer Fachkunde ein. Das Werkzeug ersetzt das bisherige 544-zeilige Markdown-Dossier durch eine interaktive Oberfläche mit drei Spalten: Navigator mit Fortschrittsanzeige je Bereich, große Zeichendarstellung und Befundtafel.

**Wichtigste Verbesserungen:**

- **Visuelle Darstellung aller Elemente**: 269 der bisher 288 nicht-dargestellten `element`-Zeilen werden nun als Piktogramm gerendert. 19 nicht eigenständig darstellbare Elemente (Organisationsfarben, Stärkegrade, Fahrzeugkategorien) werden mit einem Kontextträger angezeigt
- **Tastaturgesteuerte Bedienung** mit automatischer Speicherung von Entwürfen über Neustart hinweg
- **Atomare Schreibvorgänge** über die TypeScript-Compiler-API, die Kommentare und Nachbarzeilen unberührt lassen
- **Serverseitige Validierung** mit Prüfung gegen das Reviewer-Register und dieselben Regeln wie das Coverage-Gate
- **Optionaler Netzwerkzugriff** über `REVIEW_HOST=<adresse>` für externe Fachprüfende, standardmäßig auf `127.0.0.1` gebunden

Das Werkzeug steht als privates Paket `@einsatzzeichen/review` zur Verfügung und kann mit `pnpm review` gestartet werden.

## Katalog

Die Qualitätssicherung wurde grundlegend überarbeitet:

- **Reviewer-Register** (`DOMAIN_REVIEWERS`) zur Validierung von Fachfreigaben, zunächst bewusst leer gehalten
- **Robuste Tests** die unabhängig vom aktuellen Reviewstand bleiben: Tests prüfen nun die Struktur der Freigaben (benannter Prüfer, ISO-Datum, Befund) statt feste Statuswerte vorauszusetzen
- **Exportierte Hilfsfunktionen** `sectionOf()` und `areaOf()` zur Wiederverwendung der Bereichseinteilung

Die Coverage-Gates zählen Freigaben nun aus den tatsächlichen Daten ab, sodass CLI, Gate und Ledger garantiert dieselben Zahlen liefern.

## Version 1.1.0

### Website

#### Interaktiver Baukasten

- **Feldhinweise direkt am Formular**: Der Baukasten zeigt jetzt bei jedem Feld an, warum ein Wert nicht kombiniert werden kann – nicht mehr nur in der Regelliste unter der Vorschau. Hinweise erscheinen ohne das Feld zu sperren und sind barrierefrei mit Screenreadern nutzbar.
- **Performantere Kandidatenprüfung**: Die Überprüfung aller 247 möglichen Werte läuft nicht mehr bei jedem Tastendruck im Beschriftungsfeld, sondern verzögert – für flüssigeres Tippen ohne Ruckeln.

#### Zeichenkatalog-Seite

- **15% kleinere Seitengröße**: Die 256 Miniaturansichten auf `/zeichen/` werden ohne redundante Metadaten gerendert (Titel und Beschreibungen, die ohnehin nicht vorgelesen wurden). Die Seite ist jetzt 75 KB kleiner (gzip) und hat 512 DOM-Knoten weniger – bei identischer Darstellung.

#### Technische Infrastruktur

- **Stabilere Entwicklungsumgebung**: Snapshot-Generierung nutzt atomare Dateischreiboperationen, sodass parallele Build-Prozesse laufende Tests nicht mehr stören können.
- **Aufgeräumte Code-Organisation**: Der Snapshot-Build wurde von einer 554-Zeilen-Datei in zehn fokussierte Module aufgeteilt – wartbarer und dokumentierter.

### Core & Katalog

- **Präzisere Fehlermeldungen bei Vermessungslücken**: Nicht vermessene Symbol-Kombinationen werfen jetzt einen spezifischen `NotMeasuredError` statt allgemeiner Fehlermeldungen. Die Website kann dadurch besser unterscheiden, ob ein Wert generell nicht existiert oder nur für die aktuelle Kombination nicht verfügbar ist, und zeigt passendere Tooltips im Baukasten.

### Qualitätssicherung

- **Dokumentiertes adversariales Review**: Alle Änderungen wurden durch ein strukturiertes Review-Verfahren geprüft (6 Richtungen, 3 Skeptiker pro Befund). 8 potenzielle Probleme wurden identifiziert, 6 bestätigt und behoben, 2 widerlegt. Die 3 bewusst offenen Punkte sind dokumentiert.

### Abhängigkeiten

- TypeScript-Typen für Node.js aktualisiert (v22 → v26)
- tsx aktualisiert (v4.23.5 → v4.23.12)
- Vitest aktualisiert (v3.2.7 → v4.1.11)

### Interne Verbesserungen

- **Effizientere Release-Pipeline**: NPM-Pakete werden nur noch publiziert, wenn sich tatsächlich Package-Code geändert hat – nicht bei reinen Website-Updates.

## Website

### Performance-Verbesserungen

- **Drastisch reduzierte Seitengröße**: Die interaktiven Seiten (Explorer, Baukasten, Prüfliste, Karte) sind nun bis zu 95% kleiner. Der Katalog-Snapshot wird einmalig als JSON-Datei geladen statt in jede Seite eingebettet zu werden.
  - Explorer: von 797 KB auf 34 KB
  - Baukasten: von 1.755 KB auf 120 KB
  - Kartenansicht: von 742 KB auf 46 KB

### Fehlerbehebungen

- **Korrekte URLs in Metadaten**: Canonical-Links, Open-Graph-Tags und die Sitemap verwenden jetzt die echte Domain statt eines Platzhalters. Alle 284 generierten Seiten zeigen korrekte URLs.

## Version 1.0.1

Diese Patch-Release behebt einen technischen Fehler im Release-Prozess. Es gibt keine funktionalen Änderungen an den Einsatzzeichen-Paketen.

## Sonstiges

- **NPM Provenance**: Die Pakete werden nun korrekt mit NPM Provenance Attestation veröffentlicht, was die Herkunft und Integrität der Pakete nachweisbar macht.

## Erste öffentliche Version

Diese Version markiert den ersten Release von Einsatzzeichen – einem semantischen Symbolsystem für taktische Zeichen der Gefahrenabwehr. Das System umfasst 256 Zeichen mit vollständiger technischer Prüfung und 544 Manifestzeilen mit fachlicher Freigabe durch den Projektinhaber.

## Veröffentlichung

- **NPM-Pakete**: Alle Pakete sind unter `@einsatzzeichen` veröffentlicht
- **Automatische Releases**: Semantic Release mit Conventional Commits und automatischer Versionierung
- **CLI-Tool**: Über `npx einsatzzeichen` verfügbar

## Pakete

### Core (`@einsatzzeichen/core`)

- SVG-Rendering mit präziser Textmetrik und automatischem Kerning
- Validierung von Zeichenkombinationen mit 72 verständlich erklärten Regeln
- Fehlerbehandlung mit klaren Hinweisen für ungültige Kombinationen
- Schrift Arimo als optimiertes Subset (496 KB → 83 KB)
- Kontrastverhältnisse nach WCAG AA geprüft (dokumentierte Ausnahmen in E.2.6)

### Catalog (`@einsatzzeichen/catalog`)

- 256 Zeichen aus BBK-BaBz-2025-Vorlagen
- 544 Manifestzeilen mit fachlicher Sammelfreigabe (28.08.2026)
- 59 dokumentierte Fachfragen mit Entscheidungsgrundlagen
- 13 geprüfte Quellen mit vollständiger Provenienz
- Körpermarken für THW, DRK, DLRG und weitere Organisationen

### React (`@einsatzzeichen/react`)

- `<Einsatzzeichen>`-Komponente für React-Anwendungen
- `useEinsatzzeichenSvg`-Hook für direkten SVG-Zugriff
- Byte-identisches Rendering mit dem Core-Paket

### Web Component (`@einsatzzeichen/web-component`)

- `<einsatzzeichen-symbol>` Custom Element
- Framework-unabhängig einsetzbar
- Attribute für Größe und ID-Präfix

### MapLibre (`@einsatzzeichen/maplibre`)

- Rasterisierung für MapLibre-Symbolebenen
- Pixel-Ratio-Unterstützung für hochauflösende Displays
- Keine direkten MapLibre-Abhängigkeiten

### QGIS (`@einsatzzeichen/qgis`)

- QGIS-Stilbibliothek mit eingebetteten SVGs
- Export für Symbol-Verzeichnisse
- Kompatibel ab QGIS 3.16

### CLI (`@einsatzzeichen/cli`)

- Katalogverwaltung und Rendering-Tests
- Coverage-Berichte über drei Achsen (Referenz, Regeln, generative Reichweite)
- Review-Dossier-Generator für Fachreviews
- QGIS-Export-Befehle

## Dokumentation

### Website

- Landingpage mit Einstieg für Anwenderinnen und Entwickler
- Interaktiver Baukasten zum Zusammenstellen von Zeichen mit Live-Validierung
- Katalog-Explorer mit Suche über 256 Zeichen
- MapLibre-Labor zur Kartenvorschau
- Download als SVG und PNG
- Sieben Schritt-für-Schritt-Anleitungen
- Statusseiten für technische und fachliche Prüfung
- Alle Texte in verständlicher Alltagssprache

### Governance

- Entscheidungsvorlagen für Piktogramm-Integration (LFH-431) und Quellenlizenzierung (LFH-432)
- Scoping für Legacy-Migration (LFH-433)
- Review-Dossier mit 59 Fachfragen und Evidenzkürzeln

## Qualitätssicherung

- 661 Referenzdateien inventarisiert (550 beansprucht, 83 außerhalb, 28 ausgeschlossen)
- Textmetrik-Gate prüft Laufweiten und Glyphboxen gegen Millimeter-Regel
- Regelabdeckung über 16 Achsen und 72 Validierungsregeln
- Generative Reichweite (Stufe 1) dokumentiert
- 525 Renderfälle bestehen alle Gates

## Hinweise

Alle Texte und Codeteile sind mit KI-Unterstützung entstanden. Der fachliche Review-Status ist an jedem Zeichen dokumentiert.
