import type { Primitive } from '@einsatzzeichen/schema';
import type { AnhangCContext, MarkTable } from './shared.js';

/*
 * C.2.1 bis C.2.3: die schwarze Kappe der Führungsfahrzeuge der Feuerwehr am Landfahrzeug
 * (ESZ-18). Kommandowagen und Einsatzleitwagen 1/2 tragen kein Kapitel-4-Piktogramm; was sie vom
 * Löschfahrzeug unterscheidet, ist die Kappe unter dem Dach und das Kürzel darunter.
 */

/** Auf 1 µm gerundet, damit keine Gleitkommareste im Pfad landen. */
const um = (valueMm: number): number => Math.round(valueMm * 1e6) / 1e6;

/** Unterkante der Kappe unter der Dachsehne (Körperoberkante an den Seiten). */
export const LAND_CAP_DEPTH_BELOW_CHORD_MM = 4.25;

/**
 * Die Kappe `land-solid-cap-4.25mm`: schwarz zwischen Dach und einer Waagerechten 4,25 mm unter
 * der Dachsehne. Gemessen an `C.2.1_Kommandowagen.svg`, `C.2.2_Einsatzleitwagen 1.svg` und
 * `C.2.3_Einsatzleitwagen 2.svg` (alle drei gleich, Einheiten × 32/90,709): Die Typo-Ebene der
 * Kontur schließt als Innenfläche nur das Rechteck (1,25|10,0)–(30,75|25,75) aus; alles darüber
 * bis zum Dach ist schwarz. Die Unterkante y 10,0 liegt 4,25 mm unter der Sehne y 5,75 und 2 mm
 * unter dem Scheitel y 8,0. Das Dach ist das des Landfahrzeugs (Flächenebene: Scheitel (16|8),
 * Kontrollpunkte 6 und 11 mm daneben, der äußere 0,911 mm über dem Scheitel, Enden (1|5,75) und
 * (31|5,75)); die Kappe beginnt an der Mittellinie des Dachs, der Körperstrich deckt den Rest.
 *
 * Gegen die Hülle gerechnet: Sehne `minY`, Scheitel `minY + 2,25`, Kontrollpunkte relativ zur
 * halben Breite (6/15 und 11/15), Unterkante `minY + 4,25`.
 */
function landSolidCap(bounds: { minX: number; minY: number; maxX: number }): Primitive[] {
  const cx = (bounds.minX + bounds.maxX) / 2;
  const scale = (bounds.maxX - bounds.minX) / 30;
  const chord = bounds.minY;
  const apexY = um(chord + 2.25);
  const controlY = um(chord + 1.339);
  const bottom = um(chord + LAND_CAP_DEPTH_BELOW_CHORD_MM);
  return [{
    type: 'path',
    role: 'pictogram',
    d:
      `M ${um(bounds.minX)} ${um(chord)} ` +
      `C ${um(cx - 11 * scale)} ${controlY} ${um(cx - 6 * scale)} ${apexY} ${um(cx)} ${apexY} ` +
      `C ${um(cx + 6 * scale)} ${apexY} ${um(cx + 11 * scale)} ${controlY} ${um(bounds.maxX)} ${um(chord)} ` +
      `L ${um(bounds.maxX)} ${bottom} L ${um(bounds.minX)} ${bottom} Z`,
    style: { fill: 'schwarz', stroke: 'none' },
  }];
}

const VEHICLE_LAND_MARKS: MarkTable = {
  'land-solid-cap-4.25mm': (bounds) => landSolidCap(bounds),
};

export const COMMAND_CONTEXTS: readonly AnhangCContext[] = [
  { kind: 'vehicle-land', marks: VEHICLE_LAND_MARKS },
];
