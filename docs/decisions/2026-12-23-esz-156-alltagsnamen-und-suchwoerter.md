# Alltagsnamen und Suchwörter je Grundzeichen, Fähigkeit und Zustand

Stand: 23.12.2026 (ESZ-156, freigegeben von Ruben am selben Tag)

## Anlass

Die Bezeichnungen der Bibliothek sind nach der Zeichnung („12-mm-Kreis“, „Konkreter Punkt“) oder
nach dem Titel der Vorschrift gebildet („Rettungswesen / Intensivmedizin“, „Einsatztaktik:
Retten“). Wer ein Zeichen sucht, tippt das Wort, das im Einsatz gesprochen wird. Lifeline Hub
pflegte deshalb eigene Tabellen (`GRUNDZEICHEN_NAMEN`, `GRUNDZEICHEN_SUCHE` in
`frontend/src/pages/lagekarte/zeichenWahl.ts`, Entwurf LLH-2304); Fähigkeiten und Zustände hatten
dort keine Suchwörter.

## Entscheidung

- Neu in der Wurzel von `@einsatzzeichen/core` (Beschreibungsebene, additiv, Minor):
  `KIND_COMMON_NAMES` (29), `TASK_COMMON_NAMES` (88), `STATE_COMMON_NAMES` (61, mit Tier und
  Wetter), je Wert `{ name, terms }`, und `commonName(field, value)` für `kind`, `tasks` und
  `states`, das zusätzlich `official` liefert: `symbolKindChoiceLabel` bei der Art, sonst den
  Piktogrammtitel. Die Fachbezeichnung bleibt so getrennt und trotzdem suchbar.
- Ein Anwender zeigt `name` und sucht in `name`, `official` und `terms`.
- Die Grundzeichennamen sind wörtlich die des Hub, alle seine Suchwörter sind enthalten; der Test
  hält das fest. Ein Umstieg im Hub ändert weder Kachel noch Suchergebnis.
- `choices()` und der Baukasten bleiben bei der Fachbezeichnung.

## Regeln für die Wörter

- Name: kurz, eindeutig je Tabelle; weicht nur ab, wo die Fachbezeichnung geometrisch,
  umständlich oder ein Kürzel ist (96 von 178).
- Suchwörter: Synonyme, gängige Kürzel, Oberbegriffe. Nie Name oder Fachbezeichnung wiederholt,
  keine Marken, Organisationen nur, wo sie für die Sache stehen (Bergwacht, Wasserwacht). Nichts
  dazuerfinden: ein Suchwort beschreibt, was das Zeichen bedeutet.
- Der Wächtertest (`common-names.test.ts`) prüft Vollständigkeit und Reihenfolge je Vorrat,
  eindeutige Namen, getrimmte nicht leere Wörter und keine doppelten Suchwörter.

## Nicht im Umfang

- Freistehende Piktogramme (Kommunikation, Schäden, Waldbrand, Sonderformen), Organisationen und
  Stärken: dort sind die Titel schon Alltagsnamen. Kann folgen, wenn ein Anwender es braucht.
- Benannte Kompositionen („Rettungswagen“ = Landfahrzeug + Rettungsdienst): ESZ-158. Die Form
  `CommonName` ist dort wiederverwendbar.
- Eine Suchfunktion (Umlaute, Teilwort, Rangfolge): bleibt beim Anwender.
