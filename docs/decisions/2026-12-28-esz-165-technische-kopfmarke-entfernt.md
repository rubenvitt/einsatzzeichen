# Technische Kopfmarke entfernt (8.0)

Stand: 28.12.2026 (ESZ-165, entschieden von Ruben am selben Tag)

## Anlass

Seit ESZ-112 (7.4, `2026-12-24-esz-112-technische-kopfmarke-veraltet.md`) war die technische
Kopfmarke (`SymbolSpec.technicalHeadMark`, `single-vertical-bar`, `double-vertical-bar`) veraltet:
Verband I und II (`unitGrouping`) zeichnen Strich für Strich dasselbe, und seit LFH-577 trägt sie
kein Rezept, kein benanntes Zeichen und auch Lifeline Hub nicht. Entfernen sollte sie der nächste
Major, ohne allein einen auszulösen. Am 28.12.2026 stand kein anderer Bruch an; Ruben hat 8.0
bewusst dafür ausgelöst.

## Entscheidung

- **8.0 entfernt die technische Kopfmarke ganz.** Schema (`TECHNICAL_HEAD_MARK_IDS`,
  `TechnicalHeadMarkId`, `SymbolSpec.technicalHeadMark`, `SignHead`), Geometrie
  (`technicalHeadMark()`, `TECHNICAL_HEAD_MARK_LABELS`), Port `CatalogPorts.technicalHeadMark`,
  Kopfzone, Funktionsfassung, Beschriftung, Sign-API, Bausteinkategorie `technical-head-mark`,
  Regeldimension `technical-head-mark` samt Regel `technical-head-mark-not-measured`, Spec-Leser,
  Vokabular, Baukasten und Zeichenseite der Website.
- **Mitgenommen: das Profilfeld `measuredCenterAnchorFromBodyLeftMm`.** Seit LFH-786 veraltet
  (Ersatz `measuredCenterAnchorsFromBodyLeftMm`, die Liste); `validateSpec` las es nicht mehr.
  Ruben wollte 8.0 alles Veraltete auf einmal räumen lassen.
- **Hinweise statt stiller Ablehnung.** `parse` nennt beim Feld `technicalHeadMark` den Ersatz,
  `check` nennt bei `head: 'single-vertical-bar'`/`'double-vertical-bar'` den Verband, und
  `codemod:7` meldet Importe, das Feld und die Werte mit Zeile. Umgeschrieben wird nichts: der
  Ersatz trägt eine Bedeutung (Verband), die der Balken nicht hatte.
- **„Bewusst ungenutzt“ entfällt.** `RuleAxis.unused` und `unusedReason` (ESZ-112) gab es nur für
  diese Achse; mit ihr fallen sie weg. `isRuleAxisComplete` bleibt.

## Folgen

- Regelabdeckung: 17 statt 18 Achsen (12 vollständig), 54 statt 55 Prüfregeln, 78 statt 79 Regeln
  in der Regelsicht. Die generative Reichweite verliert die zwei doppelten Kopfwerte:
  361 746 statt 413 424 enumeriert, 7830 statt 11 052 gültig, Belege unverändert 96.
- Lifeline Hub zieht beim Umstieg auf 8.0 die Feldstufen der freien Zeichen und die erzeugte
  Werteliste nach (eigene Aufgabe).
