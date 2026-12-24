import { FREESTANDING_RULE_IDS, VALIDATION_RULE_IDS, validateSpec } from '@einsatzzeichen/core/exact';
import {
  COMPOSITION_RULE_CATALOG,
  FREESTANDING_RULE_CATALOG,
  RULE_CATALOG,
  RULE_DIMENSIONS,
  type RuleCatalogEntry,
  type RuleDimension,
  type RuleKind,
  type RulePhase,
} from '@einsatzzeichen/core/gates';
import {
  ADMIN_LEVEL_IDS,
  BODY_VARIANT_IDS,
  CAPABILITY_IDS,
  COMMS_IDS,
  DAMAGE_IDS,
  FUNCTION_ROLE_IDS,
  LEADERSHIP_IDS,
  ORGANIZATION_IDS,
  SPECIAL_FORM_PICTOGRAM_IDS,
  STATE_IDS,
  STRENGTH_IDS,
  SYMBOL_KINDS,
  TECHNICAL_BODY_MARK_IDS,
  TECHNICAL_HEAD_MARK_IDS,
  UNIT_GROUPING_IDS,
  VEHICLE_CATEGORY_IDS,
  WATER_RESCUE_PERSONNEL_IDS,
  WILDFIRE_IDS,
  type CatalogEntry,
  type SymbolSpec,
} from '@einsatzzeichen/schema';
import { BASE_SYMBOLS } from '@einsatzzeichen/core/blocks';
import type { ElementDescriptor } from './elements.js';
import { ELEMENTS } from './elements.js';
import { ALL_PICTOGRAMS } from '@einsatzzeichen/core/blocks';
import type { CatalogPictogramDefinition } from '@einsatzzeichen/core/blocks';
import { RECIPES, composeFromCatalog, type Recipe } from './recipes.js';
import {
  FREESTANDING_RULE_EVIDENCE,
  RULE_EVIDENCE,
  RULE_EVIDENCE_GAPS,
  freestandingRuleEvidenceTriggers,
  ruleEvidenceTriggers,
  type FreestandingRuleEvidence,
  type RuleEvidence,
  type RuleEvidenceGap,
} from './rule-evidence.js';

/**
 * Eine Achse der Regelabdeckung: der Werteraum aus dem Schema gegen die Werte, die der Katalog
 * an einer Referenz belegt. `missing` ist die Differenz — Werte, die das Schema kennt, für die
 * aber weder ein Rezept noch ein Element noch ein Piktogramm existiert.
 *
 * Das ist die erste der drei Achsen aus §7 der Slice-1-Spezifikation („Regelabdeckung"), als
 * Metrik und nicht als Gate: ein fehlender Wert ist ein Befund über den Ausbaustand, kein
 * Fehler der vorhandenen Umsetzung.
 */
export interface RuleAxis {
  readonly id: string;
  readonly values: readonly string[];
  readonly exercised: readonly string[];
  readonly missing: readonly string[];
  /**
   * Werte, die kein Beleg trägt und die auch keiner tragen soll, weil sie veraltet sind (ESZ-112).
   * Sie stehen nicht in `missing`: eine Lücke ist Ausbaustand, ein bewusst ungenutzter Wert ist
   * entschieden. Vollständig belegt ist die Achse trotzdem erst, wenn `exercised` alle Werte hat.
   */
  readonly unused: readonly string[];
  /** Warum `unused` ungenutzt bleibt; gesetzt, sobald `unused` nicht leer ist. */
  readonly unusedReason?: string;
}

/** Ein Wertebereich, der bewusst ungenutzt bleibt, mit Grund. */
interface DeliberatelyUnused {
  readonly values: readonly string[];
  readonly reason: string;
}

function axis(
  id: string,
  values: readonly string[],
  exercised: Iterable<string>,
  deliberatelyUnused?: DeliberatelyUnused,
): RuleAxis {
  const exercisedSet = new Set(exercised);
  const unusedSet = new Set(deliberatelyUnused?.values ?? []);
  const notExercised = values.filter((value) => !exercisedSet.has(value));
  const unused = notExercised.filter((value) => unusedSet.has(value));
  return Object.freeze({
    id,
    values,
    exercised: values.filter((value) => exercisedSet.has(value)),
    missing: notExercised.filter((value) => !unusedSet.has(value)),
    unused,
    ...(unused.length > 0 && deliberatelyUnused ? { unusedReason: deliberatelyUnused.reason } : {}),
  });
}

/** Vollständig belegt: jeder Wert der Achse hat einen Beleg, bewusst ungenutzte eingeschlossen. */
export function isRuleAxisComplete(ruleAxis: RuleAxis): boolean {
  return ruleAxis.exercised.length === ruleAxis.values.length;
}

/**
 * Die technischen Kopfmarken sind seit ESZ-112 veraltet: sie zeichnen dasselbe wie Verband I und
 * II, und seit LFH-577 trägt kein Rezept sie mehr. Bis zum nächsten Major bleiben sie im Schema
 * und hier als bewusst ungenutzt, nicht als Lücke
 * (`docs/decisions/2026-12-24-esz-112-technische-kopfmarke-veraltet.md`).
 */
const TECHNICAL_HEAD_MARK_UNUSED: DeliberatelyUnused = Object.freeze({
  values: TECHNICAL_HEAD_MARK_IDS,
  reason: 'veraltet seit ESZ-112, ersetzt durch unitGrouping',
});

/** `readonly string[]`-Sicht auf `readonly Ids[]`, damit die Achsen einheitlich typisiert sind. */
function ids(values: readonly string[]): readonly string[] {
  return values;
}

function elementValues(elements: readonly ElementDescriptor[], kind: ElementDescriptor['kind']): string[] {
  return elements
    .filter((element) => element.kind === kind)
    .map((element) => element.id.slice(kind.length + 1));
}

function pictogramValues(pictograms: readonly CatalogPictogramDefinition[], prefix: string): string[] {
  return pictograms
    .filter((pictogram) => pictogram.id.startsWith(`${prefix}.`))
    .map((pictogram) => pictogram.id.slice(prefix.length + 1));
}

/**
 * Regelabdeckung über alle Achsen von `SymbolSpec` und über die Piktogrammräume.
 *
 * Belegt („exercised") ist ein Wert, wenn er in `recipe.spec` eines Rezepts steht, ein
 * Katalogeintrag ihn als `kind` trägt (die Grundzeichen aus Kapitel 1 sind Referenzbelege
 * einer Art ohne Rezept; ebenso die Zweiräder über ihr Sonderformpiktogramm, ESZ-142) **oder**
 * ein Element ihn trägt: Organisationen, Stärkegrade und Fahrwerkszonen sind eigene Manifestzeilen
 * mit eigenem Referenzbeleg (Kapitel 2, 5.4, 5.1.1), und ein Element belegt seinen Wert auch
 * dann, wenn kein Rezept ihn verwendet. Die Piktogrammräume (`state`, `comms`, `damage`,
 * `wildfire`, `leadership`, `water-rescue-personnel`) stehen bewusst **nicht** in `SymbolSpec`
 * (standalone Piktogramme) und werden deshalb gegen `ALL_PICTOGRAMS` gemessen, nicht gegen
 * Rezepte; `capability` läuft über beide Wege, weil eine Fähigkeit als Piktogramm existiert und
 * als `bodyMarks`-Wert in einem Rezept stehen kann.
 */
export function ruleCoverage(
  recipes: readonly Recipe[] = Object.values(RECIPES),
  elements: readonly ElementDescriptor[] = Object.values(ELEMENTS),
  pictograms: readonly CatalogPictogramDefinition[] = ALL_PICTOGRAMS,
  catalog: readonly CatalogEntry[] = Object.values(BASE_SYMBOLS),
): readonly RuleAxis[] {
  const specs = recipes.map((recipe) => recipe.spec);
  const bodyMarks = specs.flatMap((spec) => spec.bodyMarks ?? []);
  const defined = <T>(values: readonly (T | undefined)[]): T[] =>
    values.filter((value): value is T => value !== undefined);

  return Object.freeze([
    axis('kind', ids(SYMBOL_KINDS), [
      ...specs.map((spec) => spec.kind),
      ...catalog.map((entry) => entry.kind),
      // Seit ESZ-142 sind die Zweiräder 3.7/3.8 auch Körperarten. Ihr Referenzbeleg ist die
      // Manifestzeile der Sonderform (`special-form.*`): dieselben Primitive, dieselbe Datei
      // (`base-symbols.test.ts` hält Körper und Piktogramm gleich).
      ...pictogramValues(pictograms, 'special-form').filter((id) => (SYMBOL_KINDS as readonly string[]).includes(id)),
    ]),
    axis('bodyVariant', ids(BODY_VARIANT_IDS), defined(specs.map((spec) => spec.bodyVariant))),
    axis('organization', ids(ORGANIZATION_IDS), [
      ...defined(specs.map((spec) => spec.organization)),
      ...elementValues(elements, 'organization'),
    ]),
    axis('strength', ids(STRENGTH_IDS), [
      ...defined(specs.map((spec) => spec.strength)),
      ...elementValues(elements, 'strength'),
    ]),
    axis(
      'technicalHeadMark',
      ids(TECHNICAL_HEAD_MARK_IDS),
      defined(specs.map((spec) => spec.technicalHeadMark)),
      TECHNICAL_HEAD_MARK_UNUSED,
    ),
    // Seit LFH-577: der Verband im eigenen Feld. Die sechs Rezepte mit Kopfbalken tragen ihn statt
    // der gleich gezeichneten technischen Kopfmarke; Verband III zeigt kein Original am Körper.
    axis('unitGrouping', ids(UNIT_GROUPING_IDS), defined(specs.map((spec) => spec.unitGrouping))),
    axis('administrativeLevel', ids(ADMIN_LEVEL_IDS), defined(specs.map((spec) => spec.administrativeLevel))),
    axis('functionRole', ids(FUNCTION_ROLE_IDS), defined(specs.map((spec) => spec.functionRole))),
    axis('vehicleCategory', ids(VEHICLE_CATEGORY_IDS), [
      ...defined(specs.map((spec) => spec.vehicleCategory)),
      ...elementValues(elements, 'vehicle-category'),
    ]),
    axis('capabilities', ids(CAPABILITY_IDS), [
      ...specs.flatMap((spec) => spec.capabilities ?? []),
      ...bodyMarks,
      ...pictogramValues(pictograms, 'capability'),
    ]),
    axis('bodyMarks', ids(TECHNICAL_BODY_MARK_IDS), bodyMarks),
    axis('state', ids(STATE_IDS), pictogramValues(pictograms, 'state')),
    axis('comms', ids(COMMS_IDS), pictogramValues(pictograms, 'comms')),
    axis('damage', ids(DAMAGE_IDS), pictogramValues(pictograms, 'damage')),
    axis('wildfire', ids(WILDFIRE_IDS), pictogramValues(pictograms, 'wildfire')),
    axis('leadership', ids(LEADERSHIP_IDS), pictogramValues(pictograms, 'leadership')),
    axis(
      'water-rescue-personnel',
      ids(WATER_RESCUE_PERSONNEL_IDS),
      pictogramValues(pictograms, 'water-rescue-personnel'),
    ),
    // Seit ESZ-134: die Sonderformen 3.6 bis 3.8 als Einzelpiktogramm.
    axis('special-form', ids(SPECIAL_FORM_PICTOGRAM_IDS), pictogramValues(pictograms, 'special-form')),
  ]);
}

/**
 * Zahl der Validierungsregeln in `core`. Wie viele davon ein Testfall tatsächlich auslöst, steht
 * nicht hier, sondern in `ruleEvidenceCoverage()`: dort wird jeder Fall aus `RULE_EVIDENCE` zur
 * Laufzeit ausgeführt. Dieses Feld bleibt die reine Zahl, damit die bisherigen Leser (CLI,
 * Website) unverändert weiterlaufen.
 *
 * - `total` — die Regeln der `SymbolSpec` (`VALIDATION_RULE_IDS`, Prüfstelle `validate.ts`).
 * - `freestanding` — die Regeln der freistehenden Zeichen (`FREESTANDING_RULE_IDS`, Prüfstelle
 *   `validate-freestanding.ts`, ESZ-110). Getrennt und nicht in `total` addiert: beide Listen
 *   haben je ein eigenes Gate in `core` (Mengengleichheit mit ihrer Prüfstelle, Testfall je
 *   Kennung), und `total` behält seine Bedeutung für bestehende Leser.
 */
export function validationRuleCoverage(): { total: number; freestanding: number } {
  return { total: VALIDATION_RULE_IDS.length, freestanding: FREESTANDING_RULE_IDS.length };
}

/**
 * Stand einer Regel in der Regelsicht:
 *
 * - `'triggered'` — ein Fall aus `RULE_EVIDENCE` löst sie in diesem Lauf tatsächlich aus.
 * - `'gap'` — sie steht in `RULE_EVIDENCE_GAPS`, also als benannte Lücke mit Begründung.
 * - `'untriggered'` — weder noch, oder ihr Fall feuert nicht mehr. Das ist ein Fehler des
 *   Bestands, kein Ausbaustand; der Test verlangt hier null.
 */
export type RuleEvidenceStatus = 'triggered' | 'gap' | 'untriggered';

export interface RuleEvidenceRow {
  readonly id: string;
  readonly kind: RuleKind;
  readonly dimension: RuleDimension;
  readonly phase: RulePhase;
  readonly status: RuleEvidenceStatus;
}

export interface RuleEvidenceTally {
  readonly total: number;
  readonly triggered: number;
  readonly gap: number;
  readonly untriggered: number;
}

export interface RuleEvidenceCoverage {
  /**
   * Alle Regeln der drei Kataloge: zuerst `RULE_CATALOG`, dann `COMPOSITION_RULE_CATALOG`, dann
   * `FREESTANDING_RULE_CATALOG` (LFH-577).
   */
  readonly rules: readonly RuleEvidenceRow[];
  readonly total: RuleEvidenceTally;
  readonly byPhase: Readonly<Record<RulePhase, RuleEvidenceTally>>;
  readonly byKind: Readonly<Record<RuleKind, RuleEvidenceTally>>;
  /** Nur Dimensionen, zu denen mindestens eine Regel existiert — in der Reihenfolge von `RULE_DIMENSIONS`. */
  readonly byDimension: readonly (RuleEvidenceTally & { readonly dimension: RuleDimension })[];
}

function tally(rows: readonly RuleEvidenceRow[]): RuleEvidenceTally {
  return Object.freeze({
    total: rows.length,
    triggered: rows.filter((row) => row.status === 'triggered').length,
    gap: rows.filter((row) => row.status === 'gap').length,
    untriggered: rows.filter((row) => row.status === 'untriggered').length,
  });
}

/**
 * **Regelsicht** der Abdeckung (LFH-568): je Regel, ob ein Testfall sie auslöst. Das Maß folgt
 * der Entscheidung des Eigentümers vom 21. September 2026 — „Eine Regel gilt als belegt, wenn
 * ein Testfall sie auslöst." Anders als der frühere String-Scan in `core` führt diese Funktion
 * jeden Fall **zur Laufzeit** aus; ein Fall, der seine Regel nicht mehr auslöst, zählt als
 * `'untriggered'` und nicht als belegt.
 *
 * Die Wertabdeckung (`ruleCoverage`) und die Reichweite (`generativeReach`) bleiben davon
 * unberührt: sie messen Werte und Kombinationen, diese Sicht misst Regeln.
 */
export function ruleEvidenceCoverage(
  evidence: readonly RuleEvidence[] = RULE_EVIDENCE,
  gaps: readonly RuleEvidenceGap[] = RULE_EVIDENCE_GAPS,
  catalog: readonly RuleCatalogEntry[] = [...RULE_CATALOG, ...COMPOSITION_RULE_CATALOG, ...FREESTANDING_RULE_CATALOG],
  freestandingEvidence: readonly FreestandingRuleEvidence[] = FREESTANDING_RULE_EVIDENCE,
): RuleEvidenceCoverage {
  const triggered = new Set([
    ...evidence.filter((item) => ruleEvidenceTriggers(item).includes(item.rule)).map((item) => item.rule),
    ...freestandingEvidence
      .filter((item) => freestandingRuleEvidenceTriggers(item).includes(item.rule))
      .map((item) => item.rule),
  ]);
  const gapIds = new Set(gaps.map((gap) => gap.rule));
  const rules = catalog.map((rule): RuleEvidenceRow => Object.freeze({
    id: rule.id,
    kind: rule.kind,
    dimension: rule.dimension,
    phase: rule.phase,
    status: triggered.has(rule.id) ? 'triggered' : gapIds.has(rule.id) ? 'gap' : 'untriggered',
  }));
  const where = (predicate: (row: RuleEvidenceRow) => boolean) => tally(rules.filter(predicate));
  return Object.freeze({
    rules: Object.freeze(rules),
    total: tally(rules),
    byPhase: Object.freeze({
      spec: where((row) => row.phase === 'spec'),
      composition: where((row) => row.phase === 'composition'),
    }),
    byKind: Object.freeze({
      systematik: where((row) => row.kind === 'systematik'),
      engine: where((row) => row.kind === 'engine'),
    }),
    byDimension: Object.freeze(
      RULE_DIMENSIONS
        .map((dimension) => Object.freeze({ dimension, ...where((row) => row.dimension === dimension) }))
        .filter((entry) => entry.total > 0),
    ),
  });
}

/**
 * Signatur der Stufe-1-Projektion: nur die fünf enumerierten Achsen. Zwei Specs mit gleicher
 * Signatur sind für die Reichweitenmessung dasselbe Zeichen, auch wenn sie sich in
 * Fähigkeiten, Marken, Rolle oder Beschriftung unterscheiden.
 */
export function reachSignature(spec: SymbolSpec): string {
  const head = spec.strength !== undefined
    ? `strength:${spec.strength}`
    : spec.technicalHeadMark !== undefined
      ? `technicalHeadMark:${spec.technicalHeadMark}`
      : spec.unitGrouping !== undefined
        ? `unitGrouping:${spec.unitGrouping}`
        : spec.administrativeLevel !== undefined
          ? `administrativeLevel:${spec.administrativeLevel}`
          : '';
  return [spec.kind, spec.bodyVariant ?? '', spec.organization ?? '', head, spec.vehicleCategory ?? ''].join('|');
}

export interface GenerativeReach {
  /** Enumerierte Kombinationen: 19 × 11 × 10 × 12 × 9. */
  readonly enumerated: number;
  /** Bestehen `validateSpec` ohne Befund. */
  readonly validBySpec: number;
  /** Bestehen `validateSpec` **und** `composeFromCatalog` wirft nicht — die eigentliche Reichweite. */
  readonly valid: number;
  /** Unterschiedliche Stufe-1-Signaturen aus den Rezepten, die in `valid` liegen. */
  readonly referenced: number;
  /** `valid − referenced`: erzeugbar ohne Referenzbeleg. */
  readonly reachOnly: number;
  /** Rezeptsignaturen, die für sich allein nicht gültig sind (Rezept trägt tragende Zusatzfelder). */
  readonly referencedOutsideReach: readonly string[];
  /** Achsen, die Stufe 1 nicht enumeriert, mit ihrer Wertezahl — der Raum ist ohne sie unvollständig. */
  readonly notEnumerated: readonly { readonly id: string; readonly size: number }[];
  readonly durationMs: number;
}

/**
 * Generative Reichweite, Stufe 1: was der Motor aus den fünf Kernachsen von `SymbolSpec`
 * tatsächlich erzeugen kann — gemessen mit dem echten `validateSpec` **und** dem echten
 * `composeFromCatalog`, nicht mit einer Nachbildung der Regeln. Die Enumeration ist billig
 * (rund 150 ms für 225 720 Kombinationen, weil `validateSpec` die meisten früh ablehnt und nur
 * die gut 900 verbleibenden komponiert werden), deshalb keine Vorabreduktion des Raums.
 *
 * Dritte Achse aus §7 der Slice-1-Spezifikation: „dokumentiert, kein Gate". Absichtlich
 * **kein** Prozentwert: mit Fähigkeiten, Körpermarken, Funktionsrollen und freier Bezeichnung ist
 * der Raum unbeschränkt, und ein Anteil an einem unendlichen Raum wäre eine Zahl ohne Aussage.
 * `notEnumerated` nennt diese Achsen mit ihrer Wertezahl, damit die Grenze der Messung
 * mitgeliefert wird.
 *
 * Nur `composeFromCatalog`, keine eigenen Ports: der Portsatz gehört `recipes.ts`, und eine
 * Kopie hier liefe bei jeder Porterweiterung auseinander.
 */
export function generativeReach(recipes: readonly Recipe[] = Object.values(RECIPES)): GenerativeReach {
  const started = performance.now();
  const heads: readonly Partial<SymbolSpec>[] = [
    {},
    ...STRENGTH_IDS.map((strength) => ({ strength })),
    ...TECHNICAL_HEAD_MARK_IDS.map((technicalHeadMark) => ({ technicalHeadMark })),
    ...UNIT_GROUPING_IDS.map((unitGrouping) => ({ unitGrouping })),
    ...ADMIN_LEVEL_IDS.map((administrativeLevel) => ({ administrativeLevel })),
  ];
  const bodyVariants = [undefined, ...BODY_VARIANT_IDS];
  const organizations = [undefined, ...ORGANIZATION_IDS];
  const vehicleCategories = [undefined, ...VEHICLE_CATEGORY_IDS];

  let enumerated = 0;
  let validBySpec = 0;
  const valid = new Set<string>();
  for (const kind of SYMBOL_KINDS) {
    for (const bodyVariant of bodyVariants) {
      for (const organization of organizations) {
        for (const head of heads) {
          for (const vehicleCategory of vehicleCategories) {
            enumerated += 1;
            const spec: SymbolSpec = {
              kind,
              ...(bodyVariant !== undefined ? { bodyVariant } : {}),
              ...(organization !== undefined ? { organization } : {}),
              ...head,
              ...(vehicleCategory !== undefined ? { vehicleCategory } : {}),
            };
            if (validateSpec(spec).length > 0) continue;
            validBySpec += 1;
            try {
              composeFromCatalog(spec);
              valid.add(reachSignature(spec));
            } catch {
              // Der Motor lehnt ab, was `validateSpec` durchließ (z. B. nicht vermessenes
              // Fahrwerk): zählt nicht zur Reichweite, ist aber kein Fehler der Messung.
            }
          }
        }
      }
    }
  }

  const referencedSignatures = new Set(recipes.map((recipe) => reachSignature(recipe.spec)));
  const referenced = [...referencedSignatures].filter((signature) => valid.has(signature));
  const referencedOutsideReach = [...referencedSignatures].filter((signature) => !valid.has(signature)).sort();

  return Object.freeze({
    enumerated,
    validBySpec,
    valid: valid.size,
    referenced: referenced.length,
    reachOnly: valid.size - referenced.length,
    referencedOutsideReach,
    notEnumerated: Object.freeze([
      { id: 'capabilities', size: CAPABILITY_IDS.length },
      { id: 'bodyMarks', size: CAPABILITY_IDS.length + TECHNICAL_BODY_MARK_IDS.length },
      { id: 'functionRole', size: FUNCTION_ROLE_IDS.length },
      { id: 'designation', size: Number.POSITIVE_INFINITY },
    ]),
    durationMs: performance.now() - started,
  });
}
