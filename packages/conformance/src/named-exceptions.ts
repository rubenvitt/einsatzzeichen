import type { BodyLabels } from '@einsatzzeichen/schema';
import { deepFreeze, type DeepReadonly } from '@einsatzzeichen/core/blocks';
import type { GRAMMAR_FIXTURES } from './recipes.js';

/**
 * **Benannte Ausnahmen der Grammatik-Fixtures** (LFH-569).
 *
 * Die Scope-Entscheidung vom 13. September 2026 verlangt wörtlich: „Je Zeichen gemessene
 * Sonderwerte (etwa die einzeln gemessenen Schriftgrade des mittigen Laufs in Anhang E) werden
 * entweder zur Regel oder bleiben als benannte Ausnahme sichtbar — nie als stiller Sonderpfad."
 * Diese Liste ist die zweite Hälfte dieses Satzes. Sie wandelt keinen Wert in eine Regel um; das
 * geht je Feld nur mit einem Eingriff in `compose.ts` und ist ein Folgeticket.
 *
 * Gebaut nach dem Muster von `CONTRAST_EXCEPTIONS` und `INVENTORY_EXCLUSIONS`: ein Datum im Paket
 * statt einer Zeile im Test, und ein Gate in beide Richtungen (`named-exceptions.test.ts`). Jeder
 * Sonderwert jeder Fixture muss hier mit gleichem Wert stehen, und kein Eintrag darf auf einen Wert
 * zeigen, den die Fixture nicht mehr trägt.
 *
 * ## Abgrenzung: Sonderwert oder Eingabe
 *
 * Maßstab: **Ein Feld aus `BodyLabels` ist ein Sonderwert, wenn es einen Wert überschreibt, den
 * der Motor sonst aus Konstante, Profil oder Regel ableitet, und wenn es für ein einzelnes Zeichen
 * festgelegt ist.** Inhalte und Darstellungsschalter sind Eingabe.
 *
 * Sonderwerte (`SPECIAL_VALUE_FIELDS`, acht Felder):
 *
 * - `centerCapHeightMm` überschreibt den Normgrad 4,87 mm aus `compose.ts`.
 * - `centerBaselineFromBodyBottomMm` überschreibt die Grundlinie des Körperprofils.
 * - `centerAnchorFromBodyLeftMm` überschreibt den mittigen Anker auf der Körpermitte.
 * - `centerBoxMarginMm` überschreibt den globalen 1-mm-Rand. Nach eigenem Feldkommentar ist das
 *   „keine Quellmessung und kein Auto-Fit", also eine Modellierungsentscheidung je Zeichen. Gerade
 *   deshalb steht der Wert hier: sonst wäre diese Entscheidung unsichtbar.
 * - `topLeftMetrics`, `aboveLeftMetrics` und `bottomRightMetrics` überschreiben die vermessenen
 *   Profildefaults ihrer Zone als vollständiger Satz.
 * - `inBodyInk` überschreibt die aus der Körperfüllung abgeleitete Tinte (`bodyLabelInk()`). Der
 *   Feldkommentar nennt sie „an der Quelle vermessene Tinte", das technische Review von Anhang N
 *   spricht vom „gemessenen inBodyInk-Vertrag".
 *
 * Eingabe (`INPUT_FIELDS`), bewusst **nicht** gelistet:
 *
 * - die Beschriftungstexte `center`, `bottomLeft`, `bottomCenter`, `bottomRight`, `topLeft`,
 *   `aboveLeft`, `belowRight`, `surfaceBelowLeft` und `surfaceBelowRight`. Sie sind der Inhalt
 *   des Zeichens und kein Maß.
 * - `topLeftLines`. Der Wert ist ebenfalls Text, nur als Paar (`['GW-San', '50']`). Den
 *   kleineren, gemeinsam vermessenen Schriftgrad trägt das Körperprofil, nicht das Rezept.
 * - `accessibilityMode`. Der Schalter wählt nur das Vokabular der Beschreibung („Opt-in für
 *   quellenoffene Läufe, deren fachliche Rolle nicht belegt ist"). Er überschreibt keine
 *   abgeleitete Geometrie und keine Farbe.
 *
 * Das Gate prüft auch diese Abgrenzung. Jedes Feld aus `BodyLabels` gehört genau einer der beiden
 * Mengen an, zur Übersetzungszeit über den Typ und zur Laufzeit über alle 279 Fixtures. Ein später
 * hinzugefügtes Feld fällt deshalb auf. Es kann nicht still weder gelistet noch ausgenommen sein.
 *
 * ## Herkunft der Einträge
 *
 * Die Menge ist zur Laufzeit gezählt: 105 Einträge an 78 Fixtures (bis LFH-786 50 an 37). Sie ist
 * nicht per Textsuche geschätzt. Das betrifft vor allem I.2.1 bis I.2.3: sie teilen die Konstante
 * `I_2_TOP_LEFT_METRICS`, die eine Suche nach Zahlen nicht findet. Die Werte stehen hier
 * trotzdem als Literale. Nur so prüft das Gate eine Gleichheit und nicht die Fixture gegen sich
 * selbst.
 *
 * `foundAt` ist die Zeile, in der die Fixture das Feld setzt. `rationale` ist die Begründung, die
 * am Fundort oder am Feld steht. Sie ist übernommen und nicht erfunden, und `rationaleAt` nennt,
 * wo sie steht. Wo der Fundort **keine** Begründung trägt, sagt der Eintrag das ausdrücklich und
 * verweist auf den Test, der den Wert festhält. Auch das ist ein Befund.
 */

/** Felder aus `BodyLabels`, die je Fixture einen abgeleiteten Wert überschreiben. */
export const SPECIAL_VALUE_FIELDS = [
  'centerCapHeightMm',
  'centerBaselineFromBodyBottomMm',
  'centerAnchorFromBodyLeftMm',
  'centerBoxMarginMm',
  'topLeftMetrics',
  'aboveLeftMetrics',
  'bottomRightMetrics',
  'inBodyInk',
] as const satisfies readonly (keyof BodyLabels)[];

/** Felder aus `BodyLabels`, die Eingabe sind: Texte und der Beschreibungsschalter. */
export const INPUT_FIELDS = [
  'center',
  'bottomLeft',
  'bottomCenter',
  'bottomRight',
  'topLeft',
  'aboveLeft',
  'belowRight',
  'surfaceBelowLeft',
  'surfaceBelowRight',
  'topLeftLines',
  'accessibilityMode',
] as const satisfies readonly (keyof BodyLabels)[];

export type SpecialValueField = (typeof SPECIAL_VALUE_FIELDS)[number];
export type InputField = (typeof INPUT_FIELDS)[number];

/**
 * Übersetzungszeitliche Vollständigkeit der Abgrenzung: jedes Feld aus `BodyLabels` ist entweder
 * Sonderwert oder Eingabe, keines beides. Ein neues Feld bricht hier den Build.
 */
type Unclassified = Exclude<keyof BodyLabels, SpecialValueField | InputField>;
type DoublyClassified = Extract<SpecialValueField, InputField>;
const CLASSIFICATION_IS_COMPLETE: [Unclassified, DoublyClassified] extends [never, never]
  ? true
  : never = true;
void CLASSIFICATION_IS_COMPLETE;

export type GrammarFixtureKey = keyof typeof GRAMMAR_FIXTURES;

interface NamedExceptionOf<Field extends SpecialValueField> {
  /** Schlüssel der Fixture in `GRAMMAR_FIXTURES`. */
  readonly fixture: GrammarFixtureKey;
  /** Feld aus `BodyLabels`. */
  readonly field: Field;
  /** Der Sonderwert, literal festgenagelt; das Gate vergleicht ihn tief mit der Fixture. */
  readonly value: NonNullable<BodyLabels[Field]>;
  /** Referenzabschnitt, an dem der Wert vermessen ist. */
  readonly section: string;
  /** Begründung, übernommen vom Fundort oder vom Feldkommentar. */
  readonly rationale: string;
  /**
   * Wo die Begründung steht: `pfad:zeile` oder `pfad:von–bis`, relativ zur Wurzel des Repos. In
   * `recipes.test.ts` steht statt einer Zeile der Testname, weil sich die Zeilen dort laufend
   * verschieben.
   */
  readonly rationaleAt: string;
  /** Zeile, in der die Fixture das Feld setzt, `pfad:zeile`, relativ zur Wurzel des Repos. */
  readonly foundAt: string;
}

/** Eine benannte Ausnahme: je (Fixture, Feld) genau ein Eintrag. */
export type NamedException = { [Field in SpecialValueField]: NamedExceptionOf<Field> }[SpecialValueField];

const E = 'packages/conformance/src/recipes-anhang-e.ts';
const F = 'packages/conformance/src/recipes-anhang-f.ts';
const I = 'packages/conformance/src/recipes-anhang-i.ts';
const N = 'packages/conformance/src/recipes-anhang-n.ts';
const TAXONOMY = 'packages/schema/src/taxonomy.ts';
const PROFILES = 'packages/core/src/layout/profiles.ts';
const RECIPES_TEST = 'packages/conformance/src/recipes.test.ts';
const RECIPES_FILE = 'packages/conformance/src/recipes.ts';
const C_FF = 'packages/conformance/src/recipes-anhang-c/fire-fighting.ts';
const C_HRL = 'packages/conformance/src/recipes-anhang-c/height-rescue-lifting.ts';
const C_CL = 'packages/conformance/src/recipes-anhang-c/command-logistics.ts';
const C_CTW = 'packages/conformance/src/recipes-anhang-c/cbrn-transport-water.ts';
const C_AP = 'packages/conformance/src/recipes-anhang-c/assistance-power.ts';

function exception<Field extends SpecialValueField>(
  fixture: GrammarFixtureKey,
  field: Field,
  value: NonNullable<BodyLabels[Field]>,
  foundAt: string,
  rationale: string,
  rationaleAt: string,
): NamedExceptionOf<Field> {
  // Der Abschnitt ist der Schlüssel ohne Darstellung: `C.2.14#alternative` gehört zu C.2.14.
  return { fixture, field, value, section: fixture.split('#')[0]!, rationale, rationaleAt, foundAt };
}

// --- Gemeinsame Begründungen, je einmal übernommen -------------------------------------------

const E2_CAP_HEIGHT =
  'Anhang E.2 setzt seine mittigen Kürzel nicht durchgehend im Normgrad; neun Läufe sind kleiner ' +
  'gesetzt. „Es gibt keine Auslöseregel, und das ist gemessen, nicht offen": nur drei der neun ' +
  'bräuchten die Verkleinerung, eine Breitenschwelle ist widerlegt. Am 21.09.2026 als je-Zeichen-' +
  'Wert bestätigt (docs/decisions/2026-09-20-zonenmodell-als-daten.md, Punkt 6, Option A). ';
const E2_CAP_HEIGHT_AT = `${TAXONOMY}:753–772; ${E}:862–867`;

const F2_TOP_LEFT =
  'Drei gemeinsam erforderliche Quellenmaße für einen einzelnen topLeft-Lauf, am in Pfade ' +
  'umgewandelten Quellenlauf abgelesen; der Anker ist aus linker Tintenkante und dem Seitenlager ' +
  'von Einsatzzeichen Sans zurückgerechnet (ESZ-144). Kein Auto-Fit und keine Stilkennung. ';

const N_INK =
  'Schwarzer Quellenlauf im Körper statt der aus der Körperfüllung abgeleiteten Tinte; „die ' +
  'schwarzen Quellenläufe von N.1.2 bis N.1.5 werden über den gemessenen inBodyInk-Vertrag ' +
  'gerendert und bestehen den Kontrastvertrag ohne neue Ausnahme".';
const N_INK_AT = `${TAXONOMY}:604–609; packages/conformance/src/coverage-manifest.ts:416–418`;

const C_INK =
  'Schwarzer Quellenlauf auf Feuerwehrrot statt der aus der Körperfüllung abgeleiteten Tinte. Das ' +
  'Drucktoken ist „schwarz wie die Quelle in Referenz und accessible-light und nur im Drucktheme ' +
  'weiß“: mit `schwarz` entstünde im Drucktheme (rot #666666) 3,657:1 gegen die Textschwelle.';
const C_INK_AT = `${TAXONOMY}:575–581; ${RECIPES_FILE}:311–317`;

const C_1_5_FZ =
  'Der Lauf „FZ-“ steht links in der Formation: Tintenkanten x 2,6137…11,6804, Grundlinie y 18,0, ' +
  '8 mm über der Unterkante, Versalhöhe 4,8694 wie der Normlauf. Der Anker 6 mm ab der linken ' +
  'Körperkante ist aus dem Rasterabgleich gewählt (0,38 % Fläche) und am Formationsprofil als ' +
  'vermessener Anker geführt (ESZ-18). ';
const C_1_5_FZ_AT = `${RECIPES_FILE}:135–137; ${PROFILES}:288–296`;

const C_1_12_ATF =
  'Unter der kleinen Zange steht „ATF“ mittig auf Grundlinie y 24,0, 2 mm über der Unterkante, ' +
  'Versalhöhe 4,8693 (ESZ-18).';

const C_2_25_P =
  'Das „P“ steht zwischen den Klammern und ist das „P“ aus C.1.8, auf 0,5995 verkleinert: ' +
  'Grundlinie y 23,0 (3 mm über der Unterkante 26), Versalhöhe 2,9192 mm; der Anker liegt bei ' +
  'x 21,4615 + 1,3968 × 0,5995 = 22,299, also 21,3 mm ab der linken Körperkante. ';
const C_2_25_ALT_P =
  'Das „P“ im Normgrad auf Grundlinie y 24,0, 2 mm über der Unterkante. Nicht ganz mittig: es ' +
  'ist das „P“ aus C.1.8, um (+0,5002|−1,9998) verschoben; sein Anker liegt bei x 16,5, 15,5 mm ' +
  'ab der linken Körperkante. ';

const I_2_TOP_LEFT =
  'Kürzel oben links an I.2.1 bis I.2.3, an der Referenz abgelesen: Versalhöhe 2,919 mm (W, ' +
  'flachfüßig), Grundlinie 6,25 mm unter der Körperoberkante; Anker aus der Tintenkante des G ' +
  'abzüglich Seitenlager von Einsatzzeichen Sans zurückgerechnet (1,51 mm rechts der ' +
  'Körperkante, ESZ-144 nachgerechnet). Geteilt über die Konstante I_2_TOP_LEFT_METRICS.';
const I_2_TOP_LEFT_AT = `${I}:263–274`;

const I_G_CENTER =
  'Der Textlauf steht auf y = 10,0 mm; seine „aus dem einzigen versalen S idealisierte" ' +
  'Versalhöhe beträgt 2,5 mm. Idealisiert, nicht als Einzelwert gemessen.';
const I_G_CENTER_CAP =
  I_G_CENTER + ' Gesetzt sind seit LFH-585 2,45 mm. Nachgemessen (ESZ-144) misst die Referenz ' +
  '2,43 mm (S 2,517 mm hoch, m 1,735 mm); 2,45 mm ist damit Referenzhöhe. Einsatzzeichen Sans ' +
  'läuft dort rund 4 % breiter als die Referenz und hält knapp 1 mm Luft zur Körperkontur.';
const I_G_CENTER_AT = `${I}:198–204`;

const I_G_BOX_MARGIN =
  'Laut Feldkommentar „keine Quellmessung und kein Auto-Fit": die für den konkreten, bereits ' +
  'vermessenen Lauf „Strömungsrettung" erforderliche Ausgabebox, 0,5 mm statt des globalen ' +
  '1-mm-Rands. Modellierungsentscheidung je Zeichen.';
const I_G_BOX_MARGIN_AT = `${TAXONOMY}:623–627`;

const I_F_WITHOUT_RATIONALE =
  'Am Fundort ohne Begründung; der Teilslicekommentar sagt nur „vier literale Formationen". ' +
  'Festgehalten ist allein die Wirkung: Lauf „Öl" auf y = 10,55 mm mit Versalhöhe 3 mm.';
const I_F_WITHOUT_RATIONALE_AT = `${I}:144; ${RECIPES_TEST}, describe „Anhang I, Teilslice I-f (I.1.13 bis I.1.16)"`;

const I_5_ABOVE_LEFT =
  'Am Fundort nur als Teil der „drei Personenzeichen mit eigener 26-mm-Rautenfassung" ' +
  'eingeführt; der Test hält die „gemessene Above-left-Textlage" und die daraus abgeleitete ' +
  'Schriftgröße fest.';
const I_5_ABOVE_LEFT_AT = `${I}:510; ${RECIPES_TEST}, Test „%s hält die gemessene Above-left-Textlage fest"`;

/**
 * Alle benannten Ausnahmen der 279 Fixtures. Reihenfolge: je Anhang, darin je Fixture und Feld in
 * Quelltextreihenfolge.
 */
export const NAMED_EXCEPTIONS: DeepReadonly<NamedException[]> = deepFreeze<NamedException[]>([
  // --- Anhang C (LFH-786): Läufe auf Feuerwehrrot, Anker des „P“ ------------------------------
  exception('C.1.5', 'centerAnchorFromBodyLeftMm', 6, `${RECIPES_FILE}:147`,
    C_1_5_FZ + 'Hier gilt der Anker.', `${C_1_5_FZ_AT}; ${TAXONOMY}:636–641`),
  exception('C.1.5', 'centerBaselineFromBodyBottomMm', 8, `${RECIPES_FILE}:148`,
    C_1_5_FZ + 'Hier gilt die Grundlinie.', `${C_1_5_FZ_AT}; ${TAXONOMY}:642–646`),
  exception('C.1.5', 'inBodyInk', 'koerperlauf-kontrast', `${RECIPES_FILE}:149`, C_INK, C_INK_AT),
  exception('C.1.6', 'inBodyInk', 'koerperlauf-kontrast', `${RECIPES_FILE}:163`, C_INK, C_INK_AT),
  exception('C.1.8', 'centerBaselineFromBodyBottomMm', 3, `${RECIPES_FILE}:185`,
    'Schwarzes „P“ auf Grundlinie y 26,0 bei Körperunterkante 29,0 des Staffelkörpers, also 3 mm ' +
    'darüber. Am Fundort als Referenzablesung vermerkt.',
    `${RECIPES_FILE}:184; ${TAXONOMY}:618–621`),
  exception('C.1.8', 'inBodyInk', 'koerperlauf-kontrast', `${RECIPES_FILE}:185`, C_INK, C_INK_AT),
  exception('C.1.10', 'inBodyInk', 'koerperlauf-kontrast', `${RECIPES_FILE}:210`, C_INK, C_INK_AT),
  exception('C.1.12', 'centerBaselineFromBodyBottomMm', 2, `${RECIPES_FILE}:237`,
    C_1_12_ATF, `${RECIPES_FILE}:226–227; ${TAXONOMY}:642–646`),
  exception('C.1.12', 'inBodyInk', 'koerperlauf-kontrast', `${RECIPES_FILE}:237`, C_INK, C_INK_AT),
  exception('C.2.1', 'inBodyInk', 'koerperlauf-kontrast', `${C_CL}:36`, C_INK, C_INK_AT),
  exception('C.2.1', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 8.75, anchorFromBodyLeftMm: 1.529336 },
    `${C_CL}:38`, F2_TOP_LEFT + 'Kürzel unter der schwarzen Kappe; gegen den Profildefault neu ' +
    'ist allein die Grundlinie, 2,0 mm tiefer, weil die Kappe bis 4,25 mm unter die Sehne reicht.',
    `${C_CL}:20–24; ${TAXONOMY}:674–698`),
  exception('C.2.2', 'inBodyInk', 'koerperlauf-kontrast', `${C_CL}:36`, C_INK, C_INK_AT),
  exception('C.2.2', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 8.75, anchorFromBodyLeftMm: 1.529336 },
    `${C_CL}:38`, F2_TOP_LEFT + 'Kürzel unter der schwarzen Kappe; gegen den Profildefault neu ' +
    'ist allein die Grundlinie, 2,0 mm tiefer, weil die Kappe bis 4,25 mm unter die Sehne reicht.',
    `${C_CL}:20–24; ${TAXONOMY}:674–698`),
  exception('C.2.3', 'inBodyInk', 'koerperlauf-kontrast', `${C_CL}:36`, C_INK, C_INK_AT),
  exception('C.2.3', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 8.75, anchorFromBodyLeftMm: 1.529336 },
    `${C_CL}:38`, F2_TOP_LEFT + 'Kürzel unter der schwarzen Kappe; gegen den Profildefault neu ' +
    'ist allein die Grundlinie, 2,0 mm tiefer, weil die Kappe bis 4,25 mm unter die Sehne reicht.',
    `${C_CL}:20–24; ${TAXONOMY}:674–698`),
  exception('C.2.4', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.5', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.6', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.7', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.8', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.9', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.10', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:77`, C_INK, C_INK_AT),
  exception('C.2.10', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 6.25, anchorFromBodyLeftMm: 1.529336 },
    `${C_FF}:79`, F2_TOP_LEFT + 'Lauf LF 20 KatS; gegen den Profildefault neu ist allein die ' +
    'Grundlinie, 0,5 mm höher. Die 0,03 mm des Ankers sind die Rundung des Defaults.',
    `${C_FF}:59–66; ${TAXONOMY}:674–698`),
  exception('C.2.11', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.12', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.13', 'inBodyInk', 'koerperlauf-kontrast', `${C_FF}:34`, C_INK, C_INK_AT),
  exception('C.2.14', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:27`, C_INK, C_INK_AT),
  exception('C.2.14#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:39`, C_INK, C_INK_AT),
  exception('C.2.15', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:50`, C_INK, C_INK_AT),
  exception('C.2.15#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:62`, C_INK, C_INK_AT),
  exception('C.2.16', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:73`, C_INK, C_INK_AT),
  exception('C.2.16#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:92`, C_INK, C_INK_AT),
  exception('C.2.17', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:103`, C_INK, C_INK_AT),
  exception('C.2.17#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:115`, C_INK, C_INK_AT),
  exception('C.2.20', 'inBodyInk', 'koerperlauf-kontrast', `${C_CTW}:28`, C_INK, C_INK_AT),
  exception('C.2.21', 'inBodyInk', 'koerperlauf-kontrast', `${C_CL}:53`, C_INK, C_INK_AT),
  exception('C.2.21#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_CL}:53`, C_INK, C_INK_AT),
  exception('C.2.22', 'inBodyInk', 'koerperlauf-kontrast', `${C_CL}:53`, C_INK, C_INK_AT),
  exception('C.2.22#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_CL}:53`, C_INK, C_INK_AT),
  exception('C.2.23', 'inBodyInk', 'koerperlauf-kontrast', `${C_CTW}:50`, C_INK, C_INK_AT),
  exception('C.2.23#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_CTW}:62`, C_INK, C_INK_AT),
  exception('C.2.24', 'inBodyInk', 'koerperlauf-kontrast', `${C_CTW}:73`, C_INK, C_INK_AT),
  exception('C.2.25', 'inBodyInk', 'koerperlauf-kontrast', `${C_CTW}:92`, C_INK, C_INK_AT),
  exception('C.2.25', 'centerAnchorFromBodyLeftMm', 21.3, `${C_CTW}:95`,
    C_2_25_P + 'validateSpec() akzeptiert den Anker nur an dem Profil, das ihn vermessen hat.',
    `${C_CTW}:76–82; ${TAXONOMY}:612–616`),
  exception('C.2.25', 'centerBaselineFromBodyBottomMm', 3, `${C_CTW}:96`,
    C_2_25_P + 'Hier gilt die Grundlinie.', `${C_CTW}:76–82; ${TAXONOMY}:618–621`),
  exception('C.2.25', 'centerCapHeightMm', 2.919225, `${C_CTW}:97`,
    C_2_25_P + 'Hier gilt die Versalhöhe statt des Normgrads 4,87 mm.',
    `${C_CTW}:76–82; ${TAXONOMY}:753–772`),
  exception('C.2.25#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_CTW}:117`, C_INK, C_INK_AT),
  exception('C.2.25#alternative', 'centerAnchorFromBodyLeftMm', 15.5, `${C_CTW}:119`,
    C_2_25_ALT_P + 'Hier gilt der Anker.', `${C_CTW}:101–106; ${TAXONOMY}:612–616`),
  exception('C.2.25#alternative', 'centerBaselineFromBodyBottomMm', 2, `${C_CTW}:120`,
    C_2_25_ALT_P + 'Hier gilt die Grundlinie.', `${C_CTW}:101–106; ${TAXONOMY}:618–621`),
  exception('C.2.26', 'inBodyInk', 'koerperlauf-kontrast', `${C_CTW}:132`, C_INK, C_INK_AT),
  exception('C.2.27', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:126`, C_INK, C_INK_AT),
  exception('C.2.27#alternative', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:138`, C_INK, C_INK_AT),
  exception('C.2.28', 'inBodyInk', 'koerperlauf-kontrast', `${C_HRL}:153`, C_INK, C_INK_AT),
  exception('C.2.30', 'inBodyInk', 'koerperlauf-kontrast', `${C_AP}:29`, C_INK, C_INK_AT),

  // --- Anhang E.2: gemessener Schriftgrad des mittigen Laufs --------------------------------
  exception('E.2.7', 'centerCapHeightMm', 4.3829, `${E}:1026`,
    E2_CAP_HEIGHT + 'Gemessen an der einzigen flachen Versalie des Laufs (T), 0,9001 des Normwerts.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1008`),
  exception('E.2.8', 'centerCapHeightMm', 4.3826, `${E}:1042`,
    E2_CAP_HEIGHT + 'Gemessen an R (n = 1), 0,9000 des Normwerts.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1029`),
  exception('E.2.12', 'centerCapHeightMm', 3.40995, `${E}:1113`,
    E2_CAP_HEIGHT + '0,7003 des Normwerts, einstimmig an M, W und L; ohne die Zahl treten 430 ' +
    'Tintenpixel aus der 28-mm-Box.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1099`),
  exception('E.2.13', 'centerCapHeightMm', 3.40995, `${E}:1132`,
    E2_CAP_HEIGHT + '0,7002 des Normwerts, gemessen an fünf der sechs flachen Versalien.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1116`),
  exception('E.2.16', 'centerCapHeightMm', 4.38273, `${E}:1201`,
    E2_CAP_HEIGHT + 'Mitte zweier eine Exportrundungsstufe auseinanderliegender Werte (L 4,382911; ' +
    'K, W 4,382558). Ohne die Zahl bleibt der Lauf in der Box und ist trotzdem 11 % zu groß.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1183`),
  exception('E.2.17', 'centerCapHeightMm', 4.38273, `${E}:1219`,
    E2_CAP_HEIGHT + 'Dieselbe 2:2-Bindung wie E.2.16. Dieser Lauf widerlegt die Breitenschwelle: ' +
    'bei voller Größe bräuchte er 27,16 mm und passte in die 28-mm-Box.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1204`),
  exception('E.2.19', 'centerCapHeightMm', 4.3829, `${E}:1255`,
    E2_CAP_HEIGHT + 'Gemessen an K und W; das F liegt eine Exportrundungsstufe darüber.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1239`),
  exception('E.2.20', 'centerCapHeightMm', 3.65125, `${E}:1271`,
    E2_CAP_HEIGHT + '0,7498 des Normwerts, einstimmig an allen vier flachen Versalien.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1258`),
  exception('E.2.21', 'centerCapHeightMm', 4.3826, `${E}:1286`,
    E2_CAP_HEIGHT + 'Einstimmig an M, K und W.',
    `${E2_CAP_HEIGHT_AT}; ${E}:1274`),

  // --- Anhang F.2: Metriksatz des Kürzels oben links -----------------------------------------
  exception('F.2.10', 'topLeftMetrics',
    { capHeightMm: 2.191447, baselineFromBodyTopMm: 5.249923, anchorFromBodyLeftMm: 0.521216 },
    `${F}:467`, F2_TOP_LEFT + 'Lauf BTKombi.', `${TAXONOMY}:677–701`),
  exception('F.2.11', 'topLeftMetrics',
    { capHeightMm: 2.191447, baselineFromBodyTopMm: 5.249923, anchorFromBodyLeftMm: 0.521216 },
    `${F}:485`, F2_TOP_LEFT + 'Lauf BTKombi, gleich F.2.10.', `${TAXONOMY}:677–701`),
  exception('F.2.12', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 6.249691, anchorFromBodyLeftMm: 1.010607 },
    `${F}:503`, F2_TOP_LEFT + 'Lauf GwBT.', `${TAXONOMY}:677–701`),
  exception('F.2.13', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 6.249691, anchorFromBodyLeftMm: 1.010607 },
    `${F}:522`, F2_TOP_LEFT + 'Lauf GwBT, gleich F.2.12.', `${TAXONOMY}:677–701`),
  exception('F.2.14', 'topLeftMetrics',
    { capHeightMm: 2.432746, baselineFromBodyTopMm: 5.249923, anchorFromBodyLeftMm: 1.00911 },
    `${F}:541`, F2_TOP_LEFT + 'Lauf GwLog.', `${TAXONOMY}:677–701`),
  exception('F.2.16', 'topLeftMetrics',
    { capHeightMm: 2.749893, baselineFromBodyTopMm: 6.749576, anchorFromBodyLeftMm: 1.462956 },
    `${F}:569`, F2_TOP_LEFT + 'Lauf 40.', `${TAXONOMY}:677–701`),
  exception('F.2.17', 'topLeftMetrics',
    { capHeightMm: 2.432746, baselineFromBodyTopMm: 5.749807, anchorFromBodyLeftMm: 0.774024 },
    `${F}:588`, F2_TOP_LEFT + 'Lauf BtlLKW.', `${TAXONOMY}:677–701`),

  // --- Anhang F.3: Kreisprofile, Metriksatz zwingend -----------------------------------------
  exception('F.3.3', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 1.000254, anchorFromBodyLeftMm: -2.984684 },
    `${F}:650`,
    'Der Lauf „UHS" beginnt 2,984684 mm links der Kreis-Hüllenkante und ist deshalb nur mit ' +
    'seinem vollständigen, gegen die ViewBox geprüften Metriksatz belegt. An den F.3-Kreisprofilen ' +
    'ist der Override zwingend.',
    `${F}:757–759; ${TAXONOMY}:677–685`),
  exception('F.3.4', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 1.000254, anchorFromBodyLeftMm: -2.984684 },
    `${F}:667`,
    'Derselbe außerhalb beginnende UHS-Lauf wie F.3.3.',
    `${F}:760–762; ${TAXONOMY}:677–685`),
  exception('F.3.5', 'topLeftMetrics',
    { capHeightMm: 2.749893, baselineFromBodyTopMm: -0.999746, anchorFromBodyLeftMm: -2.974002 },
    `${F}:685`,
    'Kreis um 2 mm abgesenkt; der teilweise oberhalb liegende Lauf „50" ist separat vermessen.',
    `${F}:763–765; ${TAXONOMY}:677–685`),
  exception('F.3.14', 'topLeftMetrics',
    { capHeightMm: 2.749893, baselineFromBodyTopMm: -0.999746, anchorFromBodyLeftMm: -2.974002 },
    `${F}:822`,
    'Kreis, Giebel und Lauf „500" verwenden dieselbe abgesenkte Fassung und denselben ' +
    'vollständigen Metriksatz wie der vermessene F.3.5-Beleg.',
    `${F}:885–887; ${TAXONOMY}:677–685`),

  // --- Anhang I.1: Formationen mit eigenem mittigen Lauf -------------------------------------
  exception('I.1.15', 'centerBaselineFromBodyBottomMm', 15.45, `${I}:176`,
    I_F_WITHOUT_RATIONALE, I_F_WITHOUT_RATIONALE_AT),
  exception('I.1.15', 'centerCapHeightMm', 3, `${I}:177`,
    I_F_WITHOUT_RATIONALE, I_F_WITHOUT_RATIONALE_AT),
  exception('I.1.16', 'centerBaselineFromBodyBottomMm', 15.45, `${I}:191`,
    I_F_WITHOUT_RATIONALE, I_F_WITHOUT_RATIONALE_AT),
  exception('I.1.16', 'centerCapHeightMm', 3, `${I}:192`,
    I_F_WITHOUT_RATIONALE, I_F_WITHOUT_RATIONALE_AT),
  exception('I.1.17', 'centerBaselineFromBodyBottomMm', 16, `${I}:219`,
    I_G_CENTER, I_G_CENTER_AT),
  exception('I.1.17', 'centerCapHeightMm', 2.45, `${I}:220`,
    I_G_CENTER_CAP, I_G_CENTER_AT),
  exception('I.1.17', 'centerBoxMarginMm', 0.5, `${I}:221`,
    I_G_BOX_MARGIN, I_G_BOX_MARGIN_AT),
  exception('I.1.18', 'centerBaselineFromBodyBottomMm', 16, `${I}:235`,
    I_G_CENTER, I_G_CENTER_AT),
  exception('I.1.18', 'centerCapHeightMm', 2.45, `${I}:236`,
    I_G_CENTER_CAP, I_G_CENTER_AT),
  exception('I.1.18', 'centerBoxMarginMm', 0.5, `${I}:237`,
    I_G_BOX_MARGIN, I_G_BOX_MARGIN_AT),

  // --- Anhang I.2: Wasserrettungs-Landfahrzeuge und -Anhänger --------------------------------
  exception('I.2.1', 'topLeftMetrics',
    { capHeightMm: 2.919, baselineFromBodyTopMm: 6.25, anchorFromBodyLeftMm: 1.51 },
    `${I}:288`, I_2_TOP_LEFT, I_2_TOP_LEFT_AT),
  exception('I.2.2', 'topLeftMetrics',
    { capHeightMm: 2.919, baselineFromBodyTopMm: 6.25, anchorFromBodyLeftMm: 1.51 },
    `${I}:299`, I_2_TOP_LEFT, I_2_TOP_LEFT_AT),
  exception('I.2.3', 'topLeftMetrics',
    { capHeightMm: 2.919, baselineFromBodyTopMm: 6.25, anchorFromBodyLeftMm: 1.51 },
    `${I}:310`, I_2_TOP_LEFT, I_2_TOP_LEFT_AT),
  exception('I.2.5', 'centerAnchorFromBodyLeftMm', 8.24, `${I}:332`,
    'Quellenspezifischer x-Anker des Laufs „Tauchen"; der Test nennt ihn „aus der Quelle ' +
    'gemessen" (absolut x = 12,24 mm). validateSpec() akzeptiert ihn nur an dem Profil, das ' +
    'genau diesen Anker vermessen hat.',
    `${RECIPES_TEST}, Test „setzt I.2.5s Tauchen-Lauf auf den aus der Quelle gemessenen Anker x = 12,24 mm"; ${TAXONOMY}:612–616`),
  exception('I.2.5', 'centerBaselineFromBodyBottomMm', 14.5, `${I}:333`,
    'Am Fundort ohne Begründung; festgehalten ist allein die Wirkung (Grundlinie y = 11,5 mm).',
    `${RECIPES_TEST}, Test „setzt I.2.5s Tauchen-Lauf auf den aus der Quelle gemessenen Anker x = 12,24 mm"`),
  exception('I.2.5', 'centerCapHeightMm', 2.919, `${I}:334`,
    'Am Fundort ohne Begründung; festgehalten ist allein die Wirkung (Schriftgröße aus ' +
    'Versalhöhe 2,919 mm). Derselbe Wert wie I_2_TOP_LEFT_METRICS.',
    `${RECIPES_TEST}, Test „setzt I.2.5s Tauchen-Lauf auf den aus der Quelle gemessenen Anker x = 12,24 mm"`),
  exception('I.2.6', 'centerAnchorFromBodyLeftMm', 12.74, `${I}:350`,
    'Quellenspezifischer x-Anker des Laufs „Strömungsrettung" (absolut x = 16,74 mm, ESZ-145): ' +
    'Tintenmitte der Referenz 16,7881, abzüglich der Asymmetrie der eigenen Tinte (0,0518 rechts ' +
    'des Ankers). Die Tinte hält links 0,24 mm Luft zur Kontur statt 0,5 mm; Begründung am ' +
    'Anhängerprofil. validateSpec() akzeptiert den Anker nur an dem Profil, das ihn führt.',
    `${RECIPES_TEST}, Test „setzt I.2.6s Strömungsrettungs-Lauf auf die Tintenmitte der Referenz x = 16,79 mm"; ${PROFILES}:217–243`),
  exception('I.2.6', 'centerBaselineFromBodyBottomMm', 14.327, `${I}:351`,
    'Am Fundort ohne Begründung; festgehalten ist allein die Wirkung (Grundlinie y = 11,673 mm).',
    `${RECIPES_TEST}, Test „setzt I.2.6s Strömungsrettungs-Lauf auf die Tintenmitte der Referenz x = 16,79 mm"`),
  exception('I.2.6', 'centerCapHeightMm', 2.191447, `${I}:352`,
    'Derselbe Wert wie der BTKombi-Lauf von F.2.10/F.2.11, am Fundort ohne Begründung; an der ' +
    'Referenz nachgemessen 2,19 mm (S 2,266 mm hoch, ESZ-144). Von LFH-585 bis ESZ-144 standen ' +
    '2,12 mm, weil Arimo 500 rund 3 % breiter lief. In Einsatzzeichen Sans misst der Lauf bei ' +
    '2,191447 mm 4,49 … 29,09 mm Tinte (seit ESZ-145 auf der Referenzmitte) und hält links ' +
    '0,24 mm Luft zur Kontur.',
    `${I}:338–355`),

  // --- Anhang I.3 und I.5 ---------------------------------------------------------------------
  exception('I.3.2', 'centerCapHeightMm', 4.1395, `${I}:385`,
    'Am Fundort ohne Begründung; der Test nennt sie die „einzigartige Schlauchboot-Kappenhöhe" ' +
    'und hält fest, dass die übrigen I.3-Läufe keine Kappenüberschreibung tragen.',
    `${RECIPES_TEST}, Test „hält die einzigartige Schlauchboot-Kappenhöhe und die sonst fehlenden Kappenüberschreibungen fest"`),
  exception('I.5.2', 'aboveLeftMetrics',
    { capHeightMm: 2.432746, anchorFromBodyLeftMm: -2, baselineFromBodyTopMm: -1.5 },
    `${I}:531`, I_5_ABOVE_LEFT, I_5_ABOVE_LEFT_AT),
  exception('I.5.3', 'aboveLeftMetrics',
    { capHeightMm: 2.919225, anchorFromBodyLeftMm: -2, baselineFromBodyTopMm: -1 },
    `${I}:549`, I_5_ABOVE_LEFT, I_5_ABOVE_LEFT_AT),

  // --- Anhang N: Fahrzeuge weiterer Träger ----------------------------------------------------
  exception('N.1.2', 'inBodyInk', 'schwarz', `${N}:31`, N_INK, N_INK_AT),
  exception('N.1.3', 'inBodyInk', 'schwarz', `${N}:45`, N_INK, N_INK_AT),
  exception('N.1.3', 'centerBaselineFromBodyBottomMm', 6.5, `${N}:47`,
    'Am Fundort ohne Begründung; der Anhangskommentar nennt nur die vermessenen ' +
    'Organisationsfarben.',
    `${N}:3–8`),
  exception('N.1.4', 'inBodyInk', 'schwarz', `${N}:61`, N_INK, N_INK_AT),
  exception('N.1.4', 'aboveLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: -1, anchorFromBodyLeftMm: -0.01 },
    `${N}:63`,
    'Am Fundort ohne Begründung. Laut Feldkommentar müssen Anker und abgeleitete Textbox in ' +
    'Profilbox und 32-mm-ViewBox bleiben.',
    `${N}:3–8; ${TAXONOMY}:710–712`),
  exception('N.1.4', 'bottomRightMetrics',
    {
      capHeightMm: 2.750245,
      baselineFromBodyTopMm: 13.000087,
      anchorFromBodyLeftMm: 21.99,
      boxLeftFromBodyLeftMm: 19.24,
      boxWidthMm: 5.5,
    },
    `${N}:69`,
    'Am Fundort ohne Begründung. Laut Feldkommentar ein „vollständiger, körperrelativer ' +
    'Metriksatz für einen einzeln vermessenen bottomRight-Lauf".',
    `${N}:3–8; ${TAXONOMY}:641–644`),
  exception('N.1.5', 'inBodyInk', 'schwarz', `${N}:90`, N_INK, N_INK_AT),
  exception('N.1.5', 'topLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: 7, anchorFromBodyLeftMm: 5.99 },
    `${N}:92`,
    '„Am Festflügel-Luftfahrzeug ist der vollständige Satz zwingend; dort ist kein unabhängiger ' +
    'Default für den Lauf belegt."',
    `${TAXONOMY}:684–685`),
  exception('N.1.6', 'aboveLeftMetrics',
    { capHeightMm: 2.919225, baselineFromBodyTopMm: -1, anchorFromBodyLeftMm: -0.01 },
    `${N}:111`,
    'Am Fundort ohne Begründung; derselbe Metriksatz wie N.1.4 (CH-53).',
    `${N}:3–8; ${TAXONOMY}:710–712`),
]);
