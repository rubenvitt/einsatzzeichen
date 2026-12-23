/**
 * Katalog benannter Zeichen (ESZ-163): Fahrzeuge, Einheiten, Personen und Stellen, wie man sie im
 * Einsatz nennt („RTW“, „Löschgruppe“, „Leitender Notarzt“), mit stabiler ID und normtreuem
 * Bauplan. Zwei Quellen:
 *
 * - die Beispiele der DV 102 mit sprechendem Namen (`source.kind === 'dv102'`), Zeichen für
 *   Zeichen gleich dem Rezept des Prüfpakets;
 * - die typischen Einsatzmittel ohne Beispiel in der DV 102 (`source.kind === 'typical'`, ESZ-147).
 *
 * Die Bibliothek liefert die Daten und das Nachschlagen per ID. Welche Einträge eine Anwendung
 * anbietet, in welcher Reihenfolge und wie ihre Suche gewichtet, entscheidet die Anwendung
 * (ESZ-158). Der Einstieg importiert zur Laufzeit nichts außer seinen Daten: keine Schriften,
 * kein Prüfpaket, keine Referenzdaten.
 *
 * Entscheidung: docs/decisions/2026-12-23-esz-163-katalog-benannter-zeichen.md
 */
import { CATALOG_ALIASES } from './aliases.js';
import { DV102_RECORDS } from './dv102.js';
import { TYPICAL_RECORDS } from './typical/index.js';
import { CATALOG_GROUP_IDS, type CatalogEntry } from './types.js';

export { CATALOG_ALIASES } from './aliases.js';
export {
  CATALOG_GROUP_IDS,
  CATALOG_GROUP_TITLES,
  type CatalogDv102Source,
  type CatalogEntry,
  type CatalogGroupId,
  type CatalogSource,
  type CatalogTypicalSource,
} from './types.js';

const fold = (word: string): string => word.toLocaleLowerCase('de-DE');

/** Suchwörter ohne Name, Kürzel und Doppelte, wie es die Regel aus ESZ-156 verlangt. */
function termsOf(name: string, abbreviation: string | undefined, words: readonly string[]): readonly string[] {
  const seen = new Set([fold(name), ...(abbreviation === undefined ? [] : [fold(abbreviation)])]);
  const terms: string[] = [];
  for (const word of words) {
    if (seen.has(fold(word))) continue;
    seen.add(fold(word));
    terms.push(word);
  }
  return Object.freeze(terms);
}

function build(): Readonly<Record<string, CatalogEntry>> {
  const entries: CatalogEntry[] = [];
  for (const [id, record] of Object.entries(DV102_RECORDS)) {
    entries.push({
      id,
      name: record.name,
      terms: termsOf(record.name, record.abbreviation, record.terms),
      ...(record.abbreviation === undefined ? {} : { abbreviation: record.abbreviation }),
      group: record.group,
      spec: record.spec,
      source: Object.freeze({ kind: 'dv102', section: record.section, title: record.title }),
    });
  }
  for (const [id, record] of Object.entries(TYPICAL_RECORDS)) {
    entries.push({
      id,
      name: record.title,
      terms: termsOf(record.title, record.abbreviation, record.aliases ?? []),
      ...(record.abbreviation === undefined ? {} : { abbreviation: record.abbreviation }),
      group: record.group,
      spec: record.spec,
      source: Object.freeze({ kind: 'typical', pattern: Object.freeze([...record.pattern]) }),
      note: record.context,
    });
  }
  const rank = (entry: CatalogEntry): number => CATALOG_GROUP_IDS.indexOf(entry.group);
  // Stabil sortiert: je Sachgebiet erst die DV 102, dann die typischen, je in Dateireihenfolge.
  entries.sort((a, b) => rank(a) - rank(b));
  return Object.freeze(Object.fromEntries(entries.map((entry) => [entry.id, Object.freeze(entry)])));
}

/**
 * Alle benannten Zeichen nach ID, je Sachgebiet in der Reihenfolge von `CATALOG_GROUP_IDS`.
 * Zeichnen: `drawSymbol(entry.spec, { title: entry.name })` aus `@einsatzzeichen/core`.
 */
export const SIGN_CATALOG: Readonly<Record<string, CatalogEntry>> = build();

/**
 * Schlägt einen Eintrag nach seiner ID nach und folgt dabei umbenannten IDs
 * (`CATALOG_ALIASES`). Liefert `undefined` für eine unbekannte ID; die Anwendung entscheidet,
 * was sie dann zeigt.
 */
export function catalogEntry(id: string): CatalogEntry | undefined {
  const target = Object.hasOwn(CATALOG_ALIASES, id) ? CATALOG_ALIASES[id]! : id;
  return Object.hasOwn(SIGN_CATALOG, target) ? SIGN_CATALOG[target] : undefined;
}
