import type { Recipe } from '../recipes.js';

/*
 * C.2.1 bis C.2.3, C.2.19, C.2.21 und C.2.22 (ESZ-18): die C.2-Fahrzeuge ohne
 * Kapitel-4-Piktogramm. Alle am Original vermessen; Fahrwerk wie C.2.4 (zwei Räder bei
 * x 3,75 / 28,25, Kategorie 1).
 *
 * - **Führungsfahrzeuge C.2.1 bis C.2.3:** die schwarze Kappe `land-solid-cap-4.25mm`
 *   (`core/src/geometry/body-marks-anhang-c/command.ts`) und das Kürzel darunter. Versalhöhe
 *   2,9192 mm wie der Profildefault, Grundlinie aber y 14,5 = 8,75 mm unter der Körperoberkante
 *   5,75 (Default 6,75), weil die Kappe bis y 10,0 reicht. Linke Tintenkante 2,8677 (`K`) bzw.
 *   2,8681 (`E`): derselbe Rückrechnungsweg wie C.2.10 ergibt den Anker 1,5293 mm.
 * - **Wechselladerfahrzeug C.2.19:** der Körper `roll-off-loader` aus 5.1.1.8 in Feuerwehrfarbe,
 *   ohne Lauf; Rahmen, Haken und Behälter fallen mit 5.1.1.8 zusammen.
 * - **Gerätewagen Logistik C.2.21/C.2.22:** Landfahrzeug mit Fußband (y 23…26 schwarz, wie
 *   F.2.13), Kürzel im Profildefault (Versalhöhe 2,9192, Grundlinie 12,5). Die Alternativen
 *   führen nur „L1“ bzw. „L2“.
 */

const C_2_COMMAND_TOP_LEFT_METRICS = {
  capHeightMm: 2.919225,
  baselineFromBodyTopMm: 8.75,
  anchorFromBodyLeftMm: 1.529336,
} as const;

function commandVehicle(title: string, referenceAsset: string, topLeft: string): Recipe {
  return {
    title,
    referenceAsset,
    spec: {
      kind: 'vehicle-land',
      organization: 'feuerwehr',
      vehicleCategory: 'kfz-kategorie-1',
      bodyMarks: ['land-solid-cap-4.25mm'],
      labels: {
        inBodyInk: 'koerperlauf-kontrast',
        topLeft,
        topLeftMetrics: C_2_COMMAND_TOP_LEFT_METRICS,
      },
    },
  };
}

function logisticsVehicle(title: string, referenceAsset: string, topLeft: string): Recipe {
  return {
    title,
    referenceAsset,
    spec: {
      kind: 'vehicle-land',
      bodyVariant: 'foot-band',
      organization: 'feuerwehr',
      vehicleCategory: 'kfz-kategorie-1',
      labels: { inBodyInk: 'koerperlauf-kontrast', topLeft },
    },
  };
}

export const ANHANG_C_COMMAND_LOGISTICS_RECIPES = {
  'C.2.1': commandVehicle('Kommandowagen', 'C.2.1_Kommandowagen.svg', 'KdoW'),
  'C.2.2': commandVehicle('Einsatzleitwagen 1', 'C.2.2_Einsatzleitwagen 1.svg', 'ELW 1'),
  'C.2.3': commandVehicle('Einsatzleitwagen 2', 'C.2.3_Einsatzleitwagen 2.svg', 'ELW 2'),
  'C.2.19': {
    title: 'Wechselladerfahrzeug',
    referenceAsset: 'C.2.19_Wechselladerfahrzeug.svg',
    spec: { kind: 'roll-off-loader', organization: 'feuerwehr', vehicleCategory: 'kfz-kategorie-1' },
  },
  'C.2.21': logisticsVehicle('Gerätewagen Logistik 1', 'C.2.21_Gerätewagen Logistik 1.svg', 'GW-L1'),
  'C.2.21#alternative': logisticsVehicle(
    'Gerätewagen Logistik 1',
    'C.2.21_Gerätewagen Logistik 1_Alternative.svg',
    'L1',
  ),
  'C.2.22': logisticsVehicle('Gerätewagen Logistik 2', 'C.2.22_Gerätewagen Logistik 2.svg', 'GW-L2'),
  'C.2.22#alternative': logisticsVehicle(
    'Gerätewagen Logistik 2',
    'C.2.22_Gerätewagen Logistik 2_Alternative.svg',
    'L2',
  ),
} as const satisfies Record<string, Recipe>;
