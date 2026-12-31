/**
 * Der geführte Ablauf des Baukastens (ESZ-170): welche Schritte es für ein Zeichen gibt, in
 * welcher Reihenfolge, und wohin man nach einer Änderung kommt. Was ein Schritt zeigt, steht in
 * der Insel; hier steht nur die Ordnung, damit sie ohne DOM prüfbar bleibt.
 *
 * Ein Schritt erscheint nur, wenn er für die Art etwas anbietet: die Beschreibung entscheidet,
 * welche Abschnitte passen (`sectionVisible`), und ein Schritt ohne passenden Abschnitt fällt weg,
 * statt leer dazustehen.
 */

export type StepId = 'was' | 'wer' | 'aufgabe' | 'form' | 'zustand' | 'text' | 'merkmale' | 'fertig';

export interface StepDefinition {
  id: StepId;
  /** Kurz, für die Schrittleiste. */
  label: string;
}

export const STEP_LABELS: Readonly<Record<StepId, string>> = {
  was: 'Art',
  wer: 'Organisation',
  aufgabe: 'Aufgabe',
  form: 'Größe und Form',
  zustand: 'Zustand',
  text: 'Beschriftung',
  merkmale: 'Merkmale',
  fertig: 'Fertig',
};

/** Was die Insel über die Abschnitte des Zeichens weiß. */
export interface StepAvailability {
  /** Zeichen mit Körper (Formation, Person, Fahrzeug …) oder freistehend (Pfeil, Piktogramm …). */
  body: boolean;
  /** Wenigstens einer von Kopf, Funktion, Fahrwerk, Darstellung passt oder ist gesetzt. */
  form: boolean;
  /** Ein Zustand passt oder ist gesetzt. */
  states: boolean;
}

export function builderSteps(availability: StepAvailability): StepDefinition[] {
  const ids: StepId[] = availability.body
    ? ['was', 'wer', 'aufgabe', ...(availability.form ? (['form'] as const) : []), ...(availability.states ? (['zustand'] as const) : []), 'text', 'fertig']
    : ['was', 'merkmale', 'fertig'];
  return ids.map((id) => ({ id, label: STEP_LABELS[id] }));
}

/**
 * Der Schritt, der nach einer Änderung gilt. Fällt der bisherige weg (etwa „Zustand“ nach dem
 * Wechsel zu einer Art ohne Zustände), gilt der Schritt, der jetzt an seiner Stelle steht — nie
 * ein Sprung zurück an den Anfang.
 */
export function currentStep(steps: readonly StepDefinition[], wanted: StepId, wantedIndex: number): number {
  const found = steps.findIndex((step) => step.id === wanted);
  if (found >= 0) return found;
  return Math.min(Math.max(wantedIndex, 0), steps.length - 1);
}

/** Schlüssel für die Wahl „alle Schritte auf einer Seite“; sie gilt für diesen Browser. */
export const ALL_STEPS_STORAGE_KEY = 'einsatzzeichen:baukasten:alle-schritte';
