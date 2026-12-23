import type { CapabilityId, StateId, SymbolKind } from '@einsatzzeichen/schema';
import { symbolKindChoiceLabel } from '../geometry/labels.js';
import { stateLabel, taskLabel } from './labels.js';

/**
 * ESZ-156: deutsche Alltagsnamen und Suchwörter je Grundzeichenart, Fähigkeit und Zustand.
 *
 * Die Bezeichnungen der Bibliothek sind nach der Zeichnung („12-mm-Kreis“) oder nach dem Titel
 * der Vorschrift („Rettungswesen / Intensivmedizin“) gebildet. Wer ein Zeichen sucht, tippt das
 * Wort, das im Einsatz gesprochen wird. Der Alltagsname ist dieses Wort; die Fachbezeichnung bleibt
 * unverändert und wird über {@link commonName} immer mitgeliefert, damit sie auffindbar bleibt.
 *
 * Regeln für die Tabellen:
 * - Der Name ist kurz und eindeutig in seiner Tabelle. Er weicht von der Fachbezeichnung nur ab,
 *   wo diese geometrisch, umständlich oder ein Kürzel ist.
 * - Suchwörter sind Synonyme, gängige Kürzel und Oberbegriffe, unter denen man das Zeichen sucht.
 *   Sie wiederholen weder den Namen noch die Fachbezeichnung. Organisationsnamen stehen nur, wo
 *   sie im Sprachgebrauch für die Sache stehen (Bergwacht, Wasserwacht), Markennamen nie.
 * - Nichts dazuerfinden: ein Suchwort beschreibt, was das Zeichen bedeutet, nicht, wofür man es
 *   vielleicht auch nehmen könnte.
 *
 * Entscheidung: docs/decisions/2026-12-23-esz-156-alltagsnamen-und-suchwoerter.md
 */
export interface CommonName {
  /** Deutscher Alltagsname für Auswahl und Liste. */
  readonly name: string;
  /** Weitere Suchwörter (Synonyme, Kürzel), ohne Name und Fachbezeichnung. */
  readonly terms: readonly string[];
}

/** {@link CommonName} mit der Fachbezeichnung der Bibliothek. */
export interface Naming extends CommonName {
  /**
   * Bezeichnung der Bibliothek: `symbolKindChoiceLabel` bei der Art, sonst der Titel des
   * Piktogramms (Kapitel 4 bzw. 5.8). Gleich dem Namen, wo dieser nicht abweicht.
   */
  readonly official: string;
}

/** Die Felder der Beschreibung, für die es Alltagsnamen gibt. */
export type CommonNameField = 'kind' | 'tasks' | 'states';

const n = (name: string, ...terms: string[]): CommonName =>
  Object.freeze({ name, terms: Object.freeze(terms) });

/** Alltagsnamen der 29 Grundzeichenarten. */
export const KIND_COMMON_NAMES: Readonly<Record<SymbolKind, CommonName>> = Object.freeze({
  formation: n('Taktische Formation', 'Einheit', 'Verband', 'Trupp', 'Staffel', 'Gruppe', 'Zug', 'Bereitschaft'),
  person: n('Person', 'Einsatzkraft', 'Führungskraft', 'Funktion'),
  'vehicle-land': n('Landfahrzeug', 'Fahrzeug', 'Kraftfahrzeug', 'Kfz', 'Lkw', 'Pkw'),
  'vehicle-air': n('Luftfahrzeug', 'Hubschrauber', 'Helikopter', 'Flugzeug'),
  'vehicle-water': n('Wasserfahrzeug', 'Boot', 'Schiff'),
  post: n('Funktionsstelle', 'Führungsstelle', 'Stelle', 'Einrichtung'),
  building: n('Gebäude', 'Haus', 'Bauwerk', 'Objekt'),
  container: n('Behälter', 'Ressource', 'Material', 'Vorrat'),
  area: n('Fläche', 'Gebiet', 'Bereich'),
  measure: n('Maßnahme', 'Tätigkeit', 'Auftrag'),
  hazard: n('Gefahr', 'Gefährdung', 'Warnung'),
  point: n('Punkt', 'Ort', 'Position'),
  event: n('Ereignis', 'Anlass', 'Schadensereignis', 'Schadenstelle'),
  'spontaneous-helper': n('Spontanhelfende', 'Spontanhelfer', 'ungebundene Helfer'),
  trailer: n('Anhänger', 'Hänger'),
  'swap-loader-vehicle': n('Wechsellader', 'WLF', 'Abrollkipper'),
  'upright-rectangle': n('Hochkantrechteck', 'Rechteck'),
  'circle-12': n('Stelle', 'Einrichtung', 'Platz', 'Ortszeichen', 'Leitstelle'),
  'reduced-house': n('Haus, reduziert', 'Haus', 'Hauskontur'),
  'roll-off-loader': n('Wechsellader mit Abrollbehälter', 'WLF', 'Abrollbehälter', 'AB'),
  'swap-container-carrier': n('Kfz mit Wechselbehälter', 'Lkw', 'Wechselbehälter'),
  'roll-off-trailer': n('Anhänger mit Abrollbehälter', 'Abrollbehälter', 'AB'),
  'swap-container-trailer': n('Anhänger mit Wechselbehälter', 'Wechselbehälter'),
  'roll-off-container': n('Abrollbehälter', 'AB', 'Container'),
  'swap-container': n('Wechselbehälter', 'Container'),
  'swap-body': n('Wechselbrücke', 'Container', 'Wechselaufbau'),
  'wheeled-container': n('Rollcontainer', 'Rollwagen'),
  'two-wheeler': n('Zweirad', 'Fahrrad', 'Rad'),
  'motorized-two-wheeler': n('Kraftrad', 'Motorrad', 'Krad', 'Roller'),
});

/** Alltagsnamen der Fähigkeiten (`BodySign.tasks`, im Bauplan `capabilities`/`bodyMarks`). */
export const TASK_COMMON_NAMES: Readonly<Record<CapabilityId, CommonName>> = Object.freeze({
  'cbrn-protection': n('ABC-Schutz', 'CBRN', 'ABC', 'Gefahrstoffe', 'Gefahrgut'),
  'cbrn-detection': n('Messen und Spüren', 'ABC-Erkundung', 'Messung', 'Detektion'),
  decontamination: n('Dekontamination', 'Dekon', 'Reinigung'),
  'water-environmental-damage-control': n('Umweltschutz auf Gewässern', 'Ölwehr', 'Ölsperre', 'Gewässerschutz'),
  'drinking-water-treatment': n('Trinkwasseraufbereitung', 'Wasseraufbereitung', 'TWA'),
  'radioactive-materials': n('Atomare Stoffe', 'radioaktiv', 'Radioaktivität', 'Strahlung', 'nuklear'),
  'biological-materials': n('Biologische Stoffe', 'Erreger', 'Infektion'),
  'chemical-materials': n('Chemische Stoffe', 'Chemikalien', 'Gefahrstoffe'),
  care: n('Betreuung', 'Betreuungsdienst', 'Betroffene', 'Evakuierte'),
  'psychosocial-emergency-care': n('Psychosoziale Notfallversorgung', 'Krisenintervention', 'KIT'),
  'pastoral-care': n('Seelsorge', 'Notfallseelsorge', 'Seelsorger'),
  'temporary-accommodation-resting': n('Unterbringung mit Ruhemöglichkeit', 'Notunterkunft', 'Schlafplatz', 'Feldbett'),
  'temporary-accommodation-seating': n('Unterbringung mit Sitzmöglichkeit', 'Notunterkunft', 'Aufenthaltsraum', 'Warteraum'),
  'fire-fighting': n('Brandbekämpfung', 'Löschen', 'Brand', 'Feuer'),
  'service-water': n('Löschwasser', 'Brauchwasser', 'Wasserversorgung'),
  'foam-agent': n('Schaummittel', 'Schaum'),
  'solid-extinguishing-agent': n('Sonderlöschmittel fest', 'Löschpulver', 'Pulver'),
  'gaseous-extinguishing-agent': n('Sonderlöschmittel gasförmig', 'Löschgas', 'CO2', 'Kohlendioxid'),
  'respiratory-protection': n('Atemschutz', 'AGT', 'Atemschutzgeräteträger', 'Pressluftatmer', 'PA'),
  reconnaissance: n('Erkundung', 'Aufklärung'),
  'biological-location': n('Biologische Ortung', 'Rettungshunde', 'Suchhunde', 'Hund', 'Personensuche'),
  'technical-location': n('Technische Ortung', 'Ortungsgerät', 'Personensuche', 'Verschüttetensuche'),
  recovery: n('Bergung', 'Bergen'),
  'rescue-portable-ladders': n('Retten mit tragbaren Leitern', 'Leiter', 'Steckleiter', 'Schiebleiter'),
  'rescue-aerial-ladder': n('Drehleiter', 'DL', 'DLK', 'Hubrettung'),
  'rescue-articulated-boom': n('Teleskopgelenkmast', 'TGM', 'Gelenkmast', 'Hubrettung'),
  'watercraft-operations': n('Bootseinsatz', 'Boot', 'Wasserfahrzeuge'),
  'mountain-rescue': n('Bergrettung', 'Bergwacht', 'alpine Rettung'),
  'special-height-depth-rescue': n('Höhenrettung', 'Höhen und Tiefen', 'SRHT', 'Seilrettung'),
  'water-rescue': n('Wasserrettung', 'Wasserwacht', 'Rettungsschwimmer'),
  'medical-service': n('Sanität', 'Sanitätsdienst', 'Sanitäter', 'Erste Hilfe'),
  nursing: n('Pflege', 'Pflegedienst', 'Pflegekräfte'),
  'intensive-care': n('Rettungsdienst', 'Rettungswesen', 'Intensivmedizin', 'Notfallrettung'),
  physician: n('Arzt', 'Notarzt', 'Ärztin'),
  'patient-transport': n('Patiententransport', 'Krankentransport', 'Verletztentransport'),
  hospital: n('Krankenhaus', 'Klinik', 'Klinikum'),
  'water-hazard-control': n('Abwehr von Wassergefahren', 'Hochwasser', 'Hochwasserschutz', 'Deich'),
  excavation: n('Baggerarbeiten', 'Bagger', 'Erdarbeiten'),
  lighting: n('Beleuchtung', 'Licht', 'Ausleuchten', 'Lichtmast'),
  ventilation: n('Belüftung', 'Lüfter', 'Überdruckbelüftung'),
  'air-extraction': n('Entlüftung', 'Absaugen', 'Entrauchung'),
  'explosive-ordnance-clearance': n('Kampfmittelräumung', 'Kampfmittelbeseitigung', 'Blindgänger', 'Entschärfen'),
  'hand-tools': n('Handwerkzeug', 'Werkzeug'),
  'forklift-lifting': n('Gabelstapler', 'Stapler', 'Heben'),
  'crane-lifting': n('Kran', 'Kranarbeit', 'Heben'),
  'lifting-loads-persons': n('Heben von Lasten oder Personen', 'Heben', 'Hebekissen'),
  'lifting-clearing': n('Heben und Räumen', 'Heben', 'Räumen'),
  'remote-manipulation': n('Fernmanipulation', 'Roboter', 'ferngesteuert'),
  chainsaw: n('Motorsäge', 'Kettensäge', 'Sägen'),
  pumping: n('Pumpen', 'Pumpe', 'Lenzen', 'Auspumpen'),
  'mechanized-clearing': n('Räumen mit Maschine', 'Räumen', 'Radlader'),
  safety: n('Sicherheit', 'Arbeitssicherheit'),
  blasting: n('Sprengen', 'Sprengung'),
  'technical-assistance': n('Technische Hilfe', 'TH', 'Hilfeleistung'),
  transport: n('Transport', 'Logistik', 'Beförderung'),
  'door-opening': n('Türöffnung', 'Tür', 'Notöffnung'),
  'overcoming-height-differences': n('Höhenunterschiede überwinden', 'Höhenunterschied'),
  securing: n('Absicherung', 'Sichern', 'Absperren', 'Verkehrssicherung'),
  'optical-warning': n('Warnen mit Anzeigen', 'Warnung', 'Warnleuchte', 'Anzeigetafel'),
  'loudspeaker-warning': n('Lautsprecherdurchsage', 'Warnung', 'Lautsprecher', 'Durchsage'),
  'siren-warning': n('Sirenenwarnung', 'Warnung', 'Sirene', 'Alarm'),
  'water-conveyance': n('Wasserförderung', 'Schlauchleitung', 'Wasserversorgung', 'lange Wegstrecke'),
  'water-retention': n('Wasserrückhaltung', 'Rückhaltung', 'Damm'),
  'load-pulling': n('Ziehen von Lasten', 'Seilwinde', 'Winde', 'Ziehen'),
  'container-resource': n('Behälter', 'Container', 'Ressource', 'Material'),
  'fuels-consumables': n('Betriebsstoffe', 'Verbrauchsgüter', 'Kraftstoff', 'Treibstoff', 'Diesel'),
  bridge: n('Brücke', 'Übergang'),
  'temporary-bridge-construction': n('Behelfsbrückenbau', 'Brückenbau', 'Behelfsbrücke'),
  'waste-disposal': n('Entsorgung', 'Abfall', 'Müll', 'Abwasser'),
  maintenance: n('Instandhaltung', 'Instandsetzung', 'Werkstatt', 'Reparatur', 'Wartung'),
  sandbag: n('Sandsack', 'Sandsäcke'),
  'sandbag-filling': n('Sandsackbefüllung', 'Sandsäcke', 'Sandsackfüllanlage'),
  'washing-facility': n('Waschgelegenheit', 'Waschen', 'Dusche', 'sanitäre Einrichtung', 'Hygiene'),
  'toilet-facility': n('Toilette', 'WC', 'Toilettenwagen', 'sanitäre Einrichtung'),
  'power-supply': n('Stromversorgung', 'Strom', 'Stromerzeuger', 'Notstrom', 'Aggregat'),
  'drinking-water': n('Trinkwasser', 'Wasser', 'Trinkwasserversorgung'),
  catering: n('Verpflegung', 'Essen', 'Getränke', 'Essensausgabe'),
  'meal-preparation': n('Essenszubereitung', 'Kochen', 'Küche', 'Feldküche'),
  'rapid-deployment-tent': n('Schnelleinsatzzelt', 'Zelt', 'SEZ'),
  'frame-tent': n('Stangengerüstzelt', 'Zelt', 'Großzelt'),
  'information-communications': n('Information und Kommunikation', 'IuK', 'Fernmeldewesen', 'Funk', 'Kommunikation'),
  veterinary: n('Veterinärwesen', 'Tierarzt', 'Veterinär', 'Tier'),
  'slaughter-culling': n('Schlachten und Keulen', 'Keulung', 'Tötung', 'Tierseuche'),
  chicken: n('Huhn', 'Hühner', 'Geflügel'),
  horse: n('Pferd', 'Pferde'),
  cattle: n('Rind', 'Rinder', 'Kuh', 'Vieh'),
  sheep: n('Schaf', 'Schafe'),
  pig: n('Schwein', 'Schweine'),
});

/** Alltagsnamen der Zustände aus Kapitel 5.8 (`BodySign.states`, auch Tier- und Wetterzustände). */
export const STATE_COMMON_NAMES: Readonly<Record<StateId, CommonName>> = Object.freeze({
  'tactical-rescue': n('Retten', 'Einsatztaktik', 'Menschenrettung', 'Rettung'),
  'tactical-attack': n('Angreifen', 'Einsatztaktik', 'Angriff'),
  'tactical-defense': n('Verteidigen', 'Einsatztaktik', 'Verteidigung'),
  'tactical-retreat': n('Rückzug', 'Einsatztaktik', 'Zurückziehen'),
  'flooded-area': n('Überschwemmtes Gebiet', 'Überschwemmung', 'Überflutung', 'Hochwasser'),
  'water-ingress-hazard': n('Wassereinbruch', 'Gefahr', 'Wasser'),
  'hazardous-substances': n('Gefahrstoffe', 'Gefahr', 'Gefahrgut', 'Chemie'),
  'radioactivity-hazard': n('Radioaktivität', 'Gefahr', 'Strahlung', 'radioaktiv'),
  'electrical-energy-hazard': n('Elektrische Energie', 'Gefahr', 'Strom', 'Spannung', 'Hochspannung'),
  'mineral-oil-hazard': n('Mineralöl', 'Gefahr', 'Öl', 'Ölspur', 'Kraftstoff'),
  'explosion-hazard': n('Explosionsgefahr', 'Gefahr', 'Explosion', 'Ex-Gefahr'),
  'explosive-ordnance-hazard': n('Kampfmittel', 'Gefahr', 'Blindgänger', 'Bombe', 'Munition'),
  'suspected-situation': n('Vermutung', 'Verdacht', 'unbestätigt'),
  'acute-situation': n('Akute Lage', 'akut', 'dringend'),
  'activity-slightly-increased-outage-up-to-25-percent': n('Ausfall bis 25 %', 'Ausfall', 'Aktivität', 'leicht erhöht'),
  'activity-moderately-increased-outage-up-to-50-percent': n('Ausfall bis 50 %', 'Ausfall', 'Aktivität', 'moderat erhöht'),
  'activity-significantly-increased-outage-up-to-75-percent': n('Ausfall bis 75 %', 'Ausfall', 'Aktivität', 'deutlich erhöht'),
  'activity-strongly-increased-total-outage': n('Totalausfall', 'Ausfall', 'Aktivität', 'stark erhöht'),
  'tendency-rising': n('Steigend', 'Tendenz', 'zunehmend'),
  'tendency-unchanged': n('Unverändert', 'Tendenz', 'gleichbleibend'),
  'tendency-falling': n('Fallend', 'Tendenz', 'abnehmend'),
  damaged: n('Beschädigt', 'Schaden', 'Schadensgrad'),
  'partially-destroyed': n('Teilzerstört', 'Schaden', 'Schadensgrad', 'teilweise zerstört'),
  destroyed: n('Zerstört', 'Schaden', 'Schadensgrad', 'Totalschaden'),
  'incipient-fire': n('Entstehungsbrand', 'Brand', 'Feuer', 'Brandphase'),
  'developed-fire': n('Fortentwickelter Brand', 'Brand', 'Feuer', 'Brandphase'),
  'fully-developed-fire': n('Vollbrand', 'Brand', 'Feuer', 'Brandphase'),
  'sick-animal': n('Erkranktes Tier', 'Tier', 'krank', 'Tierseuche'),
  'contaminated-animal': n('Kontaminiertes Tier', 'Tier', 'kontaminiert'),
  'dead-animal': n('Totes Tier', 'Tier', 'Kadaver'),
  'weather-sunny': n('Sonnig', 'Wetter', 'Sonne'),
  'weather-cloudy': n('Wolkig', 'Wetter', 'Wolken', 'bewölkt'),
  'weather-cloud-cover-four-eighths': n('Halb bedeckt', 'Wetter', 'Bedeckung', 'Wolken'),
  'weather-foggy': n('Nebel', 'Wetter', 'neblig'),
  'weather-rainy': n('Regen', 'Wetter'),
  'weather-hailing': n('Hagel', 'Wetter'),
  'weather-thunderstorm': n('Gewitter', 'Wetter', 'Blitz', 'Unwetter'),
  'weather-snowing': n('Schnee', 'Wetter', 'Schneefall'),
  'weather-temperature': n('Temperatur', 'Wetter', 'Hitze', 'Kälte'),
  'weather-windy': n('Wind', 'Wetter', 'Sturm'),
  'person-uninjured': n('Unverletzte Person', 'Person', 'unverletzt'),
  'person-affected': n('Betroffene Person', 'Person', 'Betroffene'),
  'person-injured': n('Verletzte Person', 'Person', 'Verletzte', 'Patient'),
  'person-injured-triage-category': n('Verletzt mit Sichtungskategorie', 'Person', 'Verletzte', 'Sichtung', 'SK', 'Triage'),
  'person-injured-transport-priority': n('Verletzt mit Transportpriorität', 'Person', 'Verletzte', 'Transportpriorität'),
  'person-contaminated': n('Kontaminierte Person', 'Person', 'kontaminiert'),
  'person-dead': n('Tote Person', 'Person', 'Tote', 'verstorben'),
  'person-missing': n('Vermisste Person', 'Person', 'Vermisste', 'vermisst'),
  'person-in-water-danger': n('Person in Wassergefahr', 'Person', 'Ertrinken', 'Wassernot'),
  'person-in-distress': n('Person in Zwangslage', 'Person', 'eingeklemmt', 'eingeschlossen'),
  'person-rescued': n('Gerettete Person', 'Person', 'gerettet'),
  'person-to-be-transported': n('Person zu transportieren', 'Person', 'Transport'),
  'person-in-transport': n('Person im Transport', 'Person', 'Transport'),
  'person-transported': n('Transportierte Person', 'Person', 'Transport', 'transportiert'),
  'person-needing-special-care': n('Besonders betreuungsbedürftig', 'Person', 'Betreuung'),
  'person-care-dependent': n('Pflegebedürftige Person', 'Person', 'Pflege', 'pflegebedürftig'),
  'person-mobility-impaired': n('Mobilitätseingeschränkte Person', 'Person', 'Rollstuhl', 'gehbehindert'),
  'route-closed': n('Gesperrt', 'Sperrung', 'Straßensperre', 'Straße'),
  'one-way-traffic': n('Einbahnstraße', 'Verkehr', 'Straße'),
  'route-difficult-to-pass': n('Schwierig befahrbar', 'teilblockiert', 'Straße'),
  'route-impassable': n('Unbefahrbar', 'blockiert', 'Straße'),
});

/**
 * Alltagsname, Suchwörter und Fachbezeichnung eines Wertes. Wirft `RangeError` für einen Wert,
 * den das Feld nicht kennt.
 */
export function commonName(field: CommonNameField, value: string): Naming {
  const table: Readonly<Record<string, CommonName>> =
    field === 'kind' ? KIND_COMMON_NAMES : field === 'tasks' ? TASK_COMMON_NAMES : STATE_COMMON_NAMES;
  const entry = Object.hasOwn(table, value) ? table[value] : undefined;
  if (entry === undefined) throw new RangeError(`„${value}“ ist kein Wert von ${field}.`);
  const official =
    field === 'kind'
      ? symbolKindChoiceLabel(value as SymbolKind)
      : field === 'tasks'
        ? taskLabel(value as CapabilityId)
        : stateLabel(value as StateId);
  return { ...entry, official };
}
