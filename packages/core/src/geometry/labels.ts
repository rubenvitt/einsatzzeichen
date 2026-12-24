import { TECHNICAL_BODY_MARK_IDS } from '@einsatzzeichen/schema';
import type {
  AdminLevelId,
  BodyMarkId,
  BodyVariantId,
  OrganizationId,
  PictogramDefinition,
  StrengthId,
  SymbolKind,
  SymbolSpec,
  TechnicalBodyMarkId,
  TechnicalHeadMarkId,
  UnitGroupingId,
  VehicleCategoryId,
} from '@einsatzzeichen/schema';
import { pictogram } from './pictograms/index.js';
import { functionRole } from './function-roles.js';

const KIND_LABELS: Record<SymbolKind, string> = {
  formation: 'Taktische Formation',
  person: 'Person',
  'vehicle-land': 'Landfahrzeug',
  'vehicle-air': 'Luftfahrzeug',
  'vehicle-water': 'Wasserfahrzeug',
  post: 'Funktionsstelle',
  building: 'Gebäude',
  container: 'Behälter, Ressource, Raum oder Funkgerät',
  area: 'Fläche',
  measure: 'Maßnahme',
  hazard: 'Gefahr',
  point: 'Konkreter Punkt',
  event: 'Ereignis',
  'spontaneous-helper': 'Spontanhelfende',
  trailer: 'Anhänger',
  'swap-loader-vehicle': 'Wechselladerfahrzeug',
  // Nach der Zeichnung benannt und nicht nach der Trinkwasseraufbereitungsanlage, für die
  // `E.2.26` sie verwendet: was diese Form fachlich bezeichnet, sagt die Datei nicht.
  'upright-rectangle': 'Hochkantrechteck',
  'circle-12': '12-mm-Kreis',
  'reduced-house': 'Reduzierte Hauskontur',
  'roll-off-loader': 'Wechsellader mit Abrollbehälter',
  'swap-container-carrier': 'Kraftfahrzeug mit Wechselbehälter',
  'roll-off-trailer': 'Anhänger mit Abrollbehälter',
  'swap-container-trailer': 'Anhänger mit Wechselbehälter',
  'roll-off-container': 'Abrollbehälter',
  'swap-container': 'Wechselbehälter',
  'swap-body': 'Wechselbrücke',
  'wheeled-container': 'Rollcontainer',
  'two-wheeler': 'Zweirad',
  'motorized-two-wheeler': 'Zweirad motorgetrieben',
};

/** Öffentlich, weil die Dokumentationswebsite dasselbe Vokabular anzeigt wie die
 * Vorlesebeschreibung — eine zweite Liste dort liefe auseinander. */
export const ORGANIZATION_LABELS: Record<OrganizationId, string> = {
  feuerwehr: 'Feuerwehr',
  thw: 'Technisches Hilfswerk',
  'fuehrung-leitung': 'Führung und Leitung',
  polizei: 'Polizei',
  bundeswehr: 'Bundeswehr',
  'sonstige-gefahrenabwehr': 'Sonstige Gefahrenabwehr',
  'zivile-einheiten': 'Zivile Einheiten',
  hilfsorganisation: 'Hilfsorganisation',
};

/** Öffentlich aus demselben Grund wie `ORGANIZATION_LABELS`. */
export const STRENGTH_LABELS: Record<StrengthId, string> = {
  trupp: 'Trupp',
  staffel: 'Staffel',
  gruppe: 'Gruppe',
  zug: 'Zug',
};

/** @deprecated Seit ESZ-112 (7.4) mit den technischen Kopfmarken: `UNIT_GROUPING_LABELS`. */
export const TECHNICAL_HEAD_MARK_LABELS = Object.freeze({
  'single-vertical-bar': 'Einzelner Vertikalbalken',
  'double-vertical-bar': 'Zwei Vertikalbalken',
} satisfies Record<TechnicalHeadMarkId, string>);

/**
 * Öffentlich aus demselben Grund wie `ORGANIZATION_LABELS`. Benannt nach dem Verbandsgrad aus
 * 5.5, nicht nach der Organisationsbezeichnung („Bereitschaft"), die die Kapiteldateien führen.
 */
export const UNIT_GROUPING_LABELS = Object.freeze({
  'verband-i': 'Verband I',
  'verband-ii': 'Verband II',
  'verband-iii': 'Verband III',
} satisfies Record<UnitGroupingId, string>);

/** Öffentlich aus demselben Grund wie `ORGANIZATION_LABELS`. */
export const ADMIN_LEVEL_LABELS: Record<AdminLevelId, string> = {
  gemeinde: 'Gemeinde',
  kreis: 'Kreis',
  bezirk: 'Bezirk',
  bundesland: 'Bundesland',
  nationalstaat: 'Nationalstaat',
  'europaeische-union': 'Europäische Union',
};

/** Öffentlich aus demselben Grund wie `ORGANIZATION_LABELS`. */
export const VEHICLE_CATEGORY_LABELS: Record<VehicleCategoryId, string> = {
  'kfz-kategorie-1': 'Kraftfahrzeugkategorie 1',
  'kfz-kategorie-2': 'Kraftfahrzeugkategorie 2',
  'kfz-kategorie-3': 'Kraftfahrzeugkategorie 3',
  amphibienfahrzeug: 'Amphibienfahrzeug',
  kettenfahrzeug: 'Kettenfahrzeug',
  schienenfahrzeug: 'Schienenfahrzeug',
  // Nach der Zeichnung benannt: „von PKW/LKW gezogen" wäre an drei der vier E.2-Anhänger falsch.
  'anhaenger-ein-rad': 'Anhänger mit einem Rad',
  'anhaenger-zwei-raeder': 'Anhänger mit zwei Rädern',
};

/**
 * Neutrale Vorlesetexte aller technischen Körpermarken. Der vollständige Record macht neue IDs
 * zum Typfehler, bis ihre nicht-semantische Beschreibung ausdrücklich ergänzt ist.
 */
export const TECHNICAL_BODY_MARK_LABELS = Object.freeze({
  'formation-solid-cap-3mm': 'Schwarze Formationskappe, 3 mm hoch',
  'formation-solid-cap-3.7mm-three-hole-row':
    'Schwarze Formationskappe, 3,7 mm hoch, mit drei Löchern in einer Reihe',
  'formation-solid-cap-4mm-three-hole-row':
    'Schwarze Formationskappe, 4 mm hoch, mit drei Löchern in einer Reihe',
  'formation-water-rescue-compact':
    'Kompakte Wasserrettungsmarke mit Doppelwelle und scharfkantigem Rautenring',
  'formation-water-rescue-lower-zone':
    'Kompakte Wasserrettungsmarke in der unteren Formationszone',
  'formation-hooked-crossed-disks-over-lowered-wave-diamond':
    'Gekreuzte Scheibenstäbe mit unteren Klammern über zwei Wellen und einer Raute',
  'ring-7mm-offset-down-1mm': 'Ring 7 mm, Mittelpunkt 1 mm unter Körpermitte',
  'chevron-over-opposed-triangles': 'Winkel über gegenüberliegenden Dreiecken',
  'ring-6-5mm-offset-down-2mm-with-roof': 'Ring 6,5 mm mit Dach und eingeschriebenem Dreieck',
  'top-center-rect-0-5x0-6mm': 'Rechteck 0,5 × 0,6 mm oben mittig',
  'air-winch-chevron-diamond': 'Winschform aus Pfeilwinkel und Raute',
  'ring-6mm-offset-down-3mm-four-way-stem':
    'Ring 6 mm mit Vierwegeform und unterem Gabelsteg',
  'ring-5mm-offset-down-3mm-eight-spokes':
    'Ring 5 mm mit acht Speichen, 3 mm nach unten versetzt',
  'circle-patient-staging-arrows': 'Geteilter Kreis mit Doppelpfeil im oberen Feld',
  'circle-collection-arrow': 'Waagerechter Pfeil mit kleinem Ring',
  'circle-staging-frame-arrow': 'Oben gewölbter Rahmen mit Pfeil und kleinem Ring',
  'circle-staging-frame': 'Oben gewölbter geschlossener Rahmen',
  'circle-staging-frame-quadrants-arrows':
    'Viergeteilter gewölbter Rahmen mit unterem Doppelpfeil',
  'circle-diamond-arrow': 'Geteilte Raute mit Anschlag und Rechtspfeil',
  'circle-cross-ring': 'Geteilter Kreis mit Ring und Diagonalkreuz',
  'circle-double-arrow-lower-v':
    'Senkrechter Stamm mit oberem Doppelpfeil und unterem V',
  'circle-information-stem': 'Gefüllter Punkt über gefülltem senkrechtem Stamm',
  'circle-transport-diamond-arrows':
    'Raute mit zwei inneren Diagonalen, Anschlag und Rechtspfeil',
  'circle-transport-diamond-wheels-arrows':
    'Raute mit zwei Ringen, Anschlag und Rechtspfeil',
  'circle-two-waves-diamond': 'Zwei Wellenlinien über einer Raute',
  'circle-diagonal-double-arrow-offset-bowl':
    'Diagonaler Doppelpfeil neben einer nach rechts versetzten Schale',
  'circle-wide-bowl': 'Breite Schale',
  // Auffindbar unter dem Ortszeichen, das sie trägt; die Kennung bleibt rein geometrisch.
  'circle-solid-cap-4mm': 'Leitstelle (Kappe): schwarze Kreiskappe, 4 mm hoch',
  'land-horizontal-blade-bent-upright': 'Waagerechte Leiste mit geknickter senkrechter Stütze',
  'ring-5mm-offset-down-3-5mm-eight-spokes':
    'Ring 5 mm mit acht Speichen, 3,5 mm nach unten versetzt',
  'air-quartering-up-arrow-box': 'Luftfahrzeugteilung mit Aufwärtspfeil und Rechteck',
  'air-horizontal-left-chevron': 'Waagerechte Linie mit linksweisendem Winkel',
  'air-rising-diagonal': 'Ansteigende Diagonale im Luftfahrzeugrumpf',
  'spontaneous-helper-collection-arrow': 'Vierblattmarke mit Ring und Rechtspfeil',
  'spontaneous-helper-contact-double-arrow': 'Vierblattmarke mit Doppelpfeil',
  'formation-two-waves-diamond': 'Zwei Wellenlinien über einer Raute in der Formationshülle',
  'formation-opposed-triangles-top':
    'Zwei gegenüberliegende Dreiecke in der oberen Formationszone',
  'formation-chevron-top': 'Gefüllter Winkel in der oberen Formationszone',
  'track-chevron-top': 'Gefüllter Winkel in der oberen Zone des Kettenfahrzeugs',
  'formation-chevron-18mm-over-notched-line':
    'Gefüllter Winkel, 18 mm breit, über einer Linie mit Kerbe',
  'formation-chevron-18mm': 'Gefüllter Winkel, 18 mm breit, mittig in der Formation',
  'formation-two-high-waves-diamond': 'Zwei hohe Wellen über einer Raute in der Formation',
  'land-solid-cap-4.25mm': 'Schwarze Kappe unter dem Dach des Landfahrzeugs',
  'double-wave-inner-diamond-8mm': 'Doppelwelle mit Innenraute (8 mm)',
  'inset-hull-wheel-pair': 'Radpaar in der eingesenkten Wasserfahrzeughülle',
  'h-veterinary-decontamination':
    'Veterinär-V mit kompakter Tierdekontaminationsmarke unten links',
  'h-veterinary-slaughter':
    'Veterinär-V mit Schlacht- und Untersuchungsmarke unten links',
  'trailer-water-rescue': 'Zwei Wellenlinien über einer Raute',
  'trailer-diving': 'Doppelwelle mit kleiner Raute',
  'trailer-boat-hull': 'Schwarzer Bootsrumpf mit weißem Innenraum',
} satisfies Record<TechnicalBodyMarkId, string>);

const TECHNICAL_BODY_MARK_ID_SET = new Set<string>(TECHNICAL_BODY_MARK_IDS);

function isTechnicalBodyMarkId(mark: BodyMarkId): mark is TechnicalBodyMarkId {
  return TECHNICAL_BODY_MARK_ID_SET.has(mark);
}

export function symbolKindLabel(kind: SymbolKind): string {
  return KIND_LABELS[kind];
}

/**
 * Bezeichnungen für Auswahl und Suche, wo der Vorlesetext allein die Form nicht auffindbar macht
 * (2. Oktober 2026). Der 12-mm-Kreis ist fachlich eine Stelle (F.3 Platzzeichen, D.2 Ortszeichen,
 * Leitstelle), heißt im Vorlesetext aber nach seiner Zeichnung; der bleibt unverändert, weil er in
 * der Beschreibung jedes Kreiszeichens steht.
 */
const KIND_CHOICE_LABELS: Partial<Record<SymbolKind, string>> = {
  post: 'Funktionsstelle (14-mm-Kreis)',
  'circle-12': 'Stelle (12-mm-Kreis)',
};

/** Bezeichnung einer Grundzeichenart in einer Auswahl; sonst wie `symbolKindLabel`. */
export function symbolKindChoiceLabel(kind: SymbolKind): string {
  return KIND_CHOICE_LABELS[kind] ?? KIND_LABELS[kind];
}

/**
 * Bezeichnungen der Körpervarianten für Auswahl und Suche (2. Oktober 2026). Bis dahin trug der
 * Baukasten hier die Kennung, weil der Katalog kein Register führte. Benannt wird, was die
 * Variante am Zeichen bedeutet oder zeigt, in den Worten der Quelle, wo sie eines hat
 * (F.3.5/F.3.14 „ortsgebunden“); die Kennung bleibt die geometrische.
 */
export const BODY_VARIANT_LABELS = Object.freeze({
  'raised-hull': 'angehobener Rumpf',
  'inset-hull': 'eingesenkter Rumpf',
  'foot-band': 'mit Fußband',
  'plain-wheel-pair': 'mit schlichtem Radpaar',
  'raised-gable': 'ortsgebunden (Giebel)',
  'inverted-hull-track': 'umgekehrter Rumpf mit Kette',
  'fixed-wing-hull': 'Starrflügler',
  'raised-circle-1mm': 'angehobener Kreis (Läufe darunter)',
  'compact-person-diamond-26mm': 'kompakte Personenraute (26 mm)',
  'compact-person-diamond-26mm-lowered-2mm': 'kompakte Personenraute, abgesenkt',
} satisfies Record<BodyVariantId, string>);

/** Semantische Langbeschreibung einer Komposition, unabhängig von ihrer Geometrie. */
export function describeSymbolSpec(spec: SymbolSpec): string {
  const parts = [`Grundzeichen: ${KIND_LABELS[spec.kind]}`];
  if (spec.organization !== undefined) {
    parts.push(`Organisation: ${ORGANIZATION_LABELS[spec.organization]}`);
  }
  if (spec.strength !== undefined) parts.push(`Stärke: ${STRENGTH_LABELS[spec.strength]}`);
  if (spec.technicalHeadMark !== undefined) {
    parts.push(`Technische Kopfmarke: ${TECHNICAL_HEAD_MARK_LABELS[spec.technicalHeadMark]}`);
  }
  // Der Verband steht an der Stelle der Kopfzone, an der vorher die gleich gezeichnete technische
  // Kopfmarke stand (LFH-577): die Bilder sind gleich, die Beschreibung nennt jetzt die Bedeutung.
  if (spec.unitGrouping !== undefined) {
    parts.push(`Verband: ${UNIT_GROUPING_LABELS[spec.unitGrouping]}`);
  }
  if (spec.administrativeLevel !== undefined) {
    parts.push(`Verwaltungsstufe: ${ADMIN_LEVEL_LABELS[spec.administrativeLevel]}`);
  }
  if (spec.functionRole !== undefined) {
    const definition = functionRole(spec.functionRole);
    parts.push(`Funktion: ${definition.title}`);
    parts.push(
      `Funktionskopf: ${definition.expectedHead === 'none'
        ? 'ohne'
        : definition.expectedHead === 'strength'
          ? 'Stärke'
          : 'Verwaltungsstufe'}`,
    );
    for (const run of definition.layout.roleRuns) {
      parts.push(`Funktionskürzel: ${run.content}`);
    }
    if (definition.layout.carrierRun !== undefined) {
      parts.push(`Trägerkürzel: ${definition.layout.carrierRun.content}`);
    }
  }
  if (spec.vehicleCategory !== undefined) {
    parts.push(`Fahrzeugkategorie: ${VEHICLE_CATEGORY_LABELS[spec.vehicleCategory]}`);
  }
  for (const capability of spec.capabilities ?? []) {
    parts.push(`Fähigkeit: ${pictogram(`capability.${capability}`).title}`);
  }
  // Randbündige Fachdienstzeichen tragen denselben Begriff wie die Boxfassung und werden für eine
  // Vorlesestimme deshalb gleich benannt — der Unterschied ist die Zeichnung, nicht die Sache. Der
  // Titel kommt aus demselben Piktogrammregister, damit beide Fassungen nicht auseinanderlaufen.
  // Aus demselben Grund steht `bodyMarkRenditions` (LFH-786) hier nicht: eine zweite Fassung
  // verschiebt oder vergrößert dieselbe Marke, sie trägt keine eigene Bedeutung. Haupt- und
  // Alternativdarstellung heißen für eine Vorlesestimme gleich; unterscheiden sie sich fachlich,
  // dann über ihre Beschriftung, und die steht weiter unten.
  for (const mark of spec.bodyMarks ?? []) {
    if (isTechnicalBodyMarkId(mark)) {
      parts.push(`Technische Körpermarke: ${TECHNICAL_BODY_MARK_LABELS[mark]}`);
    } else {
      parts.push(`Fachdienst: ${pictogram(`capability.${mark}`).title}`);
    }
  }
  // Zustände und Tendenz (LFH-577) mit dem Titel ihrer Zeichnung aus Kapitel 5.8 — derselbe
  // Begriff wie beim eigenständigen Zustandszeichen. Der Titel der Tendenz nennt das Wort bereits
  // („Tendenz steigend"), er steht deshalb ohne Vorsatz.
  for (const state of spec.states ?? []) {
    parts.push(`Zustand: ${pictogram(`state.${state}`).title}`);
  }
  if (spec.tendency !== undefined) parts.push(pictogram(`state.${spec.tendency}`).title);
  if (spec.designation !== undefined) parts.push(`Bezeichnung: ${spec.designation}`);
  // Die Beschriftungen tragen bei Anhang E die gesamte fachliche Unterscheidung — ohne sie sind
  // E.1.1 und E.1.7 dasselbe blaue Rechteck. Sie gehören deshalb in die Beschreibung, die
  // Bildschirmleser vorlesen, und nicht nur ins Bild. Die Zonennamen sind ausgeschrieben statt
  // als `center`/`bottomLeft` durchgereicht: eine Vorlesestimme sagt „Kürzel", nicht „center".
  //
  // `belowRight` steht hier gleichrangig neben `bottomRight`: die fünf Wasserfahrzeuge aus
  // Anhang E.2 setzen ihr Trägerkürzel unterhalb des Rumpfes statt in ihn hinein, und für eine
  // Vorlesestimme ist das derselbe Sachverhalt. Die Zone unterscheidet sich in der Lage und in
  // der Farbe, nicht in der Bedeutung — deshalb dasselbe Wort.
  //
  // Ausdrücklich **nicht** in der Liste: `centerCapHeightMm` und `topLeftMetrics`. Beides sind
  // Maßangaben und kein Text; Versalhöhe, Grundlinie oder Anker in der Vorlesebeschreibung wären
  // Rauschen. Die Liste ist deshalb explizit aufgezählt und nicht aus `Object.entries` erzeugt.
  const neutralZones = spec.labels?.accessibilityMode === 'neutral-zones';
  const zones: Array<[
    keyof NonNullable<SymbolSpec['labels']>,
    string,
    string,
  ]> = [
    // Oben links steht in Anhang F dasselbe, was Anhang E mittig setzt: das Kürzel der Einheit.
    // Deshalb dasselbe Wort — und deshalb zuerst, weil eine Vorlesestimme das Bild von oben nach
    // unten liest. Ohne diese Zeile fiele bei F-Rezepten der einzige Text aus der
    // Beschreibung, den das Bild zeigt: `F.1.9` und `F.1.11` wären dort nicht mehr zu
    // unterscheiden, obwohl sie „SEG" gegen „RettD" tragen.
    ['topLeft', 'Kürzel', 'Beschriftung im Körper'],
    ['center', 'Kürzel', 'Beschriftung im Körper'],
    ['bottomLeft', 'Zusatzkennzeichnung', 'Beschriftung im Körper'],
    ['bottomCenter', 'Zusatzkennzeichnung', 'Beschriftung im Körper'],
    ['bottomRight', 'Trägerkürzel', 'Beschriftung im Körper'],
    ['belowRight', 'Trägerkürzel', 'Beschriftung unterhalb des Körpers'],
  ];
  for (const [zone, legacyLabel, neutralLabel] of zones) {
    const value = spec.labels?.[zone];
    if (typeof value === 'string') {
      parts.push(`${neutralZones ? neutralLabel : legacyLabel}: ${value}`);
    }
  }
  if (spec.labels?.aboveLeft !== undefined) {
    const label = neutralZones ? 'Beschriftung oberhalb des Körpers' : 'Kürzel oberhalb';
    parts.push(`${label}: ${spec.labels.aboveLeft}`);
  }
  if (spec.labels?.topLeftLines !== undefined) {
    const label = neutralZones ? 'Beschriftung im Körper' : 'Kürzel zweizeilig';
    parts.push(`${label}: ${spec.labels.topLeftLines.join(' / ')}`);
  }
  // Diese unterste sichtbare Zone folgt allen bisherigen Läufen. Beide Seiten heißen bewusst
  // gleich: die Vorlesebeschreibung trägt den Inhalt, nicht seine geometrische Links-/Rechtslage.
  for (const zone of ['surfaceBelowLeft', 'surfaceBelowRight'] as const) {
    const value = spec.labels?.[zone];
    if (value !== undefined) {
      const label = neutralZones ? 'Beschriftung auf der Ausgabeoberfläche' : 'Zusatzangabe';
      parts.push(`${label}: ${value}`);
    }
  }
  return `${parts.join('. ')}.`;
}

export function describePictogram(definition: PictogramDefinition): string {
  return `Eigenständiges Piktogramm: ${definition.title}.`;
}
