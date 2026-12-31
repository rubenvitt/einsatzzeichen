import { CompositionError, drawFreestanding, validateFreestandingSpec, validateSpec } from '@einsatzzeichen/core/exact';
import type { FreestandingSpec, SymbolSpec } from '@einsatzzeichen/schema';
import { administrativeHead } from '@einsatzzeichen/core/blocks';
import { functionRole } from '@einsatzzeichen/core/blocks';
import { composeFromCatalog } from './recipes.js';

/**
 * Regelbelege als **Daten** (LFH-568, Teil „Regelabdeckung").
 *
 * Entscheidung des Eigentümers vom 21. September 2026: **Eine Regel gilt als belegt, wenn ein
 * Testfall sie auslöst.** Bis dahin prüfte `core/src/validation-rules.test.ts` nur, ob die
 * Kennung als String in einer Testdatei vorkommt. Hier steht je Regel ein Fall, den
 * `rule-evidence.test.ts` zur Laufzeit auslöst; `ruleEvidenceCoverage()` in `rule-coverage.ts`
 * zählt das Ergebnis.
 *
 * Warum im Katalog und nicht in `core`: drei Funktionsrollenregeln feuern erst, wenn die
 * Beschreibung gegen die **vermessene Funktionsfassung** geprüft wird, und die liegt im Katalog.
 * Die Kompositionsregeln entstehen erst in `composeFromCatalog`, also ebenfalls hier.
 *
 * Rezepte können keinen Beleg liefern: sie sind gültige Specs und lösen gerade keine
 * Ablehnungsregel aus. Die Fälle stammen deshalb aus `core/src/validate.test.ts` und
 * `core/src/validation-rules.cases.test.ts` — dort einzeln nachgeprüft, nicht aus dem
 * String-Vorkommen geschlossen. Wo der Bestand keinen auslösenden Fall hatte, ist der Fall hier
 * neu und in `note` so vermerkt.
 */

/**
 * Über welchen öffentlichen Weg der Fall seine Regel auslöst.
 *
 * - `'validateSpec'` — `validateSpec(spec)` ohne Kontext.
 * - `'validateSpec+catalog'` — `validateSpec(spec, kontext)`, wobei der Kontext genau das ist,
 *   was `composeFromCatalog` übergibt: die vermessene Funktionsfassung und der vermessene
 *   Verwaltungskopf aus diesem Katalog. Kein erfundener Kontext.
 * - `'composeFromCatalog'` — der Fall besteht `validateSpec`, und erst die Komposition wirft
 *   einen `CompositionError` mit der Regel (die Regeln aus `COMPOSITION_RULE_CATALOG`).
 */
export type RuleEvidenceVia = 'validateSpec' | 'validateSpec+catalog' | 'composeFromCatalog';

export interface RuleEvidence {
  readonly rule: string;
  readonly spec: SymbolSpec;
  readonly via: RuleEvidenceVia;
  /** Was der Fall zeigt und woher er stammt. */
  readonly note: string;
}

export interface RuleEvidenceGap {
  readonly rule: string;
  /** Warum aus einer `SymbolSpec` heraus kein Fall die Regel auslöst. */
  readonly reason: string;
  /** Wo die Lücke im Bestand steht oder begründet ist. */
  readonly location: string;
}

/**
 * Einige Fälle sind **Laufzeitfälle am Typ vorbei**: ein Wert, den `SymbolSpec` statisch nicht
 * zulässt (`null` statt Zahl, unbekannter Token), der aber aus JSON oder aus dem Builder
 * ankommen kann. Genau dagegen prüfen diese Regeln. Der Umweg über `unknown` steht deshalb
 * sichtbar an jedem solchen Fall und nicht als stille Typlockerung.
 */
function runtime(spec: Record<string, unknown>): SymbolSpec {
  return spec as unknown as SymbolSpec;
}

function evidence(rule: string, spec: SymbolSpec, note: string, via: RuleEvidenceVia = 'validateSpec'): RuleEvidence {
  return Object.freeze({ rule, spec, via, note });
}

const VT = 'validate.test.ts';
const CT = 'validation-rules.cases.test.ts';

/**
 * Je Regel aus `RULE_CATALOG` und `COMPOSITION_RULE_CATALOG`, die aus einer Spec auslösbar ist,
 * genau ein Fall — alphabetisch nach Kennung. Mehr als ein Fall je Regel wäre erlaubt, ist aber
 * derzeit nicht nötig.
 */
export const RULE_EVIDENCE: readonly RuleEvidence[] = Object.freeze([
  evidence('above-left-label-head-conflict', { kind: 'formation', strength: 'gruppe', labels: { aboveLeft: 'ITH' } }, `aboveLeft neben der Kopfzone (${CT}).`),
  evidence(
    'above-left-metrics-complete',
    runtime({ kind: 'vehicle-air', bodyVariant: 'fixed-wing-hull', labels: { aboveLeft: 'X', aboveLeftMetrics: { capHeightMm: null } } }),
    `Unvollständiger aboveLeft-Metriksatz; Laufzeitfall (${VT}).`,
  ),
  evidence(
    'above-left-metrics-within-viewbox',
    { kind: 'vehicle-air', bodyVariant: 'raised-hull', labels: { aboveLeft: 'ITH', aboveLeftMetrics: { capHeightMm: 2.5, baselineFromBodyTopMm: 0, anchorFromBodyLeftMm: 100 } } },
    `aboveLeft-Anker rechts außerhalb der Profilbox (${CT}).`,
  ),
  evidence('administrative-level-requires-carrier', { kind: 'hazard', administrativeLevel: 'kreis' }, `Verwaltungsstufe an einer Gefahr; neu mit dem Fachreview vom 05.10.2026 (${VT}).`),
  evidence('below-body-zone-conflict', { kind: 'vehicle-land', vehicleCategory: 'kfz-kategorie-1', labels: { belowRight: 'THW' } }, `Fahrwerk und Lauf unterhalb rechts zugleich (${CT}).`),
  evidence(
    'body-mark-rendition-not-measured',
    { kind: 'formation', organization: 'feuerwehr', strength: 'staffel', bodyMarks: ['fire-fighting'], bodyMarkRenditions: { 'fire-fighting': 'shifted-right-6.5mm' } },
    `Fassungskennung an einem Paar, an dem Anhang C sie nicht zeichnet (${VT}, LFH-786).`,
  ),
  evidence('body-variant-foot-conflict', { kind: 'vehicle-air', bodyVariant: 'raised-hull', designation: 'RTH' }, `Bezeichnung am angehobenen Rumpf (${VT}).`),
  evidence('body-variant-requires-measured-kind', { kind: 'formation', bodyVariant: 'fixed-wing-hull' }, `Flügelrumpf an der Formation (${VT}).`),
  evidence(
    'bottom-right-metrics-complete',
    runtime({ kind: 'vehicle-air', bodyVariant: 'raised-hull', labels: { bottomRight: '7', bottomRightMetrics: { capHeightMm: 2.750245 } } }),
    `Unvollständiger bottomRight-Metriksatz; Laufzeitfall (${VT}).`,
  ),
  evidence(
    'bottom-right-metrics-require-bottom-right-label',
    { kind: 'vehicle-air', bodyVariant: 'raised-hull', labels: { bottomRightMetrics: { capHeightMm: 2.750245, baselineFromBodyTopMm: 13.000087, anchorFromBodyLeftMm: 21.99, boxLeftFromBodyLeftMm: 19.24, boxWidthMm: 5.5 } } },
    `bottomRight-Metriken ohne Lauf (${VT}).`,
  ),
  evidence(
    'bottom-right-metrics-within-body',
    { kind: 'vehicle-air', bodyVariant: 'raised-hull', labels: { bottomRight: '7', bottomRightMetrics: { capHeightMm: 2.750245, baselineFromBodyTopMm: 3, anchorFromBodyLeftMm: 21.99, boxLeftFromBodyLeftMm: 19.24, boxWidthMm: 5.5 } } },
    `bottomRight-Grundlinie außerhalb der Hülle (${VT}).`,
  ),
  evidence('center-anchor-override-requires-measured-trailer', { kind: 'trailer', labels: { center: 'Tauchen', centerAnchorFromBodyLeftMm: 30 } }, `Anker außerhalb der Anhängerhülle (${VT}).`),
  evidence('center-baseline-positive', { kind: 'formation', labels: { center: 'X', centerBaselineFromBodyBottomMm: 0 } }, `Mittige Grundlinie 0 mm (${CT}).`),
  evidence('center-baseline-requires-center-label', { kind: 'vehicle-land', labels: { centerBaselineFromBodyBottomMm: 6.5 } }, `Grundlinie ohne mittigen Lauf (${VT}).`),
  evidence('center-box-margin-non-negative', { kind: 'formation', labels: { center: 'X', centerBoxMarginMm: -0.1 } }, `Negativer Boxrand (${VT}).`),
  evidence('center-box-margin-requires-center-label', { kind: 'formation', labels: { centerBoxMarginMm: 0.5 } }, `Boxrand ohne mittigen Lauf (${VT}).`),
  evidence('center-box-margin-within-body', { kind: 'formation', labels: { center: 'X', centerBoxMarginMm: 15 } }, `Boxrand breiter als der Körper (${VT}).`),
  evidence(
    'center-cap-height-positive',
    { kind: 'vehicle-water', bodyVariant: 'inset-hull', organization: 'hilfsorganisation', labels: { center: 'MzB', centerCapHeightMm: 0 } },
    `Versalhöhe 0 am eingesenkten Rumpf (${VT}).`,
  ),
  evidence(
    'center-cap-height-requires-center-label',
    { kind: 'vehicle-water', bodyVariant: 'inset-hull', organization: 'hilfsorganisation', labels: { centerCapHeightMm: 3.4099 } },
    `Versalhöhe ohne mittigen Lauf (${VT}).`,
  ),
  evidence('center-label-within-body', { kind: 'formation', labels: { center: 'X', centerBaselineFromBodyBottomMm: 100 } }, `Grundlinie weit über der Körperoberkante (${CT}).`),
  evidence('chassis-foot-conflict', { kind: 'vehicle-land', vehicleCategory: 'kfz-kategorie-1', designation: 'MTW 1' }, `Fahrwerk und Bezeichnung zugleich (${VT}).`),
  evidence(
    'circle-top-left-anchor-within-viewbox',
    runtime({ kind: 'circle-12', organization: 'hilfsorganisation', labels: { topLeft: 'UHS', topLeftMetrics: { capHeightMm: 2.919225, baselineFromBodyTopMm: 1.000254, anchorFromBodyLeftMm: null } } }),
    `Kreisanker null; Laufzeitfall (${VT}).`,
  ),
  evidence(
    'circle-top-left-baseline-within-viewbox',
    { kind: 'circle-12', bodyVariant: 'raised-gable', organization: 'hilfsorganisation', labels: { topLeft: '50', topLeftMetrics: { capHeightMm: 2.749893, baselineFromBodyTopMm: -6.01, anchorFromBodyLeftMm: -2.974002 } } },
    `Kreisgrundlinie oberhalb der ViewBox (${VT}).`,
  ),
  evidence('designation-not-blank', { kind: 'formation', designation: '   ' }, `Leere Bezeichnung (${VT}).`),
  evidence('designation-too-wide', { kind: 'formation', designation: 'W'.repeat(30) }, 'Dreißig W sprengen die Fußzone. Neu: Kompositionsregel.', 'composeFromCatalog'),
  evidence('designation-unknown-glyph', { kind: 'formation', designation: 'A☃' }, 'Schneemann (U+2603) fehlt in den Metriken der Katalogschrift. Neu: Kompositionsregel.', 'composeFromCatalog'),
  evidence(
    'function-role-head-mismatch',
    { kind: 'person', organization: 'feuerwehr', functionRole: 'fire-service-platoon-commander' },
    'Zugführer ohne Stärke „zug". Neu gegen die Katalogfassung; validate.test.ts löst die Regel nur mit einer synthetischen Fassung aus.',
    'validateSpec+catalog',
  ),
  evidence(
    'function-role-organization-mismatch',
    { kind: 'person', strength: 'zug', functionRole: 'technical-platoon-commander' },
    'Rolle ohne ihre vermessene Organisation. Neu gegen die Katalogfassung; validate.test.ts löst die Regel nur mit einer synthetischen Fassung aus.',
    'validateSpec+catalog',
  ),
  evidence(
    'function-role-requires-measured-kind',
    { kind: 'building', functionRole: 'fire-service-platoon-commander' },
    `Funktionsrolle am Gebäude (${VT}, dort mit synthetischer Fassung; die Regel feuert auch ohne Kontext).`,
  ),
  evidence(
    'function-role-requires-measured-layout',
    { kind: 'person', functionRole: 'fire-service-platoon-commander', strength: 'zug' },
    `Funktionsrolle ohne aufgelöste Fassung, also ohne Kontext (${VT}). Mit Katalogkontext ist die Fassung immer aufgelöst und vollständig; dann feuert die Regel nicht.`,
  ),
  evidence('head-zone-conflict', { kind: 'formation', strength: 'gruppe', unitGrouping: 'verband-i' }, `Stärke und Verband zugleich (${VT}).`),
  evidence(
    'in-body-ink-requires-in-body-label',
    { kind: 'vehicle-air', bodyVariant: 'raised-hull', labels: { aboveLeft: 'CH-53', surfaceBelowRight: 'BW', inBodyInk: 'schwarz' } },
    `Körpertinte ohne Lauf im Körper (${VT}).`,
  ),
  evidence(
    'inset-hull-requires-center-label-only',
    runtime({ kind: 'vehicle-water', bodyVariant: 'inset-hull', organization: 'hilfsorganisation', labels: { center: 'MzB', zone: 'X' } }),
    `Unbekanntes Labelfeld am eingesenkten Rumpf; Laufzeitfall (${VT}).`,
  ),
  evidence('label-not-blank', { kind: 'vehicle-land', bodyVariant: 'plain-wheel-pair', labels: { topLeftLines: ['GW-San', '  '] } }, `Leere zweite Zeile (${VT}).`),
  evidence('label-too-wide', { kind: 'formation', labels: { center: 'W'.repeat(24) } }, 'Mittiger Lauf breiter als seine Box. Neu: Kompositionsregel.', 'composeFromCatalog'),
  evidence('label-unknown-glyph', { kind: 'formation', labels: { center: '☃' } }, 'Schneemann (U+2603) im mittigen Lauf. Neu: Kompositionsregel.', 'composeFromCatalog'),
  evidence('personnel-foot-conflict', { kind: 'formation', designation: 'A', personnel: { counts: [0, 0, 1, 8] } }, `Stärke und Bezeichnung zugleich; neu mit ESZ-174 (${VT}).`),
  evidence('personnel-requires-formation', { kind: 'vehicle-land', personnel: { counts: [0, 0, 1, 5] } }, `Stärke am Fahrzeug; neu mit ESZ-174 (${VT}).`),
  evidence('personnel-too-wide', { kind: 'formation', personnel: { counts: [12, 30, 120, 1200] } }, 'Fünf vierstellige Glieder sprengen die Fußzone. Neu mit ESZ-174: Kompositionsregel.', 'composeFromCatalog'),
  evidence('plain-wheel-pair-chassis-conflict', { kind: 'vehicle-land', bodyVariant: 'plain-wheel-pair', vehicleCategory: 'kfz-kategorie-1' }, `Fahrwerk am Radpaarkörper (${VT}).`),
  evidence('raised-gable-requires-stationary-kind', { kind: 'person', bodyVariant: 'raised-gable' }, `Giebel an der Person; neu mit dem Fachreview vom 05.10.2026 (${VT}).`),
  evidence('state-carrier-not-allowed', { kind: 'formation', states: ['person-injured'] }, `Personenzustand an der Formation (${VT}).`),
  evidence(
    'state-group-limit-exceeded',
    { kind: 'formation', states: ['damaged', 'destroyed'] },
    `Zwei Schadensstufen an einer Formation (${VT}).`,
  ),
  evidence('state-hint-limit-exceeded', { kind: 'person', states: ['suspected-situation', 'acute-situation'] }, `„?“ und „!“ an der Person; neu mit dem Fachreview vom 05.10.2026 (${VT}).`),
  evidence('state-tactics-not-allowed', { kind: 'person', states: ['tactical-attack'] }, `Einsatztaktik an der Person (${VT}).`),
  evidence('state-value-not-attachable', { kind: 'person', states: ['weather-sunny'] }, `Wetter in der Zustandsliste (${VT}).`),
  evidence('state-value-unknown', runtime({ kind: 'event', states: ['fire'] }), `Gruppenname „fire“ statt Brandphase; Laufzeitfall, ESZ-157 (${VT}).`),
  evidence('strength-requires-unit', { kind: 'hazard', strength: 'gruppe' }, `Stärke an einer Gefahr (${VT}).`),
  evidence('surface-label-foot-conflict', { kind: 'vehicle-air', bodyVariant: 'raised-hull', designation: 'A', labels: { surfaceBelowRight: 'B' } }, `Bezeichnung und Oberflächenlauf zugleich (${CT}).`),
  evidence('technical-fill-organization-conflict', runtime({ kind: 'person', organization: 'hilfsorganisation', technicalFill: 'weiss' }), `Technische Füllung und Organisation (${VT}).`),
  evidence('technical-fill-token-invalid', runtime({ kind: 'person', technicalFill: 'white' }), `Unbekannter Farbtoken; Laufzeitfall (${VT}).`),
  evidence(
    'top-left-anchor-within-body',
    runtime({ kind: 'vehicle-land', labels: { topLeft: 'BTKombi', topLeftMetrics: { capHeightMm: 2.191447, baselineFromBodyTopMm: 5.249923, anchorFromBodyLeftMm: null } } }),
    `topLeft-Anker null; Laufzeitfall (${VT}).`,
  ),
  evidence(
    'top-left-baseline-within-body',
    { kind: 'vehicle-land', labels: { topLeft: 'BTKombi', topLeftMetrics: { capHeightMm: 2.191447, baselineFromBodyTopMm: 2, anchorFromBodyLeftMm: 0.51423 } } },
    `topLeft-Grundlinie 2 mm (${VT}).`,
  ),
  evidence(
    'top-left-cap-height-positive',
    { kind: 'vehicle-land', labels: { topLeft: 'BTKombi', topLeftMetrics: { capHeightMm: 0, baselineFromBodyTopMm: 5.249923, anchorFromBodyLeftMm: 0.51423 } } },
    `topLeft-Versalhöhe 0 (${VT}).`,
  ),
  evidence('top-left-lines-exactly-two', runtime({ kind: 'vehicle-land', bodyVariant: 'plain-wheel-pair', labels: { topLeftLines: ['GW-San', '50', 'Reserve'] } }), `Drei Zeilen; Laufzeitfall (${VT}).`),
  evidence(
    'top-left-metrics-complete',
    runtime({ kind: 'vehicle-land', labels: { topLeft: 'BTKombi', topLeftMetrics: { capHeightMm: 2.191447 } } }),
    `Unvollständiger topLeft-Metriksatz; Laufzeitfall (${VT}).`,
  ),
  evidence(
    'top-left-metrics-require-top-left-label',
    { kind: 'vehicle-land', labels: { topLeftMetrics: { capHeightMm: 2.191447, baselineFromBodyTopMm: 5.249923, anchorFromBodyLeftMm: 0.51423 } } },
    `topLeft-Metriken ohne Lauf (${VT}).`,
  ),
  evidence(
    'top-left-metrics-within-body',
    { kind: 'vehicle-air', bodyVariant: 'fixed-wing-hull', labels: { topLeft: 'X', topLeftMetrics: { capHeightMm: 2.5, baselineFromBodyTopMm: 7, anchorFromBodyLeftMm: 100 } } },
    `topLeft-Anker außerhalb der Hülle (${CT}).`,
  ),
  evidence('vehicle-category-requires-chassis-body', { kind: 'vehicle-air', vehicleCategory: 'kfz-kategorie-1' }, `Fahrwerk am Luftfahrzeug; neu mit dem Fachreview vom 05.10.2026 (${VT}).`),
  evidence('vehicle-category-requires-vehicle', { kind: 'formation', vehicleCategory: 'kettenfahrzeug' }, `Fahrwerk an der Formation (${VT}).`),
]);

/**
 * Regeln ohne auslösenden Fall — benannt, nicht still. Jede Lücke sagt, warum keine Spec sie
 * erreicht. Die Liste ist in `rule-evidence.test.ts` festgenagelt; ein Eintrag, der doch einen
 * Fall bekommt, muss hier verschwinden, sonst bricht die Mengengleichheit.
 */
export const RULE_EVIDENCE_GAPS: readonly RuleEvidenceGap[] = Object.freeze([
  Object.freeze({
    rule: 'function-role-label-metrics-required',
    reason:
      'Die Regel prüft die Läufe der Funktionsfassung, nicht die Beschreibung. Alle Fassungen im Katalog sind vollständig und überlappungsfrei; ohne Kontext ist die Fassung nicht aufgelöst, und die Regel wird gar nicht erst erreicht. Auslösbar ist sie nur mit einer synthetischen, fehlerhaften Fassung, wie validate.test.ts sie baut.',
    location: 'packages/core/src/validate.ts (Prüfung der roleRuns); Fall mit synthetischer Fassung in packages/core/src/validate.test.ts',
  }),
  Object.freeze({
    rule: 'function-role-run-too-wide',
    reason:
      'Kompositionsregel über die Läufe der Funktionsfassung. Deren Text stammt aus dem Katalog, nicht aus der Spec, und jede Katalogfassung passt in ihre Box. Keine Spec erreicht die Regel über composeFromCatalog.',
    location: 'packages/core/src/compose.ts (assertTextRunsFit mit Präfix function-role-run)',
  }),
  Object.freeze({
    rule: 'function-role-run-unknown-glyph',
    reason:
      'Wie function-role-run-too-wide: die Läufe kommen aus der Katalogfassung, deren Glyphen alle in den Metriken der Katalogschrift stehen.',
    location: 'packages/core/src/compose.ts (assertTextRunsFit mit Präfix function-role-run)',
  }),
  Object.freeze({
    rule: 'personnel-unknown-glyph',
    reason:
      'Die Stärke besteht nur aus ganzen Zahlen; der Lauf setzt sich aus Ziffern und Schrägstrichen zusammen, die alle in den Metriken der Katalogschrift stehen. Keine Spec erreicht die Regel.',
    location: 'packages/core/src/compose.ts (assertTextRunsFit mit Präfix personnel)',
  }),
]);

/**
 * Über welchen öffentlichen Weg ein Fall der freistehenden Zeichen seine Regel auslöst.
 *
 * - `'validateFreestandingSpec'` — die Prüfregeln, an der Beschreibung.
 * - `'drawFreestanding'` — die Kompositionsregeln über den Verlauf (ESZ-109): der Fall besteht
 *   `validateFreestandingSpec`, und erst die Zeichnung wirft einen `CompositionError`.
 */
export type FreestandingRuleEvidenceVia = 'validateFreestandingSpec' | 'drawFreestanding';

/**
 * Ein Beleg für eine Regel der freistehenden Zeichen (LFH-577). Eine eigene Liste und kein Fall in
 * `RULE_EVIDENCE`: dessen Feld `spec` ist eine `SymbolSpec`, und Nutzer lesen es so.
 * `rule-evidence.test.ts` prüft zusätzlich, dass `drawFreestanding` jeden Fall mit derselben Regel
 * ablehnt, auch die Prüfregeln.
 */
export interface FreestandingRuleEvidence {
  readonly rule: string;
  readonly spec: FreestandingSpec;
  readonly via: FreestandingRuleEvidenceVia;
  /** Was der Fall zeigt und woher er stammt. */
  readonly note: string;
}

const FT = 'validate-freestanding.test.ts';
const LINE_PATH = { points: [[1, 16], [47, 16]] } as const;

const PT = 'parametric.test.ts';

function freestandingEvidence(
  rule: string,
  spec: FreestandingSpec,
  note: string,
  via: FreestandingRuleEvidenceVia = 'validateFreestandingSpec',
): FreestandingRuleEvidence {
  return Object.freeze({ rule, spec, via, note });
}

/**
 * Je Regel aus `FREESTANDING_RULE_CATALOG` genau ein Fall, alphabetisch. Keine Lücke: jede Regel
 * ist aus einer freistehenden Spec heraus auslösbar, die Kompositionsregeln über den Verlauf
 * (ESZ-109) über `drawFreestanding`.
 */
export const FREESTANDING_RULE_EVIDENCE: readonly FreestandingRuleEvidence[] = Object.freeze([
  freestandingEvidence(
    'animal-state-variant-not-available',
    { kind: 'animal-state', state: 'sick-animal', variant: 'alternative' },
    `Zweite Darstellung am erkrankten Tier (${FT}).`,
  ),
  freestandingEvidence(
    'line-path-outside-canvas',
    { kind: 'line', line: 'boundary-section', path: { points: [[1, 16], [60, 16]] } },
    `Grenze bis x 60 in der 48-mm-Fläche der Referenz (${PT}). Neu: Kompositionsregel, ESZ-109.`,
    'drawFreestanding',
  ),
  freestandingEvidence(
    'line-path-point-repeated',
    { kind: 'line', line: 'boundary-section', path: { points: [[1, 16], [24, 16], [24, 16], [47, 16]] } },
    `Doppelter Stützpunkt in der Mitte, wie ihn ein Doppelklick setzt (${PT}). Neu: Kompositionsregel, ESZ-109.`,
    'drawFreestanding',
  ),
  freestandingEvidence(
    'line-path-too-short',
    { kind: 'line', line: 'boundary-section', path: { points: [[1, 16], [5, 16]] } },
    `Grenze auf 4 mm, kürzer als zwei Striche und eine Lücke (${PT}). Neu: Kompositionsregel, ESZ-109.`,
    'drawFreestanding',
  ),
  freestandingEvidence(
    'line-strength-mismatch',
    { kind: 'line', line: 'boundary-section', path: LINE_PATH, strength: 'zug' },
    `Stärke an der Grenze Einsatzabschnitt (${FT}).`,
  ),
  freestandingEvidence(
    'line-variant-not-available',
    { kind: 'line', line: 'fire-spread', path: LINE_PATH, variant: 'alternative' },
    `Zweite Darstellung an der Brandausbreitung (${FT}).`,
  ),
  freestandingEvidence(
    'movement-path-bend-too-sharp',
    { kind: 'movement', movement: 'direction-of-action', path: { points: [[2, 10], [28, 16], [2, 22]] } },
    `Einsatzrichtung mit Knick von rund 26° am Doppelschaft (${PT}). Neu: Kompositionsregel, ESZ-109.`,
    'drawFreestanding',
  ),
  freestandingEvidence(
    'movement-path-outside-canvas',
    { kind: 'movement', movement: 'directed-movement', path: { points: [[2, 16], [32, 16]] } },
    `Pfeil bis an den Rand der 32-mm-Fläche, die Gehrung der Spitze steht über (${PT}). Neu: Kompositionsregel, ESZ-109.`,
    'drawFreestanding',
  ),
  freestandingEvidence(
    'movement-path-point-repeated',
    { kind: 'movement', movement: 'directed-movement', path: { points: [[2, 16], [2, 16], [30, 16]] } },
    `Doppelter Anfangspunkt, wie ihn ein Doppelklick setzt (${PT}). Neu: Kompositionsregel, ESZ-109.`,
    'drawFreestanding',
  ),
  freestandingEvidence(
    'movement-path-too-short',
    { kind: 'movement', movement: 'directed-movement', path: { points: [[2, 16], [4, 16]] } },
    `Gerichtete Bewegung auf 2 mm, der Kopf ist 4 mm tief (${PT}). Neu: Kompositionsregel, ESZ-109.`,
    'drawFreestanding',
  ),
  freestandingEvidence(
    'pictogram-not-canonical',
    { kind: 'pictogram', pictogram: 'leadership.control-center' },
    `Leitstelle D.2.5 als Piktogramm statt als Ort (${FT}).`,
  ),
  freestandingEvidence(
    'pictogram-variant-not-available',
    { kind: 'pictogram', pictogram: 'comms.voice-radio', variant: 'alternative' },
    `Zweite Darstellung am Sprechfunk J.1.2 (${FT}).`,
  ),
  freestandingEvidence(
    'state-not-canonical',
    { kind: 'state', state: 'person-dead' },
    `Personenzustand freistehend statt an der Person (${FT}).`,
  ),
  freestandingEvidence(
    'state-unknown',
    { kind: 'state', state: 'fire' } as unknown as FreestandingSpec,
    `Gruppenname „fire“ statt Brandphase; Laufzeitfall am Typ vorbei, ESZ-157 (${FT}).`,
  ),
  freestandingEvidence(
    'state-variant-not-available',
    { kind: 'state', state: 'tactical-attack', variant: 'alternative' },
    `Zweite Darstellung an der Einsatztaktik Angreifen (${FT}).`,
  ),
  freestandingEvidence(
    'weather-intensity-without-precipitation',
    { kind: 'weather', values: ['weather-snowing'], intensity: 'strong' },
    `Intensität am Schnee ohne Wolke (${FT}).`,
  ),
  freestandingEvidence(
    'weather-value-duplicate',
    { kind: 'weather', values: ['weather-cloudy', 'weather-cloudy'] },
    `Wolke doppelt (${FT}).`,
  ),
  freestandingEvidence(
    'weather-values-exceed-limit',
    { kind: 'weather', values: ['weather-cloudy', 'weather-snowing', 'weather-rainy'], intensity: 'weak' },
    `Wolke mit zwei Niederschlägen (${FT}).`,
  ),
]);

/**
 * Führt einen Fall der freistehenden Zeichen über seinen Weg aus und liefert alle gemeldeten
 * Regelkennungen. Bei `'drawFreestanding'` ist die Liste leer, wenn die Zeichnung gelingt; ein
 * anderer Fehler als `CompositionError` wird weitergeworfen.
 */
export function freestandingRuleEvidenceTriggers(item: FreestandingRuleEvidence): readonly string[] {
  switch (item.via) {
    case 'validateFreestandingSpec':
      return validateFreestandingSpec(item.spec).map((issue) => issue.rule);
    case 'drawFreestanding':
      try {
        drawFreestanding(item.spec);
        return [];
      } catch (error) {
        if (error instanceof CompositionError) return error.issues.map((issue) => issue.rule);
        throw error;
      }
  }
}

/** Der Kontext, den `composeFromCatalog` an `validateSpec` übergibt — aus Katalogdaten, nicht erfunden. */
function catalogValidationContext(spec: SymbolSpec): Parameters<typeof validateSpec>[1] {
  const role = spec.functionRole !== undefined ? functionRole(spec.functionRole) : undefined;
  const head = spec.administrativeLevel !== undefined ? administrativeHead(spec.administrativeLevel) : undefined;
  return {
    ...(role !== undefined ? { functionRole: role } : {}),
    ...(head !== undefined ? { administrativeHead: head } : {}),
  };
}

/**
 * Führt einen Fall über seinen Weg aus und liefert **alle** gemeldeten Regelkennungen. Ob die
 * eigene Regel darunter ist, entscheidet der Aufrufer. Bei `'composeFromCatalog'` ist die Liste
 * leer, wenn die Komposition gelingt; ein anderer Fehler als `CompositionError` wird
 * weitergeworfen, denn er wäre ein Befund über den Fall und keine Auslösung.
 */
export function ruleEvidenceTriggers(item: RuleEvidence): readonly string[] {
  switch (item.via) {
    case 'validateSpec':
      return validateSpec(item.spec).map((issue) => issue.rule);
    case 'validateSpec+catalog':
      return validateSpec(item.spec, catalogValidationContext(item.spec)).map((issue) => issue.rule);
    case 'composeFromCatalog':
      try {
        composeFromCatalog(item.spec);
        return [];
      } catch (error) {
        if (error instanceof CompositionError) return error.issues.map((issue) => issue.rule);
        throw error;
      }
  }
}
