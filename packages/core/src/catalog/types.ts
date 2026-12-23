import type { SymbolSpec } from '@einsatzzeichen/schema';
import type { CommonName } from '../sign/common-names.js';

/**
 * Sachgebiete des Katalogs benannter Zeichen. Die ID eines Eintrags beginnt mit seinem Sachgebiet
 * (`rettungsdienst.rettungswagen`), damit sie beim Lesen sagt, wohin er gehört, und Gruppen
 * getrennt wachsen. Übernommen aus den typischen Einsatzmitteln (ESZ-147).
 */
export const CATALOG_GROUP_IDS = Object.freeze([
  'sanitaet',
  'rettungsdienst',
  'betreuung',
  'versorgung',
  'fuehrung',
  'fachdienste',
  'feuerwehr',
  'thw',
] as const);

export type CatalogGroupId = (typeof CATALOG_GROUP_IDS)[number];

/** Anzeigenamen der Sachgebiete. */
export const CATALOG_GROUP_TITLES: Readonly<Record<CatalogGroupId, string>> = Object.freeze({
  sanitaet: 'Sanitätsdienst',
  rettungsdienst: 'Rettungsdienst',
  betreuung: 'Betreuungsdienst',
  versorgung: 'Verpflegung, Logistik und Technik',
  fuehrung: 'Führung und IuK',
  fachdienste: 'Weitere Fachdienste',
  feuerwehr: 'Feuerwehr',
  thw: 'THW',
});

/** Ein Beispiel der DV 102, das die Bibliothek als Rezept gegen die Referenzdatei belegt. */
export interface CatalogDv102Source {
  readonly kind: 'dv102';
  /** Abschnitt der DV 102, etwa `F.2.3`. */
  readonly section: string;
  /** Titel des Beispiels in der DV 102, etwa `RTW`. Kann vom Namen abweichen. */
  readonly title: string;
}

/**
 * Ein typisches Einsatzmittel ohne Beispiel in der DV 102 (ESZ-147), zusammengesetzt aus den
 * Bausteinen der Systematik nach dem Muster vermessener Beispiele.
 */
export interface CatalogTypicalSource {
  readonly kind: 'typical';
  /** Abschnitte der DV 102 (auch `#alternative`), deren Bauart der Eintrag übernimmt. */
  readonly pattern: readonly string[];
}

export type CatalogSource = CatalogDv102Source | CatalogTypicalSource;

/**
 * Ein benanntes Zeichen (ESZ-163): ein Fahrzeug, eine Einheit, eine Person oder eine Stelle, wie
 * man sie im Einsatz nennt („RTW“, „Löschgruppe“, „Leitender Notarzt“), mit dem normtreuen
 * Bauplan. Name und Suchwörter in derselben Form wie die Alltagsnamen der Bausteine (ESZ-156).
 *
 * Die Bibliothek liefert die Daten; Auswahl, Reihenfolge und Ranking einer Suche bleiben bei der
 * Anwendung (Entscheidung ESZ-158).
 */
export interface CatalogEntry extends CommonName {
  /** Stabile ID `sachgebiet.slug`. Öffentliche API: Umbenennen nur mit Major oder Alias. */
  readonly id: string;
  /** Gängige Abkürzung, falls es eine gibt (`RTW`, `ELW 1`). Steht nicht noch einmal in `terms`. */
  readonly abbreviation?: string;
  readonly group: CatalogGroupId;
  /** Bauplan des Zeichens; zeichnen mit `drawSymbol(entry.spec, { title: entry.name })`. */
  readonly spec: SymbolSpec;
  readonly source: CatalogSource;
  /** Fachlicher Bezug in einem Satz (Konzept, Norm oder Einsatzpraxis), wo es einen gibt. */
  readonly note?: string;
}
