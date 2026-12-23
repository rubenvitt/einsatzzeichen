# Katalog benannter Zeichen: Daten in der Bibliothek, Auswahl in der Anwendung

Stand: 23.12.2026 (ESZ-158, entschieden von Ruben)

## Anlass

Lifeline Hub hat für die Lagekarte einen Wortkatalog gebaut (LLH-2575): Wer ein Zeichen setzt,
sucht nach „RTW“, „LF“ oder „ELW“, nicht nach Grundzeichen und Fähigkeit. Offen war, ob solche
benannten Kompositionen („Rettungswagen“ = Landfahrzeug + Sanität) in die Bibliothek gehören,
damit andere Anwendungen denselben Katalog teilen.

## Befund

- Die Bibliothek führt benannte Kompositionen bereits, aber nur im Prüfpaket
  `@einsatzzeichen/conformance`: `RECIPES` (DV-102-Beispiele mit Titel, etwa F.2.3 „RTW“) und
  `TYPICAL_SYMBOLS` (ESZ-147, 258 Einträge mit `title`, `abbreviation`, `aliases`). Die Website-Suche
  liest beide, kommplan (IuK-Suite) liest `RECIPES` über ein Generatorskript.
- Das Prüfpaket ist nicht für die Laufzeit gedacht (Schriften, Referenzinventar, Gates).
- Der Hub baut seine 18 Einträge deshalb selbst. Weil sein Zeichenmodell keine Beschriftung kennt,
  zeichnen RTW und KTW dort gleich (Landfahrzeug + Sanität ohne Kürzel). DV 102 F.2.1 und F.2.3
  setzen „KTW“ bzw. „RTW“ oben links. Die Doppelpflege führt also schon heute zu Abweichungen von
  der Norm.
- ESZ-156 liefert Alltagsnamen und Suchwörter je Grundzeichen, Fähigkeit und Zustand
  (`CommonName { name, terms }`). Das sind Bausteine, keine Kompositionen.

## Entscheidung

Die **Daten** des Katalogs liegen in der Bibliothek, die **Auswahl** in der Anwendung.

- Die Bibliothek bekommt einen schlanken Laufzeit-Einstieg mit benannten Zeichen aus `RECIPES` und
  `TYPICAL_SYMBOLS`: stabile ID, Name, Kürzel, Suchwörter, Sachgebiet, Zeichen und Quelle
  (DV-102-Abschnitt oder „typisch“). Name und Suchwörter in derselben Form wie ESZ-156.
- Die Bibliothek bietet Nachschlagen per ID, aber keine Suche mit Ranking.
- In der Anwendung bleiben: welche Einträge eine Schnellwahl zeigt und in welcher Reihenfolge, das
  Ranking der Suche, eigene Begriffe einer Organisation und anwendungseigene Einträge (im Hub etwa
  Bereitstellungsraum, Einsatzleiter, Einsatzabschnitt).
- Katalog-IDs sind öffentliche API: Umbenennen nur mit Major oder mit Alias.

## Verworfen

- **Alles in der Bibliothek, auch die Suche:** Ranking und Reihenfolge hängen an der Bedienung
  (Kürzel vor Name, „Zuletzt“, Org-Begriffe) und gehören zur Anwendung.
- **Bleibt im Hub:** Doppelpflege, und jede Anwendung müsste die Beschriftung der Norm-Beispiele
  selbst nachbauen.

## Folgen

- ESZ-163: Laufzeit-Export des Katalogs in der Bibliothek.
- LLH-2650: Wortkatalog des Hub auf Katalog-IDs umstellen (blockiert durch ESZ-163).
