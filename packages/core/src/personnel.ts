import type { PersonnelStrength } from '@einsatzzeichen/schema';

/**
 * Stärkeangabe nach BBK „Taktische Zeichen im Bevölkerungsschutz“ 2025, Abschnitt 5.3 (ESZ-174):
 * „Die Mannschaftsstärke einer Taktischen Einheit oder eines Taktischen Verbandes wird durch bis
 * zu fünf Zahlen angegeben, die durch Schrägstriche voneinander getrennt sind. Nicht vorhandene
 * oder nicht besetzte Funktionen sollten jeweils durch eine Null angegeben werden. Die
 * Gesamtstärke wird unterstrichen. […] kann […] auch auf die Angabe der Gesamtstärke reduziert
 * werden.“
 *
 * Gesetzt wird die kompakte Schreibweise ohne Leerzeichen (`1/1/6/40//48`): Die Fußzone ist so
 * breit wie der Körper, und die Vorlage setzt die Leerzeichen nur in ihrer Tabelle. Vor der
 * Gesamtstärke steht ein doppelter Schrägstrich, auf Wunsch (`singleSeparator`) ein einfacher;
 * die Vorlage zeigt beide.
 */

/** Größte Zahl je Stelle. Mehr passt in keine Fußzone und kommt in keiner Lage vor. */
export const PERSONNEL_MAX = 9999;

/** Die Namen der vier Stellen vor der Gesamtstärke, in ihrer Reihenfolge (Abschnitt 5.3). */
export const PERSONNEL_COUNT_LABELS = Object.freeze([
  'Führer von Verbänden',
  'Zugführer',
  'Unterführer',
  'Einsatzkräfte',
] as const);

/** Summe der vier Stellen. */
export function personnelSum(personnel: PersonnelStrength): number {
  return personnel.counts.reduce((sum, count) => sum + count, 0);
}

/** Die Gesamtstärke: die angegebene, sonst die Summe. */
export function personnelTotal(personnel: PersonnelStrength): number {
  return personnel.total ?? personnelSum(personnel);
}

export interface PersonnelRun {
  /** Der ganze Lauf, z. B. `1/1/6/40//48` oder `48`. */
  readonly text: string;
  /** Der unterstrichene Teil am Ende des Laufs: die Gesamtstärke. */
  readonly total: string;
}

/** Der Lauf unter dem Zeichen und sein unterstrichenes Ende. */
export function personnelRun(personnel: PersonnelStrength): PersonnelRun {
  const total = String(personnelTotal(personnel));
  if (personnel.totalOnly === true) return { text: total, total };
  return { text: `${personnel.counts.join('/')}${totalSeparator(personnel)}${total}`, total };
}

/**
 * Ob die angegebene Gesamtstärke von der Summe abweicht. Kein Regelverstoß: Die Vorlage nennt die
 * Summe nicht ausdrücklich, und gezeichnet wird, was angegeben ist. Anwendungen zeigen damit einen
 * Hinweis mit beiden Zahlen.
 */
export function personnelSumMismatch(personnel: PersonnelStrength): { readonly total: number; readonly sum: number } | null {
  if (personnel.total === undefined) return null;
  const sum = personnelSum(personnel);
  return personnel.total === sum ? null : { total: personnel.total, sum };
}

/** Lesbare Fassung für die Beschreibung eines Zeichens (`<desc>`). */
export function personnelDescription(personnel: PersonnelStrength): string {
  const total = personnelTotal(personnel);
  if (personnel.totalOnly === true) return `Stärke: ${total}`;
  return `Stärke: ${personnel.counts.join('/')}${totalSeparator(personnel)}${total}`;
}

/** Was zwischen den vier Stellen und der Gesamtstärke steht. */
function totalSeparator(personnel: PersonnelStrength): string {
  return personnel.singleSeparator === true ? '/' : '//';
}
