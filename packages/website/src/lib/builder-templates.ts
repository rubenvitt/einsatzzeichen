import {
  CATALOG_GROUP_TITLES,
  SIGN_CATALOG,
  type CatalogEntry,
  type CatalogGroupId,
} from '@einsatzzeichen/core/catalog';
import type { BuilderTemplates, SymbolSummary, TemplateSummary } from './snapshot-schema.js';

/**
 * Vorlagen im Baukasten (ESZ-171), zur Bauzeit in den Snapshot geschrieben: die benannten Zeichen
 * aus `SIGN_CATALOG` nach Fachrichtung, dazu eine kleine Schnellwahl. Der Katalog selbst bleibt so
 * aus dem Bündel der Insel; sie bekommt je Vorlage nur Name, Aufschrift und das Zeichen, das sie
 * lädt. Auswahl und Reihenfolge sind Sache der Website, die Daten kommen aus der Bibliothek.
 */

/** Die Schnellwahl: je Fachrichtung ein bis zwei Zeichen, die oft gebraucht werden. */
export const QUICK_TEMPLATE_IDS = [
  'feuerwehr.loeschgruppe',
  'feuerwehr.loeschfahrzeug-20',
  'thw.bergungsgruppe',
  'rettungsdienst.rettungswagen',
  'rettungsdienst.notarzteinsatzfahrzeug',
  'sanitaet.sanitaetsgruppe',
  'betreuung.betreuungsgruppe',
  'fuehrung.elw-1',
] as const;

/** Reihenfolge der Fachrichtungen: die bekanntesten zuerst. */
export const TEMPLATE_GROUP_ORDER: readonly CatalogGroupId[] = [
  'feuerwehr',
  'thw',
  'rettungsdienst',
  'sanitaet',
  'betreuung',
  'fuehrung',
  'versorgung',
  'fachdienste',
];

/** Die kurze Aufschrift einer Kachel: das Kürzel, wo es eins gibt, sonst der Name. */
export function templateLabel(entry: CatalogEntry): string {
  return entry.abbreviation ?? entry.name;
}

/**
 * Das Zeichen, hinter dem ein Katalogeintrag im Snapshot steht. Ein typisches Einsatzmittel trägt
 * dieselbe ID; ein Beispiel der DV 102 ist das Hauptzeichen seines Abschnitts (`recipe.F.2.3`).
 */
export function symbolIdFor(entry: CatalogEntry, symbols: readonly SymbolSummary[]): string | undefined {
  if (entry.source.kind === 'typical') return symbols.find((symbol) => symbol.id === entry.id)?.id;
  const { section } = entry.source;
  return symbols.find(
    (symbol) => symbol.variant === 'primary' && symbol.sourceId?.split(':').at(-1) === section,
  )?.id;
}

/** Alle Vorlagen für den Snapshot. Ein Eintrag ohne Zeichen ist ein Fehler im Bau, kein Schweigen. */
export function builderTemplates(
  symbols: readonly SymbolSummary[],
  catalog: Readonly<Record<string, CatalogEntry>> = SIGN_CATALOG,
): BuilderTemplates {
  const summaries = new Map<string, TemplateSummary>();
  for (const entry of Object.values(catalog)) {
    const symbolId = symbolIdFor(entry, symbols);
    if (symbolId === undefined) {
      throw new Error(`Vorlage "${entry.id}" hat kein Zeichen im Snapshot.`);
    }
    summaries.set(entry.id, { symbolId, name: entry.name, label: templateLabel(entry) });
  }
  const entries = Object.values(catalog);
  return {
    groups: TEMPLATE_GROUP_ORDER.map((group) => ({
      id: group,
      title: CATALOG_GROUP_TITLES[group],
      templates: entries.filter((entry) => entry.group === group).map((entry) => summaries.get(entry.id)!),
    })),
    quick: QUICK_TEMPLATE_IDS.map((id) => {
      const summary = summaries.get(id);
      if (summary === undefined) throw new Error(`Schnellwahl "${id}" fehlt im Katalog.`);
      return summary;
    }),
  };
}
