import type { AnySpec, Drawing } from '@einsatzzeichen/schema';

/**
 * Die Datengrenze zwischen Katalog und Website (Spec §5.3) — als **reines** Modul: nur Typen und
 * die Prüfung, kein Dateizugriff, kein `import.meta.glob`, kein `node:`-Import.
 *
 * Die Trennung von `snapshot.ts` ist der Grund, aus dem dieses Modul überhaupt existiert
 * (LFH-500). `snapshot-client.ts` läuft im Browser und braucht `assertSnapshot()`; lägen Prüfung
 * und der bauzeitliche Lader weiter in einer Datei, hinge am Wertimport der Prüfung die
 * Modulkette bis zum eager `import.meta.glob` auf die 1,3-MB-JSON-Datei. Ob ein Bündler das
 * wieder wegschüttelt, ist eine Wette auf sein Verhalten — und genau die Wette, die dieser Task
 * beseitigt. Ohne Kette gibt es nichts wegzuschütteln.
 */

export interface ReviewSummary {
  status: 'pending' | 'approved' | 'deviation';
  reviewer?: string;
  date?: string;
  note?: string;
}

export interface SourceSummary {
  id: string;
  title: string;
  /** Zitierform aus Herausgeber, Titel und Auflage — `SourceRecord` führt sie nicht als Feld. */
  citation: string;
  url?: string;
  /** Lizenzstand der Quelle (`SourceRecord.licence.status`): `clarified` oder `unclear`. */
  status: string;
  review: { technical: ReviewSummary; domain: ReviewSummary };
}

export type SymbolKind =
  | 'catalog-entry'
  | 'composition-recipe'
  | 'derived-place'
  | 'freestanding'
  | 'typical';

/**
 * Ein vermessenes Rezept, nach dessen Bauart ein typisches Einsatzmittel gebaut ist (ESZ-147):
 * dieselbe Körperform, Marke oder Lage des Kürzels. `slug` ist die Seite des Rezepts.
 */
export interface TypicalPattern {
  sourceId: string;
  variant: 'primary' | 'alternative';
  title: string;
  section: string;
  chapter: string;
  slug: string;
}

export interface SymbolSummary {
  id: string;
  slug: string;
  title: string;
  /**
   * Woher das Zeichen kommt: an der Vorlage vermessen, aus Grundzeichen zusammengesetzt oder — seit
   * LFH-1116 — als Ort aus der Leitstelle D.2.5 abgeleitet. Die dritte Art hat kein Original und
   * deshalb keine Manifestzeile; Beschriftung und Begründung in `symbol-kinds.ts`. Die vierte
   * (ESZ-146) steht ohne Grundzeichen auf der Karte: Pfeil, Linie, Wetter, Tierzustand, Zustand
   * oder Piktogramm, gezeichnet aus einer `FreestandingSpec`. Die fünfte (ESZ-147) ist ein typisches
   * Einsatzmittel aus `TYPICAL_SYMBOLS`: ohne Vorlage und ohne Manifestzeile, eine Vorbelegung für
   * Anwendungen.
   */
  kind: SymbolKind;
  /**
   * Die Bauanleitung: `SymbolSpec` bei den ersten drei Arten, `FreestandingSpec` bei
   * `freestanding`. Getrennt wird mit `isFreestandingSpec` aus `schema`, nicht über `kind` des
   * Zeichens — die Spec trägt ihren Diskriminator selbst.
   */
  spec: AnySpec;
  drawing: Drawing;
  /**
   * Manifestschlüssel-Quelle, z. B. `bbk-babz-2025:E.1.1`. Fehlt bei `derived-place`: ein
   * abgeleiteter Ort hat keine Manifestzeile, und ein geborgter Schlüssel behauptete eine. Fehlt
   * ebenso bei den freistehenden Zeichen ohne Manifestzeile (Pfeile 5.2, Linien 2.14 bis 2.20,
   * Wetterbeispiele 5.8.7): sie stehen im Referenzinventar als zurückgestellt. Und bei `typical`:
   * ein typisches Einsatzmittel hat keine Referenzdatei.
   */
  sourceId?: string;
  /**
   * Nur bei `derived-place`: die vermessene Manifestzeile, aus der der Ort abgeleitet ist. Sie
   * steht an Stelle von Abschnitt und Seite; `source` ist die Quelle dieser Zeile.
   */
  derivedFrom?: { sourceId: string; title: string; section: string; chapter: string };
  /**
   * Nur bei `typical` (ESZ-147): Sachgebiet (`TypicalGroupId`), der fachliche Bezug in einem Satz
   * und die vermessenen Rezepte, deren Bauart das Einsatzmittel übernimmt. Sie stehen an Stelle von
   * Abschnitt und Manifestschlüssel; Abkürzung und weitere Suchbegriffe stehen in `synonyms`.
   */
  typical?: { group: string; context: string; patterns: TypicalPattern[] };
  variant: 'primary' | 'alternative';
  source: { id: string; citation: string; page?: string };
  /**
   * Lesbare Kapitelbezeichnung, z. B. „Anhang E.1" oder „Kapitel 4.6". Abgeleitete Orte stehen
   * unter „Abgeleitete Orte" und nicht im Kapitel ihres Originals: dort behaupteten sie einen
   * Abschnitt der Vorlage. Typische Einsatzmittel stehen je Sachgebiet unter „Typische
   * Einsatzmittel: …" (`typicalChapter`).
   */
  chapter: string;
  profile: string;
  synonyms: string[];
  legacyIds: string[];
  review: { technical: ReviewSummary; domain: ReviewSummary };
  /** Nachweisarten der Manifestzeile (`CoverageEntry.testEvidence`). */
  evidence: string[];
  /** Klartext der Kontrastausnahme, falls der Abschnitt eine trägt. */
  contrastException?: string;
}

export interface CoverageAxis {
  label: string;
  value: number;
  of?: number;
  detail?: string;
}

export interface MatrixRow {
  key: string;
  sourceId: string;
  variant: string;
  title: string;
  implementation: string;
  /**
   * Fehlt bei den Elementzeilen ohne Zeichenseite: Organisationsfarben, Stärken,
   * Fahrzeugkategorien und die Zustände, die eine andere Spec zeichnet (Person, Gefahr). Ein
   * Element, das als freistehendes Zeichen steht (ESZ-146), trägt den Slug seiner Seite.
   */
  slug?: string;
  coverage: string;
  profile: string;
  technical: ReviewSummary;
  domain: ReviewSummary;
  evidence: string[];
}

export interface CoverageSummary {
  baseline: string;
  coreVersion: string;
  scope: string[];
  entries: number;
  sources: number;
  /** Genau die drei Achsen, die `pnpm cli coverage` druckt. */
  axes: CoverageAxis[];
  blockers: { kind: string; key: string; detail?: string }[];
  openDomainReviewsByArea: { area: string; count: number; keys: string[] }[];
  contrastExceptions: string[];
  matrix: MatrixRow[];
}

/** Erlaubte IDs je `SymbolSpec`-Feld mit deutscher Bezeichnung, für den Builder. */
export interface BuilderVocabulary {
  [field: string]: { id: string; label: string }[];
}

/** Eine Vorlage im Baukasten (ESZ-171): ein benanntes Zeichen aus `SIGN_CATALOG` an seinem Zeichen. */
export interface TemplateSummary {
  /** ID des Zeichens in `symbols`, das der Baukasten lädt. */
  symbolId: string;
  /** Der Name aus dem Katalog, etwa „Rettungswagen“. */
  name: string;
  /** Die kurze Aufschrift der Kachel: Kürzel, sonst der Name, etwa „RTW“. */
  label: string;
}

/** Die Vorlagen einer Fachrichtung, in der Reihenfolge des Katalogs. */
export interface TemplateGroup {
  id: string;
  title: string;
  templates: TemplateSummary[];
}

/** Vorlagen nach Fachrichtung und die kleine Schnellwahl darüber. */
export interface BuilderTemplates {
  groups: TemplateGroup[];
  quick: TemplateSummary[];
}

export interface CatalogSnapshot {
  generatedAt: string;
  baseline: string;
  coreVersion: string;
  symbols: SymbolSummary[];
  sources: SourceSummary[];
  coverage: CoverageSummary;
  builder: BuilderVocabulary;
  templates: BuilderTemplates;
  ruleIds: string[];
}

const HINT =
  'Der Katalog-Snapshot fehlt oder ist unvollständig. Erzeugen mit: ' +
  'pnpm --filter @einsatzzeichen/website generate';

/**
 * Die Prüfung getrennt vom Laden, damit sie prüfbar ist: der fehlende Fall ist beim Glob ein
 * `undefined`, und den kann ein Test herstellen, ohne die erzeugte Datei zu löschen. Ein Test,
 * der sie löschte, würde jeden parallelen Lauf im selben Arbeitsverzeichnis stören.
 */
export function assertSnapshot(candidate: unknown): CatalogSnapshot {
  const value = candidate as Partial<CatalogSnapshot> | null | undefined;
  if (
    value === null ||
    value === undefined ||
    typeof value !== 'object' ||
    !Array.isArray(value.symbols) ||
    value.symbols.length === 0 ||
    typeof value.generatedAt !== 'string'
  ) {
    throw new Error(HINT);
  }
  return value as CatalogSnapshot;
}
