import type { ColorToken } from './geometry.js';

/**
 * Körperform eines Zeichens. Die ersten vierzehn Werte sind die Grundzeichen aus Kapitel 1 der
 * BBK/BABZ-Empfehlung und stehen als `CatalogEntry` in `BASE_SYMBOLS`.
 *
 * **Die letzten fünf sind Körperformen ohne Kapitel-1-Abschnitt.** Die Zuschnittsnotiz zu
 * Anhang E.2 vom 11. August 2026 hat die ersten drei vorhergesagt; Anhang F.3 belegt den
 * eigenständigen 12-mm-Kreis und die reduzierte Hauskontur. Sie stehen bewusst **nicht** in
 * `BASE_SYMBOLS`: dessen Register ist
 * das Kapitel 1, und ein Eintrag dort verlangte einen Abschnitt, den diese Quellen nicht liefern.
 *
 * - `trailer` — Anhängerrumpf. Belegt an `5.1.2.1_Anhänger_allgemein.svg`; sein Füllpfad kommt in
 *   17 der 661 Referenzdateien byteidentisch vor (selbst gezählt).
 * - `swap-loader-vehicle` — Rumpf des Wechselladerfahrzeugs `E.2.15`. Genau 1 von 661.
 * - `upright-rectangle` — hochkantes Rechteck 26 × 28 mm von `E.2.26`. Genau 1 von 661. Nach der
 *   Zeichnung benannt und nicht nach der Trinkwasseraufbereitungsanlage: was die Form fachlich
 *   bezeichnet, sagt die Datei nicht.
 * - `circle-12` — Kreis mit Radius 12 mm aus 17 F.3-Zeichen (F.3.1–F.3.14 und
 *   F.3.17–F.3.19); bei `raised-gable` ist sein Mittelpunkt separat abgesenkt vermessen.
 * - `reduced-house` — reduzierte Hauskontur der beiden F.3-Zeichen Unterkunft und Krankenhaus.
 *   Die sichtbare Traufe ist ein separates Körperprimitiv, kein zweiter Körper.
 *
 * **Die acht Behälterformen aus Kapitel 5.1 (ESZ-117, 13.10.2026)** haben je einen eigenen
 * Abschnitt und je genau eine Belegdatei. Jede trägt eigene Maße; keine ist eine Verschiebung
 * einer anderen (`core/src/geometry/container-bodies.ts`):
 *
 * - `roll-off-loader` — Wechsellader mit Abrollbehälter, `5.1.1.8`.
 * - `swap-container-carrier` — Kraftfahrzeug mit Wechselbehälter, `5.1.1.9`.
 * - `roll-off-trailer` — Anhänger mit Abrollbehälter, `5.1.2.2`.
 * - `swap-container-trailer` — Anhänger mit Wechselbehälter, `5.1.2.3`.
 * - `roll-off-container` — Abrollbehälter, `5.1.3.1`.
 * - `swap-container` — Wechselbehälter, `5.1.3.2`.
 * - `swap-body` — Wechselbrücke, `5.1.3.3`.
 * - `wheeled-container` — Behälter, zieh- und schiebbar (Rollcontainer), `5.1.3.4`.
 *
 * **Die beiden Zweiräder aus Kapitel 3 (ESZ-142, 14.10.2026)** sind dieselben Zeichnungen wie die
 * Sonderformen `3.7` und `3.8` (`core/src/geometry/special-form-bodies.ts`), hier als Körper mit
 * Organisationsfarbe und Beschriftung. Beides ist an keiner Referenzdatei belegt und wird
 * abgeleitet (`docs/decisions/2026-10-14-esz-142-zweirad-als-koerperart.md`):
 *
 * - `two-wheeler` — Zweirad (Fahrrad), `3.7`.
 * - `motorized-two-wheeler` — Zweirad motorgetrieben (Kraftrad), `3.8`.
 */
export type SymbolKind =
  | 'formation'
  | 'person'
  | 'vehicle-land'
  | 'vehicle-air'
  | 'vehicle-water'
  | 'post'
  | 'building'
  | 'container'
  | 'area'
  | 'measure'
  | 'hazard'
  | 'point'
  | 'event'
  | 'spontaneous-helper'
  | 'trailer'
  | 'swap-loader-vehicle'
  | 'upright-rectangle'
  | 'circle-12'
  | 'reduced-house'
  | 'roll-off-loader'
  | 'swap-container-carrier'
  | 'roll-off-trailer'
  | 'swap-container-trailer'
  | 'roll-off-container'
  | 'swap-container'
  | 'swap-body'
  | 'wheeled-container'
  | 'two-wheeler'
  | 'motorized-two-wheeler';

/**
 * Eine **zweite, in der Quelle belegte Zeichnung desselben Grundzeichens** — keine zweite
 * Grundzeichenart.
 *
 * `raised-hull` ist eine an der jeweiligen Art separat vermessene angehobene Rumpfform. Am
 * Wasserfahrzeug belegen sie die fünf Dateien `E.2.27` bis `E.2.31`. Gegenüber
 * `1.5_Wasserfahrzeug.svg` liegt er 1,0002 mm höher (Sehne auf y 7,9999 statt 9,0001) und ist um
 * den Faktor 0,999318 kleiner (Sehnenlänge 29,9794 gegen 29,9999 mm) — beides selbst vermessen.
 * Der Name beschreibt die **sichtbare** Differenz: die Anhebung, und die schafft genau den
 * Freiraum, in dem das blaue Trägerkürzel steht (1,0908 mm unter der Rumpfunterkante).
 *
 * **Warum eine Variante und keine eigene `SymbolKind`:** es ist fachlich dasselbe Grundzeichen,
 * und eine eigene Art bräuchte einen eigenen Abschnitt — der wäre 1.5, den `vehicle-water`
 * bereits beansprucht und gegen den es seit dem Teilslice E.2 selbst gegatet ist. Umgekehrt darf
 * `vehicle-water` nicht auf diese Maße geändert werden: es fiele dann gegen `1.5` um 2,8
 * Einheiten bei einer Toleranz von 0,01.
 *
 * F.2.6/F.2.7 belegen dieselbe Kennung am separat vermessenen, um 2 mm angehobenen
 * Luftfahrzeugrumpf; die Kennung erlaubt keine Übertragung der Maße zwischen den Arten.
 * `foot-band` bezeichnet ausschließlich ein schwarzes 3-mm-Fußband. Formation und
 * Landfahrzeug führen dafür getrennt vermessene Körperfassungen; die gemeinsame Kennung erlaubt
 * keine Übertragung ihrer übrigen Maße. `plain-wheel-pair` hält die zwei schlichten Radringe der
 * elf F.2-Landdarstellungen getrennt von `vehicleCategory`: das Bild gleicht Kategorie 1, die
 * Quelle belegt hier aber keine Kategorie-Semantik. `raised-gable` bezeichnet den F.3-Kreis
 * mit Mittelpunkt (16|18) und seinem separat vermessenen Giebel. Seine Quellgeometrie ist mit
 * J.3.2 identisch; die Kennung behauptet aber keine Standortsemantik und verwendet nicht dessen
 * abweichend approximierte bestehende Katalogfassung `stationBody(17, 11.5)`.
 * `inset-hull` ist ein vermessener, eingesenkter unterer Halbkreis für Wasserfahrzeuge aus
 * Anhang I.
 * `compact-person-diamond-26mm` und `compact-person-diamond-26mm-lowered-2mm` sind die zwei
 * getrennt vermessenen 26-mm-Personrauten aus I.5. Die zweite liegt ausschließlich 2 mm tiefer.
 */
export type BodyVariantId =
  | 'raised-hull'
  | 'inset-hull'
  | 'foot-band'
  | 'plain-wheel-pair'
  | 'raised-gable'
  | 'inverted-hull-track'
  | 'fixed-wing-hull'
  | 'raised-circle-1mm'
  | 'compact-person-diamond-26mm'
  | 'compact-person-diamond-26mm-lowered-2mm';

/** Organisationen nach Kapitel 2. Bestimmen die Körperfarbe. */
export type OrganizationId =
  | 'feuerwehr'
  | 'thw'
  | 'fuehrung-leitung'
  | 'polizei'
  // `bundespolizei` entfiel mit LFH-586: Die Bundespolizei gehört zur Polizei (Tafel 2.5).
  | 'bundeswehr'
  | 'sonstige-gefahrenabwehr'
  | 'zivile-einheiten'
  | 'hilfsorganisation';

/** Taktische Stärke nach Kapitel 5.4. Bestimmt die Kopfzone. */
export type StrengthId = 'trupp' | 'staffel' | 'gruppe' | 'zug';

/** Verwaltungsstufen nach Kapitel 5.7. */
export type AdminLevelId =
  | 'gemeinde'
  | 'kreis'
  | 'bezirk'
  | 'bundesland'
  | 'nationalstaat'
  | 'europaeische-union';

/**
 * Verbände nach Kapitel 5.5, belegt durch die Referenzdateien
 * `5.5.1–5.5.3_Bereitschaft (Verband I–III).svg`. Die Kennungen benennen den Verbandsgrad und
 * nicht die Organisationsbezeichnung. Seit LFH-577 trägt `SymbolSpec.unitGrouping` den Wert.
 * Verband I und II sind am Formationskörper vermessen (`core/src/geometry/unit-groupings.ts`);
 * Verband III zeigt kein Original am Körper und bleibt nicht vermessen.
 */
export type UnitGroupingId = 'verband-i' | 'verband-ii' | 'verband-iii';

/**
 * Funktionsträger aus Anhang D.1, D.3 und D.4, je mit vermessener Festfassung. Dazu kommt als
 * letzte Kennung `leader`, die Führungskraft ohne Kürzel (ESZ-116): Raute und schwarze Kappe,
 * die alle Führungskräfte in D.3 und D.4 tragen, ohne eigenes Original und darum stets
 * abgeleitet gezeichnet.
 */
export const FUNCTION_ROLE_IDS = Object.freeze([
  'disaster-control-command',
  'technical-incident-command-evacuation',
  'incident-command',
  'incident-section-command-north',
  'incident-subsection-command',
  'technical-incident-command-group',
  'fire-service-readiness-command-group',
  'technical-incident-commander',
  'incident-commander',
  'lead-emergency-physician',
  'organizational-incident-commander',
  'incident-section-commander',
  'incident-subsection-commander',
  'fire-service-platoon-commander',
  'technical-platoon-commander',
  'medical-platoon-commander',
  'operational-unit-platoon-commander',
  'care-platoon-commander',
  'care-group-commander',
  'rapid-response-group-commander',
  'district-control-center-director',
  'district-fire-chief',
  'hazard-response-director',
  'hazard-response-forces-director',
  'international-relief-operation-director',
  'leader',
] as const);

export type FunctionRoleId = (typeof FUNCTION_ROLE_IDS)[number];

/**
 * Fahrzeugkategorien nach Kapitel 5.1 — die Fahrwerkszone, die ein Zeichen unterhalb seines
 * Körpers trägt.
 *
 * **Die beiden Anhängerfahrwerke sind nach der Zeichnung benannt und nicht nach dem Quellbegriff,
 * und das ist gemessen begründet.** Die Quelle nennt sie „von PKW gezogen" (`5.1.2.4`, ein Rad)
 * und „von LKW gezogen" (`5.1.2.5`, zwei Räder). Diese Begriffe als IDs zu vergeben, hieße an
 * drei von vier E.2-Anhängern etwas zu behaupten, was die Datei nicht sagt:
 *
 * - `E.2.22_Anhänger Grundzeichen.svg` trägt die **Ein-Rad**-Form (Innenring
 *   15,5000/26,2505/19,5001/30,2503, selbst vermessen) — obwohl es das Grundzeichen ist;
 * - `5.1.2.1_Anhänger_allgemein.svg` trägt **überhaupt kein Rad** (selbst nachgemessen: seine
 *   Strichebene führt drei Teilpfade, keiner davon ein Ring);
 * - `E.2.23_Anhänger Netzersatzanlage_von LKW gezogen.svg` trägt die **Ein-Rad**-Form, obwohl
 *   sein Name „von LKW gezogen" sagt.
 *
 * Damit ist die Gleichung „ein Rad = von PKW gezogen" aus der Quelle selbst widerlegt. Gezählt
 * sind **Räder**, keine Achsen; ob ein Anhänger mit einem Rad fachlich etwas anderes bezeichnet
 * als einer mit zweien, entscheidet eine fachkundige Person und nicht diese Datei.
 */
export type VehicleCategoryId =
  | 'kfz-kategorie-1'
  | 'kfz-kategorie-2'
  | 'kfz-kategorie-3'
  | 'amphibienfahrzeug'
  | 'kettenfahrzeug'
  | 'schienenfahrzeug'
  | 'anhaenger-ein-rad'
  | 'anhaenger-zwei-raeder';

/** Fähigkeiten nach Kapitel 4 in verbindlicher Kapitelreihenfolge. */
export const CAPABILITY_IDS = Object.freeze([
  'cbrn-protection',
  'cbrn-detection',
  'decontamination',
  'water-environmental-damage-control',
  'drinking-water-treatment',
  'radioactive-materials',
  'biological-materials',
  'chemical-materials',
  'care',
  'psychosocial-emergency-care',
  'pastoral-care',
  'temporary-accommodation-resting',
  'temporary-accommodation-seating',
  'fire-fighting',
  'service-water',
  'foam-agent',
  'solid-extinguishing-agent',
  'gaseous-extinguishing-agent',
  'respiratory-protection',
  'reconnaissance',
  'biological-location',
  'technical-location',
  'recovery',
  'rescue-portable-ladders',
  'rescue-aerial-ladder',
  'rescue-articulated-boom',
  'watercraft-operations',
  'mountain-rescue',
  'special-height-depth-rescue',
  'water-rescue',
  'medical-service',
  'nursing',
  'intensive-care',
  'physician',
  'patient-transport',
  'hospital',
  'water-hazard-control',
  'excavation',
  'lighting',
  'ventilation',
  'air-extraction',
  'explosive-ordnance-clearance',
  'hand-tools',
  'forklift-lifting',
  'crane-lifting',
  'lifting-loads-persons',
  'lifting-clearing',
  'remote-manipulation',
  'chainsaw',
  'pumping',
  'mechanized-clearing',
  'safety',
  'blasting',
  'technical-assistance',
  'transport',
  'door-opening',
  'overcoming-height-differences',
  'securing',
  'optical-warning',
  'loudspeaker-warning',
  'siren-warning',
  'water-conveyance',
  'water-retention',
  'load-pulling',
  'container-resource',
  'fuels-consumables',
  'bridge',
  'temporary-bridge-construction',
  'waste-disposal',
  'maintenance',
  'sandbag',
  'sandbag-filling',
  'washing-facility',
  'toilet-facility',
  'power-supply',
  'drinking-water',
  'catering',
  'meal-preparation',
  'rapid-deployment-tent',
  'frame-tent',
  'information-communications',
  'veterinary',
  'slaughter-culling',
  'chicken',
  'horse',
  'cattle',
  'sheep',
  'pig',
] as const);

export type CapabilityId = (typeof CAPABILITY_IDS)[number];

/**
 * Rein geometrische Körpermarken ohne behauptete Kapitel-4-Bedeutung. Sie schließen die
 * zentralen F-Zeichnungen, deren sichtbare Form aus der Referenz messbar ist, deren
 * fachlicher Begriff aber nicht belegt ist. Die IDs beschreiben deshalb ausschließlich Maße und
 * Gestalt. Sie sind weder `CapabilityId` noch Ersatz für ein noch ausstehendes Domain-Review.
 *
 * Jede Fassung ist an genau einem Körper-/Variantenkontext vermessen. In jedem anderen Kontext
 * überträgt der Motor sie seit dem 2. Oktober 2026 hüllenrelativ und vermerkt das als Ableitung;
 * die Kennung selbst behauptet keine fachliche Übertragbarkeit.
 */
export const TECHNICAL_BODY_MARK_IDS = Object.freeze([
  'ring-7mm-offset-down-1mm',
  'chevron-over-opposed-triangles',
  'ring-6-5mm-offset-down-2mm-with-roof',
  'top-center-rect-0-5x0-6mm',
  'air-winch-chevron-diamond',
  'ring-6mm-offset-down-3mm-four-way-stem',
  'ring-5mm-offset-down-3mm-eight-spokes',
  'circle-patient-staging-arrows',
  'circle-collection-arrow',
  'circle-staging-frame-arrow',
  'circle-staging-frame',
  'circle-staging-frame-quadrants-arrows',
  'circle-diamond-arrow',
  'circle-cross-ring',
  'circle-double-arrow-lower-v',
  'circle-information-stem',
  'circle-transport-diamond-arrows',
  'circle-transport-diamond-wheels-arrows',
  'circle-two-waves-diamond',
  'circle-diagonal-double-arrow-offset-bowl',
  'circle-wide-bowl',
  'formation-solid-cap-3mm',
  'formation-solid-cap-3.7mm-three-hole-row',
  'formation-solid-cap-4mm-three-hole-row',
  'formation-water-rescue-compact',
  'h-veterinary-decontamination',
  'h-veterinary-slaughter',
  'land-horizontal-blade-bent-upright',
  'ring-5mm-offset-down-3-5mm-eight-spokes',
  'air-quartering-up-arrow-box',
  'air-horizontal-left-chevron',
  'air-rising-diagonal',
  'spontaneous-helper-collection-arrow',
  'spontaneous-helper-contact-double-arrow',
  'inset-hull-wheel-pair',
  'formation-two-waves-diamond',
  'formation-water-rescue-lower-zone',
  'formation-hooked-crossed-disks-over-lowered-wave-diamond',
  'formation-opposed-triangles-top',
  'formation-chevron-top',
  'double-wave-inner-diamond-8mm',
  'trailer-water-rescue',
  'trailer-diving',
  'trailer-boat-hull',
  'track-chevron-top',
  // D.2.5 Leitstelle (2. Oktober 2026): die Kappe als technische Körpermarke.
  'circle-solid-cap-4mm',
  // ESZ-143: die Drohnenwinkel aus C.1.13 und C.1.14, je an ihrem Original vermessen.
  'formation-chevron-18mm-over-notched-line',
  'formation-chevron-18mm',
  // ESZ-18: Wellen und Raute der Tauchergruppe C.1.15, am Original vermessen.
  'formation-two-high-waves-diamond',
  // ESZ-18: die Kappe der Führungsfahrzeuge C.2.1 bis C.2.3, am Original vermessen.
  'land-solid-cap-4.25mm',
] as const);

export type TechnicalBodyMarkId = (typeof TECHNICAL_BODY_MARK_IDS)[number];
export type BodyMarkId = CapabilityId | TechnicalBodyMarkId;

/** Zustände nach Kapitel 5.8 in verbindlicher Kapitelreihenfolge. */
export const STATE_IDS = Object.freeze([
  'tactical-rescue',
  'tactical-attack',
  'tactical-defense',
  'tactical-retreat',
  'flooded-area',
  'water-ingress-hazard',
  'hazardous-substances',
  'radioactivity-hazard',
  'electrical-energy-hazard',
  'mineral-oil-hazard',
  'explosion-hazard',
  'explosive-ordnance-hazard',
  'suspected-situation',
  'acute-situation',
  'activity-slightly-increased-outage-up-to-25-percent',
  'activity-moderately-increased-outage-up-to-50-percent',
  'activity-significantly-increased-outage-up-to-75-percent',
  'activity-strongly-increased-total-outage',
  'tendency-rising',
  'tendency-unchanged',
  'tendency-falling',
  'damaged',
  'partially-destroyed',
  'destroyed',
  'incipient-fire',
  'developed-fire',
  'fully-developed-fire',
  'sick-animal',
  'contaminated-animal',
  'dead-animal',
  'weather-sunny',
  'weather-cloudy',
  'weather-cloud-cover-four-eighths',
  'weather-foggy',
  'weather-rainy',
  'weather-hailing',
  'weather-thunderstorm',
  'weather-snowing',
  'weather-temperature',
  'weather-windy',
  'person-uninjured',
  'person-affected',
  'person-injured',
  'person-injured-triage-category',
  'person-injured-transport-priority',
  'person-contaminated',
  'person-dead',
  'person-missing',
  'person-in-water-danger',
  'person-in-distress',
  'person-rescued',
  'person-to-be-transported',
  'person-in-transport',
  'person-transported',
  'person-needing-special-care',
  'person-care-dependent',
  'person-mobility-impaired',
  'route-closed',
  'one-way-traffic',
  'route-difficult-to-pass',
  'route-impassable',
] as const);

export type StateId = (typeof STATE_IDS)[number];

/**
 * Die drei Tendenzen aus 5.8.3. Sie stehen als Werte in `STATE_IDS`, gehören an einem Zeichen
 * aber in das eigene Feld `SymbolSpec.tendency` und nicht in `states` (Entscheidung des
 * Eigentümers vom 29.09.2026).
 */
export type TendencyId = Extract<StateId, 'tendency-rising' | 'tendency-unchanged' | 'tendency-falling'>;

/** IuK-Zeichen nach Anhang J in verbindlicher Kapitelreihenfolge. */
export const COMMS_IDS = Object.freeze([
  'voice',
  'voice-radio',
  'voice-radio-dmo',
  'voice-radio-tmo',
  'sds-dmo',
  'sds-tmo',
  'voice-radio-dmo-repeater',
  'data-transmission',
  'fax-transmission',
  'image-transmission',
  'livestream-transmission',
  'satellite-voice',
  'satellite-data',
  'directional-radio',
  'half-duplex-operation',
  'duplex-operation',
  'telecom-device',
  'base-station',
  'mobile-base-station',
  'gateway',
  'repeater',
  'handheld-radio-terminal',
  'mobile-radio-terminal',
  'fixed-radio-terminal',
  'active-paging-radio-terminal',
  'antenna',
  'cable-construction',
  'radio',
  'transitions',
  'telephone-exchange',
  'telephone-exchange-voip',
  'router',
  'switch',
  'server',
  'access-point',
  'wan',
  'firewall',
  'printer',
  'connection-length',
  'pickup-point',
  'connection-point',
  'connection-crossing',
  'distributor',
  'distributor-with-surge-protection',
  'cable-temporary',
  'fiber-temporary',
  'network-cable-temporary',
  'twisted-pair-count',
] as const);

/**
 * IuK-Zeichen der Altsystematik ohne Nachfolger in Anhang J (ESZ-137): DLRG DV 102 von 2011
 * (SKK-Empfehlungen 2010, Quelle `skk-2010`), Kapitel 8.5 Fernschreiben und 8.6
 * Festbildübertragung. Anhang J hat die analogen Dienste gestrichen; das Lagekarten-Altpaket
 * bot sie an, und Bestandsdaten tragen sie. Getrennt von `COMMS_IDS`, weil jene Liste den
 * Anhang J vollständig und nur ihn abbildet; der ID-Raum `comms.*` ist derselbe.
 */
export const LEGACY_COMMS_IDS = Object.freeze([
  'teleprinter-transmission',
  'still-image-transmission',
] as const);

export type LegacyCommsId = (typeof LEGACY_COMMS_IDS)[number];

export type CommsId = (typeof COMMS_IDS)[number] | LegacyCommsId;

/**
 * Schadenszeichen nach den Anhängen K (Bauwerksschäden) und L (Deichverteidigung), in
 * verbindlicher Kapitelreihenfolge — erst K.1 bis K.18, dann L.1 bis L.10.
 *
 * **Zwei Anhänge, ein ID-Raum.** Das ist keine nachträgliche Zusammenlegung, sondern die
 * Aufteilung, die `pictogram.ts` seit D.0 als Vertrag führt: `DamageId` deckt K und L ab,
 * `WildfireId` allein M. Beide Anhänge beschreiben denselben Gegenstand — einen Schaden an einem
 * Bauwerk, den ein Erkundungstrupp in eine Lagekarte einträgt; ein Deich ist dabei nichts anderes
 * als ein sehr langes Bauwerk. Getrennte Räume hätten eine Grenze behauptet, die die Zeichen
 * selbst nicht ziehen.
 */
export const DAMAGE_IDS = Object.freeze([
  'room-blocked',
  'room-damaged',
  'half-room-damaged',
  'room-damaged-swallow-nest',
  'room-filled',
  'room-filled-fine-debris',
  'room-filled-layered',
  'room-filled-water',
  'slip-surface',
  'layering',
  'edge-debris',
  'upper-floors',
  'middle-floors',
  'lower-floors',
  'timber-beam-ceiling',
  'girder-ceiling',
  'solid-slab-ceiling',
  'vaulted-ceiling',
  'imminent-overflow',
  'overflow',
  'local-through-flow',
  'through-flow',
  'local-undercutting',
  'undercutting',
  'slope-slippage',
  'outer-dyke-damage',
  'dyke-breach',
  'seepage-line-marker',
] as const);

export type DamageId = (typeof DAMAGE_IDS)[number];

/** Vegetationsbrandzeichen nach Anhang M in verbindlicher Kapitelreihenfolge. */
export const WILDFIRE_IDS = Object.freeze([
  'anchor-point',
  'lookout',
  'safety-zone',
  'spot-fire',
  'ground-fire',
  'acute-spot-fire',
  'peat-ground-fire',
  'crown-fire',
  'fire-spread-uphill',
  'fire-spread-downhill',
  'water-extraction-point',
  'aerial-firefighting',
  'water-supply-operation',
  'water-supply-operation-vehicles',
] as const);

export type WildfireId = (typeof WILDFIRE_IDS)[number];

/**
 * Quellenvermessene Tinte eines Textlaufs innerhalb der Körperfläche.
 *
 * `koerperlauf-kontrast` (LFH-786) ist schwarz wie die Quelle in Referenz und accessible-light
 * und nur im Drucktheme weiß: für schwarze Läufe auf Feuerwehrrot, die im Druckgrau `#666666`
 * sonst die Textschwelle verfehlten (C.1.8 „P“). Die Ableitung aus der Körperfüllung
 * (`bodyLabelInk()`) erzeugt diesen Wert nie; er steht nur dort, wo ein Rezept ihn setzt.
 */
export type BodyLabelInk = 'schwarz' | 'weiss' | 'koerperlauf-kontrast';

/**
 * Beschriftungen **im** Körper, in den drei Zonen, die Anhang E belegt. Die Zonen sind nach
 * ihrer Lage benannt und nicht nach einer Bedeutung: vermessen ist die Position, nicht die
 * Semantik. Anhang E legt in `center` das Kürzel der Einheit („B", „ENT", „Öl"), in
 * `bottomRight` das Trägerkürzel („THW") und in `bottomLeft` eine Zusatzkennzeichnung
 * („A" für Typ A, „ASH" für Abstützsystem Holz) — dass diese Zuordnung über Anhang E hinaus
 * gilt, behauptet dieser Typ nicht.
 *
 * Getrennt von `SymbolSpec.designation`: das trägt den Textlauf **unterhalb** des Körpers
 * (`role: 'foot'`, schwarz auf der Oberfläche, Slice vom 9. August 2026). Die 37 Zeichen aus
 * E.1 setzen keinen einzigen Text unterhalb ihres Körpers; beide Zonen bestehen deshalb
 * nebeneinander, statt dass eine die andere umdeutet.
 */
export interface BodyLabels {
  /**
   * Opt-in für quellenoffene Läufe, deren fachliche Rolle nicht belegt ist. Der neutrale Modus
   * beschreibt ausschließlich ihre geometrische Zone; fehlt er, bleiben alle historisch
   * eingeführten Kürzel-/Trägerbezeichnungen byteidentisch.
   */
  readonly accessibilityMode?: 'neutral-zones';
  /**
   * Explizite, an der Quelle vermessene Tinte aller gesetzten Läufe **im** Körper. Fehlt sie,
   * leitet `bodyLabelInk()` die Tinte unverändert aus der Körperfüllung ab. Läufe oberhalb oder
   * auf der Ausgabeoberfläche gehören nicht zu diesem Override.
   */
  readonly inBodyInk?: BodyLabelInk;
  readonly center?: string;
  /**
   * Quellenspezifischer x-Anker eines mittigen Laufs, von der linken Körperkante gerechnet.
   * Die Angabe ist kein automatisches Ausrichten: `validateSpec()` akzeptiert sie ausschließlich
   * an dem Profil, das genau diesen Anker vermessen hat.
   */
  readonly centerAnchorFromBodyLeftMm?: number;
  /**
   * Individuell vermessener Abstand der mittigen Grundlinie von der Körperunterkante. Der
   * vollständige abgeleitete Textlauf muss innerhalb der dafür vermessenen Körperhülle bleiben.
   */
  readonly centerBaselineFromBodyBottomMm?: number;
  /**
   * Individueller symmetrischer Rand der zugesicherten mittigen `boxMm` gegen die Körperhülle.
   * Das ist keine Quellmessung und kein Auto-Fit: der Wert beschreibt die für den konkreten,
   * bereits vermessenen Lauf erforderliche Ausgabebox. Ohne Angabe bleibt der globale
   * 1-mm-Rand unverändert.
   */
  readonly centerBoxMarginMm?: number;
  readonly bottomLeft?: string;
  /**
   * Unten mittig im Körper, mit profilabhängiger Grundlinie. Die Formation einschließlich
   * `formation/foot-band` verwendet den an F.1.18 und F.1.20 gemessenen Abstand von 2,0 mm über
   * der Körperunterkante (absolut y = 24,0 mm). G.3.5 belegt für `circle-12/foot-band` einen
   * eigenen Abstand von 6,0 mm (absolut y = 22,0 mm). Beide Läufe sind um x = 16,0 mm zentriert
   * und verwenden den Schriftgrad der unteren Zonen. Profile ohne eingetragene `bottomCenter`-
   * Zone lehnt `compose()` fail-closed ab.
   */
  readonly bottomCenter?: string;
  readonly bottomRight?: string;
  /**
   * Vollständiger, körperrelativer Metriksatz für einen einzeln vermessenen `bottomRight`-Lauf.
   * Der waagerechte Anker liegt in diesem Vertrag mittig in der angegebenen Box; ohne das Objekt
   * bleiben Endanker, Grundlinie, Schriftgrad und Halbzonenbox unverändert.
   */
  readonly bottomRightMetrics?: {
    readonly capHeightMm: number;
    readonly baselineFromBodyTopMm: number;
    readonly anchorFromBodyLeftMm: number;
    readonly boxLeftFromBodyLeftMm: number;
    readonly boxWidthMm: number;
  };
  /**
   * Die **fünfte** Zone: linksbündig im oberen Bereich des Körpers. Anhang F setzt
   * dort sein Kürzel — „MTF", „SEG", „RettD", „10" —, weil die Fachdienstteilung
   * (`SymbolSpec.bodyMarks`) die Mitte belegt und ein mittiger Lauf über dem waagerechten Arm
   * des Kreuzes läge.
   *
   * **Gemessen an den neun beschrifteten Zeichen aus F.1.1 bis F.1.11** (eigene Vermessung,
   * 18. August 2026, Tinte der Typo-Ebene in Millimetern):
   *
   * | Größe | Messung |
   * |---|---|
   * | Grundlinie | 11,0 mm — maxY der flachfüßigen Glyphen (`M`, `T`, `F`, `D`, `E`) |
   * | Versalhöhe | 2,9192 mm — derselbe Grad wie die beiden unteren Zonen |
   * | linke Tintenkante | 2,686 (`S`) · 2,762 (`1`) · 2,868 (`M`, `R`) · 2,186 (`5`) |
   *
   * **Der Anker ist zurückgerechnet, nicht abgelesen.** Die Tintenkante hängt von der linken
   * Seitenlage der ersten Glyphe ab; mit den Seitenlagern von Einsatzzeichen Sans (ESZ-144) ergibt
   * sich der Anker zu 2,533 (`M`), 2,529 (`R`), 2,535 (`S`) und 2,578 (`1`), mit Arimo waren es
   * 2,524, 2,498 und 2,442 — der Katalog bleibt auf 2,5 mm, 1,5 mm rechts der Körperkante. Der
   * fünfte ist `F.1.3` („5.000", Anker 1,939); er steht als Befund an seiner Manifestzeile.
   * F.1.12 erweitert die waagerechte Evidenz: „ÜMANV-S" überschreitet die Mittellinie sichtbar,
   * deshalb endet die deklarierte Box erst an der rechten Innenmarge des Körpers.
   */
  readonly topLeft?: string;
  /**
   * Drei **gemeinsam erforderliche Quellenmaße** für einen einzelnen `topLeft`-Lauf. Fehlt das
   * Objekt, gelten unverändert Schriftgrad, Grundlinie und Anker des Körperprofils. Es ist kein
   * Auto-Fit und keine Stilkennung: jede Zahl stammt aus dem jeweiligen, in Pfade umgewandelten
   * Quellenlauf. `compose()` akzeptiert den Override fail-closed am normalen und gebänderten
   * F.2-Landfahrzeug sowie zwingend an den beiden F.3-Kreisprofilen. Die Kreiswerte dürfen
   * negativ relativ zur Körperhülle sein, weil `UHS` und `50` sichtbar auf der weissen
   * Ausgabeoberfläche beginnen; sie werden stattdessen gegen die 32-mm-ViewBox geprüft.
   * Am Festflügel-Luftfahrzeug ist der vollständige Satz zwingend; dort ist kein unabhängiger
   * Default für den Lauf belegt. `plain-wheel-pair`, Formation und alle anderen Körperarten
   * behalten ihre eigenen vermessenen Defaults.
   *
   * Ablesung in 90,709 / 32 SVG-Einheiten pro Millimeter; Grundlinie aus flachfüßigen Glyphen,
   * Versalhöhe ohne runden Overshoot. Weil die Quelle nur Pfade speichert, ist der Anker aus der
   * linken Tintenkante und dem Seitenlager von Einsatzzeichen Sans zurückgerechnet (ESZ-144):
   *
   * | Quelle | Lauf | Versalhöhe | Grundlinie absolut / ab Körperoberkante | Tintenkante links | Anker absolut / ab linker Körperkante | Breite bis x=29 |
   * |---|---|---:|---:|---:|---:|---:|
   * | F.2.10 | `BTKombi` | 2,191447 | 10,999923 / 5,249923 | 1,775524 | 1,521216 / 0,521216 | 27,478784 |
   * | F.2.11 | `BTKombi` | 2,191447 | 10,999923 / 5,249923 | 1,775524 | 1,521216 / 0,521216 | 27,478784 |
   * | F.2.12 | `GwBT` | 2,919225 | 11,999691 / 6,249691 | 2,223903 | 2,010607 / 1,010607 | 26,989393 |
   * | F.2.13 | `GwBT` | 2,919225 | 11,999691 / 6,249691 | 2,223903 | 2,010607 / 1,010607 | 26,989393 |
   * | F.2.14 | `GwLog` | 2,432746 | 10,999923 / 5,249923 | 2,186861 | 2,009110 / 1,009110 | 26,990890 |
   * | F.2.16 | `40` | 2,749893 | 12,499576 / 6,749576 | 2,589026 | 2,462956 / 1,462956 | 26,537044 |
   * | F.2.17 | `BtlLKW` | 2,432746 | 11,499807 / 5,749807 | 2,056334 | 1,774024 / 0,774024 | 27,225976 |
   */
  readonly topLeftMetrics?: {
    readonly capHeightMm: number;
    readonly baselineFromBodyTopMm: number;
    readonly anchorFromBodyLeftMm: number;
  };
  /**
   * Linksbündiger Lauf vollständig oberhalb der Körperhülle. Belegt an F.2.7: `ITH` endet auf
   * Grundlinie y = 6 mm, zwei Millimeter oberhalb des Luftfahrzeugrumpfs aus Kapitel 1.
   */
  readonly aboveLeft?: string;
  /**
   * Vollständiger Metriksatz eines oberhalb links liegenden Laufs. Endlicher Anker und die aus
   * Versalhöhe/Grundlinie abgeleitete Textbox müssen in Profilbox und 32-mm-ViewBox bleiben.
   */
  readonly aboveLeftMetrics?: {
    readonly capHeightMm: number;
    readonly baselineFromBodyTopMm: number;
    readonly anchorFromBodyLeftMm: number;
  };
  /**
   * Zwei linksbündige Läufe im oberen linken Körperfeld. Belegt nur an F.2.8 (`GW-San` / `50`)
   * mit getrennten Grundlinien und kleinerem, gemeinsam vermessenem Schriftgrad.
   */
  readonly topLeftLines?: readonly [string, string];
  /**
   * Rechtsbündiger Lauf unterhalb des Körpers; Lage und Tinte sind körperprofilabhängig. Die
   * angehobenen Wasserfahrzeuge E.2.27 bis E.2.31 belegen die Tintenlage
   * 22,5379/24,0806/31,5778/26,9998 mm, die Füllung #003296 und die Versalhöhe 2,9192 mm
   * (selbst vermessen, in allen fünf Dateien gleich bis auf 0,0003 mm an der T-Glyphe von
   * E.2.28). Aus der rechten Tintenkante und dem vermessenen Seitenlager desselben `THW`-Laufs
   * ist der Anker x = 31,5512 mm zurückgerechnet. Das Profil zerlegt dieses Bild in 4,01 mm
   * vertikalen und 0,5618 mm horizontalen Abstand relativ zur Hülle; diese körperrelative Lesart
   * ist eine Modellierungsentscheidung und keine Quellenmessung der beiden Abstände. G.3.5
   * belegt davon unabhängig am `circle-12/foot-band` einen schwarzen Lauf 1,0 mm unter und
   * 3,0 mm rechts der Körperkante, also mit Anker und Grundlinie auf x = 31,0 / y = 29,0 mm.
   *
   * **Nicht dasselbe wie `bottomRight` mit anderer Farbe.** Der Lauf liegt vollständig unter dem
   * Rumpf: seine Oberkante 24,0806 mm steht 1,0908 mm unter der Rumpfunterkante 22,9898 mm. Ein
   * `bottomRight` setzte ihn weiß **in** den Rumpf — das ist ein anderes Bild, und kein Gate
   * meldete es (der Fingerprint sieht nur `role: 'body'`, die Rasterprüfung nur die selbst
   * deklarierte Box).
   *
   * **Auch nicht dasselbe wie `SymbolSpec.designation`.** Die Fußzone steht mittig, schwarz und
   * mit festem Schriftgrad 4 mm; dieser Lauf steht rechtsbündig, je Profil in Organisationsfarbe
   * oder Schwarz und im Schriftgrad der unteren Zonen.
   */
  readonly belowRight?: string;
  /** Schwarze Läufe auf der Ausgabeoberfläche unterhalb der Körperhülle. */
  readonly surfaceBelowLeft?: string;
  readonly surfaceBelowRight?: string;
  /**
   * **Gemessene Versalhöhe** des mittigen Laufs in Millimetern. Fehlt sie, gilt der Normwert aus
   * `compose.ts` (4,87 mm, an den 16 Dateien E.1.1 bis E.1.16 vermessen).
   *
   * Anhang E.2 setzt seine mittigen Kürzel **nicht** durchgehend im Normgrad. Selbst vermessen
   * (18. August 2026, Grundlinie 18,0 mm, Versalhöhe der ersten Versalie des Laufs): neun der 30
   * mittigen Läufe sind kleiner gesetzt — 4,3829 (E.2.7 „T", E.2.16 „L", E.2.17 „L", E.2.19 „F"),
   * 4,3826 (E.2.8 „R", E.2.21 „M"), 3,6513 (E.2.20 „F") und 3,4099 (E.2.12 „M", E.2.13 „M")
   * gegen den Normwert 4,8694 (E.2.1 „P").
   *
   * **Es gibt keine Auslöseregel, und das ist gemessen, nicht offen.** Von den neun bräuchten nur
   * drei die Verkleinerung, um in die 28-mm-Box zu passen; E.2.17 käme bei voller Größe auf
   * 27,2 mm und E.2.19 auf 17,2 mm. Eine Breitenschwelle ist damit widerlegt. Der Katalog trägt
   * deshalb je Zeichen die gemessene Zahl und behauptet keine Regel — genau die Bauart, die
   * `MEASURED_VEHICLE_CATEGORIES` für die Fahrwerke wählt.
   *
   * **Ablesevorschrift für den Nachbau:** die Grundlinie ist der maxY der **flachfüßigen**
   * Glyphen, nicht der häufigste und nicht der größte. Runde Glyphen (e, a, o, d) überschießen
   * sie um bis zu 0,08 mm; wer den häufigsten maxY nimmt, misst bei E.2.7 („Telelader", fünf
   * runde von neun Glyphen) 18,0763 statt 18,0001 und bekommt 4,4593 statt 4,3829.
   */
  readonly centerCapHeightMm?: number;
}

/** Semantische Beschreibung eines Zeichens. Eingabe des Kompositionsmotors. */
export interface SymbolSpec {
  kind: SymbolKind;
  /** Gemessene Funktionsfassung aus Anhang D; ohne Definition gibt es keinen Rueckfall. */
  functionRole?: FunctionRoleId;
  /**
   * Zweite belegte Zeichnung derselben Grundzeichenart. Fehlt sie, gilt die Zeichnung aus
   * Kapitel 1. Ein Wert, den die Art nicht führt, ist kein stiller Rückfall: `baseDrawing` wirft.
   */
  bodyVariant?: BodyVariantId;
  organization?: OrganizationId;
  /**
   * Quellenbelegte Körperfüllung ohne Organisationssemantik. Der Farbtoken steuert ausschließlich
   * die technische Fläche; nicht-farbliche Organisationssignaturen werden daraus nicht abgeleitet.
   * `validateSpec()` lehnt die gleichzeitige Angabe von `organization` fail-closed ab.
   */
  technicalFill?: ColorToken;
  /**
   * Weiße Innenkontur: Der Körper wird weiß gefüllt, und die Organisations- bzw. technische Farbe
   * liegt nur im Innenfeld, das 1 mm von der Körpermittellinie eingerückt ist. So zeichnet
   * Anhang E alle 68 Zeichen (THW und E.2.6); die Personenzeichen des THW aus Anhang D führen
   * die Kontur nicht. Setzt eine Füllfarbe voraus; das Innenfeld liefert der Katalog je Körperform.
   */
  whiteInnerContour?: true;
  strength?: StrengthId;
  administrativeLevel?: AdminLevelId;
  /**
   * Verband nach Kapitel 5.5 in der Kopfzone (LFH-577). Vermessen sind Verband I und II am
   * Formationskörper (ohne Variante und mit Fußband). Verband I und II ersetzen seit 8.0 auch die
   * früheren technischen Kopfmarken (`single-vertical-bar` → `verband-i`, `double-vertical-bar`
   * → `verband-ii`, ESZ-165), Strich für Strich dieselbe Zeichnung. Verband III und jeder andere
   * Körper lehnt `compose()` als nicht vermessen ab. Die Kopfzone trägt genau eine Angabe:
   * zusammen mit Stärke, Verwaltungsstufe oder Funktionsfassung meldet `validateSpec`
   * `head-zone-conflict`.
   */
  unitGrouping?: UnitGroupingId;
  vehicleCategory?: VehicleCategoryId;
  /**
   * Zustände nach Kapitel 5.8 an diesem Zeichen (LFH-577): 5.8.1, 5.8.2, 5.8.4, 5.8.5, 5.8.8 und
   * 5.8.9. Wetter (5.8.7) und Tierzustand (5.8.6) sind freistehende Zeichen, eine Tendenz (5.8.3)
   * gehört in `tendency` — alle drei lehnt `validateSpec` hier ab. Gezeichnet wird, was die
   * Referenz an einem Träger zeigt (`placeStates`): ein Personenzustand an der Person und die
   * Hinweise „?" und „!" an Person und Gefahr. Alles andere wirft `NotMeasuredError`.
   */
  states?: readonly StateId[];
  /**
   * Höchstens eine Tendenz aus 5.8.3 (Entscheidung des Eigentümers vom 29.09.2026), deshalb ein
   * Einzelwert und keine Liste. Kein Original zeigt eine Tendenz an einem Träger; `compose()` wirft
   * bis zu einem Beleg `NotMeasuredError`.
   */
  tendency?: TendencyId;
  /**
   * Fähigkeiten in der **Boxfassung**: die Einzeldarstellung aus Kapitel 4 im Körper. Seit dem
   * 2. Oktober 2026 an jeder Körperform: Hat das Paar aus Fähigkeit und Körperfassung eine
   * vermessene Körperfassung, zeichnet `compose()` die Fähigkeit in ihr wie unter `bodyMarks`;
   * sonst steht die Einzeldarstellung unverändert, wo sie nachweislich im Körper bleibt, und
   * wird andernfalls gleichmäßig ins Innenfeld eingepasst (Strich 0,5 mm, als Ableitung in
   * `Drawing.derivations` vermerkt). Mehrere Boxfähigkeiten stehen nebeneinander, in der
   * Reihenfolge des Bausteinregisters, nicht in Listenreihenfolge (ESZ-103).
   */
  capabilities?: readonly CapabilityId[];
  /**
   * Dieselben Fähigkeiten wie `capabilities`, aber in ihrer **randbündigen** Darstellung: das
   * Zeichen läuft über die volle Körperfläche statt in der Standardbox 4/8/24/16 mm zu stehen.
   * Anhang F trägt seine Fachdienstzeichen ausschließlich so — die Fachdienstteilung ist das
   * Kreuz auf den beiden Mittellinien des Körpers, von Kante zu Kante.
   *
   * **Warum ein zweites Feld und keine zweite Piktogrammdarstellung.** Eine Piktogrammdefinition
   * trägt eine feste Box; randbündig heißt aber „gegen die Hülle des platzierten Körpers", und
   * die ist je Körperform eine andere (Rechteck 30 × 20 mm, Landfahrzeugrumpf, Kreis). Zudem sind
   * die Maße der randbündigen Fassung **nicht** aus der Boxfassung skaliert: die Arztleiste misst
   * eigenständig 8 mm bei 10 mm im Kapitel-4-Zeichen, der Transportring r 5,5 statt r 7,0 (eigene
   * Vermessung an F.1.7, F.1.8 und 4.6.4/4.6.5, 18. August 2026). Die Zeichnung wird deshalb aus
   * der Körperhülle gerechnet und nicht aus einer Box skaliert.
   *
   * Fähigkeiten behalten ihre `CapabilityId`. Daneben darf `BodyMarkId` rein geometrische
   * `TechnicalBodyMarkId`s führen, wenn das Bild vermessen, aber keine Kapitel-4-Semantik belegt
   * ist. Seit dem 2. Oktober 2026 an jeder Körperform: Ohne vermessene Fassung am Paar überträgt
   * der Motor die nächstliegende vermessene Fassung derselben Marke hüllenrelativ; eine Fähigkeit
   * ganz ohne randbündige Fassung zeichnet er als eingepasste Einzeldarstellung. Beides steht als
   * Ableitung in `Drawing.derivations`.
   *
   * Die Reihenfolge der Liste ist bedeutungslos: `compose()` zeichnet und beschreibt die Marken in
   * der Reihenfolge des Bausteinregisters, erst Fähigkeiten, dann technische Marken (ESZ-103).
   */
  bodyMarks?: readonly BodyMarkId[];
  /**
   * Die Fassung einer Körpermarke, wo dasselbe Paar aus Marke und Körperfassung mehr als eine
   * vermessene Zeichnung hat (LFH-786, Anhang C). Fehlt der Eintrag, gilt die Grundfassung. Eine
   * Kennung, die für diese Marke nirgends vermessen ist, lehnt `validateSpec` ab; an einem anderen
   * Paar überträgt der Motor die vermessene Fassung (seit dem 2. Oktober 2026).
   */
  bodyMarkRenditions?: import('./body-mark-renditions.js').BodyMarkRenditions;
  designation?: string;
  /**
   * Stärkeangabe unter dem Körper (ESZ-174), BBK „Taktische Zeichen im Bevölkerungsschutz“ 2025,
   * Abschnitt 5.3: bis zu fünf Zahlen mit Schrägstrichen, die Gesamtstärke unterstrichen.
   * Belegt die Fußzone wie `designation` und schließt sich mit ihr aus.
   */
  personnel?: PersonnelStrength;
  labels?: BodyLabels;
}

/**
 * Die Stärke einer taktischen Einheit oder eines Verbands nach Abschnitt 5.3 (ESZ-174). Die vier
 * Stellen vor der Gesamtstärke zählen in dieser Reihenfolge: Führer von Verbänden, Zugführer,
 * Unterführer (Gruppen-, Staffelführer, Führer selbstständiger Trupps), Einsatzkräfte ohne
 * Führungsfunktion (Helfer und Truppfunktion einschließlich Sonderfunktion, Ärzte). Nicht
 * besetzte Funktionen stehen als 0.
 *
 * Besondere Funktionen („davon 2 × Ärzte“) führt die Angabe nicht: Sie passen nicht in die eine
 * Zeile der Fußzone, ohne die 32-mm-Grundfläche zu verlassen.
 */
export interface PersonnelStrength {
  /** Ganze Zahlen ab 0: Führer von Verbänden, Zugführer, Unterführer, Einsatzkräfte. */
  readonly counts: readonly [number, number, number, number];
  /** Gesamtstärke, ganze Zahl ab 0. Fehlt sie, gilt die Summe der vier Stellen. */
  readonly total?: number;
  /** Nur die Gesamtstärke zeigen, wie die Vorlage es „in Abhängigkeit von der Lage“ erlaubt. */
  readonly totalOnly?: true;
  /**
   * Die Gesamtstärke mit einfachem Schrägstrich abtrennen (`1/1/6/40/48`). Ohne das Feld steht der
   * doppelte (`1/1/6/40//48`); die Vorlage zeigt beide Schreibweisen.
   */
  readonly singleSeparator?: true;
}
