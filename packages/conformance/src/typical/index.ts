import { CATALOG_GROUP_IDS, CATALOG_GROUP_TITLES, SIGN_CATALOG } from '@einsatzzeichen/core/catalog';
import type { CatalogGroupId } from '@einsatzzeichen/core/catalog';
import type { SymbolSpec } from '@einsatzzeichen/schema';

/**
 * Sachgebiete der typischen Einsatzmittel, seit ESZ-163 die des Katalogs in `core`
 * (`CATALOG_GROUP_IDS`). Der Schlüssel eines Eintrags beginnt mit dem Sachgebiet.
 */
export const TYPICAL_GROUP_IDS = CATALOG_GROUP_IDS;
export type TypicalGroupId = CatalogGroupId;
export const TYPICAL_GROUP_TITLES: Readonly<Record<TypicalGroupId, string>> = CATALOG_GROUP_TITLES;

/**
 * Ein typisches Einsatzmittel, das die Baseline nicht als Beispiel führt: ein gängiges Fahrzeug,
 * eine Einheit oder eine Person aus der Praxis, zusammengesetzt aus den Bausteinen der Systematik.
 *
 * Anders als ein `Recipe` hat ein Eintrag **keine Referenzdatei**. Er ist kein Beleg des Motors,
 * sondern eine Vorbelegung für Anwendungen, die eine Auswahl brauchen (Fahrzeugliste, Plan,
 * Lagekarte). Die Zeichnung ist deshalb in der Regel abgeleitet (`Drawing.derivations`), und der
 * Eintrag nennt mit `pattern` die vermessenen Rezepte, deren Bauart er übernimmt.
 */
export interface TypicalSymbol {
  /** Ausgeschriebener Name, wie er in einer Auswahlliste stehen soll. */
  readonly title: string;
  /** Gängige Abkürzung, falls es eine gibt (`KTW-B`, `ELW 1`). */
  readonly abbreviation?: string;
  readonly group: TypicalGroupId;
  readonly spec: SymbolSpec;
  /** Schlüssel aus `RECIPES` (auch `#alternative`), deren Bauart der Eintrag übernimmt. */
  readonly pattern: readonly string[];
  /** Fachlicher Bezug in einem Satz: Konzept, Norm oder Einsatzpraxis, aus der das Mittel stammt. */
  readonly context: string;
  /** Weitere Suchbegriffe, etwa Langformen oder regionale Bezeichnungen. */
  readonly aliases?: readonly string[];
}

/**
 * Typische Einsatzmittel ohne Beispiel in der Baseline (ESZ-147): gängige Fahrzeuge, Einheiten und
 * Personen, vor allem des Katastrophenschutzes der Hilfsorganisationen, zusammengesetzt aus den
 * Bausteinen der Systematik. Getrennt von `RECIPES`, weil kein Eintrag eine Referenzdatei hat;
 * Entscheidung in `docs/decisions/2026-11-02-esz-147-typische-einsatzmittel.md`.
 *
 * Seit ESZ-163 liegen die Daten im Katalog benannter Zeichen (`@einsatzzeichen/core/catalog`,
 * `source.kind === 'typical'`); diese Sicht leitet sie mit den bisherigen Feldern daraus ab.
 * Die Aliase sind die Suchwörter des Katalogs, also ohne Titel und Abkürzung.
 */
export const TYPICAL_SYMBOLS: Readonly<Record<string, TypicalSymbol>> = Object.freeze(
  Object.fromEntries(
    Object.values(SIGN_CATALOG).flatMap((entry) => {
      if (entry.source.kind !== 'typical') return [];
      const symbol: TypicalSymbol = {
        title: entry.name,
        ...(entry.abbreviation === undefined ? {} : { abbreviation: entry.abbreviation }),
        group: entry.group,
        spec: entry.spec,
        pattern: entry.source.pattern,
        context: entry.note ?? '',
        ...(entry.terms.length === 0 ? {} : { aliases: entry.terms }),
      };
      return [[entry.id, Object.freeze(symbol)] as const];
    }),
  ),
);
