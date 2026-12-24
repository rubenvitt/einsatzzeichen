# Technische Kopfmarken sind veraltet

Stand: 24.12.2026 (ESZ-112, entschieden von Ruben am selben Tag)

## Anlass

Die technischen Kopfmarken `single-vertical-bar` und `double-vertical-bar`
(`SymbolSpec.technicalHeadMark`) kamen mit dem Fachreview vom 19.09.2026 für die Balken über
I.1.4, F.1.1, F.1.3, F.1.13, F.1.21 und E.1.31: geometrisch benannt, weil damals kein Begriff für
sie belegt war. Seit LFH-577 (`2026-09-29-lfh-577-verband-5-5.md`) tragen alle sechs Rezepte den
Verband im eigenen Feld (`unitGrouping`, Verband I und II), Strich für Strich dieselbe Zeichnung
(`unit-grouping-fixtures.test.ts`). Seitdem nutzt kein Rezept und kein benanntes Zeichen die
Kopfmarken mehr; die Regelabdeckung zeigte die Achse als Lücke 0/2.

Geprüft am 23.12.2026: auch Lifeline Hub (alpha, einsatzzeichen 7.2.0) hat dafür weder Daten noch
eigenen Code. Das Feld steht dort nur allgemein in den Feldstufen der freien Zeichen und in der
aus der Bibliothek erzeugten Werteliste.

## Entscheidung

- **Veraltet ab 7.4, Entfernen im nächsten Major.** `TECHNICAL_HEAD_MARK_IDS`,
  `TechnicalHeadMarkId`, `SymbolSpec.technicalHeadMark`, `technicalHeadMark()` und
  `TECHNICAL_HEAD_MARK_LABELS` tragen `@deprecated` mit Verweis auf `unitGrouping`
  (`single-vertical-bar` = `verband-i`, `double-vertical-bar` = `verband-ii`). Die Sign-API
  (`SignHead`) nennt es im Kommentar.
- **Kein Verhalten ändert sich.** Ein Zeichen mit technischer Kopfmarke zeichnet, prüft und
  beschreibt sich wie bisher; keine neue Regel, keine Warnung zur Laufzeit.
- **Abdeckung: bewusst ungenutzt statt Lücke.** `RuleAxis` hat dafür `unused` und
  `unusedReason`; `missing` enthält die veralteten Werte nicht mehr. Vollständig belegt bleibt
  eine Achse erst, wenn jeder Wert einen Beleg hat (`isRuleAxisComplete`), die Zahl der
  vollständigen Achsen ändert sich also nicht. `pnpm cli coverage` und die Prüfseite der Website
  führen die Achse in einer eigenen Zeile „Bewusst ungenutzt“.

## Nicht im Umfang

- Das Entfernen selbst (Schema, Kopfzone, Funktionsfassung, Beschriftung, Sign-API, Bausteinregister,
  Regel `technical-head-mark-not-measured`, Codemod, Baukasten der Website). Eigene Aufgabe ESZ-165 für
  den nächsten Major; Lifeline Hub zieht beim Umstieg Feldstufen und Werteliste nach.
- Der Baukasten der Website bietet die Kopfmarken bis dahin weiter an, wie jeden anderen Wert des
  Schemas.
