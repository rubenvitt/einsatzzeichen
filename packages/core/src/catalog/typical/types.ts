import type { SymbolSpec } from '@einsatzzeichen/schema';
import type { CatalogGroupId } from '../types.js';

/**
 * Ein typisches Einsatzmittel, wie es in den Dateien dieses Ordners steht (ESZ-147): ein gängiges
 * Fahrzeug, eine Einheit oder eine Person aus der Praxis, das die DV 102 nicht als Beispiel führt,
 * zusammengesetzt aus den Bausteinen der Systematik.
 *
 * Anders als ein Rezept des Prüfpakets hat ein Eintrag **keine Referenzdatei**. Die Zeichnung ist
 * deshalb in der Regel abgeleitet (`Drawing.derivations`), und der Eintrag nennt mit `pattern` die
 * vermessenen Rezepte, deren Bauart er übernimmt. Seit ESZ-163 liegen die Daten in `core` und
 * gehen in den Katalog ein (`SIGN_CATALOG`); das Prüfpaket leitet `TYPICAL_SYMBOLS` daraus ab.
 */
export interface TypicalSymbol {
  /** Ausgeschriebener Name, wie er in einer Auswahlliste stehen soll. */
  readonly title: string;
  /** Gängige Abkürzung, falls es eine gibt (`KTW-B`, `ELW 1`). */
  readonly abbreviation?: string;
  readonly group: CatalogGroupId;
  readonly spec: SymbolSpec;
  /**
   * Schlüssel aus `RECIPES` (auch `#alternative`), deren Bauart der Eintrag übernimmt: dieselbe
   * Körperform, Marke oder Lage des Kürzels. Mindestens einer; der Test prüft, dass es sie gibt.
   */
  readonly pattern: readonly string[];
  /** Fachlicher Bezug in einem Satz: Konzept, Norm oder Einsatzpraxis, aus der das Mittel stammt. */
  readonly context: string;
  /** Weitere Suchbegriffe, etwa Langformen oder regionale Bezeichnungen. */
  readonly aliases?: readonly string[];
}
