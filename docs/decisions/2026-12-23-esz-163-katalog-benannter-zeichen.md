# Katalog benannter Zeichen als Subpfad `@einsatzzeichen/core/catalog`

Stand: 23.12.2026 (ESZ-163, Entwurf freigegeben von Ruben am selben Tag)

## Anlass

ESZ-158 hat entschieden, dass die Daten eines Katalogs benannter Zeichen („RTW“, „Löschgruppe“)
in der Bibliothek liegen und Auswahl, Reihenfolge und Suche bei der Anwendung bleiben. Bis hierher
standen solche Zeichen nur im Prüfpaket (`RECIPES`, `TYPICAL_SYMBOLS`), das nicht für die Laufzeit
gedacht ist. Lifeline Hub zeichnet RTW und KTW deshalb ohne Kürzel, anders als DV 102 F.2.1/F.2.3.

## Entscheidung

- **Ort:** neuer Subpfad `@einsatzzeichen/core/catalog` (Minor). Die Wurzel bleibt schlank; wer
  den Katalog nicht importiert, lädt ihn nicht. Der Subpfad importiert zur Laufzeit nur seine
  eigenen Dateien (Wächter in `catalog.test.ts`). Verworfen: ein eigenes Paket, das eine eigene
  npm-Einrichtung und eine weitere Version im Gleichschritt bräuchte.
- **API:** `SIGN_CATALOG` (Record nach ID), `catalogEntry(id)` (folgt `CATALOG_ALIASES`, sonst
  `undefined`), `CATALOG_GROUP_IDS`, `CATALOG_GROUP_TITLES`, Typ `CatalogEntry`. Keine Suche.
- **Eintrag:** `CatalogEntry extends CommonName` mit `id`, `name`, `terms`, `abbreviation?`,
  `group`, `spec` (Bauplan), `source` (`{ kind: 'dv102', section, title }` oder
  `{ kind: 'typical', pattern }`) und `note?` (fachlicher Bezug der typischen Einsatzmittel).
- **Eine Quelle:** Die typischen Einsatzmittel (ESZ-147) liegen jetzt in
  `packages/core/src/catalog/typical/`. `TYPICAL_SYMBOLS` im Prüfpaket ist eine abgeleitete Sicht
  mit denselben Schlüsseln und Feldern; ihre `aliases` sind die Suchwörter des Katalogs, also
  ohne Titel und Abkürzung. Die DV-102-Einträge (`catalog/dv102.ts`) tragen ihre Spec selbst;
  `conformance/src/catalog-recipes.test.ts` vergleicht jede mit `RECIPES[section]`.
- **Welche Rezepte:** alle außer zweiten Darstellungen (`#alternative`), Beispielen mit Ort, Eigen-
  oder Typnamen (`example`: D.1.5, D.4.1–D.4.3, F.1.5, G.1.2, N.1.4–N.1.6, N.2.3) und reinen
  Vorführungen eines Grundzeichens oder einer Fähigkeit (`building-block`: G.1–G.8, E.1.17,
  E.2.22, E.2.27, 5.1.x). Der Wächter verlangt für jedes neue Rezept eine Entscheidung.
- **Namen:** Titel der DV 102; nur Kürzel ausgeschrieben (F.2.1–F.2.5, KTW →
  Krankentransportwagen) und „im Einsatz“ gestrichen (D.1.x). Suchwörter sparsam, nach den
  Regeln aus ESZ-156.
- **IDs:** `sachgebiet.slug`, Sachgebiete wie ESZ-147. Die typischen behalten ihre Schlüssel (auch
  die Website-Adressen), DV-102-Einträge bekommen eine ID aus dem Namen
  (`rettungsdienst.rettungswagen`). `packages/core/catalog-ids.json` hält jede veröffentlichte ID
  fest: Jede gelistete muss auflösen (direkt oder über `CATALOG_ALIASES`), jede neue muss
  hinein. Entfernen nur mit Major.

## Stand bei Einführung

502 Einträge: 242 aus der DV 102 (29 Rezepte begründet ausgeschlossen, 19 zweite Darstellungen),
260 typische. Größen-Gate von `core`: gepackt +50 KB, entpackt +300 KB, beide Grenzen halten ohne
Anhebung (main 7.2.0 lag weit unter der entpackten Grenze).

## Nicht im Umfang

- Umstieg des Hub-Wortkatalogs: LLH-2650.
- Website und kommplan lesen weiter `RECIPES`/`TYPICAL_SYMBOLS`; ein Umstieg auf den Katalog
  kann folgen.
- ELW 1/2 und Kommandowagen der Feuerwehr (C.2.1–C.2.3) haben eine Referenzdatei, aber noch kein
  Rezept, und fehlen deshalb im Katalog.
